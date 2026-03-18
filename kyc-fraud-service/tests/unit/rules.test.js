import { FRAUD_RULES } from '../../src/rules/fraud.rules.js';

describe('Fraud Rules', () => {
  describe('HIGH_VALUE rule', () => {
    const rule = FRAUD_RULES.find(r => r.id === 'HIGH_VALUE');

    it('should flag transactions over $10,000', () => {
      expect(rule.check({ amount: 15000 })).toBe(true);
      expect(rule.check({ amount: 10000 })).toBe(false);
      expect(rule.check({ amount: 5000 })).toBe(false);
    });
  });

  describe('ROUND_AMOUNT rule', () => {
    const rule = FRAUD_RULES.find(r => r.id === 'ROUND_AMOUNT');

    it('should flag round amounts over $5,000', () => {
      expect(rule.check({ amount: 6000 })).toBe(true);
      expect(rule.check({ amount: 6000.50 })).toBe(false);
      expect(rule.check({ amount: 4000 })).toBe(false);
    });
  });

  describe('UNUSUAL_HOUR rule', () => {
    const rule = FRAUD_RULES.find(r => r.id === 'UNUSUAL_HOUR');

    it('should flag transactions between 1-4 AM', () => {
      const tx1 = { timestamp: new Date('2024-01-01T02:30:00Z') };
      const tx2 = { timestamp: new Date('2024-01-01T10:30:00Z') };
      
      expect(rule.check(tx1)).toBe(true);
      expect(rule.check(tx2)).toBe(false);
    });
  });
});