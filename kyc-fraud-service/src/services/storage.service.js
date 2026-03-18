import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import logger from '../config/logger.js';

class StorageService {
  constructor() {
    this.basePath = process.env.UPLOAD_PATH || path.join(process.cwd(), 'uploads');
  }

  async saveFile(file, userId) {
    const hash = crypto.createHash('sha256');
    const fileBuffer = await fs.readFile(file.path);
    hash.update(fileBuffer);
    const fileHash = hash.digest('hex');

    const extension = path.extname(file.originalname);
    const filename = `${userId}-${Date.now()}-${fileHash}${extension}`;
    const filePath = path.join(this.basePath, filename);

    await fs.rename(file.path, filePath);

    logger.debug('File saved', { filename, userId, size: file.size });

    return {
      filename,
      path: filePath,
      hash: fileHash,
      size: file.size,
      mimetype: file.mimetype
    };
  }

  async getFile(filename) {
    const filePath = path.join(this.basePath, filename);
    
    try {
      await fs.access(filePath);
      return filePath;
    } catch {
      throw new Error('File not found');
    }
  }

  async deleteFile(filename) {
    const filePath = path.join(this.basePath, filename);
    
    try {
      await fs.unlink(filePath);
      logger.debug('File deleted', { filename });
    } catch (error) {
      logger.error('Failed to delete file', { filename, error: error.message });
    }
  }

  async cleanupOldFiles(days = 30) {
    const files = await fs.readdir(this.basePath);
    const now = Date.now();
    const maxAge = days * 24 * 60 * 60 * 1000;

    for (const file of files) {
      const filePath = path.join(this.basePath, file);
      const stats = await fs.stat(filePath);
      
      if (now - stats.mtimeMs > maxAge) {
        await this.deleteFile(file);
      }
    }
  }
}

export default new StorageService();