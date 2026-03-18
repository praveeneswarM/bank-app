import cardService from '../services/cardService.js';
import logger from '../config/logger.js';
import { validateUUID, validatePagination } from '../utils/validators.js';
import { HTTP_STATUS } from '../utils/constants.js';

// Mock user ID for development (since we don't have auth yet)
// In production, this would come from the auth middleware
const MOCK_USER_ID = '123e4567-e89b-12d3-a456-426614174000';

const cardController = {
  /**
   * List user's cards
   * GET /cards
   */
  listCards: async (req, res) => {
    const { page = 1, limit = 20 } = req.query;
    const { page: pageNum, limit: limitNum } = validatePagination(page, limit);
    
    req.log.info('Listing user cards', { page: pageNum, limit: limitNum });
    
    const result = await cardService.getUserCards(MOCK_USER_ID, pageNum, limitNum);
    
    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result
    });
  },

  /**
   * Get single card details
   * GET /cards/:id
   */
  getCard: async (req, res) => {
    const { id } = req.params;
    validateUUID(id, 'card id');
    
    req.log.info('Getting card details', { cardId: id });
    
    const card = await cardService.getCard(id, MOCK_USER_ID);
    
    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: card
    });
  },

  /**
   * Issue a new card
   * POST /cards/issue
   */
  issueCard: async (req, res) => {
    const { accountId, type, limit } = req.body;
    
    req.log.info('Issuing new card', { accountId, type });
    
    const card = await cardService.issueCard(MOCK_USER_ID, accountId, type, limit);
    
    res.status(HTTP_STATUS.CREATED).json({
      success: true,
      data: card
    });
  },

  /**
   * Toggle card freeze status
   * PATCH /cards/:id/freeze
   */
  toggleFreeze: async (req, res) => {
    const { id } = req.params;
    validateUUID(id, 'card id');
    
    req.log.info('Toggling card freeze', { cardId: id });
    
    const result = await cardService.toggleFreeze(id, MOCK_USER_ID);
    
    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result
    });
  },

  /**
   * Update card spending limits
   * PATCH /cards/:id/limit
   */
  updateLimit: async (req, res) => {
    const { id } = req.params;
    validateUUID(id, 'card id');
    
    req.log.info('Updating card limits', { cardId: id, limits: req.body });
    
    const result = await cardService.updateLimits(id, MOCK_USER_ID, req.body);
    
    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result
    });
  },

  /**
   * Authorize a transaction (simulate POS)
   * POST /cards/:id/authorize
   */
  authorize: async (req, res) => {
    const { id } = req.params;
    const { amount, merchant, merchantCategory } = req.body;
    
    validateUUID(id, 'card id');
    
    req.log.info('Authorizing transaction', { 
      cardId: id, 
      amount, 
      merchant 
    });
    
    const result = await cardService.authorizeTransaction(
      id, 
      MOCK_USER_ID, 
      amount, 
      merchant, 
      merchantCategory
    );
    
    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result
    });
  },

  /**
   * Get card transaction history
   * GET /cards/:id/transactions
   */
  getTransactions: async (req, res) => {
    const { id } = req.params;
    const { page = 1, limit = 20, startDate, endDate } = req.query;
    
    validateUUID(id, 'card id');
    const { page: pageNum, limit: limitNum } = validatePagination(page, limit);
    
    req.log.info('Getting card transactions', { 
      cardId: id, 
      page: pageNum, 
      limit: limitNum,
      startDate,
      endDate
    });
    
    const result = await cardService.getCardTransactions(
      id, 
      MOCK_USER_ID, 
      pageNum, 
      limitNum,
      startDate,
      endDate
    );
    
    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result
    });
  }
};

export default cardController;