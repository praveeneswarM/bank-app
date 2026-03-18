import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { upload } from '../config/multer.js';
import {
  initiateKYC,
  uploadDocument,
  getKYCStatus,
  getPendingKYC,
  reviewKYC
} from '../controllers/kyc.controller.js';

const router = Router();

// All KYC routes require authentication
router.use(authenticate);

router.post('/initiate', initiateKYC);
router.post('/upload', upload.single('document'), uploadDocument);
router.get('/status', getKYCStatus);

// Admin routes
router.get('/pending', getPendingKYC);
router.patch('/:id/review', reviewKYC);

export default router;