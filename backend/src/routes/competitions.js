import express from 'express';
import { query, param } from 'express-validator';
import {
  getCompetitions,
  getCompetition,
  getActiveCompetitions,
  getFeaturedCompetitions,
  getCompetitionStats,
  searchCompetitions,
  createCompetition,
  createPublicCompetition,
  getCompetitionsWithImages
} from '../controllers/competitionController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1-50'),
  query('status').optional().isIn(['draft', 'active', 'ended', 'drawn', 'cancelled']),
  query('category').optional().isIn(['luxury', 'standard', 'premium', 'special']),
  query('prizeType').optional().isIn(['car', 'apartment', 'cash', 'other']),
  query('sortBy').optional().isIn(['createdAt', 'startDate', 'endDate', 'ticketPrice', 'totalTickets']),
  query('sortOrder').optional().isIn(['asc', 'desc'])
], getCompetitions);

router.get('/active', getActiveCompetitions);
router.get('/featured', getFeaturedCompetitions);
router.get('/with-images', getCompetitionsWithImages);

router.get('/search', [
  query('q').notEmpty().withMessage('Search query is required'),
  query('lang').optional().isIn(['en', 'ar']).withMessage('Language must be en or ar')
], searchCompetitions);

router.get('/:id', [
  param('id').isUUID().withMessage('Invalid competition ID')
], getCompetition);

router.get('/:id/stats', [
  param('id').isUUID().withMessage('Invalid competition ID')
], getCompetitionStats);

// @route   POST /api/v1/competitions
// @desc    Create new competition (public endpoint for testing)
// @access  Public
router.post('/', createPublicCompetition);

export default router;
