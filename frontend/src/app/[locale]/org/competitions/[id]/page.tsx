'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { getBaseUrl, getImageUrl } from '@/lib/api';

interface OpportunityDetails {
  id: string;
  title: string;
  description: string;
  prizeTitle: string;
  prizeDescription: string;
  prizeValue: number;
  ticketPrice: number;
  maxTickets: number;
  minTickets: number;
  startDate: string;
  endDate: string;
  drawDate: string;
  status: string;
  youtubeStreamUrl?: string;
  prizeImages: {
    images: { url: string; alt: string; thumbnail?: string }[];
    videos?: { url: string; title?: string; thumbnail?: string }[];
    featured_image?: string;
    featured_thumbnail?: string;
  } | null;
  prizeDocuments?: { url: string; name?: string; title?: string; description?: string }[];
  media?: {
    id: string;
    original_name: string;
    mime_type: string;
    file_size: number;
    url: string;
    thumbnail_url?: string;
    medium_url?: string;
    large_url?: string;
  }[];
  metadata: {
    multilingual: {
      title: { ar: string; en: string };
      description: { ar: string; en: string };
      prizeTitle: { ar: string; en: string };
      prizeDescription: { ar: string; en: string };
      termsConditions: { ar: string; en: string };
    };
  };
  termsConditions: string;
  createdAt: string;
  updatedAt: string;
  soldTickets: number;
  revenue: number;
  // Cancellation fields
  cancellationReason?: string;
  cancelledAt?: string;
  cancelledBy?: string;
  cancelledByName?: string;
  // Winner fields
  winner?: {
    ticketId: string;
    ticketNumber: string;
    ticketPurchasedAt: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
    };
  };
}

export default function OpportunityDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [opportunity, setOpportunity] = useState<OpportunityDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const opportunityId = params.id as string;
  const locale = params.locale as string;

  // Safe string formatting functions
  const formatStatus = (status: any): string => {
    const statusStr = status || 'draft';
    return statusStr.charAt(0).toUpperCase() + statusStr.slice(1);
  };



  const formatNumber = (value: any): string => {
    const numValue = typeof value === 'number' ? value : parseInt(value || '0');
    return isNaN(numValue) ? '0' : numValue.toString();
  };

  const calculateProgress = (sold: any, max: any): number => {
    const soldNum = typeof sold === 'number' ? sold : parseInt(sold || '0');
    const maxNum = typeof max === 'number' ? max : parseInt(max || '1');
    if (isNaN(soldNum) || isNaN(maxNum) || maxNum === 0) return 0;
    return Math.round((soldNum / maxNum) * 100);
  };

  useEffect(() => {
    fetchOpportunityDetails();
  }, [opportunityId]);

  const fetchOpportunityDetails = async () => {
    try {
      const token = localStorage.getItem('orgToken');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/org/competitions/${opportunityId}`, {
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch opportunity details');
      }

      const data = await response.json();
      const rawOpportunity = data.data.competition || data.data;
      const mediaFiles = data.data.media || [];

      // Transform data to ensure proper types and handle snake_case fields
      const transformedOpportunity = {
        ...rawOpportunity,
        // Handle both camelCase and snake_case field names
        prizeValue: typeof rawOpportunity.prizeValue === 'number' ? rawOpportunity.prizeValue : parseFloat(rawOpportunity.prize_value || rawOpportunity.prizeValue) || 0,
        ticketPrice: typeof rawOpportunity.ticketPrice === 'number' ? rawOpportunity.ticketPrice : parseFloat(rawOpportunity.ticket_price || rawOpportunity.ticketPrice) || 0,
        maxTickets: typeof rawOpportunity.maxTickets === 'number' ? rawOpportunity.maxTickets : parseInt(rawOpportunity.max_tickets || rawOpportunity.maxTickets) || 0,
        minTickets: typeof rawOpportunity.minTickets === 'number' ? rawOpportunity.minTickets : parseInt(rawOpportunity.min_tickets || rawOpportunity.minTickets) || 0,
        soldTickets: typeof rawOpportunity.soldTickets === 'number' ? rawOpportunity.soldTickets : parseInt(rawOpportunity.sold_tickets || rawOpportunity.soldTickets) || 0,
        revenue: typeof rawOpportunity.revenue === 'number' ? rawOpportunity.revenue : parseFloat(rawOpportunity.revenue) || 0,
        status: rawOpportunity.status || 'draft',
        prizeImages: Array.isArray(rawOpportunity.prize_images || rawOpportunity.prizeImages) ? (rawOpportunity.prize_images || rawOpportunity.prizeImages) : [],
        // Add camelCase versions of snake_case fields for consistency
        prizeTitle: rawOpportunity.prize_title || rawOpportunity.prizeTitle || '',
        prizeDescription: rawOpportunity.prize_description || rawOpportunity.prizeDescription || '',
        startDate: rawOpportunity.start_date || rawOpportunity.startDate,
        endDate: rawOpportunity.end_date || rawOpportunity.endDate,
        drawDate: rawOpportunity.draw_date || rawOpportunity.drawDate,
        termsConditions: rawOpportunity.terms_conditions || rawOpportunity.termsConditions || '',
        youtubeStreamUrl: rawOpportunity.youtube_stream_url || rawOpportunity.youtubeStreamUrl || '',
        // Media files - transform from API response
        media: (mediaFiles || []).map((file: any) => {
          const baseUrl = getBaseUrl();
          return {
            id: file.id,
            original_name: file.original_name,
            mime_type: file.mime_type,
            file_size: file.file_size || 0,
            url: file.image_urls?.original ? `${baseUrl}${file.image_urls.original}` : (file.url ? `${baseUrl}${file.url}` : ''),
            thumbnail_url: file.image_urls?.thumbnail ? `${baseUrl}${file.image_urls.thumbnail}` : (file.thumbnail_url ? `${baseUrl}${file.thumbnail_url}` : undefined),
            medium_url: file.image_urls?.medium ? `${baseUrl}${file.image_urls.medium}` : (file.medium_url ? `${baseUrl}${file.medium_url}` : undefined),
            large_url: file.image_urls?.large ? `${baseUrl}${file.image_urls.large}` : (file.large_url ? `${baseUrl}${file.large_url}` : undefined)
          };
        }),
        // Cancellation fields
        cancellationReason: rawOpportunity.cancellation_reason || rawOpportunity.cancellationReason,
        cancelledAt: rawOpportunity.cancelled_at || rawOpportunity.cancelledAt,
        cancelledBy: rawOpportunity.cancelled_by || rawOpportunity.cancelledBy,
        cancelledByName: rawOpportunity.cancelledByName || rawOpportunity.cancelled_by_name,
      };

      setOpportunity(transformedOpportunity);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString(locale === 'ar' ? 'ar-SA' : 'en-US');
  };

  const formatCurrency = (amount: any) => {
    const numValue = typeof amount === 'number' ? amount : parseFloat(amount || '0');
    const safeAmount = isNaN(numValue) ? 0 : numValue;
    return new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en-US', {
      style: 'currency',
      currency: 'JOD'
    }).format(safeAmount);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading opportunity details...</p>
        </div>
      </div>
    );
  }

  if (error || !opportunity) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Error Loading Opportunity</h1>
          <p className="text-gray-600 mb-4">{error || 'Opportunity not found'}</p>
          <Link
            href={'/' + locale + '/org/competitions'}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Back to Competitions
          </Link>
        </div>
      </div>
    );
  }

  const currentLang = locale as 'ar' | 'en';
  
  const getLocalizedText = (field: keyof typeof opportunity, multilingualField?: keyof NonNullable<typeof opportunity.metadata.multilingual>): string => {
    if (multilingualField && opportunity.metadata?.multilingual?.[multilingualField]) {
      const multilingualValue = opportunity.metadata.multilingual[multilingualField];
      if (multilingualValue && typeof multilingualValue === 'object') {
        const localizedText = multilingualValue[currentLang];
        if (localizedText && typeof localizedText === 'string') {
          return localizedText;
        }
        const fallbackLocale = currentLang === 'ar' ? 'en' : 'ar';
        const fallbackText = multilingualValue[fallbackLocale];
        if (fallbackText && typeof fallbackText === 'string') {
          return fallbackText;
        }
      }
    }
    const fieldValue = opportunity[field];
    if (typeof fieldValue === 'string') {
      return fieldValue;
    }
    if (fieldValue && typeof fieldValue === 'object' && 'ar' in fieldValue && 'en' in fieldValue) {
      const result = (fieldValue as any)[currentLang] || (fieldValue as any)['en'] || (fieldValue as any)['ar'];
      return typeof result === 'string' ? result : '';
    }
    return fieldValue ? String(fieldValue) : '';
  };
  
  const title = getLocalizedText('title', 'title');
  const description = getLocalizedText('description', 'description');
  const prizeTitle = getLocalizedText('prizeTitle', 'prizeTitle');
  const prizeDescription = getLocalizedText('prizeDescription', 'prizeDescription');
  const termsConditions = getLocalizedText('termsConditions', 'termsConditions');

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 rtl:space-x-reverse">
              <Link
                href={'/' + locale + '/org/competitions'}
                className="text-blue-600 hover:text-blue-800"
              >
                ← Back to Competitions
              </Link>
              <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(opportunity.status || 'draft')}`}>
                {formatStatus(opportunity.status)}
              </span>
            </div>
            <div className="flex space-x-3 rtl:space-x-reverse">
              <Link
                href={`/${locale}/org/competitions/${opportunityId}/edit`}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                Edit Opportunity
              </Link>
              <button
                onClick={() => {/* TODO: Implement duplicate */}}
                className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700"
              >
                Duplicate
              </button>
            </div>
          </div>
        </div>

        {/* Cancellation Alert */}
        {opportunity.status === 'cancelled' && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-6" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-6 w-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <div className={`${locale === 'ar' ? 'mr-3' : 'ml-3'} flex-1`}>
                <h3 className="text-lg font-medium text-red-800">
                  {locale === 'ar' ? '⚠️ تم إلغاء المسابقة' : '⚠️ Competition Cancelled'}
                </h3>
                <div className="mt-2 text-sm text-red-700">
                  <p className="mb-3">
                    {locale === 'ar'
                      ? 'تم إلغاء هذه المسابقة من قبل الإدارة. جميع التذاكر المباعة تم استردادها تلقائياً.'
                      : 'This competition has been cancelled by the administration. All sold tickets have been automatically refunded.'
                    }
                  </p>

                  {opportunity.cancellationReason && (
                    <div className="bg-red-100 border border-red-300 rounded-md p-3 mb-3">
                      <h4 className="font-medium text-red-800 mb-1">
                        {locale === 'ar' ? '📝 سبب الإلغاء:' : '📝 Cancellation Reason:'}
                      </h4>
                      <p className="text-red-700 italic">"{opportunity.cancellationReason}"</p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {opportunity.cancelledAt && (
                      <div>
                        <span className="font-medium">
                          {locale === 'ar' ? '⏰ تاريخ الإلغاء:' : '⏰ Cancelled on:'}
                        </span>
                        <br />
                        <span className="text-red-600">
                          {new Date(opportunity.cancelledAt).toLocaleString(locale === 'ar' ? 'ar-JO' : 'en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    )}

                    {opportunity.cancelledByName && (
                      <div>
                        <span className="font-medium">
                          {locale === 'ar' ? '👤 تم الإلغاء بواسطة:' : '👤 Cancelled by:'}
                        </span>
                        <br />
                        <span className="text-red-600">{opportunity.cancelledByName}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Winner Information */}
        {opportunity.status === 'completed' && opportunity.winner && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-6" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-6 w-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className={`${locale === 'ar' ? 'mr-3' : 'ml-3'} flex-1`}>
                <h3 className="text-lg font-medium text-green-800">
                  {locale === 'ar' ? '🏆 تم إجراء السحب - يوجد فائز!' : '🏆 Draw Completed - We Have a Winner!'}
                </h3>
                <div className="mt-2 text-sm text-green-700">
                  <p className="mb-3">
                    {locale === 'ar'
                      ? 'تم إجراء السحب بنجاح وتم اختيار الفائز. تفاصيل الفائز والتذكرة الفائزة أدناه:'
                      : 'The draw has been completed successfully and a winner has been selected. Winner and winning ticket details below:'
                    }
                  </p>

                  <div className="bg-green-100 border border-green-300 rounded-md p-4 mb-3">
                    <h4 className="font-medium text-green-800 mb-3">
                      {locale === 'ar' ? '🎫 تفاصيل التذكرة الفائزة:' : '🎫 Winning Ticket Details:'}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div>
                        <span className="font-medium text-green-800">
                          {locale === 'ar' ? 'رقم التذكرة:' : 'Ticket Number:'}
                        </span>
                        <br />
                        <span className="text-green-700 font-mono text-lg">{opportunity.winner.ticketNumber}</span>
                      </div>
                      <div>
                        <span className="font-medium text-green-800">
                          {locale === 'ar' ? 'تاريخ الشراء:' : 'Purchase Date:'}
                        </span>
                        <br />
                        <span className="text-green-700">
                          {new Date(opportunity.winner.ticketPurchasedAt).toLocaleDateString(locale === 'ar' ? 'ar-JO' : 'en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-yellow-50 border border-yellow-300 rounded-md p-4">
                    <h4 className="font-medium text-yellow-800 mb-3">
                      {locale === 'ar' ? '👤 معلومات الفائز:' : '👤 Winner Information:'}
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div>
                        <span className="font-medium text-yellow-800">
                          {locale === 'ar' ? 'الاسم:' : 'Name:'}
                        </span>
                        <br />
                        <span className="text-yellow-700 font-medium">
                          {opportunity.winner.user.firstName} {opportunity.winner.user.lastName}
                        </span>
                      </div>
                      <div>
                        <span className="font-medium text-yellow-800">
                          {locale === 'ar' ? 'البريد الإلكتروني:' : 'Email:'}
                        </span>
                        <br />
                        <span className="text-yellow-700">{opportunity.winner.user.email}</span>
                      </div>
                      {opportunity.winner.user.phone && (
                        <div>
                          <span className="font-medium text-yellow-800">
                            {locale === 'ar' ? 'رقم الهاتف:' : 'Phone:'}
                          </span>
                          <br />
                          <span className="text-yellow-700">{opportunity.winner.user.phone}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Information */}
            <div className="bg-white rounded-lg shadow-md p-6" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
              <h2 className="text-xl font-semibold mb-4">
                {locale === 'ar' ? 'معلومات المسابقة' : 'Competition Information'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {locale === 'ar' ? 'العنوان' : 'Title'}
                  </label>
                  <p className="text-gray-900">{title}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {locale === 'ar' ? 'الحالة' : 'Status'}
                  </label>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(opportunity.status)}`}>
                    {opportunity.status.charAt(0).toUpperCase() + opportunity.status.slice(1)}
                  </span>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {locale === 'ar' ? 'الوصف' : 'Description'}
                  </label>
                  <p className="text-gray-900">{description}</p>
                </div>
              </div>
            </div>

            {/* Prize Information */}
            <div className="bg-white rounded-lg shadow-md p-6" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
              <h2 className="text-xl font-semibold mb-4">
                {locale === 'ar' ? 'معلومات الجائزة' : 'Prize Information'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {locale === 'ar' ? 'عنوان الجائزة' : 'Prize Title'}
                  </label>
                  <p className="text-gray-900">{prizeTitle}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {locale === 'ar' ? 'قيمة الجائزة' : 'Prize Value'}
                  </label>
                  <p className="text-gray-900 font-semibold text-lg">{formatCurrency(opportunity.prizeValue)}</p>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {locale === 'ar' ? 'وصف الجائزة' : 'Prize Description'}
                  </label>
                  <p className="text-gray-900">{prizeDescription}</p>
                </div>
              </div>

              {/* Prize Images */}
              {opportunity.prizeImages && opportunity.prizeImages.images && opportunity.prizeImages.images.length > 0 && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {locale === 'ar' ? 'صور الجائزة' : 'Prize Images'}
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {opportunity.prizeImages.images.map((image, index) => (
                      <div key={index} className="aspect-square rounded-lg overflow-hidden bg-gray-100">
                        <img
                          src={getImageUrl(image.url)}
                          alt={image.alt || `Prize image ${index + 1}`}
                          className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
                          onClick={() => window.open(getImageUrl(image.url), '_blank')}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Prize Videos */}
              {opportunity.prizeImages && opportunity.prizeImages.videos && opportunity.prizeImages.videos.length > 0 && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {locale === 'ar' ? 'فيديوهات الجائزة' : 'Prize Videos'}
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {opportunity.prizeImages.videos.map((video, index) => (
                      <div key={index} className="rounded-lg overflow-hidden bg-gray-100">
                        <video
                          controls
                          autoPlay
                          muted
                          loop
                          playsInline
                          className="w-full h-auto"
                          preload="metadata"
                        >
                          <source src={getImageUrl(video.url)} type="video/mp4" />
                          Your browser does not support the video tag.
                        </video>
                        {video.title && (
                          <div className="p-2 text-sm text-gray-600">{String(video.title || '')}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Prize Documents */}
              {opportunity.prizeDocuments && opportunity.prizeDocuments.length > 0 && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {locale === 'ar' ? 'مستندات الجائزة' : 'Prize Documents'}
                  </label>
                  <div className="space-y-2">
                    {opportunity.prizeDocuments.map((document, index) => (
                      <div key={index} className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                        <div className="flex-shrink-0 mr-3">
                          <svg className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {String(document.name || document.title || `Document ${index + 1}` || '')}
                          </p>
                          {document.description && (
                            <p className="text-sm text-gray-500 truncate">{String(document.description || '')}</p>
                          )}
                        </div>
                        <div className="flex-shrink-0">
                          <a
                            href={getImageUrl(document.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                          >
                            <svg className={`h-4 w-4 ${locale === 'ar' ? 'ml-1' : 'mr-1'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            {locale === 'ar' ? 'تحميل' : 'Download'}
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Media Files */}
            {opportunity.media && opportunity.media.length > 0 && (
              <div className="bg-white rounded-lg shadow-md p-6" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
                <h2 className="text-xl font-semibold mb-4">
                  {locale === 'ar' ? 'الملفات الإضافية' : 'Additional Media Files'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {opportunity.media.map((mediaFile, index) => {
                    const isImage = mediaFile.mime_type.startsWith('image/');
                    const isVideo = mediaFile.mime_type.startsWith('video/');
                    const isDocument = !isImage && !isVideo;
                    
                    return (
                      <div key={mediaFile.id} className="border rounded-lg overflow-hidden bg-gray-50 hover:bg-gray-100 transition-colors">
                        {isImage && (
                          <div className="aspect-video bg-gray-200 flex items-center justify-center">
                            <img
                              src={mediaFile.thumbnail_url || mediaFile.url}
                              alt={mediaFile.original_name}
                              className="max-w-full max-h-full object-contain cursor-pointer"
                              onClick={() => window.open(mediaFile.url, '_blank')}
                            />
                          </div>
                        )}
                        {isVideo && (
                          <div className="aspect-video bg-gray-200">
                            <video
                              controls
                              autoPlay
                              muted
                              loop
                              playsInline
                              className="w-full h-full object-contain"
                              preload="metadata"
                            >
                              <source src={mediaFile.url} type={mediaFile.mime_type} />
                              Your browser does not support the video tag.
                            </video>
                          </div>
                        )}
                        {isDocument && (
                          <div className="aspect-video bg-gray-200 flex items-center justify-center">
                            <svg className="h-16 w-16 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </div>
                        )}
                        <div className="p-3">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {mediaFile.original_name}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {mediaFile.mime_type} • {(mediaFile.file_size / 1024 / 1024).toFixed(2)} MB
                          </p>
                          <a
                            href={mediaFile.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center mt-2 px-3 py-1 border border-transparent text-xs leading-4 font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                          >
                            <svg className={`h-3 w-3 ${locale === 'ar' ? 'ml-1' : 'mr-1'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            {locale === 'ar' ? 'تحميل' : 'Download'}
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Terms and Conditions */}
            <div className="bg-white rounded-lg shadow-md p-6" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
              <h2 className="text-xl font-semibold mb-4">
                {locale === 'ar' ? 'الشروط والأحكام' : 'Terms and Conditions'}
              </h2>
              <div className="prose max-w-none">
                <p className="text-gray-900 whitespace-pre-wrap">{termsConditions}</p>
              </div>
            </div>
          </div>

          {/* Right Column - Stats and Dates */}
          <div className="space-y-6">
            {/* Statistics */}
            <div className="bg-white rounded-lg shadow-md p-6" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
              <h2 className="text-xl font-semibold mb-4">
                {locale === 'ar' ? 'الإحصائيات' : 'Statistics'}
              </h2>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    {locale === 'ar' ? 'التذاكر المباعة' : 'Tickets Sold'}
                  </span>
                  <span className="font-semibold">{formatNumber(opportunity.soldTickets)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    {locale === 'ar' ? 'الحد الأقصى للتذاكر' : 'Max Tickets'}
                  </span>
                  <span className="font-semibold">{formatNumber(opportunity.maxTickets)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    {locale === 'ar' ? 'سعر التذكرة' : 'Ticket Price'}
                  </span>
                  <span className="font-semibold">{formatCurrency(opportunity.ticketPrice)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    {locale === 'ar' ? 'الإيرادات' : 'Revenue'}
                  </span>
                  <span className="font-semibold">{formatCurrency(opportunity.revenue)}</span>
                </div>
                <div className="pt-2 border-t">
                  <div className="flex justify-between">
                    <span className="text-gray-600">
                      {locale === 'ar' ? 'التقدم' : 'Progress'}
                    </span>
                    <span className="font-semibold">
                      {calculateProgress(opportunity.soldTickets, opportunity.maxTickets)}%
                    </span>
                  </div>
                  <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{ width: `${Math.min(calculateProgress(opportunity.soldTickets, opportunity.maxTickets), 100)}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Important Dates */}
            <div className="bg-white rounded-lg shadow-md p-6" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
              <h2 className="text-xl font-semibold mb-4">
                {locale === 'ar' ? 'التواريخ المهمة' : 'Important Dates'}
              </h2>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    {locale === 'ar' ? 'تاريخ البداية' : 'Start Date'}
                  </label>
                  <p className="text-gray-900">{formatDate(opportunity.startDate)}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    {locale === 'ar' ? 'تاريخ النهاية' : 'End Date'}
                  </label>
                  <p className="text-gray-900">{formatDate(opportunity.endDate)}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    {locale === 'ar' ? 'تاريخ السحب' : 'Draw Date'}
                  </label>
                  <p className="text-gray-900">{formatDate(opportunity.drawDate)}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    {locale === 'ar' ? 'تاريخ الإنشاء' : 'Created'}
                  </label>
                  <p className="text-gray-900">{formatDate(opportunity.createdAt)}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    {locale === 'ar' ? 'آخر تحديث' : 'Last Updated'}
                  </label>
                  <p className="text-gray-900">{formatDate(opportunity.updatedAt)}</p>
                </div>
              </div>
            </div>

            {/* YouTube Stream */}
            {opportunity.youtubeStreamUrl && (
              <div className="bg-white rounded-lg shadow-md p-6" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
                <h2 className="text-xl font-semibold mb-4">
                  {locale === 'ar' ? 'البث المباشر' : 'Live Stream'}
                </h2>
                {opportunity.youtubeStreamUrl.includes('youtube.com') || opportunity.youtubeStreamUrl.includes('youtu.be') ? (
                  <div className="aspect-video">
                    <iframe
                      src={opportunity.youtubeStreamUrl.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/')}
                      title="Competition Live Stream"
                      className="w-full h-full rounded-lg"
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    ></iframe>
                  </div>
                ) : (
                  <a
                    href={opportunity.youtubeStreamUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                  >
                    <svg className={`h-5 w-5 ${locale === 'ar' ? 'ml-2' : 'mr-2'}`} fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                    </svg>
                    {locale === 'ar' ? 'مشاهدة البث المباشر' : 'Watch Live Stream'}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
