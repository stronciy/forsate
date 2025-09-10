import { getTranslations } from 'next-intl/server';
import Layout from '@/components/Layout';
import LiveStreamClient from './LiveStreamClient';

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export default async function LiveStreamPage({ params }: Props) {
  const { locale, id } = await params;
  const t = await getTranslations('LiveStream');

  const translations = {
    loading: t('loading'),
    error: t('error'),
    notAvailable: t('notAvailable')
  };

  return (
    <Layout locale={locale}>
      <LiveStreamClient locale={locale} competitionId={id} translations={translations} />
    </Layout>
  );
}