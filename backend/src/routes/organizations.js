import express from 'express';
import {
  registerOrganization,
  loginOrganization,
  verifyOrganizationEmail,
  resendEmailVerification,
  getPendingOrganizations,
  updateOrganizationStatus,
  getAllOrganizations,
  getOrganizationNotifications,
  forgotPassword,
  resetPassword,
  getPublicOrganizations,
  verifyOrganizationEmailAdmin
} from '../controllers/organizationController.js';
import { authenticateToken, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// Test route
router.get('/test', (req, res) => {
  res.json({ message: 'Organizations route working!' });
});

// @route   GET /api/v1/organizations/public
// @desc    Get public organizations list
// @access  Public
router.get('/public', getPublicOrganizations);

// @route   POST /api/v1/organizations/register
// @desc    Register new organization
// @access  Public
router.post('/register', registerOrganization);

// @route   POST /api/v1/organizations/login
// @desc    Organization login
// @access  Public
router.post('/login', loginOrganization);

// @route   POST /api/v1/organizations/verify-email
// @desc    Verify organization email
// @access  Public
router.post('/verify-email', verifyOrganizationEmail);

// @route   POST /api/v1/organizations/resend-verification
// @desc    Resend email verification
// @access  Public
router.post('/resend-verification', resendEmailVerification);

// @route   POST /api/v1/organizations/forgot-password
// @desc    Request password reset for organization
// @access  Public
router.post('/forgot-password', forgotPassword);

// @route   POST /api/v1/organizations/reset-password
// @desc    Reset organization password
// @access  Public
router.post('/reset-password', resetPassword);

// Admin routes
// @route   GET /api/v1/organizations/admin/pending
// @desc    Get pending organizations (Admin only)
// @access  Private (Admin)
router.get('/admin/pending', adminOnly, getPendingOrganizations);

// @route   GET /api/v1/organizations/admin/all
// @desc    Get all organizations for admin panel
// @access  Private (Admin)
router.get('/admin/all', adminOnly, getAllOrganizations);

// @route   PUT /api/v1/organizations/admin/:id/status
// @desc    Update organization status (Admin only)
// @access  Private (Admin)
router.put('/admin/:id/status', adminOnly, updateOrganizationStatus);

// @route   GET /api/v1/organizations/admin/:id/notifications
// @desc    Get notification history for an organization (Admin only)
// @access  Private (Admin)
router.get('/admin/:id/notifications', adminOnly, getOrganizationNotifications);

// @route   PUT /api/v1/organizations/admin/:id/verify-email
// @desc    Verify organization email (Admin only)
// @access  Private (Admin)
router.put('/admin/:id/verify-email', adminOnly, verifyOrganizationEmailAdmin);

export default router;
