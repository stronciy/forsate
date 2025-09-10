import { validationResult } from 'express-validator';
import { pool } from '../config/postgres.js';
import { generateToken, generateRefreshToken, verifyRefreshToken } from '../middleware/auth.js';
import { t } from '../lib/i18n/index.js';
import { sendEmail } from '../services/emailService.js';
import { sendSMS } from '../services/smsService.js';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { validateEmail, validatePassword, validateName, validatePhone, normalizePhone } from '../utils/validation.js';
import {
  USER_FIELDS_REGISTRATION,
  formatAuthUserResponse
} from '../utils/userFields.js';

// Dynamic frontend URL based on environment
const FRONTEND_URL = process.env.FRONTEND_URL || 'https://forsate.com';

// @desc    Register user
// @route   POST /api/v1/auth/register
// @access  Public
export const register = async (req, res) => {
  try {

    const {
      firstName,
      lastName,
      email,
      phone,
      password,
      dateOfBirth,
      nationalId,
      address
    } = req.body;

    // Validation
    if (!validateEmail(email)) {
      return res.status(400).json({
        success: false,
        error: t(req, 'auth.invalid_email_format')
      });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({
        success: false,
        error: t(req, 'auth.password_min_length')
      });
    }

    if (!validateName(firstName) || !validateName(lastName)) {
      return res.status(400).json({
        success: false,
        error: t(req, 'auth.name_required')
      });
    }

    if (phone && !validatePhone(phone)) {
      return res.status(400).json({
        success: false,
        error: t(req, 'auth.invalid_phone')
      });
    }

    // Check if user already exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR phone = $2',
      [email.toLowerCase(), phone]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: t(req, 'user.user_already_exists')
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
        email, password_hash, first_name, last_name, phone, date_of_birth,
        status, is_active, profile_complete, email_verified, phone_verified,
        created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING ${USER_FIELDS_REGISTRATION}
    `, [
      email.toLowerCase(),
      passwordHash,
      firstName.trim(),
      lastName.trim(),
      normalizedPhone,
      dateOfBirth,
      'pending_verification',
      true, // is_active
      false, // profile_complete
      false, // email_verified
      false  // phone_verified
    ]);

    const user = result.rows[0];

    // Generate verification token
    const emailToken = crypto.randomBytes(32).toString('hex');
    const tokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Save verification token
    await pool.query(
      'UPDATE users SET email_verification_token = $1, email_verification_expires = $2 WHERE id = $3',
      [emailToken, tokenExpires, user.id]
    );

    // Send verification email via centralized service
    try {
      await sendEmail({
        to: email,
        subject: 'Email Verification Required - تأكيد البريد الإلكتروني مطلوب',
        template: 'emailVerification',
        data: {
          name: firstName,
          verificationUrl: `${FRONTEND_URL}/verify-email?token=${emailToken}&email=${encodeURIComponent(email)}`
        },
        language: 'bilingual',
        organizationId: null // User registration, no organization
      });
    } catch (error) {
      console.error('Failed to send verification email:', error);
    }

    // Format user response
    const formattedUser = formatAuthUserResponse(user, true);

    res.status(201).json({
      success: true,
      message: t(req, 'user.user_registered_verify_email'),
      data: {
        user: formattedUser
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: t(req, 'auth.registration_server_error')
    });
  }
};

// @desc    Login user
// @route   POST /api/v1/auth/login
// @access  Public
export const login = async (req, res) => {
  res.status(501).json({
    success: false,
    error: t(req, 'auth.login_not_implemented')
  });
};

// @desc    Get current user
// @route   GET /api/v1/auth/me
// @access  Private
export const getMe = async (req, res) => {
  res.status(501).json({
    success: false,
    error: t(req, 'auth.get_me_not_implemented')
  });
};

// @desc    Logout user
// @route   POST /api/v1/auth/logout
// @access  Private
export const logout = async (req, res) => {
  res.json({
    success: true,
    message: t(req, 'auth.logged_out_successfully')
  });
};

// Placeholder functions for other auth methods
export const forgotPassword = async (req, res) => {
  res.json({ success: true, message: t(req, 'auth.forgot_password_coming_soon') });
};

export const resetPassword = async (req, res) => {
  res.json({ success: true, message: t(req, 'auth.reset_password_coming_soon') });
};

export const verifyEmail = async (req, res) => {
  res.json({ success: true, message: t(req, 'auth.email_verification_coming_soon') });
};

export const verifyPhone = async (req, res) => {
  res.json({ success: true, message: t(req, 'auth.phone_verification_coming_soon') });
};

export const resendVerification = async (req, res) => {
  res.json({ success: true, message: t(req, 'auth.resend_verification_coming_soon') });
};

export const refreshToken = async (req, res) => {
  res.json({ success: true, message: t(req, 'auth.refresh_token_coming_soon') });
};

export const updateProfile = async (req, res) => {
  res.json({ success: true, message: t(req, 'auth.update_profile_coming_soon') });
};
