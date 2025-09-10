import { pool } from '../config/postgres.js';

/**
 * Email Logs Controller
 * Handles API endpoints for email logs with filtering and pagination
 */
class EmailLogsController {
  /**
   * Get email logs with filtering and pagination
   * GET /api/v1/admin/email-logs
   */
  async getEmailLogs(req, res) {
    try {
      const {
        page = 1,
        limit = 25,
        status,
        email_type,
        date_from,
        date_to,
        search
      } = req.query;

      // Validate pagination parameters
      const pageNum = Math.max(1, parseInt(page));
      const limitNum = Math.min(100, Math.max(1, parseInt(limit))); // Max 100 items per page
      const offset = (pageNum - 1) * limitNum;

      // Build WHERE clause for filtering
      const conditions = [];
      const params = [];
      let paramIndex = 1;

      if (status) {
        conditions.push(`status = $${paramIndex}`);
        params.push(status);
        paramIndex++;
      }

      if (email_type) {
        conditions.push(`email_type = $${paramIndex}`);
        params.push(email_type);
        paramIndex++;
      }

      if (date_from) {
        conditions.push(`created_at >= $${paramIndex}`);
        params.push(new Date(date_from));
        paramIndex++;
      }

      if (date_to) {
        conditions.push(`created_at <= $${paramIndex}`);
        params.push(new Date(date_to));
        paramIndex++;
      }

      if (search) {
        conditions.push(`(
          to_email ILIKE $${paramIndex} OR 
          from_email ILIKE $${paramIndex} OR 
          subject ILIKE $${paramIndex}
        )`);
        params.push(`%${search}%`);
        paramIndex++;
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      // Get total count for pagination
      const countQuery = `
        SELECT COUNT(*) as total
        FROM email_logs
        ${whereClause}
      `;
      const countResult = await pool.query(countQuery, params);
      const total = parseInt(countResult.rows[0].total);

      // Get email logs with pagination
      const dataQuery = `
        SELECT 
          id,
          organization_id,
          to_email,
          from_email,
          subject,
          email_type,
          status,
          error_message,
          message_id,
          language,
          sent_at,
          created_at,
          metadata
        FROM email_logs
        ${whereClause}
        ORDER BY created_at DESC
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;
      
      params.push(limitNum, offset);
      const dataResult = await pool.query(dataQuery, params);

      // Calculate pagination info
      const totalPages = Math.ceil(total / limitNum);
      const hasNextPage = pageNum < totalPages;
      const hasPrevPage = pageNum > 1;

      res.json({
        success: true,
        data: dataResult.rows,
        pagination: {
          current_page: pageNum,
          total_pages: totalPages,
          total_items: total,
          items_per_page: limitNum,
          has_next_page: hasNextPage,
          has_prev_page: hasPrevPage
        },
        filters: {
          status,
          email_type,
          date_from,
          date_to,
          search
        }
      });
    } catch (error) {
      console.error('Error fetching email logs:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch email logs',
        error: error.message
      });
    }
  }

  /**
   * Get email log statistics
   * GET /api/v1/admin/email-logs/stats
   */
  async getEmailLogStats(req, res) {
    try {
      const statsQuery = `
        SELECT 
          COUNT(*) as total_emails,
          COUNT(CASE WHEN status = 'sent' THEN 1 END) as sent_emails,
          COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_emails,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_emails,
          COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered_emails,
          COUNT(CASE WHEN status = 'bounced' THEN 1 END) as bounced_emails,
          COUNT(CASE WHEN created_at >= CURRENT_DATE THEN 1 END) as today_emails,
          COUNT(CASE WHEN created_at >= CURRENT_DATE - INTERVAL '7 days' THEN 1 END) as week_emails,
          COUNT(CASE WHEN created_at >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as month_emails
        FROM email_logs
      `;
      
      const result = await pool.query(statsQuery);
      const stats = result.rows[0];

      // Convert string counts to numbers
      Object.keys(stats).forEach(key => {
        stats[key] = parseInt(stats[key]) || 0;
      });

      // Calculate success rate
      const successRate = stats.total_emails > 0 
        ? ((stats.sent_emails / stats.total_emails) * 100).toFixed(2)
        : 0;

      res.json({
        success: true,
        data: {
          ...stats,
          success_rate: parseFloat(successRate)
        }
      });
    } catch (error) {
      console.error('Error fetching email log statistics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch email log statistics',
        error: error.message
      });
    }
  }

  /**
   * Get email log details by ID
   * GET /api/v1/admin/email-logs/:id
   */
  async getEmailLogById(req, res) {
    try {
      const { id } = req.params;

      const query = `
        SELECT 
          el.*,
          o.name as organization_name
        FROM email_logs el
        LEFT JOIN organizations o ON el.organization_id = o.id
        WHERE el.id = $1
      `;
      
      const result = await pool.query(query, [id]);
      
      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Email log not found'
        });
      }

      res.json({
        success: true,
        data: result.rows[0]
      });
    } catch (error) {
      console.error('Error fetching email log details:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch email log details',
        error: error.message
      });
    }
  }

  /**
   * Get available filter options
   * GET /api/v1/admin/email-logs/filters
   */
  async getFilterOptions(req, res) {
    try {
      const query = `
        SELECT 
          ARRAY_AGG(DISTINCT status) FILTER (WHERE status IS NOT NULL) as statuses,
          ARRAY_AGG(DISTINCT email_type) FILTER (WHERE email_type IS NOT NULL) as email_types,
          ARRAY_AGG(DISTINCT language) FILTER (WHERE language IS NOT NULL) as languages
        FROM email_logs
      `;
      
      const result = await pool.query(query);
      const options = result.rows[0];

      res.json({
        success: true,
        data: {
          statuses: options.statuses || [],
          email_types: options.email_types || [],
          languages: options.languages || []
        }
      });
    } catch (error) {
      console.error('Error fetching filter options:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch filter options',
        error: error.message
      });
    }
  }

  /**
   * Retry failed email
   * POST /api/v1/admin/email-logs/retry
   */
  async retryEmail(req, res) {
    try {
      const { id } = req.body;

      if (!id) {
        return res.status(400).json({
          success: false,
          message: 'Email log ID is required'
        });
      }

      // Get the email log details
      const logQuery = `
        SELECT * FROM email_logs 
        WHERE id = $1 AND status IN ('failed', 'pending')
      `;
      
      const logResult = await pool.query(logQuery, [id]);
      
      if (logResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Email log not found or cannot be retried'
        });
      }

      const emailLog = logResult.rows[0];

      // Update status to pending for retry
      const updateQuery = `
        UPDATE email_logs 
        SET status = 'pending', 
            error_message = NULL,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
      `;
      
      await pool.query(updateQuery, [id]);

      // Here you would typically queue the email for resending
      // For now, we'll just mark it as pending
      
      res.json({
        success: true,
        message: 'Email queued for retry successfully'
      });
    } catch (error) {
      console.error('Error retrying email:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to retry email',
        error: error.message
      });
    }
  }
}

export default new EmailLogsController();