import { pool, recreatePool } from '../config/postgres.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { createNotification } from '../utils/notifications.js';
import { sendEmailVerification, verifyEmailToken, resendEmailVerification as resendEmailVerificationService, sendStatusChangeNotification } from '../services/organizationEmailService.js';
import organizationNotificationService from '../services/organizationNotificationService.js';
import organizationPasswordResetTemplate from '../templates/email/organizationPasswordReset.js';
import { t } from '../lib/i18n/index.js';

// @desc    Register organization
// @route   POST /api/v1/organizations/register
// @access  Public
export const registerOrganization = async (req, res) => {
  try {
    const {
      organization_type,
      name,
      name_ar,
      legal_name,
      legal_name_ar,
      registration_number,
      first_name,
      family_name,
      national_number,
      email,
      password,
      phone,
      website,
      address,
      address_ar,
      description,
      description_ar,
      logo_url
    } = req.body;

    // Map organization_type to type for database compatibility
    const type = organization_type;

    console.log('🏢 Organization registration attempt:', email, 'Type:', organization_type);

    // Validate required fields based on organization type
    const commonRequiredFields = ['email', 'password', 'phone', 'address', 'description'];
    const businessRequiredFields = ['name', 'legal_name', 'registration_number'];
    const privateRequiredFields = ['first_name', 'family_name', 'national_number'];
    
    const requiredFields = type === 'business' 
      ? [...commonRequiredFields, ...businessRequiredFields]
      : [...commonRequiredFields, ...privateRequiredFields];
    
    const missingFields = requiredFields.filter(field => !req.body[field]);
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        error: t(req, 'organization.missing_required_fields', { fields: missingFields.join(', ') })
      });
    }

    // Validate organization type
    if (!type || !['business', 'private'].includes(type)) {
      return res.status(400).json({
        success: false,
        error: t(req, 'organization.invalid_organization_type')
      });
    }

    // Check if organization already exists by email
    const existingOrgByEmail = await pool.query(
      'SELECT id FROM organizations WHERE email = $1',
      [email]
    );

    if (existingOrgByEmail.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: t(req, 'organization.organization_email_exists')
      });
    }

    // Check if organization already exists by registration number (for business)
    if (type === 'business' && registration_number) {
      const existingOrgByRegNum = await pool.query(
        'SELECT id FROM organizations WHERE registration_number = $1',
        [registration_number]
      );

      if (existingOrgByRegNum.rows.length > 0) {
        return res.status(400).json({
          success: false,
          error: t(req, 'organization.organization_registration_exists')
        });
      }
    }

    // Check if organization already exists by national number (for private)
    if (type === 'private' && national_number) {
      const existingOrgByNationalNum = await pool.query(
        'SELECT id FROM organizations WHERE national_number = $1',
        [national_number]
      );

      if (existingOrgByNationalNum.rows.length > 0) {
        return res.status(400).json({
          success: false,
          error: t(req, 'organization.organization_national_exists')
        });
      }
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create organization with pending_email_verification status
    const result = await pool.query(
      `INSERT INTO organizations (
        type, name, name_ar, legal_name, legal_name_ar, registration_number, 
        first_name, family_name, national_number, email, password_hash,
        phone, website, logo_url, address, address_ar, description, description_ar, 
        status, commission_rate, email_verified
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, 'pending_email_verification', 0.10, false)
      RETURNING id, type as organization_type, name, name_ar, legal_name, legal_name_ar, registration_number, 
                first_name, family_name, national_number, email, phone, website, logo_url, 
                address, address_ar, description, description_ar, status, email_verified, created_at`,
      [type, name, name_ar, legal_name, legal_name_ar, registration_number,
       first_name, family_name, national_number, email, hashedPassword,
       phone, website, logo_url, address, address_ar, description, description_ar]
    );

    const organization = result.rows[0];

    console.log('✅ Organization registered successfully:', organization.id);

    // Create organization user (admin) for login access
    try {
      const orgUserResult = await pool.query(
        `INSERT INTO organization_users (
          id, organization_id, email, first_name, last_name, password_hash, 
          role, is_active, created_at, updated_at
        ) VALUES (
          gen_random_uuid(), $1, $2, $3, $4, $5, 'admin', true, NOW(), NOW()
        ) RETURNING id, email, role`,
        [
          organization.id,
          organization.email,
          organization.first_name || organization.name || 'Admin',
          organization.family_name || 'User',
          hashedPassword
        ]
      );
      
      console.log('✅ Organization user created:', orgUserResult.rows[0]);
    } catch (orgUserError) {
      console.error('Failed to create organization user:', orgUserError);
      // Don't fail the registration if organization user creation fails
    }

    // Send email verification
    try {
      await sendEmailVerification(organization);
      console.log('📧 Email verification sent to:', organization.email);
    } catch (emailError) {
      console.error('Failed to send verification email:', emailError);
      // Don't fail the registration if email fails
    }

    // Create notification for admin (but don't require immediate approval until email is verified)
    createNotification(
      'info',
      'New Organization Registration',
      `${organization.name} has registered and needs to verify their email. Email: ${organization.email}`,
      false // Not urgent since they need to verify email first
    );

    // Prepare response data based on organization type
    const organizationData = {
      id: organization.id,
      organization_type: organization.organization_type,
      email: organization.email,
      phone: organization.phone,
      website: organization.website,
      logo_url: organization.logo_url,
      address: organization.address,
      description: organization.description,
      status: organization.status,
      emailVerified: organization.email_verified,
      createdAt: organization.created_at
    };

    // Add type-specific fields
    if (organization.organization_type === 'business') {
      organizationData.name = organization.name;
      organizationData.legal_name = organization.legal_name;
      organizationData.registration_number = organization.registration_number;
    } else {
      organizationData.first_name = organization.first_name;
      organizationData.family_name = organization.family_name;
      organizationData.national_number = organization.national_number;
    }

    res.status(201).json({
      success: true,
      message: t(req, 'organization.organization_registered'),
      data: {
        organization: organizationData
      }
    });
  } catch (error) {
    console.error('Organization registration error:', error);
    res.status(500).json({
      success: false,
      error: t(req, 'common.server_error'),
      details: error.message
    });
  }
};

// @desc    Get public organizations list
// @route   GET /api/v1/public/organizations
// @access  Public
export const getPublicOrganizations = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT DISTINCT
        o.id,
        o.name
      FROM organizations o
      INNER JOIN competitions c ON o.id = c.organization_id
      WHERE o.status = 'active'
        AND c.status = 'active'
      ORDER BY o.name ASC
    `);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching public organizations:', error);
    res.status(500).json({
      success: false,
      error: t(req, 'organization.failed_fetch_organizations')
    });
  }
};

// @desc    Verify organization email
// @route   POST /api/v1/organizations/verify-email
// @access  Public
export const verifyOrganizationEmail = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        error: 'Verification token is required'
      });
    }

    console.log('🔐 Email verification attempt with token:', token.substring(0, 8) + '...');

    const result = await verifyEmailToken(token);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: result.error
      });
    }

    console.log('✅ Email verified successfully for organization:', result.organizationId);

    // Create notification for admin about verified organization
    createNotification(
      'warning',
      'Organization Email Verified',
      `${result.name} (${result.email}) has verified their email and is now awaiting approval.`,
      true
    );

    res.json({
      success: true,
      message: 'Email verified successfully. Your organization is now pending admin approval.',
      data: {
        organizationId: result.organizationId,
        email: result.email,
        name: result.name
      }
    });
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Resend email verification
// @route   POST /api/v1/organizations/resend-verification
// @access  Public
export const resendEmailVerification = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: 'Email is required'
      });
    }

    // Get organization by email
    const orgResult = await pool.query(
      'SELECT id, name, email, email_verified, status FROM organizations WHERE email = $1',
      [email]
    );

    if (orgResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Organization not found'
      });
    }

    const organization = orgResult.rows[0];

    if (organization.email_verified) {
      return res.status(400).json({
        success: false,
        error: 'Email is already verified'
      });
    }

    const result = await resendEmailVerificationService(organization.id);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: result.error
      });
    }

    console.log('📧 Email verification resent to:', email);

    res.json({
      success: true,
      message: 'Verification email sent successfully. Please check your inbox.'
    });
  } catch (error) {
    console.error('Resend verification error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Get pending organizations (Admin only)
// @route   GET /api/v1/admin/organizations/pending
// @access  Private (Admin)
export const getPendingOrganizations = async (req, res) => {
  try {
    const { page = 1, limit = 10, status = 'pending_approval' } = req.query;
    const offset = (page - 1) * limit;

    const result = await pool.query(`
      SELECT
        o.id, o.name, o.name_ar, o.legal_name, o.legal_name_ar,
        o.registration_number, o.tax_id, o.email, o.phone, o.website,
        o.address, o.description, o.status, o.email_verified,
        o.created_at, o.updated_at,
        COUNT(*) OVER() as total_count
      FROM organizations o
      WHERE o.status = $1
      ORDER BY o.created_at DESC
      LIMIT $2 OFFSET $3
    `, [status, limit, offset]);

    const organizations = result.rows;
    const totalCount = organizations.length > 0 ? parseInt(organizations[0].total_count) : 0;

    res.json({
      success: true,
      data: {
        organizations: organizations.map(org => ({
          id: org.id,
          name: org.name,
          nameAr: org.name_ar,
          legalName: org.legal_name,
          legalNameAr: org.legal_name_ar,
          registrationNumber: org.registration_number,
          taxId: org.tax_id,
          email: org.email,
          phone: org.phone,
          website: org.website,
          address: org.address,
          description: org.description,
          status: org.status,
          emailVerified: org.email_verified,
          createdAt: org.created_at,
          updatedAt: org.updated_at
        })),
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalCount / limit),
          totalCount,
          hasNext: offset + limit < totalCount,
          hasPrev: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Get pending organizations error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Get all organizations for admin panel
// @route   GET /api/v1/organizations/admin/all
// @access  Private (Admin)
export const getAllOrganizations = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        o.id, o.name, o.name_ar, o.legal_name, o.legal_name_ar,
        o.registration_number, o.tax_id, o.email, o.phone, o.website,
        o.address, o.description, o.logo_url, o.status, o.type,
        o.email_verified, o.created_at, o.updated_at,
        COALESCE(comp_stats.competitions_count, 0) as competitions_count,
        COALESCE(comp_stats.total_revenue, 0) as total_revenue
      FROM organizations o
      LEFT JOIN (
        SELECT
          organization_id,
          COUNT(*) as competitions_count,
          COALESCE(SUM(ticket_price * sold_tickets), 0) as total_revenue
        FROM competitions
        GROUP BY organization_id
      ) comp_stats ON o.id = comp_stats.organization_id
      ORDER BY o.created_at DESC
    `);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching all organizations:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch organizations'
    });
  }
};

// @desc    Get notification history for an organization
// @route   GET /api/v1/organizations/admin/:id/notifications
// @access  Private (Admin)
export const getOrganizationNotifications = async (req, res) => {
  try {
    const { id } = req.params;
    const limit = parseInt(req.query.limit) || 10;

    // Verify organization exists
    const orgResult = await pool.query(
      'SELECT id, name, email FROM organizations WHERE id = $1',
      [id]
    );

    if (orgResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Organization not found'
      });
    }

    // Get notification history
    const notifications = await organizationNotificationService.getNotificationHistory(id, limit);

    res.json({
      success: true,
      data: {
        organization: orgResult.rows[0],
        notifications: notifications,
        total: notifications.length
      }
    });
  } catch (error) {
    console.error('Error fetching organization notifications:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch notifications'
    });
  }
};

// @desc    Update organization status (Admin only)
// @route   PUT /api/v1/admin/organizations/:id/status
// @access  Private (Admin)
export const updateOrganizationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason } = req.body;
    const adminEmail = req.user?.email || 'admin';

    if (!status) {
      return res.status(400).json({
        success: false,
        error: 'Status is required'
      });
    }

    // Validate status
    const validStatuses = ['active', 'blocked', 'pending_approval', 'pending_email_verification'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status'
      });
    }

    // Get current organization data with all fields needed for email templates
    const orgResult = await pool.query(
      'SELECT id, name, name_ar, legal_name, legal_name_ar, email, status, registration_number, created_at FROM organizations WHERE id = $1',
      [id]
    );

    if (orgResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Organization not found'
      });
    }

    const organization = orgResult.rows[0];
    const oldStatus = organization.status;

    // Set context for trigger
    await pool.query("SELECT set_config('app.changed_by', $1, true)", [adminEmail]);
    await pool.query("SELECT set_config('app.change_reason', $1, true)", [reason || 'Status updated by admin']);

    // Update organization status and email_verified if changing from pending_email_verification to active
    let updateQuery, updateParams;
    if (status === 'active' && oldStatus === 'pending_email_verification') {
      updateQuery = 'UPDATE organizations SET status = $1, email_verified = true, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *';
      updateParams = [status, id];
    } else {
      updateQuery = 'UPDATE organizations SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *';
      updateParams = [status, id];
    }
    
    const updateResult = await pool.query(updateQuery, updateParams);

    const updatedOrganization = updateResult.rows[0];

    console.log(`✅ Organization status updated: ${organization.email} (${oldStatus} -> ${status})`);
    if (status === 'active' && oldStatus === 'pending_email_verification') {
      console.log(`📧 Email automatically verified for: ${organization.email}`);
    }

    // Send email notification if status changed significantly
    if (oldStatus !== status) {
      try {
        let notificationResult = null;

        if (status === 'active' && (oldStatus === 'pending_approval' || oldStatus === 'pending_email_verification')) {
          // Organization approved - send activation notification to invite posting advertisements
          notificationResult = await organizationNotificationService.sendActivationNotification(
            updatedOrganization,
            adminEmail
          );
          console.log('📧 Activation notification sent to:', organization.email);
        } else if (status === 'active' && oldStatus === 'blocked') {
          // Organization reactivated
          notificationResult = await organizationNotificationService.sendReactivationNotification(
            updatedOrganization,
            adminEmail
          );
          console.log('📧 Reactivation notification sent to:', organization.email);
        } else if (status === 'blocked') {
          // Organization blocked/suspended
          notificationResult = await organizationNotificationService.sendBlockingNotification(
            updatedOrganization,
            reason,
            adminEmail
          );
          console.log('📧 Blocking notification sent to:', organization.email);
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
      message: `Organization status updated to ${status}`,
      data: {
        organization: {
          id: updatedOrganization.id,
          name: updatedOrganization.name,
          email: updatedOrganization.email,
          status: updatedOrganization.status,
          email_verified: updatedOrganization.email_verified,
          updatedAt: updatedOrganization.updated_at
        },
        statusChange: {
          from: oldStatus,
          to: status,
          reason: reason || null,
          changedBy: adminEmail
        }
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

// @desc    Organization login
// @route   POST /api/v1/organizations/login
// @access  Public
export const loginOrganization = async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log('🔐 Organization login attempt:', email);

    // Check if organization exists
    // Check current database name
    const dbCheck = await pool.query('SELECT current_database()');
    console.log('🔍 Current database:', dbCheck.rows[0].current_database);
    
    const query = 'SELECT id, name, email, password_hash, status, email_verified FROM organizations WHERE email = $1';
    console.log('🔍 Executing query:', query, 'with email:', email);
    
    const result = await pool.query(query, [email]);
    console.log('🔍 Query result rows count:', result.rows.length);
    if (result.rows.length > 0) {
      console.log('🔍 Found organization ID:', result.rows[0].id);
      console.log('🔍 Full organization data:', JSON.stringify(result.rows[0], null, 2));
    }

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    const organization = result.rows[0];
    console.log('🔍 Organization status:', organization.status);

    // Check organization status and return appropriate message
    if (organization.status !== 'active') {
      // Determine language from Accept-Language header or default to Arabic
      const acceptLanguage = req.headers['accept-language'] || 'ar';
      const isEnglish = acceptLanguage.includes('en');
      
      let errorMessage;
      
      switch (organization.status) {
        case 'pending_email_verification':
          errorMessage = isEnglish 
            ? 'Please verify your email address'
            : 'يرجى تأكيد عنوان البريد الإلكتروني';
          break;
        case 'suspended':
          errorMessage = isEnglish 
            ? 'Company is suspended'
            : 'الشركة معلقة';
          break;
        case 'rejected':
          errorMessage = isEnglish 
            ? 'Company is blocked'
            : 'الشركة محظورة';
          break;
        default:
          errorMessage = isEnglish 
            ? 'Awaiting administrator activation'
            : 'في انتظار تفعيل المدير';
      }
      
      return res.status(403).json({
        success: false,
        error: errorMessage,
        status: organization.status
      });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, organization.password_hash);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        id: organization.id,
        email: organization.email,
        type: 'organization'
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    console.log('✅ Organization login successful:', email);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        organization: {
          id: organization.id,
          name: organization.name,
          email: organization.email,
          status: organization.status
        }
      }
    });
  } catch (error) {
    console.error('Organization login error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Request password reset for organization
// @route   POST /api/v1/organizations/forgot-password
// @access  Public
export const forgotPassword = async (req, res) => {
  try {
    const { email, lang = 'ar' } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: lang === 'en'
          ? 'Email is required'
          : 'البريد الإلكتروني مطلوب'
      });
    }

    // Find organization
    const orgResult = await pool.query(`
      SELECT id, name, name_ar, email, status, email_verified
      FROM organizations
      WHERE email = $1
    `, [email.toLowerCase()]);

    // Always return success to prevent email enumeration
    if (orgResult.rows.length === 0) {
      return res.json({
        success: true,
        message: lang === 'en'
          ? 'If an account with that email exists, a password reset link has been sent.'
          : 'إذا كان هناك حساب بهذا البريد الإلكتروني، فقد تم إرسال رابط إعادة تعيين كلمة المرور.'
      });
    }

    const organization = orgResult.rows[0];

    // Check if organization email is verified
    if (!organization.email_verified) {
      return res.json({
        success: true,
        message: lang === 'en'
          ? 'If an account with that email exists, a password reset link has been sent.'
          : 'إذا كان هناك حساب بهذا البريد الإلكتروني، فقد تم إرسال رابط إعادة تعيين كلمة المرور.'
      });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Delete any existing reset tokens for this organization
    await pool.query(`
      DELETE FROM organization_password_reset_tokens WHERE organization_id = $1
    `, [organization.id]);

    // Save reset token
    await pool.query(`
      INSERT INTO organization_password_reset_tokens (organization_id, token, expires_at)
      VALUES ($1, $2, $3)
    `, [organization.id, hashedToken, expiresAt]);

    // Create reset URL
    // Force correct frontend URL for development
    const frontendUrl = process.env.NODE_ENV === 'development'
      ? 'https://forsate.com'
      : (process.env.FRONTEND_URL || 'https://forsate.com');
    const resetUrl = `${frontendUrl}/${lang}/organizations/reset-password?token=${resetToken}`;

    // Send reset email
    try {
      const emailContent = organizationPasswordResetTemplate({
        organizationName: organization.name,
        organizationNameAr: organization.name_ar,
        email: organization.email,
        resetToken: resetToken,
        resetUrl: resetUrl
      }, 'bilingual');

      const emailResult = await organizationNotificationService.sendDirectEmail({
        to: organization.email,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text
      });

      if (emailResult.success) {
        console.log(`✅ Password reset email sent to organization: ${organization.email}`);
      } else {
        console.error(`❌ Failed to send password reset email to organization: ${organization.email}`, emailResult.error);
      }
    } catch (emailError) {
      console.error('Organization password reset email error:', emailError);
    }

    res.json({
      success: true,
      message: lang === 'en'
        ? 'If an account with that email exists, a password reset link has been sent.'
        : 'إذا كان هناك حساب بهذا البريد الإلكتروني، فقد تم إرسال رابط إعادة تعيين كلمة المرور.'
    });

  } catch (error) {
    console.error('Organization forgot password error:', error);
    const lang = req.body.lang || 'ar';
    res.status(500).json({
      success: false,
      error: lang === 'en'
        ? 'Server error'
        : 'خطأ في الخادم'
    });
  }
};

// @desc    Reset organization password
// @route   POST /api/v1/organizations/reset-password
// @access  Public
export const resetPassword = async (req, res) => {
  try {
    const { token, password, lang = 'ar' } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        error: lang === 'en'
          ? 'Token and password are required'
          : 'الرمز وكلمة المرور مطلوبان'
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        error: lang === 'en'
          ? 'Password must be at least 8 characters long'
          : 'يجب أن تكون كلمة المرور 8 أحرف على الأقل'
      });
    }

    // Hash the token to match database
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Find valid reset token
    const tokenResult = await pool.query(`
      SELECT
        prt.*,
        o.id as organization_id,
        o.email,
        o.name as organization_name
      FROM organization_password_reset_tokens prt
      JOIN organizations o ON prt.organization_id = o.id
      WHERE prt.token = $1
        AND prt.expires_at > CURRENT_TIMESTAMP
        AND prt.used_at IS NULL
        AND o.email_verified = true
    `, [hashedToken]);

    if (tokenResult.rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: lang === 'en'
          ? 'Invalid or expired reset token'
          : 'رمز إعادة التعيين غير صالح أو منتهي الصلاحية'
      });
    }

    const resetData = tokenResult.rows[0];

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Update password
    await pool.query(`
      UPDATE organizations
      SET password_hash = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
    `, [hashedPassword, resetData.organization_id]);

    // Mark token as used
    await pool.query(`
      UPDATE organization_password_reset_tokens
      SET used_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `, [resetData.id]);

    // Clean up expired tokens
    await pool.query(`
      DELETE FROM organization_password_reset_tokens
      WHERE expires_at < CURRENT_TIMESTAMP OR used_at IS NOT NULL
    `);

    console.log(`✅ Password reset successful for organization: ${resetData.email}`);

    res.json({
      success: true,
      message: lang === 'en'
        ? 'Password has been reset successfully. You can now login with your new password.'
        : 'تم إعادة تعيين كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.'
    });

  } catch (error) {
    console.error('Organization reset password error:', error);
    const lang = req.body.lang || 'ar';
    res.status(500).json({
      success: false,
      error: lang === 'en'
        ? 'Server error'
        : 'خطأ في الخادم'
    });
  }
};

// @desc    Verify organization email (Admin only)
// @route   PUT /api/v1/organizations/admin/:id/verify-email
// @access  Private (Admin)
export const verifyOrganizationEmailAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const adminEmail = req.user?.email || 'admin';

    console.log(`🔐 Admin email verification for organization ID: ${id} by ${adminEmail}`);

    // Check if organization exists
    const orgResult = await pool.query(
      'SELECT id, name, email, email_verified, status FROM organizations WHERE id = $1',
      [id]
    );

    if (orgResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Organization not found'
      });
    }

    const organization = orgResult.rows[0];

    // Check if email is already verified
    if (organization.email_verified) {
      return res.status(400).json({
        success: false,
        error: 'Organization email is already verified'
      });
    }

    // Update email verification status and change status to active if it was pending_email_verification
    const updateResult = await pool.query(
      `UPDATE organizations 
       SET email_verified = true, 
           status = CASE 
             WHEN status = 'pending_email_verification' THEN 'active' 
             ELSE status 
           END,
           updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1 
       RETURNING id, name, email, email_verified, status`,
      [id]
    );

    const updatedOrganization = updateResult.rows[0];

    console.log(`✅ Email verified for organization: ${organization.email} by admin: ${adminEmail}`);
    console.log(`📊 Status changed in database: ${organization.status} → ${updatedOrganization.status}`);

    // Send notification to organization if status changed to active
    if (updatedOrganization.status === 'active' && organization.status === 'pending_email_verification') {
      try {
        await organizationNotificationService.sendActivationNotification(
          updatedOrganization,
          adminEmail
        );
        console.log('📧 Activation notification sent to:', organization.email);
      } catch (emailError) {
        console.error('Failed to send activation notification:', emailError);
        // Don't fail the request if email notification fails
      }
    } else {
      console.log('📧 Email verified but no status change notification needed');
    }

    res.json({
      success: true,
      message: 'Organization email verified successfully',
      data: {
        id: updatedOrganization.id,
        name: updatedOrganization.name,
        email: updatedOrganization.email,
        email_verified: updatedOrganization.email_verified,
        status: updatedOrganization.status
      }
    });

  } catch (error) {
    console.error('Admin email verification error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};
