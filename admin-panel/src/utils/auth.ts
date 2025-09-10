// Authentication utilities for the admin panel

export interface TokenInfo {
  token: string | null;
  isValid: boolean;
  isExpired: boolean;
  needsRefresh: boolean;
}

/**
 * Check if a JWT token is expired
 */
export function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const currentTime = Math.floor(Date.now() / 1000);
    return payload.exp < currentTime;
  } catch (error) {
    console.warn('Error parsing token:', error);
    return true; // Treat invalid tokens as expired
  }
}

/**
 * Check if a JWT token will expire soon (within 5 minutes)
 */
export function isTokenExpiringSoon(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const currentTime = Math.floor(Date.now() / 1000);
    const fiveMinutesFromNow = currentTime + (5 * 60);
    return payload.exp < fiveMinutesFromNow;
  } catch (error) {
    console.warn('Error parsing token:', error);
    return true;
  }
}

/**
 * Get token from localStorage with fallback support
 */
export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;

  // Try both token keys for compatibility
  return localStorage.getItem('token') || localStorage.getItem('adminToken');
}

/**
 * Set token in localStorage with sync to both keys
 */
export function setAuthToken(token: string): void {
  if (typeof window === 'undefined') return;

  // Store in both keys for compatibility
  localStorage.setItem('token', token);
  localStorage.setItem('adminToken', token);
}

/**
 * Get comprehensive token information
 */
export function getTokenInfo(): TokenInfo {
  const token = getAuthToken();

  if (!token || token === 'demo-token') {
    return {
      token: null,
      isValid: false,
      isExpired: true,
      needsRefresh: true,
    };
  }

  const expired = isTokenExpired(token);
  const expiringSoon = isTokenExpiringSoon(token);

  return {
    token,
    isValid: !expired,
    isExpired: expired,
    needsRefresh: expired || expiringSoon,
  };
}

/**
 * Make an authenticated API request with automatic token validation
 */
export async function authenticatedFetch(
  url: string, 
  options: RequestInit = {}
): Promise<Response> {
  const tokenInfo = getTokenInfo();
  
  if (!tokenInfo.isValid) {
    throw new Error('No valid authentication token available');
  }

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${tokenInfo.token}`,
    ...options.headers,
  };

  return fetch(url, {
    ...options,
    headers,
  });
}

/**
 * Handle API response errors consistently
 */
export function handleApiError(error: any, context: string = 'API request'): void {
  if (error instanceof TypeError && error.message.includes('fetch')) {
    console.warn(`${context}: Network error - unable to connect to server`);
  } else if (error.message?.includes('authentication')) {
    console.warn(`${context}: Authentication error - token may be expired`);
  } else {
    console.error(`${context}: Unexpected error:`, error);
  }
}

/**
 * Check if the current user is authenticated
 */
export function isAuthenticated(): boolean {
  const tokenInfo = getTokenInfo();
  return tokenInfo.isValid;
}

/**
 * Clear authentication data
 */
export function clearAuth(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('token');
  }
}

/**
 * Redirect to login if not authenticated
 */
export function requireAuth(): boolean {
  if (!isAuthenticated()) {
    if (typeof window !== 'undefined') {
      window.location.href = 'https://forsate.com/en';
    }
    return false;
  }
  return true;
}
