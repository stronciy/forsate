import { sendEmail } from './emailService.js';
import crypto from 'crypto';
import { pool } from '../config/postgres.js';

/**
 * Generate email verification token for organization
 */
export const generateEmailVerificationToken = async (organizationId) => {
  try {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Store token in database (delete existing first, then insert new)
    await pool.query(`
      DELETE FROM email_verification_tokens WHERE organization_id = $1
    `, [organizationId]);

    await pool.query(`
      INSERT INTO email_verification_tokens (organization_id, token, expires_at)
      VALUES ($1, $2, $3)
    `, [organizationId, token, expiresAt]);

    // Also update organization table
    await pool.query(`
      UPDATE organizations 
      SET 
        email_verification_token = $1,
        email_verification_expires = $2
      WHERE id = $3
    `, [token, expiresAt, organizationId]);

    return token;
  } catch (error) {
    console.error('Error generating email verification token:', error);
    throw error;
  }
};

/**
 * Send email verification email to organization
 */
export const sendEmailVerification = async (organizationData) => {
  try {
    const { id, name, email, registrationNumber, createdAt } = organizationData;

    // Generate verification token
    const token = await generateEmailVerificationToken(id);

    // Create verification URL - use environment variable
    const frontendUrl = process.env.FRONTEND_URL || 'https://forsate.com';
    const verificationUrl = `${frontendUrl}/en/org/verify-email?token=${token}`;
    const verificationUrlAr = `${frontendUrl}/ar/org/verify-email?token=${token}`;

    // Calculate expiration date
    const expirationDate = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // Format dates for display
    const registrationDate = new Date(createdAt).toLocaleDateString('ar-JO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const registrationDateEn = new Date(createdAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const expirationDateFormatted = expirationDate.toLocaleDateString('ar-JO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const expirationDateEn = expirationDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    // Email data for bilingual template
    const emailData = {
      organizationName: name,
      organizationEmail: email,
      registrationNumber: registrationNumber || 'N/A',
      registrationDate,
      registrationDateEn,
      expirationDate: expirationDateFormatted,
      expirationDateEn,
      verificationUrl,
      verificationUrlAr,
      supportEmail: process.env.SUPPORT_EMAIL || 'support@forsate.com',
      expiryHours: 24
    };

    // Send verification email using centralized service
    await sendEmail({
      to: email,
      subject: 'Email Verification Required - تأكيد البريد الإلكتروني مطلوب',
      template: 'organizationEmailVerification',
      data: emailData,
      language: 'bilingual',
      organizationId: id
    });

    console.log(`📧 Email verification sent to: ${email}`);
    return { success: true, token };
  } catch (error) {
    console.error('Error sending email verification:', error);
    throw error;
  }
};

/**
 * Verify email verification token
 */
export const verifyEmailToken = async (token) => {
  try {
    // Check token in database
    const result = await pool.query(`
      SELECT 
        evt.id as token_id,
        evt.organization_id,
        evt.expires_at,
        evt.used_at,
        o.email,
        o.name,
        o.status
      FROM email_verification_tokens evt
      JOIN organizations o ON evt.organization_id = o.id
      WHERE evt.token = $1
    `, [token]);

    if (result.rows.length === 0) {
      return { success: false, error: 'Invalid verification token' };
    }

    const tokenData = result.rows[0];

    // Check if token is already used
    if (tokenData.used_at) {
      return { success: false, error: 'Verification token already used' };
    }

    // Check if token is expired
    if (new Date() > new Date(tokenData.expires_at)) {
      return { success: false, error: 'Verification token expired' };
    }

    // Mark token as used
    await pool.query(`
      UPDATE email_verification_tokens 
      SET used_at = CURRENT_TIMESTAMP 
      WHERE id = $1
    `, [tokenData.token_id]);

    // Update organization email verification status
    await pool.query(`
      UPDATE organizations 
      SET 
        email_verified = true,
        email_verification_token = NULL,
        email_verification_expires = NULL,
        status = CASE 
          WHEN status = 'pending_email_verification' THEN 'pending_approval'
          ELSE status
        END
      WHERE id = $1
    `, [tokenData.organization_id]);

    return { 
      success: true, 
      organizationId: tokenData.organization_id,
      email: tokenData.email,
      name: tokenData.name
    };
  } catch (error) {
    console.error('Error verifying email token:', error);
    throw error;
  }
};

/**
 * Send organization status change notification
 */
export const sendStatusChangeNotification = async (organizationData, newStatus, reason = null) => {
  try {
    const { email, name } = organizationData;

    // Force correct frontend URL for development
    const frontendUrl = process.env.NODE_ENV === 'development'
      ? 'https://forsate.com'
      : (process.env.FRONTEND_URL || 'https://forsate.com');

    let templateName;
    let emailData = {
      organizationName: name,
      reason: reason || '',
      supportEmail: process.env.SUPPORT_EMAIL || 'support@forsate.com',
      loginUrl: `${frontendUrl}/en/org/login`,
      loginUrlAr: `${frontendUrl}/ar/org/login`
    };

    switch (newStatus) {
      case 'active':
        templateName = 'organizationApproved';
        break;
      case 'blocked':
        templateName = 'organizationRejected';
        break;
      case 'pending_approval':
        templateName = 'organizationPendingApproval';
        break;
      default:
        console.log(`No email template for status: ${newStatus}`);
        return;
    }

    await sendEmail({
      to: email,
      subject: 'Organization Status Update - تحديث حالة المنظمة',
      template: templateName,
      data: emailData,
      language: 'bilingual',
      organizationId: organizationData.id
    });

    console.log(`📧 Status change notification sent to: ${email} (${newStatus})`);
  } catch (error) {
    console.error('Error sending status change notification:', error);
    throw error;
  }
};

/**
 * Resend email verification
 */
export const resendEmailVerification = async (organizationId) => {
  try {
    // Get organization data
    const result = await pool.query(`
      SELECT id, name, email, email_verified, status
      FROM organizations 
      WHERE id = $1
    `, [organizationId]);

    if (result.rows.length === 0) {
      throw new Error('Organization not found');
    }

    const organization = result.rows[0];

    // Check if email is already verified
    if (organization.email_verified) {
      return { success: false, error: 'Email already verified' };
    }

    // Send new verification email
    await sendEmailVerification(organization);

    return { success: true };
  } catch (error) {
    console.error('Error resending email verification:', error);
    throw error;
  }
};
