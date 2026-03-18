export const CARD_STATUS = {
  ACTIVE: 'active',
  FROZEN: 'frozen',
  CLOSED: 'closed',
  EXPIRED: 'expired'
};

export const CARD_TYPE = {
  DEBIT: 'debit',
  CREDIT: 'credit'
};

export const TRANSACTION_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  DECLINED: 'declined',
  REVERSED: 'reversed'
};

export const TRANSACTION_TYPE = {
  PURCHASE: 'purchase',
  ATM_WITHDRAWAL: 'atm_withdrawal',
  REFUND: 'refund'
};

export const MERCHANT_CATEGORY_CODES = {
  GROCERY: '5411',
  RESTAURANT: '5812',
  RETAIL: '5311',
  TRAVEL: '4511',
  GAS: '5541'
};

export const ERROR_CODES = {
  INSUFFICIENT_FUNDS: 'INSUFFICIENT_FUNDS',
  CARD_FROZEN: 'CARD_FROZEN',
  LIMIT_EXCEEDED: 'LIMIT_EXCEEDED',
  CARD_EXPIRED: 'CARD_EXPIRED',
  INVALID_CARD: 'INVALID_CARD'
};

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
};