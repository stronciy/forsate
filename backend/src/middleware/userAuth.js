import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import path from 'path';
import { pool } from '../config/postgres.js';

// Load .env from project root
if (process.env.NODE_ENV === 'production') {
  dotenv.config({ path: path.join(process.cwd(), '.env.production') });
} else {
  dotenv.config({ path: path.join(process.cwd(), '.env') });
}

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Middleware to authenticate user tokens
export const authenticateUser = async (req, res, next) => {
  try {
    console.log('🔐 UserAuth middleware - checking token for:', req.method, req.path);
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('❌ No valid auth header found');
      return res.status(401).json({
        success: false,
        error: 'Access token required'
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify JWT token
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (jwtError) {
      console.error('JWT verification error:', jwtError.message);
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired token'
      });
    }

    // Check if token type is user
    if (decoded.type !== 'user') {
      return res.status(401).json({
        success: false,
        error: 'Invalid token type'
      });
    }

    // Get user from database
    const userResult = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.phone,
             u.avatar_url, u.email_verified, u.status, u.is_active,
             u.last_login, u.created_at
      FROM users u
      WHERE u.id = $1 AND (u.is_active = true OR u.status = 'active')
    `, [decoded.id]);

    if (userResult.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: 'User not found or inactive'
      });
    }

    const user = userResult.rows[0];

    // Note: JWT tokens are stateless and don't need session validation
    // The token expiration is handled by JWT itself

    // Add user info to request object
    req.user = {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      phone: user.phone,
      avatarUrl: user.avatar_url,
      emailVerified: user.email_verified,
      status: user.status,
      lastLogin: user.last_login,
      createdAt: user.created_at
    };

    next();

  } catch (error) {
    console.error('User authentication error:', error);
    res.status(500).json({
      success: false,
      error: 'Authentication error'
    });
  }
};

// Middleware to check if user email is verified
export const requireEmailVerification = (req, res, next) => {
  if (!req.user.emailVerified) {
    return res.status(403).json({
      success: false,
      error: req.query.lang === 'ar' 
        ? 'يرجى تأكيد بريدك الإلكتروني أولاً'
        : 'Please verify your email first',
      code: 'EMAIL_NOT_VERIFIED'
    });
  }
  next();
};

// Optional authentication - doesn't fail if no token provided
export const optionalUserAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // No token provided, continue without user info
      req.user = null;
      return next();
    }

    const token = authHeader.substring(7);

    // Verify JWT token
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (jwtError) {
      // Invalid token, continue without user info
      req.user = null;
      return next();
    }

    // Check if token type is user
    if (decoded.type !== 'user') {
      req.user = null;
      return next();
    }

    // Get user from database
    const userResult = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.phone,
             u.avatar_url, u.email_verified, u.status, u.is_active,
             u.last_login, u.created_at
      FROM users u
      WHERE u.id = $1 AND (u.is_active = true OR u.status = 'active')
    `, [decoded.id]);

    if (userResult.rows.length === 0) {
      req.user = null;
      return next();
    }

    const user = userResult.rows[0];

    // Add user info to request object
    req.user = {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      phone: user.phone,
      avatarUrl: user.avatar_url,
      emailVerified: user.email_verified,
      status: user.status,
      lastLogin: user.last_login,
      createdAt: user.created_at
    };

    next();

  } catch (error) {
    console.error('Optional user authentication error:', error);
    // Don't fail on optional auth errors
    req.user = null;
    next();
  }
};
