import { FRAUD_RULES } from '../rules/fraud.rules.js';
import * as fraudModel from '../models/fraudAlert.model.js';
import logger from '../config/logger.js';

class FraudService {
  constructor() {
    this.rules = FRAUD_RULES;
  }

  async checkTransaction(transaction) {
    const alerts = [];
    const context = this.createContext(transaction.userId);

    for (const rule of this.rules) {
      try {
        const isFlagged = await this.evaluateRule(rule, transaction, context);
        
        if (isFlagged) {
          const alert = await fraudModel.createFraudAlert({
            userId: transaction.userId,
            transactionId: transaction.id || null,
            ruleId: rule.id,
            severity: rule.severity,
            amount: transaction.amount,
            currency: transaction.currency,
            metadata: {
              rule: rule.id,
              description: rule.description,
              transaction
            }
          });

          alerts.push(alert);
          
          // Publish event (would use message broker in production)
          await this.publishFraudAlert(alert, transaction);
        }
      } catch (error) {
        logger.error('Rule evaluation failed', {
          ruleId: rule.id,
          error: error.message,
          transaction
        });
      }
    }

    return {
      flagged: alerts.length > 0,
      alerts,
      transactionId: transaction.id
    };
  }

  async evaluateRule(rule, transaction, context) {
    if (typeof rule.check === 'function') {
      return await rule.check(transaction, context);
    }
    return false;
  }

  createContext(userId) {
    return {
      getTransactionCount: async (userId, hours) => {
        return await fraudModel.getUserTransactionCount(userId, hours);
      },
      isKnownBeneficiary: async (userId, beneficiaryId) => {
        // In production, query beneficiary history
        // This is a mock implementation
        const count = await fraudModel.getUserTransactionCount(userId, 24 * 30); // Last 30 days
        return count > 0;
      }
    };
  }

  async getFraudAlerts(page, limit, filters) {
    return await fraudModel.getFraudAlerts(page, limit, filters);
  }

  async resolveAlert(alertId, resolution, notes, resolvedBy) {
    return await fraudModel.updateAlertStatus(alertId, resolution, notes, resolvedBy);
  }

  async publishFraudAlert(alert, transaction) {
    // In production, publish to Kafka/RabbitMQ
    logger.info('Fraud alert published', {
      alertId: alert.id,
      ruleId: alert.rule_id,
      severity: alert.severity,
      userId: transaction.userId,
      amount: transaction.amount
    });

    // Simulate event publishing
    // await eventBus.publish('fraud.alert', { alert, transaction });
  }
}

export default new FraudService();