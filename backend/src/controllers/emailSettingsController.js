import { pool } from '../config/postgres.js';
import { sendEmail } from '../services/emailService.js';
import centralizedEmailService from '../services/centralizedEmailService.js';

/**
 * Email Settings Controller
 * Handles CRUD operations for email configuration management
 */

/**
 * Get email settings for an organization
 */
export const getEmailSettings = async (req, res) => {
  try {
    // Always get global settings (organization_id IS NULL)
    const organizationId = null;

    const result = await pool.query(`
      SELECT 
        id,
        smtp_host,
        smtp_port,
        smtp_secure,
        smtp_auth_user,
        from_email,
        from_name,
        reply_to_email,
        encryption_type,
        connection_timeout,
        socket_timeout,
        test_mode,
        is_active,
        is_default,
        last_tested_at,
        test_status,
        test_error_message,
        created_at,
        updated_at
      FROM email_settings 
      WHERE organization_id IS NULL 
      ORDER BY is_default DESC, created_at DESC
    `);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error getting email settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve email settings',
      error: error.message
    });
  }
};

/**
 * Get default email settings for an organization
 */
export const getDefaultEmailSettings = async (req, res) => {
  try {
    // Always get global settings (organization_id IS NULL)
    const result = await pool.query(`
      SELECT 
        id,
        smtp_host,
        smtp_port,
        smtp_secure,
        smtp_auth_user,
        smtp_auth_pass,
        from_email,
        from_name,
        reply_to_email,
        encryption_type,
        verify_ssl,
        connection_timeout,
        socket_timeout,
        test_mode,
        is_active,
        last_tested_at,
        test_status,
        test_error_message,
        created_at,
        updated_at
      FROM email_settings 
      WHERE organization_id IS NULL AND is_active = true
      ORDER BY created_at DESC
      LIMIT 1
    `);

    if (result.rows.length === 0) {
      return res.json({
        success: true,
        data: null,
        message: 'No email settings found for this organization'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error getting default email settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve default email settings',
      error: error.message
    });
  }
};

/**
 * Create or update email settings
 */
export const saveEmailSettings = async (req, res) => {
  try {
    
    // Always save as global settings (organization_id = NULL)
    const organizationId = null;
    const adminId = req.admin?.id;

    const {
      smtp_host,
      smtp_port,
      smtp_secure,
      smtp_auth_user,
      smtp_auth_pass,
      from_email,
      from_name,
      reply_to_email,
      encryption_type,
      connection_timeout,
      socket_timeout,
      is_default
    } = req.body;

    // Validate required fields
    if (!smtp_host || !smtp_port || !smtp_auth_user || !smtp_auth_pass || !from_email) {
      return res.status(400).json({
        success: false,
        message: 'Required fields: smtp_host, smtp_port, smtp_auth_user, smtp_auth_pass, from_email'
      });
    }

    // Store password in plain text (no encryption)
        const passwordToStore = smtp_auth_pass;

    // Use transaction to ensure atomicity
    const client = await pool.connect();
    let result;
    
    try {
      await client.query('BEGIN');
      
      // Check if email settings already exist for this organization
      const existingResult = await client.query(`
        SELECT id FROM email_settings 
        WHERE organization_id = $1 OR (organization_id IS NULL AND $1 IS NULL)
      `, [organizationId]);

      if (existingResult.rows.length > 0) {
        // UPDATE existing record
        result = await client.query(`
          UPDATE email_settings SET
            smtp_host = $2,
            smtp_port = $3,
            smtp_secure = $4,
            smtp_auth_user = $5,
            smtp_auth_pass = $6,
            from_email = $7,
            from_name = $8,
            reply_to_email = $9,
            encryption_type = $10,
            connection_timeout = $11,
            socket_timeout = $12,
            test_mode = $13,
            is_default = true,
            is_active = true,
            updated_by = NULL,
            updated_at = CURRENT_TIMESTAMP
          WHERE organization_id = $1 OR (organization_id IS NULL AND $1 IS NULL)
          RETURNING id
        `, [
          organizationId, smtp_host, smtp_port, smtp_secure, smtp_auth_user,
          passwordToStore, from_email, from_name, reply_to_email, encryption_type,
          connection_timeout, socket_timeout, false
        ]);
      } else {
        // INSERT new record
        result = await client.query(`
          INSERT INTO email_settings (
            organization_id, smtp_host, smtp_port, smtp_secure, smtp_auth_user,
            smtp_auth_pass, from_email, from_name, reply_to_email, encryption_type,
            connection_timeout, socket_timeout, test_mode, is_default, is_active,
            created_by, updated_by, created_at, updated_at
          ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, true, true, NULL, NULL, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
          ) RETURNING id
        `, [
          organizationId, smtp_host, smtp_port, smtp_secure, smtp_auth_user,
          passwordToStore, from_email, from_name, reply_to_email, encryption_type,
          connection_timeout, socket_timeout, false
        ]);
      }
      
      await client.query('COMMIT');
    } catch (transactionError) {
      await client.query('ROLLBACK');
      throw transactionError;
    } finally {
      client.release();
    }

    // Clear cache for this organization
    centralizedEmailService.clearCache(organizationId);

    res.json({
      success: true,
      message: 'Email settings saved successfully',
      data: { id: result.rows[0].id }
    });
  } catch (error) {
    console.error('Error saving email settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to save email settings',
      error: error.message
    });
  }
};

/**
 * Test email configuration
 */
export const testEmailSettings = async (req, res) => {
  try {
    const { test_email } = req.body;

    if (!test_email) {
      return res.status(400).json({
        success: false,
        message: 'Test email address is required'
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(test_email)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email address format'
      });
    }

    // Get current global email settings for detailed response
    const settingsResult = await pool.query(`
      SELECT
        id, smtp_host, smtp_port, smtp_secure, smtp_auth_user,
        from_email, from_name, encryption_type, last_tested_at,
        test_status, test_error_message
      FROM email_settings
      WHERE organization_id IS NULL AND is_active = true
      ORDER BY created_at DESC
      LIMIT 1
    `);

    const currentSettings = settingsResult.rows[0];

    const result = await centralizedEmailService.testEmailConfiguration(null, test_email);

    if (result.success) {
      // Get the latest email log for this test
      const logResult = await pool.query(`
        SELECT
          id, status, message_id, error_message, sent_at, created_at
        FROM email_logs
        WHERE organization_id IS NULL AND to_email = $1 AND subject LIKE '%Test%'
        ORDER BY created_at DESC
        LIMIT 1
      `, [test_email]);

      const emailLog = logResult.rows[0];

      res.json({
        success: true,
        message: 'Test email sent successfully',
        data: {
          messageId: result.messageId,
          logId: result.logId,
          testDetails: {
            smtpHost: currentSettings?.smtp_host,
            smtpPort: currentSettings?.smtp_port,
            encryption: currentSettings?.encryption_type,
            fromEmail: currentSettings?.from_email,
            fromName: currentSettings?.from_name,
            testTime: new Date().toISOString(),
            emailLog: emailLog
          }
        }
      });
    } else {
      // Get the latest failed email log for detailed error info
      const logResult = await pool.query(`
        SELECT
          id, status, error_message, created_at
        FROM email_logs
        WHERE organization_id IS NULL AND to_email = $1 AND status = 'failed'
        ORDER BY created_at DESC
        LIMIT 1
      `, [test_email]);

      const errorLog = logResult.rows[0];

      res.status(400).json({
        success: false,
        message: 'Test email failed',
        error: result.error,
        errorDetails: {
          smtpHost: currentSettings?.smtp_host,
          smtpPort: currentSettings?.smtp_port,
          encryption: currentSettings?.encryption_type,
          fromEmail: currentSettings?.from_email,
          testTime: new Date().toISOString(),
          errorMessage: result.error,
          emailLog: errorLog,
          troubleshooting: {
            commonIssues: [
              'Check SMTP credentials (username/password)',
              'Verify SMTP server address and port',
              'Check firewall settings',
              'Ensure encryption type matches server requirements',
              'Verify sender email domain is authorized'
            ],
            nextSteps: [
              'Review email settings configuration',
              'Test with different SMTP provider',
              'Check server logs for detailed error messages',
              'Contact your email provider for support'
            ]
          }
        }
      });
    }
  } catch (error) {
    console.error('Error testing email settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to test email settings',
      error: error.message,
      errorDetails: {
        type: 'system_error',
        timestamp: new Date().toISOString(),
        troubleshooting: {
          commonIssues: [
            'Database connection issues',
            'Email service configuration problems',
            'Network connectivity issues'
          ],
          nextSteps: [
            'Check backend logs for detailed error information',
            'Verify database connectivity',
            'Restart email service if needed'
          ]
        }
      }
    });
  }
};

/**
 * Delete email settings
 */
export const deleteEmailSettings = async (req, res) => {
  try {
    const organizationId = req.organization?.id || req.user?.organizationId;
    const { id } = req.params;
    
    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: 'Organization ID is required'
      });
    }

    // Check if this is the default setting
    const checkResult = await pool.query(`
      SELECT is_default FROM email_settings 
      WHERE id = $1 AND organization_id = $2
    `, [id, organizationId]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Email settings not found'
      });
    }

    if (checkResult.rows[0].is_default) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete default email settings. Please set another configuration as default first.'
      });
    }

    await pool.query(`
      DELETE FROM email_settings 
      WHERE id = $1 AND organization_id = $2
    `, [id, organizationId]);

    // Clear cache for this organization
    centralizedEmailService.clearCache(organizationId);

    res.json({
      success: true,
      message: 'Email settings deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting email settings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete email settings',
      error: error.message
    });
  }
};

/**
 * Get email logs for an organization
 */
export const getEmailLogs = async (req, res) => {
  try {
    // For admin panel, get organization ID from query params or use the first active organization
    let organizationId = req.query.organizationId || req.organization?.id || req.user?.organizationId;
    const { page = 1, limit = 50, status, email_type } = req.query;

    // If no organization specified and this is an admin request, get the first active organization
    if (!organizationId && req.admin) {
      const orgResult = await pool.query(`
        SELECT id FROM organizations WHERE status = 'active' LIMIT 1
      `);
      organizationId = orgResult.rows.length > 0 ? orgResult.rows[0].id : null;
    }

    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: 'Organization ID is required'
      });
    }

    const offset = (page - 1) * limit;
    let whereClause = 'WHERE organization_id = $1';
    let params = [organizationId];
    let paramIndex = 2;

    if (status) {
      whereClause += ` AND status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (email_type) {
      whereClause += ` AND email_type = $${paramIndex}`;
      params.push(email_type);
      paramIndex++;
    }

    const result = await pool.query(`
      SELECT 
        id, to_email, from_email, subject, email_type, language,
        status, message_id, error_message, sent_at, created_at
      FROM email_logs 
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `, [...params, limit, offset]);

    const countResult = await pool.query(`
      SELECT COUNT(*) as total FROM email_logs ${whereClause}
    `, params);

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].total),
        pages: Math.ceil(countResult.rows[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Error getting email logs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve email logs',
      error: error.message
    });
  }
};

/**
 * Retry sending a failed or pending email
 */
export const retryEmail = async (req, res) => {
  try {
    const { id } = req.body;
    const organizationId = req.query.organizationId || req.organization?.id || req.user?.organizationId;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Email log ID is required'
      });
    }

    console.log('🔄 Admin retrying email:', id, 'for organization:', organizationId || 'global');

    // Get the email log details
    const emailLogResult = await pool.query(`
      SELECT
        id, to_email, from_email, subject, email_type, language,
        status, message_id, error_message, template_data, organization_id
      FROM email_logs
      WHERE id = $1
    `, [id]);

    if (emailLogResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Email log not found'
      });
    }

    const emailLog = emailLogResult.rows[0];

    // Check if email can be retried (only pending or failed emails)
    if (!['pending', 'failed'].includes(emailLog.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot retry email with status: ${emailLog.status}. Only pending or failed emails can be retried.`
      });
    }

    // Update email log status to pending and clear error message
    await pool.query(`
      UPDATE email_logs SET
        status = 'pending',
        error_message = NULL,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `, [id]);

    // Try to resend the email using the centralized email service
    try {
      const result = await centralizedEmailService.sendEmail({
        organizationId: emailLog.organization_id || organizationId,
        to: emailLog.to_email,
        subject: emailLog.subject,
        template: emailLog.email_type || 'custom',
        data: emailLog.template_data ? JSON.parse(emailLog.template_data) : {},
        language: emailLog.language || 'en'
      });

      if (result.success) {
        // Update email log with success
        await pool.query(`
          UPDATE email_logs SET
            status = 'sent',
            message_id = $2,
            sent_at = CURRENT_TIMESTAMP,
            error_message = NULL,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = $1
        `, [id, result.messageId]);

        res.json({
          success: true,
          message: 'Email retry successful',
          data: {
            emailLogId: id,
            messageId: result.messageId,
            status: 'sent',
            retriedAt: new Date().toISOString()
          }
        });
      } else {
        // Update email log with failure
        await pool.query(`
          UPDATE email_logs SET
            status = 'failed',
            error_message = $2,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = $1
        `, [id, result.error || 'Retry failed']);

        res.status(400).json({
          success: false,
          message: 'Email retry failed',
          error: result.error || 'Unknown error during retry',
          data: {
            emailLogId: id,
            status: 'failed',
            retriedAt: new Date().toISOString()
          }
        });
      }
    } catch (sendError) {
      console.error('Error during email retry:', sendError);

      // Update email log with failure
      await pool.query(`
        UPDATE email_logs SET
          status = 'failed',
          error_message = $2,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
      `, [id, sendError.message]);

      res.status(500).json({
        success: false,
        message: 'Email retry failed due to system error',
        error: sendError.message,
        data: {
          emailLogId: id,
          status: 'failed',
          retriedAt: new Date().toISOString()
        }
      });
    }

  } catch (error) {
    console.error('Error retrying email:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retry email',
      error: error.message
    });
  }
};
