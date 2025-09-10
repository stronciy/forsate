import centralizedEmailService from './src/services/centralizedEmailService.js';

/**
 * Script to clear email service cache
 */
async function clearEmailCache() {
  try {
    console.log('🧹 Clearing email service cache...');
    
    // Clear all cached transporters
    centralizedEmailService.clearCache();
    
    console.log('✅ Email service cache cleared successfully');
    console.log('🔄 Next email send will use fresh settings from database');
    
  } catch (error) {
    console.error('❌ Error clearing email cache:', error);
    throw error;
  }
}

// Run the script
clearEmailCache().catch(console.error);