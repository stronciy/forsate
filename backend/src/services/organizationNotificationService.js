import organizationApprovedTemplate from '../templates/email/organizationApproved.js';
import organizationBlockedTemplate from '../templates/email/organizationBlocked.js';
import organizationActivatedTemplate from '../templates/email/organizationActivated.js';
import organizationActivatedProfessionalTemplate from '../templates/email/organizationActivatedProfessional.js';
import organizationActivatedCompactTemplate from '../templates/email/organizationActivatedCompact.js';
import organizationReactivatedCompactTemplate from '../templates/email/organizationReactivatedCompact.js';
import { pool } from '../config/postgres.js';
import { sendEmail } from './emailService.js';

/**
 * Service for handling organization status change notifications
 */
class OrganizationNotificationService {

  /**
   * Send email using centralized email service
   */
  async sendDirectEmail({ to, subject, html, text, organizationId = null }) {
    try {
      const result = await sendEmail({
        to,
        subject,
        template: 'custom',
        data: { htmlContent: html, textContent: text },
        language: 'bilingual',
        organizationId
      });

      return {
        success: result.success,
        messageId: result.messageId,
        response: result.response || 'Email sent successfully'
      };
    } catch (error) {
      console.error('❌ Direct email sending failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
  
  /**
   * Send approval notification email
   * @param {Object} organizationData - Organization data
   * @param {string} adminEmail - Admin who approved the organization
   * @returns {Promise<Object>} Email sending result
   */
  async sendApprovalNotification(organizationData, adminEmail = 'admin@forsate.com') {
    try {
      console.log(`📧 Sending approval notification to: ${organizationData.email}`);
      
      // Generate email template
      const emailContent = organizationApprovedTemplate(organizationData, 'bilingual');
      
      // Send email using centralized email service
      const emailResult = await this.sendDirectEmail({
        to: organizationData.email,
        subject: emailContent.subject,
        text: emailContent.text,
        organizationId: organizationData.id
      });

      // Log the notification attempt
      await this.logNotification({
        organization_id: organizationData.id,
        type: 'organization_approved',
        recipient_email: organizationData.email,
        subject: emailContent.subject,
        status: emailResult.success ? 'sent' : 'failed',
        error_message: emailResult.error || null,
        sent_by: adminEmail,
        metadata: {
          organization_name: organizationData.name,
          organization_name_ar: organizationData.name_ar,
          approval_date: new Date().toISOString()
        }
      });

      if (emailResult.success) {
        console.log(`✅ Approval notification sent successfully to: ${organizationData.email}`);
        return {
          success: true,
          message: 'Approval notification sent successfully',
          messageId: emailResult.messageId
        };
      } else {
        console.error(`❌ Failed to send approval notification to: ${organizationData.email}`, emailResult.error);
        return {
          success: false,
          error: 'Failed to send approval notification',
          details: emailResult.error
        };
      }
    } catch (error) {
      console.error('❌ Error sending approval notification:', error);
      
      // Log failed attempt
      await this.logNotification({
        organization_id: organizationData.id,
        type: 'organization_approved',
        recipient_email: organizationData.email,
        subject: 'Organization Approved - تم قبول المنظمة',
        status: 'failed',
        error_message: error.message,
        sent_by: adminEmail,
        metadata: {
          organization_name: organizationData.name,
          error_details: error.stack
        }
      });

      return {
        success: false,
        error: 'Error sending approval notification',
        details: error.message
      };
    }
  }

  /**
   * Send blocking/suspension notification email
   * @param {Object} organizationData - Organization data
   * @param {string} reason - Reason for blocking
   * @param {string} adminEmail - Admin who blocked the organization
   * @returns {Promise<Object>} Email sending result
   */
  async sendBlockingNotification(organizationData, reason = null, adminEmail = 'admin@forsate.com') {
    try {
      console.log(`📧 Sending blocking notification to: ${organizationData.email}`);
      
      // Generate email template
      const emailContent = organizationBlockedTemplate(organizationData, reason, 'bilingual');
      
      // Send email using centralized email service
      const emailResult = await this.sendDirectEmail({
        to: organizationData.email,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text,
        organizationId: organizationData.id
      });

      // Log the notification attempt
      await this.logNotification({
        organization_id: organizationData.id,
        type: 'organization_blocked',
        recipient_email: organizationData.email,
        subject: emailContent.subject,
        status: emailResult.success ? 'sent' : 'failed',
        error_message: emailResult.error || null,
        sent_by: adminEmail,
        metadata: {
          organization_name: organizationData.name,
          organization_name_ar: organizationData.name_ar,
          blocking_reason: reason,
          blocking_date: new Date().toISOString()
        }
      });

      if (emailResult.success) {
        console.log(`✅ Blocking notification sent successfully to: ${organizationData.email}`);
        return {
          success: true,
          message: 'Blocking notification sent successfully',
          messageId: emailResult.messageId
        };
      } else {
        console.error(`❌ Failed to send blocking notification to: ${organizationData.email}`, emailResult.error);
        return {
          success: false,
          error: 'Failed to send blocking notification',
          details: emailResult.error
        };
      }
    } catch (error) {
      console.error('❌ Error sending blocking notification:', error);
      
      // Log failed attempt
      await this.logNotification({
        organization_id: organizationData.id,
        type: 'organization_blocked',
        recipient_email: organizationData.email,
        subject: 'Organization Access Suspended - تم تعليق وصول المنظمة',
        status: 'failed',
        error_message: error.message,
        sent_by: adminEmail,
        metadata: {
          organization_name: organizationData.name,
          blocking_reason: reason,
          error_details: error.stack
        }
      });

      return {
        success: false,
        error: 'Error sending blocking notification',
        details: error.message
      };
    }
  }

  /**
   * Send reactivation notification email
   * @param {Object} organizationData - Organization data
   * @param {string} adminEmail - Admin who reactivated the organization
   * @returns {Promise<Object>} Email sending result
   */
  async sendReactivationNotification(organizationData, adminEmail = 'admin@forsate.com') {
    try {
      console.log(`📧 Sending reactivation notification to: ${organizationData.email}`);
      
      // Use compact reactivation template
      const emailContent = organizationReactivatedCompactTemplate(organizationData, 'bilingual');
      
      // Send email using centralized email service
      const emailResult = await this.sendDirectEmail({
        to: organizationData.email,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text,
        organizationId: organizationData.id
      });

      // Log the notification attempt
      await this.logNotification({
        organization_id: organizationData.id,
        type: 'organization_reactivated',
        recipient_email: organizationData.email,
        subject: emailContent.subject,
        status: emailResult.success ? 'sent' : 'failed',
        error_message: emailResult.error || null,
        sent_by: adminEmail,
        metadata: {
          organization_name: organizationData.name,
          organization_name_ar: organizationData.name_ar,
          reactivation_date: new Date().toISOString()
        }
      });

      if (emailResult.success) {
        console.log(`✅ Reactivation notification sent successfully to: ${organizationData.email}`);
        return {
          success: true,
          message: 'Reactivation notification sent successfully',
          messageId: emailResult.messageId
        };
      } else {
        console.error(`❌ Failed to send reactivation notification to: ${organizationData.email}`, emailResult.error);
        return {
          success: false,
          error: 'Failed to send reactivation notification',
          details: emailResult.error
        };
      }
    } catch (error) {
      console.error('❌ Error sending reactivation notification:', error);
      return {
        success: false,
        error: 'Error sending reactivation notification',
        details: error.message
      };
    }
  }

  /**
   * Send activation notification email (for inviting to post advertisements)
   * @param {Object} organizationData - Organization data
   * @param {string} adminEmail - Admin who activated the organization
   * @returns {Promise<Object>} Email sending result
   */
  async sendActivationNotification(organizationData, adminEmail = 'admin@forsate.com') {
    try {
      console.log(`📧 Sending activation notification to: ${organizationData.email}`);
      
      // Generate email content using compact template
      const emailContent = organizationActivatedCompactTemplate(organizationData, 'bilingual');
      
      // Send email using centralized email service
      const emailResult = await this.sendDirectEmail({
        to: organizationData.email,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text,
        organizationId: organizationData.id
      });

      // Log the notification attempt
      await this.logNotification({
        organization_id: organizationData.id,
        type: 'organization_activated',
        recipient_email: organizationData.email,
        subject: emailContent.subject,
        status: emailResult.success ? 'sent' : 'failed',
        error_message: emailResult.error || null,
        sent_by: adminEmail,
        metadata: {
          organization_name: organizationData.name,
          organization_name_ar: organizationData.name_ar,
          activation_date: new Date().toISOString()
        }
      });

      if (emailResult.success) {
        console.log(`✅ Activation notification sent successfully to: ${organizationData.email}`);
        return {
          success: true,
          message: 'Activation notification sent successfully',
          messageId: emailResult.messageId
        };
      } else {
        console.error(`❌ Failed to send activation notification to: ${organizationData.email}`, emailResult.error);
        return {
          success: false,
          error: 'Failed to send activation notification',
          details: emailResult.error
        };
      }
    } catch (error) {
      console.error('❌ Error sending activation notification:', error);
      
      // Log failed attempt
      await this.logNotification({
        organization_id: organizationData.id,
        type: 'organization_activated',
        recipient_email: organizationData.email,
        subject: 'Organization Activated - تم تفعيل المنظمة',
        status: 'failed',
        error_message: error.message,
        sent_by: adminEmail,
        metadata: {
          organization_name: organizationData.name,
          error_details: error.stack
        }
      });

      return {
        success: false,
        error: 'Error sending activation notification',
        details: error.message
      };
    }
  }

  /**
   * Log notification attempt to database
   * @param {Object} notificationData - Notification data to log
   */
  async logNotification(notificationData) {
    try {
      await pool.query(`
        INSERT INTO email_notifications (
          organization_id, type, recipient_email, subject, status, 
          error_message, sent_by, metadata, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP)
      `, [
        notificationData.organization_id,
        notificationData.type,
        notificationData.recipient_email,
        notificationData.subject,
        notificationData.status,
        notificationData.error_message,
        notificationData.sent_by,
        JSON.stringify(notificationData.metadata)
      ]);
      
      console.log(`📝 Notification logged: ${notificationData.type} - ${notificationData.status}`);
    } catch (error) {
      console.error('❌ Error logging notification:', error);
      // Don't throw error here to avoid breaking the main flow
    }
  }

  /**
   * Get notification history for an organization
   * @param {string} organizationId - Organization ID
   * @param {number} limit - Number of notifications to retrieve
   * @returns {Promise<Array>} Notification history
   */
  async getNotificationHistory(organizationId, limit = 10) {
    try {
      const result = await pool.query(`
        SELECT 
          id, type, recipient_email, subject, status, 
          error_message, sent_by, metadata, created_at
        FROM email_notifications 
        WHERE organization_id = $1 
        ORDER BY created_at DESC 
        LIMIT $2
      `, [organizationId, limit]);

      return result.rows;
    } catch (error) {
      console.error('❌ Error fetching notification history:', error);
      return [];
    }
  }


}

export default new OrganizationNotificationService();
