'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getApiUrl } from '@/lib/api';
import { 
  UserIcon, 
  ArrowRightOnRectangleIcon,
  ChevronDownIcon 
} from '@heroicons/react/24/outline';
import { clearAuth, getAuthToken } from '@/utils/auth';

interface UserInfo {
  id: string;
  email: string;
  name: string;
  role: string;
}

export default function UserDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Get user info from token or localStorage
  useEffect(() => {
    const token = getAuthToken();
    if (token && token !== 'demo-token') {
      try {
        // Decode JWT token to get user info
        const payload = JSON.parse(atob(token.split('.')[1]));
        setUserInfo({
          id: payload.id || 'admin-1',
          email: payload.email || 'admin@dreamdraw.com',
          name: payload.name || 'System Administrator',
          role: payload.role || 'admin'
        });
      } catch (error) {
        console.warn('Error parsing token:', error);
        // Fallback to default admin info
        setUserInfo({
          id: 'admin-1',
          email: 'admin@dreamdraw.com',
          name: 'System Administrator',
          role: 'admin'
        });
      }
    } else {
      // Demo token or no token
      setUserInfo({
        id: 'admin-1',
        email: 'admin@dreamdraw.com',
        name: 'System Administrator',
        role: 'admin'
      });
    }
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    setIsOpen(false);

    try {
      const token = getAuthToken();
      
      if (token && token !== 'demo-token') {
        // Call logout API
        try {
          const response = await fetch(`${getApiUrl()}/admin/auth/logout`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });

          if (response.ok) {
            console.log('Admin logged out successfully from server');
          }
        } catch (apiError) {
          console.warn('Logout API call failed, proceeding with local logout:', apiError);
        }
      }

      // Clear authentication tokens using utility function
      clearAuth();

      // Small delay for visual feedback
      await new Promise(resolve => setTimeout(resolve, 500));

      // Redirect to forsate.com
      window.location.href = 'https://forsate.com/en';
      
    } catch (error) {
      console.error('Logout error:', error);
      
      // Even if something fails, clear local data and redirect
      clearAuth();
      window.location.href = 'https://forsate.com/en';
    } finally {
      setIsLoggingOut(false);
    }
  };

  const displayName = userInfo?.name || 'Administrator';
  const displayEmail = userInfo?.email || 'admin@dreamdraw.com';

  return (
    <div className="relative" ref={dropdownRef}>
      {/* User Avatar Button */}
      <button
        type="button"
        className="max-w-xs bg-white flex items-center text-sm rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 hover:bg-gray-50 transition-colors duration-200"
        onClick={() => setIsOpen(!isOpen)}
        disabled={isLoggingOut}
      >
        <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center">
          <UserIcon className="h-5 w-5 text-red-600" />
        </div>
        <span className="ml-2 text-gray-700 text-sm font-medium hidden sm:block">
          {displayName}
        </span>
        <ChevronDownIcon 
          className={`ml-1 h-4 w-4 text-gray-500 transition-transform duration-200 ${
            isOpen ? 'transform rotate-180' : ''
          }`} 
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="origin-top-right absolute right-0 mt-2 w-64 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 focus:outline-none z-50">
          <div className="py-1">
            {/* User Info Section */}
            <div className="px-4 py-3 border-b border-gray-100">
              <div className="flex items-center">
                <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center">
                  <UserIcon className="h-6 w-6 text-red-600" />
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-900">{displayName}</p>
                  <p className="text-xs text-gray-500">{displayEmail}</p>
                  <p className="text-xs text-gray-400 capitalize">{userInfo?.role || 'admin'}</p>
                </div>
              </div>
            </div>

            {/* Logout Option */}
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className={`w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 hover:text-gray-900 flex items-center transition-colors duration-200 ${
                isLoggingOut ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {isLoggingOut ? (
                <>
                  <svg className="animate-spin h-4 w-4 mr-3" fill="none" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <span>Logging out...</span>
                </>
              ) : (
                <>
                  <ArrowRightOnRectangleIcon className="h-4 w-4 mr-3" />
                  <span>Logout</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
