'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useSession, signOut } from 'next-auth/react';

interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  date_of_birth?: string;
  gender?: string;
  avatar_url?: string;
  email_verified: boolean;
  phone_verified: boolean;
  is_active: boolean;
  status?: string;
  social_provider?: string;
  profile_complete: boolean;
  created_at: string;
  updated_at?: string;
  last_login?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  needsProfileCompletion: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  register: (userData: RegisterData) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<{ success: boolean; message?: string }>;
  refreshToken: () => Promise<{ success: boolean; message?: string }>;
  forgotPassword: (email: string) => Promise<{ success: boolean; message?: string }>;
  resetPassword: (token: string, password: string) => Promise<{ success: boolean; message?: string }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; message?: string }>;
  deleteProfile: () => Promise<{ success: boolean; message?: string }>;
  verifyPhone: (phone: string, code: string) => Promise<{ success: boolean; message?: string }>;
  updateProfile: (userData: Partial<User>) => Promise<{ success: boolean; message?: string }>;
  completeProfile: (profileData: { phone: string; dateOfBirth: string; gender?: string }) => Promise<{ success: boolean; message?: string }>;
  loadProfile: () => Promise<{ success: boolean; message?: string }>;
}

interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  dateOfBirth?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [needsProfileCompletion, setNeedsProfileCompletion] = useState(false);

  const { data: session, status } = useSession();

  const isAuthenticated = !!user && !!token;

  // Sync with NextAuth session
  useEffect(() => {
    if (status === 'loading') {
      setIsLoading(true);
      return;
    }

    if (session?.user && session.accessToken) {
      // User is authenticated via NextAuth (social login)
      const userData = {
        id: session.user.id,
        email: session.user.email || '',
        first_name: session.user.name?.split(' ')[0] || '',
        last_name: session.user.name?.split(' ').slice(1).join(' ') || '',
        avatar_url: session.user.image || undefined,
        email_verified: true,
        phone_verified: false,
        is_active: true,
        profile_complete: session.profileComplete || false,
        created_at: new Date().toISOString(),
      };

      setUser(userData);
      setToken(session.accessToken);

      // Save to localStorage for consistency with regular login
      if (typeof window !== 'undefined') {
        localStorage.setItem('auth_token', session.accessToken);
        localStorage.setItem('auth_user', JSON.stringify(userData));
      }

      // Set needsProfileCompletion based on session data, but prioritize profileComplete flag
      const needsCompletion = Boolean(session.needsProfileCompletion && !session.profileComplete);
      setNeedsProfileCompletion(needsCompletion);
      setIsLoading(false);
    } else {
      // Check localStorage for regular login
      if (typeof window !== 'undefined') {
        const savedToken = localStorage.getItem('auth_token');
        const savedUser = localStorage.getItem('auth_user');

        if (savedToken && savedUser) {
          try {
            setToken(savedToken);
            setUser(JSON.parse(savedUser));
          } catch (error) {
            console.error('Error parsing saved user data:', error);
            localStorage.removeItem('auth_token');
            localStorage.removeItem('auth_user');
          }
        }
      }
      setIsLoading(false);
    }
  }, [session, status]);

  const login = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/user/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (data.success) {
        const { user: userData, token: userToken } = data.data;
        setUser(userData);
        setToken(userToken);
        
        // Save to localStorage
        if (typeof window !== 'undefined') {
          localStorage.setItem('auth_token', userToken);
          localStorage.setItem('auth_user', JSON.stringify(userData));
        }

        return { success: true };
      } else {
        return { success: false, message: data.message || 'Login failed' };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: RegisterData) => {
    try {
      setIsLoading(true);

      // Get current language from URL or default to 'en'
      const currentLang = typeof window !== 'undefined' 
        ? window.location.pathname.split('/')[1] || 'en'
        : 'en';
      
      // Map camelCase to snake_case for backend
      const backendData = {
        firstName: userData.firstName,
        lastName: userData.lastName,
        email: userData.email,
        phone: userData.phone,
        password: userData.password,
        dateOfBirth: userData.dateOfBirth,
        lang: currentLang === 'ar' ? 'ar' : (currentLang === 'ru' ? 'ru' : 'en')
      };

      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/user/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(backendData),
      });

      const data = await response.json();

      if (data.success) {
        const { user: newUser, token: userToken } = data.data;
        setUser(newUser);
        setToken(userToken);
        
        // Save to localStorage
        if (typeof window !== 'undefined') {
          localStorage.setItem('auth_token', userToken);
          localStorage.setItem('auth_user', JSON.stringify(newUser));
        }

        return { success: true };
      } else {
        // Handle specific error messages from backend
        let errorMessage = 'Registration failed';
        
        if (data.error) {
          if (data.error.includes('Email already registered') || data.error.includes('البريد الإلكتروني مستخدم بالفعل')) {
            errorMessage = 'This email address is already registered. Please use a different email or try logging in.';
          } else if (data.error.includes('Invalid email format') || data.error.includes('البريد الإلكتروني غير صحيح')) {
            errorMessage = 'Please enter a valid email address.';
          } else if (data.error.includes('Password must be at least') || data.error.includes('كلمة المرور يجب أن تكون')) {
            errorMessage = 'Password must be at least 8 characters long.';
          } else if (data.error.includes('First name and last name are required') || data.error.includes('الاسم الأول والأخير مطلوبان')) {
            errorMessage = 'First name and last name are required.';
          } else if (data.error.includes('Invalid phone number') || data.error.includes('رقم الهاتف غير صحيح')) {
            errorMessage = 'Please enter a valid phone number.';
          } else {
            errorMessage = data.error;
          }
        } else if (data.message) {
          errorMessage = data.message;
        }
        
        return { success: false, message: errorMessage };
      }
    } catch (error) {
      console.error('Registration error:', error);
      return { success: false, message: 'Ошибка сети. Пожалуйста, попробуйте еще раз.' };
    } finally {
      setIsLoading(false);
    }
  };

  const updateProfile = async (profileData: Partial<User>) => {
    try {
      setIsLoading(true);
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/user/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token,
        },
        body: JSON.stringify(profileData),
      });

      const data = await response.json();

      if (data.success) {
        const updatedUser = data.data.user;
        setUser(updatedUser);
        
        // Update localStorage
        if (typeof window !== 'undefined') {
          localStorage.setItem('auth_user', JSON.stringify(updatedUser));
        }

        return { success: true };
      } else {
        return { success: false, message: data.message || 'Profile update failed' };
      }
    } catch (error) {
      console.error('Profile update error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    } finally {
      setIsLoading(false);
    }
  };

  const completeProfile = async (profileData: { phone: string; dateOfBirth: string; gender?: string; firstName?: string; lastName?: string }) => {
    if (!token) {
      return { success: false, message: 'Not authenticated' };
    }

    setIsLoading(true);
    try {
      // Map camelCase to snake_case for backend
      const backendData = {
        phone: profileData.phone,
        date_of_birth: profileData.dateOfBirth,
        gender: profileData.gender,
        first_name: profileData.firstName,
        last_name: profileData.lastName
      };

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/user/auth/complete-profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token,
        },
        body: JSON.stringify(backendData),
      });

      const data = await response.json();

      if (data.success) {
        const updatedUser = data.data.user;
        const newToken = data.data.token;
        const refreshToken = data.data.refreshToken;

        // Update user state with profile_complete flag
        const userWithProfileComplete = {
          ...updatedUser,
          profile_complete: updatedUser.profileComplete || true
        };
        setUser(userWithProfileComplete);
        setNeedsProfileCompletion(false);

        // Update token if provided (automatic login)
        if (newToken) {
          setToken(newToken);
          if (typeof window !== 'undefined') {
            localStorage.setItem('auth_token', newToken);
            if (refreshToken) {
              localStorage.setItem('refresh_token', refreshToken);
            }
          }
        }

        // Update localStorage user data
        if (!session && typeof window !== 'undefined') {
          localStorage.setItem('auth_user', JSON.stringify(userWithProfileComplete));
        }

        console.log('AuthContext: Profile completion successful, user automatically logged in');
        return { success: true, user: updatedUser, token: newToken };
      } else {
        return { success: false, message: data.error || 'Profile completion failed' };
      }
    } catch (error) {
      console.error('Profile completion error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      // Call backend logout API if we have a token
      if (token) {
        try {
          await fetch(process.env.NEXT_PUBLIC_API_URL + '/user/auth/logout', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + token,
            },
          });
        } catch (error) {
          console.warn('Backend logout failed, proceeding with local logout:', error);
        }
      }

      // Clear local state
      setUser(null);
      setToken(null);
      setNeedsProfileCompletion(false);
      
      // Clear localStorage
      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
        localStorage.removeItem('refresh_token');
      }

      // Sign out from NextAuth if user was logged in via social
      if (session) {
        const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://forsate.com';
        await signOut({ callbackUrl: `${baseUrl}/en` });
      } else {
        // Redirect to homepage after logout
        if (typeof window !== 'undefined') {
          window.location.href = `${window.location.origin}/en`;
        }
      }

      return { success: true };
    } catch (error) {
      console.error('Logout error:', error);
      return { success: false, message: 'Logout failed' };
    }
  };

  const loadProfile = useCallback(async () => {
    if (!token) {
      return { success: false, message: 'Not authenticated' };
    }

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/user/auth/profile`, {
        method: 'GET',
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      const data = await response.json();

      if (data.success) {
        const profileUser = data.data.user;
        setUser(profileUser);

        // Update localStorage
        if (!session && typeof window !== 'undefined') {
          localStorage.setItem('auth_user', JSON.stringify(profileUser));
        }

        return { success: true };
      } else {
        return { success: false, message: data.error || 'Failed to load profile' };
      }
    } catch (error) {
      console.error('Load profile error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    }
  }, [token, session]);

  const refreshToken = async () => {
    try {
      const savedRefreshToken = typeof window !== 'undefined' ? localStorage.getItem('refresh_token') : null;
      
      if (!savedRefreshToken) {
        return { success: false, message: 'No refresh token available' };
      }

      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/user/auth/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken: savedRefreshToken }),
      });

      const data = await response.json();

      if (data.success) {
        const { token: newToken, refreshToken: newRefreshToken } = data.data;
        setToken(newToken);
        
        if (typeof window !== 'undefined') {
          localStorage.setItem('auth_token', newToken);
          if (newRefreshToken) {
            localStorage.setItem('refresh_token', newRefreshToken);
          }
        }

        return { success: true };
      } else {
        return { success: false, message: data.message || 'Token refresh failed' };
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      const currentLang = typeof window !== 'undefined' 
        ? window.location.pathname.split('/')[1] || 'en'
        : 'en';

      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/user/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email, 
          lang: currentLang === 'ar' ? 'ar' : (currentLang === 'ru' ? 'ru' : 'en')
        }),
      });

      const data = await response.json();

      if (data.success) {
        return { success: true, message: data.message || 'Password reset email sent' };
      } else {
        return { success: false, message: data.error || data.message || 'Failed to send reset email' };
      }
    } catch (error) {
      console.error('Forgot password error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const resetPassword = async (token: string, password: string) => {
    try {
      const currentLang = typeof window !== 'undefined' 
        ? window.location.pathname.split('/')[1] || 'en'
        : 'en';

      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/user/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          token, 
          password,
          lang: currentLang === 'ar' ? 'ar' : (currentLang === 'ru' ? 'ru' : 'en')
        }),
      });

      const data = await response.json();

      if (data.success) {
        return { success: true, message: data.message || 'Password reset successfully' };
      } else {
        return { success: false, message: data.error || data.message || 'Password reset failed' };
      }
    } catch (error) {
      console.error('Reset password error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    try {
      if (!token) {
        return { success: false, message: 'Not authenticated' };
      }

      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/user/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token,
        },
        body: JSON.stringify({ 
          currentPassword, 
          newPassword 
        }),
      });

      const data = await response.json();

      if (data.success) {
        return { success: true, message: data.message || 'Password changed successfully' };
      } else {
        return { success: false, message: data.error || data.message || 'Password change failed' };
      }
    } catch (error) {
      console.error('Change password error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const deleteProfile = async () => {
    try {
      if (!token) {
        return { success: false, message: 'Not authenticated' };
      }

      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/user/auth/profile', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token,
        },
      });

      const data = await response.json();

      if (data.success) {
        // Clear local state after successful deletion
        setUser(null);
        setToken(null);
        setNeedsProfileCompletion(false);
        
        if (typeof window !== 'undefined') {
          localStorage.removeItem('auth_token');
          localStorage.removeItem('auth_user');
          localStorage.removeItem('refresh_token');
        }

        // Sign out from NextAuth if user was logged in via social
        if (session) {
          await signOut({ redirect: false });
        }

        return { success: true, message: data.message || 'Profile deleted successfully' };
      } else {
        return { success: false, message: data.error || data.message || 'Profile deletion failed' };
      }
    } catch (error) {
      console.error('Delete profile error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const verifyPhone = async (phone: string, code: string) => {
    try {
      if (!token) {
        return { success: false, message: 'Not authenticated' };
      }

      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/user/auth/verify-phone', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token,
        },
        body: JSON.stringify({ 
          phone, 
          code 
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Update user state with phone verification
        if (user) {
          const updatedUser = { ...user, phone_verified: true, phone };
          setUser(updatedUser);
          
          if (typeof window !== 'undefined') {
            localStorage.setItem('auth_user', JSON.stringify(updatedUser));
          }
        }

        return { success: true, message: data.message || 'Phone verified successfully' };
      } else {
        return { success: false, message: data.error || data.message || 'Phone verification failed' };
      }
    } catch (error) {
      console.error('Verify phone error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated,
    needsProfileCompletion,
    login,
    register,
    logout,
    refreshToken,
    forgotPassword,
    resetPassword,
    changePassword,
    deleteProfile,
    verifyPhone,
    updateProfile,
    completeProfile,
    loadProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
