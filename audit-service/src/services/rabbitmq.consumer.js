import { getChannel } from '../config/rabbitmq.js';
import AuditService from './audit.service.js';
import logger from '../config/logger.js';

export const startConsumer = async () => {
  try {
    const channel = getChannel();
    
    await channel.consume('audit_logs', async (msg) => {
      if (!msg) return;
      
      try {
        const event = JSON.parse(msg.content.toString());
        
        // Transform event to audit entry
        const auditEntry = {
          event_type: event.type,
          actor_id: event.actor?.id,
          actor_type: event.actor?.type || 'system',
          target_id: event.target?.id,
          target_type: event.target?.type,
          payload: event.payload || {},
          ip_address: event.metadata?.ipAddress
        };
        
        await AuditService.createAuditEntry(auditEntry);
        channel.ack(msg);
        
        logger.debug('Processed audit event', { eventType: event.type });
      } catch (error) {
        logger.error('Failed to process audit event', { 
          error: error.message,
          msg: msg.content.toString() 
        });
        // Reject but don't requeue to avoid poison pill
        channel.reject(msg, false);
      }
    });
    
    logger.info('RabbitMQ consumer started');
  } catch (error) {
    logger.error('Failed to start consumer', { error: error.message });
    throw error;
  }
};