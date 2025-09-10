import express from 'express';
import {
  getAvailableCompetitions,
  getCompetitionDetails,
  purchaseTickets,
  getUserTickets,
  getPurchaseHistory
} from '../controllers/ticketPurchaseController.js';
import { purchaseTicketsTest } from '../controllers/ticketController.js';
import { authenticateUser, requireEmailVerification, optionalUserAuth } from '../middleware/userAuth.js';
import { rateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Public routes (no authentication required)
router.get('/competitions', optionalUserAuth, getAvailableCompetitions);
router.get('/competitions/:competitionId', optionalUserAuth, getCompetitionDetails);

// Test route for purchase without authentication (for testing purposes)
router.post('/purchase-test-no-auth', purchaseTicketsTest);

// Protected routes (authentication required)
router.post('/purchase', 
  authenticateUser, 
  requireEmailVerification,
  rateLimiter(5, 15), // 5 purchases per 15 minutes
  purchaseTickets
);

// Test route for purchase without email verification (for testing purposes)
router.post('/purchase-test', 
  authenticateUser, 
  rateLimiter(5, 15), // 5 purchases per 15 minutes
  purchaseTickets
);

router.get('/tickets', 
  authenticateUser, 
  rateLimiter(20, 15), // 20 requests per 15 minutes
  getUserTickets
);

router.get('/history', 
  authenticateUser, 
  rateLimiter(20, 15), // 20 requests per 15 minutes
  getPurchaseHistory
);

export default router;
