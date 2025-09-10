'use client';

import { useState, useEffect } from 'react';
import ChanceCard from './ChanceCard';
import { getApiUrl } from '@/lib/api';

interface Opportunity {
  id: string;
  title: string;
  description: string;
  prizeTitle: string;
  prizeDescription: string;
  prizeValue: number;
  prizeImages: {
    images: { url: string | { large?: string; medium?: string; small?: string; thumb?: string; original?: string }; alt: string; thumbnail?: string | { large?: string; medium?: string; small?: string; thumb?: string; original?: string } }[];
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
  organization: {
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

interface ActiveOpportunitiesProps {
  locale: string;
  showAll?: boolean;
  limit?: number;
}

export default function ActiveOpportunities({ locale, showAll = false, limit = 3 }: ActiveOpportunitiesProps) {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchOpportunities = async (page = 1) => {
    try {
      setLoading(true);
      const actualLimit = showAll ? 6 : limit;
      const apiUrl = getApiUrl();
      const response = await fetch(`${apiUrl}/public/competitions?page=${page}&limit=${actualLimit}&sortBy=draw_date&sortOrder=asc`, {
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
        // Фильтруем розыгрыши, исключая те, что имеют статус 'live'
        const filteredCompetitions = transformedCompetitions.filter((comp: Opportunity) => 
          comp.status !== 'live'
        );
        setOpportunities(filteredCompetitions);
        if (data.data.pagination) {
          setTotalPages(data.data.pagination.totalPages || 1);
          setCurrentPage(data.data.pagination.currentPage || 1);
        } else {
          setTotalPages(1);
          setCurrentPage(1);
        }
      } else {
        setError(locale === 'ar' ? 'فشل في تحميل الفرص' : 'Failed to load opportunities');
      }
    } catch (error) {
      console.error('Error fetching opportunities:', error);
      setError(locale === 'ar' ? 'حدث خطأ أثناء تحميل الفرص' : 'Error loading opportunities');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOpportunities();
  }, []);

  if (loading) {
    return (
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              {locale === 'ar' ? 'أقرب الفرص' : 'Upcoming Draws'}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[...Array(6)].map((_, index) => (
              <div key={index} className="bg-white rounded-xl shadow-lg overflow-hidden animate-pulse">
                <div className="h-48 bg-gray-300"></div>
                <div className="p-6">
                  <div className="h-4 bg-gray-300 rounded mb-2"></div>
                  <div className="h-6 bg-gray-300 rounded mb-4"></div>
                  <div className="h-4 bg-gray-300 rounded mb-2"></div>
                  <div className="h-8 bg-gray-300 rounded mb-4"></div>
                  <div className="h-2 bg-gray-300 rounded mb-4"></div>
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
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              {locale === 'ar' ? 'أقرب الفرص' : 'Upcoming Draws'}
            </h2>
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded max-w-md mx-auto">
              {error}
            </div>
            <button
              onClick={() => fetchOpportunities()}
              className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg transition-colors"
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
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              {locale === 'ar' ? 'أقرب الفرص' : 'Upcoming Draws'}
            </h2>
            <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded max-w-md mx-auto">
              {locale === 'ar' ? 'لا توجد فرص متاحة حالياً' : 'No opportunities available at the moment'}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 bg-gray-50">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            {locale === 'ar' ? 'الفرص المتاحة الآن' : 'Available Opportunities Now'}
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            {locale === 'ar'
              ? 'اكتشف أقرب الفرص المتاحة واغتنم فرصتك للفوز بجوائز مذهلة'
              : 'Discover the nearest upcoming draws and seize your chance to win amazing prizes'
            }
          </p>
        </div>

        {/* Opportunity Grid */}
        <div className={`grid gap-8 mb-12 ${
          showAll
            ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
        }`}>
          {opportunities.map((opportunity) => (
            <ChanceCard key={opportunity.id} opportunity={opportunity} locale={locale} />
          ))}
        </div>

        {/* Pagination - only show if showAll is true */}
        {showAll && totalPages > 1 && (
          <div className="flex justify-center">
            <div className="flex space-x-2 rtl:space-x-reverse">
              <button
                onClick={() => fetchOpportunities(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-4 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {locale === 'ar' ? 'السابق' : 'Previous'}
              </button>
              
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => fetchOpportunities(page)}
                  className={`px-4 py-2 text-sm font-medium rounded-md ${
                    currentPage === page
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {page}
                </button>
              ))}
              
              <button
                onClick={() => fetchOpportunities(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-4 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {locale === 'ar' ? 'التالي' : 'Next'}
              </button>
            </div>
          </div>
        )}

        {/* View All Button - only show if not showing all */}
        {!showAll && (
          <div className="text-center mt-8">
            <a
              href={'/' + locale + '/opportunities'}
              className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-medium px-8 py-3 rounded-lg transition-colors duration-200"
            >
              {locale === 'ar' ? 'عرض جميع الفرص' : 'View All Opportunities'}
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
