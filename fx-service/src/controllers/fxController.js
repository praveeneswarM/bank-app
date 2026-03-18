import fxService from '../services/fxService.js';
import logger from '../config/logger.js';

class FxController {
  async getRates(req, res) {
    const { base = 'USD' } = req.query;
    
    const rates = await fxService.getRates(base);
    
    logger.info('Rates fetched', { requestId: req.id, base });
    
    res.json({
      success: true,
      data: {
        base,
        rates,
        timestamp: new Date().toISOString(),
      },
    });
  }

  async convert(req, res) {
    const { from, to, amount } = req.query;
    
    const result = await fxService.convert(from, to, parseFloat(amount));
    
    logger.info('Conversion completed', { 
      requestId: req.id, 
      from, 
      to, 
      amount 
    });
    
    res.json({
      success: true,
      data: result,
    });
  }

  async getHistory(req, res) {
    const { pair, days = 30 } = req.query;
    
    const history = await fxService.getHistory(pair, parseInt(days));
    
    logger.info('History fetched', { requestId: req.id, pair, days });
    
    res.json({
      success: true,
      data: history,
    });
  }

  async getSupportedCurrencies(req, res) {
    const currencies = fxService.getSupportedCurrencies();
    
    res.json({
      success: true,
      data: {
        count: currencies.length,
        currencies,
      },
    });
  }
}

export default new FxController();