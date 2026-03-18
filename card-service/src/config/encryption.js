import crypto from 'crypto';
import logger from './logger.js';
import dotenv from 'dotenv';

dotenv.config();

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;
const ALGORITHM = process.env.ENCRYPTION_ALGORITHM || 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

if (!ENCRYPTION_KEY) {
  logger.error('ENCRYPTION_KEY is not set in environment variables');
  process.exit(1);
}

if (ENCRYPTION_KEY.length !== 32) {
  logger.error('ENCRYPTION_KEY must be 32 characters long (256 bits)');
  process.exit(1);
}

/**
 * Encrypts a PAN (Primary Account Number) using AES-256-GCM
 * @param {string} text - The PAN to encrypt
 * @returns {string} Encrypted data in format iv:authTag:encryptedData
 */
export const encrypt = (text) => {
  try {
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY), iv, { 
      authTagLength: AUTH_TAG_LENGTH 
    });
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    // Combine iv + authTag + encrypted data
    return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
  } catch (error) {
    logger.error('Encryption failed', { error: error.message });
    throw new Error('Failed to encrypt sensitive data');
  }
};

/**
 * Decrypts an encrypted PAN
 * @param {string} encryptedText - Encrypted data in format iv:authTag:encryptedData
 * @returns {string} Decrypted PAN
 */
export const decrypt = (encryptedText) => {
  try {
    const [ivHex, authTagHex, encrypted] = encryptedText.split(':');
    
    if (!ivHex || !authTagHex || !encrypted) {
      throw new Error('Invalid encrypted text format');
    }
    
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    
    const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY), iv, { 
      authTagLength: AUTH_TAG_LENGTH 
    });
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    logger.error('Decryption failed', { error: error.message });
    throw new Error('Failed to decrypt sensitive data');
  }
};

/**
 * Generates a deterministic CVV for a card
 * @param {string} cardId - The card UUID
 * @param {string} accountId - The account UUID
 * @param {string} expiryDate - Card expiry date in MM/YY format
 * @returns {string} 3-digit CVV
 */
export const generateCVV = (cardId, accountId, expiryDate) => {
  try {
    const secret = process.env.CARD_SECRET;
    if (!secret) {
      throw new Error('CARD_SECRET is not configured');
    }
    
    // Deterministic CVV generation using card details + secret
    const data = `${cardId}:${accountId}:${expiryDate}:${secret}`;
    const hash = crypto.createHash('sha256').update(data).digest('hex');
    
    // Return first 3 digits for CVV
    const cvvNumber = parseInt(hash.substring(0, 8), 16) % 1000;
    return cvvNumber.toString().padStart(3, '0');
  } catch (error) {
    logger.error('CVV generation failed', { error: error.message });
    throw new Error('Failed to generate CVV');
  }
};

/**
 * Validates if a string is properly encrypted
 * @param {string} encryptedText - The encrypted text to validate
 * @returns {boolean} True if valid format
 */
export const isValidEncryptedFormat = (encryptedText) => {
  if (!encryptedText || typeof encryptedText !== 'string') return false;
  
  const parts = encryptedText.split(':');
  if (parts.length !== 3) return false;
  
  const [ivHex, authTagHex, encrypted] = parts;
  
  // Check if hex strings are valid length
  if (ivHex.length !== IV_LENGTH * 2) return false; // hex representation is double the bytes
  if (authTagHex.length !== AUTH_TAG_LENGTH * 2) return false;
  if (!encrypted || encrypted.length === 0) return false;
  
  // Check if they're valid hex
  const hexRegex = /^[0-9a-f]+$/i;
  if (!hexRegex.test(ivHex) || !hexRegex.test(authTagHex)) return false;
  
  return true;
};

/**
 * Rotates encryption key (re-encrypts data with new key)
 * @param {string} encryptedText - Data encrypted with old key
 * @param {string} oldKey - Old encryption key
 * @param {string} newKey - New encryption key
 * @returns {string} Data encrypted with new key
 */
export const rotateKey = (encryptedText, oldKey, newKey) => {
  try {
    // Decrypt with old key
    const [ivHex, authTagHex, encrypted] = encryptedText.split(':');
    
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    
    const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(oldKey), iv, { 
      authTagLength: AUTH_TAG_LENGTH 
    });
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    // Encrypt with new key
    const newIv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(newKey), newIv, { 
      authTagLength: AUTH_TAG_LENGTH 
    });
    
    let newEncrypted = cipher.update(decrypted, 'utf8', 'hex');
    newEncrypted += cipher.final('hex');
    
    const newAuthTag = cipher.getAuthTag();
    
    return newIv.toString('hex') + ':' + newAuthTag.toString('hex') + ':' + newEncrypted;
  } catch (error) {
    logger.error('Key rotation failed', { error: error.message });
    throw new Error('Failed to rotate encryption key');
  }
};

export default {
  encrypt,
  decrypt,
  generateCVV,
  isValidEncryptedFormat,
  rotateKey
};