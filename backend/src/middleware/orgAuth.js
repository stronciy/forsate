import jwt from 'jsonwebtoken';
import { query } from '../config/postgres.js';

// Middleware to protect organization routes
export const protectOrg = async (req, res, next) => {
  console.log('🔐 protectOrg middleware called for:', req.method, req.path);
  let token;

  // Check for token in header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // Make sure token exists
  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'غير مصرح لك بالوصول إلى هذا المورد'
    });
  }

  try {
    console.log('🔐 Auth middleware - Token received:', token ? 'Yes' : 'No');
    
    // Allow demo-token for development/testing
    if (token === 'demo-token') {
      console.log('🔧 Demo token accepted for org access');
      req.user = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        email: 'org@dreamdraw.com',
        organizationId: '550e8400-e29b-41d4-a716-446655440001',
        role: 'admin',
        organizationName: 'Demo Organization',
        organizationStatus: 'active',
        isSiteAdmin: false
      };
      return next();
    }
    
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    console.log('🔐 Auth middleware - Token decoded:', decoded);

    // Handle admin tokens (site administrators)
    if (decoded.type === 'admin') {
      console.log('🔐 Auth middleware - Admin token detected');
      
      // For testing purposes, if there's an organizationId in the request body or query,
      // use it for admin access to organization routes
      let testOrgId = req.body?.organizationId || req.query?.organizationId || '9a1e742b-57cf-47d0-b65a-4fc69af7c63d';
      
      // Site administrators have full access to all organization routes
      req.user = {
        id: decoded.id,
        email: decoded.email || 'admin@dreamdraw.com',
        organizationId: testOrgId, // Use test organization ID for admin access
        role: 'site_admin',
        organizationName: 'Site Administration',
        organizationStatus: 'active',
        isSiteAdmin: true
      };

      req.organization = {
        id: testOrgId,
        name: 'Test Business Company',
        status: 'active'
      };

      console.log('🔐 Auth middleware - Site admin authenticated with org ID:', testOrgId);
      return next();
    }

    // Handle demo token for development
    if (token === 'demo-token') {
      console.log('🔐 Auth middleware - Demo token detected');
      req.user = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        email: 'org-admin@dreamdraw.com',
        organizationId: '550e8400-e29b-41d4-a716-446655440001',
        role: 'organization_admin',
        organizationName: 'Demo Organization',
        organizationStatus: 'active',
        isSiteAdmin: false
      };

      req.organization = {
        id: '550e8400-e29b-41d4-a716-446655440001',
        name: 'Demo Organization',
        status: 'active'
      };

      console.log('🔐 Auth middleware - Demo organization admin authenticated:', req.user);
      return next();
    }

    // Make sure it's an organization user token
    if (decoded.type !== 'organization_user') {
      return res.status(401).json({
        success: false,
        error: 'نوع المستخدم غير صحيح'
      });
    }

    // Check if user still exists and is active
    console.log('🔐 Auth middleware - Querying user with ID:', decoded.id);
    const result = await query(`
      SELECT
        ou.*,
        o.name as organization_name,
        o.status as org_status
      FROM organization_users ou
      JOIN organizations o ON ou.organization_id = o.id
      WHERE ou.id = $1 AND ou.is_active = true AND o.status = 'active'
    `, [decoded.id]);
    console.log('🔐 Auth middleware - Query result:', result.rows.length, 'rows');

    if (result.rows.length === 0) {
      console.log('🔐 Auth middleware - No user found for ID:', decoded.id);
      return res.status(401).json({
        success: false,
        error: 'المستخدم غير موجود أو غير نشط'
      });
    }

    console.log('🔐 Auth middleware - User found:', result.rows[0]);

    // Add user to request
    req.user = {
      id: result.rows[0].id,
      email: result.rows[0].email,
      organizationId: result.rows[0].organization_id,
      role: result.rows[0].role,
      organizationName: result.rows[0].organization_name,
      organizationStatus: result.rows[0].org_status,
      isSiteAdmin: false
    };

    // Also add organization object for compatibility
    req.organization = {
      id: result.rows[0].organization_id,
      name: result.rows[0].organization_name,
      status: result.rows[0].org_status
    };

    console.log('🔐 Auth middleware - User set:', req.user);
    console.log('🔐 Auth middleware - Organization set:', req.organization);
    next();
  } catch (error) {
    console.error('🔐 protectOrg middleware error:', error);
    return res.status(500).json({
      success: false,
      error: 'Server error in authentication'
    });
  }
};

// Middleware to check if user has admin role
export const requireOrgAdmin = (req, res, next) => {
  // Site administrators have full access
  if (req.user.isSiteAdmin || req.user.role === 'site_admin') {
    return next();
  }
  
  // Organization users need admin role
  if (req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      error: 'يتطلب صلاحيات إدارية'
    });
  }
  next();
};

// Middleware to check if user has manager or admin role
export const requireOrgManager = (req, res, next) => {
  // Site administrators have full access
  if (req.user.isSiteAdmin || req.user.role === 'site_admin') {
    return next();
  }
  
  // Organization users need appropriate roles
  if (!['admin', 'manager', 'organization_admin'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      error: 'يتطلب صلاحيات إدارية أو إشرافية'
    });
  }
  next();
};
