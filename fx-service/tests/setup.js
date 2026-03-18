import { jest } from '@jest/globals';

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.PORT = 3001;
process.env.FX_API_URL = 'https://api.exchangerate.host';

// Increase timeout for tests
jest.setTimeout(30000);