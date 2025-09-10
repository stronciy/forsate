import { pool } from '../config/postgres.js';
import bcrypt from 'bcrypt';

/**
 * Script to create/update organization user for testing
 * Creates testweb@company.com with password testpassword123
 */
async function createOrgUser() {
  try {
    console.log('🔧 Creating/updating organization user...');
    
    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash('testpassword123', saltRounds);
    
    // Update existing organization user password
    const result = await pool.query(
      `UPDATE organization_users 
       SET password_hash = $1, is_active = true
       WHERE email = $2
       RETURNING id, email`,
      [passwordHash, 'testweb@company.com']
    );
    
    console.log('✅ Organization user created successfully:', result.rows[0]);
    
  } catch (error) {
    console.error('❌ Error creating organization user:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run the script
if (import.meta.url === `file://${process.argv[1]}`) {
  createOrgUser().catch(console.error);
}

export { createOrgUser };