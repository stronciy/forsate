/**
 * I18n Helper Functions
 * Provides convenient wrapper functions for common translation scenarios
 */

import { getErrorMessage, getSuccessMessage, getMessage } from './index.js';

/**
 * Create a translation helper for a specific module
 * @param {string} moduleName - Name of the module (e.g., 'auth', 'user')
 * @returns {Object} Helper functions for the module
 */
function createModuleTranslator(moduleName) {
  return {
    /**
     * Get error message for the module
     * @param {string} key - Error key
     * @param {string} language - Language code
     * @param {Object} params - Parameters for interpolation
     * @returns {string} Error message
     */
    error: (key, language = 'en', params = {}) => {
      return getErrorMessage(key, language, params);
    },

    /**
     * Get success message for the module
     * @param {string} key - Success key
     * @param {string} language - Language code
     * @param {Object} params - Parameters for interpolation
     * @returns {string} Success message
     */
    success: (key, language = 'en', params = {}) => {
      return getSuccessMessage(key, language, params);
    },

    /**
     * Get general message for the module
     * @param {string} key - Message key
     * @param {string} language - Language code
     * @param {Object} params - Parameters for interpolation
     * @returns {string} Message
     */
    message: (key, language = 'en', params = {}) => {
      return getMessage(key, language, moduleName, params);
    }
  };
}

/**
 * Create response object with translated message
 * @param {boolean} success - Success status
 * @param {string} messageKey - Message key
 * @param {string} language - Language code
 * @param {string} messageType - Type of message ('error' or 'success')
 * @param {Object} data - Additional data to include
 * @param {Object} params - Parameters for message interpolation
 * @returns {Object} Response object
 */
function createResponse(success, messageKey, language = 'en', messageType = 'error', data = null, params = {}) {
  const response = { success };

  if (messageType === 'error') {
    response.error = getErrorMessage(messageKey, language, params);
  } else {
    response.message = getSuccessMessage(messageKey, language, params);
  }

  if (data) {
    response.data = data;
  }

  return response;
}

/**
 * Create error response
 * @param {string} messageKey - Error message key
 * @param {string} language - Language code
 * @param {Object} params - Parameters for interpolation
 * @returns {Object} Error response object
 */
function createErrorResponse(messageKey, language = 'en', params = {}) {
  return createResponse(false, messageKey, language, 'error', null, params);
}

/**
 * Create success response
 * @param {string} messageKey - Success message key
 * @param {string} language - Language code
 * @param {Object} data - Data to include in response
 * @param {Object} params - Parameters for interpolation
 * @returns {Object} Success response object
 */
function createSuccessResponse(messageKey, language = 'en', data = null, params = {}) {
  return createResponse(true, messageKey, language, 'success', data, params);
}

/**
 * Extract language from request
 * @param {Object} req - Express request object
 * @returns {string} Language code
 */
function getLanguageFromRequest(req) {
  // Try to get language from body, query, or headers
  return req.body?.lang || 
         req.query?.lang || 
         req.headers['accept-language']?.split(',')[0]?.split('-')[0] || 
         'en';
}

/**
 * Middleware to add translation helpers to request object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
function addTranslationHelpers(req, res, next) {
  const language = getLanguageFromRequest(req);
  
  req.t = {
    error: (key, params = {}) => getErrorMessage(key, language, params),
    success: (key, params = {}) => getSuccessMessage(key, language, params),
    message: (key, module = 'common', params = {}) => getMessage(key, language, module, params),
    createErrorResponse: (key, params = {}) => createErrorResponse(key, language, params),
    createSuccessResponse: (key, data = null, params = {}) => createSuccessResponse(key, language, data, params),
    language
  };
  
  next();
}

export {
  createModuleTranslator,
  createResponse,
  createErrorResponse,
  createSuccessResponse,
  getLanguageFromRequest,
  addTranslationHelpers
};