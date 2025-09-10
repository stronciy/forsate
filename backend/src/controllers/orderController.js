import { pool } from '../config/postgres.js';
import { v4 as uuidv4 } from 'uuid';

// Create new order from cart (simplified - no payment processing)
export const createOrder = async (req, res) => {
  console.log('🛒 [ORDER] Received order creation request');
  console.log('🛒 [ORDER] User ID:', req.user?.id);
  console.log('🛒 [ORDER] Request body:', JSON.stringify(req.body, null, 2));
  
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    console.log('🛒 [ORDER] Database transaction started');

    const userId = req.user.id;
    const { items, paymentMethod = 'direct', lang = 'en' } = req.body;

    console.log('🛒 [ORDER] Processing items:', items?.length || 0);
    console.log('🛒 [ORDER] Payment method:', paymentMethod);
    console.log('🛒 [ORDER] Language:', lang);

    if (!items || !Array.isArray(items) || items.length === 0) {
      console.log('❌ [ORDER] No items provided in request');
      return res.status(400).json({
        success: false,
        message: lang === 'ar' ? 'عناصر السلة مطلوبة' : 'Cart items are required'
      });
    }

    // Calculate total amount and validate items
    let totalAmount = 0;
    const validatedItems = [];
    const createdTickets = [];

    for (const item of items) {

      
      // Get competition details and check availability
      const competitionQuery = `
        SELECT c.id, c.title, c.title_ar, c.prize_title, c.prize_title_ar,
               c.ticket_price, c.max_tickets, c.sequence_number,
               (SELECT COUNT(*) FROM tickets WHERE competition_id = c.id AND status IN ('purchased', 'winner')) as sold_tickets,
               c.status, c.end_date, c.organization_id,
               o.name as organization_name
        FROM competitions c
        LEFT JOIN organizations o ON c.organization_id = o.id
        WHERE c.id = $1 AND c.status = 'active'
       `;

      const competitionResult = await client.query(competitionQuery, [item.competitionId]);

      if (competitionResult.rows.length === 0) {
        throw new Error(lang === 'ar' ? `المسابقة ${item.competitionId} غير موجودة أو غير نشطة` : `Competition ${item.competitionId} not found or not active`);
      }

      const competition = competitionResult.rows[0];
      const remainingTickets = competition.max_tickets - competition.sold_tickets;

      // Check if enough tickets available
      if (remainingTickets < item.quantity) {
        throw new Error(lang === 'ar' ?
          `لا توجد تذاكر كافية متاحة لـ ${competition.title}. متاح: ${remainingTickets}, مطلوب: ${item.quantity}` :
          `Not enough tickets available for ${competition.title}. Available: ${remainingTickets}, Requested: ${item.quantity}`
        );
      }

      // Check if competition is still active
      if (new Date(competition.end_date) < new Date()) {
        throw new Error(lang === 'ar' ? `انتهت المسابقة ${competition.title}` : `Competition ${competition.title} has ended`);
      }
      const itemTotal = parseFloat(competition.ticket_price) * item.quantity;
      totalAmount += itemTotal;

      validatedItems.push({
        competitionId: item.competitionId,
        competitionTitle: competition.title,
        competitionTitleAr: competition.title_ar,
        prizeTitle: competition.prize_title,
        prizeTitleAr: competition.prize_title_ar,
        ticketPrice: competition.ticket_price,
        quantity: item.quantity,
        total: itemTotal,
        organizationId: competition.organization_id,
        organizationName: competition.organization_name
      });
    }

    // Create main transaction record (simplified - completed immediately)
    const transactionId = uuidv4();
    const insertTransactionQuery = `
      INSERT INTO transactions (
        id, user_id, type, amount, currency, status, payment_method,
        description, created_at, updated_at
      ) VALUES ($1, $2, 'ticket_purchase', $3, 'JOD', 'completed', $4, $5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING id, amount, status, payment_method, created_at
    `;

    const transactionResult = await client.query(insertTransactionQuery, [
      transactionId,
      userId,
      totalAmount,
      paymentMethod,
      `Direct purchase of tickets from cart`
    ]);

    // Create individual tickets for each competition
    for (const item of validatedItems) {
      // Create individual transaction for this competition
      const competitionTransactionId = uuidv4();
      await client.query(`
        INSERT INTO transactions (
          id, user_id, organization_id, competition_id, type, amount, currency,
          status, payment_method, description, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, 'ticket_purchase', $5, 'JOD', 'completed', $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      `, [
        competitionTransactionId,
        userId,
        item.organizationId,
        item.competitionId,
        item.total,
        paymentMethod,
        `Direct purchase of ${item.quantity} tickets for ${item.competitionTitle}`
      ]);

      // Get available tickets for this competition
      console.log('Querying for available tickets:', item.competitionId, 'quantity:', item.quantity);
      const availableTicketsResult = await client.query(
        `SELECT id, ticket_number FROM tickets 
         WHERE competition_id = $1 AND status = 'available' 
         ORDER BY ticket_number 
         LIMIT $2 FOR UPDATE`,
        [item.competitionId, item.quantity]
      );
      console.log('Available tickets found:', availableTicketsResult.rows.length);

      if (availableTicketsResult.rows.length < item.quantity) {
        throw new Error(lang === 'ar' ?
          `لا توجد تذاكر متاحة كافية لـ ${item.competitionTitle}. متاح: ${availableTicketsResult.rows.length}, مطلوب: ${item.quantity}` :
          `Not enough tickets available for ${item.competitionTitle}. Available: ${availableTicketsResult.rows.length}, Requested: ${item.quantity}`
        );
      }

      // Update selected tickets to purchased status
      const ticketIds = availableTicketsResult.rows.map(ticket => ticket.id);
      const updateTicketsResult = await client.query(
        `UPDATE tickets 
         SET user_id = $1, transaction_id = $2, status = 'purchased', purchased_at = CURRENT_TIMESTAMP
         WHERE id = ANY($3::uuid[])
         RETURNING id, ticket_number, purchased_at, status`,
        [userId, competitionTransactionId, ticketIds]
      );

      // Add updated tickets to the created tickets array
      for (const ticket of updateTicketsResult.rows) {
        createdTickets.push({
          id: ticket.id,
          ticket_number: ticket.ticket_number,
          competition_id: item.competitionId,
          competition_title: item.competitionTitle,
          prize_title: item.prizeTitle,
          purchase_price: item.ticketPrice,
          purchased_at: ticket.purchased_at,
          status: ticket.status
        });
      }

      // Update competition sold tickets count
      await client.query(
        `UPDATE competitions SET sold_tickets = sold_tickets + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
        [item.quantity, item.competitionId]
      );

    }

    await client.query('COMMIT');
    console.log('✅ [ORDER] Transaction committed successfully');
    console.log('✅ [ORDER] Created tickets count:', createdTickets.length);
    console.log('✅ [ORDER] Total amount:', totalAmount);

    const successMessage = lang === 'ar' 
      ? `تم شراء ${createdTickets.length} تذكرة بنجاح! رقم المعاملة: ${transactionResult.rows[0].id}`
      : `Successfully purchased ${createdTickets.length} ticket(s)! Transaction ID: ${transactionResult.rows[0].id}`;

    console.log('✅ [ORDER] Sending success response:', successMessage);

    res.status(201).json({
      success: true,
      message: successMessage,
      data: {
        transaction: {
          id: transactionResult.rows[0].id,
          amount: transactionResult.rows[0].amount,
          status: transactionResult.rows[0].status,
          payment_method: transactionResult.rows[0].payment_method,
          created_at: transactionResult.rows[0].created_at
        },
        tickets: createdTickets,
        items: validatedItems.map(item => ({
          competition_id: item.competitionId,
          competition_title: lang === 'ar' ? item.competitionTitleAr || item.competitionTitle : item.competitionTitle,
          prize_title: lang === 'ar' ? item.prizeTitleAr || item.prizeTitle : item.prizeTitle,
          ticket_price: item.ticketPrice,
          quantity: item.quantity,
          total: item.total
        }))
      }
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ [ORDER] Transaction rolled back due to error');
    console.error('❌ [ORDER] Error details:', {
      message: error.message,
      stack: error.stack,
      userId: req.user?.id,
      requestBody: req.body
    });
    
    const lang = req.body?.lang || 'en';
    res.status(500).json({
      success: false,
      message: error.message || (lang === 'ar' ? 'فشل في إنشاء الطلب' : 'Failed to create order'),
      error: error.message
    });
  } finally {
    client.release();
  }
};

// Get user orders
export const getUserOrders = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const ordersQuery = `
      SELECT 
        t.id,
        t.amount,
        t.status,
        t.payment_method,
        t.created_at,
        t.updated_at,
        json_agg(
          json_build_object(
            'id', ti.id,
            'chance_id', ti.chance_id,
                'chance_title', l.title,
            'prize_title', l.prize_title,
            'ticket_price', ti.ticket_price,
            'quantity', ti.quantity,
            'ticket_numbers', ti.ticket_numbers,
            'status', ti.status
          )
        ) as items
      FROM transactions t
      LEFT JOIN transaction_items ti ON t.id = ti.transaction_id
      LEFT JOIN opportunities l ON ti.chance_id = l.id
      WHERE t.user_id = $1
      GROUP BY t.id, t.amount, t.status, t.payment_method, t.created_at, t.updated_at
      ORDER BY t.created_at DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(ordersQuery, [userId, limit, offset]);

    // Get total count
    const countQuery = 'SELECT COUNT(*) FROM transactions WHERE user_id = $1';
    const countResult = await pool.query(countQuery, [userId]);
    const totalCount = parseInt(countResult.rows[0].count);

    res.json({
      success: true,
      data: {
        orders: result.rows,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalCount / limit),
          totalCount,
          hasNext: offset + limit < totalCount,
          hasPrev: page > 1
        }
      }
    });
  } catch (error) {
    console.error('Get user orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get orders',
      error: error.message
    });
  }
};

// Get order by ID
export const getOrderById = async (req, res) => {
  try {
    const userId = req.user.id;
    const { orderId } = req.params;

    const orderQuery = `
      SELECT 
        t.id,
        t.amount,
        t.status,
        t.payment_method,
        t.created_at,
        t.updated_at,
        json_agg(
          json_build_object(
            'id', ti.id,
            'chance_id', ti.chance_id,
                'chance_title', l.title,
            'prize_title', l.prize_title,
            'ticket_price', ti.ticket_price,
            'quantity', ti.quantity,
            'ticket_numbers', ti.ticket_numbers,
            'status', ti.status
          )
        ) as items
      FROM transactions t
      LEFT JOIN transaction_items ti ON t.id = ti.transaction_id
      LEFT JOIN opportunities l ON ti.chance_id = l.id
      WHERE t.id = $1 AND t.user_id = $2
      GROUP BY t.id, t.amount, t.status, t.payment_method, t.created_at, t.updated_at
    `;

    const result = await pool.query(orderQuery, [orderId, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({
      success: true,
      data: { order: result.rows[0] }
    });
  } catch (error) {
    console.error('Get order by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get order',
      error: error.message
    });
  }
};
