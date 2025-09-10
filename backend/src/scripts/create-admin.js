import { pool } from '../config/postgres.js';
import bcrypt from 'bcrypt';

/**
 * Script to create admin user for testing
 * Creates admin@forsate.com with password admin123
 */
async function createAdmin() {
  try {
    console.log('🔧 Creating admin user...');
    
    // Delete existing admin if exists
    await pool.query(
      'DELETE FROM admins WHERE email = $1',
      ['admin@forsate.com']
    );
    
    console.log('🗑️ Removed existing admin if any');
    
    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash('admin123', saltRounds);
    
    // Create admin user
    const result = await pool.query(
      `INSERT INTO admins (email, password_hash, first_name, last_name, role, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, email`,
      ['admin@forsate.com', passwordHash, 'Admin', 'User', 'super_admin', true]
    );
    
    console.log('✅ Admin user created successfully:', result.rows[0]);
    
  } catch (error) {
    console.error('❌ Error creating admin user:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run the script
if (import.meta.url === `file://${process.argv[1]}`) {
  createAdmin().catch(console.error);
}

export { createAdmin };