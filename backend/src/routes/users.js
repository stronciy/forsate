import express from 'express';
import { param, query } from 'express-validator';
import {
  getUserProfile,
  updateUserProfile,
  getUserStats,
  getUserTickets,
  getUserTransactions
} from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// All user routes require authentication
router.use(protect);

router.get('/profile', getUserProfile);
router.put('/profile', updateUserProfile);
router.get('/stats', getUserStats);
router.get('/tickets', getUserTickets);
router.get('/transactions', getUserTransactions);

export default router;
