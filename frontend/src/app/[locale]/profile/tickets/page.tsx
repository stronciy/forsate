'use client';

import { useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import Link from 'next/link';
import { getImageUrl } from '@/lib/api';
import { useTranslations } from 'next-intl';

interface Participation {
  id: string;
  ticket_id: string;
  ticket_number: string;
  title: string;
  prize_title: string;
  prize_value: number;
  prize_images: any[];
  status: 'active' | 'completed' | 'pending';
  ticket_status: string;
  purchase_price: number;
  purchased_at: string;
  start_date: string;
  end_date: string;
  draw_date: string;
  organization_name: string;
}

export default function UserTicketsPage() {
  const t = useTranslations('profile-tickets');
  const params = useParams();
  const locale = params.locale as string;
  const { user, isAuthenticated, isLoading, token, logout } = useAuth();
  const router = useRouter();
  
  const [participations, setParticipations] = useState<Participation[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/' + locale + '/login');
    }
  }, [isAuthenticated, isLoading, router, locale]);

  // Check for purchase success message
  useEffect(() => {
    const purchaseSuccess = sessionStorage.getItem('purchaseSuccess');
    if (purchaseSuccess) {
      try {
        const successData = JSON.parse(purchaseSuccess);
        setSuccessMessage(successData.message);
        setShowSuccess(true);

        // Clear the message from sessionStorage
        sessionStorage.removeItem('purchaseSuccess');

        // Hide success message after 5 seconds
        setTimeout(() => {
          setShowSuccess(false);
        }, 5000);
      } catch (error) {
        console.error('Error parsing purchase success data:', error);
      }
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && token) {
      fetchParticipations();
    }
  }, [isAuthenticated, token, filter]);

  // Refresh data when component mounts (for newly purchased tickets)
  useEffect(() => {
    if (isAuthenticated && token) {
      // Small delay to ensure backend has processed the purchase
      const timer = setTimeout(() => {
        fetchParticipations();
      }, 500);

      return () => clearTimeout(timer);
    }
  }, []);

  const fetchParticipations = async () => {
    try {
      setLoading(true);
      const url = filter === 'all'
        ? `${process.env.NEXT_PUBLIC_API_URL}/tickets/user?lang=${locale}`
        : `${process.env.NEXT_PUBLIC_API_URL}/tickets/user?status=${filter}&lang=${locale}`;

      const response = await fetch(url, {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Tickets API response:', data); // Debug log
        setParticipations(data.data.participations || []);
      } else {
        if (response.status === 401) {
          console.log('Token invalid, logging out user');
          logout();
          router.push(`/${locale}/login?redirect=${encodeURIComponent(window.location.pathname)}`);
          return;
        }
        console.error('Failed to fetch tickets:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Error fetching participations:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-blue-100 text-blue-800';
      case 'completed':
        return 'bg-gray-100 text-gray-800';
      case 'won':
        return 'bg-green-100 text-green-800';
      case 'lost':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active':
        return t('active');
      case 'completed':
        return t('completed');
      case 'won':
        return t('won');
      case 'lost':
        return t('lost');
      default:
        return t('pending');
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'JOD',
      minimumFractionDigits: 0,
    }).format(amount);
  };



  if (isLoading || loading) {
    return (
      <Layout locale={locale}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-red-500"></div>
        </div>
      </Layout>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <Layout locale={locale}>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            {/* Header */}
            <div className="bg-red-500 px-6 py-4">
              <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-white">
                  {t('title')}
                </h1>
                <Link
                  href={'/' + locale + '/profile'}
                  className="text-white hover:text-red-200 transition-colors"
                >
                  {t('backToProfile')}
                </Link>
              </div>
            </div>

            {/* Success Message */}
            {showSuccess && successMessage && (
              <div className="mx-6 mt-6 bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center">
                  <svg className="w-5 h-5 text-green-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                  </svg>
                  <p className="text-green-800 font-medium">{successMessage}</p>
                  <button
                    onClick={() => setShowSuccess(false)}
                    className="ml-auto text-green-500 hover:text-green-700"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                    </svg>
                  </button>
                </div>
              </div>
            )}

            {/* Filters */}
            <div className="p-6 border-b border-gray-200">
              <div className="flex flex-wrap gap-2">
                {[
                  { key: 'all', label: t('all') },
                  { key: 'active', label: t('active') },
                  { key: 'completed', label: t('completed') },
                ].map((filterOption) => (
                  <button
                    key={filterOption.key}
                    onClick={() => setFilter(filterOption.key)}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      filter === filterOption.key
                        ? 'bg-red-500 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {filterOption.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Content */}
            <div className="p-6">
              {participations.length === 0 ? (
                <div className="text-center py-12">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900">
                    {t('noTicketsFound')}
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {t('noParticipation')}
                  </p>
                  <div className="mt-6">
                    <Link
                      href={'/' + locale + '/opportunities'}
                      className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700"
                    >
                      {t('browseOpportunities')}
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {participations.map((participation) => (
                    <div key={participation.ticket_id} className="bg-white border-2 border-gray-300 rounded-xl shadow-lg overflow-hidden hover:shadow-xl hover:border-red-400 transition-all duration-300">
                      {/* Horizontal Ticket Layout */}
                      <div className="flex flex-col md:flex-row">
                        {/* Prize Image Section */}
                        <div className="relative w-full md:w-56 flex-shrink-0 aspect-square">
                          <img
                            src={participation.prize_images?.[0]?.urls ? getImageUrl(participation.prize_images[0].urls) : '/placeholder-chance.svg'}
                            alt={participation.prize_title}
                            className="w-full h-full object-cover object-center"
                          />
                          {/* Status Badge */}
                          <div className="absolute top-3 right-3">
                            <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold shadow-lg ${getStatusColor(participation.status)}`}>
                              {getStatusText(participation.status)}
                            </span>
                          </div>
                          {/* Decorative Ticket Perforations */}
                          <div className="absolute right-0 top-0 h-full w-4 bg-white hidden md:block">
                            <div className="flex flex-col justify-center h-full space-y-2">
                              {[...Array(12)].map((_, i) => (
                                <div key={i} className="w-2 h-2 bg-gray-300 rounded-full mx-auto"></div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Ticket Details Section */}
                        <div className="flex-1 bg-gradient-to-r from-red-500 to-red-600 text-white p-6 md:pl-8 relative">
                          {/* Ticket Header */}
                          <div className="flex flex-col md:flex-row md:items-start md:justify-between mb-4">
                            <div className="flex-1">
                              <h3 className="text-xl md:text-2xl font-bold mb-2 leading-tight">
                                {participation.prize_title}
                              </h3>
                              <p className="text-sm opacity-90 mb-1">
                                {t('organization')}
                                <span className="font-medium">{participation.organization_name}</span>
                              </p>
                            </div>
                            
                            {/* Ticket Number - Prominent Display */}
                            <div className="bg-white bg-opacity-20 px-4 py-3 rounded-lg border-2 border-white border-opacity-30 mt-3 md:mt-0 md:ml-4">
                              <div className="text-center">
                                <div className="text-xs opacity-75 uppercase tracking-wide">
                                  {t('ticketNumber')}
                                </div>
                                <div className="text-2xl font-bold font-mono mt-1">
                                  {participation.ticket_number}
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          {/* Ticket Details Grid */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                            <div className="bg-white bg-opacity-10 p-3 rounded-lg">
                              <div className="text-xs opacity-75 uppercase tracking-wide mb-1">
                                {t('prizeValue')}
                              </div>
                              <div className="text-lg font-bold text-yellow-300">
                                ${participation.prize_value?.toLocaleString() || 'N/A'}
                              </div>
                            </div>
                            
                            <div className="bg-white bg-opacity-10 p-3 rounded-lg">
                              <div className="text-xs opacity-75 uppercase tracking-wide mb-1">
                                {t('ticketPrice')}
                              </div>
                              <div className="text-lg font-semibold">
                                ${participation.purchase_price}
                              </div>
                            </div>
                            
                            <div className="bg-white bg-opacity-10 p-3 rounded-lg">
                              <div className="text-xs opacity-75 uppercase tracking-wide mb-1">
                                {participation.draw_date ? 
                                  t('drawDate') : 
                                  t('purchaseDate')
                                }
                              </div>
                              <div className="text-lg font-semibold">
                                {participation.draw_date ? 
                                  new Date(participation.draw_date).toLocaleDateString() : 
                                  new Date(participation.purchased_at).toLocaleDateString()
                                }
                              </div>
                            </div>
                          </div>
                          
                          {/* Action Button */}
                          <div className="flex justify-end">
                            <Link
                              href={`/${locale}/opportunity/${participation.id}`}
                              className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-200 border border-white border-opacity-30 hover:border-opacity-50 inline-flex items-center"
                            >
                              {t('viewDetails')}
                              <svg className="w-4 h-4 ml-2 rtl:ml-0 rtl:mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path>
                              </svg>
                            </Link>
                          </div>
                          
                          {/* Decorative Elements */}
                          <div className="absolute top-4 left-4 opacity-20">
                            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                            </svg>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
