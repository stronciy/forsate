'use client';

import { useTranslations } from 'next-intl';

export function ActivitySection() {
  const t = useTranslations('activity');

  const activities = [
    {
      type: 'purchase',
      location: 'Amman',
      action: 'just bought 3 tickets for Mercedes-Benz AMG GT',
      time: '2 min ago',
      color: 'bg-green-500'
    },
    {
      type: 'win',
      user: 'Layla K.',
      action: 'won Toyota Camry 2025 in the daily draw!',
      time: '5 min ago',
      color: 'bg-amber-500'
    },
    {
      type: 'purchase',
      location: 'Irbid',
      action: 'just bought 5 tickets for BMW X7 2025',
      time: '8 min ago',
      color: 'bg-blue-500'
    },
    {
      type: 'purchase',
      location: 'Zarqa',
      action: 'just bought 2 tickets for Luxury Villa',
      time: '12 min ago',
      color: 'bg-green-500'
    }
  ];

  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-secondary-800 mb-4">
            {t('title')}
          </h2>
          <p className="text-lg text-secondary-600">{t('subtitle')}</p>
        </div>

        <div className="max-w-4xl mx-auto">
          <div className="bg-surface rounded-lg p-6">
            <div className="space-y-4">
              {activities.map((activity, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-white rounded-lg shadow-soft">
                  <div className="flex items-center space-x-4 rtl:space-x-reverse">
                    <div className={`w-2 h-2 ${activity.color} rounded-full animate-pulse`}></div>
                    <span className="text-secondary-800">
                      {activity.type === 'purchase' ? (
                        <>
                          {t('someone')} from <strong>{activity.location}</strong> {activity.action}
                        </>
                      ) : (
                        <>
                          <strong>{activity.user}</strong> {activity.action}
                        </>
                      )}
                    </span>
                  </div>
                  <span className="text-secondary-500 text-sm">{activity.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
