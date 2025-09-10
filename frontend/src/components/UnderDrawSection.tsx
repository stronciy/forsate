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

interface UnderDrawSectionProps {
  locale: string;
  limit?: number;
}

export default function UnderDrawSection({ locale, limit = 6 }: UnderDrawSectionProps) {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUnderDrawOpportunities = async () => {
    try {
      setLoading(true);
      const apiUrl = getApiUrl();
      const response = await fetch(`${apiUrl}/public/competitions/under-draw?limit=${limit}`, {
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
        // Трансформируем данные из API в нужный формат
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
            organization: {
              name: comp.organization_name || comp.organization?.name || 'Unknown Organization',
              logo: comp.organization_logo || comp.organization?.logo || ''
            },
            // Ensure prizeImages is properly formatted for ChanceCard
            prizeImages: comp.prizeImages || (comp.prize_images ? {
              images: Array.isArray(comp.prize_images) ? comp.prize_images.map((img: any) => ({
                url: img.urls || img.url || img,
                alt: img.originalName || img.alt || 'Prize image',
                thumbnail: img.urls?.thumb || img.thumbnail,
                type: img.type,
                mimeType: img.mimeType
              })) : [],
              featured_image: Array.isArray(comp.prize_images) && comp.prize_images.length > 0 ? 
                (comp.prize_images[0].urls?.medium || comp.prize_images[0].urls?.large || comp.prize_images[0].urls?.original || comp.prize_images[0].url || comp.prize_images[0]) : null
            } : null),
          };
       });
        // Фильтруем только розыгрыши со статусом 'under_draw', исключаем 'live'
        const filteredCompetitions = transformedCompetitions.filter((comp: Opportunity) => 
          (comp.status === 'under_draw' || (!comp.status && comp.remainingTickets === 0)) && comp.status !== 'live'
        );
        setOpportunities(filteredCompetitions);
      } else {
        setError(locale === 'ar' ? 'فشل في تحميل الفرص' : 'Failed to load draws');
      }
    } catch (error) {
      console.error('Error fetching under draw opportunities:', error);
      setError(locale === 'ar' ? 'حدث خطأ أثناء تحميل الفرص' : 'Error loading draws');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUnderDrawOpportunities();
  }, []);

  if (loading) {
    return (
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              {locale === 'ar' ? 'الفرص القادمة' : 'Under Draw'}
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
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              {locale === 'ar' ? 'الفرص القادمة' : 'Under Draw'}
            </h2>
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded max-w-md mx-auto">
              {error}
            </div>
            <button
              onClick={() => fetchUnderDrawOpportunities()}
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
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              {locale === 'ar' ? 'الفرص القادمة' : 'Under Draw'}
            </h2>
            <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded max-w-md mx-auto">
              {locale === 'ar' ? 'لا توجد روزيغرات جارية حالياً' : 'No draws currently under way'}
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 bg-white">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            {locale === 'ar' ? 'الفرص القادمة' : 'Under Draw'}
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            {locale === 'ar'
              ? 'الفرص التي يتم إجراؤها حالياً - شاهد النتائج لحظة بلحظة'
              : 'Draws currently in progress - watch the results unfold in real-time'
            }
          </p>
        </div>

        {/* Opportunity Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
          {opportunities.map((opportunity) => (
            <ChanceCard key={opportunity.id} opportunity={opportunity} locale={locale} />
          ))}
        </div>

        {/* View All Button */}
        <div className="text-center">
          <a
            href={'/' + locale + '/under-draw'}
            className="inline-block bg-orange-600 hover:bg-orange-700 text-white font-medium px-8 py-3 rounded-lg transition-colors duration-200"
          >
            {locale === 'ar' ? 'عرض جميع الفرص القادمة' : 'View All Under Draw'}
          </a>
        </div>
      </div>
    </section>
  );
}