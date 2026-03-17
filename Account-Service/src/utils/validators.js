export const isValidUUID = (uuid) => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
};

export const isValidAmount = (amount) => {
  return typeof amount === 'number' && 
         !isNaN(amount) && 
         isFinite(amount) && 
         amount > 0 && 
         Number(amount.toFixed(2)) === amount;
};

export const sanitizeAccount = (account) => {
  if (!account) return null;
  
  const { version, ...sanitizedAccount } = account;
  return sanitizedAccount;
};