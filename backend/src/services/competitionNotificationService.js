import { pool } from '../config/postgres.js';
import { sendEmail } from './emailService.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Service for handling competition-related notifications
 */
class CompetitionNotificationService {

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
   * Log notification attempt
   */
  async logNotification(notificationData) {
    try {
      await pool.query(`
        INSERT INTO email_notifications (
          id, user_id, organization_id, type, recipient_email, subject, 
          status, error_message, sent_by, metadata, created_at, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `, [
        uuidv4(),
        notificationData.user_id || null,
        notificationData.organization_id || null,
        notificationData.type,
        notificationData.recipient_email,
        notificationData.subject,
        notificationData.status,
        notificationData.error_message || null,
        notificationData.sent_by || 'system',
        JSON.stringify(notificationData.metadata || {})
      ]);
    } catch (error) {
      console.error('❌ Failed to log notification:', error);
    }
  }

  /**
   * Generate live stream notification email template
   */
  generateLiveStreamEmailTemplate(competitionData, streamDateTime, language = 'bilingual') {
    const { title, title_ar, prize_title, prize_title_ar, youtube_stream_url } = competitionData;
    
    const formatDateTime = (dateTime) => {
      const date = new Date(dateTime);
      return {
        en: date.toLocaleString('en-US', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          timeZoneName: 'short'
        }),
        ar: date.toLocaleString('ar-JO', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          timeZoneName: 'short'
        })
      };
    };

    const formattedDateTime = formatDateTime(streamDateTime);
    const competitionTitle = {
      en: title,
      ar: title_ar || title
    };
    const prizeTitle = {
      en: prize_title,
      ar: prize_title_ar || prize_title
    };

    const subject = `🔴 Live Draw Starting Soon! - ${competitionTitle.en} | بث مباشر قريباً - ${competitionTitle.ar}`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Live Stream Notification</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .highlight { background: #fff; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea; }
          .button { display: inline-block; background: #e74c3c; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; font-weight: bold; }
          .arabic { direction: rtl; text-align: right; font-family: 'Tahoma', Arial, sans-serif; }
          .divider { border-top: 2px solid #eee; margin: 30px 0; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🔴 Live Draw Starting Soon!</h1>
          <h2 class="arabic">بث السحب المباشر قريباً! 🔴</h2>
        </div>
        
        <div class="content">
          <div class="highlight">
            <h3>Competition: ${competitionTitle.en}</h3>
            <h3 class="arabic">المسابقة: ${competitionTitle.ar}</h3>
            
            <p><strong>Prize:</strong> ${prizeTitle.en}</p>
            <p class="arabic"><strong>الجائزة:</strong> ${prizeTitle.ar}</p>
            
            <p><strong>Live Stream Date & Time:</strong></p>
            <p>📅 ${formattedDateTime.en}</p>
            <p class="arabic">📅 ${formattedDateTime.ar}</p>
          </div>
          
          <p>Dear Participant,</p>
          <p>The live draw for the competition you participated in is about to begin! Don't miss your chance to see if you're the lucky winner.</p>
          
          <div class="arabic">
            <p>عزيزي المشارك،</p>
            <p>السحب المباشر للمسابقة التي شاركت فيها على وشك البدء! لا تفوت فرصتك لترى إذا كنت الفائز المحظوظ.</p>
          </div>
          
          <div style="text-align: center;">
            <a href="${youtube_stream_url}" class="button">🔴 Watch Live Stream | شاهد البث المباشر</a>
          </div>
          
          <div class="divider"></div>
          
          <p><small>You are receiving this email because you purchased tickets for this competition. If you have any questions, please contact our support team.</small></p>
          <p class="arabic"><small>تتلقى هذا البريد الإلكتروني لأنك اشتريت تذاكر لهذه المسابقة. إذا كان لديك أي أسئلة، يرجى الاتصال بفريق الدعم.</small></p>
        </div>
      </body>
      </html>
    `;

    const text = `
      🔴 Live Draw Starting Soon! | بث السحب المباشر قريباً! 🔴
      
      Competition: ${competitionTitle.en}
      المسابقة: ${competitionTitle.ar}
      
      Prize: ${prizeTitle.en}
      الجائزة: ${prizeTitle.ar}
      
      Live Stream Date & Time:
      📅 ${formattedDateTime.en}
      📅 ${formattedDateTime.ar}
      
      Watch Live Stream: ${youtube_stream_url}
      
      Dear Participant,
      The live draw for the competition you participated in is about to begin! Don't miss your chance to see if you're the lucky winner.
      
      عزيزي المشارك،
      السحب المباشر للمسابقة التي شاركت فيها على وشك البدء! لا تفوت فرصتك لترى إذا كنت الفائز المحظوظ.
    `;

    return { subject, html, text };
  }

  /**
   * Send live stream notification to all ticket purchasers
   * @param {string} competitionId - Competition ID
   * @param {string} streamDateTime - Stream date and time
   * @param {string} youtubeStreamUrl - YouTube stream URL
   * @param {string} adminEmail - Admin who triggered the notification
   * @returns {Promise<Object>} Notification result
   */
  async sendLiveStreamNotification(competitionId, streamDateTime, youtubeStreamUrl, adminEmail = 'admin@forsate.com') {
    try {
      console.log(`📧 Sending live stream notifications for competition: ${competitionId}`);
      
      // Get competition details
      const competitionResult = await pool.query(`
        SELECT c.*, o.id as organization_id, o.name as organization_name
        FROM competitions c
        LEFT JOIN organizations o ON c.organization_id = o.id
        WHERE c.id = $1
      `, [competitionId]);

      if (competitionResult.rows.length === 0) {
        throw new Error('Competition not found');
      }

      const competition = competitionResult.rows[0];
      competition.youtube_stream_url = youtubeStreamUrl;

      // Get all unique users who purchased tickets for this competition
      const ticketHoldersResult = await pool.query(`
        SELECT DISTINCT u.id, u.email, u.first_name, u.last_name
        FROM users u
        INNER JOIN tickets t ON u.id = t.user_id
        WHERE t.competition_id = $1 AND u.email IS NOT NULL
        ORDER BY u.email
      `, [competitionId]);

      const ticketHolders = ticketHoldersResult.rows;
      console.log(`📧 Found ${ticketHolders.length} unique ticket holders to notify`);

      if (ticketHolders.length === 0) {
        return {
          success: true,
          message: 'No ticket holders found to notify',
          notificationsSent: 0,
          notificationsFailed: 0
        };
      }

      // Generate email template
      const emailTemplate = this.generateLiveStreamEmailTemplate(competition, streamDateTime);

      let notificationsSent = 0;
      let notificationsFailed = 0;
      const failedEmails = [];

      // Send notifications to all ticket holders
      for (const user of ticketHolders) {
        try {
          const emailResult = await this.sendDirectEmail({
            to: user.email,
            subject: emailTemplate.subject,
            html: emailTemplate.html,
            text: emailTemplate.text,
            organizationId: competition.organization_id
          });

          // Log the notification attempt
          await this.logNotification({
            user_id: user.id,
            organization_id: competition.organization_id,
            type: 'competition_live_stream',
            recipient_email: user.email,
            subject: emailTemplate.subject,
            status: emailResult.success ? 'sent' : 'failed',
            error_message: emailResult.error || null,
            sent_by: adminEmail,
            metadata: {
              competition_id: competitionId,
              competition_title: competition.title,
              stream_date_time: streamDateTime,
              youtube_stream_url: youtubeStreamUrl,
              user_name: `${user.first_name || ''} ${user.last_name || ''}`.trim()
            }
          });

          if (emailResult.success) {
            notificationsSent++;
            console.log(`✅ Live stream notification sent to: ${user.email}`);
          } else {
            notificationsFailed++;
            failedEmails.push({ email: user.email, error: emailResult.error });
            console.error(`❌ Failed to send live stream notification to ${user.email}:`, emailResult.error);
          }
        } catch (error) {
          notificationsFailed++;
          failedEmails.push({ email: user.email, error: error.message });
          console.error(`❌ Error sending live stream notification to ${user.email}:`, error);
        }
      }

      const result = {
        success: notificationsSent > 0,
        message: `Live stream notifications processed: ${notificationsSent} sent, ${notificationsFailed} failed`,
        notificationsSent,
        notificationsFailed,
        totalRecipients: ticketHolders.length
      };

      if (failedEmails.length > 0) {
        result.failedEmails = failedEmails;
      }

      console.log(`📧 Live stream notification summary:`, result);
      return result;

    } catch (error) {
      console.error('❌ Failed to send live stream notifications:', error);
      return {
        success: false,
        error: error.message,
        notificationsSent: 0,
        notificationsFailed: 0
      };
    }
  }
}

const competitionNotificationService = new CompetitionNotificationService();
export default competitionNotificationService;