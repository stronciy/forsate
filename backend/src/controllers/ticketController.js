import { pool } from '../config/postgres.js';
import { v4 as uuidv4 } from 'uuid';
import { t } from '../lib/i18n/index.js';

// Test function for ticket purchase without authentication
export const purchaseTicketsTest = async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Use userId from request body or fallback to test user
    const { competitionId, quantity, paymentMethod = 'direct', lang = 'en', userId: requestUserId } = req.body;
    const userId = requestUserId || '76acffa0-a66f-4f9c-92ff-db89ddc887d3'; // test@example.com user

    console.log('🧪 Test purchase request:', { competitionId, quantity, paymentMethod, userId });

    // Validation
    if (!competitionId || !quantity || quantity < 1 || quantity > 10) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'معرف المسابقة أو الكمية غير صحيحة (1-10 تذاكر مسموحة)' : 'Invalid competition ID or quantity (1-10 tickets allowed)'
      });
    }

    // Check if competition exists and is active
    const competitionResult = await client.query(
      `SELECT c.id, c.title, c.title_ar, c.ticket_price, c.max_tickets,
              (SELECT COUNT(*) FROM tickets WHERE competition_id = c.id AND status = 'purchased') as sold_tickets,
              c.status, c.end_date, c.organization_id,
              o.name as organization_name
       FROM competitions c
       LEFT JOIN organizations o ON c.organization_id = o.id
       WHERE c.id = $1`,
      [competitionId]
    );

    if (competitionResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        error: lang === 'ar' ? 'المسابقة غير موجودة' : 'Competition not found'
      });
    }

    const competition = competitionResult.rows[0];
    console.log('🎯 Competition found:', competition.title, 'Sold tickets:', competition.sold_tickets);

    // Check ticket availability
    const remainingTickets = competition.max_tickets - competition.sold_tickets;
    if (remainingTickets < quantity) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? `متبقي ${remainingTickets} تذاكر فقط` : `Only ${remainingTickets} tickets remaining`
      });
    }

    // Create transaction record
    const transactionId = uuidv4();
    const totalAmount = parseFloat(competition.ticket_price) * quantity;

    const transactionResult = await client.query(
      `INSERT INTO transactions (
        id, user_id, organization_id, competition_id, type, amount, currency,
        status, payment_method, description, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, 'ticket_purchase', $5, 'JOD', 'completed', $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING *`,
      [
        transactionId,
        userId,
        competition.organization_id,
        competitionId,
        totalAmount,
        paymentMethod,
        `Test purchase of ${quantity} tickets for ${competition.title}`
      ]
    );

    console.log('💳 Transaction created:', transactionResult.rows[0].id);

    // Create new tickets directly with proper ticket numbering
    const tickets = [];
    const competitionIdShort = competitionId.substring(0, 8).toUpperCase();
    
    for (let i = 0; i < quantity; i++) {
      const ticketId = uuidv4();
      
      // Use atomic operation to get next ticket number
      const ticketCountResult = await client.query(
        `UPDATE competitions 
         SET sold_tickets = sold_tickets + 1 
         WHERE id = $1 
         RETURNING sold_tickets`,
        [competitionId]
      );
      
      const currentTicketCount = ticketCountResult.rows[0].sold_tickets;
      const ticketNumber = `${competitionIdShort}-${currentTicketCount.toString().padStart(6, '0')}`;
      
      const ticketResult = await client.query(
        `INSERT INTO tickets (
          id, competition_id, user_id, ticket_number, purchase_price, status, purchased_at
        ) VALUES ($1, $2, $3, $4, $5, 'purchased', CURRENT_TIMESTAMP)
        RETURNING id, ticket_number, purchased_at, status`,
        [ticketId, competitionId, userId, ticketNumber, competition.ticket_price]
      );
      
      tickets.push(ticketResult.rows[0]);
    }
    console.log('🎫 Tickets assigned:', tickets.map(t => t.ticket_number).join(', '));

    // Update competition updated_at timestamp (sold_tickets already updated atomically above)
    await client.query(
      `UPDATE competitions SET updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [competitionId]
    );

    await client.query('COMMIT');
    console.log('✅ Test purchase completed successfully');

    res.status(201).json({
      success: true,
      message: lang === 'ar' ? 'تم شراء التذاكر بنجاح (اختبار)' : 'Tickets purchased successfully (test)',
      data: {
        transaction: {
          id: transactionResult.rows[0].id,
          amount: transactionResult.rows[0].amount,
          status: transactionResult.rows[0].status,
          payment_method: transactionResult.rows[0].payment_method,
          created_at: transactionResult.rows[0].created_at
        },
        tickets: tickets.map(ticket => ({
          id: ticket.id,
          ticket_number: ticket.ticket_number,
          purchased_at: ticket.purchased_at,
          status: ticket.status
        })),
        competition: {
          id: competition.id,
          title: lang === 'ar' ? competition.title_ar || competition.title : competition.title,
          organization_name: competition.organization_name
        }
      }
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Test purchase error:', error);
    res.status(500).json({
      success: false,
      error: req.body.lang === 'ar' ? 'خطأ في الخادم' : 'Server error',
      details: error.message
    });
  } finally {
    client.release();
  }
};

export const purchaseTickets = async (req, res) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const userId = req.user.id;
    const { competitionId, quantity, paymentMethod = 'direct', lang = 'en' } = req.body;

    // Validation
    if (!competitionId || !quantity || quantity < 1 || quantity > 10) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'معرف المسابقة أو الكمية غير صحيحة (1-10 تذاكر مسموحة)' : 'Invalid competition ID or quantity (1-10 tickets allowed)'
      });
    }

    // Check if competition exists and is active
    const competitionResult = await client.query(
      `SELECT c.id, c.title, c.title_ar, c.ticket_price, c.max_tickets,
              (SELECT COUNT(*) FROM tickets WHERE competition_id = c.id AND status = 'purchased') as sold_tickets,
              c.status, c.end_date, c.organization_id,
              o.name as organization_name
       FROM competitions c
       LEFT JOIN organizations o ON c.organization_id = o.id
       WHERE c.id = $1`,
      [competitionId]
    );

    if (competitionResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        error: lang === 'ar' ? 'المسابقة غير موجودة' : 'Competition not found'
      });
    }

    const competition = competitionResult.rows[0];

    // Check competition status
    if (competition.status !== 'active') {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'المسابقة غير نشطة' : 'Competition is not active'
      });
    }

    // Check if competition has ended
    if (new Date(competition.end_date) < new Date()) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'انتهت المسابقة' : 'Competition has ended'
      });
    }

    // Check ticket availability
    const remainingTickets = competition.max_tickets - competition.sold_tickets;
    if (remainingTickets < quantity) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? `متبقي ${remainingTickets} تذاكر فقط` : `Only ${remainingTickets} tickets remaining`
      });
    }

    // Create transaction record (simplified - no payment processing)
    const transactionId = uuidv4();
    const totalAmount = parseFloat(competition.ticket_price) * quantity;

    const transactionResult = await client.query(
      `INSERT INTO transactions (
        id, user_id, organization_id, competition_id, type, amount, currency,
        status, payment_method, description, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, 'ticket_purchase', $5, 'JOD', 'completed', $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING *`,
      [
        transactionId,
        userId,
        competition.organization_id,
        competitionId,
        totalAmount,
        paymentMethod,
        `Direct purchase of ${quantity} tickets for ${competition.title}`
      ]
    );

    // Generate ticket numbers for this purchase using atomic operation
    const tickets = [];
    const competitionIdShort = competitionId.substring(0, 8).toUpperCase();

    for (let i = 0; i < quantity; i++) {
      const ticketId = uuidv4();
      
      // Use atomic operation to get next ticket number
      const ticketCountResult = await client.query(
        `UPDATE competitions 
         SET sold_tickets = sold_tickets + 1 
         WHERE id = $1 
         RETURNING sold_tickets`,
        [competitionId]
      );
      
      const currentTicketCount = ticketCountResult.rows[0].sold_tickets;
      const ticketNumber = `${competitionIdShort}-${currentTicketCount.toString().padStart(6, '0')}`;

      // Create new ticket
      const ticketResult = await client.query(
        `INSERT INTO tickets (
          id, competition_id, user_id, ticket_number, purchase_price,
          status, purchased_at
        ) VALUES ($1, $2, $3, $4, $5, 'purchased', CURRENT_TIMESTAMP)
         RETURNING id, ticket_number, purchased_at, status`,
        [ticketId, competitionId, userId, ticketNumber, competition.ticket_price]
      );

      tickets.push(ticketResult.rows[0]);
    }

    // tickets array is already populated above
    // Note: sold_tickets is already updated atomically in the loop above

    // Update competition updated_at timestamp
    await client.query(
      `UPDATE competitions SET updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [competitionId]
    );

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: lang === 'ar' ? 'تم شراء التذاكر بنجاح' : 'Tickets purchased successfully',
      data: {
        transaction: {
          id: transactionResult.rows[0].id,
          amount: transactionResult.rows[0].amount,
          status: transactionResult.rows[0].status,
          payment_method: transactionResult.rows[0].payment_method,
          created_at: transactionResult.rows[0].created_at
        },
        tickets: tickets.map(ticket => ({
          id: ticket.id,
          ticket_number: ticket.ticket_number,
          purchased_at: ticket.purchased_at,
          status: ticket.status
        })),
        competition: {
          id: competition.id,
          title: lang === 'ar' ? competition.title_ar || competition.title : competition.title,
          organization_name: competition.organization_name
        }
      }
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Purchase tickets error:', error);
    res.status(500).json({
      success: false,
      error: req.body.lang === 'ar' ? 'خطأ في الخادم' : 'Server error',
      details: error.message
    });
  } finally {
    client.release();
  }
};

export const getUserTickets = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, status, competitionId, lang = 'en' } = req.query;
    const offset = (page - 1) * limit;

    // Build WHERE clause for filtering
    let whereClause = 'WHERE t.user_id = $1';
    let queryParams = [userId];
    let paramCount = 1;

    // Filter by status if provided
    if (status && status !== 'all') {
      if (status === 'active') {
        whereClause += ` AND c.status = 'active' AND c.end_date > CURRENT_TIMESTAMP`;
      } else if (status === 'completed') {
        whereClause += ` AND (c.status = 'completed' OR c.end_date <= CURRENT_TIMESTAMP)`;
      } else {
        paramCount++;
        whereClause += ` AND t.status = $${paramCount}`;
        queryParams.push(status);
      }
    }

    if (competitionId) {
      paramCount++;
      whereClause += ` AND t.competition_id = $${paramCount}`;
      queryParams.push(competitionId);
    }

    // Get tickets with competition details
    const ticketsResult = await pool.query(
      `SELECT
        t.id as ticket_id,
        t.ticket_number,
        t.purchase_price,
        t.status as ticket_status,
        t.purchased_at,
        c.id as competition_id,
        c.title,
        c.prize_title,
        c.prize_value,
        c.prize_images,
        c.status as competition_status,
        c.start_date,
        c.end_date,
        c.draw_date,
        o.name as organization_name,
        CASE
          WHEN c.status = 'completed' OR c.end_date <= CURRENT_TIMESTAMP THEN 'completed'
          WHEN c.status = 'active' AND c.end_date > CURRENT_TIMESTAMP THEN 'active'
          ELSE 'pending'
        END as participation_status
       FROM tickets t
       LEFT JOIN competitions c ON t.competition_id = c.id
       LEFT JOIN organizations o ON c.organization_id = o.id
       ${whereClause}
       ORDER BY t.purchased_at DESC
       LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
      [...queryParams, limit, offset]
    );

    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM tickets t
       LEFT JOIN competitions c ON t.competition_id = c.id
       ${whereClause}`,
      queryParams
    );

    // Format tickets for frontend (matching the expected structure)
    const participations = ticketsResult.rows.map(ticket => ({
      id: ticket.competition_id,
      ticket_id: ticket.ticket_id,
      ticket_number: ticket.ticket_number,
      title: ticket.title,
      prize_title: ticket.prize_title,
      prize_value: ticket.prize_value,
      prize_images: ticket.prize_images || [],
      status: ticket.participation_status,
      ticket_status: ticket.ticket_status,
      purchase_price: ticket.purchase_price,
      purchased_at: ticket.purchased_at,
      start_date: ticket.start_date,
      end_date: ticket.end_date,
      draw_date: ticket.draw_date,
      organization_name: ticket.organization_name
    }));

    res.json({
      success: true,
      data: {
        participations: participations,
        tickets: ticketsResult.rows, // Keep original format for backward compatibility
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: parseInt(countResult.rows[0].total),
          totalPages: Math.ceil(countResult.rows[0].total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get user tickets error:', error);
    res.status(500).json({
      success: false,
      error: req.query.lang === 'ar' ? 'خطأ في الخادم' : 'Server error',
      details: error.message
    });
  }
};

export const getTicket = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const ticketResult = await pool.query(
      `SELECT t.*, c.title as competition_title, c.prize_title, c.status as competition_status,
              c.draw_date, c.end_date, c.prize_value, c.prize_description
       FROM tickets t
       LEFT JOIN competitions c ON t.competition_id = c.id
       WHERE t.id = $1 AND t.user_id = $2`,
      [id, userId]
    );

    if (ticketResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: t(req, 'ticket.ticket_not_found')
      });
    }

    res.json({
      success: true,
      data: {
        ticket: ticketResult.rows[0]
      }
    });
  } catch (error) {
    console.error('Get ticket error:', error);
    res.status(500).json({
      success: false,
      error: t(req, 'common.server_error'),
      details: error.message
    });
  }
};

export const cancelTicket = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // Check if ticket exists and belongs to user
    const ticketResult = await pool.query(
      `SELECT t.*, c.status as competition_status, c.start_date
       FROM tickets t
       LEFT JOIN competitions c ON t.competition_id = c.id
       WHERE t.id = $1 AND t.user_id = $2`,
      [id, userId]
    );

    if (ticketResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: t(req, 'ticket.ticket_not_found')
      });
    }

    const ticket = ticketResult.rows[0];

    if (ticket.status !== 'purchased') {
      return res.status(400).json({
        success: false,
        error: t(req, 'ticket.cannot_cancel')
      });
    }

    // Check if competition has started (no cancellation after start)
    if (new Date(ticket.start_date) <= new Date()) {
      return res.status(400).json({
        success: false,
        error: t(req, 'ticket.cannot_cancel_started')
      });
    }

    // Update ticket status to cancelled
    await pool.query(
      `UPDATE tickets SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [id]
    );

    // Create refund transaction
    const refundId = uuidv4();
    await pool.query(
      `INSERT INTO refund_transactions (id, user_id, competition_id, ticket_id, amount, reason, status, created_at)
       VALUES ($1, $2, $3, $4, $5, 'User cancellation', 'pending', CURRENT_TIMESTAMP)`,
      [refundId, userId, ticket.competition_id, id, ticket.purchase_price]
    );

    res.json({
      success: true,
      message: t(req, 'ticket.cancelled_successfully'),
      data: {
        refundId: refundId
      }
    });
  } catch (error) {
    console.error('Cancel ticket error:', error);
    res.status(500).json({
      success: false,
      error: t(req, 'common.server_error'),
      details: error.message
    });
  }
};
