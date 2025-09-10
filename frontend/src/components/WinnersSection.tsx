'use client';

import { Star } from 'lucide-react';

export function WinnersSection() {

  const winners = [
    {
      name: 'Ahmad K.',
      prize: 'Mercedes S-Class 2025 Winner',
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
      quote: "I couldn't believe it when they called. This platform changed my life!",
      timeAgo: '3 days'
    },
    {
      name: 'Sarah M.',
      prize: 'BMW X5 Winner',
      image: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
      quote: "The car delivery was seamless. Highly recommend this platform!",
      timeAgo: '1 week'
    },
    {
      name: 'Omar R.',
      prize: 'Abdun Apartment Winner',
      image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
      quote: "Transparent process and quick payout. Amazing experience!",
      timeAgo: '2 weeks'
    }
  ];

  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
            الفائزون الأخيرون
          </h2>
          <p className="text-lg text-gray-600">أشخاص حقيقيون، جوائز حقيقية، أحلام تحققت</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {winners.map((winner, index) => (
            <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-200 text-center p-6">
              <div className="relative mb-6">
                <img
                  src={winner.image}
                  alt={`Winner ${winner.name}`}
                  className="w-24 h-24 rounded-full mx-auto object-cover"
                />
                <div className="absolute -top-2 -right-2 bg-amber-500 text-white rounded-full p-2">
                  <Star className="w-4 h-4" />
                </div>
              </div>
              <h3 className="font-semibold text-lg text-gray-800 mb-2">{winner.name}</h3>
              <p className="text-amber-600 font-semibold text-xl mb-2">{winner.prize}</p>
              <p className="text-gray-600 text-sm mb-4">"{winner.quote}"</p>
              <span className="text-xs text-gray-500">فاز منذ {winner.timeAgo}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
