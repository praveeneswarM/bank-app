export const PAYMENT_STATUS = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED'
};

export const PAYMENT_TYPE = {
  TRANSFER: 'TRANSFER',
  BILL_PAY: 'BILL_PAY',
  UPI: 'UPI'
};

export const SERVICE_NAME = 'payment-service';
export const PORT = process.env.PORT || 3005;