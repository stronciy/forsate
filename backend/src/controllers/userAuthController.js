import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';
import { pool } from '../config/postgres.js';
import { getErrorMessage, getSuccessMessage } from '../lib/i18n/index.js';
import { getLanguageFromRequest } from '../lib/i18n/helpers.js';

// Load .env from project root
if (process.env.NODE_ENV === 'production') {
  dotenv.config({ path: path.join(process.cwd(), '.env.production') });
} else {
  dotenv.config({ path: path.join(process.cwd(), '.env') });
}
import { sendEmail } from '../services/emailService.js';
import { validateEmail, validatePassword, validateName, validatePhone, normalizePhone } from '../utils/validation.js';
import {
  USER_FIELDS,
  USER_FIELDS_PROFILE,
  USER_FIELDS_REGISTRATION,
  formatAuthUserResponse,
  formatProfileResponse,
  buildUserUpdateQuery,
  validateUserData,
  needsProfileCompletion
} from '../utils/userFields.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const JWT_EXPIRE = process.env.JWT_EXPIRE || '7d';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key';
const JWT_REFRESH_EXPIRE = process.env.JWT_REFRESH_EXPIRE || '30d';
// Dynamic frontend URL based on environment
const FRONTEND_URL = process.env.FRONTEND_URL || 'https://forsate.com';

// In-memory store for password reset tokens (in production, use Redis or database)
const passwordResetTokens = new Map();

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      type: 'user'
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

// Generate Refresh token
const generateRefreshToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      type: 'user_refresh'
    },
    JWT_REFRESH_SECRET,
    { expiresIn: JWT_REFRESH_EXPIRE }
  );
};

// Generate email verification token
const generateEmailVerificationToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// Generate password reset token
const generatePasswordResetToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// Hash password reset token
const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

// Send verification email
const sendVerificationEmail = async (user, token, lang = 'en') => {
  const verificationUrl = `${FRONTEND_URL}/${lang}/verify-email?token=${token}`;

  await sendEmail({
    to: user.email,
    subject: 'Email Verification',
    template: 'emailVerification',
    data: {
      name: user.first_name,
      verificationUrl: verificationUrl
    },
    language: lang,
    organizationId: user.organization_id || null
  });
};

// Send password reset email
const sendPasswordResetEmail = async (user, token, lang = 'en') => {
  const resetUrl = `${FRONTEND_URL}/${lang}/reset-password/${token}`;
  
  await sendEmail({
    to: user.email,
    subject: 'Password Reset',
    template: 'userPasswordReset',
    data: {
      firstName: user.first_name,
      lastName: user.last_name || '',
      email: user.email,
      resetToken: token,
      resetUrl: resetUrl
    },
    language: lang,
    organizationId: user.organization_id || null
  });
};

// Register user
export const register = async (req, res) => {
  try {
    console.log('🔍 Registration request body:', JSON.stringify(req.body, null, 2));
    const { email, password, firstName, lastName, phone, gender, lang = 'en' } = req.body;
    console.log('📝 Extracted fields:', { email, firstName, lastName, phone, gender, lang });
    console.log('🌐 Language parameter:', lang, 'Type:', typeof lang);
    
    // Get language from request
    const language = getLanguageFromRequest(req, lang);

    // Validation
    if (!validateEmail(email)) {
      return res.status(400).json({
        success: false,
        error: getErrorMessage('INVALID_EMAIL_FORMAT', language)
      });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({
        success: false,
        error: getErrorMessage('PASSWORD_MIN_LENGTH', language)
      });
    }

    console.log('🔍 Validating names:', { firstName, lastName });
    console.log('🔍 Name types:', { firstNameType: typeof firstName, lastNameType: typeof lastName });
    console.log('🔍 Name values (JSON):', JSON.stringify({ firstName, lastName }));
    const firstNameValid = validateName(firstName);
    const lastNameValid = validateName(lastName);
    console.log('✅ Name validation results:', { firstNameValid, lastNameValid });
    
    // Additional debugging for validateName function
    if (!firstNameValid) {
      console.log('❌ firstName validation failed for:', firstName, 'type:', typeof firstName);
    }
    if (!lastNameValid) {
      console.log('❌ lastName validation failed for:', lastName, 'type:', typeof lastName);
    }
    
    if (!firstNameValid || !lastNameValid) {
      console.log('❌ Name validation failed');
      return res.status(400).json({
        success: false,
        error: getErrorMessage('FIRST_LAST_NAME_REQUIRED', language)
      });
    }

    if (phone && !validatePhone(phone)) {
      return res.status(400).json({
        success: false,
        error: getErrorMessage('INVALID_PHONE_NUMBER', language)
      });
    }

    // Check if user already exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: getErrorMessage('EMAIL_ALREADY_REGISTERED', language)
      });
    }

    // Hash password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Normalize phone number
    const normalizedPhone = phone ? normalizePhone(phone) : null;

    // Create user
    const result = await pool.query(`
      INSERT INTO users (
        email, password_hash, first_name, last_name, phone, status,
        is_active, profile_complete, email_verified, phone_verified,
        created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING ${USER_FIELDS_REGISTRATION}
    `, [
      email.toLowerCase(),
      passwordHash,
      firstName.trim(),
      lastName.trim(),
      normalizedPhone,
      'pending_verification',
      true, // is_active
      false, // profile_complete
      false, // email_verified
      false  // phone_verified
    ]);

    const user = result.rows[0];

    console.log('🔍 Registration - Raw user data:', user);
    const formattedUser = formatAuthUserResponse(user, true);
    console.log('🔍 Registration - Formatted user data:', formattedUser);

    // Generate email verification token
    const emailVerificationToken = generateEmailVerificationToken();
    const emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Insert verification token
    await pool.query(`
      INSERT INTO email_verification_tokens (user_id, token, expires_at)
      VALUES ($1, $2, $3)
    `, [user.id, emailVerificationToken, emailVerificationExpires]);

    // Send verification email
    try {
      await sendVerificationEmail(user, emailVerificationToken, lang);
      console.log(`Verification email sent to ${user.email}`);
    } catch (emailError) {
      console.error('Failed to send verification email:', emailError);
      // For development, log the token as fallback
      console.log(`Verification token for ${user.email}: ${emailVerificationToken}`);
      console.log(`Verification URL: ${FRONTEND_URL}/${lang}/verify-email?token=${emailVerificationToken}`);
    }

    // For development, include the verification link in the response
    const isDevelopment = process.env.NODE_ENV === 'development';
    const verificationUrl = `${FRONTEND_URL}/${lang}/verify-email?token=${emailVerificationToken}`;

    res.status(201).json({
      success: true,
      message: getSuccessMessage('USER_REGISTERED_VERIFY_EMAIL', language),
      data: {
        user: formattedUser
      },
      ...(isDevelopment && {
        developmentInfo: {
          verificationToken: emailVerificationToken,
          verificationUrl,
          note: 'This information is only shown in development mode'
        }
      })
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: getErrorMessage('SERVER_ERROR', language)
    });
  }
};

// Login user
export const login = async (req, res) => {
  try {
    const { email, password, lang = 'en' } = req.body;
    const language = getLanguageFromRequest(req, lang);

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: getErrorMessage('email_password_required', language)
      });
    }

    // Find user
    const result = await pool.query(`
      SELECT id, email, password_hash, first_name, last_name, phone, date_of_birth,
             avatar_url, email_verified, status, last_login, created_at
      FROM users
      WHERE email = $1
    `, [email.toLowerCase()]);

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: getErrorMessage('invalid_credentials', language)
      });
    }

    const user = result.rows[0];

    // Check if account is active (status should not be 'blocked' or 'suspended')
    if (user.status === 'blocked' || user.status === 'suspended') {
      return res.status(401).json({
        success: false,
        error: getErrorMessage('account_inactive', language)
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: getErrorMessage('invalid_credentials', language)
      });
    }

    // Update last login
    await pool.query(
      'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1',
      [user.id]
    );

    // Generate JWT token
    const token = generateToken(user);
    const refreshToken = generateRefreshToken(user);

    // Create session record
    const sessionExpires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
    await pool.query(`
      INSERT INTO user_sessions (user_id, session_token, refresh_token, expires_at, ip_address, user_agent)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [
      user.id,
      token,
      refreshToken,
      sessionExpires,
      req.ip || req.connection.remoteAddress,
      req.get('User-Agent') || null
    ]);

    res.json({
      success: true,
      message: getSuccessMessage('login_successful', language),
      data: {
        token,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          phone: user.phone,
          date_of_birth: user.date_of_birth ? user.date_of_birth.toISOString().split('T')[0] : null,
          avatar_url: user.avatar_url,
          email_verified: user.email_verified,
          phone_verified: false, // Add for frontend compatibility
          status: user.status,
          profile_complete: true, // Add for frontend compatibility
          created_at: user.created_at ? user.created_at.toISOString() : new Date().toISOString()
        }
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    const language = getLanguageFromRequest(req);
    res.status(500).json({
      success: false,
      error: getErrorMessage('server_error', language)
    });
  }
};

// Verify email
export const verifyEmail = async (req, res) => {
  try {
    const { token, lang = 'en' } = req.body;
    const language = getLanguageFromRequest(req, lang);

    if (!token) {
      return res.status(400).json({
        success: false,
        error: getErrorMessage('verification_token_required', language)
      });
    }

    // Find verification token and user
    const result = await pool.query(`
      SELECT evt.id as token_id, evt.user_id, evt.expires_at, evt.used_at,
             u.id, u.email, u.first_name, u.email_verified
      FROM email_verification_tokens evt
      JOIN users u ON evt.user_id = u.id
      WHERE evt.token = $1 AND evt.used_at IS NULL
    `, [token]);

    if (result.rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: getErrorMessage('invalid_verification_token', language)
      });
    }

    const tokenData = result.rows[0];

    // Check if token is expired
    if (new Date() > new Date(tokenData.expires_at)) {
      return res.status(400).json({
        success: false,
        error: getErrorMessage('verification_token_expired', language)
      });
    }

    // Check if email is already verified
    if (tokenData.email_verified) {
      return res.status(400).json({
        success: false,
        error: getErrorMessage('email_already_verified', language)
      });
    }

    // Mark token as used and update user as verified
    await pool.query('BEGIN');

    try {
      // Mark token as used
      await pool.query(`
        UPDATE email_verification_tokens
        SET used_at = CURRENT_TIMESTAMP
        WHERE id = $1
      `, [tokenData.token_id]);

      // Update user as verified
      await pool.query(`
        UPDATE users
        SET email_verified = true,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
      `, [tokenData.user_id]);

      await pool.query('COMMIT');
    } catch (error) {
      await pool.query('ROLLBACK');
      throw error;
    }

    res.json({
      success: true,
      message: getSuccessMessage('email_verified', language)
    });

  } catch (error) {
    console.error('Email verification error:', error);
    const language = getLanguageFromRequest(req);
    res.status(500).json({
      success: false,
      error: getErrorMessage('server_error', language)
    });
  }
};

// Resend verification email
export const resendVerification = async (req, res) => {
  try {
    const { email, lang = 'en' } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'البريد الإلكتروني مطلوب' : 'Email is required'
      });
    }

    // Find user
    const result = await pool.query(`
      SELECT id, email, first_name, last_name, email_verified
      FROM users
      WHERE email = $1
    `, [email.toLowerCase()]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: lang === 'ar' ? 'المستخدم غير موجود' : 'User not found'
      });
    }

    const user = result.rows[0];

    if (user.email_verified) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'البريد الإلكتروني مؤكد بالفعل' : 'Email is already verified'
      });
    }

    // Generate new verification token
    const emailVerificationToken = generateEmailVerificationToken();
    const emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Delete any existing verification tokens for this user
    await pool.query(`
      DELETE FROM email_verification_tokens
      WHERE user_id = $1
    `, [user.id]);

    // Insert new verification token
    await pool.query(`
      INSERT INTO email_verification_tokens (user_id, token, expires_at)
      VALUES ($1, $2, $3)
    `, [user.id, emailVerificationToken, emailVerificationExpires]);

    // Send verification email
    try {
      await sendVerificationEmail(user, emailVerificationToken, lang);
      console.log(`Verification email sent to ${user.email}`);
    } catch (emailError) {
      console.error('Failed to send verification email:', emailError);
      // For development, log the token as fallback
      console.log(`Verification token for ${user.email}: ${emailVerificationToken}`);
      console.log(`Verification URL: ${FRONTEND_URL}/${lang}/verify-email?token=${emailVerificationToken}`);
    }

    // For development, include the verification link in the response
    const isDevelopment = process.env.NODE_ENV === 'development';
    const verificationUrl = `${FRONTEND_URL}/${lang}/verify-email?token=${emailVerificationToken}`;

    res.json({
      success: true,
      message: lang === 'ar' ? 'تم إرسال رابط التحقق إلى بريدك الإلكتروني' : 'Verification link sent to your email',
      ...(isDevelopment && {
        developmentInfo: {
          verificationToken: emailVerificationToken,
          verificationUrl,
          note: 'This information is only shown in development mode'
        }
      })
    });

  } catch (error) {
    console.error('Resend verification error:', error);
    res.status(500).json({
      success: false,
      error: req.body.lang === 'ar' ? 'خطأ في الخادم' : 'Server error'
    });
  }
};

// Test endpoint for debugging
export const testForgotPassword = async (req, res) => {
  try {
    console.log('Test forgot password endpoint called');
    res.json({
      success: true,
      message: 'Test endpoint working'
    });
  } catch (error) {
    console.error('Test error:', error);
    res.status(500).json({
      success: false,
      error: 'Test error'
    });
  }
};

// Forgot password
export const forgotPassword = async (req, res) => {
  try {
    const { email, lang = 'en' } = req.body;

    console.log('Forgot password request:', { email, lang });

    if (!email) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'البريد الإلكتروني مطلوب' : 'Email is required'
      });
    }

    // Find user
    const result = await pool.query(`
      SELECT id, email, first_name, last_name, status
      FROM users
      WHERE email = $1
    `, [email.toLowerCase()]);

    if (result.rows.length === 0) {
      // Don't reveal if email exists or not for security
      return res.json({
        success: true,
        message: lang === 'ar'
          ? 'إذا كان البريد الإلكتروني موجود، ستتلقى رابط إعادة تعيين كلمة المرور'
          : 'If the email exists, you will receive a password reset link'
      });
    }

    const user = result.rows[0];

    if (user.status === 'blocked' || user.status === 'suspended') {
      return res.json({
        success: true,
        message: lang === 'ar'
          ? 'إذا كان البريد الإلكتروني موجود، ستتلقى رابط إعادة تعيين كلمة المرور'
          : 'If the email exists, you will receive a password reset link'
      });
    }

    // Generate reset token
    const resetToken = generatePasswordResetToken();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // Store reset token in memory (in production, use Redis or database)
    passwordResetTokens.set(resetToken, {
      userId: user.id,
      email: user.email,
      expiresAt: expiresAt
    });

    // Clean up expired tokens
    for (const [token, data] of passwordResetTokens.entries()) {
      if (data.expiresAt < new Date()) {
        passwordResetTokens.delete(token);
      }
    }

    // Send password reset email
    try {
      await sendPasswordResetEmail(user, resetToken, lang);
      console.log(`Password reset email sent to ${user.email}`);
    } catch (emailError) {
      console.error('Failed to send password reset email:', emailError);
      // For development, log the token as fallback
      console.log(`Password reset token for ${user.email}: ${resetToken}`);
      console.log(`Reset URL: ${FRONTEND_URL}/${lang}/reset-password/${resetToken}`);
    }

    // For development, include the reset link in the response
    const isDevelopment = process.env.NODE_ENV === 'development';
    const resetUrl = `${FRONTEND_URL}/${lang}/reset-password/${resetToken}`;

    res.json({
      success: true,
      message: lang === 'ar'
        ? 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني'
        : 'Password reset link sent to your email',
      ...(isDevelopment && {
        developmentInfo: {
          resetToken,
          resetUrl,
          note: 'This information is only shown in development mode'
        }
      })
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      error: req.body.lang === 'ar' ? 'خطأ في الخادم' : 'Server error'
    });
  }
};

// Reset password
export const resetPassword = async (req, res) => {
  try {
    const { token, password, lang = 'en' } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'الرمز وكلمة المرور الجديدة مطلوبان' : 'Token and new password are required'
      });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'كلمة المرور يجب أن تكون 8 أحرف على الأقل' : 'Password must be at least 8 characters'
      });
    }

    // Find valid reset token in memory store
    const tokenData = passwordResetTokens.get(token);

    if (!tokenData || tokenData.expiresAt < new Date()) {
      // Clean up expired token
      if (tokenData) {
        passwordResetTokens.delete(token);
      }
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'رمز إعادة التعيين غير صحيح أو منتهي الصلاحية' : 'Invalid or expired reset token'
      });
    }

    // Hash new password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Update user password and mark email as verified
    // Since user accessed their email to get the reset link, we can safely verify their email
    await pool.query(
      'UPDATE users SET password_hash = $1, email_verified = true, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [passwordHash, tokenData.userId]
    );

    // Remove used token from memory
    passwordResetTokens.delete(token);

    res.json({
      success: true,
      message: lang === 'ar' ? 'تم إعادة تعيين كلمة المرور بنجاح' : 'Password reset successfully'
    });

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      error: req.body.lang === 'ar' ? 'خطأ في الخادم' : 'Server error'
    });
  }
};

// Get current user
export const getCurrentUser = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(`
      SELECT ${USER_FIELDS_PROFILE}
      FROM users
      WHERE id = $1 AND is_active = true
    `, [userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: req.query.lang === 'ar' ? 'المستخدم غير موجود' : 'User not found'
      });
    }

    const user = result.rows[0];

    res.json({
      success: true,
      data: formatProfileResponse(user)
    });

  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({
      success: false,
      error: req.query.lang === 'ar' ? 'خطأ في الخادم' : 'Server error'
    });
  }
};

// Logout user
export const logout = async (req, res) => {
  try {
    const userId = req.user.id;
    const token = req.headers.authorization?.replace('Bearer ', '');

    if (token) {
      // Remove session from database
      await pool.query(
        'DELETE FROM user_sessions WHERE user_id = $1 AND refresh_token = $2',
        [userId, token]
      );
    }

    res.json({
      success: true,
      message: req.body.lang === 'ar' ? 'تم تسجيل الخروج بنجاح' : 'Logged out successfully'
    });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      error: req.body.lang === 'ar' ? 'خطأ في الخادم' : 'Server error'
    });
  }
};

// Social authentication (Google, Facebook)
export const socialAuth = async (req, res) => {
  try {
    console.log('Received social auth request with body:', req.body);
    const { provider, providerId, email, name, image, accessToken, lang = 'en' } = req.body;

    if (!provider || !providerId || !email) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'مقدم الخدمة والمعرف والبريد الإلكتروني مطلوبة' : 'Provider, provider ID, and email are required'
      });
    }

    // Check if user already exists with this social provider or email
    let existingUser = await pool.query(`
      SELECT ${USER_FIELDS}
      FROM users
      WHERE email = $1 OR (social_provider = $2 AND social_provider_id = $3)
    `, [email.toLowerCase(), provider, providerId]);

    let user;
    let isNewUser = false;

    if (existingUser.rows.length > 0) {
      // User exists, update social info if needed
      user = existingUser.rows[0];

      // If user exists but doesn't have social provider info, link the accounts
      if (!user.social_provider || !user.social_provider_id) {
        await pool.query(`
          UPDATE users
          SET social_provider = $1,
              social_provider_id = $2,
              avatar_url = COALESCE(avatar_url, $3),
              email_verified = true,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = $4
        `, [provider, providerId, image, user.id]);

        // Fetch updated user
        const updatedResult = await pool.query(`
          SELECT ${USER_FIELDS}
          FROM users WHERE id = $1
        `, [user.id]);
        user = updatedResult.rows[0];
      }
    } else {
      // Create new user from social provider
      isNewUser = true;
      const [firstName, ...lastNameParts] = (name || '').split(' ');
      const lastName = lastNameParts.join(' ') || '';
      console.log(`Splitting name: "${name}" into firstName: "${firstName}" and lastName: "${lastName}"`);

      const result = await pool.query(`
        INSERT INTO users (
          email, first_name, last_name, avatar_url,
          social_provider, social_provider_id, email_verified,
          phone_verified, is_active, profile_complete,
          created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, true, false, true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING ${USER_FIELDS}
      `, [
        email.toLowerCase(),
        firstName.trim(),
        lastName.trim(),
        image,
        provider,
        providerId
      ]);

      user = result.rows[0];
    }

    // Check if account is active
    if (!user.is_active) {
      return res.status(401).json({
        success: false,
        error: lang === 'ar' ? 'الحساب غير نشط' : 'Account is inactive'
      });
    }

    // Update last login
    await pool.query(
      'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1',
      [user.id]
    );

    // Generate JWT token
    const token = generateToken(user);
    const refreshToken = generateRefreshToken(user);

    // Create session record
    const sessionExpires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
    await pool.query(`
      INSERT INTO user_sessions (user_id, session_token, refresh_token, expires_at, ip_address, user_agent)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [
      user.id,
      token,
      refreshToken,
      sessionExpires,
      req.ip || req.connection.remoteAddress,
      req.get('User-Agent') || null
    ]);

    // For OAuth users, automatically set profile as complete since we have the essential data
    // Users can optionally fill additional details later in their profile settings
    const profileCompletionNeeded = false;

    res.json({
      success: true,
      message: lang === 'ar' ? 'تم تسجيل الدخول بنجاح' : 'Social authentication successful',
      data: {
        token,
        refreshToken,
        user: formatAuthUserResponse(user, isNewUser),
        isNewUser,
        needsProfileCompletion: profileCompletionNeeded
      }
    });

  } catch (error) {
    console.error('Social auth error:', error);
    res.status(500).json({
      success: false,
      error: req.body.lang === 'ar' ? 'خطأ في الخادم' : 'Social authentication failed'
    });
  }
};

// Upload user avatar
export const uploadAvatar = async (req, res) => {
  try {
    const userId = req.user.id;
    const { lang = 'en' } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'لم يتم رفع أي ملف' : 'No file uploaded'
      });
    }

    // The file URL is provided by the upload middleware
    const avatarUrl = req.file.location || `/uploads/avatars/${req.file.filename}`;

    // Update user avatar (pending approval)
    const result = await pool.query(`
      UPDATE users
      SET avatar_url = $1, avatar_approved = false, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 AND is_active = true
      RETURNING ${USER_FIELDS_PROFILE}
    `, [avatarUrl, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: lang === 'ar' ? 'المستخدم غير موجود' : 'User not found'
      });
    }

    const user = result.rows[0];

    res.json({
      success: true,
      message: lang === 'ar'
        ? 'تم رفع الصورة بنجاح وهي في انتظار الموافقة'
        : 'Avatar uploaded successfully and is pending approval',
      data: {
        user: formatProfileResponse(user)
      }
    });

  } catch (error) {
    console.error('Upload avatar error:', error);
    res.status(500).json({
      success: false,
      error: req.body.lang === 'ar' ? 'خطأ في الخادم' : 'Server error'
    });
  }
};

// Admin: Get pending avatar approvals
export const getPendingAvatars = async (req, res) => {
  try {
    const { page = 1, limit = 20, lang = 'en' } = req.query;
    const offset = (page - 1) * limit;

    const result = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.avatar_url, u.created_at,
             u.updated_at
      FROM users u
      WHERE u.avatar_url IS NOT NULL AND u.avatar_approved = false AND u.is_active = true
      ORDER BY u.updated_at DESC
      LIMIT $1 OFFSET $2
    `, [limit, offset]);

    const countResult = await pool.query(`
      SELECT COUNT(*) as total
      FROM users u
      WHERE u.avatar_url IS NOT NULL AND u.avatar_approved = false AND u.is_active = true
    `);

    const total = parseInt(countResult.rows[0].total);
    const totalPages = Math.ceil(total / limit);

    res.json({
      success: true,
      data: {
        avatars: result.rows.map(user => ({
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          avatarUrl: user.avatar_url,
          uploadedAt: user.updated_at,
          createdAt: user.created_at
        })),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get pending avatars error:', error);
    res.status(500).json({
      success: false,
      error: req.query.lang === 'ar' ? 'خطأ في الخادم' : 'Server error'
    });
  }
};

// Admin: Approve or reject avatar
export const moderateAvatar = async (req, res) => {
  try {
    const { userId } = req.params;
    const { action, lang = 'en' } = req.body; // action: 'approve' or 'reject'

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'إجراء غير صحيح' : 'Invalid action'
      });
    }

    // Get user info
    const userResult = await pool.query(`
      SELECT id, email, first_name, last_name, avatar_url, avatar_approved
      FROM users
      WHERE id = $1 AND is_active = true
    `, [userId]);

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: lang === 'ar' ? 'المستخدم غير موجود' : 'User not found'
      });
    }

    const user = userResult.rows[0];

    if (!user.avatar_url) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'لا توجد صورة للمراجعة' : 'No avatar to review'
      });
    }

    if (user.avatar_approved && action === 'approve') {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'الصورة معتمدة بالفعل' : 'Avatar already approved'
      });
    }

    let updateQuery;
    let updateValues;

    if (action === 'approve') {
      updateQuery = `
        UPDATE users
        SET avatar_approved = true, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        RETURNING avatar_url, avatar_approved
      `;
      updateValues = [userId];
    } else {
      // Reject - remove avatar
      updateQuery = `
        UPDATE users
        SET avatar_url = NULL, avatar_approved = false, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
        RETURNING avatar_url, avatar_approved
      `;
      updateValues = [userId];
    }

    const result = await pool.query(updateQuery, updateValues);

    res.json({
      success: true,
      message: action === 'approve'
        ? (lang === 'ar' ? 'تم اعتماد الصورة بنجاح' : 'Avatar approved successfully')
        : (lang === 'ar' ? 'تم رفض الصورة' : 'Avatar rejected'),
      data: {
        avatarUrl: result.rows[0].avatar_approved ? result.rows[0].avatar_url : null,
        avatarApproved: result.rows[0].avatar_approved
      }
    });

  } catch (error) {
    console.error('Moderate avatar error:', error);
    res.status(500).json({
      success: false,
      error: req.body.lang === 'ar' ? 'خطأ في الخادم' : 'Server error'
    });
  }
};

// Complete user profile (for OAuth users)
export const completeProfile = async (req, res) => {
  try {
    const { phone, dateOfBirth, gender, firstName, lastName, lang = 'en' } = req.body;
    const userId = req.user.id;

    // Validate required fields
    if (!phone || !dateOfBirth) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'رقم الهاتف وتاريخ الميلاد مطلوبان' : 'Phone number and date of birth are required'
      });
    }

    // Validate phone number
    if (!validatePhone(phone)) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'رقم الهاتف غير صحيح' : 'Invalid phone number'
      });
    }

    // Validate names if provided
    if (firstName && (firstName.length < 2 || firstName.length > 50)) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'الاسم الأول يجب أن يكون بين 2 و 50 حرف' : 'First name must be between 2 and 50 characters'
      });
    }

    if (lastName && (lastName.length < 2 || lastName.length > 50)) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'اسم العائلة يجب أن يكون بين 2 و 50 حرف' : 'Last name must be between 2 and 50 characters'
      });
    }

    // Validate gender if provided
    if (gender && !['male', 'female', 'other'].includes(gender)) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'الجنس غير صحيح' : 'Invalid gender'
      });
    }

    // Validate date of birth
    const birthDate = new Date(dateOfBirth);
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();

    if (age < 18 || age > 100) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'يجب أن يكون العمر بين 18 و 100 سنة' : 'Age must be between 18 and 100 years'
      });
    }

    // Normalize phone number
    const normalizedPhone = normalizePhone(phone);

    // Check if phone number is already used by another user
    const phoneCheck = await pool.query(
      'SELECT id FROM users WHERE phone = $1 AND id != $2',
      [normalizedPhone, userId]
    );

    if (phoneCheck.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'رقم الهاتف مستخدم بالفعل' : 'Phone number is already in use'
      });
    }

    // Build dynamic update query
    const updateFields = ['phone = $1', 'date_of_birth = $2', 'updated_at = CURRENT_TIMESTAMP'];
    const values = [normalizedPhone, dateOfBirth];
    let paramIndex = 3;

    if (firstName) {
      updateFields.push(`first_name = $${paramIndex}`);
      values.push(firstName.trim());
      paramIndex++;
    }

    if (lastName) {
      updateFields.push(`last_name = $${paramIndex}`);
      values.push(lastName.trim());
      paramIndex++;
    }

    if (gender) {
      updateFields.push(`gender = $${paramIndex}`);
      values.push(gender);
      paramIndex++;
    }

    values.push(userId); // Add userId as the last parameter

    // Update user profile with transaction for data integrity
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const result = await client.query(`
        UPDATE users
        SET ${updateFields.join(', ')}
        WHERE id = $${paramIndex}
        RETURNING id, email, first_name, last_name, phone, date_of_birth, gender,
                 avatar_url, email_verified, status, profile_complete,
                 created_at, updated_at
      `, values);

      if (result.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({
          success: false,
          error: lang === 'ar' ? 'المستخدم غير موجود' : 'User not found'
        });
      }

      // Force update profile_complete using the function
      await client.query(`
        UPDATE users
        SET profile_complete = is_user_profile_complete(id)
        WHERE id = $1
      `, [userId]);

      await client.query('COMMIT');

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    // Get updated user data after commit (to get correct profile_complete from trigger)
    // Use a fresh connection to ensure we get the latest data
    const updatedResult = await pool.query(`
      SELECT id, email, first_name, last_name, phone, date_of_birth, gender,
             avatar_url, email_verified, status, profile_complete,
             created_at, updated_at
      FROM users
      WHERE id = $1
    `, [userId]);

    if (updatedResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: lang === 'ar' ? 'المستخدم غير موجود' : 'User not found'
      });
    }

    const user = updatedResult.rows[0];

    // Generate new JWT token with updated profile information
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        type: 'user',
        profileComplete: user.profile_complete
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRE }
    );

    // Generate refresh token
    const refreshToken = jwt.sign(
      {
        id: user.id,
        type: 'user_refresh'
      },
      JWT_REFRESH_SECRET,
      { expiresIn: JWT_REFRESH_EXPIRE }
    );

    // Update last login using pool (client is already released)
    await pool.query(
      'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1',
      [user.id]
    );

    res.json({
      success: true,
      message: lang === 'ar' ? 'تم إكمال الملف الشخصي بنجاح' : 'Profile completed successfully',
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          phone: user.phone,
          dateOfBirth: user.date_of_birth,
          gender: user.gender,
          avatarUrl: user.avatar_url,
          emailVerified: user.email_verified,
          status: user.status,
          profileComplete: user.profile_complete,
          createdAt: user.created_at,
          updatedAt: user.updated_at
        },
        token,
        refreshToken
      }
    });

  } catch (error) {
    console.error('Complete profile error:', error);
    res.status(500).json({
      success: false,
      error: req.body.lang === 'ar' ? 'خطأ في الخادم' : 'Server error'
    });
  }
};

// Get user profile
export const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const lang = req.query.lang || 'en';

    console.log('🔍 Getting profile for user ID:', userId);

    const result = await pool.query(`
      SELECT ${USER_FIELDS_PROFILE}
      FROM users
      WHERE id = $1 AND is_active = true
    `, [userId]);

    console.log('📊 Query result:', result.rows.length, 'rows found');

    if (result.rows.length === 0) {
      console.log('❌ User not found for ID:', userId);
      return res.status(404).json({
        success: false,
        error: lang === 'ar' ? 'المستخدم غير موجود' : 'User not found'
      });
    }

    const user = result.rows[0];

    // Validate user data consistency
    const validation = validateUserData(user);
    if (!validation.isValid) {
      console.warn('⚠️ User data validation failed:', validation.errors);
    }

    res.json({
      success: true,
      data: {
        user: formatProfileResponse(user)
      }
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      error: req.query.lang === 'ar' ? 'خطأ في الخادم' : 'Server error'
    });
  }
};

// Update user profile
export const updateProfile = async (req, res) => {
  try {
    const {
      firstName, lastName, phone, gender, dateOfBirth, lang = 'en',
      first_name, last_name, date_of_birth  // Support snake_case from frontend
    } = req.body;
    const userId = req.user.id;

    // Normalize field names to snake_case
    const updateData = {
      first_name: first_name || firstName,
      last_name: last_name || lastName,
      phone: phone,
      gender: gender,
      date_of_birth: date_of_birth || dateOfBirth
    };

    // Remove undefined values
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });

    // Validate phone number if provided
    if (updateData.phone) {
      if (!validatePhone(updateData.phone)) {
        return res.status(400).json({
          success: false,
          error: lang === 'ar' ? 'رقم الهاتف غير صحيح' : 'Invalid phone number'
        });
      }

      const normalizedPhone = normalizePhone(updateData.phone);

      // Check if phone number is already used by another user
      const phoneCheck = await pool.query(
        'SELECT id FROM users WHERE phone = $1 AND id != $2',
        [normalizedPhone, userId]
      );

      if (phoneCheck.rows.length > 0) {
        return res.status(400).json({
          success: false,
          error: lang === 'ar' ? 'رقم الهاتف مستخدم بالفعل' : 'Phone number is already in use'
        });
      }

      updateData.phone = normalizedPhone;
    }

    // Validate gender if provided
    if (updateData.gender && !['male', 'female', 'other'].includes(updateData.gender)) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'الجنس غير صحيح' : 'Invalid gender'
      });
    }

    // Validate date of birth if provided
    if (updateData.date_of_birth) {
      const birthDate = new Date(updateData.date_of_birth);
      const today = new Date();

      if (isNaN(birthDate.getTime())) {
        return res.status(400).json({
          success: false,
          error: lang === 'ar' ? 'تاريخ الميلاد غير صحيح' : 'Invalid date of birth'
        });
      }

      const age = today.getFullYear() - birthDate.getFullYear();
      if (age < 18 || age > 100) {
        return res.status(400).json({
          success: false,
          error: lang === 'ar' ? 'يجب أن يكون العمر بين 18 و 100 سنة' : 'Age must be between 18 and 100 years'
        });
      }
    }

    // Build update query using utility function
    const { updates, values, paramCount } = buildUserUpdateQuery(updateData);

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'لا توجد بيانات للتحديث' : 'No data to update'
      });
    }

    // Add userId for WHERE clause
    values.push(userId);

    const query = `
      UPDATE users
      SET ${updates.join(', ')}
      WHERE id = $${paramCount} AND is_active = true
      RETURNING ${USER_FIELDS_PROFILE}
    `;

    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: lang === 'ar' ? 'المستخدم غير موجود' : 'User not found'
      });
    }

    const user = result.rows[0];

    // Check if profile is now complete
    const profileComplete = needsProfileCompletion(user);
    if (profileComplete !== user.profile_complete) {
      // Update profile_complete status
      await pool.query(
        'UPDATE users SET profile_complete = $1 WHERE id = $2',
        [!profileComplete, userId]
      );
      user.profile_complete = !profileComplete;
    }

    res.json({
      success: true,
      message: lang === 'ar' ? 'تم تحديث الملف الشخصي بنجاح' : 'Profile updated successfully',
      data: {
        user: formatProfileResponse(user)
      }
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      error: req.body.lang === 'ar' ? 'خطأ في الخادم' : 'Server error'
    });
  }
};

// Refresh token
export const refreshToken = async (req, res) => {
  try {
    const { refreshToken, lang = 'en' } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'Refresh token is required' : 'Refresh token is required',
      });
    }

    const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET);

    const sessionResult = await pool.query(
      'SELECT * FROM user_sessions WHERE user_id = $1 AND refresh_token = $2 AND expires_at > CURRENT_TIMESTAMP',
      [decoded.id, refreshToken]
    );

    if (sessionResult.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: lang === 'ar' ? 'Invalid or expired refresh token' : 'Invalid or expired refresh token',
      });
    }

    const userResult = await pool.query('SELECT * FROM users WHERE id = $1', [decoded.id]);

    if (userResult.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: lang === 'ar' ? 'User not found' : 'User not found',
      });
    }

    const user = userResult.rows[0];
    const token = generateToken(user);

    res.json({
      success: true,
      data: {
        token,
      },
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(401).json({
      success: false,
      error: req.body.lang === 'ar' ? 'Invalid or expired refresh token' : 'Invalid or expired refresh token',
    });
  }
};
