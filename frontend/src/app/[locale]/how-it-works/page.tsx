import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRightIcon, CheckCircleIcon, CreditCardIcon, GiftIcon, TrophyIcon } from '@heroicons/react/24/outline';
import Layout from '@/components/Layout';
import PageHeader from '@/components/ui/PageHeader';
import ContentSection from '@/components/ui/ContentSection';

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'HowItWorks' });

  return {
    title: t('title'),
    description: t('description'),
  };
}

export default async function HowItWorksPage({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'HowItWorks' });

  const steps = [
    {
      icon: CreditCardIcon,
      title: t('steps.register.title'),
      description: t('steps.register.description'),
    },
    {
      icon: GiftIcon,
      title: t('steps.choose.title'),
      description: t('steps.choose.description'),
    },
    {
      icon: CheckCircleIcon,
      title: t('steps.purchase.title'),
      description: t('steps.purchase.description'),
    },
    {
      icon: TrophyIcon,
      title: t('steps.win.title'),
      description: t('steps.win.description'),
    },
  ];

  const features = [
    {
      title: t('features.licensed.title'),
      description: t('features.licensed.description'),
    },
    {
      title: t('features.secure.title'),
      description: t('features.secure.description'),
    },
    {
      title: t('features.transparent.title'),
      description: t('features.transparent.description'),
    },
    {
      title: t('features.support.title'),
      description: t('features.support.description'),
    },
  ];

  return (
    <Layout locale={locale}>
      {/* Page Header */}
      <PageHeader
        title={t('hero.title')}
        subtitle={locale === 'ar' ? 'كيف يعمل' : 'How It Works'}
        description={t('hero.subtitle')}
        variant="accent"
        size="lg"
      >
        <Link
          href={'/' + locale + '/opportunities'}
          className="inline-flex items-center bg-white text-purple-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
        >
          {t('hero.cta')}
          <ArrowRightIcon className="w-5 h-5 ml-2" />
        </Link>
      </PageHeader>

      {/* How It Works Steps */}
      <ContentSection
        title={t('steps.title')}
        description={t('steps.subtitle')}
        background="white"
        padding="xl"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <div key={index} className="text-center">
              <div className="relative mb-6">
                <div className="bg-purple-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <step.icon className="w-10 h-10 text-purple-600" />
                </div>
                <div className="bg-purple-600 text-white w-8 h-8 rounded-full flex items-center justify-center mx-auto -mt-2 text-sm font-bold shadow-lg">
                  {index + 1}
                </div>
                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-10 left-full w-full h-0.5 bg-gradient-to-r from-purple-300 to-purple-200 transform -translate-y-1/2"></div>
                )}
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                {step.title}
              </h3>
              <p className="text-gray-600 leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </ContentSection>

      {/* Features Section */}
      <ContentSection
        title={t('features.title')}
        description={t('features.subtitle')}
        background="gray"
        padding="xl"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {features.map((feature, index) => (
            <div key={index} className="flex items-start space-x-4 p-6 bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="bg-green-100 w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0">
                <CheckCircleIcon className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </ContentSection>

      {/* FAQ Section */}
      <ContentSection
        title={t('faq.title')}
        description={t('faq.subtitle')}
        background="white"
        padding="xl"
      >
        <div className="max-w-3xl mx-auto space-y-6">
          {[1, 2, 3, 4, 5].map((num) => (
            <div key={num} className="bg-gray-50 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {t(`faq.questions.q${num}.question`)}
              </h3>
              <p className="text-gray-600 leading-relaxed">
                {t(`faq.questions.q${num}.answer`)}
              </p>
            </div>
          ))}
        </div>
      </ContentSection>

      {/* CTA Section */}
      <ContentSection background="gradient" padding="xl">
        <div className="text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 text-white">
            {t('cta.title')}
          </h2>
          <p className="text-xl mb-8 max-w-2xl mx-auto text-white/80">
            {t('cta.subtitle')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href={'/' + locale + '/auth/register'}
              className="bg-white text-purple-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
            >
              {t('cta.register')}
            </Link>
            <Link
              href={'/' + locale + '/opportunities'}
              className="border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-purple-600 transition-colors"
            >
              {t('cta.browse')}
            </Link>
          </div>
        </div>
      </ContentSection>
    </Layout>
  );
}
