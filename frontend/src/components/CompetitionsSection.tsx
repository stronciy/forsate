'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

export function CompetitionsSection() {
  const t = useTranslations('competitions');

  const competitions = [
    {
      id: 1,
      title: 'Mercedes-Benz AMG GT',
      description: 'Win this stunning luxury sports car',
      image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=400&h=250&fit=crop',
      odds: '1 in 5,000',
      ticketsLeft: 847,
      price: 25,
      badge: 'Hot'
    },
    {
      id: 2,
      title: 'Luxury Villa in Amman',
      description: 'Beautiful 4-bedroom villa in premium location',
      image: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=400&h=250&fit=crop',
      odds: '1 in 10,000',
      ticketsLeft: 2341,
      price: 50,
      badge: 'New'
    },
    {
      id: 3,
      title: 'BMW X7 2025',
      description: 'Luxury SUV with premium features and comfort',
      image: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=400&h=250&fit=crop',
      odds: '1 in 2,500',
      ticketsLeft: 156,
      price: 15,
      badge: 'Ending Soon'
    }
  ];

  const getBadgeColor = (badge: string) => {
    switch (badge) {
      case 'Hot': return 'bg-red-500';
      case 'New': return 'bg-blue-500';
      case 'Ending Soon': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <section className="py-16 bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-secondary-800 mb-4">
            {t('title')}
          </h2>
          <p className="text-lg text-secondary-600">{t('subtitle')}</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {competitions.map((competition) => (
            <div key={competition.id} className="card card-hover">
              <div className="relative mb-6 overflow-hidden rounded-t-lg">
                <img 
                  src={competition.image} 
                  alt={String(competition.title || '')} 
                  className="w-full h-48 object-cover" 
                />
                <div className={`absolute top-4 right-4 ${getBadgeColor(competition.badge)} text-white px-3 py-1 rounded-full text-sm font-semibold`}>
                  {t(competition.badge.toLowerCase().replace(' ', ''))}
                </div>
              </div>
              <div className="p-6">
                <h3 className="font-semibold text-xl text-secondary-800 mb-2">{String(competition.title || '')}</h3>
                <p className="text-secondary-600 mb-4">{String(competition.description || '')}</p>
                <div className="flex justify-between items-center mb-4">
                  <span className="text-amber-600 font-semibold">{t('odds')}: {competition.odds}</span>
                  <span className="text-secondary-500 text-sm">{competition.ticketsLeft} {t('ticketsLeft')}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-2xl font-bold text-secondary-800">${competition.price}/{t('ticket')}</span>
                  <button className="btn-primary">{t('buyNow')}</button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="text-center mt-12">
          <Link href="/competitions" className="btn-secondary text-lg px-8 py-4">
            {t('viewAll')}
          </Link>
        </div>
      </div>
    </section>
  );
}
