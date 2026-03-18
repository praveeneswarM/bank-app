import cron from 'node-cron';
import emiService from '../services/emi.service.js';
import logger from '../config/logger.js';

// Run every day at 2 AM
const schedule = '0 2 * * *';

export const startEMICron = () => {
  logger.info('Starting EMI cron job', { schedule });
  
  cron.schedule(schedule, async () => {
    logger.info('Running EMI processing cron job');
    
    try {
      const results = await emiService.processDueEmis();
      logger.info('EMI cron job completed', results);
    } catch (error) {
      logger.error('EMI cron job failed', {
        error: error.message,
        stack: error.stack
      });
    }
  });
};

export default startEMICron;