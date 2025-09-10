'use client';

import { useState, useEffect } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useAuth } from '@/contexts/AuthContext';

interface CompleteProfilePageProps {
  params: Promise<{ locale: string }>;
}

export default function CompleteProfilePage({ params }: CompleteProfilePageProps) {
  const { data: session, status, update } = useSession();
  const { completeProfile } = useAuth();
  const router = useRouter();
  const t = useTranslations('complete-profile');
  
  const [locale, setLocale] = useState('ar');
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    dateOfBirth: '',
    gender: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Get locale from params
  useEffect(() => {
    params.then(({ locale: paramLocale }) => {
      setLocale(paramLocale);
    });
  }, [params]);

  useEffect(() => {
    if (status === 'loading') return;
    
    if (!session) {
      router.push('/' + locale + '/auth/login');
      return;
    }

    // If profile is already complete, redirect to home
    if (session.profileComplete && !session.needsProfileCompletion) {
      router.push('/' + locale + '');
      return;
    }
  }, [session, status, router, locale]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // For OAuth users, we need to use the backend JWT token, not the OAuth access token
      let authToken = null;

      if (session?.accessToken && session?.user?.email) {
        // This is an OAuth session, we need to get the backend JWT token
        // The backend should have created a JWT token during social auth
        authToken = session.accessToken; // This should be the backend JWT token from social auth
      } else {
        // Regular login, get token from localStorage
        authToken = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
      }

      console.log('Complete profile - session:', session);
      console.log('Complete profile - authToken:', authToken ? 'Token exists' : 'No token');
      console.log('Complete profile - user email:', session?.user?.email);

      if (!authToken) {
        setError(t('notAuthorized'));
        return;
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/user/auth/complete-profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + authToken
        },
        body: JSON.stringify({
          ...formData,
          lang: locale
        })
      });

      const data = await response.json();

      if (data.success) {
        // Profile completed successfully with automatic login
        console.log('Profile completed successfully:', data);
        setSuccess(true);
        setError('');

        try {
          // Update AuthContext if available - this will handle the new token
          if (completeProfile) {
            const result = await completeProfile(formData);
            console.log('AuthContext update result:', result);
          }

          // Update NextAuth session if using social auth
          if (session && update) {
            console.log('Updating NextAuth session with profile completion');
            await update({
              profileComplete: true,
              needsProfileCompletion: false,
              user: {
                ...session.user,
                profileComplete: true
              }
            });
            console.log('NextAuth session updated successfully');
          }

          // Show success message briefly, then redirect to profile/dashboard
          setTimeout(() => {
            console.log('Redirecting to user profile/dashboard');
            // Force a hard redirect to ensure all state is refreshed
            // This prevents any cached state from causing redirect loops
            window.location.href = `/${locale}/profile`;
          }, 2000);

        } catch (updateError) {
          console.error('Error updating profile state:', updateError);
          // Still redirect even if state update fails, but to home page
          setTimeout(() => {
            console.log('Fallback redirect to home page');
            window.location.href = `/${locale}`;
          }, 1500);
        }
      } else {
        setError(data.error || t('profileError'));
      }
    } catch (error) {
      console.error('Profile completion error:', error);
      setError(t('connectionError'));
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://forsate.com';
    await signOut({ callbackUrl: `${baseUrl}/en` });
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">
            {t('loading')}
          </p>
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            {t('title')}
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            {t('subtitle')}
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-50 border border-green-200 text-green-600 px-4 py-3 rounded-md">
                {t('successMessage')}
              </div>
            )}

            <div>
              <label htmlFor="firstName" className="block text-sm font-medium text-gray-700">
                {t('firstName')}
              </label>
              <div className="mt-1">
                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  placeholder={t('firstNamePlaceholder')}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="lastName" className="block text-sm font-medium text-gray-700">
                {t('lastName')}
              </label>
              <div className="mt-1">
                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  placeholder={t('lastNamePlaceholder')}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                {t('phone')} *
              </label>
              <div className="mt-1">
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder={locale === 'ar' ? '+962777770110' : '+962777770110'}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="dateOfBirth" className="block text-sm font-medium text-gray-700">
                {t('dateOfBirth')} *
              </label>
              <div className="mt-1">
                <input
                  id="dateOfBirth"
                  name="dateOfBirth"
                  type="date"
                  required
                  value={formData.dateOfBirth}
                  onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                  max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split('T')[0]}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="gender" className="block text-sm font-medium text-gray-700">
                {t('gender')}
              </label>
              <div className="mt-1">
                <select
                  id="gender"
                  name="gender"
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                >
                  <option value="">
                    {t('selectGender')}
                  </option>
                  <option value="male">
                    {t('male')}
                  </option>
                  <option value="female">
                    {t('female')}
                  </option>
                  <option value="other">
                    {t('other')}
                  </option>
                </select>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    {t('saving')}
                  </div>
                ) : (
                  t('completeProfile')
                )}
              </button>
            </div>

            <div className="text-center">
              <button
                type="button"
                onClick={handleLogout}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                {t('signOut')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
