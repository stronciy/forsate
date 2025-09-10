import express from 'express';
import {
  getEmailSettings,
  getDefaultEmailSettings,
  saveEmailSettings,
  testEmailSettings,
  deleteEmailSettings,
  getEmailLogs,
  retryEmail
} from '../controllers/emailSettingsController.js';
import { adminOnly } from '../middleware/auth.js';
import { validateEmailSettings } from '../middleware/validation.js';
import rateLimit from 'express-rate-limit';

const router = express.Router();

// Rate limiting for email operations (increased limits for testing)
const emailTestLimit = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 20, // limit each organization to 20 test emails per windowMs
  message: {
    success: false,
    message: 'Too many email test requests, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const emailSettingsLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // limit each organization to 20 settings requests per windowMs
  message: {
    success: false,
    message: 'Too many email settings requests, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply authentication middleware to all routes
router.use(adminOnly);

// Apply rate limiting (temporarily disabled for testing)
// router.use(emailSettingsLimit);

/**
 * @route   GET /api/v1/admin/email-settings
 * @desc    Get all email settings for the organization
 * @access  Private (Organization Admin)
 */
router.get('/', getEmailSettings);

/**
 * @route   GET /api/v1/admin/email-settings/default
 * @desc    Get default email settings for the organization
 * @access  Private (Organization Admin)
 */
router.get('/default', getDefaultEmailSettings);

/**
 * @route   PUT /api/v1/admin/email-settings
 * @desc    Create or update email settings
 * @access  Private (Organization Admin)
 */
router.put('/', validateEmailSettings, saveEmailSettings);

/**
 * @route   POST /api/v1/admin/email-settings/test
 * @desc    Test email configuration
 * @access  Private (Organization Admin)
 */
router.post('/test', testEmailSettings); // Temporarily removed rate limiting

/**
 * @route   DELETE /api/v1/admin/email-settings/:id
 * @desc    Delete email settings
 * @access  Private (Organization Admin)
 */
router.delete('/:id', deleteEmailSettings);

/**
 * @route   POST /api/v1/admin/email-settings/logs/retry
 * @desc    Retry sending a failed or pending email
 * @access  Private (Organization Admin)
 */
router.post('/logs/retry', retryEmail); // Temporarily removed rate limiting

/**
 * @route   GET /api/v1/admin/email-settings/logs
 * @desc    Get email logs for the organization
 * @access  Private (Organization Admin)
 */
router.get('/logs', getEmailLogs);

export default router;
