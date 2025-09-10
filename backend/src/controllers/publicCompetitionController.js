import { query } from '../config/postgres.js';
import { getFullImageUrl, processImageUrls } from '../utils/imageUtils.js';
import { t } from '../lib/i18n/index.js';

// @desc    Get active competitions for public display
// @route   GET /api/v1/public/competitions
// @access  Public
export const getActiveCompetitions = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      sortBy = 'draw_date',
      sortOrder = 'asc',
      status = 'active', // Default to active
      category = null,
      organization = null,
      competitionType = null,
      minPrice = null,
      maxPrice = null,
      dateFrom = null,
      dateTo = null
    } = req.query;

    const offset = (page - 1) * limit;

    // Build WHERE conditions
    let whereConditions = [];
    let queryParams = [];
    let paramIndex = 1;

    if (status === 'live') {
      whereConditions.push(`c.status = 'live'`);
    } else {
      whereConditions.push(`c.status = 'active'`);
      whereConditions.push(`c.draw_date > CURRENT_TIMESTAMP`);
    }

    // Category filter
    if (category) {
      whereConditions.push(`c.metadata->>'category' = $${paramIndex}`);
      queryParams.push(category);
      paramIndex++;
    }

    // Organization filter - support both ID and name
    if (organization) {
      // Check if organization is a UUID (ID) or name
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(organization);

      if (isUUID) {
        whereConditions.push(`c.organization_id = $${paramIndex}`);
        queryParams.push(organization);
      } else {
        whereConditions.push(`o.name ILIKE $${paramIndex}`);
        queryParams.push(`%${organization}%`);
      }
      paramIndex++;
    }

    // Competition type filter
    if (competitionType) {
      whereConditions.push(`c.competition_type = $${paramIndex}`);
      queryParams.push(competitionType);
      paramIndex++;
    }

    // Price range filters
    if (minPrice) {
      whereConditions.push(`c.prize_value >= $${paramIndex}`);
      queryParams.push(parseFloat(minPrice));
      paramIndex++;
    }

    if (maxPrice) {
      whereConditions.push(`c.prize_value <= $${paramIndex}`);
      queryParams.push(parseFloat(maxPrice));
      paramIndex++;
    }

    // Date range filters
    if (dateFrom) {
      whereConditions.push(`c.draw_date >= $${paramIndex}`);
      queryParams.push(dateFrom);
      paramIndex++;
    }

    if (dateTo) {
      whereConditions.push(`c.draw_date <= $${paramIndex}`);
      queryParams.push(dateTo);
      paramIndex++;
    }

    // Add pagination parameters
    queryParams.push(limit, offset);
    const limitParam = `$${paramIndex}`;
    const offsetParam = `$${paramIndex + 1}`;

    // Validate sortBy and sortOrder to prevent SQL injection
    const allowedSortFields = ['draw_date', 'created_at', 'title', 'ticket_price', 'prize_value', 'sold_tickets'];
    const validSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'draw_date';
    const validSortOrder = ['asc', 'desc'].includes(sortOrder?.toLowerCase()) ? sortOrder.toLowerCase() : 'asc';
    
    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
    const orderClause = `ORDER BY c.${validSortBy} ${validSortOrder.toUpperCase()}`;
    
    console.log('🔍 SQL Query Debug:', {
      whereConditions,
      queryParams,
      competitionType,
      whereClause,
      sortBy: validSortBy,
      sortOrder: validSortOrder
    });

    const result = await query(`
      SELECT
        c.id,
        c.title,
        c.title_ar,
        c.description,
        c.description_ar,
        c.prize_title,
        c.prize_title_ar,
        c.prize_description,
        c.prize_description_ar,
        c.prize_value,
        c.prize_images,
        c.prize_documents,
        c.ticket_price,
        c.max_tickets,
        c.sold_tickets,
        c.min_tickets,
        c.status,
        c.competition_type,
        c.start_date,
        c.end_date,
        c.draw_date,
        c.terms_conditions,
        c.youtube_stream_url,
        c.created_at,
        c.metadata,
        w.user_id as winner_user_id,
        o.name as organization_name,
        o.name_ar as organization_name_ar,
        o.logo_url as organization_logo,
        o.description as organization_description,
        o.description_ar as organization_description_ar,
        COUNT(*) OVER() as total_count
      FROM competitions c
      JOIN organizations o ON c.organization_id = o.id
      LEFT JOIN winners w ON c.id = w.competition_id
      ${whereClause}
      ${orderClause}
      LIMIT ${limitParam} OFFSET ${offsetParam}
    `, queryParams);

    const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
    const totalPages = Math.ceil(totalCount / limit);

    const competitions = result.rows.map(row => {
      // Parse prize_images JSON if it's a string
      let parsedPrizeImages = row.prize_images;
      if (typeof row.prize_images === 'string') {
        try {
          parsedPrizeImages = JSON.parse(row.prize_images);
        } catch (error) {
          console.error('Error parsing prize_images JSON:', error);
          parsedPrizeImages = null;
        }
      }

      // Parse prize_documents JSON if it's a string
      let parsedPrizeDocuments = row.prize_documents;
      if (typeof row.prize_documents === 'string') {
        try {
          parsedPrizeDocuments = JSON.parse(row.prize_documents);
        } catch (error) {
          console.error('Error parsing prize_documents JSON:', error);
          parsedPrizeDocuments = null;
        }
      }

      // 🖼️ LOG: Полные пути изображений для розыгрыша
      console.log(`🖼️ [COMPETITION ${row.id}] "${row.title}" - Prize Images:`);
      if (Array.isArray(parsedPrizeImages) && parsedPrizeImages.length > 0) {
        parsedPrizeImages.forEach((imageData, index) => {
          if (typeof imageData === 'string') {
            console.log(`   📸 Image ${index + 1} (string): ${imageData}`);
          } else if (typeof imageData === 'object' && imageData !== null) {
            console.log(`   📸 Image ${index + 1} (object):`);
            console.log(`      - Original: ${imageData.original || 'N/A'}`);
            console.log(`      - Large: ${imageData.large || 'N/A'}`);
            console.log(`      - Medium: ${imageData.medium || 'N/A'}`);
            console.log(`      - Small: ${imageData.small || 'N/A'}`);
            console.log(`      - Thumb: ${imageData.thumb || 'N/A'}`);
            console.log(`      - URL: ${imageData.url || 'N/A'}`);
            console.log(`      - Type: ${imageData.type || 'N/A'}`);
          } else {
            console.log(`   📸 Image ${index + 1}: ${imageData} (type: ${typeof imageData})`);
          }
        });
      } else {
        console.log(`   ❌ No images found or invalid format`);
      }

      // Transform prizeImages array to expected frontend format
      let formattedPrizeImages = null;
      if (Array.isArray(parsedPrizeImages) && parsedPrizeImages.length > 0) {
        formattedPrizeImages = {
          images: parsedPrizeImages.map((imageData, index) => {
            // Handle both string paths and object with size variants
            if (typeof imageData === 'string') {
              // Determine file type from extension
              const extension = imageData.toLowerCase().split('.').pop();
              const isVideo = ['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(extension);
              
              return {
                url: getFullImageUrl(imageData),
                alt: `${row.prize_title || 'Prize'} - ${isVideo ? 'Video' : 'Image'} ${index + 1}`,
                thumbnail: getFullImageUrl(imageData),
                type: isVideo ? 'video' : 'image',
                mimeType: isVideo ? `video/${extension === 'mov' ? 'quicktime' : extension}` : `image/${extension === 'jpg' ? 'jpeg' : extension}`
              };
            } else if (typeof imageData === 'object' && imageData !== null) {
              // Handle object format (from new upload system)
              const isVideo = imageData.type === 'video' || (imageData.mimeType && imageData.mimeType.startsWith('video/'));
              
              // Process the image URLs to get full URLs
              const processedImage = processImageUrls(imageData);
              const urls = processedImage.urls || processedImage;
              
              return {
                ...processedImage, // Keep all processed properties with full URLs
                url: urls.original || urls.large || urls.medium || processedImage.url,
                alt: `${row.prize_title || 'Prize'} - ${isVideo ? 'Video' : 'Image'} ${index + 1}`,
                thumbnail: urls.thumb || urls.small || urls.medium || processedImage.thumbnail,
                type: imageData.type || (isVideo ? 'video' : 'image'),
                mimeType: imageData.mimeType
              };
            }
            return null;
          }).filter(Boolean),
          featured_image: getFullImageUrl(parsedPrizeImages[0]?.urls?.original || parsedPrizeImages[0]?.original || parsedPrizeImages[0]?.urls?.large || parsedPrizeImages[0]?.large || parsedPrizeImages[0]?.urls?.medium || parsedPrizeImages[0]?.medium || parsedPrizeImages[0]),
          featured_thumbnail: getFullImageUrl(parsedPrizeImages[0]?.urls?.thumb || parsedPrizeImages[0]?.thumb || parsedPrizeImages[0]?.urls?.small || parsedPrizeImages[0]?.small || parsedPrizeImages[0]?.urls?.medium || parsedPrizeImages[0]?.medium || parsedPrizeImages[0])
        };
      }

      // Transform prizeDocuments array to expected frontend format
      let formattedPrizeDocuments = null;
      if (Array.isArray(parsedPrizeDocuments) && parsedPrizeDocuments.length > 0) {
        formattedPrizeDocuments = {
          documents: parsedPrizeDocuments.map((docData, index) => ({
            id: docData.id,
            filename: docData.filename,
            originalName: docData.originalName,
            url: `/uploads/documents/${docData.filename}`,
            downloadUrl: `/api/v1/media/download/${docData.id}`,
            type: 'document'
          })),
          count: parsedPrizeDocuments.length
        };
      }

      console.log('📄 Prize Documents:', {
        found: parsedPrizeDocuments ? parsedPrizeDocuments.length : 0,
        formatted: formattedPrizeDocuments ? formattedPrizeDocuments.documents.length : 0
      });

      // Determine actual status based on draw_date and winner
      let actualStatus = row.status;
      const now = new Date();
      const drawDate = new Date(row.draw_date);

      // If draw_date has passed and no winner, it should be 'live'
      if (drawDate <= now && !row.winner_user_id && row.status === 'active') {
        actualStatus = 'live';
      }

      return {
        id: row.id,
        title: row.title,
        titleAr: row.title_ar,
        description: row.description,
        descriptionAr: row.description_ar,
        prizeTitle: row.prize_title,
        prizeTitleAr: row.prize_title_ar,
        prizeDescription: row.prize_description,
        prizeDescriptionAr: row.prize_description_ar,
        prizeValue: parseFloat(row.prize_value),
        prizeImages: formattedPrizeImages,
        prizeDocuments: formattedPrizeDocuments,
        ticketPrice: parseFloat(row.ticket_price),
        maxTickets: row.max_tickets,
        soldTickets: row.sold_tickets,
        minTickets: row.min_tickets,
        status: actualStatus,
        competition_type: row.competition_type,
        startDate: row.start_date,
        endDate: row.end_date,
        drawDate: row.draw_date,
        winnerId: row.winner_user_id,
        metadata: row.metadata,
        createdAt: row.created_at,
        organization: {
          name: row.organization_name,
          nameAr: row.organization_name_ar,
          logo: row.organization_logo,
          description: row.organization_description,
          descriptionAr: row.organization_description_ar
        },
        remainingTickets: row.max_tickets - row.sold_tickets,
        completionPercentage: Math.round((row.sold_tickets / row.max_tickets) * 100),
        daysRemaining: Math.ceil((new Date(row.end_date) - new Date()) / (1000 * 60 * 60 * 24)),
        youtubeStreamUrl: row.youtube_stream_url
      };
    });

    const response = {
      success: true,
      data: {
        competitions,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalCount,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      }
    };
    
    res.json(response);
  } catch (error) {
    console.error('Get active opportunities error:', error);
    res.status(500).json({
      success: false,
      error: t(req, 'common.server_error')
    });
  }
};

// @desc    Get single competition details for public display
// @route   GET /api/v1/public/competitions/:id
// @access  Public
export const getPublicCompetition = async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`🔍 Getting public competition: ${id}`);

    const result = await query(`
      SELECT
        c.*,
        o.name as organization_name,
        o.name_ar as organization_name_ar,
        o.logo_url as organization_logo,
        o.description as organization_description,
        o.description_ar as organization_description_ar
      FROM competitions c
      JOIN organizations o ON c.organization_id = o.id
      WHERE c.id = $1 AND c.status IN ('active', 'completed', 'live', 'under_draw')
    `, [id]);
    
    console.log(`📊 Query result rows: ${result.rows.length}`);
    if (result.rows.length > 0) {
      console.log(`✅ Found competition: ${result.rows[0].title} (status: ${result.rows[0].status})`);
    }

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: t(req, 'competition.competition_not_found_or_inactive')
      });
    }

    const competition = result.rows[0];

    // Parse prize_images JSON if it's a string
    let parsedPrizeImages = competition.prize_images;
    if (typeof competition.prize_images === 'string') {
      try {
        parsedPrizeImages = JSON.parse(competition.prize_images);
      } catch (error) {
        console.error('Error parsing prize_images JSON:', error);
        parsedPrizeImages = null;
      }
    }

    // Parse prize_documents JSON if it's a string
    let parsedPrizeDocuments = competition.prize_documents;
    if (typeof competition.prize_documents === 'string') {
      try {
        parsedPrizeDocuments = JSON.parse(competition.prize_documents);
      } catch (error) {
        console.error('Error parsing prize_documents JSON:', error);
        parsedPrizeDocuments = null;
      }
    }

    // 🖼️ LOG: Полные пути изображений для отдельного розыгрыша
    console.log(`🖼️ [SINGLE COMPETITION ${competition.id}] "${competition.title}" - Prize Images:`);
    if (Array.isArray(parsedPrizeImages) && parsedPrizeImages.length > 0) {
      parsedPrizeImages.forEach((imageData, index) => {
        if (typeof imageData === 'string') {
          console.log(`   📸 Image ${index + 1} (string): ${imageData}`);
        } else if (typeof imageData === 'object' && imageData !== null) {
          console.log(`   📸 Image ${index + 1} (object):`);
          console.log(`      - Original: ${imageData.original || 'N/A'}`);
          console.log(`      - Large: ${imageData.large || 'N/A'}`);
          console.log(`      - Medium: ${imageData.medium || 'N/A'}`);
          console.log(`      - Small: ${imageData.small || 'N/A'}`);
          console.log(`      - Thumb: ${imageData.thumb || 'N/A'}`);
          console.log(`      - URL: ${imageData.url || 'N/A'}`);
          console.log(`      - Type: ${imageData.type || 'N/A'}`);
        }
      });
    } else {
      console.log(`   ❌ No images found or invalid format`);
    }

    // Transform prizeImages array to expected frontend format
    let formattedPrizeImages = null;
    if (Array.isArray(parsedPrizeImages) && parsedPrizeImages.length > 0) {
      formattedPrizeImages = {
        images: parsedPrizeImages.map((imageData, index) => {
          // Handle both string paths and object with size variants
          if (typeof imageData === 'string') {
            // Determine file type from extension
            const extension = imageData.toLowerCase().split('.').pop();
            const isVideo = ['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(extension);
            
            return {
              url: getFullImageUrl(imageData),
              alt: `${competition.prize_title || 'Prize'} - ${isVideo ? 'Video' : 'Image'} ${index + 1}`,
              thumbnail: getFullImageUrl(imageData),
              type: isVideo ? 'video' : 'image',
              mimeType: isVideo ? `video/${extension === 'mov' ? 'quicktime' : extension}` : `image/${extension === 'jpg' ? 'jpeg' : extension}`
            };
          } else if (typeof imageData === 'object' && imageData !== null) {
            // Handle object format (from new upload system)
            const isVideo = imageData.type === 'video' || (imageData.mimeType && imageData.mimeType.startsWith('video/'));
            
            // Check if urls are nested under 'urls' property
            const processedImage = processImageUrls(imageData);
            const urls = processedImage.urls || processedImage;
            
            return {
              ...processedImage, // Keep all processed properties with full URLs
              url: urls.original || urls.large || urls.medium || processedImage.url,
              alt: `${competition.prize_title || 'Prize'} - ${isVideo ? 'Video' : 'Image'} ${index + 1}`,
              thumbnail: urls.thumb || urls.small || urls.medium || processedImage.thumbnail,
              type: imageData.type || (isVideo ? 'video' : 'image'),
              mimeType: imageData.mimeType
            };
          }
          return null;
        }).filter(Boolean),
        featured_image: getFullImageUrl(parsedPrizeImages[0]?.urls?.original || parsedPrizeImages[0]?.original || parsedPrizeImages[0]?.urls?.large || parsedPrizeImages[0]?.large || parsedPrizeImages[0]?.urls?.medium || parsedPrizeImages[0]?.medium || parsedPrizeImages[0]),
        featured_thumbnail: getFullImageUrl(parsedPrizeImages[0]?.urls?.thumb || parsedPrizeImages[0]?.thumb || parsedPrizeImages[0]?.urls?.small || parsedPrizeImages[0]?.small || parsedPrizeImages[0]?.urls?.medium || parsedPrizeImages[0]?.medium || parsedPrizeImages[0])
      };
    }

    // Determine actual status based on draw_date and winner
    let actualStatus = competition.status;
    const now = new Date();
    const drawDate = new Date(competition.draw_date);

    // If draw_date has passed and no winner, it should be 'live'
    if (drawDate <= now && !competition.winner_user_id && competition.status === 'active') {
      actualStatus = 'live';
    }



    res.json({
      success: true,
      data: {
        id: competition.id,
        title: competition.title,
        titleAr: competition.title_ar,
        description: competition.description,
        descriptionAr: competition.description_ar,
        prizeTitle: competition.prize_title,
        prizeTitleAr: competition.prize_title_ar,
        prizeDescription: competition.prize_description,
        prizeDescriptionAr: competition.prize_description_ar,
        prizeValue: parseFloat(competition.prize_value),
        prizeImages: formattedPrizeImages,
        ticketPrice: parseFloat(competition.ticket_price),
        maxTickets: competition.max_tickets,
        soldTickets: competition.sold_tickets,
        minTickets: competition.min_tickets,
        status: actualStatus,
        startDate: competition.start_date,
        endDate: competition.end_date,
        drawDate: competition.draw_date,
        winnerId: competition.winner_user_id,
        metadata: competition.metadata,
        createdAt: competition.created_at,
        organization: {
          name: competition.organization_name,
          nameAr: competition.organization_name_ar,
          logo: competition.organization_logo,
          description: competition.organization_description,
          descriptionAr: competition.organization_description_ar
        },
        remainingTickets: competition.max_tickets - competition.sold_tickets,
        completionPercentage: Math.round((competition.sold_tickets / competition.max_tickets) * 100),
        daysRemaining: Math.ceil((new Date(competition.end_date) - new Date()) / (1000 * 60 * 60 * 24)),
        youtubeStreamUrl: competition.youtube_stream_url,
        streamDateTime: competition.stream_date_time
      }
    });

  } catch (error) {
    console.error('Get public competition error:', error);
    res.status(500).json({
      success: false,
      error: t(req, 'common.server_error')
    });
  }
};

// Get completed competitions with winners
export const getCompletedCompetitions = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const sortBy = req.query.sortBy || 'draw_date';
    const sortOrder = req.query.sortOrder || 'desc';
    const offset = (page - 1) * limit;

    console.log('📊 Getting completed competitions:', { page, limit, sortBy, sortOrder });

    // Get completed competitions with winner information
    const result = await query(`
      SELECT
        c.*,
        o.name as organization_name,
        o.logo_url as organization_logo,
        o.description as organization_description,
        u.first_name as winner_first_name,
        u.last_name as winner_last_name,
        t.ticket_number as winning_ticket_number
      FROM competitions c
      LEFT JOIN organizations o ON c.organization_id = o.id
      LEFT JOIN tickets t ON c.winning_ticket_id = t.id
      LEFT JOIN users u ON t.user_id = u.id
      WHERE c.status = 'completed'
        AND c.winning_ticket_id IS NOT NULL
      ORDER BY ${sortBy} ${sortOrder.toUpperCase()}
      LIMIT $1 OFFSET $2
    `, [limit, offset]);

    // Get total count for pagination
    const countResult = await query(`
      SELECT COUNT(*) as total
      FROM competitions c
      WHERE c.status = 'completed'
        AND c.winning_ticket_id IS NOT NULL
    `);

    const totalCount = parseInt(countResult.rows[0].total);
    const totalPages = Math.ceil(totalCount / limit);

    console.log('✅ Found completed competitions:', result.rows.length);

    const competitions = result.rows.map(competition => {
      // Parse prize_images JSON if it's a string
      let parsedPrizeImages = competition.prize_images;
      if (typeof competition.prize_images === 'string') {
        try {
          parsedPrizeImages = JSON.parse(competition.prize_images);
        } catch (error) {
          console.error('Error parsing prize_images JSON:', error);
          parsedPrizeImages = null;
        }
      }

      // Transform prizeImages array to expected frontend format
      let formattedPrizeImages = null;
      if (Array.isArray(parsedPrizeImages) && parsedPrizeImages.length > 0) {
        formattedPrizeImages = {
          images: parsedPrizeImages.map((imagePath, index) => ({
            url: getFullImageUrl(imagePath),
            alt: `${competition.prize_title || 'Prize'} - Image ${index + 1}`,
            thumbnail: getFullImageUrl(imagePath) // Use same image as thumbnail for now
          })),
          featured_image: getFullImageUrl(parsedPrizeImages[0]),
          featured_thumbnail: getFullImageUrl(parsedPrizeImages[0])
        };
      }

      return {
        id: competition.id,
        title: competition.title,
        titleAr: competition.title_ar,
        description: competition.description,
        descriptionAr: competition.description_ar,
        prizeTitle: competition.prize_title,
        prizeTitleAr: competition.prize_title_ar,
        prizeDescription: competition.prize_description,
        prizeDescriptionAr: competition.prize_description_ar,
        prizeValue: parseFloat(competition.prize_value),
        prizeImages: parsedPrizeImages,
      ticketPrice: parseFloat(competition.ticket_price),
      maxTickets: competition.max_tickets,
      soldTickets: competition.sold_tickets,
      minTickets: competition.min_tickets,
      status: competition.status,
      startDate: competition.start_date,
      endDate: competition.end_date,
      drawDate: competition.draw_date,
      drawConductedAt: competition.draw_conducted_at,
      winnerId: competition.winner_user_id,
      winnerName: `${competition.winner_first_name || ''} ${competition.winner_last_name || ''}`.trim(),
      winnerNameAr: `${competition.winner_first_name || ''} ${competition.winner_last_name || ''}`.trim(),
      winningTicketNumber: competition.winning_ticket_number,
      metadata: competition.metadata,
      createdAt: competition.created_at,
      organization: {
        name: competition.organization_name,
        nameAr: competition.organization_name,
        logo: competition.organization_logo,
        description: competition.organization_description,
        descriptionAr: competition.organization_description
      },
      organizationName: competition.organization_name,
      organizationNameAr: competition.organization_name
    };
    });

    res.json({
      success: true,
      data: {
        competitions,
        pagination: {
          currentPage: page,
          totalPages,
          totalCount,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get completed competitions error:', error);
    res.status(500).json({
      success: false,
      error: t(req, 'common.server_error')
    });
  }
};

// Backward compatibility exports
// @desc    Get competitions in under_draw and live status for Under Draw section
// @route   GET /api/v1/public/competitions/under-draw
// @access  Public
export const getUnderDrawCompetitions = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      sortBy = 'status',
      sortOrder = 'desc'
    } = req.query;

    const offset = (page - 1) * limit;

    // Get competitions in under_draw and live status
    // Live competitions should be sorted first
    const result = await query(`
      SELECT
        c.id,
        c.title,
        c.title_ar,
        c.description,
        c.description_ar,
        c.prize_title,
        c.prize_title_ar,
        c.prize_description,
        c.prize_description_ar,
        c.prize_value,
        c.prize_images,
        c.ticket_price,
        c.max_tickets,
        c.sold_tickets,
        c.draw_date,
        c.status,
        c.youtube_stream_url,
        c.created_at,
        c.updated_at,
        o.id as organization_id,
        o.name as organization_name,
        o.name_ar as organization_name_ar,
        o.logo_url as organization_logo,
        o.website as organization_website
      FROM competitions c
      LEFT JOIN organizations o ON c.organization_id = o.id
      WHERE c.status IN ('under_draw', 'live')
      ORDER BY 
        CASE 
          WHEN c.status = 'live' THEN 1
          WHEN c.status = 'under_draw' THEN 2
          ELSE 3
        END,
        c.updated_at DESC
      LIMIT $1 OFFSET $2
    `, [limit, offset]);

    // Get total count
    const countResult = await query(`
      SELECT COUNT(*) as total
      FROM competitions c
      WHERE c.status IN ('under_draw', 'live')
    `);

    const total = parseInt(countResult.rows[0].total);
    const totalPages = Math.ceil(total / limit);

    // Process competitions to parse prize_images JSON
    const competitions = result.rows.map(row => {
      // Parse prize_images JSON if it's a string
      let parsedPrizeImages = row.prize_images;
      if (typeof row.prize_images === 'string') {
        try {
          parsedPrizeImages = JSON.parse(row.prize_images);
        } catch (error) {
          console.error('Error parsing prize_images JSON:', error);
          parsedPrizeImages = null;
        }
      }

      // Transform prizeImages array to expected frontend format
      let formattedPrizeImages = null;
      if (Array.isArray(parsedPrizeImages) && parsedPrizeImages.length > 0) {
        formattedPrizeImages = {
          images: parsedPrizeImages.map((imageData, index) => {
            // Handle both string paths and object with size variants
            if (typeof imageData === 'string') {
              // Determine file type from extension
              const extension = imageData.toLowerCase().split('.').pop();
              const isVideo = ['mp4', 'mov', 'avi', 'mkv', 'webm'].includes(extension);
              
              return {
                url: getFullImageUrl(imageData),
                alt: `${row.prize_title || 'Prize'} - ${isVideo ? 'Video' : 'Image'} ${index + 1}`,
                thumbnail: getFullImageUrl(imageData),
                type: isVideo ? 'video' : 'image',
                mimeType: isVideo ? `video/${extension === 'mov' ? 'quicktime' : extension}` : `image/${extension === 'jpg' ? 'jpeg' : extension}`
              };
            } else if (typeof imageData === 'object' && imageData !== null) {
              // Handle object format (from new upload system)
              const isVideo = imageData.type === 'video' || (imageData.mimeType && imageData.mimeType.startsWith('video/'));
              
              // Check if urls are nested under 'urls' property
              const processedImage = processImageUrls(imageData);
              const urls = processedImage.urls || processedImage;
              
              return {
                ...processedImage, // Keep all processed properties with full URLs
                url: urls.original || urls.large || urls.medium || processedImage.url,
                alt: `${row.prize_title || 'Prize'} - ${isVideo ? 'Video' : 'Image'} ${index + 1}`,
                thumbnail: urls.thumb || urls.small || urls.medium || processedImage.thumbnail,
                type: imageData.type || (isVideo ? 'video' : 'image'),
                mimeType: imageData.mimeType
              };
            }
            return null;
          }).filter(Boolean),
          featured_image: getFullImageUrl(parsedPrizeImages[0]?.urls?.original || parsedPrizeImages[0]?.original || parsedPrizeImages[0]?.urls?.large || parsedPrizeImages[0]?.large || parsedPrizeImages[0]?.urls?.medium || parsedPrizeImages[0]?.medium || parsedPrizeImages[0]),
          featured_thumbnail: getFullImageUrl(parsedPrizeImages[0]?.urls?.thumb || parsedPrizeImages[0]?.thumb || parsedPrizeImages[0]?.urls?.small || parsedPrizeImages[0]?.small || parsedPrizeImages[0]?.urls?.medium || parsedPrizeImages[0]?.medium || parsedPrizeImages[0])
        };
      }

      return {
        ...row,
        prize_images: parsedPrizeImages,
        prizeImages: formattedPrizeImages
      };
    });

    res.json({
      success: true,
      data: {
        competitions,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalItems: total,
          itemsPerPage: parseInt(limit),
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Error fetching under draw competitions:', error);
    res.status(500).json({
      success: false,
      error: t(req, 'common.server_error')
    });
  }
};

export const getActiveOpportunities = getActiveCompetitions;
export const getPublicOpportunity = getPublicCompetition;
