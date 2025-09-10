import jwt from 'jsonwebtoken';
import { pool } from '../config/postgres.js';

// Protect routes - verify JWT token
export const protect = async (req, res, next) => {
  return authenticateToken(req, res, next);
};

export const authenticateToken = async (req, res, next) => {
  let token;

  console.log('🔐 Auth middleware - checking token for:', req.method, req.path);

  // Check for token in headers
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
    console.log('🎫 Token found in headers:', token.substring(0, 20) + '...');
  }

  // Check for token in cookies (if using cookies)
  if (!token && req.cookies && req.cookies.token) {
    token = req.cookies.token;
    console.log('🍪 Token found in cookies');
  }

  if (!token) {
    console.log('❌ No token found');
    return res.status(401).json({
      success: false,
      error: 'Not authorized to access this route'
    });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('🔍 Decoded token:', { id: decoded.id, type: decoded.type, role: decoded.role });

    let user = null;

    // Check if this is an organization user token
    if (decoded.type === 'organization_user') {
      const orgUserQuery = `
        SELECT ou.id, ou.email, ou.first_name, ou.last_name, ou.role,
               ou.organization_id, ou.is_active, ou.created_at, ou.updated_at,
               o.name as organization_name
        FROM organization_users ou
        LEFT JOIN organizations o ON ou.organization_id = o.id
        WHERE ou.id = $1 AND ou.is_active = true
      `;

      const orgUserResult = await pool.query(orgUserQuery, [decoded.id]);
      console.log('Organization user lookup for ID:', decoded.id, 'Found:', orgUserResult.rows.length, 'users');
      
      if (orgUserResult.rows.length > 0) {
        user = orgUserResult.rows[0];
        // Use role from database, not from token
        user.role = orgUserResult.rows[0].role;
        console.log('Organization user found:', user.email, 'Role from DB:', user.role);
      }
    } else {
      // Regular user lookup
      const userQuery = `
        SELECT id, email, first_name, last_name, phone, date_of_birth,
               avatar_url, email_verified, phone_verified,
               is_active, last_login, created_at, updated_at
        FROM users
        WHERE id = $1 AND is_active = true
      `;

      const userResult = await pool.query(userQuery, [decoded.id]);
      console.log('Regular user lookup for ID:', decoded.id, 'Found:', userResult.rows.length, 'users');
      
      if (userResult.rows.length > 0) {
        user = userResult.rows[0];
        console.log('Regular user found:', user.email);
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'No user found with this token'
      });
    }

    // Add user to request object
    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(401).json({
      success: false,
      error: 'Not authorized to access this route'
    });
  }
};

// Authorize specific roles
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized to access this route'
      });
    }

    console.log('🔐 Role check - Required roles:', roles, 'User role:', req.user.role);
    
    if (!roles.includes(req.user.role)) {
      console.log('❌ Role authorization failed');
      return res.status(403).json({
        success: false,
        error: `User role '${req.user.role}' is not authorized to access this route`
      });
    }

    console.log('✅ Role authorization successful');
    next();
  };
};

// Alias for authorize function
export const requireRole = authorize;

// Generate JWT token
export const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

// Generate refresh token
export const generateRefreshToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRE || '30d'
  });
};

// Verify refresh token
export const verifyRefreshToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch (error) {
    throw new Error('Invalid refresh token');
  }
};

// Universal authentication middleware - handles both user and admin tokens
export const universalAuth = async (req, res, next) => {
  try {
    let token;

    console.log('🔐 Universal auth middleware - checking token for:', req.method, req.path);

    // Check for token in headers
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
      console.log('🎫 Token found in headers:', token.substring(0, 20) + '...');
    }

    // Check for token in cookies (if using cookies)
    if (!token && req.cookies && req.cookies.token) {
      token = req.cookies.token;
      console.log('🍪 Token found in cookies');
    }

    if (!token) {
      console.log('❌ No token found');
      return res.status(401).json({
        success: false,
        error: 'Not authorized to access this route'
      });
    }

    // Allow demo-token for development/testing
    if (token === 'demo-token') {
      console.log('🔧 Demo token accepted for universal access');
      req.admin = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        email: 'admin@dreamdraw.com',
        type: 'admin',
        role: 'admin'
      };
      return next();
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('🔍 Decoded token:', { id: decoded.id, type: decoded.type, role: decoded.role });

    // Handle admin tokens (not linked to user database)
    if (decoded.type === 'admin') {
      console.log('✅ Admin token detected');
      req.admin = decoded;
      req.user = null; // Clear user to avoid confusion
      return next();
    }

    // Handle organization user tokens
    if (decoded.type === 'organization_user') {
      const orgUserQuery = `
        SELECT ou.id, ou.email, ou.first_name, ou.last_name, ou.role,
               ou.organization_id, ou.is_active, ou.created_at, ou.updated_at,
               o.name as organization_name
        FROM organization_users ou
        LEFT JOIN organizations o ON ou.organization_id = o.id
        WHERE ou.id = $1 AND ou.is_active = true
      `;

      const orgUserResult = await pool.query(orgUserQuery, [decoded.id]);
      console.log('Organization user lookup for ID:', decoded.id, 'Found:', orgUserResult.rows.length, 'users');
      
      if (orgUserResult.rows.length > 0) {
        const user = orgUserResult.rows[0];
        user.role = orgUserResult.rows[0].role; // Use role from database
        console.log('Organization user found:', user.email, 'Role from DB:', user.role);
        req.user = user;
        req.admin = null; // Clear admin to avoid confusion
        return next();
      }
    }

    // Handle regular user tokens
    if (!decoded.type || decoded.type === 'user') {
      const userQuery = `
        SELECT id, email, first_name, last_name, phone, date_of_birth,
               avatar_url, email_verified, phone_verified,
               is_active, last_login, created_at, updated_at
        FROM users
        WHERE id = $1 AND is_active = true
      `;

      const userResult = await pool.query(userQuery, [decoded.id]);
      console.log('Regular user lookup for ID:', decoded.id, 'Found:', userResult.rows.length, 'users');
      
      if (userResult.rows.length > 0) {
        const user = userResult.rows[0];
        console.log('Regular user found:', user.email);
        req.user = user;
        req.admin = null; // Clear admin to avoid confusion
        return next();
      }
    }

    // No valid user found
    return res.status(401).json({
      success: false,
      error: 'No user found with this token'
    });
  } catch (error) {
    console.error('Universal auth middleware error:', error);
    return res.status(401).json({
      success: false,
      error: 'Invalid token'
    });
  }
};

// Admin only middleware - for admin panel access
export const adminOnly = async (req, res, next) => {
  try {
    // Check for authorization header
    if (!req.headers.authorization) {
      return res.status(401).json({
        success: false,
        error: 'Not authorized to access this route'
      });
    }

    // Extract token from header
    const token = req.headers.authorization.split(' ')[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'No token provided'
      });
    }

    // Allow demo-token for development/testing
    if (token === 'demo-token') {
      console.log('🔧 Demo token accepted for admin access');
      req.admin = {
        id: '72506c1d-1dca-4c15-b29d-7a2be798ddbf',
        email: 'admin@dreamdraw.com',
        type: 'admin',
        role: 'admin'
      };
      return next();
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    console.log('🔍 Admin token check:', { id: decoded.id, type: decoded.type, role: decoded.role });

    // Check if this is an admin token
    if (decoded.type === 'admin' && (decoded.role === 'admin' || decoded.role === 'super_admin')) {
      console.log('✅ Admin token validated');
      req.admin = decoded;
      return next();
    }

    // Check if this is an organization user with admin role
    if (decoded.type === 'organization_user') {
      // Validate organization user in database
      const orgUserQuery = `
        SELECT ou.id, ou.email, ou.first_name, ou.last_name, ou.role,
               ou.organization_id, ou.is_active
        FROM organization_users ou
        WHERE ou.id = $1 AND ou.is_active = true AND ou.role = 'admin'
      `;

      const orgUserResult = await pool.query(orgUserQuery, [decoded.id]);
      
      if (orgUserResult.rows.length > 0) {
        console.log('✅ Organization admin validated:', orgUserResult.rows[0].email);
        req.admin = {
          ...decoded,
          ...orgUserResult.rows[0]
        };
        return next();
      }
    }

    return res.status(403).json({
      success: false,
      error: 'Admin access required'
    });
  } catch (error) {
    console.error('Admin middleware error:', error);
    return res.status(401).json({
      success: false,
      error: 'Invalid admin token'
    });
  }
};
