import { pool } from '../config/postgres.js';
import { sendEmail } from '../services/emailService.js';
import { validatePositiveInteger, validateUUID } from '../utils/validation.js';
import { t } from '../lib/i18n/index.js';

// Get available competitions for ticket purchase
export const getAvailableCompetitions = async (req, res) => {
  try {
    const { page = 1, limit = 20, category, status = 'active', lang = 'en' } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE c.status = $1 AND c.end_date > CURRENT_TIMESTAMP';
    let queryParams = [status];
    let paramCount = 1;

    // Note: category filtering removed as competitions table doesn't have category column
    // if (category) {
    //   paramCount++;
    //   whereClause += ` AND c.category = $${paramCount}`;
    //   queryParams.push(category);
    // }

    const query = `
      SELECT
        c.id,
        c.title,
        c.description,
        c.prize_title,
        c.ticket_price,
        c.max_tickets,
        c.start_date,
        c.end_date,
        c.status,
        c.prize_images,
        COALESCE(COUNT(CASE WHEN t.status = 'purchased' THEN t.id END), 0) as tickets_sold,
        (c.max_tickets - COALESCE(COUNT(CASE WHEN t.status = 'purchased' THEN t.id END), 0)) as tickets_available,
        o.name as organization_name,
        o.logo_url as organization_logo
      FROM competitions c
      LEFT JOIN tickets t ON c.id = t.competition_id
      LEFT JOIN organizations o ON c.organization_id = o.id
      ${whereClause}
      GROUP BY c.id, o.name, o.logo_url
      ORDER BY c.created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;

    queryParams.push(limit, offset);

    const result = await pool.query(query, queryParams);

    // Get total count
    const countQuery = `
      SELECT COUNT(DISTINCT c.id) as total
      FROM competitions c
      LEFT JOIN organizations o ON c.organization_id = o.id
      ${whereClause}
    `;

    const countResult = await pool.query(countQuery, queryParams.slice(0, -2));
    const total = parseInt(countResult.rows[0].total);
    const totalPages = Math.ceil(total / limit);

    res.json({
      success: true,
      data: {
        competitions: result.rows.map(comp => ({
          id: comp.id,
          title: comp.title,
          description: comp.description,
          prizeTitle: comp.prize_title,
          ticketPrice: parseFloat(comp.ticket_price),
          maxTickets: comp.max_tickets,
          startDate: comp.start_date,
          endDate: comp.end_date,
          status: comp.status,
          imageUrls: comp.prize_images || [],
          ticketsSold: parseInt(comp.tickets_sold),
          ticketsAvailable: parseInt(comp.tickets_available),
          organization: {
            name: comp.organization_name,
            logo: comp.organization_logo
          }
        })),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get available competitions error:', error);
    res.status(500).json({
      success: false,
      error: req.query.lang === 'ar' ? 'خطأ في الخادم' : 'Server error'
    });
  }
};

// Get competition details for purchase
export const getCompetitionDetails = async (req, res) => {
  try {
    const { competitionId } = req.params;
    const { lang = 'en' } = req.query;

    if (!validateUUID(competitionId)) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'معرف المسابقة غير صحيح' : 'Invalid competition ID'
      });
    }

    const result = await pool.query(`
      SELECT
        c.id,
        c.title,
        c.description,
        c.prize_title,
        c.ticket_price,
        c.max_tickets,
        c.start_date,
        c.end_date,
        c.status,
        c.prize_images,
        c.terms_conditions,
        COALESCE(COUNT(t.id), 0) as tickets_sold,
        (c.max_tickets - COALESCE(COUNT(t.id), 0)) as tickets_available,
        o.name as organization_name,
        o.logo_url as organization_logo,
        o.email as organization_email
      FROM competitions c
      LEFT JOIN tickets t ON c.id = t.competition_id
      LEFT JOIN organizations o ON c.organization_id = o.id
      WHERE c.id = $1 AND c.status = 'active' AND c.end_date > CURRENT_TIMESTAMP
      GROUP BY c.id, o.name, o.logo_url, o.email
    `, [competitionId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: lang === 'ar' ? 'المسابقة غير موجودة أو غير متاحة' : 'Competition not found or not available'
      });
    }

    const competition = result.rows[0];

    res.json({
      success: true,
      data: {
        id: competition.id,
        title: competition.title,
        description: competition.description,
        prizeTitle: competition.prize_title,
        ticketPrice: parseFloat(competition.ticket_price),
        maxTickets: competition.max_tickets,
        startDate: competition.start_date,
        endDate: competition.end_date,
        status: competition.status,
        imageUrls: competition.prize_images || [],
        termsAndConditions: competition.terms_conditions,
        ticketsSold: parseInt(competition.tickets_sold),
        ticketsAvailable: parseInt(competition.tickets_available),
        organization: {
          name: competition.organization_name,
          logo: competition.organization_logo,
          email: competition.organization_email
        }
      }
    });

  } catch (error) {
    console.error('Get competition details error:', error);
    res.status(500).json({
      success: false,
      error: req.query.lang === 'ar' ? 'خطأ في الخادم' : 'Server error'
    });
  }
};

// Purchase tickets
export const purchaseTickets = async (req, res) => {
  try {
    const userId = req.user.id;
    const { competitionId, quantity, paymentMethod, lang = 'en' } = req.body;

    // Validation
    if (!validateUUID(competitionId)) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'معرف المسابقة غير صحيح' : 'Invalid competition ID'
      });
    }

    if (!validatePositiveInteger(quantity) || quantity > 10) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'الكمية يجب أن تكون بين 1 و 10' : 'Quantity must be between 1 and 10'
      });
    }

    if (!paymentMethod || !['credit_card', 'paypal', 'bank_transfer', 'direct'].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        error: lang === 'ar' ? 'طريقة الدفع غير صحيحة' : 'Invalid payment method'
      });
    }

    // Start transaction
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Get competition details with row lock to prevent race conditions
      const competitionResult = await client.query(`
        SELECT
          c.id,
          c.title,
          c.ticket_price,
          c.max_tickets,
          c.status,
          c.end_date,
          c.organization_id,
          (SELECT COUNT(*) FROM tickets WHERE competition_id = c.id AND status = 'purchased') as tickets_sold
        FROM competitions c
        WHERE c.id = $1
        FOR UPDATE
      `, [competitionId]);

      // Get organization name separately
      let organizationName = null;
      if (competitionResult.rows.length > 0 && competitionResult.rows[0].organization_id) {
        const orgResult = await client.query(
          'SELECT name FROM organizations WHERE id = $1',
          [competitionResult.rows[0].organization_id]
        );
        organizationName = orgResult.rows[0]?.name || null;
      }

      if (competitionResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({
          success: false,
          error: lang === 'ar' ? 'المسابقة غير موجودة' : 'Competition not found'
        });
      }

      const competition = competitionResult.rows[0];
      competition.organization_name = organizationName;

      // Check if competition is active and not expired
      if (competition.status !== 'active' || new Date(competition.end_date) <= new Date()) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          error: lang === 'ar' ? 'المسابقة غير متاحة للشراء' : 'Competition not available for purchase'
        });
      }

      // Check if enough tickets are available
      const ticketsAvailable = competition.max_tickets - parseInt(competition.tickets_sold);
      if (quantity > ticketsAvailable) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          error: lang === 'ar' 
            ? `عدد التذاكر المتاحة: ${ticketsAvailable} فقط`
            : `Only ${ticketsAvailable} tickets available`
        });
      }

      // Calculate total amount
      const totalAmount = parseFloat(competition.ticket_price) * quantity;

      // Create transaction record
      const transactionResult = await client.query(`
        INSERT INTO transactions (
          user_id, competition_id, amount, payment_method, status, type
        ) VALUES ($1, $2, $3, $4, 'pending', 'ticket_purchase')
        RETURNING id, created_at
      `, [userId, competitionId, totalAmount, paymentMethod]);

      const transactionId = transactionResult.rows[0].id;

      // Process payment (simplified for direct purchases)
      let paymentResult;
      if (paymentMethod === 'direct') {
        // Skip payment processing for direct purchases (development mode)
        paymentResult = {
          success: true,
          paymentReference: `DIRECT_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          transactionId
        };
      } else {
        // Process payment through gateway for other methods
        paymentResult = await processPayment({
          amount: totalAmount,
          method: paymentMethod,
          transactionId,
          userId,
          competitionId
        });
      }

      if (!paymentResult.success) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          error: lang === 'ar' ? 'فشل في معالجة الدفع' : 'Payment processing failed',
          details: paymentResult.error
        });
      }

      // Update transaction status
      await client.query(`
        UPDATE transactions
        SET status = 'completed', payment_reference = $1, updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
      `, [paymentResult.paymentReference, transactionId]);

      // Generate ticket numbers with competition ID prefix using atomic operations
      const competitionIdShort = competitionId.substring(0, 8).toUpperCase();
      const tickets = [];

      // Get the highest existing ticket number for this competition to ensure sequential numbering
      const maxTicketResult = await client.query(
        `SELECT COALESCE(MAX(CAST(SUBSTRING(ticket_number FROM 10) AS INTEGER)), 0) as max_number
         FROM tickets 
         WHERE competition_id = $1 AND ticket_number LIKE $2`,
        [competitionId, `${competitionIdShort}-%`]
      );
      
      let nextTicketNumber = maxTicketResult.rows[0].max_number + 1;

      // Create new tickets directly with purchased status using atomic operations
      for (let i = 0; i < quantity; i++) {
        const ticketNumber = `${competitionIdShort}-${(nextTicketNumber + i).toString().padStart(6, '0')}`;
        
        const ticketResult = await client.query(
          `INSERT INTO tickets (competition_id, user_id, ticket_number, purchase_price, status, purchased_at)
           VALUES ($1, $2, $3, $4, 'purchased', CURRENT_TIMESTAMP)
           RETURNING id, ticket_number, purchased_at`,
          [competitionId, userId, ticketNumber, parseFloat(competition.ticket_price)]
        );
        
        tickets.push({
          id: ticketResult.rows[0].id,
          ticketNumber: ticketResult.rows[0].ticket_number,
          purchasedAt: ticketResult.rows[0].purchased_at
        });
      }

      // Update transaction with the first ticket ID (for reference)
      if (tickets.length > 0) {
        await client.query(
          `UPDATE transactions SET ticket_id = $1 WHERE id = $2`,
          [tickets[0].id, transactionId]
        );
      }

      // Update competition sold tickets count and timestamp
      await client.query(
        `UPDATE competitions SET sold_tickets = sold_tickets + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
        [quantity, competitionId]
      );

      await client.query('COMMIT');

      // Send confirmation email
      try {
        await sendPurchaseConfirmationEmail({
          user: req.user,
          competition,
          tickets,
          totalAmount,
          transactionId,
          lang
        });
      } catch (emailError) {
        console.error('Failed to send confirmation email:', emailError);
        // Don't fail the purchase if email fails
      }

      res.status(201).json({
        success: true,
        message: lang === 'ar' ? 'تم شراء التذاكر بنجاح' : 'Tickets purchased successfully',
        data: {
          transactionId,
          competitionTitle: competition.title,
          quantity,
          totalAmount,
          tickets,
          paymentMethod,
          purchasedAt: transactionResult.rows[0].created_at
        }
      });

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

  } catch (error) {
    console.error('Purchase tickets error:', error);
    res.status(500).json({
      success: false,
      error: req.body.lang === 'ar' ? 'خطأ في الخادم' : 'Server error'
    });
  }
};

// Get user's purchased tickets
export const getUserTickets = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, status, competitionId, lang = 'en' } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE t.user_id = $1';
    let queryParams = [userId];
    let paramCount = 1;

    if (status) {
      paramCount++;
      whereClause += ` AND t.status = $${paramCount}`;
      queryParams.push(status);
    }

    if (competitionId && validateUUID(competitionId)) {
      paramCount++;
      whereClause += ` AND t.competition_id = $${paramCount}`;
      queryParams.push(competitionId);
    }

    const query = `
      SELECT
        t.id,
        t.ticket_number,
        t.purchase_price,
        t.status,
        t.purchased_at,
        c.id as competition_id,
        c.title as competition_title,
        c.prize_title as competition_prize_title,
        c.status as competition_status,
        c.end_date as competition_end_date,
        c.winning_ticket_id,
        tr.id as transaction_id,
        tr.payment_method,
        o.name as organization_name
      FROM tickets t
      JOIN competitions c ON t.competition_id = c.id
      LEFT JOIN transactions tr ON t.transaction_id = tr.id
      LEFT JOIN organizations o ON c.organization_id = o.id
      ${whereClause}
      ORDER BY t.purchased_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;

    queryParams.push(limit, offset);

    const result = await pool.query(query, queryParams);

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM tickets t
      JOIN competitions c ON t.competition_id = c.id
      ${whereClause}
    `;

    const countResult = await pool.query(countQuery, queryParams.slice(0, -2));
    const total = parseInt(countResult.rows[0].total);
    const totalPages = Math.ceil(total / limit);

    res.json({
      success: true,
      data: {
        tickets: result.rows.map(ticket => ({
          id: ticket.id,
          ticketNumber: ticket.ticket_number,
          purchasePrice: parseFloat(ticket.purchase_price),
          status: ticket.status,
          purchasedAt: ticket.purchased_at,
          isWinner: ticket.id === ticket.winning_ticket_id,
          competition: {
            id: ticket.competition_id,
            title: ticket.competition_title,
            prizeTitle: ticket.competition_prize_title,
            status: ticket.competition_status,
            endDate: ticket.competition_end_date
          },
          transaction: {
            id: ticket.transaction_id,
            paymentMethod: ticket.payment_method
          },
          organization: {
            name: ticket.organization_name
          }
        })),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get user tickets error:', error);
    res.status(500).json({
      success: false,
      error: req.query.lang === 'ar' ? 'خطأ في الخادم' : 'Server error'
    });
  }
};

// Get user's purchase history
export const getPurchaseHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, lang = 'en' } = req.query;
    const offset = (page - 1) * limit;

    const query = `
      SELECT
        tr.id,
        tr.amount,
        tr.payment_method,
        tr.status,
        tr.created_at,
        tr.payment_reference,
        c.id as competition_id,
        c.title as competition_title,
        c.prize_title as competition_prize_title,
        COUNT(t.id) as tickets_count,
        o.name as organization_name
      FROM transactions tr
      JOIN competitions c ON tr.competition_id = c.id
      LEFT JOIN tickets t ON tr.id = t.transaction_id
      LEFT JOIN organizations o ON c.organization_id = o.id
      WHERE tr.user_id = $1 AND tr.type = 'ticket_purchase'
      GROUP BY tr.id, c.id, o.name
      ORDER BY tr.created_at DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(query, [userId, limit, offset]);

    // Get total count
    const countResult = await pool.query(`
      SELECT COUNT(*) as total
      FROM transactions tr
      WHERE tr.user_id = $1 AND tr.type = 'ticket_purchase'
    `, [userId]);

    const total = parseInt(countResult.rows[0].total);
    const totalPages = Math.ceil(total / limit);

    res.json({
      success: true,
      data: {
        purchases: result.rows.map(purchase => ({
          id: purchase.id,
          amount: parseFloat(purchase.amount),
          paymentMethod: purchase.payment_method,
          status: purchase.status,
          createdAt: purchase.created_at,
          paymentReference: purchase.payment_reference,
          ticketsCount: parseInt(purchase.tickets_count),
          competition: {
            id: purchase.competition_id,
            title: purchase.competition_title,
            prizeTitle: purchase.competition_prize_title
          },
          organization: {
            name: purchase.organization_name
          }
        })),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Get purchase history error:', error);
    res.status(500).json({
      success: false,
      error: req.query.lang === 'ar' ? 'خطأ في الخادم' : 'Server error'
    });
  }
};

// Simplified payment processing function (replace with real payment gateway)
const processPayment = async ({ amount, method, transactionId, userId, competitionId }) => {
  // TODO: Integrate with real payment gateway (Stripe, PayPal, etc.)
  // This is a placeholder that always fails to prevent accidental charges
  
  console.log('Payment processing attempted:', { amount, method, transactionId, userId, competitionId });
  
  return {
    success: false,
    error: t(req, 'payment.gateway_not_configured')
  };
};

// Send purchase confirmation email
const sendPurchaseConfirmationEmail = async ({ user, competition, tickets, totalAmount, transactionId, lang = 'en' }) => {
  await sendEmail({
    to: user.email,
    template: 'ticketPurchase',
    data: {
      userName: user.firstName || user.first_name,
      name: user.firstName || user.first_name,
      competitionTitle: competition.title,
      organizationName: competition.organization_name,
      ticketCount: tickets.length,
      totalAmount: totalAmount,
      amount: totalAmount,
      currency: 'AED',
      purchaseDate: new Date().toLocaleDateString(lang === 'ar' ? 'ar-AE' : 'en-US'),
      transactionId: transactionId,
      ticketNumber: tickets.map(ticket => ticket.ticketNumber).join(', '),
      tickets: tickets.map(ticket => ({ ticketNumber: ticket.ticketNumber }))
    },
    language: lang,
    organizationId: competition.organization_id || null
  });
};
