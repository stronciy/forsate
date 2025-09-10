import { pool, query } from '../config/postgres.js';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class MigrationRunner {
  constructor() {
    this.migrationsPath = path.join(__dirname, '../../migrations');
    this.srcMigrationsPath = path.join(__dirname, '../migrations');
  }

  /**
   * Initialize the migrations table if it doesn't exist
   */
  async initializeMigrationsTable() {
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        filename VARCHAR(255) NOT NULL UNIQUE,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        checksum VARCHAR(64),
        execution_time_ms INTEGER,
        success BOOLEAN DEFAULT true
      );
      
      CREATE INDEX IF NOT EXISTS idx_migrations_filename ON migrations(filename);
      CREATE INDEX IF NOT EXISTS idx_migrations_executed_at ON migrations(executed_at);
    `;

    try {
      await query(createTableQuery);
      console.log('✅ Migrations table initialized');
    } catch (error) {
      console.error('❌ Failed to initialize migrations table:', error.message);
      throw error;
    }
  }

  /**
   * Get list of executed migrations from database
   */
  async getExecutedMigrations() {
    try {
      const result = await query('SELECT filename, checksum FROM migrations WHERE success = true ORDER BY executed_at');
      return result.rows.map(row => ({
        filename: row.filename,
        checksum: row.checksum
      }));
    } catch (error) {
      console.error('❌ Failed to get executed migrations:', error.message);
      return [];
    }
  }

  /**
   * Get list of migration files from filesystem
   */
  getMigrationFiles() {
    const migrationFiles = [];
    
    // Check both migration directories
    const directories = [this.migrationsPath, this.srcMigrationsPath];
    
    for (const dir of directories) {
      if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir)
          .filter(file => file.endsWith('.sql'))
          .map(file => ({
            filename: file,
            fullPath: path.join(dir, file),
            directory: dir
          }));
        migrationFiles.push(...files);
      }
    }

    // Sort by filename (which should include timestamp/order)
    return migrationFiles.sort((a, b) => a.filename.localeCompare(b.filename));
  }

  /**
   * Calculate checksum for migration file content
   */
  calculateChecksum(content) {
    return crypto.createHash('sha256').update(content).digest('hex');
  }

  /**
   * Split SQL content into statements, handling PostgreSQL functions with $$ delimiters
   */
  splitSQLStatements(content) {
    const statements = [];
    let currentStatement = '';
    let inFunction = false;
    let functionDelimiter = null;
    
    const lines = content.split('\n');
    
    for (const line of lines) {
      const trimmedLine = line.trim();
      
      // Skip empty lines and comments
      if (!trimmedLine || trimmedLine.startsWith('--')) {
        continue;
      }
      
      // Check for function delimiter start
      const dollarMatch = trimmedLine.match(/\$([^$]*)\$/);
      if (dollarMatch && !inFunction) {
        inFunction = true;
        functionDelimiter = dollarMatch[0];
        currentStatement += line + '\n';
        continue;
      }
      
      // Check for function delimiter end
      if (inFunction && trimmedLine.includes(functionDelimiter)) {
        currentStatement += line + '\n';
        if (trimmedLine.endsWith(';')) {
          statements.push(currentStatement.trim());
          currentStatement = '';
          inFunction = false;
          functionDelimiter = null;
        }
        continue;
      }
      
      // If we're in a function, just add the line
      if (inFunction) {
        currentStatement += line + '\n';
        continue;
      }
      
      // Regular statement handling
      currentStatement += line + '\n';
      
      // If line ends with semicolon and we're not in a function, it's a complete statement
      if (trimmedLine.endsWith(';')) {
        statements.push(currentStatement.trim());
        currentStatement = '';
      }
    }
    
    // Add any remaining statement
    if (currentStatement.trim()) {
      statements.push(currentStatement.trim());
    }
    
    return statements.filter(stmt => stmt.length > 0);
  }

  /**
   * Execute a single migration file
   */
  async executeMigration(migrationFile) {
    const startTime = Date.now();
    
    try {
      console.log(`🔄 Executing migration: ${migrationFile.filename}`);
      
      // Read migration file
      const migrationContent = fs.readFileSync(migrationFile.fullPath, 'utf8');
      const checksum = this.calculateChecksum(migrationContent);
      
      // Split content by semicolons, but handle PostgreSQL functions with $$ delimiters
      const statements = this.splitSQLStatements(migrationContent);

      // Execute each statement in a transaction
      await query('BEGIN');
      
      try {
        for (const statement of statements) {
          if (statement.trim()) {
            await query(statement);
          }
        }
        
        // Record successful migration
        const executionTime = Date.now() - startTime;
        await query(
          'INSERT INTO migrations (filename, checksum, execution_time_ms, success) VALUES ($1, $2, $3, $4)',
          [migrationFile.filename, checksum, executionTime, true]
        );
        
        await query('COMMIT');
        console.log(`✅ Migration completed: ${migrationFile.filename} (${executionTime}ms)`);
        
        return { success: true, executionTime };
      } catch (error) {
        await query('ROLLBACK');
        throw error;
      }
      
    } catch (error) {
      const executionTime = Date.now() - startTime;
      console.error(`❌ Migration failed: ${migrationFile.filename}`, error.message);
      
      // Record failed migration
      try {
        await query(
          'INSERT INTO migrations (filename, checksum, execution_time_ms, success) VALUES ($1, $2, $3, $4)',
          [migrationFile.filename, null, executionTime, false]
        );
      } catch (recordError) {
        console.error('❌ Failed to record migration failure:', recordError.message);
      }
      
      throw error;
    }
  }

  /**
   * Check if migration needs to be executed
   */
  needsExecution(migrationFile, executedMigrations) {
    const executed = executedMigrations.find(m => m.filename === migrationFile.filename);
    
    if (!executed) {
      return true; // New migration
    }
    
    // Check if content has changed
    const currentContent = fs.readFileSync(migrationFile.fullPath, 'utf8');
    const currentChecksum = this.calculateChecksum(currentContent);
    
    if (executed.checksum !== currentChecksum) {
      console.warn(`⚠️  Migration ${migrationFile.filename} has changed since last execution`);
      console.warn(`⚠️  This could indicate a problem. Skipping re-execution.`);
    }
    
    return false; // Already executed
  }

  /**
   * Run all pending migrations
   */
  async runMigrations() {
    try {
      console.log('🚀 Starting database migration process...');
      
      // Initialize migrations table
      await this.initializeMigrationsTable();
      
      // Get executed migrations and available migration files
      const executedMigrations = await this.getExecutedMigrations();
      const migrationFiles = this.getMigrationFiles();
      
      console.log(`📋 Found ${migrationFiles.length} migration files`);
      console.log(`📋 ${executedMigrations.length} migrations already executed`);
      
      // Filter migrations that need to be executed
      const pendingMigrations = migrationFiles.filter(file => 
        this.needsExecution(file, executedMigrations)
      );
      
      if (pendingMigrations.length === 0) {
        console.log('✅ No pending migrations to execute');
        return { success: true, executed: 0 };
      }
      
      console.log(`🔄 Executing ${pendingMigrations.length} pending migrations...`);
      
      let executedCount = 0;
      let totalTime = 0;
      
      // Execute pending migrations in order
      let failedMigrations = [];
      for (const migrationFile of pendingMigrations) {
        try {
          const result = await this.executeMigration(migrationFile);
          executedCount++;
          totalTime += result.executionTime;
        } catch (error) {
          console.error(`❌ Migration ${migrationFile.filename} failed: ${error.message}`);
          failedMigrations.push({
            filename: migrationFile.filename,
            error: error.message
          });

          // Continue with other migrations (be more tolerant)
          console.warn(`⚠️  Continuing with remaining migrations...`);
          continue;
        }
      }
      
      if (failedMigrations.length > 0) {
        console.warn(`⚠️  Migration process completed with ${failedMigrations.length} failures`);
        console.warn(`📊 Executed ${executedCount} migrations in ${totalTime}ms`);
        console.warn(`❌ Failed migrations:`, failedMigrations.map(f => f.filename).join(', '));
        return {
          success: false,
          executed: executedCount,
          totalTime,
          failed: failedMigrations.length,
          failedMigrations
        };
      } else {
        console.log(`✅ Migration process completed successfully`);
        console.log(`📊 Executed ${executedCount} migrations in ${totalTime}ms`);
        return { success: true, executed: executedCount, totalTime };
      }
      
    } catch (error) {
      console.error('❌ Migration process failed:', error.message);
      throw error;
    }
  }

  /**
   * Get migration status
   */
  async getStatus() {
    try {
      const executedMigrations = await this.getExecutedMigrations();
      const migrationFiles = this.getMigrationFiles();
      
      const status = {
        total: migrationFiles.length,
        executed: executedMigrations.length,
        pending: migrationFiles.filter(file => 
          this.needsExecution(file, executedMigrations)
        ).length,
        migrations: migrationFiles.map(file => {
          const executed = executedMigrations.find(m => m.filename === file.filename);
          return {
            filename: file.filename,
            status: executed ? 'executed' : 'pending',
            directory: path.basename(file.directory)
          };
        })
      };
      
      return status;
    } catch (error) {
      console.error('❌ Failed to get migration status:', error.message);
      throw error;
    }
  }
}

export default MigrationRunner;
