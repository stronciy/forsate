import express from 'express';
import { runPagesMigration, checkMigrationStatus } from '../controllers/migrationController.js';
import { adminOnly } from '../middleware/auth.js';

const router = express.Router();

/**
 * @route   POST /api/v1/admin/migrations/pages
 * @desc    Run pages table migrations
 * @access  Admin only
 */
router.post('/pages', adminOnly, runPagesMigration);

/**
 * @route   GET /api/v1/admin/migrations/status
 * @desc    Check migration status
 * @access  Admin only
 */
router.get('/status', adminOnly, checkMigrationStatus);

export default router;
