'use client';

import { useTranslations } from 'next-intl';
import { Shield, CreditCard, CheckCircle, Headphones } from 'lucide-react';

export function TrustSection() {
  const t = useTranslations('trust');

  const trustItems = [
    {
      icon: Shield,
      title: t('licensedTitle'),
      description: t('licensedDesc'),
      color: 'bg-green-500'
    },
    {
      icon: CreditCard,
      title: t('secureTitle'),
      description: t('secureDesc'),
      color: 'bg-amber-500'
    },
    {
      icon: CheckCircle,
      title: t('verifiedTitle'),
      description: t('verifiedDesc'),
      color: 'bg-blue-500'
    },
    {
      icon: Headphones,
      title: t('supportTitle'),
      description: t('supportDesc'),
      color: 'bg-gray-600'
    }
  ];

  return (
    <section className="py-16 bg-gray-800 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            {t('title')}
          </h2>
          <p className="text-lg text-gray-300">{t('subtitle')}</p>
        </div>

        <div className="grid md:grid-cols-4 gap-8">
          {trustItems.map((item, index) => {
            const IconComponent = item.icon;
            return (
              <div key={index} className="text-center">
                <div className={`w-16 h-16 ${item.color} rounded-full flex items-center justify-center mx-auto mb-4`}>
                  <IconComponent className="w-8 h-8 text-white" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{String(item.title || '')}</h3>
                <p className="text-gray-300 text-sm">{String(item.description || '')}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
