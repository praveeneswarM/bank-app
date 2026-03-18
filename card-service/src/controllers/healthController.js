import logger from '../config/logger.js';

const healthController = {
  /**
   * Basic health check endpoint
   * GET /health
   */
  check: async (req, res) => {
    const serviceName = process.env.SERVICE_NAME || 'card-service';
    
    // Use logger if available, otherwise console
    if (req.log && req.log.info) {
      req.log.info('Health check requested');
    } else {
      console.log('Health check requested');
    }
    
    res.json({
      success: true,
      data: {
        status: 'ok',
        service: serviceName,
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
      }
    });
  },

  /**
   * Liveness probe for Kubernetes
   * GET /health/live
   */
  liveness: async (req, res) => {
    res.status(200).json({
      success: true,
      data: {
        status: 'alive',
        timestamp: new Date().toISOString()
      }
    });
  },

  /**
   * Readiness probe for Kubernetes
   * GET /health/ready
   */
  readiness: async (req, res) => {
    res.status(200).json({
      success: true,
      data: {
        status: 'ready',
        timestamp: new Date().toISOString()
      }
    });
  }
};

export default healthController;