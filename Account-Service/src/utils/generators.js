export const generateAccountNumber = () => {
  // Generate 16-digit account number
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 100000000).toString().padStart(8, '0');
  return (timestamp + random).slice(0, 16);
};

export const generateIFSCCode = (bankCode = 'NBNK', branchCode = '0000001') => {
  return `${bankCode}${branchCode}`.slice(0, 11);
};