export const SERVICE_NAMES = {
  AUTH: 'auth-service',
  USER: 'user-service',
  ACCOUNT: 'account-service',
  TRANSACTION: 'transaction-service',
  PAYMENT: 'payment-service',
  LOAN: 'loan-service',
  NOTIFICATION: 'notification-service',
  CARD: 'card-service',
  AUDIT: 'audit-service',
  KYC: 'kyc-service',
  FX: 'fx-service'
};

export const SERVICE_ROUTES = {
  '/api/auth': { service: SERVICE_NAMES.AUTH, auth: false, roles: [] },
  '/api/users': { service: SERVICE_NAMES.USER, auth: true, roles: [] },
  '/api/accounts': { service: SERVICE_NAMES.ACCOUNT, auth: true, roles: [] },
  '/api/transactions': { service: SERVICE_NAMES.TRANSACTION, auth: true, roles: [] },
  '/api/payments': { service: SERVICE_NAMES.PAYMENT, auth: true, roles: [] },
  '/api/loans': { service: SERVICE_NAMES.LOAN, auth: true, roles: [] },
  '/api/notifications': { service: SERVICE_NAMES.NOTIFICATION, auth: true, roles: [] },
  '/api/cards': { service: SERVICE_NAMES.CARD, auth: true, roles: [] },
  '/api/audit': { service: SERVICE_NAMES.AUDIT, auth: true, roles: ['admin'] },
  '/api/kyc': { service: SERVICE_NAMES.KYC, auth: true, roles: [] },
  '/api/fx': { service: SERVICE_NAMES.FX, auth: true, roles: [] }
};

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER: 500,
  SERVICE_UNAVAILABLE: 503
};

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  INTERNAL_ERROR: 'INTERNAL_ERROR'
};