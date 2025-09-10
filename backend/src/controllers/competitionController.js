import { query, pool } from '../config/postgres.js';
import ExcelJS from 'exceljs';
import { validationResult } from 'express-validator';
import { v4 as uuidv4 } from 'uuid';
import { sendEmail } from '../services/emailService.js';
import { t } from '../lib/i18n/index.js';

// @desc    Get all competitions
// @route   GET /api/v1/competitions
// @access  Public
export const getCompetitions = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: t(req, 'common.validation_error'),
        details: errors.array()
      });
    }

    const {
      page = 1,
      limit = 10,
      status,
      category,
      prizeType,
      competitionType,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = req.query;

    // Map frontend field names to database field names
    const fieldMapping = {
      'createdAt': 'created_at',
      'updatedAt': 'updated_at',
      'startDate': 'start_date',
      'endDate': 'end_date',
      'drawDate': 'draw_date',
      'prizeValue': 'prize_value',
      'ticketPrice': 'ticket_price',
      'maxTickets': 'max_tickets',
      'soldTickets': 'sold_tickets'
    };

    const dbSortBy = fieldMapping[sortBy] || sortBy;

    // Build filter object
    const filter = { isActive: true };
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (prizeType) filter['prize.type'] = prizeType;
    if (competitionType) filter.competition_type = competitionType;

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Build SQL query
    let whereClause = 'WHERE 1=1';
    let queryParams = [];
    let paramCount = 0;

    if (status) {
      paramCount++;
      whereClause += ` AND c.status = $${paramCount}`;
      queryParams.push(status);
    }

    if (category) {
      paramCount++;
      whereClause += ` AND c.category = $${paramCount}`;
      queryParams.push(category);
    }

    if (prizeType) {
      paramCount++;
      whereClause += ` AND c.prize_type = $${paramCount}`;
      queryParams.push(prizeType);
    }

    if (competitionType) {
      paramCount++;
      whereClause += ` AND c.competition_type = $${paramCount}`;
      queryParams.push(competitionType);
    }

    // Execute query
    const result = await query(`
      SELECT
        c.*,
        o.name as organization_name,
        COUNT(*) OVER() as total_count
      FROM competitions c
      LEFT JOIN organizations o ON c.organization_id = o.id
      ${whereClause}
      ORDER BY c.${dbSortBy} ${sortOrder.toUpperCase()}
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `, [...queryParams, parseInt(limit), skip]);

    const competitions = result.rows;
    const total = competitions.length > 0 ? parseInt(competitions[0].total_count) : 0;

    res.json({
      success: true,
      data: {
        competitions,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          total,
          limit: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get competitions error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// @desc    Get single competition
// @route   GET /api/v1/competitions/:id
// @access  Public
export const getCompetition = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const result = await query(`
      SELECT
        c.*,
        o.name as organization_name
      FROM competitions c
      LEFT JOIN organizations o ON c.organization_id = o.id
      WHERE c.id = $1
    `, [req.params.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Competition not found'
      });
    }

    const competition = result.rows[0];

    res.json({
      success: true,
      data: {
        competition
      }
    });
  } catch (error) {
    console.error('Get competition error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// @desc    Get active competitions
// @route   GET /api/v1/competitions/active
// @access  Public
export const getActiveCompetitions = async (req, res) => {
  try {
    // Try to get data from PostgreSQL database
    const result = await query(`
      SELECT
        c.*,
        o.name as organization_name,
        o.logo_url as organization_logo
      FROM competitions c
      LEFT JOIN organizations o ON c.organization_id = o.id
      WHERE c.status = 'active'
        AND c.start_date <= NOW()
        AND c.end_date >= NOW()
      ORDER BY c.created_at DESC
      LIMIT 20
    `);

    if (result.rows.length > 0) {
      // Convert PostgreSQL data to expected format
      const competitions = result.rows.map(row => ({
        _id: row.id,
        title: {
          ar: row.title,
          en: row.title
        },
        description: {
          ar: row.description || '',
          en: row.description || ''
        },
        prize: {
          type: 'other',
          value: parseFloat(row.prize_value),
          currency: 'JOD',
          details: {
            ar: row.prize_description || row.prize_title,
            en: row.prize_description || row.prize_title
          }
        },
        images: row.prize_images || [{
          url: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=400&h=250&fit=crop',
          alt: { ar: row.title, en: row.title },
          isPrimary: true
        }],
        ticketPrice: parseFloat(row.ticket_price),
        totalTickets: row.max_tickets,
        soldTickets: row.sold_tickets,
        status: row.status,
        startDate: row.start_date,
        endDate: row.end_date,
        drawDate: row.draw_date,
        remainingTickets: row.max_tickets - row.sold_tickets,
        completionPercentage: Math.round((row.sold_tickets / row.max_tickets) * 100),
        daysRemaining: Math.max(0, Math.ceil((new Date(row.end_date) - new Date()) / (1000 * 60 * 60 * 24))),
        isFeatured: true,
        isActive: true,
        organizationName: row.organization_name
      }));

      res.json({
        success: true,
        data: {
          competitions
        }
      });
      return;
    }

    // No fallback data - return empty array if no competitions found
    res.status(200).json({
      success: true,
      competitions: []
    });
    return;
  } catch (error) {
    console.error('Error fetching active competitions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch competitions'
    });
  }

};

// @desc    Get featured competitions
// @route   GET /api/v1/competitions/featured
// @access  Public
export const getFeaturedCompetitions = async (req, res) => {
  try {
    // For development without database, return mock featured competitions
    const mockFeaturedCompetitions = [
      {
        _id: '1',
        title: {
          ar: 'Mercedes-Benz AMG GT',
          en: 'Mercedes-Benz AMG GT'
        },
        description: {
          ar: 'اربح هذه السيارة الرياضية الفاخرة المذهلة',
          en: 'Win this stunning luxury sports car'
        },
        prize: {
          type: 'car',
          value: 180000,
          currency: 'JOD'
        },
        images: [{
          url: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=400&h=250&fit=crop',
          alt: { ar: 'Mercedes AMG GT', en: 'Mercedes AMG GT' },
          isPrimary: true
        }],
        ticketPrice: 25,
        totalTickets: 5000,
        soldTickets: 4153,
        status: 'active',
        isFeatured: true,
        isActive: true
      }
    ];

    res.json({
      success: true,
      data: {
        competitions: mockFeaturedCompetitions
      }
    });
  } catch (error) {
    console.error('Get featured competitions error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// @desc    Get competition statistics
// @route   GET /api/v1/competitions/:id/stats
// @access  Public
export const getCompetitionStats = async (req, res) => {
  try {
    const competition = await Competition.findById(req.params.id);

    if (!competition) {
      return res.status(404).json({
        success: false,
        error: 'Competition not found'
      });
    }

    const stats = {
      totalTickets: competition.totalTickets,
      soldTickets: competition.soldTickets,
      remainingTickets: competition.remainingTickets,
      completionPercentage: competition.completionPercentage,
      daysRemaining: competition.daysRemaining,
      totalRevenue: competition.statistics.totalRevenue,
      uniqueParticipants: competition.statistics.uniqueParticipants,
      averageTicketsPerUser: competition.statistics.averageTicketsPerUser
    };

    res.json({
      success: true,
      data: {
        stats
      }
    });
  } catch (error) {
    console.error('Get competition stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// @desc    Search competitions
// @route   GET /api/v1/competitions/search
// @access  Public
export const searchCompetitions = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { q, lang = 'ar' } = req.query;

    const searchQuery = {
      $and: [
        { isActive: true },
        {
          $or: [
            { [`title.${lang}`]: { $regex: q, $options: 'i' } },
            { [`description.${lang}`]: { $regex: q, $options: 'i' } },
            { [`prize.details.${lang}`]: { $regex: q, $options: 'i' } }
          ]
        }
      ]
    };

    const competitions = await Competition.find(searchQuery)
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(20)
      .select('-__v');

    res.json({
      success: true,
      data: {
        competitions,
        query: q,
        language: lang
      }
    });
  } catch (error) {
    console.error('Search competitions error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// ===== ORGANIZATION FUNCTIONS =====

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

    const {
      page = 1,
      limit = 10,
      status,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = req.query;

    const offset = (page - 1) * limit;
    const organizationId = req.user.organizationId;

    let whereClause = 'WHERE l.organization_id = $1';
    let queryParams = [organizationId];
    let paramCount = 1;

    if (status) {
      paramCount++;
      whereClause += ` AND l.status = $${paramCount}`;
      queryParams.push(status);
    }

    const orderClause = `ORDER BY l.${sortBy} ${sortOrder.toUpperCase()}`;

    const result = await query(`
      SELECT
        l.*,
        COUNT(*) OVER() as total_count,
        COALESCE(t.sold_tickets, 0) as sold_tickets,
        COALESCE(t.revenue, 0) as revenue,
        -- Winner information for completed competitions
        wt.ticket_number as winning_ticket_number,
        wu.first_name as winner_first_name,
        wu.last_name as winner_last_name
      FROM competitions l
      LEFT JOIN (
        SELECT
          competition_id,
          COUNT(*) as sold_tickets,
          SUM(l2.ticket_price) as revenue
        FROM tickets t2
        JOIN competitions l2 ON t2.competition_id = l2.id
        WHERE t2.status IN ('purchased', 'winner')
        GROUP BY competition_id
      ) t ON l.id = t.competition_id
      LEFT JOIN tickets wt ON l.id = wt.competition_id AND wt.status = 'winner'
      LEFT JOIN users wu ON wt.user_id = wu.id
      ${whereClause}
      ${orderClause}
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `, [...queryParams, limit, offset]);

    const competitions = result.rows;
    const totalCount = competitions.length > 0 ? parseInt(competitions[0].total_count) : 0;
    const totalPages = Math.ceil(totalCount / limit);

    res.json({
      success: true,
      data: {
        competitions: competitions.map(comp => {
          const { total_count, ...rawData } = comp;
          return {
            id: rawData.id,
            organizationId: rawData.organization_id,
            title: rawData.title,
            titleAr: rawData.title_ar,
            description: rawData.description,
            descriptionAr: rawData.description_ar,
            prizeTitle: rawData.prize_title,
            prizeTitleAr: rawData.prize_title_ar,
            prizeDescription: rawData.prize_description,
            prizeDescriptionAr: rawData.prize_description_ar,
            prizeValue: parseFloat(rawData.prize_value),
            prizeImages: rawData.prize_images,
            prizeDocuments: rawData.prize_documents,
            ticketPrice: parseFloat(rawData.ticket_price),
            maxTickets: rawData.max_tickets,
            soldTickets: rawData.sold_tickets || 0,
            revenue: rawData.revenue || 0,
            minTickets: rawData.min_tickets,
            status: rawData.status,
            startDate: rawData.start_date,
            endDate: rawData.end_date,
            drawDate: rawData.draw_date,
            youtubeStreamUrl: rawData.youtube_stream_url,
            youtubeStreamId: rawData.youtube_stream_id,
            winnerTicketId: rawData.winner_ticket_id,
            winnerAnnouncedAt: rawData.winner_announced_at,
            termsConditions: rawData.terms_conditions,
            createdAt: rawData.created_at,
            updatedAt: rawData.updated_at,
            metadata: rawData.metadata,
            winnerUserId: rawData.winner_user_id,
            winningTicketId: rawData.winning_ticket_id,
            drawConductedAt: rawData.draw_conducted_at,
            // Winner information for completed competitions
            winningTicketNumber: rawData.winning_ticket_number,
            winnerName: rawData.winner_first_name && rawData.winner_last_name
              ? `${rawData.winner_first_name} ${rawData.winner_last_name}`
              : null,
            // Cancellation information
            cancellationReason: rawData.cancellation_reason,
            cancelledAt: rawData.cancelled_at
          };
        }),
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalCount,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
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

// @desc    Get single organization competition
// @route   GET /api/v1/org/competitions/:id
// @access  Private (Organization)
export const getOrgCompetition = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const organizationId = req.user.organizationId;

    const result = await query(`
      SELECT
        l.*,
        COALESCE(t.sold_tickets, 0) as sold_tickets,
        COALESCE(t.revenue, 0) as revenue,

        -- Winner information
        wt.id as winning_ticket_id,
        wt.ticket_number as winning_ticket_number,
        wt.purchased_at as winning_ticket_purchased_at,
        wu.id as winner_user_id,
        wu.first_name as winner_first_name,
        wu.last_name as winner_last_name,
        wu.email as winner_email,
        wu.phone as winner_phone
      FROM competitions l
      LEFT JOIN (
        SELECT
          competition_id,
          COUNT(*) as sold_tickets,
          SUM(l2.ticket_price) as revenue
        FROM tickets t2
        JOIN competitions l2 ON t2.competition_id = l2.id
        WHERE t2.status IN ('purchased', 'winner')
        GROUP BY competition_id
      ) t ON l.id = t.competition_id

      LEFT JOIN tickets wt ON l.id = wt.competition_id AND wt.status = 'winner'
      LEFT JOIN users wu ON wt.user_id = wu.id
      WHERE l.id = $1 AND l.organization_id = $2
    `, [id, organizationId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Competition not found'
      });
    }

    const competition = result.rows[0];

    // Get competition images and videos
    const mediaResult = await query(
      `SELECT
        id,
        filename,
        original_name,
        mime_type,
        file_size,
        image_urls,
        created_at
       FROM uploaded_images
       WHERE competition_id = $1
       ORDER BY created_at ASC`,
      [id]
    );

    // Format the response with cancellation and winner information
    const formattedCompetition = {
      ...competition,

      // Add winner information if available
      winner: competition.winning_ticket_id ? {
        ticketId: competition.winning_ticket_id,
        ticketNumber: competition.winning_ticket_number,
        ticketPurchasedAt: competition.winning_ticket_purchased_at,
        user: {
          id: competition.winner_user_id,
          firstName: competition.winner_first_name,
          lastName: competition.winner_last_name,
          email: competition.winner_email,
          phone: competition.winner_phone
        }
      } : null
    };

    // Remove internal fields
    delete formattedCompetition.winning_ticket_id;
    delete formattedCompetition.winning_ticket_number;
    delete formattedCompetition.winning_ticket_purchased_at;
    delete formattedCompetition.winner_user_id;
    delete formattedCompetition.winner_first_name;
    delete formattedCompetition.winner_last_name;
    delete formattedCompetition.winner_email;
    delete formattedCompetition.winner_phone;

    res.json({
      success: true,
      data: {
        competition: formattedCompetition,
        media: mediaResult.rows,
        documents: competition.admin_documents || []
      }
    });
  } catch (error) {
    console.error('Get organization competition error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// @desc    Create new competition (Public for testing)
// @route   POST /api/v1/competitions
// @access  Public
export const createPublicCompetition = async (req, res) => {
  try {
    console.log('📝 Create public competition request body:', JSON.stringify(req.body, null, 2));

    // Check if req.body exists
    if (!req.body) {
      console.log('❌ req.body is undefined');
      return res.status(400).json({
        success: false,
        error: 'Request body is missing'
      });
    }

    const {
      title,
      title_ar,
      description,
      description_ar,
      prizeTitle,
      prizeTitle_ar,
      prizeDescription,
      prizeDescription_ar,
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
      metadata = {}
    } = req.body;

    const competitionId = uuidv4();

    // Use test organization for public competitions
    const testOrgId = '550e8400-e29b-41d4-a716-446655440000';
    
    // Create competition with test organization
    const result = await query(
      `INSERT INTO competitions (
        id, organization_id, title, title_ar, description, description_ar, prize_title, prize_title_ar,
        prize_description, prize_description_ar, prize_value, prize_images,
        ticket_price, max_tickets, min_tickets, start_date, end_date, draw_date,
        youtube_stream_url, terms_conditions, metadata, status, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, NOW(), NOW())
      RETURNING *`,
      [
        competitionId,
        testOrgId,
        title,
        title_ar || null,
        description,
        description_ar || null,
        prizeTitle,
        prizeTitle_ar || null,
        prizeDescription,
        prizeDescription_ar || null,
        prizeValue,
        JSON.stringify(prizeImages),
        ticketPrice,
        maxTickets,
        minTickets,
        startDate,
        endDate,
        drawDate,
        youtubeStreamUrl || null,
        termsConditions || null,
        JSON.stringify(metadata),
        'draft'
      ]
    );

    console.log('✅ Public competition created successfully:', result.rows[0]);

    res.status(201).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Create public competition error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create competition'
    });
  }
};

// @desc    Create new competition
// @route   POST /api/v1/org/competitions
// @access  Private (Organization)
export const createCompetition = async (req, res) => {
  try {
    console.log('📝 Create competition request body:', JSON.stringify(req.body, null, 2));
    console.log('🔐 User object:', req.user);
    console.log('🏢 Organization ID:', req.user?.organizationId);

    // Check if req.body exists
    if (!req.body) {
      console.log('❌ req.body is undefined');
      return res.status(400).json({
        success: false,
        error: 'Request body is missing'
      });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const {
      title,
      description,
      prizeTitle,
      prizeDescription,
      prizeValue,
      prizeImages = [],
      prizeImageIds = [],
      ticketPrice,
      maxTickets,
      minTickets = 1,
      startDate,
      endDate,
      drawDate,
      youtubeStreamUrl,
      termsConditions,
      metadata = {}
    } = req.body;

    console.log('🖼️ Prize images data analysis:', {
      prizeImages: {
        type: typeof prizeImages,
        isArray: Array.isArray(prizeImages),
        length: Array.isArray(prizeImages) ? prizeImages.length : 'N/A',
        content: prizeImages
      },
      prizeImageIds: {
        type: typeof prizeImageIds,
        isArray: Array.isArray(prizeImageIds),
        length: Array.isArray(prizeImageIds) ? prizeImageIds.length : 'N/A',
        content: prizeImageIds
      }
    });

    // Temporary fix: use hardcoded organization ID if middleware fails
    let organizationId;
    if (req.user?.organizationId) {
      organizationId = req.user.organizationId;
    } else if (req.organization?.id) {
      organizationId = req.organization.id;
    } else {
      // Temporary fallback for testing - use real organization ID
      console.log('⚠️ Using fallback organization ID');
      organizationId = '9a1e742b-57cf-47d0-b65a-4fc69af7c63d'; // Test Business Company organization ID
    }

    const competitionId = uuidv4();

    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);
    const draw = new Date(drawDate);

    if (start >= end) {
      return res.status(400).json({
        success: false,
        error: 'Start date must be before end date'
      });
    }

    if (end > draw) {
      return res.status(400).json({
        success: false,
        error: 'Draw date must be after or equal to end date'
      });
    }

    // Start transaction to create competition and tickets
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Create competition
      console.log('💾 Preparing to insert competition into database:', {
        competitionId,
        organizationId,
        title,
        prizeImages_original: prizeImages,
        prizeImages_stringified: JSON.stringify(prizeImages),
        prizeImages_stringified_length: JSON.stringify(prizeImages).length
      });

      const result = await client.query(`
        INSERT INTO competitions (
          id, organization_id, title, description, prize_title, prize_description,
          prize_value, prize_images, ticket_price, max_tickets, min_tickets,
          start_date, end_date, draw_date, youtube_stream_url, terms_conditions,
          metadata, status
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18
        ) RETURNING *
      `, [
        competitionId,
        organizationId,
        title,
        description,
        prizeTitle,
        prizeDescription,
        prizeValue,
        JSON.stringify(prizeImages),
        ticketPrice,
        maxTickets,
        minTickets,
        startDate,
        endDate,
        drawDate,
        youtubeStreamUrl || null,
        termsConditions || null,
        JSON.stringify(metadata),
        'draft'
      ]);

      console.log('✅ Competition inserted into database:', {
        id: result.rows[0].id,
        prize_images_saved: result.rows[0].prize_images,
        prize_images_type: typeof result.rows[0].prize_images
      });

      console.log('✅ Competition created successfully:', result.rows[0].id);
      
      // Link uploaded files to competition and separate by type if prizeImageIds provided
      if (prizeImageIds && prizeImageIds.length > 0) {
        console.log('📁 Processing uploaded files for competition:', prizeImageIds);
        
        // Get file information with types
        const filesResult = await client.query(`
          SELECT id, file_type, image_urls, filename, original_name
          FROM uploaded_images 
          WHERE id = ANY($1)
        `, [prizeImageIds]);
        
        const files = filesResult.rows;
        console.log('📋 Files retrieved:', files.map(f => ({ id: f.id, type: f.file_type, name: f.original_name })));
        
        // Separate files by type
        const imageFiles = files.filter(f => f.file_type === 'image');
        const documentFiles = files.filter(f => f.file_type === 'document');
        
        console.log('🖼️ Image files:', imageFiles.length);
        console.log('📄 Document files:', documentFiles.length);
        
        // Prepare prize_images and prize_documents arrays
        const prizeImagesArray = imageFiles.map(file => ({
          id: file.id,
          filename: file.filename,
          originalName: file.original_name,
          urls: file.image_urls
        }));
        
        const prizeDocumentsArray = documentFiles.map(file => ({
          id: file.id,
          filename: file.filename,
          originalName: file.original_name
        }));
        
        // Update competition with separated files
        await client.query(`
          UPDATE competitions 
          SET prize_images = $1, prize_documents = $2, updated_at = NOW()
          WHERE id = $3
        `, [JSON.stringify(prizeImagesArray), JSON.stringify(prizeDocumentsArray), competitionId]);
        
        console.log('✅ Competition updated with separated files:', {
          images: prizeImagesArray.length,
          documents: prizeDocumentsArray.length
        });
        
        // Link all files to competition
        for (const imageId of prizeImageIds) {
          await client.query(`
            UPDATE uploaded_images 
            SET competition_id = $1, updated_at = NOW() 
            WHERE id = $2
          `, [competitionId, imageId]);
        }
        
        console.log('✅ All files linked to competition successfully');
      }
      
      await client.query('COMMIT');
       
       const competition = result.rows[0];
       
       // Create admin notification for new competition in draft
       const { createNotification } = await import('../utils/notifications.js');
       
       createNotification(
         'info',
         'New Competition Created',
         `A new competition "${competition.title}" has been created in draft status and may require future moderation.`,
         false, // actionRequired = false for draft
         'مسابقة جديدة تم إنشاؤها',
         `تم إنشاء مسابقة جديدة "${competition.title}" في حالة المسودة وقد تتطلب مراجعة مستقبلية.`
       );
       
       console.log(`✅ Competition created successfully with ${maxTickets} ticket slots available`);
       console.log('📢 Admin notification created for new competition creation');

       res.status(201).json({
         success: true,
         message: 'Competition created successfully',
         data: {
           competition: competition
         }
       });
     } catch (error) {
       await client.query('ROLLBACK');
       console.error('Create competition error:', error);
       throw error;
     } finally {
       client.release();
     }
  } catch (error) {
    console.error('Create competition error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Get organization competition statistics
// @route   GET /api/v1/org/competitions/stats
// @access  Private (Organization)
export const getOrgCompetitionStats = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;

    // Get competition counts
    const competitionResult = await query(`
      SELECT
        COUNT(*) as total_competitions,
        COUNT(*) FILTER (WHERE status = 'active') as active_competitions,
        COUNT(*) FILTER (WHERE status = 'completed') as completed_competitions,
        COUNT(*) FILTER (WHERE status = 'draft') as draft_competitions
      FROM competitions
      WHERE organization_id = $1
    `, [organizationId]);

    // Get ticket statistics
    const ticketResult = await query(`
      SELECT
        COUNT(*) as total_tickets_sold,
        COALESCE(SUM(purchase_price), 0) as total_revenue,
        COUNT(DISTINCT user_id) as total_participants
      FROM tickets t
      JOIN competitions c ON t.competition_id = c.id
      WHERE c.organization_id = $1
    `, [organizationId]);

    const competitionStats = competitionResult.rows[0];
    const ticketStats = ticketResult.rows[0];

    res.json({
      success: true,
      data: {
        totalCompetitions: parseInt(competitionStats.total_competitions),
        activeCompetitions: parseInt(competitionStats.active_competitions),
        completedCompetitions: parseInt(competitionStats.completed_competitions),
        draftCompetitions: parseInt(competitionStats.draft_competitions),
        totalTicketsSold: parseInt(ticketStats.total_tickets_sold),
        totalRevenue: parseFloat(ticketStats.total_revenue),
        totalParticipants: parseInt(ticketStats.total_participants)
      }
    });
  } catch (error) {
    console.error('Get organization competition stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// @desc    Get organization ticket sales (customers who bought tickets)
// @route   GET /api/v1/org/competitions/ticket-sales
// @access  Private (Organization)
export const getOrgTicketSales = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const {
      page = 1,
      limit = 20,
      competitionId,
      sortBy = 'purchased_at',
      sortOrder = 'desc',
      search,
      includeAnalytics = false
    } = req.query;

    const offset = (page - 1) * limit;
    let whereClause = 'WHERE c.organization_id = $1';
    let queryParams = [organizationId];
    let paramCount = 1;

    if (competitionId) {
      paramCount++;
      whereClause += ` AND c.id = $${paramCount}`;
      queryParams.push(competitionId);
    }

    if (search) {
      paramCount++;
      whereClause += ` AND (
        u.first_name ILIKE $${paramCount} OR
        u.last_name ILIKE $${paramCount} OR
        u.email ILIKE $${paramCount} OR
        u.phone ILIKE $${paramCount} OR
        t.ticket_number ILIKE $${paramCount}
      )`;
      queryParams.push(`%${search}%`);
    }

    const orderClause = `ORDER BY t.${sortBy} ${sortOrder.toUpperCase()}`;

    // Get ticket sales data
    const result = await query(`
      SELECT
        t.id as ticket_id,
        t.ticket_number,
        t.purchase_price,
        t.purchased_at,
        t.status as ticket_status,
        u.id as user_id,
        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        u.date_of_birth,
        u.avatar_url,
        c.id as competition_id,
        c.title as competition_title,
        c.title_ar as competition_title_ar,
        c.ticket_price as competition_ticket_price,
        COUNT(*) OVER() as total_count
      FROM tickets t
      JOIN users u ON t.user_id = u.id
      JOIN competitions c ON t.competition_id = c.id
      ${whereClause}
      ${orderClause}
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `, [...queryParams, limit, offset]);

    const ticketSales = result.rows.map(row => ({
      ticketId: row.ticket_id,
      ticketNumber: row.ticket_number,
      purchasePrice: parseFloat(row.purchase_price),
      purchasedAt: row.purchased_at,
      ticketStatus: row.ticket_status,
      user: {
        id: row.user_id,
        firstName: row.first_name,
        lastName: row.last_name,
        email: row.email,
        phone: row.phone,
        dateOfBirth: row.date_of_birth,
        avatarUrl: row.avatar_url
      },
      competition: {
        id: row.competition_id,
        title: row.competition_title,
        titleAr: row.competition_title_ar,
        ticketPrice: parseFloat(row.competition_ticket_price)
      }
    }));

    const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
    const totalPages = Math.ceil(totalCount / limit);

    let analytics = null;

    // Get analytics if requested
    if (includeAnalytics === 'true') {
      // Build analytics where clause without user table references
      let analyticsWhereClause = 'WHERE c.organization_id = $1';
      let analyticsParams = [organizationId];
      let analyticsParamCount = 1;

      if (competitionId) {
        analyticsParamCount++;
        analyticsWhereClause += ` AND c.id = $${analyticsParamCount}`;
        analyticsParams.push(competitionId);
      }

      // For analytics, we only search by ticket number if search is provided
      if (search) {
        analyticsParamCount++;
        analyticsWhereClause += ` AND t.ticket_number ILIKE $${analyticsParamCount}`;
        analyticsParams.push(`%${search}%`);
      }

      const analyticsResult = await query(`
        SELECT
          COUNT(*) as tickets_sold,
          COALESCE(SUM(t.purchase_price), 0) as total_revenue,
          COUNT(DISTINCT t.user_id) as unique_customers,
          COALESCE(COUNT(*) FILTER (WHERE t.status = 'refunded'), 0) as refunded_tickets,
          COALESCE(SUM(t.purchase_price) FILTER (WHERE t.status = 'refunded'), 0) as refunded_amount
        FROM tickets t
        JOIN competitions c ON t.competition_id = c.id
        ${analyticsWhereClause}
      `, analyticsParams);

      const analyticsData = analyticsResult.rows[0];
      const ticketsSold = parseInt(analyticsData.tickets_sold);
      const uniqueCustomers = parseInt(analyticsData.unique_customers);
      const totalRevenue = parseFloat(analyticsData.total_revenue);

      analytics = {
        ticketsSold,
        totalRevenue,
        uniqueCustomers,
        refundedTickets: parseInt(analyticsData.refunded_tickets),
        refundedAmount: parseFloat(analyticsData.refunded_amount)
      };
    }

    res.json({
      success: true,
      data: {
        ticketSales,
        analytics,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalCount,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Get organization ticket sales error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error'
    });
  }
};

// @desc    Export ticket sales to Excel
// @route   GET /api/v1/org/competitions/ticket-sales/export
// @access  Private (Organization)
export const exportTicketSales = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const { competitionId } = req.query;

    if (!competitionId) {
      return res.status(400).json({
        success: false,
        error: 'Competition ID is required for export'
      });
    }

    // Get all ticket sales for the competition
    const result = await query(`
      SELECT
        t.ticket_number,
        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        t.purchased_at,
        t.purchase_price,
        t.status,
        c.title as competition_title
      FROM tickets t
      JOIN users u ON t.user_id = u.id
      JOIN competitions c ON t.competition_id = c.id
      WHERE c.organization_id = $1 AND c.id = $2
      ORDER BY t.purchased_at DESC
    `, [organizationId, competitionId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'No ticket sales found for this competition'
      });
    }

    // Create Excel workbook
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Ticket Sales');

    // Add headers
    worksheet.columns = [
      { header: 'Ticket Number', key: 'ticketNumber', width: 15 },
      { header: 'Customer Name', key: 'customerName', width: 25 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Phone', key: 'phone', width: 15 },
      { header: 'Purchase Date', key: 'purchaseDate', width: 20 },
      { header: 'Purchase Price', key: 'purchasePrice', width: 15 },
      { header: 'Status', key: 'status', width: 12 }
    ];

    // Add data
    result.rows.forEach(row => {
      worksheet.addRow({
        ticketNumber: row.ticket_number,
        customerName: `${row.first_name} ${row.last_name}`,
        email: row.email,
        phone: row.phone,
        purchaseDate: new Date(row.purchased_at).toLocaleDateString(),
        purchasePrice: parseFloat(row.purchase_price),
        status: row.status
      });
    });

    // Style the header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Set response headers for Excel download
    const competitionTitle = result.rows[0].competition_title.replace(/[^a-zA-Z0-9]/g, '_');
    const filename = `ticket_sales_${competitionTitle}_${new Date().toISOString().split('T')[0]}.xlsx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    // Write to response
    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error('Export ticket sales error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error during export'
    });
  }
};

// @desc    Update competition
// @route   PUT /api/v1/org/competitions/:id
// @access  Private (Organization)
export const updateCompetition = async (req, res) => {
  try {
    console.log('📝 Update competition request:', req.params.id, JSON.stringify(req.body, null, 2));

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const organizationId = req.user.organizationId;

    // Check if competition exists and belongs to organization
    const existingResult = await query(
      'SELECT id, status, start_date, end_date FROM competitions WHERE id = $1 AND organization_id = $2',
      [id, organizationId]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Competition not found'
      });
    }

    const existingCompetition = existingResult.rows[0];

    // Prevent updating active or completed competitions (only draft can be fully updated)
    if (existingCompetition.status === 'completed') {
      return res.status(400).json({
        success: false,
        error: 'Cannot update completed competition'
      });
    }

    // Build dynamic update query
    const updateFields = [];
    const updateValues = [];
    let paramCount = 0;

    // Only allow certain fields to be updated for active competitions
    const allowedFieldsForActive = ['description', 'prizeDescription', 'youtubeStreamUrl', 'termsConditions', 'metadata'];
    const isActive = existingCompetition.status === 'active';

    Object.keys(req.body).forEach(key => {
      if (req.body[key] !== undefined && req.body[key] !== null) {
        // Skip if competition is active and field is not allowed
        if (isActive && !allowedFieldsForActive.includes(key)) {
          return;
        }

        const dbField = {
          'title': 'title',
          'description': 'description',
          'prizeTitle': 'prize_title',
          'prizeDescription': 'prize_description',
          'prizeValue': 'prize_value',
          'prizeImages': 'prize_images',
          'ticketPrice': 'ticket_price',
          'maxTickets': 'max_tickets',
          'minTickets': 'min_tickets',
          'startDate': 'start_date',
          'endDate': 'end_date',
          'drawDate': 'draw_date',
          'youtubeStreamUrl': 'youtube_stream_url',
          'termsConditions': 'terms_conditions',
          'metadata': 'metadata'
        }[key];

        if (dbField) {
          paramCount++;
          updateFields.push(`${dbField} = $${paramCount}`);

          // Handle JSON fields
          if (key === 'prizeImages' || key === 'metadata') {
            updateValues.push(JSON.stringify(req.body[key]));
          } else {
            updateValues.push(req.body[key]);
          }
        }
      }
    });

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No valid fields to update'
      });
    }

    // Add updated_at field (no parameter needed for CURRENT_TIMESTAMP)
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);

    // Add WHERE clause parameters
    updateValues.push(id);
    updateValues.push(organizationId);

    // Calculate correct parameter indices (PostgreSQL uses 1-based indexing)
    const idParamIndex = paramCount + 1;    // Next parameter after the update fields
    const orgParamIndex = paramCount + 2;   // Parameter after id



    const updateQuery = `
      UPDATE competitions
      SET ${updateFields.join(', ')}
      WHERE id = $${idParamIndex} AND organization_id = $${orgParamIndex}
      RETURNING *
    `;



    const result = await query(updateQuery, updateValues);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Competition not found or update failed'
      });
    }

    console.log('✅ Competition updated successfully:', result.rows[0].id);

    res.json({
      success: true,
      message: 'Competition updated successfully',
      data: {
        competition: result.rows[0]
      }
    });
  } catch (error) {
    console.error('Update competition error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Activate competition
// @route   PATCH /api/v1/org/competitions/:id/activate
// @access  Private (Organization)
export const activateCompetition = async (req, res) => {
  try {
    console.log('🚀 Activate competition request:', req.params.id);

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const organizationId = req.user.organizationId;

    // Check if competition exists and belongs to organization
    const existingResult = await query(
      'SELECT id, status, start_date, end_date, draw_date, min_tickets FROM competitions WHERE id = $1 AND organization_id = $2',
      [id, organizationId]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Competition not found'
      });
    }

    const competition = existingResult.rows[0];

    // Check if competition is in draft status
    if (competition.status !== 'draft') {
      return res.status(400).json({
        success: false,
        error: `Cannot activate competition with status: ${competition.status}`
      });
    }

    // Validate dates
    const now = new Date();
    const startDate = new Date(competition.start_date);
    const endDate = new Date(competition.end_date);
    const drawDate = new Date(competition.draw_date);

    if (endDate <= now) {
      return res.status(400).json({
        success: false,
        error: 'Cannot activate competition with end date in the past'
      });
    }

    if (startDate >= endDate || endDate > drawDate) {
      return res.status(400).json({
        success: false,
        error: 'Invalid date configuration'
      });
    }

    // Activate the competition
    const result = await query(
      'UPDATE competitions SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND organization_id = $3 RETURNING *',
      ['active', id, organizationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Competition not found or activation failed'
      });
    }

    // Create admin notification for new active competition requiring moderation
    const { createNotification } = await import('../utils/notifications.js');
    const activatedCompetition = result.rows[0];
    
    createNotification(
      'warning',
      'New Competition Requires Moderation',
      `Competition "${activatedCompetition.title}" has been activated and requires admin review before going live.`,
      true, // actionRequired = true
      'مسابقة جديدة تتطلب المراجعة',
      `المسابقة "${activatedCompetition.title}" تم تفعيلها وتتطلب مراجعة الإدارة قبل النشر.`
    );

    console.log('✅ Competition activated successfully:', result.rows[0].id);
    console.log('📢 Admin notification created for competition moderation');

    res.json({
      success: true,
      message: 'Competition activated successfully',
      data: {
        competition: result.rows[0]
      }
    });
  } catch (error) {
    console.error('Activate competition error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Conduct competition draw
// @route   POST /api/v1/org/competitions/:id/draw
// @access  Private (Organization)
export const conductCompetitionDraw = async (req, res) => {
  try {
    console.log('🎲 Conduct competition draw request:', req.params.id);

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const organizationId = req.user.organizationId;
    const isSiteAdmin = req.user.isSiteAdmin || req.user.role === 'site_admin';

    // Check if competition exists and belongs to organization (or site admin)
    let competitionResult;
    if (isSiteAdmin) {
      // Site admins can access any competition
      competitionResult = await query(
        'SELECT id, status, min_tickets, sold_tickets, draw_date, title FROM competitions WHERE id = $1',
        [id]
      );
    } else {
      // Organization users can only access their organization's competitions
      competitionResult = await query(
        'SELECT id, status, min_tickets, sold_tickets, draw_date, title FROM competitions WHERE id = $1 AND organization_id = $2',
        [id, organizationId]
      );
    }

    if (competitionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Competition not found'
      });
    }

    const competition = competitionResult.rows[0];

    // Check if competition is active
    if (competition.status !== 'active') {
      return res.status(400).json({
        success: false,
        error: `Cannot conduct draw for competition with status: ${competition.status}`
      });
    }

    // Check if minimum tickets sold
    if (competition.sold_tickets < competition.min_tickets) {
      return res.status(400).json({
        success: false,
        error: `Minimum tickets not sold. Required: ${competition.min_tickets}, Sold: ${competition.sold_tickets}`
      });
    }

    // Check if draw date has passed
    const now = new Date();
    const drawDate = new Date(competition.draw_date);
    if (now < drawDate) {
      return res.status(400).json({
        success: false,
        error: 'Draw date has not yet arrived'
      });
    }

    // Get all purchased tickets for this competition
    const ticketsResult = await query(
      'SELECT id, user_id, ticket_number FROM tickets WHERE competition_id = $1 AND status = $2',
      [id, 'purchased']
    );

    if (ticketsResult.rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No purchased tickets found for this competition'
      });
    }

    const tickets = ticketsResult.rows;
    console.log(`🎫 Found ${tickets.length} tickets for draw`);

    // Generate random winner
    const randomIndex = Math.floor(Math.random() * tickets.length);
    const winningTicket = tickets[randomIndex];

    console.log(`🏆 Winner selected: Ticket ${winningTicket.ticket_number}, User ${winningTicket.user_id}`);

    // Generate draw proof for transparency
    const drawSeed = Date.now().toString();
    const drawProof = {
      algorithm: 'random_selection',
      seed: drawSeed,
      totalTickets: tickets.length,
      winningIndex: randomIndex,
      winningTicketNumber: winningTicket.ticket_number,
      timestamp: new Date().toISOString()
    };

    // Start transaction to update competition and create draw record
    const client = await query.pool.connect();

    try {
      await client.query('BEGIN');

      // Update competition with winner
      const updateCompetitionResult = await client.query(
        `UPDATE competitions
         SET status = $1, winner_user_id = $2, winner_ticket_id = $3,
             winner_announced_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE id = $4 AND organization_id = $5
         RETURNING *`,
        ['completed', winningTicket.user_id, winningTicket.id, id, organizationId]
      );

      if (updateCompetitionResult.rows.length === 0) {
        throw new Error('Failed to update competition');
      }

      // Create draw record for audit
      await client.query(
        `INSERT INTO competition_draws
         (id, competition_id, winner_user_id, winner_ticket_id, total_participants,
          total_tickets, total_revenue, draw_algorithm, draw_seed, draw_proof, conducted_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP)`,
        [
          uuidv4(),
          id,
          winningTicket.user_id,
          winningTicket.id,
          new Set(tickets.map(t => t.user_id)).size, // unique participants
          tickets.length,
          competition.sold_tickets * parseFloat(competition.ticket_price || 0),
          'random_selection',
          drawSeed,
          JSON.stringify(drawProof)
        ]
      );

      await client.query('COMMIT');

      const updatedCompetition = updateCompetitionResult.rows[0];

      console.log('✅ Competition draw completed successfully:', updatedCompetition.id);

      res.json({
        success: true,
        message: 'Competition draw completed successfully',
        data: {
          competition: updatedCompetition,
          winner: {
            userId: winningTicket.user_id,
            ticketId: winningTicket.id,
            ticketNumber: winningTicket.ticket_number
          },
          drawProof
        }
      });

    } catch (transactionError) {
      await client.query('ROLLBACK');
      throw transactionError;
    } finally {
      client.release();
    }

  } catch (error) {
    console.error('Conduct competition draw error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Get detailed ticket information for organization
// @route   GET /api/v1/org/competitions/tickets/:ticketId
// @access  Private (Organization)
export const getOrgTicketDetails = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const { ticketId } = req.params;

    // Get detailed ticket information with transaction data
    const ticketResult = await query(`
      SELECT
        t.id as ticket_id,
        t.ticket_number,
        t.purchase_price,
        t.status as ticket_status,
        t.purchased_at,
        t.transaction_id,

        -- User information
        u.id as user_id,
        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        u.date_of_birth,

        -- Competition information
        c.id as competition_id,
        c.title as competition_title,
        c.title_ar as competition_title_ar,
        c.prize_title,
        c.prize_title_ar,

        -- Transaction information
        tr.id as transaction_id,
        tr.amount as transaction_amount,
        tr.status as transaction_status,
        tr.payment_method,
        tr.payment_provider,
        tr.payment_reference,
        tr.created_at as transaction_created_at,
        tr.description as transaction_description

      FROM tickets t
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN competitions c ON t.competition_id = c.id
      LEFT JOIN transactions tr ON t.transaction_id = tr.id
      WHERE t.id = $1 AND c.organization_id = $2
    `, [ticketId, organizationId]);

    if (ticketResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Ticket not found or access denied'
      });
    }

    const ticket = ticketResult.rows[0];

    res.json({
      success: true,
      data: {
        ticket: {
          id: ticket.ticket_id,
          ticketNumber: ticket.ticket_number,
          purchasePrice: parseFloat(ticket.purchase_price),
          status: ticket.ticket_status,
          purchasedAt: ticket.purchased_at,

          user: {
            id: ticket.user_id,
            firstName: ticket.first_name,
            lastName: ticket.last_name,
            email: ticket.email,
            phone: ticket.phone,
            dateOfBirth: ticket.date_of_birth
          },

          competition: {
            id: ticket.competition_id,
            title: ticket.competition_title,
            titleAr: ticket.competition_title_ar,
            prizeTitle: ticket.prize_title,
            prizeTitleAr: ticket.prize_title_ar
          },

          transaction: ticket.transaction_id ? {
            id: ticket.transaction_id,
            amount: parseFloat(ticket.transaction_amount),
            status: ticket.transaction_status,
            paymentMethod: ticket.payment_method,
            paymentProvider: ticket.payment_provider,
            providerTransactionId: ticket.payment_reference,
            createdAt: ticket.transaction_created_at,
            description: ticket.transaction_description
          } : null
        }
      }
    });
  } catch (error) {
    console.error('Get organization ticket details error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Mark ticket as winner
// @route   POST /api/v1/org/competitions/tickets/:ticketId/mark-winner
// @access  Private (Organization)
export const markTicketAsWinner = async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const organizationId = req.user.organizationId;
    const { ticketId } = req.params;
    const isSiteAdmin = req.user.isSiteAdmin || req.user.role === 'site_admin';

    // Get ticket details with competition info
    let ticketQuery, ticketParams;
    
    if (isSiteAdmin) {
      // Site admins can access any ticket
      ticketQuery = `
        SELECT
          t.id as ticket_id,
          t.ticket_number,
          t.purchase_price,
          t.status as ticket_status,
          t.purchased_at,
          t.competition_id,

          -- User information
          u.id as user_id,
          u.first_name,
          u.last_name,
          u.email,
          u.phone,

          -- Competition information
          c.id as competition_id,
          c.title as competition_title,
          c.title_ar as competition_title_ar,
          c.prize_title,
          c.prize_title_ar,
          c.prize_value,
          c.status as competition_status,
          c.draw_date,
          c.organization_id,

          -- Organization information
          o.name as organization_name,
          o.email as organization_email,
          o.phone as organization_phone

        FROM tickets t
        LEFT JOIN users u ON t.user_id = u.id
        LEFT JOIN competitions c ON t.competition_id = c.id
        LEFT JOIN organizations o ON c.organization_id = o.id
        WHERE t.id = $1
      `;
      ticketParams = [ticketId];
    } else {
      // Organization users can only access their organization's tickets
      ticketQuery = `
        SELECT
          t.id as ticket_id,
          t.ticket_number,
          t.purchase_price,
          t.status as ticket_status,
          t.purchased_at,
          t.competition_id,

          -- User information
          u.id as user_id,
          u.first_name,
          u.last_name,
          u.email,
          u.phone,

          -- Competition information
          c.id as competition_id,
          c.title as competition_title,
          c.title_ar as competition_title_ar,
          c.prize_title,
          c.prize_title_ar,
          c.prize_value,
          c.status as competition_status,
          c.draw_date,
          c.organization_id,

          -- Organization information
          o.name as organization_name,
          o.email as organization_email,
          o.phone as organization_phone

        FROM tickets t
        LEFT JOIN users u ON t.user_id = u.id
        LEFT JOIN competitions c ON t.competition_id = c.id
        LEFT JOIN organizations o ON c.organization_id = o.id
        WHERE t.id = $1 AND c.organization_id = $2
      `;
      ticketParams = [ticketId, organizationId];
    }
    
    const ticketResult = await client.query(ticketQuery, ticketParams);

    if (ticketResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        error: 'Ticket not found or access denied'
      });
    }

    const ticket = ticketResult.rows[0];

    // Check if ticket is eligible to be marked as winner
    if (ticket.ticket_status !== 'purchased') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: 'Only purchased tickets can be marked as winners'
      });
    }

    // Check if competition already has a winner
    const existingWinnerResult = await client.query(`
      SELECT id FROM competition_draws WHERE competition_id = $1
    `, [ticket.competition_id]);

    if (existingWinnerResult.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: 'This competition already has a winner'
      });
    }

    // Update ticket status to 'winner'
    await client.query(`
      UPDATE tickets SET status = 'winner' WHERE id = $1
    `, [ticketId]);

    // Get competition stats
    const statsResult = await client.query(`
      SELECT
        COUNT(*) as total_tickets,
        COUNT(DISTINCT user_id) as total_participants,
        SUM(purchase_price) as total_revenue
      FROM tickets
      WHERE competition_id = $1
    `, [ticket.competition_id]);

    const stats = statsResult.rows[0];

    // Create winner record
    await client.query(`
      INSERT INTO competition_draws (
        competition_id, winner_user_id, winner_ticket_id, total_participants, total_tickets, total_revenue, draw_algorithm, conducted_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
    `, [
      ticket.competition_id,
      ticket.user_id,
      ticket.ticket_id,
      stats.total_participants,
      stats.total_tickets,
      stats.total_revenue,
      'manual'
    ]);

    // Create winner record in winners table for public display
    const { v4: uuidv4 } = await import('uuid');
    await client.query(`
      INSERT INTO winners (id, user_id, competition_id, ticket_id, created_at)
      VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
    `, [uuidv4(), ticket.user_id, ticket.competition_id, ticket.ticket_id]);

    // Update competition with winner information
    await client.query(`
      UPDATE competitions
      SET
        winner_user_id = $1,
        winning_ticket_id = $2,
        draw_conducted_at = CURRENT_TIMESTAMP,
        status = CASE
          WHEN status = 'active' THEN 'completed'
          ELSE status
        END
      WHERE id = $3
    `, [ticket.user_id, ticketId, ticket.competition_id]);

    await client.query('COMMIT');

    // Send winner notification email
    try {
      const emailData = {
        name: `${ticket.first_name} ${ticket.last_name}`,
        ticketNumber: ticket.ticket_number,
        competitionTitle: ticket.competition_title,
        prizeTitle: ticket.prize_title,
        prizeValue: ticket.prize_value,
        winDate: new Date().toLocaleDateString('en-US'),
        organizationEmail: ticket.organization_email,
        organizationPhone: ticket.organization_phone
      };

      // Send winner notification in both languages (bilingual email)
      console.log(`Sending winner notification to ${ticket.email}`);
      await sendEmail({
        to: ticket.email,
        template: 'winnerNotification',
        data: emailData,
        language: 'bilingual',
        organizationId: ticket.organization_id
      });
      console.log(`Winner notification sent successfully to ${ticket.email}`);

      console.log(`Both winner notification emails sent to ${ticket.email}`);
    } catch (emailError) {
      console.error('Failed to send winner notification email:', emailError);
      // Don't fail the whole operation if email fails
    }

    res.json({
      success: true,
      message: 'Ticket marked as winner successfully',
      data: {
        ticketNumber: ticket.ticket_number,
        winnerName: `${ticket.first_name} ${ticket.last_name}`,
        prizeValue: ticket.prize_value
      }
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Mark ticket as winner error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  } finally {
    client.release();
  }
};

// @desc    Send ticket details via email
// @route   POST /api/v1/org/competitions/tickets/:ticketId/send-email
// @access  Private (Organization)
export const sendTicketEmail = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const { ticketId } = req.params;

    // Get detailed ticket information
    const ticketResult = await query(`
      SELECT
        t.id as ticket_id,
        t.ticket_number,
        t.purchase_price,
        t.status as ticket_status,
        t.purchased_at,

        -- User information
        u.id as user_id,
        u.first_name,
        u.last_name,
        u.email,

        -- Competition information
        c.title as competition_title,
        c.title_ar as competition_title_ar,
        c.prize_title,
        c.prize_title_ar,
        c.draw_date,

        -- Transaction information
        tr.payment_reference,
        tr.payment_method

      FROM tickets t
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN competitions c ON t.competition_id = c.id
      LEFT JOIN transactions tr ON t.transaction_id = tr.id
      WHERE t.id = $1 AND c.organization_id = $2
    `, [ticketId, organizationId]);

    if (ticketResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Ticket not found or access denied'
      });
    }

    const ticket = ticketResult.rows[0];

    // Send email with ticket details
    const emailData = {
      name: `${ticket.first_name} ${ticket.last_name}`,
      ticketNumber: ticket.ticket_number,
      status: ticket.ticket_status,
      competitionTitle: ticket.competition_title,
      prizeTitle: ticket.prize_title,
      price: ticket.purchase_price,
      purchaseDate: new Date(ticket.purchased_at).toLocaleDateString('en-US'),
      drawDate: new Date(ticket.draw_date).toLocaleDateString('en-US'),
      transactionId: ticket.payment_reference,
      paymentMethod: ticket.payment_method
    };

    await sendEmail({
      to: ticket.email,
      template: 'ticketDetails',
      data: emailData,
      language: 'bilingual',
      organizationId: ticket.organization_id
    });

    res.json({
      success: true,
      message: 'Ticket details sent successfully',
      data: {
        sentTo: ticket.email,
        ticketNumber: ticket.ticket_number
      }
    });

  } catch (error) {
    console.error('Send ticket email error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  }
};

// @desc    Process ticket refund
// @route   POST /api/v1/org/competitions/tickets/:ticketId/refund
// @access  Private (Organization)
export const processTicketRefund = async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const organizationId = req.user.organizationId;
    const { ticketId } = req.params;

    // Get ticket details
    const ticketResult = await client.query(`
      SELECT
        t.id as ticket_id,
        t.ticket_number,
        t.purchase_price,
        t.status as ticket_status,
        t.purchased_at,
        t.competition_id,
        t.user_id,

        -- User information
        u.first_name,
        u.last_name,
        u.email,

        -- Competition information
        c.title as competition_title,
        c.status as competition_status,
        c.sequence_number,
        c.max_tickets

      FROM tickets t
      LEFT JOIN users u ON t.user_id = u.id
      LEFT JOIN competitions c ON t.competition_id = c.id
      WHERE t.id = $1 AND c.organization_id = $2
    `, [ticketId, organizationId]);

    if (ticketResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        error: 'Ticket not found or access denied'
      });
    }

    const ticket = ticketResult.rows[0];

    // Check if ticket can be refunded
    if (ticket.ticket_status !== 'purchased') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: 'Only purchased tickets can be refunded'
      });
    }

    // Check if competition allows refunds (not completed or cancelled)
    if (['completed', 'cancelled'].includes(ticket.competition_status)) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: 'Cannot refund tickets for completed or cancelled competitions'
      });
    }

    // Mark original ticket as refunded
    await client.query(`
      UPDATE tickets SET status = 'refunded' WHERE id = $1
    `, [ticketId]);

    // Get next ticket number for the competition
    const nextTicketResult = await client.query(`
      SELECT COALESCE(MAX(CAST(SPLIT_PART(ticket_number, '-', 2) AS INTEGER)), 0) + 1 as next_number
      FROM tickets
      WHERE competition_id = $1 AND status != 'refunded'
    `, [ticket.competition_id]);

    const nextTicketNumber = nextTicketResult.rows[0].next_number;
    const formattedTicketNumber = `${String(ticket.sequence_number).padStart(4, '0')}-${String(nextTicketNumber).padStart(6, '0')}`;

    // Create new ticket with next sequential number
    const newTicketResult = await client.query(`
      INSERT INTO tickets (
        competition_id, user_id, ticket_number, purchase_price, status, purchased_at
      ) VALUES ($1, $2, $3, $4, 'purchased', CURRENT_TIMESTAMP)
      RETURNING id, ticket_number
    `, [
      ticket.competition_id,
      ticket.user_id,
      formattedTicketNumber,
      ticket.purchase_price
    ]);

    // Create refund transaction record
    await client.query(`
      INSERT INTO transactions (
        id, user_id, organization_id, competition_id, ticket_id, type, amount, currency,
        status, description, payment_reference, processed_at, created_at
      ) VALUES (
        gen_random_uuid(), $1, $2, $3, $4, 'refund', $5, 'JOD',
        'completed', $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
      )
    `, [
      ticket.user_id,
      organizationId,
      ticket.competition_id,
      ticketId,
      ticket.purchase_price,
      `Refund for ticket ${ticket.ticket_number}, new ticket ${formattedTicketNumber} issued`,
      `REF-${Date.now()}-${ticketId.slice(0, 8)}`
    ]);

    await client.query('COMMIT');

    // Send refund confirmation email
    try {
      const emailData = {
        name: `${ticket.first_name} ${ticket.last_name}`,
        originalTicketNumber: ticket.ticket_number,
        newTicketNumber: formattedTicketNumber,
        refundAmount: ticket.purchase_price,
        refundDate: new Date().toLocaleDateString('en-US')
      };

      await sendEmail({
        to: ticket.email,
        template: 'refundConfirmation',
        data: emailData,
        language: 'ar',
        organizationId: ticket.organization_id
      });

      console.log(`Refund confirmation email sent to ${ticket.email}`);
    } catch (emailError) {
      console.error('Failed to send refund confirmation email:', emailError);
    }

    res.json({
      success: true,
      message: 'Ticket refund processed successfully',
      data: {
        originalTicket: ticket.ticket_number,
        newTicket: formattedTicketNumber,
        refundAmount: ticket.purchase_price,
        newTicketId: newTicketResult.rows[0].id
      }
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Process ticket refund error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  } finally {
    client.release();
  }
};

// Cancel competition with mandatory reason and automatic refunds
export const cancelCompetition = async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  const organizationId = req.user.organizationId;
  const userId = req.user.id;

  // Validate required fields
  if (!reason || reason.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Cancellation reason is required'
    });
  }

  if (reason.trim().length < 10) {
    return res.status(400).json({
      success: false,
      error: 'Cancellation reason must be at least 10 characters long'
    });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Get competition details
    const competitionResult = await client.query(`
      SELECT c.*, COUNT(t.id) as ticket_count
      FROM competitions c
      LEFT JOIN tickets t ON c.id = t.competition_id AND t.status = 'purchased'
      WHERE c.id = $1 AND c.organization_id = $2
      GROUP BY c.id
    `, [id, organizationId]);

    if (competitionResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        error: 'Competition not found'
      });
    }

    const competition = competitionResult.rows[0];

    // Check if competition can be cancelled
    if (competition.status === 'cancelled') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: 'Competition is already cancelled'
      });
    }

    if (competition.status === 'completed') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: 'Cannot cancel completed competition'
      });
    }

    // Update competition status to cancelled
    await client.query(`
      UPDATE competitions
      SET status = 'cancelled',
          cancellation_reason = $1,
          cancelled_at = CURRENT_TIMESTAMP,
          cancelled_by = $2
      WHERE id = $3
    `, [reason.trim(), userId, id]);

    // Get all purchased tickets for refund processing
    const ticketsResult = await client.query(`
      SELECT t.*, u.email, u.first_name, u.last_name, o.email as organization_email, o.phone as organization_phone
      FROM tickets t
      JOIN users u ON t.user_id = u.id
      JOIN organizations o ON o.id = $2
      WHERE t.competition_id = $1 AND t.status = 'purchased'
    `, [id, organizationId]);

    let totalRefundAmount = 0;
    let refundedTicketsCount = 0;

    // Process refunds for all purchased tickets
    for (const ticket of ticketsResult.rows) {
      // Update ticket status to refunded
      await client.query(`
        UPDATE tickets
        SET status = 'refunded'
        WHERE id = $1
      `, [ticket.id]);

      // Create refund transaction record
      await client.query(`
        INSERT INTO transactions (
          id, user_id, organization_id, competition_id, ticket_id, type, amount, currency,
          status, description, payment_reference, processed_at, created_at
        ) VALUES (
          gen_random_uuid(), $1, $2, $3, $4, 'refund', $5, 'JOD',
          'completed', $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        )
      `, [
        ticket.user_id,
        organizationId,
        id,
        ticket.id,
        ticket.purchase_price,
        `Automatic refund due to competition cancellation: ${reason.trim()}`,
        `CANCEL-${Date.now()}-${ticket.id.slice(0, 8)}`
      ]);

      totalRefundAmount += parseFloat(ticket.purchase_price);
      refundedTicketsCount++;

      // Send cancellation notification email to each customer
      try {
        const emailData = {
          name: `${ticket.first_name} ${ticket.last_name}`,
          ticketNumber: ticket.ticket_number,
          competitionTitle: competition.title,
          refundAmount: ticket.purchase_price,
          purchaseDate: new Date(ticket.purchased_at).toLocaleDateString('en-US'),
          refundDate: new Date().toLocaleDateString('en-US'),
          cancellationReason: reason.trim(),
          organizationEmail: ticket.organization_email,
          organizationPhone: ticket.organization_phone
        };

        // Send bilingual cancellation notification
        await sendEmail({
          to: ticket.email,
          template: 'competitionCancellation',
          data: emailData,
          language: 'bilingual',
          organizationId: competition.organization_id
        });

        console.log(`Cancellation notification emails sent to ${ticket.email}`);
      } catch (emailError) {
        console.error(`Failed to send cancellation email to ${ticket.email}:`, emailError);
        // Don't fail the whole operation if email fails
      }
    }

    await client.query('COMMIT');

    console.log(`Competition ${id} cancelled by user ${userId}. Reason: ${reason.trim()}`);
    console.log(`Processed ${refundedTicketsCount} refunds totaling ${totalRefundAmount} JOD`);

    res.json({
      success: true,
      message: 'Competition cancelled successfully',
      data: {
        competitionId: id,
        cancellationReason: reason.trim(),
        refundedTickets: refundedTicketsCount,
        totalRefundAmount: totalRefundAmount,
        cancelledAt: new Date().toISOString()
      }
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Cancel competition error:', error);
    res.status(500).json({
      success: false,
      error: 'Server error',
      details: error.message
    });
  } finally {
    client.release();
  }
};

// @desc    Get competitions with images
// @route   GET /api/v1/competitions/with-images
// @access  Public
export const getCompetitionsWithImages = async (req, res) => {
  try {
    const result = await query(`
      SELECT
        id,
        title,
        title_ar,
        description,
        description_ar,
        prize_title,
        prize_title_ar,
        prize_value,
        ticket_price,
        max_tickets,
        sold_tickets,
        status,
        start_date,
        end_date,
        draw_date,
        image_path,
        prize_images,
        created_at
      FROM competitions
      WHERE status = 'active'
        AND (image_path IS NOT NULL OR prize_images IS NOT NULL)
      ORDER BY draw_date ASC
      LIMIT 20
    `);

    const competitions = result.rows.map(row => ({
      id: row.id,
      title: row.title,
      titleAr: row.title_ar,
      description: row.description,
      descriptionAr: row.description_ar,
      prizeTitle: row.prize_title,
      prizeTitleAr: row.prize_title_ar,
      prizeValue: parseFloat(row.prize_value),
      ticketPrice: parseFloat(row.ticket_price),
      maxTickets: row.max_tickets,
      soldTickets: row.sold_tickets,
      remainingTickets: row.max_tickets - row.sold_tickets,
      status: row.status,
      startDate: row.start_date,
      endDate: row.end_date,
      drawDate: row.draw_date,
      imagePath: row.image_path,
      prizeImages: row.prize_images,
      createdAt: row.created_at
    }));

    res.status(200).json({
      success: true,
      count: competitions.length,
      data: competitions
    });

  } catch (error) {
    console.error('Error fetching competitions with images:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch competitions with images',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};
