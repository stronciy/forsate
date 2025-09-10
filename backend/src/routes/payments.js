import express from 'express';
import { body, param } from 'express-validator';
import {
  createPaymentIntent,
  confirmPayment,
  getPaymentStatus,
  refundPayment,
  getPaymentHistory
} from '../controllers/paymentController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// All payment routes require authentication
router.use(protect);

router.post('/create-intent', [
  body('amount').isNumeric().withMessage('Amount must be numeric'),
  body('currency').isIn(['JOD', 'USD']).withMessage('Invalid currency'),
  body('competitionId').isMongoId().withMessage('Invalid competition ID'),
  body('ticketQuantity').isInt({ min: 1, max: 10 }).withMessage('Invalid ticket quantity')
], createPaymentIntent);

router.post('/confirm', [
  body('paymentIntentId').notEmpty().withMessage('Payment intent ID is required'),
  body('paymentMethodId').notEmpty().withMessage('Payment method ID is required')
], confirmPayment);

router.get('/status/:paymentId', [
  param('paymentId').notEmpty().withMessage('Payment ID is required')
], getPaymentStatus);

router.post('/refund/:paymentId', [
  param('paymentId').notEmpty().withMessage('Payment ID is required'),
  body('reason').optional().isString()
], refundPayment);

router.get('/history', getPaymentHistory);

export default router;
