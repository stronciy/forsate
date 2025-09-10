import ActiveOpportunities from '@/components/ActiveOpportunities';
import RecentWinners from '@/components/RecentWinners';
import CompletedOpportunitiesSection from '@/components/CompletedLotteriesSection';
import UnderDrawSection from '@/components/UnderDrawSection';
import LiveStreamingSection from '@/components/LiveStreamingSection';
import Layout from '@/components/Layout';
import { getTranslations } from 'next-intl/server';

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations('home');

  return (
    <Layout locale={locale}>
      <div className="bg-white">

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-red-500 via-red-600 to-red-700 text-white py-20 overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-full h-full" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center">
            {/* Main Heading */}
            <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
              {t('hero.title')}
            </h1>

            {/* Subtitle */}
            <p className="text-xl md:text-2xl mb-8 max-w-4xl mx-auto text-red-100">
              {t('hero.subtitle')}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
              <a
                href={'/' + locale + '/opportunities'}
                className="bg-white text-red-600 hover:bg-gray-100 font-bold px-8 py-4 rounded-lg transition-all duration-300 text-lg shadow-lg hover:shadow-xl transform hover:-translate-y-1"
              >
                {t('hero.discoverOpportunities')}
              </a>
              <a
                href={'/' + locale + '/org/login'}
                className="border-2 border-white text-white hover:bg-white hover:text-red-600 font-bold px-8 py-4 rounded-lg transition-all duration-300 text-lg"
              >
                {t('hero.organizationLogin')}
              </a>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold mb-2">500K+</div>
                <div className="text-red-200">
                  {t('stats.prizesInJod')}
                </div>
              </div>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold mb-2">1000+</div>
                <div className="text-red-200">
                  {t('stats.happyWinners')}
                </div>
              </div>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold mb-2">24/7</div>
                <div className="text-red-200">
                  {t('stats.customerSupport')}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Decorative Elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-10 left-10 w-20 h-20 bg-white/10 rounded-full animate-pulse"></div>
          <div className="absolute top-40 right-20 w-16 h-16 bg-white/10 rounded-full animate-pulse delay-1000"></div>
          <div className="absolute bottom-20 left-1/4 w-12 h-12 bg-white/10 rounded-full animate-pulse delay-2000"></div>
          <div className="absolute bottom-40 right-1/3 w-8 h-8 bg-white/10 rounded-full animate-pulse delay-3000"></div>
          <div className="absolute top-1/2 left-10 w-6 h-6 bg-yellow-400/20 rounded-full animate-bounce"></div>
          <div className="absolute top-1/3 right-10 w-4 h-4 bg-yellow-400/20 rounded-full animate-bounce delay-1000"></div>
        </div>
      </section>

      {/* Active Opportunities Section */}
      <ActiveOpportunities locale={locale} limit={6} />

      {/* Live Streaming Section */}
      <LiveStreamingSection locale={locale} limit={3} />

      {/* Under Draw Section - Hidden */}
      {/* <UnderDrawSection locale={locale} limit={3} /> */}

      {/* Completed Opportunities Section - Hidden */}
      {/* <CompletedOpportunitiesSection locale={locale} limit={6} showTitle={true} /> */}

      {/* Recent Winners Section */}
      <RecentWinners limit={3} showViewAll={true} locale={locale} />

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              {t('features.title')}
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              {t('features.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🔒</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">
                {t('features.safeSecure.title')}
              </h3>
              <p className="text-gray-600">
                {t('features.safeSecure.description')}
              </p>
            </div>

            <div className="text-center p-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">✨</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">
                {t('features.amazingPrizes.title')}
              </h3>
              <p className="text-gray-600">
                {t('features.amazingPrizes.description')}
              </p>
            </div>

            <div className="text-center p-6">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🎯</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">
                {t('features.fullTransparency.title')}
              </h3>
              <p className="text-gray-600">
                {t('features.fullTransparency.description')}
              </p>
            </div>
          </div>
        </div>
      </section>
      </div>
    </Layout>
  );
}
