import express from 'express';
import { body } from 'express-validator';
import {
  createOrder,
  getUserOrders,
  getOrderById
} from '../controllers/orderController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Validation rules
const createOrderValidation = [
  body('items').isArray({ min: 1 }).withMessage('Items array is required and must not be empty'),
  body('items.*.competitionId').isUUID().withMessage('Valid competition ID is required'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be a positive integer'),
  body('paymentMethod').optional().isIn(['card', 'bank_transfer', 'cash', 'direct']).withMessage('Invalid payment method')
];

// All routes require authentication
router.use(protect);

// Create new order
router.post('/', createOrderValidation, createOrder);

// Get user orders
router.get('/', getUserOrders);

// Get specific order
router.get('/:orderId', getOrderById);

export default router;
