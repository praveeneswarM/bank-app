export const FRAUD_RULES = [
  { 
    id: 'HIGH_VALUE', 
    check: (tx) => tx.amount > 10000, 
    severity: 'high',
    description: 'Transaction amount exceeds $10,000'
  },
  { 
    id: 'VELOCITY_5_1H', 
    check: async (tx, ctx) => {
      const count = await ctx.getTransactionCount(tx.userId, 1);
      return count >= 5;
    }, 
    severity: 'medium',
    description: '5+ transactions in the last hour'
  },
  { 
    id: 'NEW_BENEFICIARY_LARGE', 
    check: async (tx, ctx) => {
      const isKnown = await ctx.isKnownBeneficiary(tx.userId, tx.beneficiaryId);
      return !isKnown && tx.amount > 5000;
    }, 
    severity: 'high',
    description: 'Large transaction to new beneficiary'
  },
  { 
    id: 'ROUND_AMOUNT',  
    check: (tx) => tx.amount % 1000 === 0 && tx.amount > 5000, 
    severity: 'low',
    description: 'Round amount > $5,000'
  },
  {
    id: 'UNUSUAL_HOUR',
    check: (tx) => {
      const hour = new Date(tx.timestamp).getHours();
      return hour >= 1 && hour <= 4; // 1 AM - 4 AM
    },
    severity: 'low',
    description: 'Transaction during unusual hours (1-4 AM)'
  }
];