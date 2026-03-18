import db from '../models/transaction.model.js';
import accountClient from './account.client.js';
import { generateUTR } from '../utils/reference-generator.js';
import logger from '../config/logger.js';

class TransactionService {
  async createInternalTransfer(data) {
    const {
      fromAccountId,
      toAccountId,
      amount,
      currency = 'USD',
      description,
      metadata = {},
      idempotencyKey
    } = data;

    // Check idempotency
    if (idempotencyKey) {
      const existing = await db.getTransactionByIdempotencyKey(idempotencyKey);
      if (existing) {
        logger.info({ idempotencyKey }, 'Duplicate transaction prevented');
        return existing;
      }
    }

    // Validate accounts
    const validation = await accountClient.validateAccounts(fromAccountId, toAccountId);
    if (!validation.valid) {
      throw new Error('Account validation failed: ' + validation.error);
    }

    // Check sufficient balance (implement based on your account service response)
    if (validation.fromAccount.balance < amount) {
      throw new Error('Insufficient balance');
    }

    // Generate reference
    const reference = generateUTR();

    // Create pending transaction
    const transaction = await db.createTransaction({
      reference_no: reference,
      from_account_id: fromAccountId,
      to_account_id: toAccountId,
      amount,
      currency,
      type: 'transfer',
      status: 'pending',
      description,
      metadata,
      idempotency_key: idempotencyKey
    });

    try {
      // Step 1: Debit source account
      await accountClient.debitAccount(
        fromAccountId,
        amount,
        reference,
        { transactionId: transaction.id, ...metadata }
      );

      try {
        // Step 2: Credit destination account
        await accountClient.creditAccount(
          toAccountId,
          amount,
          reference,
          { transactionId: transaction.id, ...metadata }
        );

        // Step 3: Mark transaction as completed
        const completed = await db.updateTransactionStatus(
          transaction.id,
          'completed',
          { completedAt: new Date().toISOString() }
        );

        logger.info({ transactionId: transaction.id, reference }, 'Transfer completed successfully');
        return completed;

      } catch (creditError) {
        // Credit failed - initiate compensation (reverse debit)
        logger.error({ error: creditError, transactionId: transaction.id }, 'Credit failed, initiating reversal');

        await accountClient.reverseDebit(reference, 'Credit failed');
        
        // Create reversal transaction record
        const reversal = await db.createTransaction({
          reference_no: generateUTR(),
          from_account_id: toAccountId,
          to_account_id: fromAccountId,
          amount,
          currency,
          type: 'reversal',
          status: 'completed',
          description: `Reversal for failed transfer ${reference}`,
          metadata: { originalTransactionId: transaction.id, reason: 'credit_failed' }
        });

        // Mark original as failed
        await db.updateTransactionStatus(
          transaction.id,
          'failed',
          { error: creditError.message, reversalId: reversal.id }
        );

        throw new Error('Transfer failed: credit operation failed, funds reversed');
      }
    } catch (debitError) {
      // Debit failed - mark transaction as failed
      logger.error({ error: debitError, transactionId: transaction.id }, 'Debit failed');
      
      await db.updateTransactionStatus(
        transaction.id,
        'failed',
        { error: debitError.message }
      );

      throw debitError;
    }
  }

  async getTransaction(id) {
    const transaction = await db.getTransactionById(id);
    if (!transaction) {
      throw new Error('Transaction not found');
    }
    return transaction;
  }

  async getTransactions(filters) {
    return db.getTransactions(filters);
  }

  async getAccountStatement(accountId, month) {
    const transactions = await db.getAccountStatement(accountId, month);
    
    // Generate summary
    const summary = {
      accountId,
      month,
      generatedAt: new Date().toISOString(),
      transactionCount: transactions.length,
      totalCredits: 0,
      totalDebits: 0
    };

    // Calculate totals
    transactions.forEach(t => {
      if (t.status === 'completed') {
        if (t.to_account_id === accountId) {
          summary.totalCredits += parseFloat(t.amount);
        }
        if (t.from_account_id === accountId) {
          summary.totalDebits += parseFloat(t.amount);
        }
      }
    });

    return {
      summary,
      transactions
    };
  }
}

export default new TransactionService();