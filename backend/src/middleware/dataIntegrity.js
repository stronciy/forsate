/**
 * Data Integrity Middleware
 * Validates user data consistency across all operations
 */

import { validateUserData } from '../utils/userFields.js';

/**
 * Middleware to validate user data integrity in responses
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
export const validateUserDataIntegrity = (req, res, next) => {
  // Store original json method
  const originalJson = res.json;

  // Override json method to validate user data
  res.json = function(data) {
    try {
      // Check if response contains user data
      if (data && data.success && data.data) {
        let userData = null;

        // Extract user data from different response structures
        if (data.data.user) {
          userData = data.data.user;
        } else if (data.data.id && data.data.email) {
          userData = data.data;
        }

        // Validate user data if found
        if (userData) {
          const validation = validateUserData(userData);
          
          if (!validation.isValid) {
            console.warn('⚠️ User data validation failed:', {
              userId: userData.id,
              errors: validation.errors,
              endpoint: req.originalUrl,
              method: req.method
            });

            // In development, log detailed information
            if (process.env.NODE_ENV === 'development') {
              console.warn('User data:', userData);
            }

            // Don't fail the request, but log the issue
            // In production, you might want to send alerts to monitoring systems
          }
        }
      }
    } catch (error) {
      console.error('Data integrity validation error:', error);
      // Don't fail the request due to validation errors
    }

    // Call original json method
    return originalJson.call(this, data);
  };

  next();
};

/**
 * Middleware to validate request data before processing
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
export const validateRequestData = (req, res, next) => {
  try {
    // Validate user profile update requests
    if (req.method === 'PUT' && req.originalUrl.includes('/profile')) {
      const { first_name, last_name, email, phone, date_of_birth, gender } = req.body;

      // Check for required fields
      if (first_name !== undefined && (!first_name || first_name.trim().length === 0)) {
        return res.status(400).json({
          success: false,
          error: req.body.lang === 'ar' ? 'الاسم الأول مطلوب' : 'First name is required'
        });
      }

      if (last_name !== undefined && (!last_name || last_name.trim().length === 0)) {
        return res.status(400).json({
          success: false,
          error: req.body.lang === 'ar' ? 'اسم العائلة مطلوب' : 'Last name is required'
        });
      }

      // Validate email format if provided
      if (email !== undefined && email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({
          success: false,
          error: req.body.lang === 'ar' ? 'البريد الإلكتروني غير صحيح' : 'Invalid email format'
        });
      }

      // Validate phone format if provided
      if (phone !== undefined && phone && !/^\+?[1-9]\d{1,14}$/.test(phone.replace(/\s/g, ''))) {
        return res.status(400).json({
          success: false,
          error: req.body.lang === 'ar' ? 'رقم الهاتف غير صحيح' : 'Invalid phone number format'
        });
      }

      // Validate date of birth if provided
      if (date_of_birth !== undefined && date_of_birth) {
        const birthDate = new Date(date_of_birth);
        const today = new Date();
        
        if (isNaN(birthDate.getTime())) {
          return res.status(400).json({
            success: false,
            error: req.body.lang === 'ar' ? 'تاريخ الميلاد غير صحيح' : 'Invalid date of birth'
          });
        }

        const age = today.getFullYear() - birthDate.getFullYear();
        if (age < 13 || age > 120) {
          return res.status(400).json({
            success: false,
            error: req.body.lang === 'ar' ? 'العمر يجب أن يكون بين 13 و 120 سنة' : 'Age must be between 13 and 120 years'
          });
        }
      }

      // Validate gender if provided
      if (gender !== undefined && gender && !['male', 'female', 'other'].includes(gender)) {
        return res.status(400).json({
          success: false,
          error: req.body.lang === 'ar' ? 'الجنس غير صحيح' : 'Invalid gender value'
        });
      }
    }

    // Validate registration requests
    if (req.method === 'POST' && req.originalUrl.includes('/register')) {
      console.log('🔍 DataIntegrity middleware - Registration request body:', JSON.stringify(req.body, null, 2));
      const { firstName, lastName, email, password, phone } = req.body;
      console.log('📝 DataIntegrity middleware - Extracted fields:', { firstName, lastName, email, password: !!password, phone });

      // Helper function for error messages
      const getErrorMessage = (enMessage, arMessage, ruMessage) => {
        if (req.body.lang === 'ar') return arMessage;
        if (req.body.lang === 'ru') return ruMessage;
        return enMessage;
      };

      // Check required fields
      if (!firstName || firstName.trim().length === 0) {
        return res.status(400).json({
          success: false,
          error: getErrorMessage(
            'First name is required',
            'الاسم الأول مطلوب',
            'Имя обязательно для заполнения'
          )
        });
      }

      if (!lastName || lastName.trim().length === 0) {
        return res.status(400).json({
          success: false,
          error: getErrorMessage(
            'Last name is required',
            'اسم العائلة مطلوب',
            'Фамилия обязательна для заполнения'
          )
        });
      }

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({
          success: false,
          error: getErrorMessage(
            'Invalid email format',
            'البريد الإلكتروني غير صحيح',
            'Неверный формат email адреса'
          )
        });
      }

      if (!password || password.length < 8) {
        return res.status(400).json({
          success: false,
          error: getErrorMessage(
            'Password must be at least 8 characters',
            'كلمة المرور يجب أن تكون 8 أحرف على الأقل',
            'Пароль должен содержать не менее 8 символов'
          )
        });
      }

      if (phone && !/^\+?[1-9]\d{1,14}$/.test(phone.replace(/\s/g, ''))) {
        return res.status(400).json({
          success: false,
          error: getErrorMessage(
            'Invalid phone number format',
            'رقم الهاتف غير صحيح',
            'Неверный формат номера телефона'
          )
        });
      }
    }

  } catch (error) {
    console.error('Request data validation error:', error);
    return res.status(500).json({
      success: false,
      error: req.body.lang === 'ar' ? 'خطأ في التحقق من البيانات' : 'Data validation error'
    });
  }

  next();
};

/**
 * Middleware to log data integrity issues for monitoring
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
export const logDataIntegrityIssues = (req, res, next) => {
  // Store original json method
  const originalJson = res.json;

  // Override json method to log issues
  res.json = function(data) {
    try {
      // Log failed requests
      if (data && !data.success) {
        console.warn('❌ Request failed:', {
          endpoint: req.originalUrl,
          method: req.method,
          error: data.error,
          userId: req.user?.id,
          timestamp: new Date().toISOString()
        });
      }

      // Log successful user operations
      if (data && data.success && data.data && data.data.user) {
        console.log('✅ User operation successful:', {
          endpoint: req.originalUrl,
          method: req.method,
          userId: data.data.user.id,
          profileComplete: data.data.user.profile_complete,
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error('Logging error:', error);
    }

    // Call original json method
    return originalJson.call(this, data);
  };

  next();
};

/**
 * Comprehensive data integrity middleware that combines all validations
 */
export const dataIntegrityMiddleware = [
  validateRequestData,
  validateUserDataIntegrity,
  logDataIntegrityIssues
];
