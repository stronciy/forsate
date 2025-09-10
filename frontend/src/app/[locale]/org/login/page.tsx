'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

export default function OrgLoginPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const locale = params.locale as string;
  const t = useTranslations('orgLogin');
  const resetSuccess = searchParams.get('reset') === 'success';
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showRegistrationSuccess, setShowRegistrationSuccess] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Check if user just registered
    if (searchParams.get('registered') === 'true') {
      setShowRegistrationSuccess(true);
      // Hide the message after 10 seconds
      setTimeout(() => setShowRegistrationSuccess(false), 10000);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/org/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          lang: locale
        }),
      });

      const data = await response.json();

      if (data.success) {
        localStorage.setItem('orgToken', data.data.token);
        localStorage.setItem('orgRefreshToken', data.data.refreshToken);
        localStorage.setItem('orgUser', JSON.stringify(data.data.user));
        router.push('/' + locale + '/org/dashboard');
      } else {
        setError(data.error || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      setError('Connection error');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 relative">
      {/* Language Switcher */}
      <div className="absolute top-4 right-4 z-10">
        <Link
          href={`/${locale === 'ar' ? 'en' : 'ar'}/org/login`}
          className="flex items-center space-x-2 rtl:space-x-reverse bg-white/80 backdrop-blur-sm hover:bg-white/90 text-gray-700 hover:text-blue-600 px-4 py-2 rounded-lg shadow-sm transition-all duration-200 border border-white/20"
        >
          <span className="text-lg">🌐</span>
          <span className="font-medium text-sm">
            {t('languageSwitcher')}
          </span>
        </Link>
      </div>

      <div className="flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 min-h-screen">
        <div className="max-w-md w-full space-y-8">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse mb-6">
              <span className="text-3xl">🏢</span>
              <h1 className="text-3xl font-bold text-gray-900">
                {t('title')}
              </h1>
            </div>
            <p className="text-gray-600">
              {t('subtitle')}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-8">
            {showRegistrationSuccess && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-6">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-green-800">
                      {t('messages.registrationSuccess.title')}
                    </h3>
                    <div className="mt-2 text-sm text-green-700">
                      <p>
                        {t('messages.registrationSuccess.description')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {resetSuccess && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-6">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-green-800">
                      {t('messages.passwordResetSuccess.title')}
                    </h3>
                    <div className="mt-2 text-sm text-green-700">
                      <p>
                        {t('messages.passwordResetSuccess.description')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  {t('form.email.label')}
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={t('form.email.placeholder')}
                  dir="ltr"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                  {t('form.password.label')}
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder=""
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200"
              >
                {loading 
                  ? t('form.submitButton.loading')
                  : t('form.submitButton.default')
                }
              </button>
            </form>

            <div className="mt-6 text-center">
              <Link
                href={'/' + locale + '/org/forgot-password'}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                {t('form.forgotPassword')}
              </Link>
            </div>
          </div>

          <div className="text-center space-y-4">
            <div>
              <Link
                href={'/' + locale + '/organizations/register'}
                className="text-red-600 hover:text-red-700 font-medium"
              >
                {t('links.register')}
              </Link>
            </div>
            <div>
              <Link
                href={'/' + locale + ''}
                className="text-blue-600 hover:text-blue-700 text-sm"
              >
                {t('links.backToMain')}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
