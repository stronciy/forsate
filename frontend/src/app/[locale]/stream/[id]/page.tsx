'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import Link from 'next/link';
import { api, getImageUrl } from '@/lib/api';

interface Competition {
  id: string;
  title: string;
  description: string;
  prizeTitle: string;
  prizeValue: number;
  prizeImages: {
    images: { url: string | { large?: string; medium?: string; small?: string; thumb?: string; original?: string }; alt: string; thumbnail?: string | { large?: string; medium?: string; small?: string; thumb?: string; original?: string } }[];
    featured_image?: string;
    featured_thumbnail?: string;
  } | null;
  youtubeStreamUrl: string;
  drawDate: string;
  status: string;
  organization: {
    name: string;
    nameAr: string;
    logo: string | null;
    description: string;
    descriptionAr: string;
  };
}

export default function StreamPage() {
  const params = useParams();
  const router = useRouter();
  const locale = params.locale as string;
  const competitionId = params.id as string;
  
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const getLocalizedText = (value: any, locale: string): string => {
    if (typeof value === 'object' && value !== null) {
      const localizedValue = value[locale as 'ar' | 'en'] || value.en || value.ar || '';
      return String(localizedValue);
    }
    return String(value || '');
  };

  useEffect(() => {
    const fetchCompetition = async () => {
      try {
        const response = await api.get(`/public/competitions/${competitionId}`);
        setCompetition(response.data.data);
      } catch (error: any) {
        console.error('Error fetching competition:', error);
        setError('Failed to load competition data');
      } finally {
        setLoading(false);
      }
    };

    if (competitionId) {
      fetchCompetition();
    }
  }, [competitionId]);

  const getYouTubeVideoId = (url: string) => {
    if (!url) return null;
    const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/);
    return match ? match[1] : null;
  };

  if (loading) {
    return (
      <Layout locale={locale}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-red-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">
              {locale === 'ar' ? 'جاري التحميل...' : 'Loading...'}
            </p>
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !competition) {
    return (
      <Layout locale={locale}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              {locale === 'ar' ? 'خطأ في التحميل' : 'Error Loading'}
            </h1>
            <p className="text-gray-600 mb-8">
              {locale === 'ar' ? 'لم يتم العثور على البيانات المطلوبة' : 'Competition data not found'}
            </p>
            <Link
              href={`/${locale}`}
              className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 transition-colors"
            >
              {locale === 'ar' ? 'العودة إلى الصفحة الرئيسية' : 'Back to Home'}
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  const videoId = getYouTubeVideoId(competition.youtubeStreamUrl);

  return (
    <Layout locale={locale}>
      <div className="min-h-screen bg-gray-50">
        {/* Competition Info Header */}
        <div className="bg-white shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-4">
                {getLocalizedText(competition.title, locale)}
              </h1>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 text-gray-600">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">
                    {locale === 'ar' ? 'الجائزة:' : 'Prize:'}
                  </span>
                  <span>{getLocalizedText(competition.prizeTitle, locale)}</span>
                </div>
                <div className="hidden sm:block w-1 h-1 bg-gray-400 rounded-full"></div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">
                    {locale === 'ar' ? 'القيمة:' : 'Value:'}
                  </span>
                  <span className="text-red-600 font-bold">
                    {competition.prizeValue ? competition.prizeValue.toLocaleString() : 'N/A'} {locale === 'ar' ? 'دينار' : 'JOD'}
                  </span>
                </div>
                <div className="hidden sm:block w-1 h-1 bg-gray-400 rounded-full"></div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">
                    {locale === 'ar' ? 'المنظم:' : 'Organizer:'}
                  </span>
                  <span>{competition.organization.name}</span>
                </div>
              </div>
            </div>

            {/* Prize Images */}
            {competition.prizeImages && competition.prizeImages.images && competition.prizeImages.images.length > 0 && (
              <div className="flex justify-center mb-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl">
                  {competition.prizeImages.images.slice(0, 3).map((image, index) => (
                    <div key={index} className="relative aspect-video rounded-lg overflow-hidden shadow-md">
                      <img
                        src={getImageUrl(image.url)}
                        alt={image.alt || `${getLocalizedText(competition.prizeTitle, locale)} - ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* YouTube Player Section */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
                {locale === 'ar' ? 'بث مباشر للسحب' : 'Live Draw Stream'}
              </h2>
              
              {videoId ? (
                <div className="relative aspect-video bg-black rounded-lg overflow-hidden">
                  <iframe
                    src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`}
                    title={`${getLocalizedText(competition.title, locale)} - Live Draw`}
                    className="absolute inset-0 w-full h-full"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  ></iframe>
                </div>
              ) : (
                <div className="relative aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-6xl text-gray-400 mb-4">📺</div>
                    <h3 className="text-xl font-semibold text-gray-700 mb-2">
                      {locale === 'ar' ? 'لا يوجد بث متاح' : 'No Stream Available'}
                    </h3>
                    <p className="text-gray-500">
                      {locale === 'ar' 
                        ? 'سيتم تفعيل البث المباشر قريباً' 
                        : 'Live stream will be available soon'
                      }
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Draw Information */}
          <div className="mt-8 bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              {locale === 'ar' ? 'معلومات السحب' : 'Draw Information'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">
                  {locale === 'ar' ? 'وصف الجائزة' : 'Prize Description'}
                </h4>
                <p className="text-gray-600">{getLocalizedText(competition.description, locale)}</p>
              </div>
              <div>
                <h4 className="font-semibold text-gray-700 mb-2">
                  {locale === 'ar' ? 'موعد السحب' : 'Draw Date'}
                </h4>
                <p className="text-gray-600">
                  {competition.drawDate ? new Date(competition.drawDate).toLocaleString(locale === 'ar' ? 'ar-JO' : 'en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  }) : (locale === 'ar' ? 'لم يتم تحديد الموعد' : 'Date not set')}
                </p>
              </div>
            </div>
          </div>

          {/* Back to Home Button */}
          <div className="mt-8 text-center">
            <Link
              href={`/${locale}`}
              className="inline-flex items-center gap-2 bg-red-600 text-white px-8 py-3 rounded-lg hover:bg-red-700 transition-colors font-semibold"
            >
              {locale === 'ar' ? '← العودة إلى الصفحة الرئيسية' : '← Back to Home'}
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}