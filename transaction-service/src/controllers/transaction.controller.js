import transactionService from '../services/transaction.service.js';
import { generateStatementJson } from '../utils/statement-generator.js';
import logger from '../config/logger.js';

export const getTransactions = async (req, res) => {
  const {
    accountId,
    from: fromDate,
    to: toDate,
    type,
    status,
    page,
    limit
  } = req.query;

  const filters = {
    accountId,
    fromDate,
    toDate,
    type,
    status,
    page: page ? parseInt(page) : 1,
    limit: limit ? parseInt(limit) : 20
  };

  const result = await transactionService.getTransactions(filters);

  res.json({
    success: true,
    data: result
  });
};

export const getTransactionById = async (req, res) => {
  const { id } = req.params;

  const transaction = await transactionService.getTransaction(id);

  res.json({
    success: true,
    data: transaction
  });
};

export const createInternalTransfer = async (req, res) => {
  const transferData = {
    fromAccountId: req.body.fromAccountId,
    toAccountId: req.body.toAccountId,
    amount: req.body.amount,
    currency: req.body.currency,
    description: req.body.description,
    metadata: req.body.metadata,
    idempotencyKey: req.headers['idempotency-key']
  };

  const transaction = await transactionService.createInternalTransfer(transferData);

  res.status(201).json({
    success: true,
    data: transaction
  });
};

export const getAccountStatement = async (req, res) => {
  const { accountId } = req.query;
  const { month } = req.query;
  const { format = 'json' } = req.query;

  if (!accountId || !month) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_PARAMETERS',
        message: 'accountId and month are required'
      }
    });
  }

  const statementData = await transactionService.getAccountStatement(accountId, month);

  if (format.toLowerCase() === 'pdf') {
    const jsonStatement = generateStatementJson(statementData.transactions, accountId, month);
    // In production, generate PDF and send as attachment
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=statement-${accountId}-${month}.pdf`);
    // res.send(pdfBuffer);
    res.json({ success: true, data: { message: 'PDF generation placeholder' } });
  } else {
    res.json({
      success: true,
      data: statementData
    });
  }
};