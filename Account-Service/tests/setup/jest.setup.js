// Add any global test setup here
import { jest } from '@jest/globals';

// Mock environment variables
process.env.NODE_ENV = 'test';
process.env.SERVICE_NAME = 'account-service-test';
process.env.LOG_LEVEL = 'error';

// Global test timeout
jest.setTimeout(10000);