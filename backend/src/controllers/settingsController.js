import { pool } from '../config/postgres.js';

// @desc    Get all system settings
// @route   GET /api/v1/admin/settings
// @access  Private (Admin only)
export const getSettings = async (req, res) => {
  try {
    console.log('🔧 Fetching system settings');

    const { page = 1, limit = 50, search, is_public } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let queryParams = [];
    let paramCount = 0;

    // Add search filter
    if (search) {
      paramCount++;
      whereClause += `WHERE (key ILIKE $${paramCount} OR description ILIKE $${paramCount})`;
      queryParams.push(`%${search}%`);
    }

    // Add is_public filter
    if (is_public !== undefined) {
      paramCount++;
      const publicClause = `${whereClause ? 'AND' : 'WHERE'} is_public = $${paramCount}`;
      whereClause += ` ${publicClause}`;
      queryParams.push(is_public === 'true');
    }

    // Get settings with pagination
    const settingsQuery = `
      SELECT 
        id,
        key,
        value,
        description,
        is_public,
        created_at,
        updated_at
      FROM system_settings
      ${whereClause}
      ORDER BY key ASC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;

    queryParams.push(limit, offset);
    const result = await pool.query(settingsQuery, queryParams);

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM system_settings
      ${whereClause}
    `;
    
    const countParams = queryParams.slice(0, -2); // Remove limit and offset
    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);

    console.log(`✅ Found ${result.rows.length} settings (${total} total)`);

    res.json({
      success: true,
      data: {
        settings: result.rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('❌ Error fetching settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch settings',
      error: error.message
    });
  }
};

// @desc    Get setting by key
// @route   GET /api/v1/admin/settings/:key
// @access  Private (Admin only)
export const getSettingByKey = async (req, res) => {
  try {
    const { key } = req.params;
    console.log(`🔍 Fetching setting: ${key}`);

    const result = await pool.query(
      'SELECT id, key, value, description, is_public, created_at, updated_at FROM system_settings WHERE key = $1',
      [key]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Setting not found'
      });
    }

    console.log(`✅ Found setting: ${key}`);

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Error fetching setting:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch setting',
      error: error.message
    });
  }
};

// @desc    Create new setting
// @route   POST /api/v1/admin/settings
// @access  Private (Admin only)
export const createSetting = async (req, res) => {
  try {
    const { key, value, description, is_public = false } = req.body;

    // Validate required fields
    if (!key) {
      return res.status(400).json({
        success: false,
        message: 'Setting key is required'
      });
    }

    console.log(`🆕 Creating setting: ${key}`);

    // Check if setting already exists
    const existingResult = await pool.query(
      'SELECT id FROM system_settings WHERE key = $1',
      [key]
    );

    if (existingResult.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Setting with this key already exists'
      });
    }

    // Create new setting
    const result = await pool.query(
      `INSERT INTO system_settings (key, value, description, is_public)
       VALUES ($1, $2, $3, $4)
       RETURNING id, key, value, description, is_public, created_at, updated_at`,
      [key, value, description, is_public]
    );

    console.log(`✅ Created setting: ${key}`);

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Setting created successfully'
    });
  } catch (error) {
    console.error('❌ Error creating setting:', error);
    
    if (error.code === '23505') { // Unique constraint violation
      return res.status(409).json({
        success: false,
        message: 'Setting with this key already exists'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to create setting',
      error: error.message
    });
  }
};

// @desc    Update setting
// @route   PUT /api/v1/admin/settings/:key
// @access  Private (Admin only)
export const updateSetting = async (req, res) => {
  try {
    const { key } = req.params;
    const { value, description, is_public } = req.body;

    console.log(`📝 Updating setting: ${key}`);

    // Check if setting exists
    const existingResult = await pool.query(
      'SELECT id FROM system_settings WHERE key = $1',
      [key]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Setting not found'
      });
    }

    // Build update query dynamically
    const updateFields = [];
    const queryParams = [];
    let paramCount = 0;

    if (value !== undefined) {
      paramCount++;
      updateFields.push(`value = $${paramCount}`);
      queryParams.push(value);
    }

    if (description !== undefined) {
      paramCount++;
      updateFields.push(`description = $${paramCount}`);
      queryParams.push(description);
    }

    if (is_public !== undefined) {
      paramCount++;
      updateFields.push(`is_public = $${paramCount}`);
      queryParams.push(is_public);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    // Add updated_at
    paramCount++;
    updateFields.push(`updated_at = $${paramCount}`);
    queryParams.push(new Date());

    // Add key for WHERE clause
    paramCount++;
    queryParams.push(key);

    const updateQuery = `
      UPDATE system_settings 
      SET ${updateFields.join(', ')}
      WHERE key = $${paramCount}
      RETURNING id, key, value, description, is_public, created_at, updated_at
    `;

    const result = await pool.query(updateQuery, queryParams);

    console.log(`✅ Updated setting: ${key}`);

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Setting updated successfully'
    });
  } catch (error) {
    console.error('❌ Error updating setting:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update setting',
      error: error.message
    });
  }
};

// @desc    Delete setting
// @route   DELETE /api/v1/admin/settings/:key
// @access  Private (Admin only)
export const deleteSetting = async (req, res) => {
  try {
    const { key } = req.params;
    console.log(`🗑️ Deleting setting: ${key}`);

    // Check if setting exists
    const existingResult = await pool.query(
      'SELECT id FROM system_settings WHERE key = $1',
      [key]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Setting not found'
      });
    }

    // Delete setting
    await pool.query('DELETE FROM system_settings WHERE key = $1', [key]);

    console.log(`✅ Deleted setting: ${key}`);

    res.json({
      success: true,
      message: 'Setting deleted successfully'
    });
  } catch (error) {
    console.error('❌ Error deleting setting:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete setting',
      error: error.message
    });
  }
};

// @desc    Bulk update settings
// @route   PUT /api/v1/admin/settings/bulk
// @access  Private (Admin only)
export const bulkUpdateSettings = async (req, res) => {
  try {
    const { settings } = req.body;

    if (!Array.isArray(settings) || settings.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Settings array is required'
      });
    }

    console.log(`🔄 Bulk updating ${settings.length} settings`);

    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      const updatedSettings = [];
      const errors = [];

      for (const setting of settings) {
        const { key, value, description, is_public } = setting;

        if (!key) {
          errors.push({ key: key || 'unknown', error: 'Key is required' });
          continue;
        }

        try {
          // Try to update first
          const updateResult = await client.query(
            `UPDATE system_settings 
             SET value = $1, description = $2, is_public = $3, updated_at = CURRENT_TIMESTAMP
             WHERE key = $4
             RETURNING id, key, value, description, is_public, created_at, updated_at`,
            [value, description, is_public, key]
          );

          if (updateResult.rows.length > 0) {
            updatedSettings.push(updateResult.rows[0]);
          } else {
            // If no rows updated, create new setting
            const insertResult = await client.query(
              `INSERT INTO system_settings (key, value, description, is_public)
               VALUES ($1, $2, $3, $4)
               RETURNING id, key, value, description, is_public, created_at, updated_at`,
              [key, value, description, is_public]
            );
            updatedSettings.push(insertResult.rows[0]);
          }
        } catch (settingError) {
          errors.push({ key, error: settingError.message });
        }
      }

      await client.query('COMMIT');

      console.log(`✅ Bulk updated ${updatedSettings.length} settings`);
      if (errors.length > 0) {
        console.log(`⚠️ ${errors.length} errors occurred during bulk update`);
      }

      res.json({
        success: true,
        data: {
          updated: updatedSettings,
          errors: errors
        },
        message: `Successfully processed ${updatedSettings.length} settings${errors.length > 0 ? ` with ${errors.length} errors` : ''}`
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('❌ Error bulk updating settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to bulk update settings',
      error: error.message
    });
  }
};

// @desc    Get public settings (for frontend)
// @route   GET /api/v1/public/settings
// @access  Public
export const getPublicSettings = async (req, res) => {
  try {
    console.log('🌐 Fetching public settings');

    const result = await pool.query(
      'SELECT key, value FROM system_settings WHERE is_public = true ORDER BY key ASC'
    );

    // Convert to key-value object for easier frontend consumption
    const settings = {};
    result.rows.forEach(row => {
      settings[row.key] = row.value;
    });

    console.log(`✅ Found ${result.rows.length} public settings`);

    res.json({
      success: true,
      data: settings
    });
  } catch (error) {
    console.error('❌ Error fetching public settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch public settings',
      error: error.message
    });
  }
};

// @desc    Get settings by category (based on key prefix)
// @route   GET /api/v1/admin/settings/category/:category
// @access  Private (Admin only)
export const getSettingsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    console.log(`📂 Fetching settings for category: ${category}`);

    const result = await pool.query(
      `SELECT id, key, value, description, is_public, created_at, updated_at 
       FROM system_settings 
       WHERE key LIKE $1 
       ORDER BY key ASC`,
      [`${category}_%`]
    );

    console.log(`✅ Found ${result.rows.length} settings for category: ${category}`);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ Error fetching settings by category:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch settings by category',
      error: error.message
    });
  }
};