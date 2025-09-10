'use client';

import { useState, useEffect } from 'react';
import PageHeader from '@/components/ui/PageHeader';
import ContentSection from '@/components/ui/ContentSection';
import ChanceCard from '@/components/ChanceCard';
import { getApiUrl } from '@/lib/api';

interface Competition {
  id: string;
  title: string;
  titleAr?: string;
  prizeTitle: string;
  prizeTitleAr?: string;
  prizeValue: string;
  prizeImages: string[];
  ticketPrice: number;
  maxTickets: number;
  soldTickets: number;
  status: string;
  endDate: string;
  startDate: string;
  organization: {
    id: string;
    name: string;
    nameAr?: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface CompetitionPagination {
  current_page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

interface UnderDrawResponse {
  success: boolean;
  data: Competition[];
  pagination: CompetitionPagination;
}

interface Translations {
  title: string;
  description: string;
  retry: string;
  noCompetitions: string;
}

interface Props {
  locale: string;
  translations: Translations;
}

export default function UnderDrawClient({ locale, translations }: Props) {
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchCompetitions();
  }, [currentPage]);

  const fetchCompetitions = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `${getApiUrl()}/public/competitions/under-draw?page=${currentPage}&limit=12`,
        {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          mode: 'cors',
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success) {
        const competitions = data.data.competitions || data.data.opportunities || data.data || [];
        // Transform data to ensure multilingual fields are properly handled
        const transformedCompetitions = competitions.map((comp: any) => ({
          ...comp,
          // Ensure string fields are properly handled
          title: typeof comp.title === 'string' ? comp.title : (comp.title?.en || comp.title?.ar || ''),
          description: typeof comp.description === 'string' ? comp.description : (comp.description?.en || comp.description?.ar || ''),
          prizeTitle: typeof comp.prizeTitle === 'string' ? comp.prizeTitle : (comp.prizeTitle?.en || comp.prizeTitle?.ar || ''),
          prizeDescription: typeof comp.prizeDescription === 'string' ? comp.prizeDescription : (comp.prizeDescription?.en || comp.prizeDescription?.ar || ''),
        }));
        setCompetitions(transformedCompetitions);
        setTotalPages(data.pagination?.total_pages || 1);
      } else {
        throw new Error('Failed to fetch competitions');
      }
    } catch (err) {
      console.error('Error fetching competitions:', err);
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  return (
    <>
      <PageHeader 
        title={translations.title}
        description={translations.description}
      />
      <ContentSection>
        {loading && (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        )}

        {error && (
          <div className="text-center py-12">
            <p className="text-red-600 mb-4">{error}</p>
            <button 
              onClick={fetchCompetitions}
              className="bg-primary-600 text-white px-4 py-2 rounded hover:bg-primary-700"
            >
              {translations.retry}
            </button>
          </div>
        )}

        {!loading && !error && competitions.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-600">{translations.noCompetitions}</p>
          </div>
        )}

        {!loading && !error && competitions.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {competitions.map((competition) => {
                // Format prizeImages for ChanceCard
                let prizeImages;
                if ((competition as any).prizeImages && (competition as any).prizeImages.images) {
                  // Use the formatted prizeImages from the API
                  prizeImages = (competition as any).prizeImages;
                } else if ((competition as any).prize_images && Array.isArray((competition as any).prize_images)) {
                  const prizeImagesArray = (competition as any).prize_images;
                  prizeImages = {
                    images: prizeImagesArray.map((img: any) => ({
                      url: img.urls || img.url || img,
                      alt: img.originalName || img.alt || 'Prize image',
                      thumbnail: img.urls?.thumb || img.thumbnail,
                      type: img.type,
                      mimeType: img.mimeType
                    })),
                    featured_image: prizeImagesArray.length > 0 ? 
                      (prizeImagesArray[0].urls?.medium || prizeImagesArray[0].urls?.large || prizeImagesArray[0].urls?.original || prizeImagesArray[0].url || prizeImagesArray[0]) : null
                  };
                } else if (competition.prizeImages) {
                  prizeImages = {
                    images: Array.isArray(competition.prizeImages) ? competition.prizeImages : [],
                    featured_image: Array.isArray(competition.prizeImages) && competition.prizeImages.length > 0 ? competition.prizeImages[0] : null
                  };
                } else {
                  prizeImages = {
                    images: [],
                    featured_image: null
                  };
                }

                const opportunity = {
                   id: competition.id,
                   title: locale === 'ar' ? competition.titleAr || competition.title : competition.title,
                   description: locale === 'ar' ? competition.titleAr || competition.title : competition.title,
                   prizeTitle: locale === 'ar' ? competition.prizeTitleAr || competition.prizeTitle : competition.prizeTitle,
                   prizeDescription: locale === 'ar' ? competition.prizeTitleAr || competition.prizeTitle : competition.prizeTitle,
                   prizeImages: prizeImages,
                   prizeValue: parseFloat(competition.prizeValue) || 0,
                   ticketPrice: competition.ticketPrice,
                   maxTickets: competition.maxTickets,
                   soldTickets: competition.soldTickets,
                   remainingTickets: competition.maxTickets - competition.soldTickets,
                   completionPercentage: Math.round((competition.soldTickets / competition.maxTickets) * 100),
                   status: competition.status,
                   endDate: competition.endDate,
                   drawDate: competition.endDate,
                   daysRemaining: Math.max(0, Math.ceil((new Date(competition.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))),
                   startDate: competition.startDate,
                   organization: {
                     name: competition.organization ? 
                       (locale === 'ar' ? competition.organization.nameAr || competition.organization.name : competition.organization.name) :
                       'Unknown Organization'
                   },
                   createdAt: competition.createdAt,
                   updatedAt: competition.updatedAt
                 };

                return (
                  <ChanceCard
                    key={competition.id}
                    opportunity={opportunity}
                    locale={locale}
                  />
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex justify-center mt-8">
                <nav className="flex space-x-2">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => handlePageChange(page)}
                      className={`px-4 py-2 rounded ${
                        currentPage === page
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                </nav>
              </div>
            )}
          </>
        )}
      </ContentSection>
    </>
  );
}