import { pool } from '../config/postgres.js';
import { sendEmail } from './emailService.js';
import userStatusChangedTemplate from '../templates/email/userStatusChanged.js';

/**
 * Service for handling user status change notifications
 */
class UserNotificationService {

  /**
   * Send email using centralized email service
   */
  async sendDirectEmail({ to, subject, html, text, userId = null }) {
    try {
      const result = await sendEmail({
        to,
        subject,
        template: 'custom',
        data: { htmlContent: html, textContent: text },
        language: 'bilingual',
        organizationId: null // Users don't belong to organizations in this context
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
   * Send user status change notification email
   * @param {Object} userData - User data
   * @param {string} newStatus - New user status
   * @param {string} reason - Reason for status change
   * @param {string} adminEmail - Admin who changed the status
   * @returns {Promise<Object>} Email sending result
   */
  async sendStatusChangeNotification(userData, newStatus, reason = null, adminEmail = 'admin@forsate.com') {
    try {
      console.log(`📧 Sending status change notification to: ${userData.email} (${newStatus})`);
      
      // Generate email content based on status using template
      const emailContent = userStatusChangedTemplate(userData, newStatus, reason, adminEmail, 'bilingual');
      
      // Send email using centralized email service
      const emailResult = await this.sendDirectEmail({
        to: userData.email,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text,
        userId: userData.id
      });

      // Log the notification attempt
      await this.logNotification({
        user_id: userData.id,
        type: `user_status_${newStatus}`,
        recipient_email: userData.email,
        subject: emailContent.subject,
        status: emailResult.success ? 'sent' : 'failed',
        error_message: emailResult.error || null,
        admin_email: adminEmail,
        metadata: {
          user_name: `${userData.first_name || ''} ${userData.last_name || ''}`.trim(),
          old_status: userData.status,
          new_status: newStatus,
          reason: reason || 'No reason provided',
          change_date: new Date().toISOString()
        }
      });

      if (emailResult.success) {
        console.log(`✅ Status change notification sent successfully to: ${userData.email}`);
        return {
          success: true,
          message: 'Status change notification sent successfully',
          messageId: emailResult.messageId
        };
      } else {
        console.error(`❌ Failed to send status change notification to: ${userData.email}`, emailResult.error);
        return {
          success: false,
          error: 'Failed to send status change notification',
          details: emailResult.error
        };
      }
    } catch (error) {
      console.error('❌ Error sending status change notification:', error);
      return {
        success: false,
        error: 'Error sending status change notification',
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
      // Create user_email_notifications table if it doesn't exist
      await pool.query(`
        CREATE TABLE IF NOT EXISTS user_email_notifications (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          type VARCHAR(50) NOT NULL,
          recipient_email VARCHAR(255) NOT NULL,
          subject TEXT NOT NULL,
          status VARCHAR(20) NOT NULL DEFAULT 'pending',
          error_message TEXT,
          sent_by VARCHAR(255),
          metadata JSONB,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        )
      `);

      await pool.query(`
        INSERT INTO user_email_notifications (
          user_id, notification_type, email_address, subject, status, 
          error_message, admin_email, metadata, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP)
      `, [
        notificationData.user_id,
        notificationData.type,
        notificationData.recipient_email,
        notificationData.subject,
        notificationData.status,
        notificationData.error_message,
        notificationData.admin_email,
        JSON.stringify(notificationData.metadata)
      ]);
      
      console.log(`📝 User notification logged: ${notificationData.type} - ${notificationData.status}`);
    } catch (error) {
      console.error('❌ Error logging user notification:', error);
      // Don't throw error here to avoid breaking the main flow
    }
  }
}

// Export singleton instance
const userNotificationService = new UserNotificationService();
export default userNotificationService;