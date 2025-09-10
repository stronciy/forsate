import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { query } from '../config/postgres.js';
import organizationNotificationService from '../services/organizationNotificationService.js';
import organizationPasswordResetTemplate from '../templates/email/organizationPasswordReset.js';

// @desc    Login organization user
// @route   POST /api/v1/org/auth/login
// @access  Public
export const loginOrgUser = async (req, res) => {
  try {
    const { email, password, lang = 'ar' } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: lang === 'en'
          ? 'Please enter email and password'
          : 'يرجى إدخال البريد الإلكتروني وكلمة المرور'
      });
    }

    // Find organization user with organization details
    const result = await query(`
      SELECT 
        ou.*,
        o.name as organization_name,
        o.legal_name,
        o.logo_url,
        o.status as org_status
      FROM organization_users ou
      JOIN organizations o ON ou.organization_id = o.id
      WHERE ou.email = $1 AND ou.is_active = true
    `, [email.toLowerCase()]);

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: lang === 'en'
          ? 'Invalid login credentials'
          : 'بيانات الدخول غير صحيحة'
      });
    }

    const orgUser = result.rows[0];

    // Check organization status
    if (orgUser.org_status !== 'active') {
      let errorMessage;
      let status = orgUser.org_status;
      
      switch (orgUser.org_status) {
        case 'pending_email_verification':
          errorMessage = lang === 'en' 
            ? 'Please verify your email address before logging in'
            : 'يرجى تأكيد عنوان البريد الإلكتروني قبل تسجيل الدخول';
          break;
        case 'suspended':
          errorMessage = lang === 'en' 
            ? 'Company is suspended'
            : 'الشركة معلقة';
          break;
        case 'rejected':
          errorMessage = lang === 'en' 
            ? 'Company is blocked'
            : 'الشركة محظورة';
          break;
        default:
          errorMessage = lang === 'en' 
            ? 'Awaiting administrator activation'
            : 'في انتظار تفعيل المدير';
          status = 'pending_approval';
      }
      
      return res.status(403).json({
        success: false,
        error: errorMessage,
        status: status
      });
    }

    // Check password using PostgreSQL crypt function
    const passwordCheck = await query(`
      SELECT (password_hash = crypt($1, password_hash)) as password_match
      FROM organization_users
      WHERE id = $2
    `, [password, orgUser.id]);

    if (!passwordCheck.rows[0].password_match) {
      return res.status(401).json({
        success: false,
        error: lang === 'en'
          ? 'Invalid login credentials'
          : 'بيانات الدخول غير صحيحة'
      });
    }

    // Update last login
    await query(`
      UPDATE organization_users 
      SET last_login = CURRENT_TIMESTAMP 
      WHERE id = $1
    `, [orgUser.id]);

    // Generate JWT token
    const token = jwt.sign(
      {
        id: orgUser.id,
        email: orgUser.email,
        organizationId: orgUser.organization_id,
        role: orgUser.role,
        type: 'organization_user'
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    // Generate refresh token
    const refreshToken = jwt.sign(
      { id: orgUser.id, type: 'organization_user' },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: process.env.JWT_REFRESH_EXPIRE || '30d' }
    );

    // Save refresh token to database
    // First delete existing session
    await query(`
      DELETE FROM organization_sessions WHERE organization_user_id = $1
    `, [orgUser.id]);

    // Then insert new session
    await query(`
      INSERT INTO organization_sessions (organization_user_id, refresh_token, expires_at)
      VALUES ($1, $2, $3)
    `, [
      orgUser.id,
      refreshToken,
      new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
    ]);

    res.json({
      success: true,
      data: {
        user: {
          id: orgUser.id,
          email: orgUser.email,
          firstName: orgUser.first_name,
          lastName: orgUser.last_name,
          role: orgUser.role,
          organization: {
            id: orgUser.organization_id,
            name: orgUser.organization_name,
            legalName: orgUser.legal_name,
            logoUrl: orgUser.logo_url
          }
        },
        token,
        refreshToken
      }
    });

  } catch (error) {
    console.error('Organization login error:', error);
    const lang = req.body.lang || 'ar';
    res.status(500).json({
      success: false,
      error: lang === 'en'
        ? 'Server error'
        : 'خطأ في الخادم'
    });
  }
};

// @desc    Get current organization user
// @route   GET /api/v1/org/auth/me
// @access  Private (Organization)
export const getOrgMe = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await query(`
      SELECT 
        ou.*,
        o.name as organization_name,
        o.legal_name,
        o.logo_url,
        o.status as org_status,
        o.commission_rate
      FROM organization_users ou
      JOIN organizations o ON ou.organization_id = o.id
      WHERE ou.id = $1 AND ou.is_active = true
    `, [userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'المستخدم غير موجود'
      });
    }

    const orgUser = result.rows[0];

    res.json({
      success: true,
      data: {
        user: {
          id: orgUser.id,
          email: orgUser.email,
          firstName: orgUser.first_name,
          lastName: orgUser.last_name,
          role: orgUser.role,
          lastLogin: orgUser.last_login,
          organization: {
            id: orgUser.organization_id,
            name: orgUser.organization_name,
            legalName: orgUser.legal_name,
            logoUrl: orgUser.logo_url,
            status: orgUser.org_status,
            commissionRate: parseFloat(orgUser.commission_rate)
          }
        }
      }
    });

  } catch (error) {
    console.error('Get org user error:', error);
    res.status(500).json({
      success: false,
      error: 'خطأ في الخادم'
    });
  }
};

// @desc    Logout organization user
// @route   POST /api/v1/org/auth/logout
// @access  Private (Organization)
export const logoutOrgUser = async (req, res) => {
  try {
    const userId = req.user.id;

    // Remove refresh token from database
    await query(`
      DELETE FROM organization_sessions 
      WHERE organization_user_id = $1
    `, [userId]);

    res.json({
      success: true,
      message: 'تم تسجيل الخروج بنجاح'
    });

  } catch (error) {
    console.error('Organization logout error:', error);
    res.status(500).json({
      success: false,
      error: 'خطأ في الخادم'
    });
  }
};

// @desc    Refresh organization user token
// @route   POST /api/v1/org/auth/refresh
// @access  Public
export const refreshOrgToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        error: 'رمز التحديث مطلوب'
      });
    }

    // Verify refresh token
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET || 'your-secret-key');

    // Check if refresh token exists in database
    const sessionResult = await query(`
      SELECT us.*, ou.email, ou.role, ou.organization_id
      FROM user_sessions us
      JOIN organization_users ou ON us.organization_user_id = ou.id
      WHERE us.refresh_token = $1 AND us.expires_at > CURRENT_TIMESTAMP
    `, [refreshToken]);

    if (sessionResult.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: 'رمز التحديث غير صالح'
      });
    }

    const session = sessionResult.rows[0];

    // Generate new access token
    const newToken = jwt.sign(
      {
        id: session.organization_user_id,
        email: session.email,
        organizationId: session.organization_id,
        role: session.role,
        type: 'organization_user'
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );

    res.json({
      success: true,
      data: {
        token: newToken
      }
    });

  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(401).json({
      success: false,
      error: 'رمز التحديث غير صالح'
    });
  }
};

// @desc    Get organization settings
// @route   GET /api/v1/org/auth/settings
// @access  Private (Organization)
export const getOrgSettings = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await query(`
      SELECT
        o.id,
        o.name,
        o.name_ar,
        o.legal_name,
        o.legal_name_ar,
        o.registration_number,
        o.tax_id,
        o.email,
        o.phone,
        o.website,
        o.address,
        o.address_ar,
        o.description,
        o.description_ar,
        o.logo_url,
        o.commission_rate,
        o.status,
        o.created_at,
        o.updated_at
      FROM organization_users ou
      JOIN organizations o ON ou.organization_id = o.id
      WHERE ou.id = $1 AND ou.is_active = true
    `, [userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Organization not found'
      });
    }

    const organization = result.rows[0];

    res.json({
      success: true,
      data: {
        organization: {
          id: organization.id,
          name: organization.name,
          nameAr: organization.name_ar,
          legalName: organization.legal_name,
          legalNameAr: organization.legal_name_ar,
          registrationNumber: organization.registration_number,
          taxId: organization.tax_id,
          email: organization.email,
          phone: organization.phone,
          website: organization.website,
          address: organization.address,
          addressAr: organization.address_ar,
          description: organization.description,
          descriptionAr: organization.description_ar,
          logoUrl: organization.logo_url,
          commissionRate: parseFloat(organization.commission_rate),
          status: organization.status,
          createdAt: organization.created_at,
          updatedAt: organization.updated_at
        }
      }
    });

  } catch (error) {
    console.error('Get organization settings error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// @desc    Update organization settings
// @route   PUT /api/v1/org/auth/settings
// @access  Private (Organization)
export const updateOrgSettings = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      name,
      nameAr,
      phone,
      website,
      address,
      addressAr,
      description,
      descriptionAr
    } = req.body;

    // Get organization ID from user
    const userResult = await query(`
      SELECT organization_id FROM organization_users WHERE id = $1 AND is_active = true
    `, [userId]);

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    const organizationId = userResult.rows[0].organization_id;

    // Update organization settings (only allow certain fields to be updated by organization)
    const updateResult = await query(`
      UPDATE organizations
      SET
        name = COALESCE($1, name),
        name_ar = COALESCE($2, name_ar),
        phone = COALESCE($3, phone),
        website = COALESCE($4, website),
        address = COALESCE($5, address),
        address_ar = COALESCE($6, address_ar),
        description = COALESCE($7, description),
        description_ar = COALESCE($8, description_ar),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $9
      RETURNING
        id, name, name_ar, legal_name, legal_name_ar, registration_number,
        tax_id, email, phone, website, address, address_ar, description, description_ar, logo_url,
        commission_rate, status, created_at, updated_at
    `, [name, nameAr, phone, website, address, addressAr, description, descriptionAr, organizationId]);

    if (updateResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Organization not found'
      });
    }

    const organization = updateResult.rows[0];

    res.json({
      success: true,
      message: 'Organization settings updated successfully',
      data: {
        organization: {
          id: organization.id,
          name: organization.name,
          nameAr: organization.name_ar,
          legalName: organization.legal_name,
          legalNameAr: organization.legal_name_ar,
          registrationNumber: organization.registration_number,
          taxId: organization.tax_id,
          email: organization.email,
          phone: organization.phone,
          website: organization.website,
          address: organization.address,
          addressAr: organization.address_ar,
          description: organization.description,
          descriptionAr: organization.description_ar,
          logoUrl: organization.logo_url,
          commissionRate: parseFloat(organization.commission_rate),
          status: organization.status,
          createdAt: organization.created_at,
          updatedAt: organization.updated_at
        }
      }
    });

  } catch (error) {
    console.error('Update organization settings error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// @desc    Request password reset
// @route   POST /api/v1/org/auth/forgot-password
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

    // Find organization user
    const userResult = await query(`
      SELECT
        ou.*,
        o.name as organization_name,
        o.name_ar as organization_name_ar,
        o.status as org_status
      FROM organization_users ou
      JOIN organizations o ON ou.organization_id = o.id
      WHERE ou.email = $1 AND ou.is_active = true AND o.status = 'active'
    `, [email.toLowerCase()]);

    // Always return success to prevent email enumeration
    if (userResult.rows.length === 0) {
      return res.json({
        success: true,
        message: lang === 'en'
          ? 'If an account with that email exists, a password reset link has been sent.'
          : 'إذا كان هناك حساب بهذا البريد الإلكتروني، فقد تم إرسال رابط إعادة تعيين كلمة المرور.'
      });
    }

    const orgUser = userResult.rows[0];

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Delete any existing reset tokens for this user
    await query(`
      DELETE FROM password_reset_tokens WHERE organization_user_id = $1
    `, [orgUser.id]);

    // Save reset token
    await query(`
      INSERT INTO password_reset_tokens (organization_user_id, token, expires_at)
      VALUES ($1, $2, $3)
    `, [orgUser.id, hashedToken, expiresAt]);

    // Create reset URL
    // Force correct frontend URL for development
    const frontendUrl = process.env.NODE_ENV === 'development'
      ? 'https://forsate.com'
      : (process.env.FRONTEND_URL || 'https://forsate.com');
    const resetUrl = `${frontendUrl}/${lang}/org/reset-password?token=${resetToken}`;

    // Send reset email
    try {
      const emailContent = organizationPasswordResetTemplate({
        organizationName: orgUser.organization_name,
        organizationNameAr: orgUser.organization_name_ar,
        email: orgUser.email,
        resetToken: resetToken,
        resetUrl: resetUrl
      }, 'bilingual');

      const emailResult = await organizationNotificationService.sendDirectEmail({
        to: orgUser.email,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text
      });

      if (emailResult.success) {
        console.log(`✅ Password reset email sent to: ${orgUser.email}`);
      } else {
        console.error(`❌ Failed to send password reset email to: ${orgUser.email}`, emailResult.error);
      }
    } catch (emailError) {
      console.error('Password reset email error:', emailError);
    }

    res.json({
      success: true,
      message: lang === 'en'
        ? 'If an account with that email exists, a password reset link has been sent.'
        : 'إذا كان هناك حساب بهذا البريد الإلكتروني، فقد تم إرسال رابط إعادة تعيين كلمة المرور.'
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    const lang = req.body.lang || 'ar';
    res.status(500).json({
      success: false,
      error: lang === 'en'
        ? 'Server error'
        : 'خطأ في الخادم'
    });
  }
};

// @desc    Reset password
// @route   POST /api/v1/org/auth/reset-password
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
    const tokenResult = await query(`
      SELECT
        prt.*,
        ou.id as user_id,
        ou.email,
        ou.organization_id,
        o.name as organization_name
      FROM password_reset_tokens prt
      JOIN organization_users ou ON prt.organization_user_id = ou.id
      JOIN organizations o ON ou.organization_id = o.id
      WHERE prt.token = $1
        AND prt.expires_at > CURRENT_TIMESTAMP
        AND prt.used_at IS NULL
        AND ou.is_active = true
        AND o.status = 'active'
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

    // Update password using PostgreSQL crypt function
    await query(`
      UPDATE organization_users
      SET password_hash = crypt($1, gen_salt('bf')), updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
    `, [password, resetData.user_id]);

    // Mark token as used
    await query(`
      UPDATE password_reset_tokens
      SET used_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `, [resetData.id]);

    // Clean up expired tokens
    await query(`
      DELETE FROM password_reset_tokens
      WHERE expires_at < CURRENT_TIMESTAMP OR used_at IS NOT NULL
    `);

    console.log(`✅ Password reset successful for user: ${resetData.email}`);

    res.json({
      success: true,
      message: lang === 'en'
        ? 'Password has been reset successfully. You can now login with your new password.'
        : 'تم إعادة تعيين كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.'
    });

  } catch (error) {
    console.error('Reset password error:', error);
    const lang = req.body.lang || 'ar';
    res.status(500).json({
      success: false,
      error: lang === 'en'
        ? 'Server error'
        : 'خطأ في الخادم'
    });
  }
};
