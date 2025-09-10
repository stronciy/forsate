'use client';

import { useState, useEffect } from 'react';
import { getApiUrl, getImageUrl } from '@/lib/api';
import Link from 'next/link';

interface Opportunity {
  id: string;
  title: string;
  description: string;
  prizeTitle: string;
  prizeDescription: string;
  prizeValue: number;
  prizeImages: {
    images: { url: string; alt: string; thumbnail?: string }[];
    featured_image?: string;
    featured_thumbnail?: string;
  } | null;
  ticketPrice: number;
  maxTickets: number;
  soldTickets: number;
  remainingTickets: number;
  completionPercentage: number;
  daysRemaining: number;
  startDate: string;
  endDate: string;
  drawDate: string;
  status?: string;
  winnerId?: string;
  youtubeUrl?: string;
  organization?: {
    name: string;
    logo?: string;
  };
  metadata?: {
    multilingual?: {
      title?: { ar: string; en: string };
      description?: { ar: string; en: string };
      prizeTitle?: { ar: string; en: string };
      prizeDescription?: { ar: string; en: string };
    };
  };
}

interface LiveStreamingSectionProps {
  locale: string;
  limit?: number;
}

export default function LiveStreamingSection({ locale, limit = 6 }: LiveStreamingSectionProps) {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLiveOpportunities = async () => {
    try {
      setLoading(true);
      const apiUrl = getApiUrl();
      const response = await fetch(`${apiUrl}/public/competitions?status=live&limit=${limit}&sortBy=draw_date&sortOrder=asc`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        credentials: 'include',
        mode: 'cors',
      });

      if (response.ok) {
        const data = await response.json();
        const competitions = data.data.competitions || data.data.opportunities || [];
        // Transform data to ensure multilingual fields are properly handled
        const transformedCompetitions = competitions.map((comp: any) => {
          // Helper function to safely extract string from multilingual field
          const getStringValue = (field: any): string => {
            if (typeof field === 'string') return field;
            if (field && typeof field === 'object') {
              return field[locale as 'ar' | 'en'] || field.en || field.ar || '';
            }
            return String(field || '');
          };

          return {
            ...comp,
            // Ensure all multilingual fields are converted to strings
            title: getStringValue(comp.title),
            description: getStringValue(comp.description),
            prizeTitle: getStringValue(comp.prizeTitle),
            prizeDescription: getStringValue(comp.prizeDescription),
          };
        });
        setOpportunities(transformedCompetitions);
      } else {
        setError(locale === 'ar' ? 'فشل في تحميل البث المباشر' : 'Failed to load live streams');
      }
    } catch (error) {
      console.error('Error fetching live opportunities:', error);
      setError(locale === 'ar' ? 'حدث خطأ أثناء تحميل البث المباشر' : 'Error loading live streams');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveOpportunities();
  }, []);

  const getTitle = (opportunity: Opportunity) => {
    if (opportunity.metadata?.multilingual?.title) {
      const multilingualValue = opportunity.metadata.multilingual.title;
      if (multilingualValue && typeof multilingualValue === 'object') {
        const localizedText = multilingualValue[locale as 'ar' | 'en'];
        if (localizedText && typeof localizedText === 'string') {
          return localizedText;
        }
        const fallbackLocale = locale === 'ar' ? 'en' : 'ar';
        const fallbackText = multilingualValue[fallbackLocale];
        if (fallbackText && typeof fallbackText === 'string') {
          return fallbackText;
        }
      }
    }
    const titleValue = opportunity.title;
    if (typeof titleValue === 'string') {
      return titleValue;
    }
    if (titleValue && typeof titleValue === 'object' && 'ar' in titleValue && 'en' in titleValue) {
      return titleValue[locale as 'ar' | 'en'] || titleValue['en'] || titleValue['ar'] || '';
    }
    return (titleValue as any)?.toString?.() || '';
  };

  const getDescription = (opportunity: Opportunity) => {
    if (opportunity.metadata?.multilingual?.description) {
      const multilingualValue = opportunity.metadata.multilingual.description;
      if (multilingualValue && typeof multilingualValue === 'object') {
        const localizedText = multilingualValue[locale as 'ar' | 'en'];
        if (localizedText && typeof localizedText === 'string') {
          return localizedText;
        }
        const fallbackLocale = locale === 'ar' ? 'en' : 'ar';
        const fallbackText = multilingualValue[fallbackLocale];
        if (fallbackText && typeof fallbackText === 'string') {
          return fallbackText;
        }
      }
    }
    const descriptionValue = opportunity.description;
    if (typeof descriptionValue === 'string') {
      return descriptionValue;
    }
    if (descriptionValue && typeof descriptionValue === 'object' && 'ar' in descriptionValue && 'en' in descriptionValue) {
      return descriptionValue[locale as 'ar' | 'en'] || descriptionValue['en'] || descriptionValue['ar'] || '';
    }
    return (descriptionValue as any)?.toString?.() || '';
  };

  const getPrizeTitle = (opportunity: Opportunity) => {
    if (opportunity.metadata?.multilingual?.prizeTitle) {
      const multilingualValue = opportunity.metadata.multilingual.prizeTitle;
      if (multilingualValue && typeof multilingualValue === 'object') {
        const localizedText = multilingualValue[locale as 'ar' | 'en'];
        if (localizedText && typeof localizedText === 'string') {
          return localizedText;
        }
        const fallbackLocale = locale === 'ar' ? 'en' : 'ar';
        const fallbackText = multilingualValue[fallbackLocale];
        if (fallbackText && typeof fallbackText === 'string') {
          return fallbackText;
        }
      }
    }
    const prizeTitleValue = opportunity.prizeTitle;
    if (typeof prizeTitleValue === 'string') {
      return prizeTitleValue;
    }
    if (prizeTitleValue && typeof prizeTitleValue === 'object' && 'ar' in prizeTitleValue && 'en' in prizeTitleValue) {
      return prizeTitleValue[locale as 'ar' | 'en'] || prizeTitleValue['en'] || prizeTitleValue['ar'] || '';
    }
    return (prizeTitleValue as any)?.toString?.() || '';
  };

  if (loading) {
    return (
      <section className="py-16 bg-red-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              {locale === 'ar' ? 'البث المباشر' : 'Live Streaming'}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[...Array(3)].map((_, index) => (
              <div key={index} className="bg-white rounded-xl shadow-lg overflow-hidden animate-pulse border">
                <div className="h-48 bg-gray-300"></div>
                <div className="p-6">
                  <div className="h-4 bg-gray-300 rounded mb-2"></div>
                  <div className="h-6 bg-gray-300 rounded mb-4"></div>
                  <div className="h-4 bg-gray-300 rounded mb-2"></div>
                  <div className="h-8 bg-gray-300 rounded mb-4"></div>
                  <div className="h-10 bg-gray-300 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-16 bg-red-50">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              {locale === 'ar' ? 'البث المباشر' : 'Live Streaming'}
            </h2>
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded max-w-md mx-auto">
              {error}
            </div>
            <button
              onClick={() => fetchLiveOpportunities()}
              className="mt-4 bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg transition-colors"
            >
              {locale === 'ar' ? 'إعادة المحاولة' : 'Try Again'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (opportunities.length === 0) {
    return (
      <section className="py-16 bg-red-50">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              {locale === 'ar' ? 'البث المباشر' : 'Live Streaming'}
            </h2>
            <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded max-w-md mx-auto">
              {locale === 'ar' ? 'لا يوجد بث مباشر حالياً' : 'No live streams currently available'}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 bg-red-50">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            {locale === 'ar' ? 'البث المباشر' : 'Live Streaming'}
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            {locale === 'ar'
              ? 'شاهد السحوبات المباشرة الآن واكتشف الفائزين لحظة بلحظة'
              : 'Watch live draws now and discover winners in real-time'
            }
          </p>
        </div>

        {/* Live Streams Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
          {opportunities.map((opportunity) => {
            const mainImage = opportunity.prizeImages && opportunity.prizeImages.images && opportunity.prizeImages.images.length > 0
              ? getImageUrl(opportunity.prizeImages.images[0].url)
              : '/placeholder-chance.svg';

            return (
              <div key={opportunity.id} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300 border border-red-200">
                {/* Live Badge */}
                <div className="relative">
                  <div className="absolute top-4 left-4 z-10">
                    <span className="bg-red-600 text-white px-3 py-1 rounded-full text-sm font-medium flex items-center">
                      <span className="w-2 h-2 bg-white rounded-full mr-2 animate-pulse"></span>
                      {locale === 'ar' ? 'مباشر' : 'LIVE'}
                    </span>
                  </div>
                  
                  <img
                    src={mainImage}
                    alt={getPrizeTitle(opportunity)}
                    className="w-full h-48 object-cover"
                    onError={(e) => {
                      e.currentTarget.src = '/placeholder-chance.svg';
                    }}
                  />
                </div>

                <div className="p-6">
                  {/* Organization */}
                  <div className="flex items-center mb-3">
                    {opportunity.organization?.logo && (
              <img
                src={opportunity.organization.logo}
                 alt={String(opportunity.organization.name || 'Organization logo')}
                className="w-6 h-6 rounded-full mr-2 rtl:mr-0 rtl:ml-2"
              />
            )}
            <span className="text-sm text-gray-600">{String(opportunity.organization?.name || 'Unknown Organization')}</span>
                  </div>

                  {/* Title */}
                  <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2">
                    {getTitle(opportunity)}
                  </h3>

                  {/* Prize */}
                  <div className="mb-4">
                    <p className="text-lg font-semibold text-red-600 mb-1">
                      {getPrizeTitle(opportunity)}
                    </p>
                    <div className="inline-block bg-gray-50 px-4 py-2 rounded-md shadow-sm border border-gray-100">
                      <p className="text-xl font-bold font-mono tracking-wider text-red-600">
                        {opportunity.prizeValue ? opportunity.prizeValue.toLocaleString() : 'N/A'} {locale === 'ar' ? 'д.أ' : 'JOD'}
                      </p>
                    </div>
                  </div>

                  {/* Watch Live Button */}
                  <Link
                    href={`/${locale}/live-stream/${opportunity.id}`}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center"
                  >
                    <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                    </svg>
                    {locale === 'ar' ? 'شاهد البث المباشر' : 'Watch Live Stream'}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}