import crypto from 'crypto';

export const generateReference = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  const sequence = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  
  // Format: TXN-YYYYMMDD-XXXXX-XXXX
  const date = new Date();
  const dateStr = date.toISOString().slice(0,10).replace(/-/g, '');
  
  return `TXN${dateStr}${random}${sequence}`.slice(0, 25);
};

export const generateUTR = () => {
  const timestamp = Date.now().toString();
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  const bankCode = 'ICIC';
  const date = new Date();
  const dateStr = date.toISOString().slice(2,10).replace(/-/g, '');
  
  return `${bankCode}${dateStr}${timestamp.slice(-8)}${random}`.slice(0, 25);
};

export default {
  generateReference,
  generateUTR
};