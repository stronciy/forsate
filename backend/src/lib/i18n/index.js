/**
 * Backend Internationalization Library
 * Provides translation support for backend messages and error handling
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Supported languages
const SUPPORTED_LANGUAGES = ['en', 'ar', 'ru'];
const DEFAULT_LANGUAGE = 'en';

// Cache for loaded translations
const translationsCache = new Map();

/**
 * Load translations for a specific language and module
 * @param {string} language - Language code (en, ar, ru)
 * @param {string} module - Module name (auth, common, etc.)
 * @returns {Object} Translation object
 */
function loadTranslations(language, module) {
  const cacheKey = `${language}_${module}`;
  
  if (translationsCache.has(cacheKey)) {
    return translationsCache.get(cacheKey);
  }

  try {
    const translationPath = path.join(__dirname, 'locales', language, `${module}.json`);
    
    if (!fs.existsSync(translationPath)) {
      console.warn(`Translation file not found: ${translationPath}`);
      return {};
    }

    const translations = JSON.parse(fs.readFileSync(translationPath, 'utf8'));
    translationsCache.set(cacheKey, translations);
    return translations;
  } catch (error) {
    console.error(`Error loading translations for ${language}/${module}:`, error);
    return {};
  }
}

/**
 * Get translated message
 * @param {string} key - Translation key
 * @param {string} language - Language code
 * @param {string} module - Module name
 * @param {Object} params - Parameters for interpolation
 * @returns {string} Translated message
 */
function getMessage(key, language = DEFAULT_LANGUAGE, module = 'common', params = {}) {
  // Validate language
  if (!SUPPORTED_LANGUAGES.includes(language)) {
    language = DEFAULT_LANGUAGE;
  }

  const translations = loadTranslations(language, module);
  let message = translations[key];

  // Fallback to default language if translation not found
  if (!message && language !== DEFAULT_LANGUAGE) {
    const defaultTranslations = loadTranslations(DEFAULT_LANGUAGE, module);
    message = defaultTranslations[key];
  }

  // Final fallback to the key itself
  if (!message) {
    console.warn(`Translation not found: ${key} for ${language}/${module}`);
    message = key;
  }

  // Simple parameter interpolation
  if (params && typeof message === 'string') {
    Object.keys(params).forEach(param => {
      message = message.replace(new RegExp(`{{${param}}}`, 'g'), params[param]);
    });
  }

  return message;
}

/**
 * Get error message with fallback support
 * @param {string} key - Error key
 * @param {string} language - Language code
 * @param {Object} params - Parameters for interpolation
 * @returns {string} Error message
 */
function getErrorMessage(key, language = DEFAULT_LANGUAGE, params = {}) {
  return getMessage(key, language, 'errors', params);
}

/**
 * Get success message
 * @param {string} key - Success message key
 * @param {string} language - Language code
 * @param {Object} params - Parameters for interpolation
 * @returns {string} Success message
 */
function getSuccessMessage(key, language = DEFAULT_LANGUAGE, params = {}) {
  return getMessage(key, language, 'success', params);
}

/**
 * Clear translation cache (useful for development)
 */
function clearCache() {
  translationsCache.clear();
}

/**
 * Get all supported languages
 * @returns {Array} Array of supported language codes
 */
function getSupportedLanguages() {
  return [...SUPPORTED_LANGUAGES];
}

/**
 * Extract language from request headers
 * @param {Object} req - Express request object
 * @returns {string} Language code
 */
function getLanguageFromRequest(req) {
  const acceptLanguage = req.headers['accept-language'];
  console.log('🌐 Accept-Language header:', acceptLanguage);
  
  if (!acceptLanguage) {
    console.log('🌐 No Accept-Language header, using default:', DEFAULT_LANGUAGE);
    return DEFAULT_LANGUAGE;
  }

  // Parse Accept-Language header
  const languages = acceptLanguage
    .split(',')
    .map(lang => {
      const [code, quality = '1'] = lang.trim().split(';q=');
      return {
        code: code.split('-')[0].toLowerCase(), // Extract main language code
        quality: parseFloat(quality)
      };
    })
    .sort((a, b) => b.quality - a.quality); // Sort by quality

  console.log('🌐 Parsed languages:', languages);

  // Find first supported language
  for (const lang of languages) {
    if (SUPPORTED_LANGUAGES.includes(lang.code)) {
      console.log('🌐 Selected language:', lang.code);
      return lang.code;
    }
  }

  console.log('🌐 No supported language found, using default:', DEFAULT_LANGUAGE);
  return DEFAULT_LANGUAGE;
}

/**
 * Alias for getMessage - commonly used shorthand
 * @param {string} key - Translation key
 * @param {string} language - Language code
 * @param {string} module - Module name
 * @param {Object} params - Parameters for interpolation
 * @returns {string} Translated message
 */
const t = getMessage;

export {
  getMessage,
  getErrorMessage,
  getSuccessMessage,
  clearCache,
  getSupportedLanguages,
  getLanguageFromRequest,
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
  t
};