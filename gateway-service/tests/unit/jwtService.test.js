import jwtService from '../../src/services/jwtService.js';
import jwt from 'jsonwebtoken';

// Mock private key for testing (in real tests, use test keys)
const TEST_PRIVATE_KEY = 'test-private-key';
const TEST_PUBLIC_KEY = 'test-public-key';

jest.mock('jsonwebtoken');

describe('JWTService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('verifyToken', () => {
    it('should return valid true when token is valid', () => {
      const mockDecoded = { userId: '123', role: 'user' };
      jwt.verify.mockReturnValue(mockDecoded);

      const result = jwtService.verifyToken('valid-token');

      expect(result.valid).toBe(true);
      expect(result.decoded).toEqual(mockDecoded);
    });

    it('should return valid false when token is invalid', () => {
      jwt.verify.mockImplementation(() => {
        throw new Error('Invalid token');
      });

      const result = jwtService.verifyToken('invalid-token');

      expect(result.valid).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle expired token', () => {
      jwt.verify.mockImplementation(() => {
        const error = new Error('jwt expired');
        error.name = 'TokenExpiredError';
        throw error;
      });

      const result = jwtService.verifyToken('expired-token');

      expect(result.valid).toBe(false);
      expect(result.error).toBe('TokenExpiredError');
    });
  });

  describe('extractTokenFromHeader', () => {
    it('should extract token from valid header', () => {
      const token = jwtService.extractTokenFromHeader('Bearer test-token');
      expect(token).toBe('test-token');
    });

    it('should return null for invalid header', () => {
      const token = jwtService.extractTokenFromHeader('Invalid header');
      expect(token).toBeNull();
    });

    it('should return null for missing header', () => {
      const token = jwtService.extractTokenFromHeader(null);
      expect(token).toBeNull();
    });
  });
});