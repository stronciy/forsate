import React from 'react';
import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import CompletedOpportunitiesSection from '@/components/CompletedLotteriesSection';
import Layout from '@/components/Layout';
import PageHeader from '@/components/ui/PageHeader';
import ContentSection from '@/components/ui/ContentSection';

interface HistoryPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export async function generateMetadata({ params }: HistoryPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations('history.metadata');
  
  return {
    title: t('title'),
    description: t('description'),
    openGraph: {
      title: t('title'),
      description: t('description'),
    },
  };
}

export default async function HistoryPage({ params }: HistoryPageProps) {
  const { locale } = await params;
  const t = await getTranslations('history');

  return (
    <Layout locale={locale}>
      {/* Page Header */}
      <PageHeader
        title={t('header.title')}
        subtitle={t('header.subtitle')}
        description={t('header.description')}
        variant="secondary"
        size="lg"
      />

      {/* Completed Opportunities */}
      <ContentSection
        title={t('completedOpportunities.title')}
        background="white"
        padding="lg"
      >
        <CompletedOpportunitiesSection
          locale={locale}
          limit={12}
          showTitle={false}
        />

        {/* Load More Button */}
        <div className="text-center mt-12">
          <button className="inline-flex items-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-white bg-red-600 hover:bg-red-700 transition-colors duration-200">
            {t('completedOpportunities.loadMore')}
            <svg className={`ml-2 rtl:ml-0 rtl:mr-2 -mr-1 w-5 h-5 ${locale === 'ar' ? 'rotate-180' : ''}`} fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd"/>
            </svg>
          </button>
        </div>
      </ContentSection>

      {/* Newsletter Section */}
      <ContentSection background="gradient" padding="xl">
        <div className="text-center">
          <h2 className="text-3xl font-bold mb-4 text-white">
            {t('newsletter.title')}
          </h2>
          <p className="text-xl text-white/80 mb-8 max-w-2xl mx-auto">
            {t('newsletter.description')}
          </p>
          <div className="max-w-md mx-auto flex gap-4">
            <input
              type="email"
              placeholder={t('newsletter.emailPlaceholder')}
              className="flex-1 px-4 py-3 rounded-lg text-gray-900 placeholder-gray-500"
            />
            <button className="px-6 py-3 bg-white text-red-600 font-medium rounded-lg hover:bg-gray-100 transition-colors">
              {t('newsletter.subscribe')}
            </button>
          </div>
        </div>
      </ContentSection>
    </Layout>
  );
}


