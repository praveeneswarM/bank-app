import axios from 'axios';
import { getServiceUrl } from '../config/routes.js';
import logger from '../config/logger.js';
import { HTTP_STATUS } from '../config/constants.js';

class ProxyService {
  constructor() {
    this.timeout = 30000; // 30 seconds
    this.maxRetries = 3;
  }

  async forwardRequest(serviceName, req) {
    const targetUrl = getServiceUrl(serviceName);
    
    if (!targetUrl) {
      throw new Error(`No URL configured for service: ${serviceName}`);
    }

    // Construct full URL
    const url = new URL(req.path.replace(/^\/api\/[^\/]+/, ''), targetUrl);
    
    // Add query parameters
    Object.entries(req.query).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });

    const config = {
      method: req.method,
      url: url.toString(),
      headers: {
        'Content-Type': req.headers['content-type'],
        'Accept': req.headers['accept'],
        'Authorization': req.headers['authorization'],
        'X-Request-Id': req.id,
        'X-User-Id': req.userId,
        'X-User-Role': req.userRole
      },
      data: req.body,
      timeout: this.timeout,
      validateStatus: () => true // Don't throw on any status
    };

    let lastError;
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        logger.debug('Forwarding request', {
          service: serviceName,
          attempt,
          url: config.url
        });

        const response = await axios(config);
        
        return {
          status: response.status,
          data: response.data,
          headers: response.headers
        };
      } catch (error) {
        lastError = error;
        
        if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
          logger.warn('Service unavailable, retrying', {
            service: serviceName,
            attempt,
            error: error.message
          });
          
          // Exponential backoff
          if (attempt < this.maxRetries) {
            await new Promise(resolve => 
              setTimeout(resolve, Math.pow(2, attempt) * 100)
            );
            continue;
          }
        }
        
        break;
      }
    }

    // All retries failed
    logger.error('All proxy attempts failed', {
      service: serviceName,
      error: lastError.message
    });

    throw lastError;
  }

  async healthCheck(serviceName) {
    try {
      const targetUrl = getServiceUrl(serviceName);
      
      const response = await axios.get(`${targetUrl}/health`, {
        timeout: 5000
      });

      return {
        service: serviceName,
        status: 'healthy',
        url: targetUrl,
        responseTime: response.headers['x-response-time']
      };
    } catch (error) {
      return {
        service: serviceName,
        status: 'unhealthy',
        url: getServiceUrl(serviceName),
        error: error.message
      };
    }
  }

  async checkAllServices() {
    const services = [
      'auth', 'user', 'account', 'transaction', 'payment',
      'loan', 'notification', 'card', 'audit', 'kyc', 'fx'
    ];

    const checks = services.map(service => 
      this.healthCheck(`${service}-service`)
    );

    const results = await Promise.allSettled(checks);
    
    return results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value;
      }
      return {
        service: `${services[index]}-service`,
        status: 'unknown',
        error: result.reason.message
      };
    });
  }
}

export default new ProxyService();