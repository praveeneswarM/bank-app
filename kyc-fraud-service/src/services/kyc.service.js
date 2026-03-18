import fs from 'fs/promises';
import path from 'path';
import * as kycModel from '../models/kyc.model.js';
import logger from '../config/logger.js';

class KYCService {
  async initiateKYC(userId, data) {
    const existing = await kycModel.findKYCByUserId(userId);
    if (existing && existing.status === 'pending') {
      throw new Error('KYC process already pending');
    }

    return await kycModel.createKYC(userId, data);
  }

  async uploadDocument(userId, file, documentSide) {
    const kyc = await kycModel.findKYCByUserId(userId);
    if (!kyc) {
      throw new Error('KYC process not initiated');
    }

    if (kyc.status !== 'pending') {
      throw new Error(`KYC already ${kyc.status}`);
    }

    const documentData = {
      filename: file.filename,
      filePath: file.path,
      fileSize: file.size,
      mimeType: file.mimetype,
      documentSide
    };

    const document = await kycModel.addDocument(kyc.id, userId, documentData);

    // Optionally trigger document verification (would integrate with external service)
    await this.triggerVerification(kyc.id, document);

    return document;
  }

  async getKYCStatus(userId) {
    const kyc = await kycModel.findKYCByUserId(userId);
    
    if (!kyc) {
      return {
        status: 'not_started',
        message: 'KYC process not initiated'
      };
    }

    return {
      status: kyc.status,
      documentType: kyc.document_type,
      submittedAt: kyc.created_at,
      documents: kyc.documents,
      remarks: kyc.remarks
    };
  }

  async getPendingKYC(page, limit) {
    return await kycModel.getPendingKYC(page, limit);
  }

  async reviewKYC(kycId, decision, remarks, reviewerId) {
    const status = decision === 'approved' ? 'approved' : 'rejected';
    const kyc = await kycModel.updateKYCStatus(kycId, status, reviewerId, remarks);

    // If approved, you might trigger notifications or update user status
    if (decision === 'approved') {
      await this.onKYCApproved(kyc);
    }

    return kyc;
  }

  async triggerVerification(kycId, document) {
    // Simulate async verification (would integrate with third-party service)
    logger.info('Document verification triggered', { kycId, documentId: document.id });
    
    // In production, you'd queue this for processing
    setTimeout(async () => {
      try {
        // Mock verification result
        const verified = Math.random() > 0.2; // 80% success rate
        
        if (verified) {
          logger.info('Document auto-verified', { kycId, documentId: document.id });
        } else {
          logger.warn('Document verification failed', { kycId, documentId: document.id });
        }
      } catch (error) {
        logger.error('Document verification failed', { kycId, documentId: document.id, error: error.message });
      }
    }, 5000);
  }

  async onKYCApproved(kyc) {
    // Notify user service or send email
    logger.info('KYC approved', { userId: kyc.user_id, kycId: kyc.id });
  }
}

export default new KYCService();