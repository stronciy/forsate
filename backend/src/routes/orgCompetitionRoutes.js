import express from 'express';
import {
  getOrgCompetitions,
  getOrgCompetition,
  createCompetition,
  updateCompetition,
  activateCompetition,
  conductCompetitionDraw,
  getOrgCompetitionStats,
  getOrgTicketSales,
  exportTicketSales,
  getOrgTicketDetails,
  markTicketAsWinner,
  sendTicketEmail,
  processTicketRefund,
  cancelCompetition
} from '../controllers/competitionController.js';
import competitionStatusController from '../controllers/competitionStatusController.js';
import {
  validateCreateCompetition,
  validateUpdateCompetition,
  validateGetCompetitions,
  validateCompetitionId
} from '../validators/competitionValidator.js';
import { protectOrg, requireOrgManager } from '../middleware/orgAuth.js';
import { uploadCompetitionMedia, deleteCompetitionMedia } from '../controllers/mediaController.js';
import upload from '../middleware/upload.js';

const router = express.Router();

// Apply authentication and authorization to all routes
router.use(protectOrg);
router.use(requireOrgManager);

// @route   GET /api/v1/org/competitions
// @desc    Get organization competitions
// @access  Private (Organization)
router.get('/', validateGetCompetitions, getOrgCompetitions);

// @route   GET /api/v1/org/competitions/stats
// @desc    Get organization competition statistics
// @access  Private (Organization)
router.get('/stats', getOrgCompetitionStats);

// @route   GET /api/v1/org/competitions/ticket-sales
// @desc    Get organization ticket sales (customers who bought tickets)
// @access  Private (Organization)
router.get('/ticket-sales', getOrgTicketSales);

// @route   GET /api/v1/org/competitions/ticket-sales/export
// @desc    Export ticket sales to Excel
// @access  Private (Organization)
router.get('/ticket-sales/export', exportTicketSales);

// @route   GET /api/v1/org/competitions/tickets/:ticketId
// @desc    Get detailed ticket information
// @access  Private (Organization)
router.get('/tickets/:ticketId', getOrgTicketDetails);

// @route   POST /api/v1/org/competitions/tickets/:ticketId/mark-winner
// @desc    Mark ticket as winner
// @access  Private (Organization)
router.post('/tickets/:ticketId/mark-winner', markTicketAsWinner);

// @route   POST /api/v1/org/competitions/tickets/:ticketId/send-email
// @desc    Send ticket details via email
// @access  Private (Organization)
router.post('/tickets/:ticketId/send-email', sendTicketEmail);

// @route   POST /api/v1/org/competitions/tickets/:ticketId/refund
// @desc    Process ticket refund
// @access  Private (Organization)
router.post('/tickets/:ticketId/refund', processTicketRefund);

// @route   GET /api/v1/org/competitions/:id
// @desc    Get single competition details
// @access  Private (Organization)
router.get('/:id', validateCompetitionId, getOrgCompetition);

// @route   POST /api/v1/org/competitions
// @desc    Create new competition
// @access  Private (Organization)
router.post('/', validateCreateCompetition, createCompetition);

// @route   PUT /api/v1/org/competitions/:id
// @desc    Update competition
// @access  Private (Organization)
router.put('/:id', validateUpdateCompetition, updateCompetition);

// @route   PATCH /api/v1/org/competitions/:id/activate
// @desc    Activate competition
// @access  Private (Organization)
router.patch('/:id/activate', validateCompetitionId, activateCompetition);

// @route   POST /api/v1/org/competitions/:id/draw
// @desc    Conduct competition draw
// @access  Private (Organization)
router.post('/:id/draw', validateCompetitionId, conductCompetitionDraw);

// @route   POST /api/v1/org/competitions/:id/cancel
// @desc    Cancel competition with mandatory reason and automatic refunds
// @access  Private (Organization)
router.post('/:id/cancel', validateCompetitionId, cancelCompetition);

// @route   POST /api/v1/org/competitions/:id/media
// @desc    Upload media files for competition
// @access  Private (Organization)
router.post('/:id/media', validateCompetitionId, upload.array('media', 10), uploadCompetitionMedia);

// @route   DELETE /api/v1/org/competitions/:id/media/:mediaId
// @desc    Delete media file from competition
// @access  Private (Organization)
router.delete('/:id/media/:mediaId', validateCompetitionId, deleteCompetitionMedia);

// @route   POST /api/v1/org/competitions/:id/under-draw
// @desc    Set competition status to under_draw (Organization)
// @access  Private (Organization)
router.post('/:id/under-draw', validateCompetitionId, competitionStatusController.setUnderDraw);

// @route   POST /api/v1/org/competitions/:id/live
// @desc    Set competition status to live (Organization)
// @access  Private (Organization)
router.post('/:id/live', validateCompetitionId, competitionStatusController.setLive);

// @route   POST /api/v1/org/competitions/:id/complete
// @desc    Complete competition with winner (Organization)
// @access  Private (Organization)
router.post('/:id/complete', validateCompetitionId, competitionStatusController.completeCompetition);

export default router;
