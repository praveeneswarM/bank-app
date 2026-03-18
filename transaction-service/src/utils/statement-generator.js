export const generateStatementJson = (transactions, accountId, month) => {
  const openingBalance = calculateOpeningBalance(transactions, accountId);
  const closingBalance = calculateClosingBalance(transactions, accountId);
  
  const summary = {
    accountId,
    month,
    generatedAt: new Date().toISOString(),
    openingBalance,
    closingBalance,
    totalCredits: calculateTotalCredits(transactions, accountId),
    totalDebits: calculateTotalDebits(transactions, accountId),
    transactionCount: transactions.length
  };

  const entries = transactions.map(t => ({
    date: t.created_at,
    reference: t.reference_no,
    description: t.description,
    type: t.type,
    debit: t.from_account_id === accountId ? t.amount : 0,
    credit: t.to_account_id === accountId ? t.amount : 0,
    balance: calculateRunningBalance(transactions, t, accountId)
  }));

  return {
    summary,
    entries
  };
};

export const generateStatementPdf = async (jsonStatement) => {
  // In a real implementation, you would use a PDF generation library like pdfkit
  // This is a placeholder
  return Buffer.from(JSON.stringify(jsonStatement));
};

const calculateOpeningBalance = (transactions, accountId) => {
  // Implementation would calculate balance before first transaction
  return 0;
};

const calculateClosingBalance = (transactions, accountId) => {
  // Implementation would calculate balance after last transaction
  return 0;
};

const calculateTotalCredits = (transactions, accountId) => {
  return transactions
    .filter(t => t.to_account_id === accountId && t.status === 'completed')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);
};

const calculateTotalDebits = (transactions, accountId) => {
  return transactions
    .filter(t => t.from_account_id === accountId && t.status === 'completed')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);
};

const calculateRunningBalance = (transactions, currentTransaction, accountId) => {
  // Implementation would calculate running balance
  return 0;
};

export default {
  generateStatementJson,
  generateStatementPdf
};