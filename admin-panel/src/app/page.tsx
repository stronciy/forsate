'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { adminApi } from '@/lib/api';
import LoginForm from '@/components/auth/LoginForm';

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (data: { email: string; password: string }) => {
    console.log('🚀 [ADMIN LOGIN] Starting login process...');
    console.log('📧 [ADMIN LOGIN] Email:', data.email);
    console.log('🔒 [ADMIN LOGIN] Password length:', data.password.length);
    
    setIsLoading(true);

    try {
      console.log('🌐 [ADMIN LOGIN] Attempting API login...');
      // Try to connect to backend API
      const response = await adminApi.login(data);
      
      console.log('📡 [ADMIN LOGIN] API Response status:', response.status);
      console.log('✅ [ADMIN LOGIN] API Response ok:', response.ok);

      if (response.ok) {
        console.log('📦 [ADMIN LOGIN] Parsing response JSON...');
        const result = await response.json();
        console.log('📋 [ADMIN LOGIN] API Response data:', result);
        
        if (result.success && result.data.token) {
          console.log('🎉 [ADMIN LOGIN] API login successful! Token received.');
          // Store token in both localStorage keys for compatibility
          localStorage.setItem('adminToken', result.data.token);
          localStorage.setItem('token', result.data.token);
          console.log('💾 [ADMIN LOGIN] Token stored in localStorage');
          console.log('🔄 [ADMIN LOGIN] Redirecting to dashboard...');
          router.push('/dashboard');
          return;
        } else {
          console.log('❌ [ADMIN LOGIN] API response missing success or token');
        }
      } else {
        console.log('❌ [ADMIN LOGIN] API response not ok, status:', response.status);
      }

      console.log('🔍 [ADMIN LOGIN] Checking demo credentials...');
      // If API fails or returns error, check demo credentials
      if (data.email === 'admin@dreamdraw.com' && data.password === 'admin123') {
        console.log('✅ [ADMIN LOGIN] Demo credentials match! Using demo mode.');
        localStorage.setItem('adminToken', 'demo-token');
        localStorage.setItem('token', 'demo-token');
        console.log('💾 [ADMIN LOGIN] Demo token stored');
        console.log('🔄 [ADMIN LOGIN] Redirecting to dashboard (demo mode)...');
        router.push('/dashboard');
        return;
      }

      // If neither works, show error
      console.error('❌ [ADMIN LOGIN] Login failed - invalid credentials');
      alert('Invalid credentials. Please try again.');

    } catch (error) {
      console.error('💥 [ADMIN LOGIN] Login error caught:', error);
      console.error('🔍 [ADMIN LOGIN] Error details:', {
        name: error instanceof Error ? error.name : 'Unknown',
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : 'No stack trace'
      });

      console.log('🔍 [ADMIN LOGIN] Checking demo credentials as fallback...');
      // Fallback to demo credentials if backend is not available
      if (data.email === 'admin@dreamdraw.com' && data.password === 'admin123') {
        console.log('✅ [ADMIN LOGIN] Demo credentials match! Using fallback demo mode.');
        localStorage.setItem('adminToken', 'demo-token');
        console.log('💾 [ADMIN LOGIN] Demo token stored (fallback)');
        console.log('🔄 [ADMIN LOGIN] Redirecting to dashboard (fallback demo)...');
        router.push('/dashboard');
        return;
      }

      console.error('❌ [ADMIN LOGIN] All login methods failed');
      alert('Login failed. Please check your credentials and try again.');
    } finally {
      console.log('🏁 [ADMIN LOGIN] Login process finished, setting loading to false');
      setIsLoading(false);
    }
  };

  return <LoginForm onLogin={handleLogin} isLoading={isLoading} />;
}