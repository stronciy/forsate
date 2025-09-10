/**
 * Utility functions for handling image URLs
 */

/**
 * Get the base URL for the API server
 * @returns {string} Base URL
 */
export function getBaseUrl() {
  const PORT = process.env.PORT || 5000;
  return process.env.NODE_ENV === 'production' 
    ? 'https://forsate.com' 
    : `http://localhost:${PORT}`;
}

/**
 * Convert a relative image path to a full URL
 * @param {string} relativePath - The relative path to the image
 * @returns {string} Full URL to the image
 */
export function getFullImageUrl(relativePath) {
  if (!relativePath) return null;
  
  // Convert to string if it's not already
  const pathStr = typeof relativePath === 'string' ? relativePath : String(relativePath);
  
  // If it's already a full URL, return as is
  if (pathStr.startsWith('http://') || pathStr.startsWith('https://')) {
    return pathStr;
  }
  
  const baseUrl = getBaseUrl();
  
  // Remove leading slash if present to avoid double slashes
  const cleanPath = pathStr.startsWith('/') ? pathStr.slice(1) : pathStr;
  
  return `${baseUrl}/${cleanPath}`;
}

/**
 * Convert multiple image paths to full URLs
 * @param {Array} imagePaths - Array of relative image paths
 * @returns {Array} Array of full URLs
 */
export function getFullImageUrls(imagePaths) {
  if (!Array.isArray(imagePaths)) return [];
  
  return imagePaths.map(path => getFullImageUrl(path)).filter(Boolean);
}

/**
 * Process image object with multiple sizes and convert paths to full URLs
 * @param {Object} imageObj - Image object with different size variants
 * @returns {Object} Image object with full URLs
 */
export function processImageUrls(imageObj) {
  if (!imageObj || typeof imageObj !== 'object') return imageObj;
  
  const processed = { ...imageObj };
  
  // Handle nested urls object
  if (imageObj.urls && typeof imageObj.urls === 'object') {
    processed.urls = {};
    Object.keys(imageObj.urls).forEach(size => {
      processed.urls[size] = getFullImageUrl(imageObj.urls[size]);
    });
  }
  
  // Handle direct size properties
  const sizeProperties = ['original', 'large', 'medium', 'small', 'thumb'];
  sizeProperties.forEach(size => {
    if (imageObj[size]) {
      processed[size] = getFullImageUrl(imageObj[size]);
    }
  });
  
  // Handle main url and thumbnail properties
  if (imageObj.url) {
    processed.url = getFullImageUrl(imageObj.url);
  }
  
  if (imageObj.thumbnail) {
    processed.thumbnail = getFullImageUrl(imageObj.thumbnail);
  }
  
  return processed;
}