'use client';

import React, { useState, useEffect } from 'react';
import { getApiUrl } from '@/lib/api';
// import CountdownTimer from '@/components/CountdownTimer';

interface Competition {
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
  youtubeStreamUrl?: string;
  streamDateTime?: string;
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

interface LiveStreamClientProps {
  locale: string;
  competitionId: string;
  translations: {
    loading: string;
    error: string;
    notAvailable: string;
  };
}

export default function LiveStreamClient({ locale, competitionId, translations }: LiveStreamClientProps) {
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCompetition = async () => {
    try {
      setLoading(true);
      const apiUrl = getApiUrl();
      const response = await fetch(`${apiUrl}/public/competitions/${competitionId}`, {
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
        // Transform data to ensure multilingual fields are properly handled
        const transformedCompetition = {
          ...data.data,
          // Ensure string fields are properly handled
          title: typeof data.data.title === 'string' ? data.data.title : (data.data.title?.en || data.data.title?.ar || ''),
          description: typeof data.data.description === 'string' ? data.data.description : (data.data.description?.en || data.data.description?.ar || ''),
          prizeTitle: typeof data.data.prizeTitle === 'string' ? data.data.prizeTitle : (data.data.prizeTitle?.en || data.data.prizeTitle?.ar || ''),
          prizeDescription: typeof data.data.prizeDescription === 'string' ? data.data.prizeDescription : (data.data.prizeDescription?.en || data.data.prizeDescription?.ar || ''),
        };
        setCompetition(transformedCompetition);
      } else {
        setError(translations.error);
      }
    } catch (error) {
      console.error('Error fetching competition:', error);
      setError(translations.error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompetition();
  }, [competitionId]);

  const getTitle = (competition: Competition) => {
    if (competition.metadata?.multilingual?.title) {
      return competition.metadata.multilingual.title[locale as 'ar' | 'en'] || competition.title;
    }
    return competition.title;
  };

  const getDescription = (competition: Competition) => {
    if (competition.metadata?.multilingual?.description) {
      return competition.metadata.multilingual.description[locale as 'ar' | 'en'] || competition.description;
    }
    return competition.description;
  };

  const getPrizeTitle = (competition: Competition) => {
    if (competition.metadata?.multilingual?.prizeTitle) {
      return competition.metadata.multilingual.prizeTitle[locale as 'ar' | 'en'] || competition.prizeTitle;
    }
    return competition.prizeTitle;
  };

  const extractYouTubeVideoId = (url: string): string | null => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="text-lg">{translations.loading}</div>
      </div>
    );
  }

  if (error || !competition) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="text-lg text-red-600">{error || translations.error}</div>
      </div>
    );
  }

  const youtubeVideoId = competition.youtubeStreamUrl ? extractYouTubeVideoId(competition.youtubeStreamUrl) : null;

  const formatStreamDateTime = (dateTime: string) => {
    if (!dateTime) return null;
    const date = new Date(dateTime);
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Amman'
    };
    return locale === 'ar' 
      ? date.toLocaleDateString('ar-JO', options)
      : date.toLocaleDateString('en-US', options);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          {/* Live Stream Card */}
          <div className="bg-white rounded-xl shadow-lg overflow-hidden mb-8">
            {/* Live Badge */}
            <div className="bg-red-600 text-white px-6 py-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <span className="w-3 h-3 bg-white rounded-full mr-3 animate-pulse"></span>
                  <span className="font-bold text-lg">
                    {locale === 'ar' ? 'بث مباشر' : 'LIVE STREAM'}
                  </span>
                </div>
                {competition.streamDateTime && (
                  <div className="text-sm opacity-90 mx-4">
                    {formatStreamDateTime(competition.streamDateTime)}
                  </div>
                )}
                <div className="text-sm opacity-90">
                  {competition.organization.name}
                </div>
              </div>
            </div>

            {/* Countdown Timer */}
            <div className="py-4">
              {/* <CountdownTimer targetDate={competition.drawDate} locale={locale} /> */}
            </div>

            {/* YouTube Player */}
            <div className="aspect-video bg-black">
              {youtubeVideoId ? (
                <iframe
                  src={`https://www.youtube.com/embed/${youtubeVideoId}?autoplay=1&mute=0`}
                  title={getTitle(competition)}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                ></iframe>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white">
                  <div className="text-center">
                    <svg className="w-16 h-16 mx-auto mb-4 opacity-50" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                    </svg>
                    <p className="text-lg">
                      {translations.notAvailable}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Competition Info */}
            <div className="p-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-4">
                {getTitle(competition)}
              </h1>
              
              <p className="text-gray-600 mb-6 text-lg leading-relaxed">
                {getDescription(competition)}
              </p>

              {/* Prize Info */}
              <div className="bg-gradient-to-r from-red-50 to-red-100 rounded-lg p-6 mb-6">
                <h3 className="text-xl font-bold text-red-800 mb-2">
                  {locale === 'ar' ? 'الجائزة' : 'Prize'}
                </h3>
                <p className="text-lg font-semibold text-red-700 mb-1">
                  {getPrizeTitle(competition)}
                </p>
                <p className="text-3xl font-bold text-red-600">
                  {competition.prizeValue ? competition.prizeValue.toLocaleString() : 'N/A'} {locale === 'ar' ? 'د.أ' : 'JOD'}
                </p>
              </div>

              {/* Competition Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900 mb-1">
                    {competition.maxTickets.toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-600">
                    {locale === 'ar' ? 'إجمالي التذاكر' : 'Total Tickets'}
                  </div>
                </div>
                
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600 mb-1">
                    {competition.soldTickets.toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-600">
                    {locale === 'ar' ? 'التذاكر المباعة' : 'Tickets Sold'}
                  </div>
                </div>
                
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600 mb-1">
                    {competition.ticketPrice.toLocaleString()} {locale === 'ar' ? 'د.أ' : 'JOD'}
                  </div>
                  <div className="text-sm text-gray-600">
                    {locale === 'ar' ? 'سعر التذكرة' : 'Ticket Price'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Back Button */}
          <div className="text-center">
            <a
              href={`/${locale}`}
              className="inline-block bg-gray-600 hover:bg-gray-700 text-white font-medium px-8 py-3 rounded-lg transition-colors duration-200"
            >
              {locale === 'ar' ? 'العودة للصفحة الرئيسية' : 'Back to Home'}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}