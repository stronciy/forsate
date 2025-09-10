import axios from 'axios';

// Function to get the base URL for media files (without /api/v1)
export const getBaseUrl = () => {
  // Check if we're on the server side
  if (typeof window === 'undefined') {
    // Server-side: use internal URL (Docker or localhost)
    const internalUrl = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'https://forsate.com/api/v1';
    return internalUrl.replace('/api/v1', '');
  }

  // Client-side: prioritize environment variable from .env
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (apiUrl) {
    return apiUrl.replace('/api/v1', '');
  }

  // Fallback logic based on current domain
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:5001';
    }
    if (hostname === 'forsate.loc') {
      return 'http://forsate.loc';
    }
    if (hostname === 'forsate.com' || hostname === 'www.forsate.com') {
      return 'https://forsate.com';
    }
  }

  // Final fallback
  return 'https://forsate.com';
};

// Universal function to get correct image URL
export const getImageUrl = (image: string | { url?: string | { large?: string; medium?: string; small?: string; thumb?: string; original?: string }; image_urls?: any; large?: string; medium?: string; small?: string; thumb?: string; original?: string } | any): string => {
  const baseUrl = getBaseUrl();
  
  // Handle string URLs
  if (typeof image === 'string') {
    if (image.startsWith('http')) {
      return image;
    }
    return `${baseUrl}${image.startsWith('/') ? image : '/' + image}`;
  }
  
  // Handle object with url property
  if (image && typeof image === 'object') {
    // Check for image_urls structure (from backend)
    if (image.image_urls) {
      const imageUrl = image.image_urls.medium || image.image_urls.large || image.image_urls.original || image.image_urls.small || image.image_urls.thumb;
      if (imageUrl) {
        return imageUrl.startsWith('http') ? imageUrl : `${baseUrl}${imageUrl}`;
      }
    }
    
    // Check for direct size properties (medium, large, etc.)
    if (image.medium || image.large || image.original || image.small || image.thumb) {
      const imageUrl = image.medium || image.large || image.original || image.small || image.thumb;
      if (imageUrl) {
        return imageUrl.startsWith('http') ? imageUrl : `${baseUrl}${imageUrl}`;
      }
    }
    
    // Check for url property that might be an object with sizes
    if (image.url) {
      // If url is an object with size properties
      if (typeof image.url === 'object' && image.url !== null) {
        const imageUrl = image.url.medium || image.url.large || image.url.original || image.url.small || image.url.thumb;
        if (imageUrl) {
          return imageUrl.startsWith('http') ? imageUrl : `${baseUrl}${imageUrl}`;
        }
      }
      // If url is a string
      else if (typeof image.url === 'string') {
        return image.url.startsWith('http') ? image.url : `${baseUrl}${image.url}`;
      }
    }
  }
  
  // Fallback to placeholder
  return '/placeholder-chance.svg';
};

// Function to get the correct API URL based on environment
export const getApiUrl = () => {
  // Check if we're on the server side
  if (typeof window === 'undefined') {
    // Server-side: use internal URL (Docker or localhost)
    return process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'https://forsate.com/api/v1';
  }

  // Client-side: prioritize environment variable from .env
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  if (apiUrl) {
    return apiUrl;
  }

  // Fallback logic based on current domain (kept for backward compatibility)
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:5001/api/v1';
    }
    if (hostname === 'forsate.loc') {
      return 'http://forsate.loc/api/v1';
    }
    if (hostname === 'forsate.com' || hostname === 'www.forsate.com') {
      return 'https://forsate.com/api/v1';
    }
  }

  // Final fallback
  return 'https://forsate.com/api/v1';
};

// API Base URL
const API_BASE_URL = getApiUrl();

// Create axios instance with CORS support
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: true, // Include cookies for authentication
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    // Only access localStorage in the browser environment
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      
      // Trigger auth modal if available
      if (typeof window !== 'undefined') {
        const event = new CustomEvent('authError', {
          detail: {
            status: 401,
            message: 'Authentication required',
            redirectPath: window.location.pathname
          }
        });
        window.dispatchEvent(event);
      }
    }
    return Promise.reject(error);
  }
);

// Types
export interface Competition {
  id: string;
  title: string;
  title_ar?: string;
  description?: string;
  description_ar?: string;
  prize_title: string;
  prize_title_ar?: string;
  prize_description?: string;
  prize_description_ar?: string;
  prize_value: number;
  prizeImages?: {
    images: { 
      large?: string; 
      medium?: string; 
      small?: string; 
      thumb?: string; 
      original?: string;
    };
    featured_image?: string;
    featured_thumbnail?: string;
  };
  ticket_price: number;
  total_tickets: number;
  sold_tickets: number;
  draw_date: string;
  status: 'draft' | 'active' | 'paused' | 'stopped' | 'completed' | 'cancelled' | 'under_draw' | 'live';
  youtube_stream_url?: string;
  created_at: string;
  updated_at: string;
  organization_id: string;
  organization_name: string;
  organization_name_ar?: string;
  organization_logo?: string;
  organization_website?: string;
  // Computed fields for compatibility
  remainingTickets?: number;
  completionPercentage?: number;
  daysRemaining?: number;
}

export interface User {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: 'user' | 'admin' | 'moderator';
  isVerified: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
}

// API Functions
export const competitionsApi = {
  // Get all competitions
  getAll: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    category?: string;
  }): Promise<ApiResponse<{ competitions: Competition[]; pagination: any }>> => {
    const response = await api.get('/competitions', { params });
    return response.data;
  },

  // Get active competitions
  getActive: async (): Promise<ApiResponse<{ competitions: Competition[] }>> => {
    const response = await api.get('/competitions/active');
    return response.data;
  },

  // Get featured competitions
  getFeatured: async (): Promise<ApiResponse<{ competitions: Competition[] }>> => {
    const response = await api.get('/competitions/featured');
    return response.data;
  },

  // Get single competition
  getById: async (id: string): Promise<ApiResponse<{ competition: Competition }>> => {
    const response = await api.get(`/competitions/${id}`);
    return response.data;
  },

  // Search competitions
  search: async (query: string, lang: string = 'ar'): Promise<ApiResponse<{ competitions: Competition[] }>> => {
    const response = await api.get('/competitions/search', {
      params: { q: query, lang }
    });
    return response.data;
  },
};

export const authApi = {
  // Register
  register: async (userData: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
    dateOfBirth: string;
    nationalId: string;
    address: {
      city: string;
      street?: string;
    };
  }): Promise<ApiResponse<{ user: User; token: string; refreshToken: string }>> => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  // Login
  login: async (email: string, password: string): Promise<ApiResponse<{ user: User; token: string; refreshToken: string }>> => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  // Get current user
  getMe: async (): Promise<ApiResponse<{ user: User }>> => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  // Logout
  logout: async (): Promise<ApiResponse<any>> => {
    const response = await api.post('/auth/logout');
    return response.data;
  },
};

export const ticketsApi = {
  // Purchase tickets
  purchase: async (data: {
    competitionId: string;
    quantity: number;
    paymentMethod: string;
  }): Promise<ApiResponse<any>> => {
    const response = await api.post('/tickets/purchase', data);
    return response.data;
  },

  // Get user tickets
  getMyTickets: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    competitionId?: string;
  }): Promise<ApiResponse<any>> => {
    const response = await api.get('/tickets/my-tickets', { params });
    return response.data;
  },
};

// Health check
export const healthCheck = async (): Promise<any> => {
  const response = await api.get('/../../health'); // Go up to base URL
  return response.data;
};

// Export both named and default
export { api };
export default api;
