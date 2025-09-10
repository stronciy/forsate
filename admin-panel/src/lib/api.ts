// Admin Panel API Configuration
// This file centralizes all API calls for the admin panel

/**
 * Get the base server URL (without /api/v1) for media files
 */
export const getBaseUrl = () => {
  // Client-side: always check hostname first to handle admin subdomain
  if (typeof window !== 'undefined') {
    // If we're on admin subdomain, always use main domain for media
    if (window.location.hostname === 'admin.forsate.com') {
      return 'https://forsate.com';
    }
    
    // For local development with .loc domains
    if (window.location.hostname === 'admin.forsate.loc') {
      return 'http://forsate.loc';
    }
    
    // For localhost development, use environment variable or relative path
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      const envApiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (envApiUrl) {
        return envApiUrl.replace('/api/v1', '');
      }
      // Fallback to localhost:5001 if env var not set
      return 'http://localhost:5001';
    }
  }

  // Server-side: use environment variable or fallback
  const envApiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (envApiUrl) {
    return envApiUrl.replace('/api/v1', '');
  }
  
  // Final fallback
  return 'http://localhost:5001';
};

/**
 * Get the correct API URL based on environment
 */
export const getApiUrl = () => {
  // Client-side: always check hostname first to handle admin subdomain
  if (typeof window !== 'undefined') {
    console.log('🌐 Current hostname:', window.location.hostname);
    
    // If we're on admin subdomain, always use main domain for API
    if (window.location.hostname === 'admin.forsate.com') {
      console.log('🔄 Admin subdomain detected, using main domain for API');
      return 'https://forsate.com/api/v1';
    }
    
    // For localhost development, use environment variable or relative path
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      const envApiUrl = process.env.NEXT_PUBLIC_API_URL;
      console.log('🏠 Localhost detected, NEXT_PUBLIC_API_URL:', envApiUrl);
      if (envApiUrl) {
        const finalUrl = envApiUrl.includes('/api/v1') ? envApiUrl : `${envApiUrl}/api/v1`;
        console.log('🔗 Using API URL:', finalUrl);
        return finalUrl;
      }
      // Fallback to localhost:5001 if env var not set
      console.log('🔗 Using fallback API URL: http://localhost:5001/api/v1');
      return 'http://localhost:5001/api/v1';
    }
  }

  // Server-side: use environment variable or fallback
  const envApiUrl = process.env.NEXT_PUBLIC_API_URL;
  console.log('🖥️ Server-side, NEXT_PUBLIC_API_URL:', envApiUrl);
  if (envApiUrl) {
    const finalUrl = envApiUrl.includes('/api/v1') ? envApiUrl : `${envApiUrl}/api/v1`;
    console.log('🔗 Using API URL:', finalUrl);
    return finalUrl;
  }

  // Final fallback
  console.log('🔗 Using fallback API URL: https://forsate.com/api/v1');
  return 'https://forsate.com/api/v1';
};

/**
 * Make an authenticated API request
 */
export async function apiRequest(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  const baseUrl = getApiUrl();
  const url = `${baseUrl}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;
  
  console.log('🚀 [API REQUEST] Starting API request...');
  console.log('🌐 [API REQUEST] Base URL:', baseUrl);
  console.log('📍 [API REQUEST] Endpoint:', endpoint);
  console.log('🔗 [API REQUEST] Full URL:', url);
  
  // Get token from localStorage
  const token = typeof window !== 'undefined' 
    ? localStorage.getItem('adminToken') || localStorage.getItem('admin_token') || 'demo-token'
    : 'demo-token';

  console.log('🔑 [API REQUEST] Token found:', token ? `${token.substring(0, 10)}...` : 'none');

  const headers = {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
    ...options.headers,
  };

  console.log('📋 [API REQUEST] Headers:', headers);
  console.log('⚙️ [API REQUEST] Method:', options.method || 'GET');
  
  if (options.body) {
    console.log('📦 [API REQUEST] Request body:', options.body);
  }

  try {
    console.log('📡 [API REQUEST] Sending fetch request...');
    const response = await fetch(url, {
      ...options,
      headers,
    });
    
    console.log('✅ [API REQUEST] Response received');
    console.log('📊 [API REQUEST] Status:', response.status);
    console.log('📊 [API REQUEST] Status Text:', response.statusText);
    console.log('📊 [API REQUEST] OK:', response.ok);
    console.log('📋 [API REQUEST] Response Headers:', Object.fromEntries(response.headers.entries()));
    
    return response;
  } catch (error) {
    console.error('💥 [API REQUEST] Fetch error:', error);
    console.error('🔍 [API REQUEST] Error details:', {
      name: error instanceof Error ? error.name : 'Unknown',
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : 'No stack trace'
    });
    throw error;
  }
}

/**
 * Admin API endpoints
 */
export const adminApi = {
  // Auth
  login: (credentials: { email: string; password: string }) =>
    apiRequest('/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  logout: () =>
    apiRequest('/admin/auth/logout', {
      method: 'POST',
    }),

  // Dashboard
  getDashboardStats: () =>
    apiRequest('/admin/dashboard/stats'),

  getRecentActivity: () =>
    apiRequest('/admin/activity/recent'),

  // Notifications
  getNotifications: () =>
    apiRequest('/admin/notifications'),

  markNotificationRead: (id: string) =>
    apiRequest(`/admin/notifications/${id}/read`, {
      method: 'PUT',
    }),

  // Organizations
  getOrganizations: () =>
    apiRequest('/organizations/admin/all'),

  updateOrganizationStatus: (orgId: string, status: string, reason?: string) =>
    apiRequest(`/organizations/admin/${orgId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, reason }),
    }),

  // Users
  getUsers: (params?: string) =>
    apiRequest(`/admin/users${params ? `?${params}` : ''}`),

  updateUser: (userId: string, userData: any) =>
    apiRequest(`/admin/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    }),

  updateUserStatus: (userId: string, statusData: any) =>
    apiRequest(`/admin/users/${userId}/status`, {
      method: 'PUT',
      body: JSON.stringify(statusData),
    }),

  deleteUser: (userId: string) =>
    apiRequest(`/admin/users/${userId}`, {
      method: 'DELETE',
    }),

  verifyUser: (userId: string) =>
    apiRequest(`/admin/users/${userId}/verify`, {
      method: 'PUT',
      body: JSON.stringify({}),
    }),

  // Competitions
  getCompetitions: () =>
    apiRequest('/admin/competitions'),

  createCompetition: (competitionData: any) =>
    apiRequest('/admin/competitions', {
      method: 'POST',
      body: JSON.stringify(competitionData),
    }),

  updateCompetitionStatus: (competitionId: string, status: string) =>
    apiRequest(`/admin/competitions/${competitionId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  // Email Settings
  getEmailSettings: () =>
    apiRequest('/admin/email-settings/default'),

  updateEmailSettings: (settings: any) =>
    apiRequest('/admin/email-settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),

  testEmailSettings: (testEmail: string) =>
    apiRequest('/admin/email-settings/test', {
      method: 'POST',
      body: JSON.stringify({ test_email: testEmail }),
    }),

  // Email Logs
  getEmailLogs: (params?: string) =>
    apiRequest(`/admin/email-logs${params ? `?${params}` : ''}`),

  retryEmail: (emailId: string) =>
    apiRequest('/admin/email-logs/retry', {
      method: 'POST',
      body: JSON.stringify({ id: emailId }),
    }),

  // Pages Management
  getPages: () =>
    apiRequest('/admin/pages'),

  getPage: (id: string) =>
    apiRequest(`/admin/pages/${id}`),

  createPage: (page: { title: string; body: string; status: string }) =>
    apiRequest('/admin/pages', {
      method: 'POST',
      body: JSON.stringify(page),
    }),

  updatePage: (id: string, page: { title: string; body: string; status: string }) =>
    apiRequest(`/admin/pages/${id}`, {
      method: 'PUT',
      body: JSON.stringify(page),
    }),

  deletePage: (id: string) =>
    apiRequest(`/admin/pages/${id}`, {
      method: 'DELETE',
    }),

  // Image Upload for Pages
  uploadPageImage: (formData: FormData) =>
    fetch(`${getApiUrl()}/admin/upload/page-image`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('adminToken')}`,
      },
      body: formData,
    }),

  deletePageImage: (filename: string) =>
    apiRequest(`/admin/upload/page-image/${filename}`, {
      method: 'DELETE',
    }),

  getPageImages: () =>
    apiRequest('/admin/upload/page-images'),

  // Menu Management
  getMenus: () =>
    apiRequest('/admin/menus'),

  getMenu: (id: string) =>
    apiRequest(`/admin/menus/${id}`),

  createMenu: (data: any) =>
    apiRequest('/admin/menus', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateMenu: (id: string, data: any) =>
    apiRequest(`/admin/menus/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteMenu: (id: string) =>
    apiRequest(`/admin/menus/${id}`, {
      method: 'DELETE',
    }),

  getMenuLocations: () =>
    apiRequest('/admin/menus/locations'),

  createMenuItem: (menuId: string, data: any) =>
    apiRequest(`/admin/menus/${menuId}/items`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateMenuItem: (id: string, data: any) =>
    apiRequest(`/admin/menus/items/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteMenuItem: (id: string) =>
    apiRequest(`/admin/menus/items/${id}`, {
      method: 'DELETE',
    }),

  reorderMenuItems: (menuId: string, items: any[]) =>
    apiRequest(`/admin/menus/${menuId}/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ items }),
    }),
};

export default adminApi;
