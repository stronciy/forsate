/**
 * Unified user fields and formatting utilities
 * Ensures consistency across all user-related SQL queries and responses
 */

// Standard user fields for SELECT queries
export const USER_FIELDS = `
  id, email, first_name, last_name, phone, date_of_birth, gender,
  avatar_url, avatar_approved, email_verified, phone_verified,
  is_active, profile_complete, social_provider, social_provider_id,
  created_at, updated_at, last_login
`;

// Essential user fields for basic operations
export const USER_FIELDS_BASIC = `
  id, email, first_name, last_name, phone, email_verified,
  is_active, profile_complete, created_at
`;

// User fields for registration response
export const USER_FIELDS_REGISTRATION = `
  id, email, first_name, last_name, phone, email_verified, phone_verified,
  is_active, profile_complete, status, created_at
`;

// User fields for profile operations
export const USER_FIELDS_PROFILE = `
  id, email, first_name, last_name, phone, date_of_birth, gender,
  avatar_url, avatar_approved, email_verified, phone_verified,
  is_active, profile_complete, social_provider, created_at, updated_at
`;

/**
 * Format user data for API response with consistent field mapping
 * @param {Object} user - Raw user data from database
 * @param {Object} options - Formatting options
 * @returns {Object} Formatted user object
 */
export const formatUserResponse = (user, options = {}) => {
  const {
    includePrivateFields = false,
    includeTimestamps = true,
    includeSocialProvider = true
  } = options;

  const formattedUser = {
    id: user.id,
    email: user.email,
    first_name: user.first_name,
    last_name: user.last_name,
    phone: user.phone,
    date_of_birth: user.date_of_birth ? user.date_of_birth.toISOString().split('T')[0] : null,
    gender: user.gender || null,
    // Only show avatar if approved or if user owns the profile
    avatar_url: (user.avatar_approved || includePrivateFields) ? (user.avatar_url || null) : null,
    email_verified: user.email_verified || false,
    phone_verified: user.phone_verified || false,
    is_active: user.is_active !== undefined ? user.is_active : true,
    profile_complete: user.profile_complete || false
  };

  // Add social provider info if available and requested
  if (includeSocialProvider && user.social_provider) {
    formattedUser.social_provider = user.social_provider;
  }

  // Add timestamps if requested
  if (includeTimestamps) {
    formattedUser.created_at = user.created_at;
    if (user.updated_at) {
      formattedUser.updated_at = user.updated_at;
    }
    if (user.last_login) {
      formattedUser.last_login = user.last_login;
    }
  }

  // Add status field for registration/auth responses
  if (user.status) {
    formattedUser.status = user.status;
  }

  // Debug logging
  if (process.env.NODE_ENV === 'development') {
    console.log('🔍 formatUserResponse - Input user.is_active:', user.is_active);
    console.log('🔍 formatUserResponse - Output formattedUser.is_active:', formattedUser.is_active);
    console.log('🔍 formatUserResponse - Final keys:', Object.keys(formattedUser));
  }

  return formattedUser;
};

/**
 * Format user data for authentication responses (login, register, OAuth)
 * @param {Object} user - Raw user data from database
 * @param {boolean} isNewUser - Whether this is a new user registration
 * @returns {Object} Formatted user object for auth responses
 */
export const formatAuthUserResponse = (user, isNewUser = false) => {
  return formatUserResponse(user, {
    includePrivateFields: true, // User can see their own private fields
    includeTimestamps: true,
    includeSocialProvider: true
  });
};

/**
 * Format user data for profile responses (own profile)
 * @param {Object} user - Raw user data from database
 * @returns {Object} Formatted user object for profile responses
 */
export const formatProfileResponse = (user) => {
  return formatUserResponse(user, {
    includePrivateFields: true, // User can see their own private fields
    includeTimestamps: true,
    includeSocialProvider: true
  });
};

/**
 * Format user data for public responses (other users' profiles)
 * @param {Object} user - Raw user data from database
 * @returns {Object} Formatted user object for public responses
 */
export const formatPublicUserResponse = (user) => {
  return formatUserResponse(user, {
    includePrivateFields: false, // Hide private fields for other users
    includeTimestamps: false,
    includeSocialProvider: false
  });
};

/**
 * Build dynamic UPDATE query for user profile
 * @param {Object} updateData - Data to update
 * @param {number} startParamIndex - Starting parameter index for SQL query
 * @returns {Object} { updates: string[], values: any[], paramCount: number }
 */
export const buildUserUpdateQuery = (updateData, startParamIndex = 1) => {
  const updates = [];
  const values = [];
  let paramCount = startParamIndex;

  // Map of allowed fields and their validation
  const allowedFields = {
    first_name: (value) => value && value.trim().length > 0,
    last_name: (value) => value && value.trim().length > 0,
    phone: (value) => true, // Allow null/empty phone
    date_of_birth: (value) => value === null || value === '' || !isNaN(Date.parse(value)),
    gender: (value) => true, // Allow null/empty gender
    avatar_url: (value) => true, // Allow null/empty avatar
    avatar_approved: (value) => typeof value === 'boolean',
    email_verified: (value) => typeof value === 'boolean',
    phone_verified: (value) => typeof value === 'boolean',
    profile_complete: (value) => typeof value === 'boolean',
    is_active: (value) => typeof value === 'boolean'
  };

  // Process each field
  Object.entries(updateData).forEach(([key, value]) => {
    if (allowedFields[key] && allowedFields[key](value)) {
      updates.push(`${key} = $${paramCount}`);
      values.push(value === '' ? null : value); // Convert empty strings to null
      paramCount++;
    }
  });

  // Always update the updated_at timestamp
  updates.push(`updated_at = CURRENT_TIMESTAMP`);

  return { updates, values, paramCount };
};

/**
 * Validate user data for consistency
 * @param {Object} user - User data to validate
 * @returns {Object} { isValid: boolean, errors: string[] }
 */
export const validateUserData = (user) => {
  const errors = [];

  // Required fields
  if (!user.id) errors.push('User ID is required');
  if (!user.email) errors.push('Email is required');

  // Email format validation
  if (user.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) {
    errors.push('Invalid email format');
  }

  // Boolean field validation
  const booleanFields = ['email_verified', 'phone_verified', 'is_active', 'profile_complete', 'avatar_approved'];
  booleanFields.forEach(field => {
    if (user[field] !== undefined && typeof user[field] !== 'boolean') {
      errors.push(`${field} must be a boolean`);
    }
  });

  // Date validation
  if (user.date_of_birth && user.date_of_birth !== null && isNaN(Date.parse(user.date_of_birth))) {
    errors.push('Invalid date_of_birth format');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

/**
 * Check if user profile is complete
 * @param {Object} user - User data
 * @returns {boolean} Whether profile is complete
 */
export const isProfileComplete = (user) => {
  // For OAuth users, only require basic fields since additional data is optional
  if (user.social_provider) {
    return !!(
      user.first_name &&
      user.last_name &&
      user.email &&
      user.email_verified
    );
  }
  
  // For regular users, require all fields
  return !!(
    user.first_name &&
    user.last_name &&
    user.email &&
    user.phone &&
    user.date_of_birth &&
    user.email_verified
  );
};

/**
 * Determine if user needs profile completion
 * @param {Object} user - User data
 * @returns {boolean} Whether user needs to complete profile
 */
export const needsProfileCompletion = (user) => {
  // For OAuth users, profile is considered complete with basic info
  if (user.social_provider) {
    return false;
  }
  
  return !user.profile_complete || !isProfileComplete(user);
};
