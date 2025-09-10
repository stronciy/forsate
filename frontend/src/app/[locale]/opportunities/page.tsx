'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import ChanceCard from '@/components/ChanceCard';
import Layout from '@/components/Layout';
import PageHeader from '@/components/ui/PageHeader';
import ContentSection from '@/components/ui/ContentSection';
import FilterBar from '@/components/ui/FilterBar';

interface Opportunity {
  id: string;
  title: string;
  description: string;
  prizeTitle: string;
  prizeDescription: string;
  prizeValue: number;
  prizeImages: {
    images: { url: string | { large?: string; medium?: string; small?: string; thumb?: string; original?: string }; alt: string; thumbnail?: string | { large?: string; medium?: string; small?: string; thumb?: string; original?: string }; type?: string; mimeType?: string }[];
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
  youtubeStreamUrl?: string;
  organization: {
    name: string;
    logo?: string;
  };
  winnerName?: string;
  winningTicketNumber?: string;
  metadata?: {
    multilingual?: {
      title?: { ar: string; en: string };
      description?: { ar: string; en: string };
      prizeTitle?: { ar: string; en: string };
      prizeDescription?: { ar: string; en: string };
    };
    category?: string;
    brand?: string;
    location?: string;
  };
}

interface Filters {
  organization: string;
  minPrice: string;
  maxPrice: string;
  sortBy: string;
  sortOrder: string;
  competitionType: string;
}

export default function OpportunitiesPage() {
  const params = useParams();
  const locale = params.locale as string;
  const t = useTranslations('opportunities');
  
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [organizations, setOrganizations] = useState<Array<{id: string, name: string}>>([]);
  
  const [filters, setFilters] = useState<Filters>({
    organization: '',
    minPrice: '',
    maxPrice: '',
    sortBy: 'created_at',
    sortOrder: 'desc',
    competitionType: ''
  });

  const fetchOpportunities = useCallback(async (page = 1, currentFilters = filters) => {
    try {
      setLoading(true);
      
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: '9',
        sortBy: currentFilters.sortBy,
        sortOrder: currentFilters.sortOrder
      });


      if (currentFilters.organization) queryParams.append('organization', currentFilters.organization);
      if (currentFilters.minPrice) queryParams.append('minPrice', currentFilters.minPrice);
      if (currentFilters.maxPrice) queryParams.append('maxPrice', currentFilters.maxPrice);
      if (currentFilters.competitionType) queryParams.append('competitionType', currentFilters.competitionType);

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/public/competitions?${queryParams}`);
      
      if (response.ok) {
        const data = await response.json();
        const competitions = data.data.competitions || data.data.opportunities || [];
        // Transform data to ensure multilingual fields are properly handled
        const transformedCompetitions = competitions.map((comp: any) => {
          const getLocalizedValue = (field: any): string => {
            if (typeof field === 'string') {
              return field;
            }
            if (field && typeof field === 'object') {
              return String(field[locale as 'ar' | 'en'] || field.en || field.ar || '');
            }
            return String(field || '');
          };

          return {
            ...comp,
            // Ensure string fields are properly handled based on locale
            title: getLocalizedValue(comp.title),
            description: getLocalizedValue(comp.description),
            prizeTitle: getLocalizedValue(comp.prizeTitle),
            prizeDescription: getLocalizedValue(comp.prizeDescription),
            organizationName: getLocalizedValue(comp.organizationName),
          };
        });
        setOpportunities(transformedCompetitions);
        if (data.data.pagination) {
          setTotalPages(data.data.pagination.totalPages || 1);
          setCurrentPage(data.data.pagination.currentPage || 1);
          setTotalCount(data.data.pagination.totalCount || 0);
        } else {
          setTotalPages(1);
          setCurrentPage(1);
          setTotalCount(0);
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
  }, [filters]);

  useEffect(() => {
    fetchOpportunities();

    // Fetch organizations for filter
    const fetchOrganizations = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/public/organizations`);
        if (response.ok) {
          const data = await response.json();
          setOrganizations(data.data || []);
        }
      } catch (error) {
        console.error('Failed to fetch organizations:', error);
      }
    };

    fetchOrganizations();
  }, [fetchOpportunities]);

  const handleFilterChange = (key: keyof Filters, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    setCurrentPage(1);
    fetchOpportunities(1, newFilters);
  };

  const clearFilters = () => {
    const defaultFilters = {
      organization: '',
      minPrice: '',
      maxPrice: '',
      sortBy: 'created_at',
      sortOrder: 'desc',
      competitionType: ''
    };
    setFilters(defaultFilters);
    setCurrentPage(1);
    fetchOpportunities(1, defaultFilters);
  };

  // Prepare filter options for FilterBar
  const filterOptions = {
    competitionType: {
      label: locale === 'ar' ? 'نوع المسابقة' : 'Competition Type',
      options: [
        { value: 'cars', label: locale === 'ar' ? 'سيارات' : 'Cars' },
        { value: 'real_estate', label: locale === 'ar' ? 'عقارات' : 'Real Estate' }
      ],
      placeholder: locale === 'ar' ? 'جميع الأنواع' : 'All Types'
    },
    organization: {
      label: locale === 'ar' ? 'المنظمة' : 'Organization',
      options: organizations.map(org => ({ value: org.id, label: org.name })),
      placeholder: locale === 'ar' ? 'جميع المنظمات' : 'All Organizations'
    },
    minPrice: {
      label: locale === 'ar' ? 'السعر الأدنى' : 'Min Price',
      type: 'input' as const,
      options: [],
      placeholder: locale === 'ar' ? 'من' : 'Min'
    },
    maxPrice: {
      label: locale === 'ar' ? 'السعر الأعلى' : 'Max Price',
      type: 'input' as const,
      options: [],
      placeholder: locale === 'ar' ? 'إلى' : 'Max'
    },
    sortBy: {
      label: locale === 'ar' ? 'ترتيب حسب' : 'Sort By',
      options: [
        { value: 'created_at-desc', label: locale === 'ar' ? 'الأحدث أولاً' : 'Newest First' },
        { value: 'created_at-asc', label: locale === 'ar' ? 'الأقدم أولاً' : 'Oldest First' },
        { value: 'prize_value-desc', label: locale === 'ar' ? 'أعلى قيمة' : 'Highest Value' },
        { value: 'prize_value-asc', label: locale === 'ar' ? 'أقل قيمة' : 'Lowest Value' },
        { value: 'draw_date-asc', label: locale === 'ar' ? 'أقرب سحب' : 'Nearest Draw' },
        { value: 'draw_date-desc', label: locale === 'ar' ? 'أبعد سحب' : 'Farthest Draw' }
      ]
    }
  };

  const handleFilterBarChange = (key: string, value: string) => {
    if (key === 'sortBy') {
      const [sortBy, sortOrder] = value.split('-');
      handleFilterChange('sortBy' as keyof Filters, sortBy);
      handleFilterChange('sortOrder' as keyof Filters, sortOrder);
    } else {
      handleFilterChange(key as keyof Filters, value);
    }
  };

  return (
    <Layout locale={locale}>
      {/* Page Header */}
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        description={`${totalCount} ${t('description')}`}
        variant="primary"
        size="lg"
      />

      {/* Main Content */}
      <ContentSection background="gray" padding="lg">
        {/* Filters */}
        <FilterBar
          filters={{
            ...filters,
            sortBy: `${filters.sortBy}-${filters.sortOrder}`
          }}
          onFilterChange={handleFilterBarChange}
          filterOptions={filterOptions}
        />

        {/* Clear Filters Button */}
        <div className="flex justify-end mb-6">
          <button
            onClick={clearFilters}
            className="px-4 py-2 text-sm font-medium text-red-600 bg-white border border-red-300 rounded-md hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-colors"
          >
            {t('clearAllFilters')}
          </button>
        </div>

        {/* Opportunity Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(9)].map((_, index) => (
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
        ) : error ? (
          <div className="text-center py-12">
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded max-w-md mx-auto">
              {error}
            </div>
            <button
              onClick={() => fetchOpportunities()}
              className="mt-4 bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg transition-colors"
            >
              {t('tryAgain')}
            </button>
          </div>
        ) : opportunities.length === 0 ? (
          <div className="text-center py-12">
            <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded max-w-md mx-auto">
              {t('noOpportunities')}
            </div>
          </div>
        ) : (
          <>
            {/* Opportunity Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {opportunities.map((opportunity) => (
                 <ChanceCard key={opportunity.id} opportunity={opportunity} locale={locale} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center mt-8">
                <div className="flex space-x-2 rtl:space-x-reverse">
                  <button
                    onClick={() => fetchOpportunities(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="px-4 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {t('previous')}
                  </button>

                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    const page = i + 1;
                    return (
                      <button
                        key={page}
                        onClick={() => fetchOpportunities(page)}
                        className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                          currentPage === page
                            ? 'bg-red-600 text-white'
                            : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {page}
                      </button>
                    );
                  })}

                  <button
                    onClick={() => fetchOpportunities(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {t('next')}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </ContentSection>
    </Layout>
  );
}
