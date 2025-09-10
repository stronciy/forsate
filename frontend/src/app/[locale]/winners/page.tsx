import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import RecentWinners from '@/components/RecentWinners';
import Layout from '@/components/Layout';
import PageHeader from '@/components/ui/PageHeader';
import ContentSection from '@/components/ui/ContentSection';

interface PageProps {
  params: {
    locale: string;
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'winners' });
  
  return {
    title: t('pageTitle'),
    description: t('pageDescription'),
  };
}

export default async function WinnersPage({ params }: PageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'winners' });

  return (
    <Layout locale={locale}>
      {/* Page Header */}
      <PageHeader
        title={t('pageTitle')}
        subtitle={locale === 'ar' ? 'الفائزون' : 'Winners'}
        description={t('pageDescription')}
        variant="success"
        size="lg"
      />

      {/* All Winners Section */}
      <ContentSection background="white" padding="lg">
        <RecentWinners limit={50} showViewAll={false} locale={locale} />
      </ContentSection>
    </Layout>
  );
}


