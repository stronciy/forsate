import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { pool } from '../config/postgres.js';
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification
} from '../utils/notifications.js';
import organizationNotificationService from '../services/organizationNotificationService.js';
import userNotificationService from '../services/userNotificationService.js';
import { t, getLanguageFromRequest } from '../lib/i18n/index.js';

// @desc    Admin login
// @route   POST /api/v1/admin/auth/login
// @access  Public
export const adminLogin = async (req, res) => {
  try {
    console.log('🔐 Admin login attempt:', req.body.email);
    console.log('🔐 Request headers:', req.headers);
    console.log('🔐 Request IP:', req.ip, req.connection?.remoteAddress);

    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: t('email_password_required', getLanguageFromRequest(req), 'auth')
      });
    }

    console.log('🔐 Attempting database query...');
    // Try to find admin in admins table first
    let adminResult = await pool.query(`
      SELECT id, email, password_hash, first_name, last_name, role, is_active
      FROM admins
      WHERE email = $1 AND is_active = true
    `, [email.toLowerCase()]);
    console.log('🔐 Database query successful, found:', adminResult.rows.length, 'admins');

    let admin = null;
    let adminId = null;
    let adminRole = 'admin';
    let adminName = 'Administrator';

    if (adminResult.rows.length > 0) {
      admin = adminResult.rows[0];
      adminId = admin.id;
      adminRole = admin.role || 'admin';
      adminName = `${admin.first_name || ''} ${admin.last_name || ''}`.trim() || 'Administrator';

      // Check password using bcrypt
      const isValidPassword = await bcrypt.compare(password, admin.password_hash);

      if (!isValidPassword) {
        return res.status(401).json({
          success: false,
          error: t('invalid_credentials', getLanguageFromRequest(req), 'admin')
        });
      }
    } else {
      // Fallback to organization_users with super_admin role
      const orgAdminResult = await pool.query(`
        SELECT ou.id, ou.email, ou.password_hash, ou.first_name, ou.last_name, ou.role, ou.is_active,
               o.name as organization_name
        FROM organization_users ou
        JOIN organizations o ON ou.organization_id = o.id
        WHERE ou.email = $1 AND ou.is_active = true AND ou.role IN ('super_admin', 'admin')
      `, [email.toLowerCase()]);

      if (orgAdminResult.rows.length === 0) {
        // Final fallback to hardcoded credentials for demo
        const ADMIN_EMAIL = 'admin@dreamdraw.com';
        const ADMIN_PASSWORD = 'admin123';

        if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
          return res.status(401).json({
            success: false,
            error: t('invalid_credentials', getLanguageFromRequest(req), 'admin')
          });
        }

        adminId = 'admin-1';
        adminRole = 'super_admin';
        adminName = 'System Administrator';
      } else {
        admin = orgAdminResult.rows[0];
        adminId = admin.id;
        adminRole = admin.role;
        adminName = `${admin.first_name || ''} ${admin.last_name || ''}`.trim() || 'Administrator';

        // Check password using bcrypt
        const isValidPassword = await bcrypt.compare(password, admin.password_hash);

        if (!isValidPassword) {
          return res.status(401).json({
            success: false,
            error: t('invalid_credentials', getLanguageFromRequest(req), 'admin')
           });
        }
      }
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: adminId,
        email: email,
        role: adminRole,
        type: 'admin'
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    console.log('✅ Admin login successful:', email);

    res.json({
      success: true,
      message: t('login_successful', getLanguageFromRequest(req), 'admin'),
      data: {
        token,
        admin: {
          id: adminId,
          email: email,
          role: adminRole,
          name: adminName
        }
      }
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({
      success: false,
      error: t('server_error', getLanguageFromRequest(req), 'common'),
      details: error.message || 'Unknown error occurred'
    });
  }
};

// @desc    Get organization by ID
// @route   GET /api/v1/admin/organizations/:id
// @access  Private (Admin)
export const getOrganizationById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT 
        o.*,
        COUNT(c.id) as competitions_count,
        COALESCE(SUM(CAST(c.ticket_price AS DECIMAL) * c.sold_tickets), 0) as total_revenue
      FROM organizations o
      LEFT JOIN competitions c ON o.id = c.organization_id
      WHERE o.id = $1
      GROUP BY o.id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Организация не найдена'
      });
    }

    await logAdminAction(req.admin.id, req.admin.email, 'VIEW_ORGANIZATION', 'organization', id, `Viewed organization details: ${id}`, req.ip, req.get('User-Agent'));

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Get organization by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка при получении данных организации'
    });
  }
};

// @desc    Admin logout
// @route   POST /api/v1/admin/auth/logout
// @access  Private (Admin)
export const adminLogout = async (req, res) => {
  try {
    console.log('🚪 Admin logout:', req.admin?.email || 'Unknown');

    // In a stateless JWT system, logout is handled client-side
    // But we can log the logout event and potentially blacklist the token

    res.json({
      success: true,
      message: 'Admin logged out successfully'
    });
  } catch (error) {
    console.error('Admin logout error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Get admin dashboard stats
// @route   GET /api/v1/admin/dashboard/stats
// @access  Private (Admin)
export const getDashboardStats = async (req, res) => {
  try {
    console.log('📊 Fetching admin dashboard stats');

    // Helper function to calculate percentage change
    const calculateChange = (current, previous) => {
      if (previous === 0) return current > 0 ? '+100%' : '0%';
      const change = ((current - previous) / previous) * 100;
      const sign = change >= 0 ? '+' : '';
      return `${sign}${Math.round(change)}%`;
    };

    // Helper function to calculate absolute change
    const calculateAbsoluteChange = (current, previous) => {
      const change = current - previous;
      const sign = change >= 0 ? '+' : '';
      return `${sign}${change}`;
    };

    // Get current stats
    // Organizations
    const orgsResult = await pool.query('SELECT COUNT(*) as count FROM organizations');
    const totalOrganizations = parseInt(orgsResult.rows[0].count);
    
    const orgsLastWeekResult = await pool.query(`
      SELECT COUNT(*) as count FROM organizations 
      WHERE created_at < NOW() - INTERVAL '7 days'
    `);
    const orgsLastWeek = parseInt(orgsLastWeekResult.rows[0].count);
    const organizationsChange = calculateChange(totalOrganizations, orgsLastWeek);

    // Active competitions
    const compsResult = await pool.query('SELECT COUNT(*) as count FROM competitions WHERE status = $1', ['active']);
    const activeCompetitions = parseInt(compsResult.rows[0].count);
    
    const compsLastWeekResult = await pool.query(`
      SELECT COUNT(*) as count FROM competitions 
      WHERE status = $1 AND created_at < NOW() - INTERVAL '7 days'
    `, ['active']);
    const compsLastWeek = parseInt(compsLastWeekResult.rows[0].count);
    const competitionsChange = calculateChange(activeCompetitions, compsLastWeek);

    // Total users
    const usersResult = await pool.query('SELECT COUNT(*) as count FROM users');
    const totalUsers = parseInt(usersResult.rows[0].count);
    
    const usersLastWeekResult = await pool.query(`
      SELECT COUNT(*) as count FROM users 
      WHERE created_at < NOW() - INTERVAL '7 days'
    `);
    const usersLastWeek = parseInt(usersLastWeekResult.rows[0].count);
    const usersChange = calculateChange(totalUsers, usersLastWeek);

    // Active users
    const activeUsersResult = await pool.query('SELECT COUNT(*) as count FROM users WHERE is_active = true');
    const activeUsers = parseInt(activeUsersResult.rows[0].count);
    
    const activeUsersLastWeekResult = await pool.query(`
      SELECT COUNT(*) as count FROM users 
      WHERE is_active = true AND created_at < NOW() - INTERVAL '7 days'
    `);
    const activeUsersLastWeek = parseInt(activeUsersLastWeekResult.rows[0].count);
    const activeUsersChange = calculateChange(activeUsers, activeUsersLastWeek);

    // Blocked users
    const blockedUsersResult = await pool.query('SELECT COUNT(*) as count FROM users WHERE is_active = false');
    const blockedUsers = parseInt(blockedUsersResult.rows[0].count);
    
    const blockedUsersYesterdayResult = await pool.query(`
      SELECT COUNT(*) as count FROM users 
      WHERE is_active = false AND updated_at < NOW() - INTERVAL '1 day'
    `);
    const blockedUsersYesterday = parseInt(blockedUsersYesterdayResult.rows[0].count);
    const blockedUsersChange = calculateAbsoluteChange(blockedUsers, blockedUsersYesterday);

    // New users today
    const newUsersTodayResult = await pool.query(`
      SELECT COUNT(*) as count FROM users 
      WHERE DATE(created_at) = CURRENT_DATE
    `);
    const newUsersToday = parseInt(newUsersTodayResult.rows[0].count);
    
    const newUsersYesterdayResult = await pool.query(`
      SELECT COUNT(*) as count FROM users 
      WHERE DATE(created_at) = CURRENT_DATE - INTERVAL '1 day'
    `);
    const newUsersYesterday = parseInt(newUsersYesterdayResult.rows[0].count);
    const newUsersTodayChange = calculateAbsoluteChange(newUsersToday, newUsersYesterday);

    // Pending users
    const pendingUsersResult = await pool.query('SELECT COUNT(*) as count FROM users WHERE status = $1', ['pending_verification']);
    const pendingUsers = parseInt(pendingUsersResult.rows[0].count);
    
    const pendingUsersYesterdayResult = await pool.query(`
      SELECT COUNT(*) as count FROM users 
      WHERE status = $1 AND created_at < NOW() - INTERVAL '1 day'
    `, ['pending_verification']);
    const pendingUsersYesterday = parseInt(pendingUsersYesterdayResult.rows[0].count);
    const pendingUsersChange = calculateAbsoluteChange(pendingUsers, pendingUsersYesterday);

    // Pending organizations
    const pendingResult = await pool.query('SELECT COUNT(*) as count FROM organizations WHERE status = $1', ['pending_approval']);
    const pendingApprovals = parseInt(pendingResult.rows[0].count);
    
    const pendingApprovalsYesterdayResult = await pool.query(`
      SELECT COUNT(*) as count FROM organizations 
      WHERE status = $1 AND created_at < NOW() - INTERVAL '1 day'
    `, ['pending_approval']);
    const pendingApprovalsYesterday = parseInt(pendingApprovalsYesterdayResult.rows[0].count);
    const pendingApprovalsChange = calculateAbsoluteChange(pendingApprovals, pendingApprovalsYesterday);

    // Total revenue
    const revenueResult = await pool.query(`
      SELECT SUM(CAST(ticket_price AS DECIMAL) * sold_tickets) as total_revenue
      FROM competitions
      WHERE status IN ('active', 'completed')
    `);
    const totalRevenue = parseFloat(revenueResult.rows[0].total_revenue || 0);
    
    const revenueLastWeekResult = await pool.query(`
      SELECT SUM(CAST(ticket_price AS DECIMAL) * sold_tickets) as total_revenue
      FROM competitions
      WHERE status IN ('active', 'completed') AND created_at < NOW() - INTERVAL '7 days'
    `);
    const revenueLastWeek = parseFloat(revenueLastWeekResult.rows[0].total_revenue || 0);
    const revenueChange = calculateChange(totalRevenue, revenueLastWeek);

    // Today views (placeholder - implement actual view tracking)
    const todayViews = 0;
    const todayViewsChange = '+5%'; // Placeholder until view tracking is implemented

    const stats = {
      totalOrganizations,
      activeCompetitions,
      totalUsers,
      totalRevenue,
      pendingApprovals,
      todayViews,
      activeUsers,
      blockedUsers,
      newUsersToday,
      pendingUsers,
      // Growth data
      organizationsChange,
      competitionsChange,
      usersChange,
      revenueChange,
      pendingApprovalsChange,
      todayViewsChange,
      activeUsersChange,
      blockedUsersChange,
      newUsersTodayChange,
      pendingUsersChange
    };

    console.log('✅ Dashboard stats with growth data:', stats);

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Get all organizations for admin
// @route   GET /api/v1/admin/organizations
// @access  Private (Admin)
export const getAdminOrganizations = async (req, res) => {
  try {
    console.log('🏢 Fetching organizations for admin');

    const { page = 1, limit = 10, status, search } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let queryParams = [];
    let paramCount = 0;

    // Add status filter
    if (status && status !== 'all') {
      paramCount++;
      whereClause += `WHERE o.status = $${paramCount}`;
      queryParams.push(status);
    }

    // Add search filter
    if (search) {
      paramCount++;
      const searchClause = `${whereClause ? 'AND' : 'WHERE'} (name ILIKE $${paramCount} OR name_ar ILIKE $${paramCount} OR email ILIKE $${paramCount})`;
      whereClause += ` ${searchClause}`;
      queryParams.push(`%${search}%`);
    }

    // Get organizations with competition count
    const organizationsQuery = `
      SELECT
        o.*,
        COUNT(c.id) as competitions_count,
        COALESCE(SUM(CAST(c.ticket_price AS DECIMAL) * c.sold_tickets), 0) as total_revenue
      FROM organizations o
      LEFT JOIN competitions c ON o.id = c.organization_id
      ${whereClause}
      GROUP BY o.id
      ORDER BY o.created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;

    queryParams.push(limit, offset);

    const result = await pool.query(organizationsQuery, queryParams);

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM organizations o ${whereClause}`;
    const countResult = await pool.query(countQuery, queryParams.slice(0, -2)); // Remove limit and offset
    const total = parseInt(countResult.rows[0].total);

    console.log(`✅ Found ${result.rows.length} organizations`);

    res.json({
      success: true,
      data: {
        organizations: result.rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get admin organizations error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Update organization status
// @route   PUT /api/v1/admin/organizations/:id
// @access  Private (Admin)
export const updateOrganizationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    console.log(`🔄 Updating organization ${id} status to ${status}`);

    // Validate status value
    const validStatuses = ['pending_approval', 'active', 'blocked'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    // Get current organization to validate status transition
    const currentOrgResult = await pool.query(
      'SELECT id, status, name, name_ar, legal_name, legal_name_ar, email, registration_number, created_at FROM organizations WHERE id = $1',
      [id]
    );

    if (currentOrgResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Organization not found'
      });
    }

    const currentOrg = currentOrgResult.rows[0];
    const currentStatus = currentOrg.status;

    // Validate status transitions
    if (status === 'active' && currentStatus === 'blocked') {
      console.log(`🔄 Reactivating organization: ${currentOrg.name}`);
    } else if (status === 'blocked' && currentStatus === 'active') {
      console.log(`⏸️ Blocking organization: ${currentOrg.name}`);
    } else if (status === 'active' && currentStatus === 'pending_approval') {
      console.log(`✅ Approving organization: ${currentOrg.name}`);
    } else if (currentStatus === status) {
      return res.status(400).json({
        success: false,
        error: `Organization is already ${status}`
      });
    }

    // Update organization status
    const result = await pool.query(
      'UPDATE organizations SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [status, id]
    );

    console.log('✅ Organization status updated successfully');

    // Create notification for status change
    const { createNotification } = await import('../utils/notifications.js');
    let notificationTitle = '';
    let notificationMessage = '';

    if (status === 'active' && currentStatus === 'blocked') {
      notificationTitle = 'Organization Reactivated';
      notificationMessage = `${currentOrg.name} has been reactivated and can now operate normally.`;
    } else if (status === 'blocked') {
      notificationTitle = 'Organization Blocked';
      notificationMessage = `${currentOrg.name} has been blocked and cannot create new competitions.`;
    } else if (status === 'active' && currentStatus === 'pending_approval') {
      notificationTitle = 'Organization Approved';
      notificationMessage = `${currentOrg.name} has been approved and can now start creating competitions.`;
    }

    if (notificationTitle) {
      createNotification('info', notificationTitle, notificationMessage, false);
    }

    // Send email notification if status changed to active
    if (status === 'active' && currentStatus !== 'active') {
      try {
        const adminEmail = req.admin?.email || 'admin';
        const updatedOrganization = result.rows[0];
        
        let notificationResult = null;
        
        if (currentStatus === 'pending_approval') {
          // Organization approved - send activation notification to invite posting advertisements
          notificationResult = await organizationNotificationService.sendActivationNotification(
            updatedOrganization,
            adminEmail
          );
          console.log('📧 Activation notification sent to:', updatedOrganization.email);
        } else if (currentStatus === 'blocked') {
          // Organization reactivated
          notificationResult = await organizationNotificationService.sendReactivationNotification(
            updatedOrganization,
            adminEmail
          );
          console.log('📧 Reactivation notification sent to:', updatedOrganization.email);
        }
        
        if (notificationResult && !notificationResult.success) {
          console.warn('⚠️ Email notification failed but status update succeeded:', notificationResult.error);
        }
      } catch (emailError) {
        console.error('❌ Failed to send status change notification:', emailError);
        // Don't fail the status update if email fails - this is important for admin operations
      }
    }

    res.json({
      success: true,
      message: 'Organization status updated successfully',
      data: {
        organization: result.rows[0],
        previousStatus: currentStatus
      }
    });
  } catch (error) {
    console.error('Update organization status error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Update organization details
// @route   PUT /api/v1/admin/organizations/:id/details
// @access  Private (Admin)
export const updateOrganizationDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      name_ar,
      legal_name,
      legal_name_ar,
      registration_number,
      tax_id,
      email,
      phone,
      website,
      address,
      description,
      logo_url,
      commission_rate
    } = req.body;

    console.log(`📝 Updating organization ${id} details`);
    console.log('Request body:', req.body);

    // Check if organization exists
    const existingOrg = await pool.query(
      'SELECT * FROM organizations WHERE id = $1',
      [id]
    );

    if (existingOrg.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Organization not found'
      });
    }

    const currentOrg = existingOrg.rows[0];

    // Build dynamic update query - only update fields that are provided and not empty
    const updateFields = [];
    const updateValues = [];
    let paramCount = 1;

    // Helper function to add field to update if it's provided and not empty
    const addFieldIfProvided = (fieldName, value, dbFieldName = fieldName) => {
      // Skip if value is undefined, null, empty string, or only whitespace
      if (value === undefined || value === null || value === '' || 
          (typeof value === 'string' && value.trim() === '')) {
        return;
      }
      updateFields.push(`${dbFieldName} = $${paramCount}`);
      updateValues.push(value);
      paramCount++;
    };

    // Add fields to update
    addFieldIfProvided('name', name);
    addFieldIfProvided('name_ar', name_ar);
    addFieldIfProvided('legal_name', legal_name);
    addFieldIfProvided('legal_name_ar', legal_name_ar);
    addFieldIfProvided('registration_number', registration_number);
    addFieldIfProvided('tax_id', tax_id);
    addFieldIfProvided('email', email);
    addFieldIfProvided('phone', phone);
    addFieldIfProvided('website', website);
    addFieldIfProvided('address', address);
    addFieldIfProvided('description', description);
    addFieldIfProvided('logo_url', logo_url);
    addFieldIfProvided('commission_rate', commission_rate);

    // If no fields to update, return current organization
    if (updateFields.length === 0) {
      return res.json({
        success: true,
        message: 'No changes to update',
        data: {
          organization: currentOrg
        }
      });
    }

    // Check for duplicates only for fields that have meaningful non-empty values and are different from current
    const fieldsToCheck = [];
    
    // Only add fields that have actual meaningful values (not empty strings)
    if (email && typeof email === 'string' && email.trim() !== '' && email.trim() !== currentOrg.email) {
      fieldsToCheck.push({ field: 'email', value: email.trim(), dbField: 'email' });
    }
    if (registration_number && typeof registration_number === 'string' && registration_number.trim() !== '' && registration_number.trim() !== currentOrg.registration_number) {
      fieldsToCheck.push({ field: 'registration number', value: registration_number.trim(), dbField: 'registration_number' });
    }
    if (tax_id && typeof tax_id === 'string' && tax_id.trim() !== '' && tax_id.trim() !== currentOrg.tax_id) {
      fieldsToCheck.push({ field: 'tax ID', value: tax_id.trim(), dbField: 'tax_id' });
    }

    // Only perform duplicate check if we have fields to check
    if (fieldsToCheck.length > 0) {
      // Check each field individually to avoid complex OR queries
      for (const fieldInfo of fieldsToCheck) {
        const duplicateQuery = `
          SELECT id FROM organizations 
          WHERE ${fieldInfo.dbField} = $1 AND id != $2
        `;
        
        const duplicateCheck = await pool.query(duplicateQuery, [fieldInfo.value, id]);
        
        if (duplicateCheck.rows.length > 0) {
          return res.status(400).json({
            success: false,
            error: `An organization with this ${fieldInfo.field} already exists`
          });
        }
      }
    }

    // Add updated_at to the update
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    updateValues.push(id); // Add id as the last parameter for WHERE clause

    // Build and execute update query
    const updateQuery = `
      UPDATE organizations SET
        ${updateFields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await pool.query(updateQuery, updateValues);

    console.log('✅ Organization details updated successfully');

    // Create notification
    const { createNotification } = await import('../utils/notifications.js');
    createNotification(
      'info',
      'Organization Updated',
      `${result.rows[0].name} organization details have been updated by admin.`,
      false
    );

    res.json({
      success: true,
      message: 'Organization details updated successfully',
      data: {
        organization: result.rows[0]
      }
    });
  } catch (error) {
    console.error('Update organization details error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Get all competitions for admin
// @route   GET /api/v1/admin/competitions
// @access  Private (Admin)
export const getAdminCompetitions = async (req, res) => {
  try {
    console.log('🏆 Fetching competitions for admin');

    const { page = 1, limit = 10, status, search } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let queryParams = [];
    let paramCount = 0;

    // Add status filter
    if (status && status !== 'all') {
      paramCount++;
      whereClause += `WHERE c.status = $${paramCount}`;
      queryParams.push(status);
    }

    // Add search filter
    if (search) {
      paramCount++;
      const searchClause = `${whereClause ? 'AND' : 'WHERE'} (c.title ILIKE $${paramCount} OR o.name ILIKE $${paramCount})`;
      whereClause += ` ${searchClause}`;
      queryParams.push(`%${search}%`);
    }

    // Get competitions with organization info
    const competitionsQuery = `
      SELECT
        c.*,
        o.name as organization_name
      FROM competitions c
      LEFT JOIN organizations o ON c.organization_id = o.id
      ${whereClause}
      ORDER BY c.created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;

    queryParams.push(limit, offset);

    const result = await pool.query(competitionsQuery, queryParams);

    // Process competitions to determine correct status
    const processedCompetitions = result.rows.map(competition => {
      let actualStatus = competition.status;
      const now = new Date();
      const drawDate = new Date(competition.draw_date);

      // If there's a winner, status should be 'completed'
      if (competition.winner_user_id) {
        actualStatus = 'completed';
      }
      // If draw_date has passed and no winner, it should be 'live'
      else if (drawDate <= now && !competition.winner_user_id && competition.status === 'active') {
        actualStatus = 'live';
      }

      return {
        ...competition,
        status: actualStatus
      };
    });

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM competitions c
      LEFT JOIN organizations o ON c.organization_id = o.id
      ${whereClause}
    `;
    const countResult = await pool.query(countQuery, queryParams.slice(0, -2));
    const total = parseInt(countResult.rows[0].total);

    console.log(`✅ Found ${result.rows.length} competitions`);

    res.json({
      success: true,
      data: {
        competitions: processedCompetitions,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get admin competitions error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Get competition details
// @route   GET /api/v1/admin/competitions/:id
// @access  Private (Admin)
export const getCompetitionDetails = async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`🔍 Fetching competition details for ID: ${id}`);

    // Get competition details with organization info and participant count
    const competitionResult = await pool.query(
      `SELECT
        c.id, c.organization_id, c.title, c.description, c.prize_title, c.prize_description,
        c.prize_value, c.prize_images, c.ticket_price, c.max_tickets,
        c.sold_tickets, c.min_tickets, c.status, c.start_date, c.end_date, c.draw_date,
        c.youtube_stream_url, c.winner_announced_at,
        c.terms_conditions, c.created_at, c.updated_at, c.title_ar, c.description_ar,
        c.prize_title_ar, c.prize_description_ar, c.metadata,
        c.cancellation_reason, c.cancelled_at, c.is_cancelled, c.winning_ticket_id,
        c.stream_date_time, c.winner_user_id, c.draw_conducted_at, c.sequence_number, c.admin_documents,
        o.name as organization_name,
        o.name_ar as organization_name_ar,
        COUNT(t.id) as participant_count,
        (COUNT(t.id) * c.ticket_price) as total_revenue
      FROM competitions c
      LEFT JOIN organizations o ON c.organization_id = o.id
      LEFT JOIN tickets t ON c.id = t.competition_id
      WHERE c.id = $1
      GROUP BY c.id, c.organization_id, c.title, c.description, c.prize_title, c.prize_description,
        c.prize_value, c.prize_images, c.ticket_price, c.max_tickets,
        c.sold_tickets, c.min_tickets, c.status, c.start_date, c.end_date, c.draw_date,
        c.youtube_stream_url, c.winner_announced_at,
        c.terms_conditions, c.created_at, c.updated_at, c.title_ar, c.description_ar,
        c.prize_title_ar, c.prize_description_ar, c.metadata,
        c.cancellation_reason, c.cancelled_at, c.is_cancelled, c.winning_ticket_id,
        c.stream_date_time, c.winner_user_id, c.draw_conducted_at, c.sequence_number, c.admin_documents, o.name, o.name_ar`,
      [id]
    );

    if (competitionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Competition not found'
      });
    }

    const competition = competitionResult.rows[0];

    // Get participants list
    const participantsResult = await pool.query(
      `SELECT
        t.id as ticket_id,
        t.ticket_number,
        c.ticket_price as price,
        t.purchased_at,
        t.status as ticket_status,
        u.id as user_id,
        u.first_name,
        u.last_name,
        u.email,
        u.phone
      FROM tickets t
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN competitions c ON t.competition_id = c.id
      WHERE t.competition_id = $1
      ORDER BY t.purchased_at DESC`,
      [id]
    );

    // Parse JSON fields safely
    let parsedPrizeImages = [];
    let parsedMetadata = {};
    let parsedAdminDocuments = [];

    // Handle prize_images - could be string, object, or null
    if (competition.prize_images) {
      if (typeof competition.prize_images === 'string') {
        try {
          parsedPrizeImages = JSON.parse(competition.prize_images);
        } catch (e) {
          console.warn('Failed to parse prize_images string:', e);
          parsedPrizeImages = [];
        }
      } else if (Array.isArray(competition.prize_images)) {
        parsedPrizeImages = competition.prize_images;
      } else {
        parsedPrizeImages = [];
      }
    }

    // Handle metadata - could be string, object, or null
    if (competition.metadata) {
      if (typeof competition.metadata === 'string') {
        try {
          parsedMetadata = JSON.parse(competition.metadata);
        } catch (e) {
          console.warn('Failed to parse metadata string:', e);
          parsedMetadata = {};
        }
      } else if (typeof competition.metadata === 'object') {
        parsedMetadata = competition.metadata;
      } else {
        parsedMetadata = {};
      }
    }

    // Handle admin_documents - could be string, object, or null
    if (competition.admin_documents) {
      if (typeof competition.admin_documents === 'string') {
        try {
          parsedAdminDocuments = JSON.parse(competition.admin_documents);
        } catch (e) {
          console.warn('Failed to parse admin_documents string:', e);
          parsedAdminDocuments = [];
        }
      } else if (Array.isArray(competition.admin_documents)) {
        parsedAdminDocuments = competition.admin_documents;
      } else {
        parsedAdminDocuments = [];
      }
    }

    // Return response with correct structure for frontend
    res.json({
      success: true,
      data: {
        competition: {
          ...competition,
          prize_images: parsedPrizeImages,
          metadata: parsedMetadata,
          admin_documents: parsedAdminDocuments
        },
        participants: participantsResult.rows,
        media: [],
        documents: parsedAdminDocuments
      }
    });

  } catch (error) {
    console.error('❌ Error fetching competition details:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch competition details'
    });
  }
};

// Temporary backup of original query
/*
Original complex query:
SELECT
  c.id, c.organization_id, c.title, c.description, c.prize_title, c.prize_description,
  c.prize_value, c.prize_images, c.ticket_price, c.max_tickets,
  c.sold_tickets, c.min_tickets, c.status, c.start_date, c.end_date, c.draw_date,
  c.youtube_stream_url, c.winner_announced_at,
  c.terms_conditions, c.created_at, c.updated_at, c.title_ar, c.description_ar,
  c.prize_title_ar, c.prize_description_ar, c.metadata,
  c.cancellation_reason, c.cancelled_at, c.is_cancelled, c.winning_ticket_id,
  c.stream_date_time, c.winner_user_id, c.draw_conducted_at, c.sequence_number, c.admin_documents,
  o.name as organization_name,
  o.name_ar as organization_name_ar,
  COUNT(t.id) as participant_count,
  (COUNT(t.id) * c.ticket_price) as total_revenue
FROM competitions c
LEFT JOIN organizations o ON c.organization_id = o.id
LEFT JOIN tickets t ON c.id = t.competition_id
WHERE c.id = $1
GROUP BY c.id, c.organization_id, c.title, c.description, c.prize_title, c.prize_description,
  c.prize_value, c.prize_images, c.ticket_price, c.max_tickets,
  c.sold_tickets, c.min_tickets, c.status, c.start_date, c.end_date, c.draw_date,
  c.youtube_stream_url, c.winner_announced_at,
  c.terms_conditions, c.created_at, c.updated_at, c.title_ar, c.description_ar,
  c.prize_title_ar, c.prize_description_ar, c.metadata,
  c.cancellation_reason, c.cancelled_at, c.is_cancelled, c.winning_ticket_id,
  c.stream_date_time, c.winner_user_id, c.draw_conducted_at, c.sequence_number, c.admin_documents, o.name, o.name_ar
*/

// Get participants list query:
/*
SELECT
  t.id as ticket_id,
  t.ticket_number,
  c.ticket_price as price,
  t.purchased_at,
  u.id as user_id,
  u.first_name,
  u.last_name,
  u.email,
  u.phone
FROM tickets t
LEFT JOIN users u ON t.user_id = u.id
LEFT JOIN competitions c ON t.competition_id = c.id
WHERE t.competition_id = $1
ORDER BY t.purchased_at DESC
*/

// Get competition images and videos query:
/*
SELECT
  id,
  filename,
  original_name,
  mime_type,
  image_urls,
  created_at
FROM uploaded_images
WHERE competition_id = $1
ORDER BY created_at ASC
*/

// @desc    Update competition details
// @route   PUT /api/v1/admin/competitions/:id
// @access  Private (Admin)
export const updateCompetitionDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      title_ar,
      description,
      description_ar,
      prize_title,
      prize_title_ar,
      prize_description,
      prize_description_ar,
      prize_value,
      prize_images,
      ticket_price,
      max_tickets,
      start_date,
      end_date,
      draw_date,
      terms_conditions,
      organization_id
    } = req.body;

    console.log(`📝 Updating competition ${id}`);

    // Check if competition exists and get current status
    const existingCompetition = await pool.query(
      'SELECT id, status, sold_tickets, organization_id FROM competitions WHERE id = $1',
      [id]
    );

    if (existingCompetition.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Competition not found'
      });
    }

    const currentCompetition = existingCompetition.rows[0];

    // If organization_id is provided, validate it exists
    if (organization_id && organization_id !== currentCompetition.organization_id) {
      const orgCheck = await pool.query(
        'SELECT id FROM organizations WHERE id = $1',
        [organization_id]
      );
      
      if (orgCheck.rows.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Invalid organization ID'
        });
      }
    }

    // Prevent editing critical fields if competition has participants
    if (currentCompetition.sold_tickets > 0) {
      // Only allow editing of non-critical fields
      const allowedFields = ['description', 'description_ar', 'terms_conditions'];
      const restrictedFields = ['ticket_price', 'max_tickets', 'start_date', 'end_date', 'draw_date', 'organization_id'];

      for (const field of restrictedFields) {
        if (req.body[field] !== undefined) {
          return res.status(400).json({
            success: false,
            error: `Cannot modify ${field} - competition has active participants`
          });
        }
      }
    }

    // Update competition
    const result = await pool.query(
      `UPDATE competitions SET
        title = $1,
        title_ar = $2,
        description = $3,
        description_ar = $4,
        prize_title = $5,
        prize_title_ar = $6,
        prize_description = $7,
        prize_description_ar = $8,
        prize_value = $9,
        prize_images = $10,
        ticket_price = $11,
        max_tickets = $12,
        start_date = $13,
        end_date = $14,
        draw_date = $15,
        terms_conditions = $16,
        organization_id = COALESCE($17, organization_id),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $18
       RETURNING *`,
      [title, title_ar, description, description_ar, prize_title, prize_title_ar,
       prize_description, prize_description_ar, prize_value, 
       prize_images ? JSON.stringify(prize_images) : null,
       ticket_price, max_tickets, start_date, end_date, draw_date, terms_conditions, organization_id, id]
    );

    // Log admin action
    await logAdminAction(req.admin.id, req.admin.email, 'competition_update', 'competition', id, {
      updated_fields: Object.keys(req.body),
      had_participants: currentCompetition.sold_tickets > 0,
      organization_changed: organization_id && organization_id !== currentCompetition.organization_id
    }, req.ip, req.get('User-Agent'));

    res.json({
      success: true,
      message: 'Competition updated successfully',
      data: {
        competition: result.rows[0]
      }
    });
  } catch (error) {
    console.error('Update competition error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Update competition status (pause/stop)
// @route   PUT /api/v1/admin/competitions/:id
// @access  Private (Admin)
export const updateCompetitionStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;

    console.log(`🔄 Updating competition ${id} status to ${status}`);

    // Validate status
    const validStatuses = ['draft', 'active', 'paused', 'stopped', 'completed', 'cancelled', 'under_draw', 'live'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    // Get current competition
    const currentResult = await pool.query(
      'SELECT id, status, title, sold_tickets FROM competitions WHERE id = $1',
      [id]
    );

    if (currentResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Competition not found'
      });
    }

    const currentCompetition = currentResult.rows[0];

    // Validate status transitions
    if (status === 'stopped' && currentCompetition.status === 'completed') {
      return res.status(400).json({
        success: false,
        error: 'Cannot stop a completed competition'
      });
    }

    // Update competition status
    const result = await pool.query(
      'UPDATE competitions SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [status, id]
    );

    // Log admin action
    await logAdminAction(req.admin.id, req.admin.email, `competition_${status}`, 'competition', id, {
      previous_status: currentCompetition.status,
      new_status: status,
      reason: reason || '',
      participants_count: currentCompetition.sold_tickets
    }, req.ip, req.get('User-Agent'));

    // Create notification
    const { createNotification } = await import('../utils/notifications.js');
    let notificationTitle = '';
    let notificationMessage = '';

    if (status === 'paused') {
      notificationTitle = 'Competition Paused';
      notificationMessage = `${currentCompetition.title} has been paused. Ticket sales are temporarily suspended.`;
    } else if (status === 'stopped') {
      notificationTitle = 'Competition Stopped';
      notificationMessage = `${currentCompetition.title} has been permanently stopped.`;
    } else if (status === 'active') {
      notificationTitle = 'Competition Resumed';
      notificationMessage = `${currentCompetition.title} has been resumed and is now active.`;
    } else if (status === 'under_draw') {
      notificationTitle = 'Competition Under Draw';
      notificationMessage = `${currentCompetition.title} is now under draw process.`;
    } else if (status === 'live') {
      notificationTitle = 'Competition Live';
      notificationMessage = `${currentCompetition.title} is now live for drawing.`;
    }

    if (notificationTitle) {
      createNotification('info', notificationTitle, notificationMessage, false);
    }

    console.log('✅ Competition status updated successfully');

    res.json({
      success: true,
      message: 'Competition status updated successfully',
      data: {
        competition: result.rows[0],
        previous_status: currentCompetition.status
      }
    });
  } catch (error) {
    console.error('Update competition status error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Create competition for organization
// @route   POST /api/v1/admin/competitions
// @access  Private (Admin)
export const createCompetitionForOrganization = async (req, res) => {
  try {
    console.log('📝 Admin creating competition for organization:', JSON.stringify(req.body, null, 2));

    const {
      organizationId,
      title,
      title_ar,
      description,
      description_ar,
      prizeTitle,
      prizeTitle_ar,
      prizeDescription,
      prizeDescription_ar,
      prizeValue,
      prizeImages = [],
      ticketPrice,
      maxTickets,
      minTickets = 1,
      startDate,
      endDate,
      drawDate,
      youtubeStreamUrl,
      termsConditions,
      metadata = {},
      adminDocuments = []
    } = req.body;

    // Validate required fields
    console.log('🔍 Validating required fields...');
    const missingFields = [];
    if (!organizationId) missingFields.push('organizationId');
    if (!title) missingFields.push('title');
    if (!prizeTitle) missingFields.push('prizeTitle');
    if (!prizeValue) missingFields.push('prizeValue');
    if (!ticketPrice) missingFields.push('ticketPrice');
    if (!maxTickets) missingFields.push('maxTickets');
    if (!startDate) missingFields.push('startDate');
    if (!endDate) missingFields.push('endDate');
    if (!drawDate) missingFields.push('drawDate');
    
    if (missingFields.length > 0) {
      console.log('❌ Missing required fields:', missingFields);
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        missingFields
      });
    }
    console.log('✅ All required fields present');

    // Verify organization exists
    console.log('🔍 Verifying organization:', organizationId);
    const orgResult = await pool.query(
      'SELECT id, name, status FROM organizations WHERE id = $1',
      [organizationId]
    );

    if (orgResult.rows.length === 0) {
      console.log('❌ Organization not found:', organizationId);
      return res.status(404).json({
        success: false,
        error: 'Organization not found'
      });
    }

    const organization = orgResult.rows[0];
    console.log('✅ Organization found:', organization.name, 'Status:', organization.status);
    if (organization.status !== 'active' && organization.status !== 'approved') {
      console.log('❌ Organization not active/approved:', organization.status);
      return res.status(400).json({
        success: false,
        error: 'Organization must be active or approved to create competitions'
      });
    }

    // Validate dates
    const now = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);
    const draw = new Date(drawDate);

    if (start >= end) {
      return res.status(400).json({
        success: false,
        error: 'Start date must be before end date'
      });
    }

    if (draw <= end) {
      return res.status(400).json({
        success: false,
        error: 'Draw date must be after end date'
      });
    }

    // Create competition
    const result = await pool.query(`
      INSERT INTO competitions (
        organization_id, title, title_ar, description, description_ar,
        prize_title, prize_title_ar, prize_description, prize_description_ar,
        prize_value, prize_images, ticket_price, max_tickets, min_tickets,
        start_date, end_date, draw_date, youtube_stream_url, terms_conditions,
        metadata, status, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, 'draft', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      ) RETURNING *
    `, [
      organizationId, title, title_ar, description, description_ar,
      prizeTitle, prizeTitle_ar, prizeDescription, prizeDescription_ar,
      prizeValue, JSON.stringify(prizeImages), ticketPrice, maxTickets, minTickets,
      startDate, endDate, drawDate, youtubeStreamUrl, termsConditions,
      JSON.stringify(metadata)
    ]);

    const competition = result.rows[0];

    console.log('✅ Competition created successfully:', competition.id);

    // Safely parse JSON fields
    let parsedPrizeImages = [];
    let parsedMetadata = {};
    
    // Handle prize_images - could be string, object, or null
    if (competition.prize_images) {
      if (typeof competition.prize_images === 'string') {
        try {
          parsedPrizeImages = JSON.parse(competition.prize_images);
        } catch (e) {
          console.warn('Failed to parse prize_images string:', e);
          parsedPrizeImages = [];
        }
      } else if (Array.isArray(competition.prize_images)) {
        parsedPrizeImages = competition.prize_images;
      } else {
        parsedPrizeImages = [];
      }
    }
    
    // Handle metadata - could be string, object, or null
    if (competition.metadata) {
      if (typeof competition.metadata === 'string') {
        try {
          parsedMetadata = JSON.parse(competition.metadata);
        } catch (e) {
          console.warn('Failed to parse metadata string:', e);
          parsedMetadata = {};
        }
      } else if (typeof competition.metadata === 'object') {
        parsedMetadata = competition.metadata;
      } else {
        parsedMetadata = {};
      }
    }

    res.status(201).json({
      success: true,
      message: 'Competition created successfully',
      data: {
        competition: {
          ...competition,
          organization_name: organization.name,
          prize_images: parsedPrizeImages,
          metadata: parsedMetadata
        }
      }
    });
  } catch (error) {
    console.error('Create competition for organization error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Delete competition with refund processing
// @route   DELETE /api/v1/admin/competitions/:id
// @access  Private (Admin)
export const deleteCompetitionWithRefunds = async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const { id } = req.params;
    const { reason = 'Competition cancelled by administrator' } = req.body;

    console.log(`🗑️ Deleting competition ${id} with refund processing`);

    // Get competition details and participants
    const competitionResult = await client.query(
      `SELECT c.*, COUNT(t.id) as participant_count, SUM(t.purchase_price) as total_refund_amount
       FROM competitions c
       LEFT JOIN tickets t ON c.id = t.competition_id
       WHERE c.id = $1
       GROUP BY c.id`,
      [id]
    );

    if (competitionResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        error: 'Competition not found'
      });
    }

    const competition = competitionResult.rows[0];

    // Prevent deletion of completed competitions
    if (competition.status === 'completed') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: 'Cannot delete completed competitions'
      });
    }

    const participantCount = parseInt(competition.participant_count) || 0;
    const totalRefundAmount = parseFloat(competition.total_refund_amount) || 0;

    console.log(`💰 Processing refunds for ${participantCount} participants, total: ${totalRefundAmount}`);

    // Get all tickets for refund processing
    if (participantCount > 0) {
      const ticketsResult = await client.query(
        `SELECT t.*, u.email, u.first_name, u.last_name
         FROM tickets t
         LEFT JOIN users u ON t.user_id = u.id
         WHERE t.competition_id = $1`,
        [id]
      );

      // Process refunds for each participant
      for (const ticket of ticketsResult.rows) {
        if (ticket.user_id) {
          // Create refund transaction record
          await client.query(
            `INSERT INTO transactions (
               id, user_id, competition_id, ticket_id, type, amount, currency, 
               status, description, payment_reference, processed_at, created_at
             ) VALUES (
               gen_random_uuid(), $1, $2, $3, 'refund', $4, 'JOD',
               'completed', $5, $6, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
             )`,
            [
              ticket.user_id, 
              id, 
              ticket.id, 
              ticket.purchase_price, 
              `Refund for cancelled competition: ${reason}`,
              `REF-${Date.now()}-${ticket.id.slice(0, 8)}`
            ]
          );

          // Update ticket status to refunded
          await client.query(
            `UPDATE tickets SET status = 'refunded' WHERE id = $1`,
            [ticket.id]
          );
        }
      }
    }

    // Delete the competition (tickets will be cascade deleted)
    await client.query('DELETE FROM competitions WHERE id = $1', [id]);

    // Log admin action
    await logAdminAction(req.admin.id, req.admin.email, 'competition_delete', 'competition', id, {
      competition_title: competition.title,
      participant_count: participantCount,
      total_refund_amount: totalRefundAmount,
      reason: reason
    }, req.ip, req.get('User-Agent'));

    await client.query('COMMIT');

    // Create notification
    const { createNotification } = await import('../utils/notifications.js');
    createNotification(
      'warning',
      'Competition Deleted',
      `${competition.title} has been deleted. ${participantCount} participants have been refunded ${totalRefundAmount} JOD.`,
      false
    );

    console.log('✅ Competition deleted and refunds processed successfully');

    res.json({
      success: true,
      message: 'Competition deleted and refunds processed successfully',
      data: {
        deleted_competition_id: id,
        participant_count: participantCount,
        total_refund_amount: totalRefundAmount,
        refunds_processed: participantCount > 0
      }
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Delete competition error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  } finally {
    client.release();
  }
};

// @desc    Delete competition
// @route   DELETE /api/v1/admin/competitions/:id
// @access  Private (Admin)
export const deleteCompetition = async (req, res) => {
  try {
    const { id } = req.params;

    console.log(`🗑️ Deleting competition ${id}`);

    // First check if competition exists
    const checkResult = await pool.query('SELECT * FROM competitions WHERE id = $1', [id]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Competition not found'
      });
    }

    // Delete the competition
    await pool.query('DELETE FROM competitions WHERE id = $1', [id]);

    console.log('✅ Competition deleted successfully');

    res.json({
      success: true,
      message: 'Competition deleted successfully'
    });
  } catch (error) {
    console.error('Delete competition error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Get admin notifications
// @route   GET /api/v1/admin/notifications
// @access  Private (Admin only)
export const getAdminNotifications = async (req, res) => {
  try {
    const { unread, actionRequired, type, locale } = req.query;

    const filters = {};
    if (unread === 'true') filters.unread = true;
    if (actionRequired === 'true') filters.actionRequired = true;
    if (type) filters.type = type;

    let notifications = getNotifications(filters);

    // Localize notifications based on locale
    if (locale === 'ar') {
      notifications = notifications.map(notification => ({
        ...notification,
        title: notification.titleAr || notification.title,
        message: notification.messageAr || notification.message
      }));
    }

    res.json({
      success: true,
      data: {
        notifications,
        total: notifications.length,
        unreadCount: getNotifications({ unread: true }).length
      }
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Mark notification as read
// @route   PUT /api/v1/admin/notifications/:id/read
// @access  Private (Admin only)
export const markNotificationRead = async (req, res) => {
  try {
    const { id } = req.params;

    const success = markNotificationAsRead(id);

    if (!success) {
      return res.status(404).json({
        success: false,
        error: 'Notification not found'
      });
    }

    res.json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Mark all notifications as read
// @route   PUT /api/v1/admin/notifications/read-all
// @access  Private (Admin only)
export const markAllNotificationsRead = async (req, res) => {
  try {
    const count = markAllNotificationsAsRead();

    res.json({
      success: true,
      message: `${count} notifications marked as read`
    });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Delete notification
// @route   DELETE /api/v1/admin/notifications/:id
// @access  Private (Admin only)
export const deleteAdminNotification = async (req, res) => {
  try {
    const { id } = req.params;

    const success = deleteNotification(id);

    if (!success) {
      return res.status(404).json({
        success: false,
        error: 'Notification not found'
      });
    }

    res.json({
      success: true,
      message: 'Notification deleted'
    });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// Helper function to log admin actions
// User Management Functions

// @desc    Get all users with pagination and filters
// @route   GET /api/v1/admin/users
// @access  Private (Admin only)
export const getAllUsers = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search = '',
      status = '',
      sortBy = 'created_at',
      sortOrder = 'DESC'
    } = req.query;

    const offset = (page - 1) * limit;
    let whereClause = 'WHERE 1=1';
    const queryParams = [];
    let paramIndex = 1;

    // Search filter
    if (search) {
      whereClause += ` AND (u.email ILIKE $${paramIndex} OR u.first_name ILIKE $${paramIndex + 1} OR u.last_name ILIKE $${paramIndex + 2})`;
      const searchPattern = `%${search}%`;
      queryParams.push(searchPattern, searchPattern, searchPattern);
      paramIndex += 3;
    }

    // Status filter
    if (status) {
      whereClause += ` AND u.status = $${paramIndex}`;
      queryParams.push(status);
      paramIndex++;
    }

    // Validate sort parameters
    const allowedSortFields = ['created_at', 'email', 'status', 'last_login', 'first_name', 'last_name'];
    const allowedSortOrders = ['ASC', 'DESC'];
    const validSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
    const validSortOrder = allowedSortOrders.includes(sortOrder.toUpperCase()) ? sortOrder.toUpperCase() : 'DESC';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM users u
      ${whereClause}
    `;
    const countResult = await pool.query(countQuery, queryParams);
    const totalUsers = parseInt(countResult.rows[0].total);

    // Get users with pagination
    const usersQuery = `
      SELECT 
        u.id,
        u.email,
        u.first_name,
        u.last_name,
        u.phone,
        u.status,
        u.is_active,
        u.email_verified,
        u.phone_verified,
        u.avatar_url,
        u.created_at,
        u.updated_at,
        u.last_login,
        COUNT(DISTINCT t.id) as total_tickets,
        COUNT(DISTINCT tr.id) as total_orders,
        COALESCE(SUM(tr.amount), 0) as total_spent
      FROM users u
      LEFT JOIN tickets t ON u.id = t.user_id
      LEFT JOIN transactions tr ON u.id = tr.user_id AND tr.status = 'completed'
      ${whereClause}
      GROUP BY u.id
      ORDER BY u.${validSortBy} ${validSortOrder}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    
    queryParams.push(limit, offset);
    const usersResult = await pool.query(usersQuery, queryParams);

    await logAdminAction(req.admin.id, req.admin.email, 'VIEW_USERS', 'users', null, 'Viewed users list', req.ip, req.get('User-Agent'));

    res.json({
      success: true,
      data: {
        users: usersResult.rows,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalUsers / limit),
          totalUsers,
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка при получении списка пользователей'
    });
  }
};

// @desc    Get user by ID
// @route   GET /api/v1/admin/users/:id
// @access  Private (Admin only)
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const userQuery = `
      SELECT 
        u.*,
        COUNT(DISTINCT t.id) as total_tickets,
        COUNT(DISTINCT tr.id) as total_orders,
        COALESCE(SUM(tr.amount), 0) as total_spent,
        json_agg(
          DISTINCT json_build_object(
            'id', t.id,
            'ticket_number', t.ticket_number,
            'competition_title', c.title,
            'purchase_price', t.purchase_price,
            'created_at', t.created_at,
            'status', t.status
          )
        ) FILTER (WHERE t.id IS NOT NULL) as recent_tickets
      FROM users u
      LEFT JOIN tickets t ON u.id = t.user_id
      LEFT JOIN transactions tr ON u.id = tr.user_id AND tr.status = 'completed'
      LEFT JOIN competitions c ON t.competition_id = c.id
      WHERE u.id = $1
      GROUP BY u.id
    `;

    const result = await pool.query(userQuery, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }

    await logAdminAction(req.admin.id, req.admin.email, 'VIEW_USER', 'user', id, `Viewed user details: ${id}`, req.ip, req.get('User-Agent'));

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Get user by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка при получении данных пользователя'
    });
  }
};

// @desc    Update user status
// @route   PUT /api/v1/admin/users/:id/status
// @access  Private (Admin only)
export const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, is_active, reason } = req.body;

    // Validate status
    const allowedStatuses = ['active', 'suspended', 'banned', 'pending_verification'];
    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Недопустимый статус пользователя'
      });
    }

    // Check if user exists
    const userCheck = await pool.query('SELECT id, email, status FROM users WHERE id = $1', [id]);
    if (userCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }

    const currentUser = userCheck.rows[0];
    let updateFields = [];
    let updateValues = [];
    let paramIndex = 1;

    if (status !== undefined) {
      updateFields.push(`status = $${paramIndex}`);
      updateValues.push(status);
      paramIndex++;
    }

    if (is_active !== undefined) {
      updateFields.push(`is_active = $${paramIndex}`);
      updateValues.push(is_active);
      paramIndex++;
    }

    updateFields.push(`updated_at = NOW()`);
    updateValues.push(id);

    const updateQuery = `
      UPDATE users 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING id, email, status, is_active, updated_at
    `;

    const result = await pool.query(updateQuery, updateValues);
    const updatedUser = result.rows[0];

    await logAdminAction(
      req.admin.id, 
      req.admin.email,
      'UPDATE_USER_STATUS', 
      'user',
      id,
      `Updated user ${currentUser.email} status from ${currentUser.status} to ${status || 'unchanged'}. Reason: ${reason || 'No reason provided'}`,
      req.ip,
      req.get('User-Agent')
    );

    // Send email notification if status changed
    if (status && status !== currentUser.status) {
      try {
        const adminEmail = req.admin?.email || 'admin';
        const userData = {
          id: updatedUser.id,
          email: updatedUser.email,
          first_name: currentUser.first_name || '',
          last_name: currentUser.last_name || '',
          status: currentUser.status
        };
        
        const notificationResult = await userNotificationService.sendStatusChangeNotification(
          userData,
          status,
          reason,
          adminEmail
        );
        
        if (notificationResult.success) {
          console.log('📧 User status change notification sent to:', updatedUser.email);
        } else {
          console.warn('⚠️ User email notification failed but status update succeeded:', notificationResult.error);
        }
      } catch (emailError) {
        console.error('❌ Failed to send user status change notification:', emailError);
        // Don't fail the status update if email fails - this is important for admin operations
      }
    }

    res.json({
      success: true,
      message: 'Статус пользователя успешно обновлен',
      data: updatedUser
    });
  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка при обновлении статуса пользователя'
    });
  }
};

// @desc    Update user details
// @route   PUT /api/v1/admin/users/:id
// @access  Private (Admin only)
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      email, 
      first_name, 
      last_name, 
      phone, 
      email_verified, 
      phone_verified 
    } = req.body;

    // Check if user exists
    const userCheck = await pool.query('SELECT id, email FROM users WHERE id = $1', [id]);
    if (userCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }

    // Check for duplicate email (excluding current user)

    if (email) {
      const emailCheck = await pool.query(
        'SELECT id FROM users WHERE email = $1 AND id != $2', 
        [email, id]
      );
      if (emailCheck.rows.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Пользователь с таким email уже существует'
        });
      }
    }

    let updateFields = [];
    let updateValues = [];
    let paramIndex = 1;

    if (email !== undefined) {
      updateFields.push(`email = $${paramIndex}`);
      updateValues.push(email);
      paramIndex++;
    }

    if (first_name !== undefined) {
      updateFields.push(`first_name = $${paramIndex}`);
      updateValues.push(first_name);
      paramIndex++;
    }

    if (last_name !== undefined) {
      updateFields.push(`last_name = $${paramIndex}`);
      updateValues.push(last_name);
      paramIndex++;
    }

    if (phone !== undefined) {
      updateFields.push(`phone = $${paramIndex}`);
      updateValues.push(phone);
      paramIndex++;
    }

    if (email_verified !== undefined) {
      updateFields.push(`email_verified = $${paramIndex}`);
      updateValues.push(email_verified);
      paramIndex++;
    }

    if (phone_verified !== undefined) {
      updateFields.push(`phone_verified = $${paramIndex}`);
      updateValues.push(phone_verified);
      paramIndex++;
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Нет данных для обновления'
      });
    }

    updateFields.push(`updated_at = NOW()`);
    updateValues.push(id);

    const updateQuery = `
      UPDATE users 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING id, email, first_name, last_name, phone, email_verified, phone_verified, updated_at
    `;

    const result = await pool.query(updateQuery, updateValues);

    await logAdminAction(
      req.admin.id, 
      req.admin.email,
      'UPDATE_USER', 
      'user',
      id,
      `Updated user details: ${result.rows[0].email}`,
      req.ip,
      req.get('User-Agent')
    );

    res.json({
      success: true,
      message: 'Данные пользователя успешно обновлены',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка при обновлении данных пользователя'
    });
  }
};

// @desc    Delete user (soft delete)
// @route   DELETE /api/v1/admin/users/:id
// @access  Private (Admin only)
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    // Check if user exists and is not already blocked
    const userCheck = await pool.query(
      'SELECT id, email, status FROM users WHERE id = $1 AND status != $2', 
      [id, 'blocked']
    );
    
    if (userCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден или уже заблокирован'
      });
    }

    const user = userCheck.rows[0];

    // Check if user has purchased tickets
    const activeDataCheck = await pool.query(`
      SELECT 
        COUNT(t.id) as active_tickets
      FROM tickets t
      WHERE t.user_id = $1 AND t.status = 'purchased'
    `, [id]);

    const { active_tickets } = activeDataCheck.rows[0];

    if (parseInt(active_tickets) > 0) {
      return res.status(400).json({
        success: false,
        message: `Невозможно удалить пользователя: есть активные билеты (${active_tickets})`
      });
    }

    // Soft delete: update status to 'blocked' and anonymize data
    const deleteQuery = `
      UPDATE users 
      SET 
        status = 'blocked',
        is_active = false,
        email = CONCAT('deleted_', id, '@deleted.com'),
        first_name = 'Deleted',
        last_name = 'User',
        phone = NULL,
        avatar_url = NULL,
        updated_at = NOW()
      WHERE id = $1
      RETURNING id, email, status
    `;

    const result = await pool.query(deleteQuery, [id]);

    await logAdminAction(
      req.admin.id, 
      req.admin.email,
      'DELETE_USER', 
      'user',
      id,
      `Deleted user: ${user.email}. Reason: ${reason || 'No reason provided'}`,
      req.ip,
      req.get('User-Agent')
    );

    res.json({
      success: true,
      message: 'Пользователь успешно удален',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка при удалении пользователя'
    });
  }
};

// @desc    Verify user (Admin only)
// @route   PUT /api/v1/admin/users/:id/verify
// @access  Private (Admin)
export const verifyUser = async (req, res) => {
  try {
    const { id } = req.params;
    const adminEmail = req.admin?.email || 'admin';

    console.log(`🔐 Admin verification for user ID: ${id} by ${adminEmail}`);

    // Check if user exists
    const userResult = await pool.query(
      'SELECT id, email, first_name, last_name, email_verified, phone_verified, status FROM users WHERE id = $1',
      [id]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    const user = userResult.rows[0];

    // Check if user is already verified and active
    if (user.email_verified && user.phone_verified && user.status === 'active') {
      return res.status(400).json({
        success: false,
        error: 'User is already verified and active'
      });
    }

    // Update user verification status and change status to active
    const updateResult = await pool.query(
      `UPDATE users 
       SET email_verified = true, 
           phone_verified = true,
           status = 'active',
           updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1 
       RETURNING id, email, first_name, last_name, email_verified, phone_verified, status`,
      [id]
    );

    const updatedUser = updateResult.rows[0];

    // Log admin action
    await logAdminAction(
      req.admin.id,
      req.admin.email,
      'VERIFY_USER',
      'user',
      id,
      `Verified user: ${user.email} (${user.first_name} ${user.last_name})`,
      req.ip,
      req.get('User-Agent')
    );

    console.log('✅ User verified successfully');

    res.json({
      success: true,
      message: 'Пользователь успешно верифицирован',
      data: {
        user: updatedUser
      }
    });
  } catch (error) {
    console.error('Verify user error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Get all active organizations for dropdown selection
// @route   GET /api/v1/admin/organizations/active
// @access  Private (Admin)
export const getActiveOrganizations = async (req, res) => {
  try {
    console.log('🏢 Fetching active organizations for dropdown');

    const result = await pool.query(
      `SELECT id, name, name_ar, email, status
       FROM organizations
       WHERE status = 'active'
       ORDER BY name ASC`
    );

    console.log(`✅ Found ${result.rows.length} active organizations`);

    res.json({
      success: true,
      data: {
        organizations: result.rows
      }
    });
  } catch (error) {
    console.error('Get active organizations error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Create test notification
// @route   POST /api/v1/admin/test-notification
// @access  Public (for testing)
export const createTestNotification = async (req, res) => {
  try {
    const { title, message, type = 'warning', actionRequired = true } = req.body;
    
    const { createNotification } = await import('../utils/notifications.js');
    
    // Simulate the exact notification that would be created for a new competition
    const notification = createNotification(
      type,
      title || 'New Competition Requires Moderation',
      message || 'A new competition "Test Competition" has been created in draft status and may require admin review before activation.',
      actionRequired
    );
    
    console.log('📢 Competition moderation notification created:', notification.title);
    console.log('📋 Notification details:', {
      id: notification.id,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      actionRequired: notification.actionRequired,
      timestamp: notification.timestamp
    });

    res.json({
      success: true,
      message: 'Competition moderation notification created successfully',
      data: notification
    });
  } catch (error) {
    console.error('Create test notification error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

const logAdminAction = async (adminId, adminEmail, actionType, targetType, targetId, details, ipAddress, userAgent) => {
  try {
    // Convert string admin IDs to null for demo admin
    const numericAdminId = (typeof adminId === 'string') ? null : adminId;
    
    await pool.query(
      `INSERT INTO admin_actions (admin_id, admin_email, action_type, target_type, target_id, details, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [numericAdminId, adminEmail, actionType, targetType, targetId, JSON.stringify(details), ipAddress, userAgent]
    );
  } catch (error) {
    console.error('Error logging admin action:', error);
    // Don't throw error to avoid breaking the main operation
  }
};

// @desc    Get recent admin activity logs
// @route   GET /api/v1/admin/activity/recent
// @access  Private (Admin)
export const getRecentActivity = async (req, res) => {
  try {
    console.log('📊 Fetching recent admin activity logs');

    const limit = parseInt(req.query.limit) || 10;
    
    const result = await pool.query(`
      SELECT 
        aa.id,
        aa.admin_email,
        aa.action_type,
        aa.target_type,
        aa.target_id,
        aa.details,
        aa.created_at,
        a.first_name,
        a.last_name
      FROM admin_actions aa
      LEFT JOIN admins a ON aa.admin_id = a.id
      ORDER BY aa.created_at DESC
      LIMIT $1
    `, [limit]);

    const activities = result.rows.map(activity => {
      let description = '';
      const adminName = activity.first_name && activity.last_name 
        ? `${activity.first_name} ${activity.last_name}`
        : activity.admin_email;

      // Format activity description based on action type
      switch (activity.action_type) {
        case 'VIEW_USERS':
          description = `${adminName} viewed users list`;
          break;
        case 'VIEW_USER':
          description = `${adminName} viewed user details`;
          break;
        case 'UPDATE_USER_STATUS':
          description = `${adminName} updated user status`;
          break;
        case 'DELETE_USER':
          description = `${adminName} deleted a user`;
          break;
        case 'competition_update':
          description = `${adminName} updated competition details`;
          break;
        case 'competition_active':
        case 'competition_inactive':
        case 'competition_completed':
          description = `${adminName} changed competition status to ${activity.action_type.replace('competition_', '')}`;
          break;
        case 'competition_delete':
          description = `${adminName} deleted a competition`;
          break;
        case 'organization_approved':
        case 'organization_rejected':
        case 'organization_suspended':
          description = `${adminName} ${activity.action_type.replace('organization_', '')} an organization`;
          break;
        default:
          description = `${adminName} performed ${activity.action_type.replace('_', ' ').toLowerCase()}`;
      }

      return {
        id: activity.id,
        description,
        time: activity.created_at,
        type: activity.target_type || 'system',
        adminEmail: activity.admin_email
      };
    });

    res.json({
      success: true,
      data: activities
    });

  } catch (error) {
    console.error('❌ Error fetching recent activity:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch recent activity'
    });
  }
};

// @desc    Upload media for competition
// @route   POST /api/v1/admin/competitions/:id/media
// @access  Private (Admin)
export const uploadCompetitionMedia = async (req, res) => {
  try {
    const { id: competitionId } = req.params;
    const { files } = req.body;

    console.log(`📤 Admin uploading media for competition: ${competitionId}`);

    // Verify competition exists
    const competitionResult = await pool.query(
      'SELECT id FROM competitions WHERE id = $1',
      [competitionId]
    );

    if (competitionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Competition not found'
      });
    }

    // Process uploaded files
    const uploadedFiles = [];
    for (const file of files || []) {
      const result = await pool.query(
        `INSERT INTO uploaded_images 
         (competition_id, filename, original_name, mime_type, image_urls, file_size, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         RETURNING *`,
        [
          competitionId,
          file.filename,
          file.original_name,
          file.mime_type,
          JSON.stringify(file.image_urls || {}),
          file.file_size || 0
        ]
      );
      uploadedFiles.push(result.rows[0]);
    }

    // Log admin action
    await logAdminAction(
      req.user.id,
      req.user.email,
      'UPLOAD_MEDIA',
      'COMPETITION',
      competitionId,
      { uploaded_files: uploadedFiles.length },
      req.ip,
      req.get('User-Agent')
    );

    res.json({
      success: true,
      data: {
        uploaded_files: uploadedFiles
      }
    });
  } catch (error) {
    console.error('Upload competition media error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Delete competition media
// @route   DELETE /api/v1/admin/competitions/:id/media/:mediaId
// @access  Private (Admin)
export const deleteCompetitionMedia = async (req, res) => {
  try {
    const { id: competitionId, mediaId } = req.params;

    console.log(`🗑️ Admin deleting media ${mediaId} from competition: ${competitionId}`);

    // Verify competition exists
    const competitionResult = await pool.query(
      'SELECT id FROM competitions WHERE id = $1',
      [competitionId]
    );

    if (competitionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Competition not found'
      });
    }

    // Get media file info before deletion
    const mediaResult = await pool.query(
      'SELECT * FROM uploaded_images WHERE id = $1 AND competition_id = $2',
      [mediaId, competitionId]
    );

    if (mediaResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Media file not found'
      });
    }

    const mediaFile = mediaResult.rows[0];

    // Delete from database
    await pool.query(
      'DELETE FROM uploaded_images WHERE id = $1 AND competition_id = $2',
      [mediaId, competitionId]
    );

    // Log admin action
    await logAdminAction(
      req.user.id,
      req.user.email,
      'DELETE_MEDIA',
      'COMPETITION',
      competitionId,
      { deleted_file: mediaFile.filename },
      req.ip,
      req.get('User-Agent')
    );

    res.json({
       success: true,
       message: 'Media file deleted successfully'
     });
   } catch (error) {
     console.error('Delete competition media error:', error);
     res.status(500).json({
       success: false,
       error: 'Server error',
       details: error.message
     });
   }
 };
