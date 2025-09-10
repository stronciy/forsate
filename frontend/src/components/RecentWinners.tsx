import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { getApiUrl } from '@/lib/api';

interface Winner {
  id: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
  competition: {
    id: string;
    title: string;
    titleAr?: string;
    prizeTitle: string;
    prizeTitleAr?: string;
    prizeValue: string;
    prizeImages: string[];
  };
  prizeAmount: string;
  winningNumbers: string;
  announcedAt: string;
  createdAt: string;
}

interface RecentWinnersProps {
  limit?: number;
  showViewAll?: boolean;
  locale: string;
}

export default async function RecentWinners({ limit = 3, showViewAll = true, locale }: RecentWinnersProps) {
  const t = await getTranslations({ locale, namespace: 'winners' });

  // Fetch winners data on server
  let winners: Winner[] = [];
  try {
    const apiUrl = getApiUrl();
    const response = await fetch(`${apiUrl}/public/winners?limit=${limit}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      credentials: 'include',
      mode: 'cors',
      cache: 'no-store' // Always fetch fresh data
    });
    const data = await response.json();

    if (data.success) {
      winners = data.data.winners;
    }
  } catch (error) {
    console.error('Error fetching winners:', error);
  }

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffInDays === 0) return t('today');
    if (diffInDays === 1) return t('yesterday');
    if (diffInDays < 7) return t('daysAgo', { days: diffInDays });
    if (diffInDays < 30) return t('weeksAgo', { weeks: Math.floor(diffInDays / 7) });
    return t('monthsAgo', { months: Math.floor(diffInDays / 30) });
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
            {t('title')}
          </h2>
          <p className="text-lg text-gray-600">{t('subtitle')}</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {winners.length > 0 ? winners.map((winner) => (
            <div key={winner.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow duration-200 text-center">
              <div className="relative mb-6">
                {winner.user.avatar ? (
                  <Image
                    src={winner.user.avatar}
                    alt={`${winner.user.firstName} ${winner.user.lastName}`}
                    width={96}
                    height={96}
                    className="w-24 h-24 rounded-full mx-auto object-cover"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-full mx-auto bg-red-600 text-white flex items-center justify-center text-xl font-bold">
                    {getInitials(winner.user.firstName, winner.user.lastName)}
                  </div>
                )}
                <div className="absolute -top-2 -right-2 bg-yellow-500 text-white rounded-full p-2">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                  </svg>
                </div>
              </div>

              <h3 className="font-semibold text-lg text-gray-800 mb-2">
                {winner.user.firstName} {winner.user.lastName.charAt(0)}.
              </h3>

              <p className="text-yellow-600 font-semibold text-xl mb-2">
                {(() => {
                  const getLocalizedText = (field: any): string => {
                    if (typeof field === 'string') return field;
                    if (field && typeof field === 'object' && 'ar' in field && 'en' in field) {
                      return field[locale as 'ar' | 'en'] || field['en'] || field['ar'] || '';
                    }
                    return field?.toString() || '';
                  };
                  
                  let result = '';
                  if (locale === 'ar') {
                    result = getLocalizedText(winner.competition?.prizeTitleAr) || 
                           getLocalizedText(winner.competition?.titleAr) || 
                           getLocalizedText(winner.competition?.prizeTitle) || 
                           getLocalizedText(winner.competition?.title) || 'Prize';
                  } else {
                    result = getLocalizedText(winner.competition?.prizeTitle) || 
                           getLocalizedText(winner.competition?.title) || 'Prize';
                  }
                  
                  // Ensure we always return a string
                  return typeof result === 'string' ? result : String(result || 'Prize');
                })()
                }
              </p>

              <p className="text-gray-600 text-sm mb-4">
                {t('winnerQuote')}
              </p>

              <span className="text-xs text-gray-500">
                {t('wonTimeAgo', { time: formatTimeAgo(winner.announcedAt) })}
              </span>
            </div>
          )) : (
            <div className="col-span-3 text-center py-12">
              <p className="text-gray-500 text-lg">{t('noWinners')}</p>
            </div>
          )}
        </div>

        {showViewAll && (
          <div className="text-center mt-12">
            <Link
              href={'/' + locale + '/winners'}
              className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-3 px-6 rounded-lg transition-colors duration-200 inline-flex items-center space-x-2"
            >
              <span>{t('viewAllWinners')}</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
