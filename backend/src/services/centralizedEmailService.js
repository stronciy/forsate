import nodemailer from 'nodemailer';
import { pool } from '../config/postgres.js';

/**
 * Centralized Email Configuration Service
 * 
 * This service provides centralized email functionality for multi-tenant organizations
 * with strict database-only configuration management.
 * 
 * Key Features:
 * - All email configuration is sourced exclusively from the database
 * - No dependency on environment variables or external configuration files
 * - Global email settings only (no organization-specific settings)
 * - Database-controlled test mode (no environment variable dependencies)
 * - Automatic service initialization with configuration validation
 * - Connection pooling and caching for optimal performance
 * 
 * Configuration Requirements:
 * - Email settings must be configured through the admin panel
 * - At least one active email configuration must exist in the database
 * - Test mode is controlled via the 'test_mode' field in email_settings table
 * 
 * Security:
 * - Passwords are stored in plain text (no encryption)
 * - No sensitive data in environment variables
 * 
 * @author Forsate Development Team
 * @version 2.0 - Database-only configuration
 */
class CentralizedEmailService {
  constructor() {
    this.transporterCache = new Map();
    this.initialized = false;
  }

  /**
   * Initialize service and validate database configuration
   */
  async initialize() {
    if (this.initialized) return;
    
    try {
      // Check if we have at least one email configuration in the database
      const result = await pool.query(`
        SELECT COUNT(*) as count FROM email_settings WHERE is_active = true
      `);
      
      const configCount = parseInt(result.rows[0].count);
      if (configCount === 0) {
        console.warn('⚠️  No active email configurations found in database. Email functionality will be limited.');
        console.warn('⚠️  Please configure email settings through the admin panel.');
      } else {
        console.log(`✅ Email service initialized with ${configCount} active configuration(s)`);
      }
      
      this.initialized = true;
    } catch (error) {
      console.error('❌ Failed to initialize email service:', error.message);
      throw new Error('Email service initialization failed. Database connection required.');
    }
  }

  /**
   * Get email settings for an organization
   */
  async getEmailSettings(organizationId = null) {
    // Ensure service is initialized
    await this.initialize();
    
    try {
      // Always use global settings only, ignore organizationId
      const query = `
        SELECT * FROM email_settings 
        WHERE organization_id IS NULL AND is_active = true 
        ORDER BY is_default DESC, created_at DESC 
        LIMIT 1
      `;
      
      const result = await pool.query(query, []);
      
      if (result.rows.length > 0) {
        return result.rows[0];
      }
      
      // No settings found - throw error
      throw new Error('No global email settings found. Please configure email settings in the admin panel.');
    } catch (error) {
      console.error('Error getting global email settings:', error);
      throw new Error('Failed to retrieve global email settings. Please ensure email settings are properly configured in the database.');
    }
  }



  /**
   * Create email transporter with caching
   */
  async createTransporter(organizationId = null) {
    // Ensure service is initialized
    await this.initialize();
    
    // Always use global cache key since we only use global settings
    const cacheKey = 'global';
    
    // Check cache first
    if (this.transporterCache.has(cacheKey)) {
      return this.transporterCache.get(cacheKey);
    }

    // Always get global settings, ignore organizationId
    const settings = await this.getEmailSettings();
    
    // Check if we should use test mode based on database settings
    const isTestMode = Boolean(settings.test_mode);

    let transporterConfig;

    if (isTestMode) {
      console.log('📧 Using test email mode (no real emails will be sent)');
      transporterConfig = {
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: 'ethereal.user@ethereal.email',
          pass: 'ethereal.pass'
        }
      };
    } else {
      // Use password directly from database (no encryption/decryption)
      const password = settings.smtp_auth_pass;
      console.log(`📧 Using real SMTP server: ${settings.smtp_host}:${settings.smtp_port}`);
      console.log(`📧 SMTP User: ${settings.smtp_auth_user}`);
      console.log(`📧 SMTP Secure: ${settings.smtp_secure}`);
      console.log(`📧 Encryption: ${settings.encryption_type}`);

      // Configure encryption based on encryption_type setting
      let secureConnection = false;
      let tlsOptions = {};
      
      switch (settings.encryption_type) {
        case 'SSL':
          secureConnection = true; // Use SSL/TLS for port 465
          tlsOptions = {
            rejectUnauthorized: false
          };
          break;
        case 'STARTTLS':
          secureConnection = false; // Use STARTTLS for ports 587, 25
          tlsOptions = {
            rejectUnauthorized: false,
            ciphers: 'SSLv3'
          };
          break;
        case 'TLS':
          secureConnection = false;
          tlsOptions = {
            rejectUnauthorized: false
          };
          break;
        case 'NONE':
        default:
          secureConnection = false;
          tlsOptions = {
            rejectUnauthorized: false
          };
          break;
      }

      transporterConfig = {
        host: settings.smtp_host,
        port: settings.smtp_port,
        secure: secureConnection,
        auth: {
          user: settings.smtp_auth_user,
          pass: password
        },
        tls: tlsOptions,
        connectionTimeout: 60000,  // Increased timeout for debugging
        greetingTimeout: 30000,    // Increased timeout for debugging
        socketTimeout: 60000,      // Increased timeout for debugging
        debug: true, // Enable debug mode for troubleshooting
        logger: {
          debug: (info) => console.log('📧 SMTP Debug:', info),
          info: (info) => console.log('📧 SMTP Info:', info),
          warn: (info) => console.warn('📧 SMTP Warning:', info),
          error: (info) => console.error('📧 SMTP Error:', info)
        },
        pool: false,               // Disable pooling for debugging
        maxConnections: 1,         // Single connection for debugging
        maxMessages: 1,            // Single message per connection
        requireTLS: settings.encryption_type === 'STARTTLS' || settings.encryption_type === 'TLS'
      };
      
      console.log(`📧 Configured encryption: ${settings.encryption_type}, secure: ${secureConnection}`);
    }

    const transporter = nodemailer.createTransport(transporterConfig);
    
    // Cache the transporter
    this.transporterCache.set(cacheKey, transporter);
    
    // Clear cache after 1 hour
    setTimeout(() => {
      this.transporterCache.delete(cacheKey);
    }, 3600000);

    return transporter;
  }

  /**
   * Send email using global settings only
   */
  async sendEmail({ organizationId, to, subject, html, text, template, data, language = 'en' }) {
    // Ensure service is initialized
    await this.initialize();
    
    let logId = null;

    try {
      console.log(`📧 Sending email to: ${to} (using global settings only)`);

      // Always use global settings, ignore organizationId
      const settings = await this.getEmailSettings();
      const transporter = await this.createTransporter();

      let emailContent = { subject, html: html || '', text: text || '' };

      // If template is specified, render it
      if (template && !html) {
        const templateResult = await this.renderTemplate(template, data, language);
        emailContent.subject = subject || templateResult.subject;
        emailContent.html = templateResult.html;
      }

      const mailOptions = {
        from: `${settings.from_name || 'Forsate'} <${settings.from_email}>`,
        to,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text
      };

      // Log email attempt in new email_logs table
      logId = await this.logEmailToDatabase({
        organizationId,
        toEmail: to,
        fromEmail: settings.from_email,
        subject: emailContent.subject,
        htmlContent: emailContent.html,
        textContent: emailContent.text,
        smtpHost: settings.host,
        smtpPort: settings.port,
        language,
        emailType: template || 'custom',
        status: 'pending'
      });

      // Check if we're in test mode based on database settings
      const isTestMode = Boolean(settings.test_mode);

      let result;
      if (isTestMode) {
        // In test mode, simulate successful email sending
        console.log('📧 TEST MODE: Email not actually sent, simulating success');
        console.log(`📧 Would send to: ${to}`);
        console.log(`📧 Subject: ${emailContent.subject}`);
        
        result = {
          messageId: `test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          accepted: [to],
          response: 'Test mode - email simulated'
        };
      } else {
        // Actually send the email
        result = await transporter.sendMail(mailOptions);
      }

      // Update log with success
      await this.updateEmailLogInDatabase(logId, {
        status: 'sent',
        message_id: result.messageId,
        sent_at: new Date()
      });

      console.log('✅ Email sent successfully!');
      console.log(`📧 Message ID: ${result.messageId}`);

      // For test mode with ethereal, show preview URL if available
      if (isTestMode && result.messageId && settings.smtp_host === 'smtp.ethereal.email') {
        const previewUrl = nodemailer.getTestMessageUrl(result);
        if (previewUrl) {
          console.log(`📧 Preview URL: ${previewUrl}`);
        }
      }

      return { success: true, messageId: result.messageId, logId };
    } catch (error) {
      console.error('❌ Email sending failed:', error.message);

      // Update log with failure
      if (logId) {
        try {
          await this.updateEmailLogInDatabase(logId, {
            status: 'failed',
            error_message: error.message
          });
        } catch (logError) {
          console.error('❌ Failed to update email log:', logError.message);
        }
      }

      // Always throw error to force real email sending
      console.log('📧 Email sending failed, throwing error for debugging...');
      throw error;
    }
  }

  /**
   * Test email configuration
   */
  async testEmailConfiguration(organizationId, testEmail) {
    try {
      console.log(`📧 Starting email configuration test (using global settings only)`);
      console.log(`📧 Test email recipient: ${testEmail}`);
      
      // Always get global settings, ignore organizationId
      const settings = await this.getEmailSettings();
      console.log(`📧 Global email settings retrieved:`, {
        host: settings.smtp_host,
        port: settings.smtp_port,
        secure: settings.smtp_secure,
        encryption: settings.encryption_type,
        user: settings.smtp_auth_user,
        test_mode: settings.test_mode
      });
      
      // Test SMTP connection first
      console.log(`📧 Testing SMTP connection...`);
      const transporter = await this.createTransporter();
      
      try {
        await transporter.verify();
        console.log(`📧 SMTP connection verified successfully`);
      } catch (verifyError) {
        console.error(`📧 SMTP connection verification failed:`, verifyError.message);
        throw new Error(`SMTP Connection Failed: ${verifyError.message}`);
      }
      
      // Create simple HTML content for test email
      const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #333;">Email Configuration Test - Forsate</h2>
          <p>This is a test email to verify your global email configuration is working correctly.</p>
          <p><strong>Configuration:</strong> Global Settings</p>
          <p><strong>Test Time:</strong> ${new Date().toISOString()}</p>
          <hr style="margin: 20px 0;">
          <p style="color: #666; font-size: 12px;">Forsate - Global Email Configuration System</p>
        </div>
      `;

      console.log(`📧 Sending test email...`);
      const result = await this.sendEmail({
        organizationId: null,
        to: testEmail,
        subject: 'Email Configuration Test - Forsate (Global Settings)',
        html: htmlContent,
        template: null,
        data: {},
        language: 'en'
      });
      
      console.log(`📧 Test email sent successfully, messageId: ${result.messageId}`);

      // Update email settings test status
      if (organizationId) {
        await pool.query(`
          UPDATE email_settings 
          SET last_tested_at = CURRENT_TIMESTAMP, 
              test_status = 'success',
              test_error_message = NULL
          WHERE organization_id = $1 AND is_default = true
        `, [organizationId]);
      }

      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error(`📧 Email configuration test failed:`, {
        organizationId: organizationId || 'Global',
        errorMessage: error.message,
        errorCode: error.code,
        errorStack: error.stack
      });
      
      // Provide more specific error messages based on error type
      let userFriendlyError = error.message;
      if (error.message.includes('Greeting never received')) {
        userFriendlyError = 'SMTP server connection timeout. Please check: 1) SMTP server address and port, 2) Firewall settings, 3) Network connectivity, 4) Server availability';
      } else if (error.message.includes('Invalid login')) {
        userFriendlyError = 'SMTP authentication failed. Please check username and password.';
      } else if (error.message.includes('ENOTFOUND')) {
        userFriendlyError = 'SMTP server not found. Please check the server address.';
      } else if (error.message.includes('ECONNREFUSED')) {
        userFriendlyError = 'Connection refused by SMTP server. Please check the port number and server availability.';
      }
      
      // Update email settings test status
      if (organizationId) {
        await pool.query(`
          UPDATE email_settings 
          SET last_tested_at = CURRENT_TIMESTAMP, 
              test_status = 'failed',
              test_error_message = $2
          WHERE organization_id = $1 AND is_default = true
        `, [organizationId, userFriendlyError]);
      }

      return { success: false, error: userFriendlyError };
    }
  }

  /**
   * Log email to database
   */
  async logEmailToDatabase(logData) {
    try {
      // Determine recipient type and name
      let recipientType = null;
      let recipientName = null;
      let userId = null;
      
      if (logData.organizationId) {
        // Check if this is an organization email
        const orgResult = await pool.query(
          'SELECT name FROM organizations WHERE id = $1',
          [logData.organizationId]
        );
        if (orgResult.rows.length > 0) {
          recipientType = 'organization';
          recipientName = orgResult.rows[0].name;
        }
      }
      
      // If not organization email, check if it's a user email
      if (!recipientType) {
        const userResult = await pool.query(
          'SELECT id, first_name, last_name FROM users WHERE email = $1',
          [logData.toEmail]
        );
        if (userResult.rows.length > 0) {
          recipientType = 'user';
          userId = userResult.rows[0].id;
          recipientName = `${userResult.rows[0].first_name} ${userResult.rows[0].last_name}`.trim();
        }
      }
      
      // If still no type found, check organizations by email
      if (!recipientType) {
        const orgByEmailResult = await pool.query(
          'SELECT id, name FROM organizations WHERE email = $1',
          [logData.toEmail]
        );
        if (orgByEmailResult.rows.length > 0) {
          recipientType = 'organization';
          recipientName = orgByEmailResult.rows[0].name;
          // Update organizationId if not provided
          if (!logData.organizationId) {
            logData.organizationId = orgByEmailResult.rows[0].id;
          }
        }
      }

      const query = `
        INSERT INTO email_logs (
          organization_id, user_id, to_email, from_email, subject, html_content, text_content,
          smtp_host, smtp_port, language, email_type, status, recipient_name, recipient_type, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW())
        RETURNING id
      `;
      
      const values = [
        logData.organizationId,
        userId,
        logData.toEmail,
        logData.fromEmail,
        logData.subject,
        logData.htmlContent,
        logData.textContent,
        logData.smtpHost,
        logData.smtpPort,
        logData.language,
        logData.emailType,
        logData.status,
        recipientName,
        recipientType
      ];
      
      const result = await pool.query(query, values);
      console.log(`📧 Email logged to database: ID ${result.rows[0].id}, recipient: ${recipientName} (${recipientType})`);
      return result.rows[0].id;
    } catch (error) {
      console.error('❌ Error logging email to database:', error);
      return null;
    }
  }

  /**
   * Update email log in database
   */
  async updateEmailLogInDatabase(logId, updateData) {
    if (!logId) return;

    try {
      // Validate column names to prevent SQL injection
      const validColumns = [
        'status', 'message_id', 'error_message', 'sent_at', 'delivered_at',
        'recipient_name', 'recipient_type', 'user_id', 'organization_id'
      ];
      const filteredData = {};

      Object.keys(updateData).forEach(key => {
        if (validColumns.includes(key)) {
          filteredData[key] = updateData[key];
        }
      });

      if (Object.keys(filteredData).length === 0) {
        console.log('No valid columns to update in email log');
        return;
      }

      const setClause = Object.keys(filteredData).map((key, index) =>
        `${key} = $${index + 2}`
      ).join(', ');

      const values = [logId, ...Object.values(filteredData)];

      await pool.query(`
        UPDATE email_logs
        SET ${setClause}, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
      `, values);

      console.log(`📧 Email log updated: ${logId}, fields: ${Object.keys(filteredData).join(', ')}`);
    } catch (error) {
      console.error('❌ Error updating email log in database:', error);
      console.error('Update data:', updateData);
      console.error('Log ID:', logId);
    }
  }

  /**
   * Log email attempt
   */
  async logEmailAttempt(logData) {
    try {
      const result = await pool.query(`
        INSERT INTO email_logs (
          organization_id, email_settings_id, to_email, from_email, 
          subject, email_type, language, status, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP)
        RETURNING id
      `, [
        logData.organizationId,
        logData.emailSettingsId,
        logData.toEmail,
        logData.fromEmail,
        logData.subject,
        logData.templateName,
        logData.language,
        logData.status
      ]);
      
      return result.rows[0].id;
    } catch (error) {
      console.error('Error logging email attempt:', error);
      return null;
    }
  }

  /**
   * Update email log
   */
  async updateEmailLog(logId, updateData) {
    if (!logId) return;

    try {
      // Validate column names to prevent SQL injection
      const validColumns = ['status', 'message_id', 'error_message', 'sent_at', 'delivered_at'];
      const filteredData = {};

      Object.keys(updateData).forEach(key => {
        if (validColumns.includes(key)) {
          filteredData[key] = updateData[key];
        }
      });

      if (Object.keys(filteredData).length === 0) {
        console.log('No valid columns to update in email log');
        return;
      }

      const setClause = Object.keys(filteredData).map((key, index) =>
        `${key} = $${index + 2}`
      ).join(', ');

      const values = [logId, ...Object.values(filteredData)];

      await pool.query(`
        UPDATE email_logs
        SET ${setClause}, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
      `, values);

      console.log(`📧 Email log updated: ${logId}, fields: ${Object.keys(filteredData).join(', ')}`);
    } catch (error) {
      console.error('Error updating email log:', error);
      console.error('Update data:', updateData);
      console.error('Log ID:', logId);
    }
  }

  /**
   * Clear transporter cache
   */
  clearCache(organizationId = null) {
    // Always clear entire cache since we only use global settings now
    this.transporterCache.clear();
    console.log('📧 Email transporter cache cleared (global settings only)');
  }

  /**
   * Render email template using existing templates from emailService
   */
  async renderTemplate(template, data, language) {
    try {
      // Import existing templates from emailService
      const { templates } = await import('./emailService.js');

      if (templates && templates[template] && templates[template][language]) {
        const templateData = templates[template][language];
        return {
          subject: templateData.subject,
          html: templateData.html(data)
        };
      }

      // Fallback for unknown templates
      return {
        subject: `Notification - ${template}`,
        html: `<p>Template: ${template}, Language: ${language}</p><pre>${JSON.stringify(data, null, 2)}</pre>`
      };
    } catch (error) {
      console.error('Error rendering template:', error);
      return {
        subject: `Notification`,
        html: `<p>Template rendering error for: ${template}</p>`
      };
    }
  }
}

// Create singleton instance
const centralizedEmailService = new CentralizedEmailService();

/**
 * Backward compatibility wrapper for existing emailService interface
 * This allows existing code to work without changes while using the new centralized service
 */
export const sendEmailCompat = async ({ to, subject, template, data, language = 'ar', organizationId = null }) => {
  try {
    const result = await centralizedEmailService.sendEmail({
      organizationId,
      to,
      subject,
      template,
      data,
      language
    });

    // Return format compatible with old emailService
    return {
      messageId: result.messageId,
      accepted: [to],
      response: 'Email sent successfully'
    };
  } catch (error) {
    // Always throw error to force real email sending
    console.log('📧 Email sending failed, throwing error for debugging...');
    throw error;
  }
};

// Export singleton instance
export default centralizedEmailService;
