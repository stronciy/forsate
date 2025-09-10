import express from 'express';
import { body, param, query } from 'express-validator';
import {
  purchaseTickets,
  purchaseTicketsTest,
  getUserTickets,
  getTicket,
  cancelTicket
} from '../controllers/ticketController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

// Simple test endpoint to check if routing works
router.get('/test', (req, res) => {
  res.json({ success: true, message: 'Tickets route is working!' });
});

// Simple POST test endpoint without validation
router.post('/test-post', (req, res) => {
  res.json({ success: true, message: 'POST route is working!', body: req.body });
});

// Test endpoint for ticket purchase (no auth required) - MUST be before protect middleware
router.post('/purchase-test', [
  body('competitionId').isUUID().withMessage('Invalid competition ID'),
  body('quantity').isInt({ min: 1, max: 10 }).withMessage('Quantity must be between 1-10'),
  body('paymentMethod').optional().isIn(['card', 'bank_transfer', 'wallet', 'direct']).withMessage('Invalid payment method')
], validate, purchaseTicketsTest);

// All other ticket routes require authentication
router.use(protect);

router.post('/purchase', [
  body('competitionId').isUUID().withMessage('Invalid competition ID'),
  body('quantity').isInt({ min: 1, max: 10 }).withMessage('Quantity must be between 1-10'),
  body('paymentMethod').optional().isIn(['card', 'bank_transfer', 'wallet', 'direct']).withMessage('Invalid payment method')
], validate, purchaseTickets);

router.get('/my-tickets', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('status').optional().isIn(['purchased', 'won', 'lost', 'refunded', 'cancelled']),
  query('competitionId').optional().isUUID()
], validate, getUserTickets);

router.get('/user', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('status').optional().isIn(['active', 'completed', 'all']),
  query('competitionId').optional().isUUID()
], validate, getUserTickets);

router.get('/:id', [
  param('id').isUUID().withMessage('Invalid ticket ID')
], validate, getTicket);

router.delete('/:id', [
  param('id').isUUID().withMessage('Invalid ticket ID')
], validate, cancelTicket);

export default router;
