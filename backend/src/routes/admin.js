import express from 'express';
import {
  adminLogin,
  adminLogout,
  getDashboardStats,
  getRecentActivity,
  getAdminOrganizations,
  getOrganizationById,
  getActiveOrganizations,
  updateOrganizationStatus,
  updateOrganizationDetails,
  getAdminCompetitions,
  getCompetitionDetails,
  updateCompetitionDetails,
  updateCompetitionStatus,
  createCompetitionForOrganization,
  deleteCompetitionWithRefunds,
  deleteCompetition,
  uploadCompetitionMedia,
  deleteCompetitionMedia,
  getAdminNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteAdminNotification,
  createTestNotification,
  getAllUsers,
  getUserById,
  updateUserStatus,
  updateUser,
  deleteUser,
  verifyUser
} from '../controllers/adminController.js';
import { protect, adminOnly } from '../middleware/auth.js';
import emailLogsRoutes from './admin/emailLogs.js';
import settingsRoutes from './admin/settings.js';
import databaseClearController from '../controllers/databaseClearController.js';
import testDataController from '../controllers/testDataController.js';

const router = express.Router();

// @route   POST /api/v1/admin/auth/login
// @desc    Admin login
// @access  Public
router.post('/auth/login', adminLogin);

// @route   POST /api/v1/admin/auth/logout
// @desc    Admin logout
// @access  Private (Admin only)
router.post('/auth/logout', adminOnly, adminLogout);

// @route   GET /api/v1/admin/dashboard/stats
// @desc    Get dashboard statistics
// @access  Private (Admin only)
router.get('/dashboard/stats', adminOnly, getDashboardStats);

// @route   GET /api/v1/admin/activity/recent
// @desc    Get recent admin activity logs
// @access  Private (Admin only)
router.get('/activity/recent', adminOnly, getRecentActivity);

// @route   GET /api/v1/admin/organizations
// @desc    Get all organizations for admin
// @access  Private (Admin only)
router.get('/organizations', adminOnly, getAdminOrganizations);

// @route   GET /api/v1/admin/organizations/:id
// @desc    Get organization by ID
// @access  Private (Admin only)
router.get('/organizations/:id', adminOnly, getOrganizationById);

// @route   GET /api/v1/admin/organizations/active
// @desc    Get all active organizations for dropdown selection
// @access  Private (Admin only)
router.get('/organizations/active', adminOnly, getActiveOrganizations);

// @route   PUT /api/v1/admin/organizations/:id
// @desc    Update organization status
// @access  Private (Admin only)
router.put('/organizations/:id', adminOnly, updateOrganizationStatus);

// @route   PUT /api/v1/admin/organizations/:id/details
// @desc    Update organization details
// @access  Private (Admin only)
router.put('/organizations/:id/details', adminOnly, updateOrganizationDetails);

// @route   GET /api/v1/admin/competitions
// @desc    Get all competitions for admin
// @access  Private (Admin only)
router.get('/competitions', adminOnly, getAdminCompetitions);

// @route   POST /api/v1/admin/competitions
// @desc    Create competition for organization
// @access  Private (Admin only)
router.post('/competitions', adminOnly, createCompetitionForOrganization);

// @route   GET /api/v1/admin/competitions/:id
// @desc    Get competition details
// @access  Private (Admin only)
router.get('/competitions/:id', adminOnly, getCompetitionDetails);

// @route   PUT /api/v1/admin/competitions/:id
// @desc    Update competition details
// @access  Private (Admin only)
router.put('/competitions/:id', adminOnly, updateCompetitionDetails);

// @route   PUT /api/v1/admin/competitions/:id/status
// @desc    Update competition status
// @access  Private (Admin only)
router.put('/competitions/:id/status', adminOnly, updateCompetitionStatus);

// @route   DELETE /api/v1/admin/competitions/:id
// @desc    Delete competition with refund processing
// @access  Private (Admin only)
router.delete('/competitions/:id', adminOnly, deleteCompetitionWithRefunds);

// @route   POST /api/v1/admin/competitions/:id/media
// @desc    Upload media for competition
// @access  Private (Admin only)
router.post('/competitions/:id/media', adminOnly, uploadCompetitionMedia);

// @route   DELETE /api/v1/admin/competitions/:id/media/:mediaId
// @desc    Delete competition media
// @access  Private (Admin only)
router.delete('/competitions/:id/media/:mediaId', adminOnly, deleteCompetitionMedia);

// @route   GET /api/v1/admin/notifications
// @desc    Get admin notifications
// @access  Private (Admin only)
router.get('/notifications', adminOnly, getAdminNotifications);

// @route   PUT /api/v1/admin/notifications/:id/read
// @desc    Mark notification as read
// @access  Private (Admin only)
router.put('/notifications/:id/read', adminOnly, markNotificationRead);

// @route   PUT /api/v1/admin/notifications/read-all
// @desc    Mark all notifications as read
// @access  Private (Admin only)
router.put('/notifications/read-all', adminOnly, markAllNotificationsRead);

// @route   DELETE /api/v1/admin/notifications/:id
// @desc    Delete notification
// @access  Private (Admin only)
router.delete('/notifications/:id', adminOnly, deleteAdminNotification);

// @route   POST /api/v1/admin/test-notification
// @desc    Create test notification
// @access  Public (for testing)
router.post('/test-notification', createTestNotification);

// User Management Routes
// @route   GET /api/v1/admin/users
// @desc    Get all users with pagination and filters
// @access  Private (Admin only)
router.get('/users', adminOnly, getAllUsers);

// @route   GET /api/v1/admin/users/:id
// @desc    Get user by ID
// @access  Private (Admin only)
router.get('/users/:id', adminOnly, getUserById);

// @route   PUT /api/v1/admin/users/:id/status
// @desc    Update user status (activate/deactivate/block)
// @access  Private (Admin only)
router.put('/users/:id/status', adminOnly, updateUserStatus);

// @route   PUT /api/v1/admin/users/:id
// @desc    Update user details
// @access  Private (Admin only)
router.put('/users/:id', adminOnly, updateUser);

// @route   DELETE /api/v1/admin/users/:id
// @desc    Delete user
// @access  Private (Admin only)
router.delete('/users/:id', adminOnly, deleteUser);

// @route   PUT /api/v1/admin/users/:id/verify
// @desc    Verify user
// @access  Private (Admin only)
router.put('/users/:id/verify', adminOnly, verifyUser);

// Database management routes
// @route   GET /api/v1/admin/database/info
// @desc    Get database information
// @access  Private (Admin only)
router.get('/database/info', adminOnly, databaseClearController.getDatabaseInfo);

// @route   POST /api/v1/admin/database/clear
// @desc    Clear database (all data except settings)
// @access  Private (Admin only)
router.post('/database/clear', adminOnly, databaseClearController.clearDatabase);

// Test data management routes
// @route   POST /api/v1/admin/test-data/generate
// @desc    Generate test data
// @access  Private (Admin only)
router.post('/test-data/generate', adminOnly, testDataController.generateTestData);

// @route   DELETE /api/v1/admin/test-data/clear
// @desc    Clear test data
// @access  Private (Admin only)
router.delete('/test-data/clear', adminOnly, testDataController.clearTestData);

// @route   /api/v1/admin/email-logs
// @desc    Email logs management routes
// @access  Private (Admin only)
router.use('/email-logs', emailLogsRoutes);
router.use('/settings', settingsRoutes);

export default router;
