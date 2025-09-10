import { getTranslations } from 'next-intl/server';
import Layout from '@/components/Layout';
import PageHeader from '@/components/ui/PageHeader';
import ContentSection from '@/components/ui/ContentSection';
import ChanceCard from '@/components/ChanceCard';
import { getApiUrl } from '@/lib/api';
import UnderDrawClient from './UnderDrawClient';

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

interface Props {
  params: Promise<{ locale: string }>;
}

export default async function UnderDrawPage({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'UnderDraw' });

  const translations = {
    title: t('title'),
    description: t('description'),
    retry: t('retry'),
    noCompetitions: t('noCompetitions')
  };

  return (
    <Layout locale={locale}>
      <UnderDrawClient locale={locale} translations={translations} />
    </Layout>
  );
}