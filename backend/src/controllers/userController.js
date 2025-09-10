import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/postgres.js';
import { generateToken, generateRefreshToken } from '../middleware/auth.js';
import { v4 as uuidv4 } from 'uuid';
import { validationResult } from 'express-validator';
import { t } from '../lib/i18n/index.js';

// Register new user
export const register = async (req, res) => {
  try {
    console.log('Registration request body:', req.body);

    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('Validation errors:', errors.array());
      return res.status(400).json({
        success: false,
        message: t(req, 'common.validation_error'),
        errors: errors.array()
      });
    }

    const {
      email,
      password,
      firstName,
      lastName,
      phone,
      dateOfBirth,
      address,
      city,
      country = 'Jordan'
    } = req.body;

    // Validate required fields
    if (!email || !password || !firstName || !lastName || !phone) {
      console.log('Missing required fields:', { email: !!email, password: !!password, firstName: !!firstName, lastName: !!lastName, phone: !!phone });
      return res.status(400).json({
        success: false,
        message: t(req, 'user.invalid_user_data')
      });
    }

    console.log('All required fields present, proceeding with registration...');

    // Check if user already exists
    console.log('Checking for existing user with email:', email, 'and phone:', phone);
    const existingUserQuery = 'SELECT id FROM users WHERE email = $1 OR phone = $2';
    const existingUser = await pool.query(existingUserQuery, [email, phone]);
    console.log('Existing user check result:', existingUser.rows.length);

    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: t(req, 'user.user_already_exists')
      });
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user
    const userId = uuidv4();
    const insertUserQuery = `
      INSERT INTO users (
        id, email, password_hash, first_name, last_name, phone,
        date_of_birth, status, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'active', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING id, email, first_name, last_name, phone, created_at
    `;

    const newUser = await pool.query(insertUserQuery, [
      userId,
      email.toLowerCase(),
      hashedPassword,
      firstName,
      lastName,
      phone,
      dateOfBirth || null
    ]);

    // Generate tokens
    const token = generateToken(userId);

    res.status(201).json({
      success: true,
      message: t(req, 'user.user_created_successfully'),
      data: {
        user: newUser.rows[0],
        token
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: t(req, 'user.failed_create_user'),
      error: error.message
    });
  }
};

// Login user
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: t(req, 'auth.email_password_required')
      });
    }

    // Get user with password
    const userQuery = `
      SELECT id, email, password_hash, first_name, last_name, phone,
             date_of_birth, avatar_url,
             email_verified, phone_verified, status, created_at
      FROM users
      WHERE email = $1 AND status = 'active'
    `;

    const userResult = await pool.query(userQuery, [email.toLowerCase()]);

    if (userResult.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: t(req, 'user.user_not_found')
      });
    }

    const user = userResult.rows[0];

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: t(req, 'auth.invalid_credentials')
      });
    }

    // Generate tokens
    const token = generateToken(user.id);

    // Remove password from response
    delete user.password_hash;

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user,
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
};

// Get current user profile
export const getUserProfile = async (req, res) => {
  try {
    const user = req.user; // From auth middleware

    res.json({
      success: true,
      data: { user }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get profile',
      error: error.message
    });
  }
};

// Update user profile
export const updateUserProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      firstName,
      lastName,
      phone,
      dateOfBirth,
      address,
      city,
      country
    } = req.body;

    const updateQuery = `
      UPDATE users
      SET first_name = COALESCE($1, first_name),
          last_name = COALESCE($2, last_name),
          phone = COALESCE($3, phone),
          date_of_birth = COALESCE($4, date_of_birth),
          address = COALESCE($5, address),
          city = COALESCE($6, city),
          country = COALESCE($7, country),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $8
      RETURNING id, email, first_name, last_name, phone, date_of_birth,
                address, city, country, profile_image, email_verified,
                phone_verified, status, created_at, updated_at
    `;

    const result = await pool.query(updateQuery, [
      firstName,
      lastName,
      phone,
      dateOfBirth,
      address,
      city,
      country,
      userId
    ]);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user: result.rows[0] }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: error.message
    });
  }
};

// Get user statistics
export const getUserStats = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get user statistics
    const statsQuery = `
      SELECT
        COUNT(DISTINCT t.id) as total_purchases,
        COALESCE(SUM(t.amount), 0) as total_spent,
        COUNT(DISTINCT t.competition_id) as opportunities_participated,
        COUNT(DISTINCT w.id) as prizes_won,
        COALESCE(SUM(CASE WHEN w.id IS NOT NULL THEN c.prize_value ELSE 0 END), 0) as total_winnings
      FROM transactions t
      LEFT JOIN competitions c ON t.competition_id = c.id
      LEFT JOIN competition_draws w ON c.id = w.competition_id AND w.winner_user_id = $1
      WHERE t.user_id = $1 AND t.status = 'completed'
    `;

    const statsResult = await pool.query(statsQuery, [userId]);
    const stats = statsResult.rows[0];

    // Get recent activity
    const recentActivityQuery = `
      SELECT
        'purchase' as type,
        t.id,
        t.amount,
        t.created_at,
        json_build_object(
          'competition_title', c.title,
          'ticket_count', COUNT(tk.id)
        ) as details
      FROM transactions t
      LEFT JOIN competitions c ON t.competition_id = c.id
      LEFT JOIN tickets tk ON t.ticket_id = tk.id
      WHERE t.user_id = $1 AND t.status = 'completed'
      GROUP BY t.id, t.amount, t.created_at, c.title
      ORDER BY t.created_at DESC
      LIMIT 5
    `;

    const activityResult = await pool.query(recentActivityQuery, [userId]);

    res.json({
      success: true,
      data: {
        stats: {
          totalPurchases: parseInt(stats.total_purchases),
          totalSpent: parseFloat(stats.total_spent),
          opportunitiesParticipated: parseInt(stats.opportunities_participated),
          prizesWon: parseInt(stats.prizes_won),
          totalWinnings: parseFloat(stats.total_winnings)
        },
        recentActivity: activityResult.rows
      }
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user statistics',
      error: error.message
    });
  }
};

// Get user transactions/purchase history
export const getUserTransactions = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const historyQuery = `
      SELECT
        t.id,
        t.amount,
        t.status,
        t.payment_method,
        t.created_at,
        json_agg(
          json_build_object(
            'id', tk.id,
            'competition_id', c.id,
            'competition_title', c.title,
            'prize_title', c.prize_title,
            'ticket_price', tk.purchase_price,
            'ticket_number', tk.ticket_number,
            'status', tk.status
          )
        ) as items
      FROM transactions t
      LEFT JOIN tickets tk ON t.id = tk.transaction_id
      LEFT JOIN competitions c ON t.competition_id = c.id
      WHERE t.user_id = $1
      GROUP BY t.id, t.amount, t.status, t.payment_method, t.created_at
      ORDER BY t.created_at DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(historyQuery, [userId, limit, offset]);

    // Get total count
    const countQuery = 'SELECT COUNT(*) FROM transactions WHERE user_id = $1';
    const countResult = await pool.query(countQuery, [userId]);
    const totalCount = parseInt(countResult.rows[0].count);

    res.json({
      success: true,
      data: {
        transactions: result.rows,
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
    console.error('Get user transactions error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user transactions',
      error: error.message
    });
  }
};

// Get user tickets/participations
export const getUserTickets = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10, status } = req.query;
    const offset = (page - 1) * limit;

    let participationsQuery = `
      SELECT DISTINCT
        c.id,
        c.title as title,
        c.prize_title as prize_title,
        c.prize_value,
        c.status as opportunity_status,
        c.start_date,
        c.end_date,
        c.draw_date,
        c.prize_images,
        c.metadata,
        COUNT(tk.id) as tickets_purchased,
        COUNT(tk.id) as total_tickets,
        CASE
          WHEN c.status = 'completed' AND w.id IS NOT NULL THEN 'won'
          WHEN c.status = 'completed' AND w.id IS NULL THEN 'lost'
          WHEN c.status = 'active' THEN 'active'
          ELSE 'pending'
        END as participation_status,
        w.prize_amount,
        w.winning_numbers
      FROM competitions c
      INNER JOIN tickets tk ON c.id = tk.competition_id
      INNER JOIN transactions t ON tk.transaction_id = t.id
      LEFT JOIN competition_draws w ON c.id = w.competition_id AND w.winner_user_id = $1
      WHERE t.user_id = $1 AND t.status = 'completed'
    `;

    const queryParams = [userId];
    let paramIndex = 2;

    if (status) {
      participationsQuery += ` AND c.status = $${paramIndex}`;
      queryParams.push(status);
      paramIndex++;
    }

    participationsQuery += `
      GROUP BY c.id, c.title, c.prize_title, c.prize_value, c.status,
               c.start_date, c.end_date, c.draw_date, c.prize_images, c.metadata,
               w.id, w.prize_amount, w.winning_numbers
      ORDER BY c.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    queryParams.push(limit, offset);

    const result = await pool.query(participationsQuery, queryParams);

    // Get total count
    let countQuery = `
      SELECT COUNT(DISTINCT c.id)
      FROM competitions c
      INNER JOIN tickets tk ON c.id = tk.competition_id
      INNER JOIN transactions t ON tk.transaction_id = t.id
      WHERE t.user_id = $1 AND t.status = 'completed'
    `;
    const countParams = [userId];

    if (status) {
      countQuery += ' AND c.status = $2';
      countParams.push(status);
    }

    const countResult = await pool.query(countQuery, countParams);
    const totalCount = parseInt(countResult.rows[0].count);

    res.json({
      success: true,
      data: {
        participations: result.rows,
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
    console.error('Get user tickets error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user tickets',
      error: error.message
    });
  }
};

// Social authentication (Google, Facebook)
export const socialAuth = async (req, res) => {
  try {
    const { provider, providerId, email, name, image, accessToken } = req.body;

    if (!provider || !providerId || !email) {
      return res.status(400).json({
        success: false,
        message: 'Provider, provider ID, and email are required'
      });
    }

    // Check if user already exists with this social provider
    let existingUser = await pool.query(
      'SELECT * FROM users WHERE email = $1 OR (social_provider = $2 AND social_provider_id = $3)',
      [email, provider, providerId]
    );

    let user;

    if (existingUser.rows.length > 0) {
      // User exists, update social info if needed
      user = existingUser.rows[0];

      if (!user.social_provider || !user.social_provider_id) {
        await pool.query(
          'UPDATE users SET social_provider = $1, social_provider_id = $2, avatar_url = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $4',
          [provider, providerId, image, user.id]
        );

        // Fetch updated user
        const updatedUser = await pool.query('SELECT * FROM users WHERE id = $1', [user.id]);
        user = updatedUser.rows[0];
      }
    } else {
      // Create new user
      const userId = uuidv4();
      const [firstName, ...lastNameParts] = (name || '').split(' ');
      const lastName = lastNameParts.join(' ') || '';

      const insertQuery = `
        INSERT INTO users (
          id, email, first_name, last_name, avatar_url,
          social_provider, social_provider_id, email_verified,
          status, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, true, 'active', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING id, email, first_name, last_name, phone, date_of_birth,
                 avatar_url, email_verified, phone_verified, status, created_at
      `;

      const result = await pool.query(insertQuery, [
        userId, email, firstName, lastName, image,
        provider, providerId
      ]);

      user = result.rows[0];
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        provider: 'social'
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    // Remove sensitive data
    const { password, ...userWithoutPassword } = user;

    res.status(200).json({
      success: true,
      message: 'Social authentication successful',
      data: {
        user: userWithoutPassword,
        token
      }
    });

  } catch (error) {
    console.error('Social auth error:', error);
    res.status(500).json({
      success: false,
      message: 'Social authentication failed',
      error: error.message
    });
  }
};
