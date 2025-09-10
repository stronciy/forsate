import express from 'express';
import migrationService from '../../services/migrationService.js';
import { authenticateToken } from '../../middleware/auth.js';

const router = express.Router();

/**
 * Get migration status
 * GET /api/v1/admin/migrations/status
 */
router.get('/status', authenticateToken, async (req, res) => {
  try {
    const status = await migrationService.getStatus();
    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    console.error('❌ Failed to get migration status:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to get migration status',
      error: error.message
    });
  }
});

/**
 * Get migration health check
 * GET /api/v1/admin/migrations/health
 */
router.get('/health', authenticateToken, async (req, res) => {
  try {
    const health = await migrationService.healthCheck();
    res.json({
      success: true,
      data: health
    });
  } catch (error) {
    console.error('❌ Migration health check failed:', error.message);
    res.status(500).json({
      success: false,
      message: 'Migration health check failed',
      error: error.message
    });
  }
});

/**
 * Force run migrations (admin only)
 * POST /api/v1/admin/migrations/run
 */
router.post('/run', authenticateToken, async (req, res) => {
  try {
    // Additional admin check could be added here
    console.log('🔄 Admin triggered migration run');
    
    const result = await migrationService.forceMigrations();
    
    res.json({
      success: true,
      message: 'Migrations executed successfully',
      data: result
    });
  } catch (error) {
    console.error('❌ Admin migration run failed:', error.message);
    res.status(500).json({
      success: false,
      message: 'Migration execution failed',
      error: error.message
    });
  }
});

/**
 * Get detailed migration information
 * GET /api/v1/admin/migrations/info
 */
router.get('/info', authenticateToken, async (req, res) => {
  try {
    const status = await migrationService.getStatus();
    const health = await migrationService.healthCheck();
    
    res.json({
      success: true,
      data: {
        status,
        health,
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV
      }
    });
  } catch (error) {
    console.error('❌ Failed to get migration info:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to get migration information',
      error: error.message
    });
  }
});

export default router;
