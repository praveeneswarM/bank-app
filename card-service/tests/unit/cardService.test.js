import { jest, describe, beforeEach, afterEach, it, expect } from '@jest/globals';
import cardService from '../../src/services/cardService.js';
import encryptionService from '../../src/services/encryptionService.js';
import accountClient from '../../src/services/accountClient.js';
import { query, getClient } from '../../src/config/database.js';
import { CARD_STATUS, CARD_TYPE, TRANSACTION_STATUS, ERROR_CODES } from '../../src/utils/constants.js';

// Mock dependencies
jest.mock('../../src/services/encryptionService.js');
jest.mock('../../src/services/accountClient.js');
jest.mock('../../src/config/database.js');

describe('CardService', () => {
  const mockUserId = '123e4567-e89b-12d3-a456-426614174000';
  const mockAccountId = '223e4567-e89b-12d3-a456-426614174001';
  const mockCardId = '323e4567-e89b-12d3-a456-426614174002';
  
  const mockCard = {
    id: mockCardId,
    user_id: mockUserId,
    account_id: mockAccountId,
    type: CARD_TYPE.DEBIT,
    status: CARD_STATUS.ACTIVE,
    last_four: '4242',
    expiry_date: '12/25',
    daily_limit: 1000,
    monthly_limit: 10000,
    daily_spent: 0,
    monthly_spent: 0,
    encrypted_pan: 'test:encrypted:pan',
    created_at: new Date(),
    updated_at: new Date()
  };

  const mockTransaction = {
    id: '423e4567-e89b-12d3-a456-426614174003',
    card_id: mockCardId,
    amount: 50.00,
    merchant: 'Test Store',
    merchant_category: '5411',
    status: TRANSACTION_STATUS.APPROVED,
    created_at: new Date()
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup default mock implementations
    query.mockResolvedValue({ rows: [], rowCount: 0 });
    getClient.mockResolvedValue({
      query: jest.fn(),
      release: jest.fn()
    });
    
    encryptionService.generateCardNumber.mockReturnValue('4111111111111111');
    encryptionService.encryptPAN.mockReturnValue('encrypted:pan:data');
    encryptionService.generateCardCVV.mockReturnValue('123');
    encryptionService.generateExpiryDate.mockReturnValue('12/25');
    encryptionService.decryptPAN.mockReturnValue('4111111111111111');
    
    accountClient.getAccount.mockResolvedValue({
      id: mockAccountId,
      user_id: mockUserId,
      balance: 1000
    });
    
    accountClient.debitAccount.mockResolvedValue({
      success: true,
      newBalance: 950
    });
  });

  describe('issueCard', () => {
    it('should successfully issue a debit card', async () => {
      // Mock database insert
      const mockClient = {
        query: jest.fn()
          .mockResolvedValueOnce({}) // BEGIN
          .mockResolvedValueOnce({ rows: [mockCard] }) // INSERT card
          .mockResolvedValueOnce({}), // COMMIT
        release: jest.fn()
      };
      getClient.mockResolvedValue(mockClient);

      const result = await cardService.issueCard(
        mockUserId, 
        mockAccountId, 
        CARD_TYPE.DEBIT
      );

      expect(result).toBeDefined();
      expect(result.id).toBe(mockCardId);
      expect(result.type).toBe(CARD_TYPE.DEBIT);
      expect(result.maskedPan).toBe('************4242');
      expect(result.cvv).toBe('123');
      expect(accountClient.getAccount).toHaveBeenCalledWith(mockAccountId);
      expect(encryptionService.generateCardNumber).toHaveBeenCalled();
      expect(encryptionService.encryptPAN).toHaveBeenCalled();
    });

    it('should issue a credit card with custom limits', async () => {
      const customLimits = { daily: 5000, monthly: 50000 };
      const creditCard = { ...mockCard, type: CARD_TYPE.CREDIT };
      
      const mockClient = {
        query: jest.fn()
          .mockResolvedValueOnce({}) // BEGIN
          .mockResolvedValueOnce({ rows: [creditCard] }) // INSERT
          .mockResolvedValueOnce({}), // COMMIT
        release: jest.fn()
      };
      getClient.mockResolvedValue(mockClient);

      const result = await cardService.issueCard(
        mockUserId, 
        mockAccountId, 
        CARD_TYPE.CREDIT,
        customLimits
      );

      expect(result).toBeDefined();
      expect(result.type).toBe(CARD_TYPE.CREDIT);
    });

    it('should throw error if account not found', async () => {
      accountClient.getAccount.mockRejectedValue({
        statusCode: 404,
        message: 'Account not found'
      });

      await expect(cardService.issueCard(
        mockUserId, 
        mockAccountId, 
        CARD_TYPE.DEBIT
      )).rejects.toThrow('Account not found');
    });

    it('should rollback transaction on error', async () => {
      const mockClient = {
        query: jest.fn()
          .mockResolvedValueOnce({}) // BEGIN
          .mockRejectedValueOnce(new Error('Database error')), // INSERT fails
        release: jest.fn()
      };
      getClient.mockResolvedValue(mockClient);

      await expect(cardService.issueCard(
        mockUserId, 
        mockAccountId, 
        CARD_TYPE.DEBIT
      )).rejects.toThrow('Database error');

      expect(mockClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockClient.release).toHaveBeenCalled();
    });
  });

  describe('getUserCards', () => {
    it('should return paginated cards', async () => {
      // Mock count query
      query.mockResolvedValueOnce({ rows: [{ count: '1' }] });
      // Mock cards query
      query.mockResolvedValueOnce({ rows: [mockCard] });

      const result = await cardService.getUserCards(mockUserId, 1, 10);

      expect(result.cards).toHaveLength(1);
      expect(result.cards[0].maskedPan).toBe('************4242');
      expect(result.pagination.total).toBe(1);
      expect(result.pagination.pages).toBe(1);
    });

    it('should return empty array if no cards', async () => {
      query.mockResolvedValueOnce({ rows: [{ count: '0' }] });
      query.mockResolvedValueOnce({ rows: [] });

      const result = await cardService.getUserCards(mockUserId, 1, 10);

      expect(result.cards).toHaveLength(0);
      expect(result.pagination.total).toBe(0);
    });
  });

  describe('getCard', () => {
    it('should return card details with masked PAN', async () => {
      query.mockResolvedValueOnce({ rows: [mockCard] });

      const result = await cardService.getCard(mockCardId, mockUserId);

      expect(result).toBeDefined();
      expect(result.id).toBe(mockCardId);
      expect(result.maskedPan).toBe('************4242');
      expect(result.encrypted_pan).toBeUndefined();
    });

    it('should throw 404 if card not found', async () => {
      query.mockResolvedValueOnce({ rows: [] });

      await expect(cardService.getCard(mockCardId, mockUserId))
        .rejects.toThrow('Card not found');
    });
  });

  describe('toggleFreeze', () => {
    it('should freeze an active card', async () => {
      const mockClient = {
        query: jest.fn()
          .mockResolvedValueOnce({}) // BEGIN
          .mockResolvedValueOnce({ rows: [{ status: CARD_STATUS.ACTIVE }] }) // GET status
          .mockResolvedValueOnce({ rows: [{ id: mockCardId, status: CARD_STATUS.FROZEN }] }) // UPDATE
          .mockResolvedValueOnce({}), // COMMIT
        release: jest.fn()
      };
      getClient.mockResolvedValue(mockClient);

      const result = await cardService.toggleFreeze(mockCardId, mockUserId);

      expect(result.status).toBe(CARD_STATUS.FROZEN);
    });

    it('should unfreeze a frozen card', async () => {
      const mockClient = {
        query: jest.fn()
          .mockResolvedValueOnce({}) // BEGIN
          .mockResolvedValueOnce({ rows: [{ status: CARD_STATUS.FROZEN }] }) // GET status
          .mockResolvedValueOnce({ rows: [{ id: mockCardId, status: CARD_STATUS.ACTIVE }] }) // UPDATE
          .mockResolvedValueOnce({}), // COMMIT
        release: jest.fn()
      };
      getClient.mockResolvedValue(mockClient);

      const result = await cardService.toggleFreeze(mockCardId, mockUserId);

      expect(result.status).toBe(CARD_STATUS.ACTIVE);
    });
  });

  describe('updateLimits', () => {
    it('should update daily limit', async () => {
      const newLimit = 2000;
      const mockClient = {
        query: jest.fn()
          .mockResolvedValueOnce({}) // BEGIN
          .mockResolvedValueOnce({ rows: [{ id: mockCardId, daily_limit: newLimit, monthly_limit: 10000 }] })
          .mockResolvedValueOnce({}), // COMMIT
        release: jest.fn()
      };
      getClient.mockResolvedValue(mockClient);

      const result = await cardService.updateLimits(mockCardId, mockUserId, {
        dailyLimit: newLimit
      });

      expect(result.dailyLimit).toBe(newLimit);
      expect(result.monthlyLimit).toBe(10000);
    });

    it('should update both limits', async () => {
      const newDaily = 2000;
      const newMonthly = 20000;
      const mockClient = {
        query: jest.fn()
          .mockResolvedValueOnce({}) // BEGIN
          .mockResolvedValueOnce({ rows: [{ id: mockCardId, daily_limit: newDaily, monthly_limit: newMonthly }] })
          .mockResolvedValueOnce({}), // COMMIT
        release: jest.fn()
      };
      getClient.mockResolvedValue(mockClient);

      const result = await cardService.updateLimits(mockCardId, mockUserId, {
        dailyLimit: newDaily,
        monthlyLimit: newMonthly
      });

      expect(result.dailyLimit).toBe(newDaily);
      expect(result.monthlyLimit).toBe(newMonthly);
    });
  });

  describe('authorizeTransaction', () => {
    beforeEach(() => {
      // Mock the card query for getCard
      query.mockResolvedValue({ rows: [mockCard] });
    });

    it('should authorize a valid transaction', async () => {
      const mockClient = {
        query: jest.fn()
          .mockResolvedValueOnce({}) // BEGIN
          .mockResolvedValueOnce({ rows: [mockCard] }) // SELECT card FOR UPDATE
          .mockResolvedValueOnce({ rows: [{ total: '0' }] }) // daily spent
          .mockResolvedValueOnce({ rows: [{ total: '0' }] }) // monthly spent
          .mockResolvedValueOnce({ rows: [mockTransaction] }) // INSERT transaction
          .mockResolvedValueOnce({}) // UPDATE card spent
          .mockResolvedValueOnce({}), // COMMIT
        release: jest.fn()
      };
      getClient.mockResolvedValue(mockClient);

      const result = await cardService.authorizeTransaction(
        mockCardId,
        mockUserId,
        50.00,
        'Test Store',
        '5411'
      );

      expect(result.authorized).toBe(true);
      expect(result.transaction).toBeDefined();
      expect(accountClient.debitAccount).toHaveBeenCalled();
    });

    it('should decline if card is frozen', async () => {
      const frozenCard = { ...mockCard, status: CARD_STATUS.FROZEN };
      
      const mockClient = {
        query: jest.fn()
          .mockResolvedValueOnce({}) // BEGIN
          .mockResolvedValueOnce({ rows: [frozenCard] }), // SELECT card
        release: jest.fn()
      };
      getClient.mockResolvedValue(mockClient);

      await expect(cardService.authorizeTransaction(
        mockCardId,
        mockUserId,
        50.00,
        'Test Store',
        '5411'
      )).rejects.toMatchObject({
        code: ERROR_CODES.CARD_FROZEN
      });
    });

    it('should decline if daily limit exceeded', async () => {
      const mockClient = {
        query: jest.fn()
          .mockResolvedValueOnce({}) // BEGIN
          .mockResolvedValueOnce({ rows: [mockCard] }) // SELECT card
          .mockResolvedValueOnce({ rows: [{ total: '950' }] }), // daily spent (close to limit)
        release: jest.fn()
      };
      getClient.mockResolvedValue(mockClient);

      await expect(cardService.authorizeTransaction(
        mockCardId,
        mockUserId,
        100.00, // Would exceed 1000 limit
        'Test Store',
        '5411'
      )).rejects.toMatchObject({
        code: ERROR_CODES.LIMIT_EXCEEDED
      });
    });

    it('should decline if insufficient funds', async () => {
      accountClient.debitAccount.mockRejectedValue({
        code: 'INSUFFICIENT_FUNDS'
      });

      const mockClient = {
        query: jest.fn()
          .mockResolvedValueOnce({}) // BEGIN
          .mockResolvedValueOnce({ rows: [mockCard] }) // SELECT card
          .mockResolvedValueOnce({ rows: [{ total: '0' }] }) // daily spent
          .mockResolvedValueOnce({ rows: [{ total: '0' }] }), // monthly spent
        release: jest.fn()
      };
      getClient.mockResolvedValue(mockClient);

      await expect(cardService.authorizeTransaction(
        mockCardId,
        mockUserId,
        50.00,
        'Test Store',
        '5411'
      )).rejects.toMatchObject({
        code: 'INSUFFICIENT_FUNDS'
      });
    });

    it('should record declined transaction', async () => {
      accountClient.debitAccount.mockRejectedValue({
        code: 'INSUFFICIENT_FUNDS'
      });

      const mockClient = {
        query: jest.fn()
          .mockResolvedValueOnce({}) // BEGIN
          .mockResolvedValueOnce({ rows: [mockCard] }) // SELECT card
          .mockResolvedValueOnce({ rows: [{ total: '0' }] }) // daily spent
          .mockResolvedValueOnce({ rows: [{ total: '0' }] }) // monthly spent
          .mockRejectedValueOnce({ code: 'INSUFFICIENT_FUNDS' }), // debit fails
        release: jest.fn()
      };
      getClient.mockResolvedValue(mockClient);

      // Mock the declined transaction recording
      mockClient.query.mockResolvedValueOnce({}); // INSERT declined transaction

      await expect(cardService.authorizeTransaction(
        mockCardId,
        mockUserId,
        50.00,
        'Test Store',
        '5411'
      )).rejects.toBeDefined();
    });
  });

  describe('getCardTransactions', () => {
    it('should return paginated transactions', async () => {
      // Mock card verification
      query.mockResolvedValueOnce({ rows: [mockCard] });
      // Mock count query
      query.mockResolvedValueOnce({ rows: [{ count: '1' }] });
      // Mock transactions query
      query.mockResolvedValueOnce({ rows: [mockTransaction] });

      const result = await cardService.getCardTransactions(
        mockCardId,
        mockUserId,
        1,
        10
      );

      expect(result.transactions).toHaveLength(1);
      expect(result.pagination.total).toBe(1);
    });

    it('should filter by date range', async () => {
      const startDate = '2024-01-01';
      const endDate = '2024-12-31';

      // Mock card verification
      query.mockResolvedValueOnce({ rows: [mockCard] });
      // Mock count query
      query.mockResolvedValueOnce({ rows: [{ count: '1' }] });
      // Mock transactions query
      query.mockResolvedValueOnce({ rows: [mockTransaction] });

      const result = await cardService.getCardTransactions(
        mockCardId,
        mockUserId,
        1,
        10,
        startDate,
        endDate
      );

      expect(result.transactions).toBeDefined();
      // Verify that the query included date parameters
      expect(query).toHaveBeenCalledWith(
        expect.stringContaining('created_at >='),
        expect.arrayContaining([mockCardId, startDate, endDate, 10, 0])
      );
    });

    it('should throw error if card not found', async () => {
      query.mockResolvedValueOnce({ rows: [] }); // Card not found

      await expect(cardService.getCardTransactions(
        mockCardId,
        mockUserId,
        1,
        10
      )).rejects.toThrow('Card not found');
    });
  });
});