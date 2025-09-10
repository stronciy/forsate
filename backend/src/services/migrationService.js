import MigrationRunner from '../migrations/migrationRunner.js';
import { testConnection } from '../config/postgres.js';

class MigrationService {
  constructor() {
    this.migrationRunner = new MigrationRunner();
    this.isInitialized = false;
  }

  /**
   * Initialize and run migrations on startup
   */
  async initializeOnStartup() {
    if (this.isInitialized) {
      console.log('⚠️  Migration service already initialized');
      return;
    }

    try {
      console.log('🔧 Initializing migration service...');
      
      // Test database connection first
      const isConnected = await testConnection();
      if (!isConnected) {
        throw new Error('Database connection failed');
      }

      // Run migrations
      const result = await this.migrationRunner.runMigrations();

      if (result.success) {
        console.log('✅ Migration service initialized successfully');
        if (result.executed > 0) {
          console.log(`📊 Applied ${result.executed} migrations in ${result.totalTime}ms`);
        }
      } else if (result.executed > 0) {
        console.warn('⚠️  Migration service initialized with partial success');
        console.warn(`📊 Applied ${result.executed} migrations, ${result.failed || 0} failed`);
        // Don't throw error if some migrations succeeded
      } else {
        throw new Error('Migration execution failed completely');
      }

      this.isInitialized = true;
      
    } catch (error) {
      console.error('❌ Migration service initialization failed:', error.message);
      
      // In production, we might want to exit the process
      if (process.env.NODE_ENV === 'production') {
        console.warn('⚠️  Migration failure in production - continuing with caution');
        console.warn('⚠️  Please check migration logs and fix issues manually');
      } else {
        console.warn('⚠️  Continuing in development mode despite migration failure');
      }
      
      throw error;
    }
  }

  /**
   * Get current migration status
   */
  async getStatus() {
    try {
      return await this.migrationRunner.getStatus();
    } catch (error) {
      console.error('❌ Failed to get migration status:', error.message);
      throw error;
    }
  }

  /**
   * Force run migrations (for admin use)
   */
  async forceMigrations() {
    try {
      console.log('🔄 Force running migrations...');
      return await this.migrationRunner.runMigrations();
    } catch (error) {
      console.error('❌ Force migration failed:', error.message);
      throw error;
    }
  }

  /**
   * Health check for migration service
   */
  async healthCheck() {
    try {
      const status = await this.getStatus();
      return {
        healthy: status.pending === 0,
        status: status.pending === 0 ? 'up-to-date' : 'pending-migrations',
        details: status
      };
    } catch (error) {
      return {
        healthy: false,
        status: 'error',
        error: error.message
      };
    }
  }
}

// Create singleton instance
const migrationService = new MigrationService();

export default migrationService;
