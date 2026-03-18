import express from 'express';
import cardController from '../controllers/cardController.js';
import { validate, schemas } from '../middleware/validation.js';

const router = express.Router();

/**
 * @route   GET /cards
 * @desc    List user's cards (masked PAN)
 * @access  Private
 */
router.get('/', cardController.listCards);

/**
 * @route   GET /cards/:id
 * @desc    Get single card details
 * @access  Private
 */
router.get('/:id', cardController.getCard);

/**
 * @route   POST /cards/issue
 * @desc    Issue a new virtual card
 * @access  Private
 * @body    { accountId, type, limit? }
 */
router.post('/issue', validate(schemas.issueCard), cardController.issueCard);

/**
 * @route   PATCH /cards/:id/freeze
 * @desc    Toggle card freeze status (freeze/unfreeze)
 * @access  Private
 */
router.patch('/:id/freeze', cardController.toggleFreeze);

/**
 * @route   PATCH /cards/:id/limit
 * @desc    Update card spending limits
 * @access  Private
 * @body    { dailyLimit?, monthlyLimit? }
 */
router.patch('/:id/limit', validate(schemas.updateLimit), cardController.updateLimit);

/**
 * @route   POST /cards/:id/authorize
 * @desc    Simulate POS/online authorization and debit account
 * @access  Private
 * @body    { amount, merchant, merchantCategory }
 */
router.post('/:id/authorize', validate(schemas.authorize), cardController.authorize);

/**
 * @route   GET /cards/:id/transactions
 * @desc    Get card transaction history
 * @access  Private
 * @query   { page, limit, startDate, endDate }
 */
router.get('/:id/transactions', cardController.getTransactions);

export default router;