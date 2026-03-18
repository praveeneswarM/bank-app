/**
 * Application constants
 * @module constants
 */

export const TRANSACTION_TYPES = {
  TRANSFER: 'TRANSFER',
  BILL_PAYMENT: 'BILL_PAYMENT',
  CARD_PAYMENT: 'CARD_PAYMENT',
  INTEREST: 'INTEREST',
  FEE: 'FEE',
  DEPOSIT: 'DEPOSIT',
  WITHDRAWAL: 'WITHDRAWAL',
};

export const TRANSACTION_TYPE_LABELS = {
  [TRANSACTION_TYPES.TRANSFER]: 'Transfer',
  [TRANSACTION_TYPES.BILL_PAYMENT]: 'Bill Payment',
  [TRANSACTION_TYPES.CARD_PAYMENT]: 'Card Payment',
  [TRANSACTION_TYPES.INTEREST]: 'Interest Earned',
  [TRANSACTION_TYPES.FEE]: 'Fee',
  [TRANSACTION_TYPES.DEPOSIT]: 'Deposit',
  [TRANSACTION_TYPES.WITHDRAWAL]: 'Withdrawal',
};

export const LOAN_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  ACTIVE: 'ACTIVE',
  COMPLETED: 'COMPLETED',
  DEFAULTED: 'DEFAULTED',
  REJECTED: 'REJECTED',
};

export const LOAN_STATUS_LABELS = {
  [LOAN_STATUS.PENDING]: 'Pending Review',
  [LOAN_STATUS.APPROVED]: 'Approved',
  [LOAN_STATUS.ACTIVE]: 'Active',
  [LOAN_STATUS.COMPLETED]: 'Completed',
  [LOAN_STATUS.DEFAULTED]: 'Defaulted',
  [LOAN_STATUS.REJECTED]: 'Rejected',
};

export const LOAN_STATUS_VARIANTS = {
  [LOAN_STATUS.PENDING]: 'pending',
  [LOAN_STATUS.APPROVED]: 'info',
  [LOAN_STATUS.ACTIVE]: 'success',
  [LOAN_STATUS.COMPLETED]: 'success',
  [LOAN_STATUS.DEFAULTED]: 'error',
  [LOAN_STATUS.REJECTED]: 'error',
};

export const LOAN_TYPES = {
  PERSONAL: 'PERSONAL',
  HOME: 'HOME',
  AUTO: 'AUTO',
  EDUCATION: 'EDUCATION',
};

export const LOAN_TYPE_LABELS = {
  [LOAN_TYPES.PERSONAL]: 'Personal Loan',
  [LOAN_TYPES.HOME]: 'Home Loan',
  [LOAN_TYPES.AUTO]: 'Auto Loan',
  [LOAN_TYPES.EDUCATION]: 'Education Loan',
};

export const ACCOUNT_TYPES = {
  CHECKING: 'CHECKING',
  SAVINGS: 'SAVINGS',
  BUSINESS: 'BUSINESS',
  JOINT: 'JOINT',
};

export const ACCOUNT_TYPE_LABELS = {
  [ACCOUNT_TYPES.CHECKING]: 'Checking Account',
  [ACCOUNT_TYPES.SAVINGS]: 'Savings Account',
  [ACCOUNT_TYPES.BUSINESS]: 'Business Account',
  [ACCOUNT_TYPES.JOINT]: 'Joint Account',
};

export const KYC_STATUS = {
  NOT_STARTED: 'NOT_STARTED',
  PENDING: 'PENDING',
  IN_REVIEW: 'IN_REVIEW',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
};

export const KYC_STATUS_LABELS = {
  [KYC_STATUS.NOT_STARTED]: 'Not Started',
  [KYC_STATUS.PENDING]: 'Pending',
  [KYC_STATUS.IN_REVIEW]: 'In Review',
  [KYC_STATUS.VERIFIED]: 'Verified',
  [KYC_STATUS.REJECTED]: 'Rejected',
};

export const KYC_STATUS_VARIANTS = {
  [KYC_STATUS.NOT_STARTED]: 'default',
  [KYC_STATUS.PENDING]: 'pending',
  [KYC_STATUS.IN_REVIEW]: 'info',
  [KYC_STATUS.VERIFIED]: 'success',
  [KYC_STATUS.REJECTED]: 'error',
};

export const CARD_TYPES = {
  VIRTUAL: 'VIRTUAL',
  PHYSICAL: 'PHYSICAL',
};

export const CARD_TYPE_LABELS = {
  [CARD_TYPES.VIRTUAL]: 'Virtual Card',
  [CARD_TYPES.PHYSICAL]: 'Physical Card',
};

export const CARD_STATUS = {
  ACTIVE: 'ACTIVE',
  FROZEN: 'FROZEN',
  BLOCKED: 'BLOCKED',
  EXPIRED: 'EXPIRED',
};

export const CARD_STATUS_LABELS = {
  [CARD_STATUS.ACTIVE]: 'Active',
  [CARD_STATUS.FROZEN]: 'Frozen',
  [CARD_STATUS.BLOCKED]: 'Blocked',
  [CARD_STATUS.EXPIRED]: 'Expired',
};

export const CARD_STATUS_VARIANTS = {
  [CARD_STATUS.ACTIVE]: 'success',
  [CARD_STATUS.FROZEN]: 'warning',
  [CARD_STATUS.BLOCKED]: 'error',
  [CARD_STATUS.EXPIRED]: 'default',
};

export const NOTIFICATION_TYPES = {
  TRANSACTION: 'TRANSACTION',
  SECURITY: 'SECURITY',
  PROMOTION: 'PROMOTION',
  SYSTEM: 'SYSTEM',
  REMINDER: 'REMINDER',
};

export const NOTIFICATION_TYPE_LABELS = {
  [NOTIFICATION_TYPES.TRANSACTION]: 'Transaction',
  [NOTIFICATION_TYPES.SECURITY]: 'Security',
  [NOTIFICATION_TYPES.PROMOTION]: 'Promotion',
  [NOTIFICATION_TYPES.SYSTEM]: 'System',
  [NOTIFICATION_TYPES.REMINDER]: 'Reminder',
};

export const USER_ROLES = {
  USER: 'user',
  ADMIN: 'admin',
};

export const CURRENCIES = {
  USD: 'USD',
  EUR: 'EUR',
  GBP: 'GBP',
  JPY: 'JPY',
  CHF: 'CHF',
  CAD: 'CAD',
  AUD: 'AUD',
};

export const CURRENCY_SYMBOLS = {
  [CURRENCIES.USD]: '$',
  [CURRENCIES.EUR]: '€',
  [CURRENCIES.GBP]: '£',
  [CURRENCIES.JPY]: '¥',
  [CURRENCIES.CHF]: 'CHF',
  [CURRENCIES.CAD]: 'C$',
  [CURRENCIES.AUD]: 'A$',
};

export const DATE_FORMATS = {
  DISPLAY: 'MMM d, yyyy',
  DISPLAY_TIME: 'MMM d, yyyy h:mm a',
  API: "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",
  SHORT: 'MM/dd/yyyy',
};

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  PAGE_SIZES: [10, 20, 50, 100],
};

export const ACCOUNT_TYPE_OPTIONS = [
  { value: 'savings', label: 'Savings Account' },
  { value: 'current', label: 'Current Account' },
  { value: 'fixed deposit', label: 'Fixed Deposit' },
];

export const CARD_TYPE_OPTIONS = [
  { value: 'debit', label: 'Debit Card' },
  { value: 'credit', label: 'Credit Card' },
];