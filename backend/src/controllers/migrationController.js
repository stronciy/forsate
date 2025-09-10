import { pool } from '../config/postgres.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Run pages table migrations
 * This endpoint allows running migrations via API call
 */
export const runPagesMigration = async (req, res) => {
  try {
    console.log('🔧 API: Running pages table migrations...');
    
    const results = {
      steps: [],
      success: true,
      errors: []
    };
    
    // Step 1: Check if pages table exists
    try {
      const tableCheck = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'pages'
        );
      `);
      
      if (tableCheck.rows[0].exists) {
        results.steps.push('✅ Pages table already exists');
      } else {
        // Create pages table
        const createTableSQL = `
          CREATE TABLE pages (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            title VARCHAR(255) NOT NULL,
            slug VARCHAR(255) NOT NULL UNIQUE,
            body TEXT,
            status VARCHAR(20) NOT NULL DEFAULT 'draft',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
          );
          
          CREATE INDEX idx_pages_slug ON pages(slug);
          
          CREATE OR REPLACE FUNCTION trigger_set_timestamp()
          RETURNS TRIGGER AS $$
          BEGIN
            NEW.updated_at = NOW();
            RETURN NEW;
          END;
          $$ LANGUAGE plpgsql;
          
          CREATE TRIGGER set_timestamp
          BEFORE UPDATE ON pages
          FOR EACH ROW
          EXECUTE PROCEDURE trigger_set_timestamp();
        `;
        
        await pool.query(createTableSQL);
        results.steps.push('✅ Pages table created successfully');
      }
    } catch (error) {
      results.errors.push(`Pages table creation error: ${error.message}`);
    }
    
    // Step 2: Check and add Arabic fields
    try {
      const arabicFieldsCheck = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'pages' 
        AND column_name IN ('title_ar', 'body_ar', 'slug_ar');
      `);
      
      if (arabicFieldsCheck.rows.length === 3) {
        results.steps.push('✅ Arabic fields already exist');
      } else {
        // Add Arabic fields
        const arabicFieldsSQL = `
          ALTER TABLE pages ADD COLUMN IF NOT EXISTS title_ar VARCHAR(255);
          ALTER TABLE pages ADD COLUMN IF NOT EXISTS body_ar TEXT;
          ALTER TABLE pages ADD COLUMN IF NOT EXISTS slug_ar VARCHAR(255);
          CREATE INDEX IF NOT EXISTS idx_pages_slug_ar ON pages(slug_ar);
        `;
        
        await pool.query(arabicFieldsSQL);
        results.steps.push('✅ Arabic fields added successfully');
      }
    } catch (error) {
      results.errors.push(`Arabic fields error: ${error.message}`);
    }
    
    // Step 3: Verify table structure
    try {
      const tableStructure = await pool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns 
        WHERE table_name = 'pages' 
        ORDER BY ordinal_position;
      `);
      
      results.tableStructure = tableStructure.rows;
      results.steps.push(`✅ Table structure verified (${tableStructure.rows.length} columns)`);
    } catch (error) {
      results.errors.push(`Table verification error: ${error.message}`);
    }
    
    // Step 4: Test basic operations
    try {
      const testInsert = await pool.query(`
        INSERT INTO pages (title, slug, body, status, title_ar, body_ar, slug_ar)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (slug) DO UPDATE SET updated_at = NOW()
        RETURNING id;
      `, [
        'Migration Test Page',
        'migration-test-page',
        '<h1>Migration Test</h1><p>This page was created during API migration.</p>',
        'published',
        'صفحة اختبار الترحيل',
        '<h1>اختبار الترحيل</h1><p>تم إنشاء هذه الصفحة أثناء ترحيل API.</p>',
        'صفحة-اختبار-ترحيل'
      ]);
      
      const countResult = await pool.query('SELECT COUNT(*) as count FROM pages');
      results.steps.push(`✅ Test operations successful (${countResult.rows[0].count} total pages)`);
      results.testPageId = testInsert.rows[0].id;
    } catch (error) {
      results.errors.push(`Test operations error: ${error.message}`);
    }
    
    // Determine overall success
    results.success = results.errors.length === 0;
    
    if (results.success) {
      console.log('✅ API: Pages migration completed successfully');
      res.status(200).json({
        success: true,
        message: 'Pages migration completed successfully',
        data: results
      });
    } else {
      console.error('❌ API: Pages migration had errors:', results.errors);
      res.status(500).json({
        success: false,
        message: 'Pages migration completed with errors',
        data: results
      });
    }
    
  } catch (error) {
    console.error('❌ API: Pages migration failed:', error);
    res.status(500).json({
      success: false,
      message: 'Pages migration failed',
      error: error.message
    });
  }
};

/**
 * Check migration status
 */
export const checkMigrationStatus = async (req, res) => {
  try {
    const results = {
      pagesTableExists: false,
      arabicFieldsExist: false,
      tableStructure: [],
      pagesCount: 0
    };
    
    // Check if pages table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'pages'
      );
    `);
    
    results.pagesTableExists = tableCheck.rows[0].exists;
    
    if (results.pagesTableExists) {
      // Check Arabic fields
      const arabicFieldsCheck = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'pages' 
        AND column_name IN ('title_ar', 'body_ar', 'slug_ar');
      `);
      
      results.arabicFieldsExist = arabicFieldsCheck.rows.length === 3;
      
      // Get table structure
      const tableStructure = await pool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns 
        WHERE table_name = 'pages' 
        ORDER BY ordinal_position;
      `);
      
      results.tableStructure = tableStructure.rows;
      
      // Get pages count
      const countResult = await pool.query('SELECT COUNT(*) as count FROM pages');
      results.pagesCount = parseInt(countResult.rows[0].count);
    }
    
    res.status(200).json({
      success: true,
      message: 'Migration status retrieved successfully',
      data: results
    });
    
  } catch (error) {
    console.error('❌ API: Migration status check failed:', error);
    res.status(500).json({
      success: false,
      message: 'Migration status check failed',
      error: error.message
    });
  }
};
