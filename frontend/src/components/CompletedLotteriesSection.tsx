'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import TimeRemainingBadge from './TimeRemainingBadge';
import { getApiUrl, getImageUrl } from '@/lib/api';

interface CompletedOpportunity {
  id: string;
  title: string;
  titleAr: string;
  prizeTitle: string;
  prizeTitleAr: string;
  prizeValue: number;
  prizeImages: {
    images: { url: string; alt: string; thumbnail?: string }[];
    featured_image?: string;
    featured_thumbnail?: string;
  } | null;
  drawDate: string;
  endDate: string;
  status: string;
  winnerId: string;
  winnerName: string;
  winnerNameAr: string;
  organizationName: string;
  organizationNameAr: string;
  ticketPrice: number;
  soldTickets: number;
  maxTickets: number;
}

interface CompletedOpportunitiesSectionProps {
  locale: string;
  limit?: number;
  showTitle?: boolean;
}

export default function CompletedOpportunitiesSection({ 
  locale, 
  limit = 6,
  showTitle = true 
}: CompletedOpportunitiesSectionProps) {
  const [completedOpportunities, setCompletedOpportunities] = useState<CompletedOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCompletedOpportunities = async () => {
      try {
        setLoading(true);
        const apiUrl = getApiUrl();
        const response = await fetch(
          `${apiUrl}/public/competitions/completed?limit=${limit}&sortBy=draw_date&sortOrder=desc`
        );
        
        if (!response.ok) {
          throw new Error('Failed to fetch completed opportunities');
        }
        
        const data = await response.json();
        
        if (data.success) {
          setCompletedOpportunities(data.data.competitions || []);
        } else {
          setError(data.error || 'Failed to load completed opportunities');
        }
      } catch (err) {
        console.error('Error fetching completed opportunities:', err);
        setError('Failed to load completed opportunities');
      } finally {
        setLoading(false);
      }
    };

    fetchCompletedOpportunities();
  }, [limit]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(locale === 'ar' ? 'ar-JO' : 'en-JO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(locale === 'ar' ? 'ar-JO' : 'en-JO', {
      style: 'currency',
      currency: 'JOD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getLocalizedText = (opportunity: CompletedOpportunity, field: string) => {
    const arField = field + 'Ar';
    if (locale === 'ar' && opportunity[arField as keyof CompletedOpportunity]) {
      return opportunity[arField as keyof CompletedOpportunity] as string;
    }
    return opportunity[field as keyof CompletedOpportunity] as string;
  };

  if (loading) {
    return (
      <div className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {showTitle && (
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                {locale === 'ar' ? 'الفرص المكتملة' : 'Completed Opportunities'}
              </h2>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[...Array(limit)].map((_, index) => (
              <div key={`skeleton-${index}`} className="bg-white rounded-xl shadow-lg overflow-hidden animate-pulse">
                <div className="h-48 bg-gray-300"></div>
                <div className="p-6">
                  <div className="h-4 bg-gray-300 rounded mb-2"></div>
                  <div className="h-4 bg-gray-300 rounded mb-4 w-3/4"></div>
                  <div className="h-6 bg-gray-300 rounded mb-4"></div>
                  <div className="h-4 bg-gray-300 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  if (completedOpportunities.length === 0) {
    return (
      <div className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {showTitle && (
            <h2 className="text-3xl font-bold text-gray-900 mb-8">
              {locale === 'ar' ? 'الفرص المكتملة' : 'Completed Opportunities'}
            </h2>
          )}
          <p className="text-gray-600">
            {locale === 'ar' ? 'لا توجد فرص مكتملة حالياً' : 'No completed opportunities available'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {showTitle && (
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              {locale === 'ar' ? 'الفرص المكتملة' : 'Completed Opportunities'}
            </h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              {locale === 'ar' 
                ? 'اكتشف الفائزين في السحوبات السابقة والجوائز التي تم توزيعها'
                : 'Discover the winners of previous draws and the prizes that have been awarded'
              }
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {completedOpportunities.map((opportunity) => {
            const mainImage = opportunity.prizeImages && opportunity.prizeImages.images && opportunity.prizeImages.images.length > 0
              ? getImageUrl(opportunity.prizeImages.images[0].url)
              : '/placeholder-chance.svg';

            return (
              <div key={opportunity.id} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300 group">
                {/* Image */}
                <Link href={`/${locale}/opportunity/${opportunity.id}`} className="block">
                  <div className="relative h-48 bg-gray-200">
                    <img
                      src={mainImage}
                      alt={getLocalizedText(opportunity, 'prizeTitle')}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src = '/placeholder-chance.svg';
                      }}
                    />
                    
                    {/* Completed Badge */}
                    <div className="absolute top-4 right-4">
                      <TimeRemainingBadge 
                        endDate={opportunity.endDate}
                        drawDate={opportunity.drawDate}
                        locale={locale}
                        status={opportunity.status}
                        winnerId={opportunity.winnerId}
                      />
                    </div>

                    {/* Winner Badge */}
                    <div className="absolute top-4 left-4 bg-green-600 text-white px-3 py-1 rounded-full text-sm font-medium">
                      <div className="flex items-center space-x-1 rtl:space-x-reverse">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 3l14 9-14 9V3z"/>
                        </svg>
                        <span>{locale === 'ar' ? 'فائز' : 'Winner'}</span>
                      </div>
                    </div>
                  </div>
                </Link>

                {/* Content */}
                <div className="p-6">
                  {/* Title */}
                  <Link href={`/${locale}/opportunity/${opportunity.id}`}>
                    <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-red-600 transition-colors line-clamp-2">
                      {getLocalizedText(opportunity, 'title')}
                    </h3>
                  </Link>

                  {/* Prize */}
                  <div className="mb-4">
                    <p className="text-lg font-semibold text-red-600 mb-1">
                      {getLocalizedText(opportunity, 'prizeTitle')}
                    </p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(opportunity.prizeValue)}
                    </p>
                  </div>

                  {/* Winner Info */}
                  <div className="mb-4 p-3 bg-green-50 rounded-lg border border-green-200">
                    <p className="text-sm text-green-800 font-medium mb-1">
                      {locale === 'ar' ? 'الفائز:' : 'Winner:'}
                    </p>
                    <p className="text-green-900 font-semibold">
                      {getLocalizedText(opportunity, 'winnerName')}
                    </p>
                  </div>

                  {/* Organization */}
                  <div className="mb-4">
                    <p className="text-sm text-gray-600 mb-1">
                      {locale === 'ar' ? 'بواسطة:' : 'By:'}
                    </p>
                    <p className="text-gray-900 font-medium">
                      {getLocalizedText(opportunity, 'organizationName')}
                    </p>
                  </div>

                  {/* Draw Date */}
                  <div className="text-xs text-gray-500 mb-4">
                    <div className="flex justify-between">
                      <span>{locale === 'ar' ? 'تاريخ السحب:' : 'Draw Date:'}</span>
                      <span>{formatDate(opportunity.drawDate)}</span>
                    </div>
                  </div>

                  {/* View Details Button */}
                  <Link
                    href={`/${locale}/opportunity/${opportunity.id}`}
                    className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2 px-4 rounded-lg transition-colors duration-200 text-center block"
                  >
                    {locale === 'ar' ? 'عرض التفاصيل' : 'View Details'}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* View All Link */}
        {showTitle && (
          <div className="text-center mt-12">
            <Link
              href={`/${locale}/history`}
              className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-red-600 hover:bg-red-700 transition-colors duration-200"
            >
              {locale === 'ar' ? 'عرض جميع السحوبات المكتملة' : 'View All Completed Draws'}
              <svg className={`ml-2 rtl:ml-0 rtl:mr-2 -mr-1 w-5 h-5 ${locale === 'ar' ? 'rotate-180' : ''}`} fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd"/>
              </svg>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
