import { encrypt, decrypt, generateCVV } from '../config/encryption.js';
import logger from '../config/logger.js';

class EncryptionService {
  encryptPAN(pan) {
    try {
      return encrypt(pan);
    } catch (error) {
      logger.error('Failed to encrypt PAN', { error: error.message });
      throw new Error('Encryption failed');
    }
  }
  
  decryptPAN(encryptedPAN) {
    try {
      return decrypt(encryptedPAN);
    } catch (error) {
      logger.error('Failed to decrypt PAN', { error: error.message });
      throw new Error('Decryption failed');
    }
  }
  
  generateCardCVV(cardId, accountId, expiryDate) {
    try {
      return generateCVV(cardId, accountId, expiryDate);
    } catch (error) {
      logger.error('Failed to generate CVV', { error: error.message });
      throw new Error('CVV generation failed');
    }
  }
  
  generateCardNumber() {
    // Generate a valid BIN + random digits with Luhn check
    // Using a test BIN (4xxxxx for Visa test cards)
    const bin = '411111'; // Test BIN
    const accountNumber = Math.floor(Math.random() * 1000000000).toString().padStart(9, '0');
    const partial = bin + accountNumber;
    
    // Calculate Luhn checksum
    let sum = 0;
    for (let i = 0; i < partial.length; i++) {
      let digit = parseInt(partial[i]);
      if (i % 2 === 0) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
    }
    
    const checksum = (10 - (sum % 10)) % 10;
    return partial + checksum;
  }
  
  generateExpiryDate() {
    const date = new Date();
    date.setFullYear(date.getFullYear() + 3); // 3 years from now
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear().toString().slice(-2);
    return `${month}/${year}`;
  }
}

export default new EncryptionService();