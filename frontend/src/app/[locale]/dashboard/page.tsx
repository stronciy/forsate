'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import Layout from '@/components/Layout';
import { 
  UserIcon, 
  TicketIcon, 
  TrophyIcon, 
  CreditCardIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import { useTranslations } from 'next-intl';

interface DashboardPageProps {
  params: Promise<{ locale: string }>;
}

interface UserStats {
  totalTickets: number;
  activeTickets: number;
  wonTickets: number;
  totalSpent: number;
}

export default function DashboardPage({ params }: DashboardPageProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [locale, setLocale] = useState('ar');
  const [stats, setStats] = useState<UserStats>({
    totalTickets: 0,
    activeTickets: 0,
    wonTickets: 0,
    totalSpent: 0
  });
  const [loadingStats, setLoadingStats] = useState(true);
  const t = useTranslations('dashboard');

  // Get locale from params
  useEffect(() => {
    params.then(({ locale: paramLocale }) => {
      setLocale(paramLocale);
    });
  }, [params]);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/' + locale + '/auth/login');
    }
  }, [isAuthenticated, isLoading, router, locale]);

  // Load user stats
  useEffect(() => {
    console.log('🔍 Dashboard useEffect - isAuthenticated:', isAuthenticated, 'user:', !!user);
    if (isAuthenticated && user) {
      console.log('🔍 Dashboard - calling loadUserStats');
      loadUserStats();
    }
  }, [isAuthenticated, user]);

  const loadUserStats = async () => {
    try {
      console.log('🔍 loadUserStats called');
      const token = localStorage.getItem('auth_token');
      if (!token) {
        throw new Error('No authentication token');
      }

      const url = `${process.env.NEXT_PUBLIC_API_URL}/users/stats`;
      console.log('🔍 Making request to:', url);
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success && result.data) {
        const { stats } = result.data;
        setStats({
          totalTickets: stats.totalPurchases || 0,
          activeTickets: stats.opportunitiesParticipated || 0,
          wonTickets: stats.prizesWon || 0,
          totalSpent: stats.totalSpent || 0
        });
      } else {
        console.error('Failed to load user stats:', result.message);
        // Keep default values if API fails
        setStats({
          totalTickets: 0,
          activeTickets: 0,
          wonTickets: 0,
          totalSpent: 0
        });
      }
    } catch (error) {
      console.error('Error loading user stats:', error);
      // Keep default values if API fails
      setStats({
        totalTickets: 0,
        activeTickets: 0,
        wonTickets: 0,
        totalSpent: 0
      });
    } finally {
      setLoadingStats(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(locale === 'ar' ? 'ar-JO' : 'en-JO', {
      style: 'currency',
      currency: 'JOD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (isLoading) {
    return (
      <Layout locale={locale}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">
              {t('loading')}
            </p>
          </div>
        </div>
      </Layout>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <Layout locale={locale}>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">
              {t('title')}
            </h1>
            <p className="mt-2 text-gray-600">
              {t('welcome', { name: user.first_name })}
            </p>
          </div>

          {/* Email Verification Status */}
          {user.email_verified ? (
            <div className="mb-6 bg-green-50 border border-green-200 rounded-md p-4">
              <div className="flex">
                <CheckCircleIcon className="h-5 w-5 text-green-400" />
                <div className="ml-3 rtl:ml-0 rtl:mr-3">
                  <h3 className="text-sm font-medium text-green-800">
                    {t('emailVerification.verified')}
                  </h3>
                  <p className="mt-1 text-sm text-green-700">
                    {t('emailVerification.verifiedDescription')}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-md p-4">
              <div className="flex">
                <ClockIcon className="h-5 w-5 text-yellow-400" />
                <div className="ml-3 rtl:ml-0 rtl:mr-3">
                  <h3 className="text-sm font-medium text-yellow-800">
                    {t('emailVerification.notVerified')}
                  </h3>
                  <p className="mt-1 text-sm text-yellow-700">
                    {t('emailVerification.description')}
                  </p>
                  <button 
                    onClick={() => router.push(`/${locale}/verify-email-pending?email=${encodeURIComponent(user.email)}`)}
                    className="mt-2 text-sm text-yellow-800 underline hover:text-yellow-900"
                  >
                    {t('emailVerification.sendLink')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <TicketIcon className="h-6 w-6 text-blue-600" />
                  </div>
                  <div className="ml-5 rtl:ml-0 rtl:mr-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        {t('stats.totalTickets')}
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {loadingStats ? '...' : stats.totalTickets}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <ClockIcon className="h-6 w-6 text-yellow-600" />
                  </div>
                  <div className="ml-5 rtl:ml-0 rtl:mr-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        {t('stats.activeTickets')}
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {loadingStats ? '...' : stats.activeTickets}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <TrophyIcon className="h-6 w-6 text-green-600" />
                  </div>
                  <div className="ml-5 rtl:ml-0 rtl:mr-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        {t('stats.winningTickets')}
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {loadingStats ? '...' : stats.wonTickets}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <CreditCardIcon className="h-6 w-6 text-purple-600" />
                  </div>
                  <div className="ml-5 rtl:ml-0 rtl:mr-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        {t('stats.totalSpent')}
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {loadingStats ? '...' : formatCurrency(stats.totalSpent)}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Profile Information */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                  {t('profile.title')}
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-500">
                      {t('profile.name')}
                    </label>
                    <p className="mt-1 text-sm text-gray-900">
                      {user.first_name} {user.last_name}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-500">
                      {t('profile.email')}
                    </label>
                    <div className="mt-1 flex items-center">
                      <p className="text-sm text-gray-900 mr-2 rtl:mr-0 rtl:ml-2">
                        {user.email}
                      </p>
                      {user.email_verified ? (
                        <CheckCircleIcon className="h-4 w-4 text-green-500" />
                      ) : (
                        <XCircleIcon className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                  </div>
                  {user.phone && (
                    <div>
                      <label className="block text-sm font-medium text-gray-500">
                        {t('profile.phone')}
                      </label>
                      <p className="mt-1 text-sm text-gray-900">
                        {user.phone}
                      </p>
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-500">
                      {t('profile.memberSince')}
                    </label>
                    <p className="mt-1 text-sm text-gray-900">
                      {new Date(user.created_at).toLocaleDateString(locale === 'ar' ? 'ar-JO' : 'en-JO')}
                    </p>
                  </div>
                </div>
                <div className="mt-6">
                  <button
                    onClick={() => router.push('/' + locale + '/profile')}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    <UserIcon className="h-4 w-4 mr-2 rtl:mr-0 rtl:ml-2" />
                    {t('profile.editProfile')}
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
                  {t('quickActions.title')}
                </h3>
                <div className="space-y-3">
                  <button
                    onClick={() => router.push('/' + locale + '/opportunities')}
                    className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    <TicketIcon className="h-4 w-4 mr-2 rtl:mr-0 rtl:ml-2" />
                    {t('quickActions.browseCompetitions')}
                  </button>
                  <button
                    onClick={() => router.push('/' + locale + '/profile/tickets')}
                    className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    <TicketIcon className="h-4 w-4 mr-2 rtl:mr-0 rtl:ml-2" />
                    {t('quickActions.myTickets')}
                  </button>
                  <button
                    onClick={() => router.push('/' + locale + '/profile/history')}
                    className="w-full flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    <CreditCardIcon className="h-4 w-4 mr-2 rtl:mr-0 rtl:ml-2" />
                    {t('quickActions.transactions')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
