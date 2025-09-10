import express from 'express';
import {
  getSettings,
  getSettingByKey,
  createSetting,
  updateSetting,
  deleteSetting,
  bulkUpdateSettings,
  getSettingsByCategory
} from '../../controllers/settingsController.js';
import { adminOnly } from '../../middleware/auth.js';

const router = express.Router();

// All routes are protected with adminOnly middleware

// @route   GET /api/v1/admin/settings
// @desc    Get all system settings with pagination and filters
// @access  Private (Admin only)
router.get('/', adminOnly, getSettings);

// @route   GET /api/v1/admin/settings/category/:category
// @desc    Get settings by category (key prefix)
// @access  Private (Admin only)
router.get('/category/:category', adminOnly, getSettingsByCategory);

// @route   PUT /api/v1/admin/settings/bulk
// @desc    Bulk update multiple settings
// @access  Private (Admin only)
router.put('/bulk', adminOnly, bulkUpdateSettings);

// @route   GET /api/v1/admin/settings/:key
// @desc    Get setting by key
// @access  Private (Admin only)
router.get('/:key', adminOnly, getSettingByKey);

// @route   POST /api/v1/admin/settings
// @desc    Create new setting
// @access  Private (Admin only)
router.post('/', adminOnly, createSetting);

// @route   PUT /api/v1/admin/settings/:key
// @desc    Update setting by key
// @access  Private (Admin only)
router.put('/:key', adminOnly, updateSetting);

// @route   DELETE /api/v1/admin/settings/:key
// @desc    Delete setting by key
// @access  Private (Admin only)
router.delete('/:key', adminOnly, deleteSetting);

export default router;