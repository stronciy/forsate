import { query } from '../config/postgres.js';
import { validationResult } from 'express-validator';

// @desc    Get organization competitions
// @route   GET /api/v1/org/competitions
// @access  Private (Organization)
export const getOrgCompetitions = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const organizationId = req.organization.id;
    const {
      page = 1,
      limit = 10,
      status,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = req.query;

    const offset = (page - 1) * limit;
    let whereClause = 'WHERE c.organization_id = $1';
    let queryParams = [organizationId];
    let paramIndex = 2;

    if (status) {
      whereClause += ` AND c.status = $${paramIndex}`;
      queryParams.push(status);
      paramIndex++;
    }

    const result = await query(`
      SELECT
        c.*,
        o.name as organization_name,
        COUNT(*) OVER() as total_count
      FROM competitions c
      LEFT JOIN organizations o ON c.organization_id = o.id
      ${whereClause}
      ORDER BY c.${sortBy} ${sortOrder.toUpperCase()}
      LIMIT ${limit} OFFSET ${offset}
    `, queryParams);

    const competitions = result.rows.map(row => ({
      id: row.id,
      title: row.title,
      description: row.description,
      prizeTitle: row.prize_title,
      prizeDescription: row.prize_description,
      prizeValue: parseFloat(row.prize_value),
      prizeImages: row.prize_images,
      ticketPrice: parseFloat(row.ticket_price),
      maxTickets: row.max_tickets,
      soldTickets: row.sold_tickets,
      status: row.status,
      startDate: row.start_date,
      endDate: row.end_date,
      drawDate: row.draw_date,
      createdAt: row.created_at,
      remainingTickets: row.max_tickets - row.sold_tickets,
      completionPercentage: Math.round((row.sold_tickets / row.max_tickets) * 100)
    }));

    const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;

    res.json({
      success: true,
      data: {
        competitions,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: totalCount,
          pages: Math.ceil(totalCount / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get organization competitions error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// @desc    Create new competition
// @route   POST /api/v1/org/competitions
// @access  Private (Organization)
export const createCompetition = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const organizationId = req.organization.id;
    const {
      title,
      description,
      prizeTitle,
      prizeDescription,
      prizeValue,
      prizeImages = [],
      ticketPrice,
      maxTickets,
      minTickets = 1,
      startDate,
      endDate,
      drawDate,
      youtubeStreamUrl,
      termsConditions,
      metadata = {},
      competitionType = 'cars'
    } = req.body;

    const result = await query(`
      INSERT INTO competitions (
        organization_id, title, description, prize_title, prize_description,
        prize_value, prize_images, ticket_price, max_tickets, min_tickets,
        start_date, end_date, draw_date, youtube_stream_url, terms_conditions,
        metadata, status, competition_type
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18
      ) RETURNING *
    `, [
      organizationId, title, description, prizeTitle, prizeDescription,
      prizeValue, JSON.stringify(prizeImages), ticketPrice, maxTickets, minTickets,
      startDate, endDate, drawDate, youtubeStreamUrl, termsConditions,
      JSON.stringify(metadata), 'draft', competitionType
    ]);

    // Create admin notification for new competition in draft
    const { createNotification } = await import('../utils/notifications.js');
    const newCompetition = result.rows[0];
    
    createNotification(
      'info',
      'New Competition Created',
      `A new competition "${newCompetition.title}" has been created in draft status and may require future moderation.`,
      false, // actionRequired = false for draft
      'مسابقة جديدة تم إنشاؤها',
      `تم إنشاء مسابقة جديدة "${newCompetition.title}" في حالة المسودة وقد تتطلب مراجعة مستقبلية.`
    );

    console.log('📢 Admin notification created for new competition creation');

    res.status(201).json({
      success: true,
      data: {
        competition: result.rows[0]
      }
    });
  } catch (error) {
    console.error('Create competition error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

export const getOrgCompetition = async (req, res) => {
  // Implementation for getting single competition
};

export const updateCompetition = async (req, res) => {
  // Implementation for updating competition
};

export const activateOrgCompetition = async (req, res) => {
  // Implementation for activating competition
};

export const conductOrgCompetitionDraw = async (req, res) => {
  // Implementation for conducting draw
};

export const getOrgCompetitionStats = async (req, res) => {
  // Implementation for getting competition stats
};