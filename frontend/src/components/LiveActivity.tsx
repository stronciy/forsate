import React from 'react';
import { getTranslations } from 'next-intl/server';
import LiveActivityFeed from './LiveActivityFeed';
import { getApiUrl } from '@/lib/api';

interface Activity {
  id: string;
  type: 'purchase' | 'winner';
  user: {
    id: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
  amount: number;
  items: Array<{
    opportunity_id: string;
  opportunity_title: string;
    quantity?: number;
    prize_amount?: number;
  }>;
  timestamp: string;
}

interface LiveActivityProps {
  locale: string;
}

export default async function LiveActivity({ locale }: LiveActivityProps) {
  const t = await getTranslations({ locale, namespace: 'activity' });

  // Fetch activities data on server
  let activities: Activity[] = [];
  try {
    const apiUrl = getApiUrl();
    const response = await fetch(`${apiUrl}/public/winners/activity?limit=30`, {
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
      activities = data.data.activities;
    }
  } catch (error) {
    console.error('Error fetching activities:', error);
  }

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return t('justNow');
    if (diffInMinutes < 60) return t('minutesAgo', { minutes: diffInMinutes });
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return t('hoursAgo', { hours: diffInHours });
    
    const diffInDays = Math.floor(diffInHours / 24);
    return t('daysAgo', { days: diffInDays });
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const getActivityIcon = (type: string) => {
    if (type === 'winner') {
      return (
        <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center">
          <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
          </svg>
        </div>
      );
    }
    
    return (
      <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
        </svg>
      </div>
    );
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

        <div className="max-w-4xl mx-auto">
          <LiveActivityFeed
            initialActivities={activities}
            locale={locale}
            translations={{
              title: t('title'),
              subtitle: t('subtitle')
            }}
          />
        </div>
      </div>
    </section>
  );
}
