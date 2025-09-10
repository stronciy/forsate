import express from 'express';
import emailLogsController from '../../controllers/emailLogsController.js';
import { adminOnly } from '../../middleware/auth.js';

const router = express.Router();

// Apply admin middleware to all routes
router.use(adminOnly);

/**
 * @route GET /api/v1/admin/email-logs
 * @desc Get email logs with filtering and pagination
 * @access Admin
 * @query {
 *   page?: number,
 *   limit?: number,
 *   status?: string,
 *   email_type?: string,
 *   recipient_type?: string,
 *   date_from?: string,
 *   date_to?: string,
 *   search?: string
 * }
 */
router.get('/', emailLogsController.getEmailLogs);

/**
 * @route GET /api/v1/admin/email-logs/stats
 * @desc Get email log statistics
 * @access Admin
 */
router.get('/stats', emailLogsController.getEmailLogStats);

/**
 * @route GET /api/v1/admin/email-logs/filters
 * @desc Get available filter options
 * @access Admin
 */
router.get('/filters', emailLogsController.getFilterOptions);

/**
 * @route POST /api/v1/admin/email-logs/retry
 * @desc Retry failed email
 * @access Admin
 */
router.post('/retry', emailLogsController.retryEmail);

/**
 * @route GET /api/v1/admin/email-logs/:id
 * @desc Get email log details by ID
 * @access Admin
 */
router.get('/:id', emailLogsController.getEmailLogById);

export default router;