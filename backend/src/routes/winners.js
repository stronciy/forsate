import express from 'express';
import { getRecentWinners, getLiveActivity } from '../controllers/winnersController.js';

const router = express.Router();

// Get recent winners
router.get('/', getRecentWinners);

// Get live activity
router.get('/activity', getLiveActivity);

export default router;
