'use client';

import React, { useEffect, useState } from 'react';

interface Activity {
  id: string;
  type: 'purchase' | 'winner';
  user: {
    id: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
  amount: number;
  items: Array<{
    opportunity_id: string;
  opportunity_title: string;
    quantity?: number;
    prize_amount?: number;
  }>;
  timestamp: string;
}

interface LiveActivityFeedProps {
  initialActivities: Activity[];
  locale: string;
  translations: {
    title: string;
    subtitle: string;
  };
}

// Jordanian cities for random activity generation
const jordanianCities = [
  'Amman', 'Irbid', 'Zarqa', 'Aqaba', 'Salt', 'Madaba', 
  'Karak', 'Tafilah', 'Mafraq', 'Jerash', 'Ajloun', 'Maan'
];

// Sample opportunity prizes
const samplePrizes = [
  'Mercedes-Benz AMG GT', 'BMW X7 2025', 'Toyota Camry 2025', 'Luxury Villa',
  'Audi Q8 2025', 'Range Rover Sport', 'Porsche Cayenne', 'Tesla Model S',
  'Abdun Apartment', 'Sweifieh Penthouse', 'Dead Sea Resort Villa'
];

export default function LiveActivityFeed({ initialActivities, locale, translations }: LiveActivityFeedProps) {
  const [activities, setActivities] = useState<any[]>([]);
  const [displayedActivities, setDisplayedActivities] = useState<any[]>([]);

  // Generate random activity
  const generateRandomActivity = () => {
    const isWinner = Math.random() > 0.7; // 30% chance of winner
    const city = jordanianCities[Math.floor(Math.random() * jordanianCities.length)];
    const prize = samplePrizes[Math.floor(Math.random() * samplePrizes.length)];
    const ticketCount = Math.floor(Math.random() * 5) + 1;
    const timeAgo = Math.floor(Math.random() * 15) + 1;

    if (isWinner) {
      const names = ['Ahmed K.', 'Layla M.', 'Omar S.', 'Fatima A.', 'Khalid R.', 'Nour H.'];
      const name = names[Math.floor(Math.random() * names.length)];
      
      return {
        id: Date.now() + Math.random(),
        type: 'winner',
        text: locale === 'ar' 
          ? `${name} فاز بـ ${prize} في السحب اليومي!`
          : `${name} won ${prize} in the daily draw!`,
        timeAgo: locale === 'ar' ? `منذ ${timeAgo} دقيقة` : `${timeAgo} min ago`,
        color: 'bg-yellow-500' // accent color for winners
      };
    } else {
      return {
        id: Date.now() + Math.random(),
        type: 'purchase',
        text: locale === 'ar'
          ? `شخص من ${city} اشترى ${ticketCount} تذاكر لـ ${prize}`
          : `Someone from ${city} just bought ${ticketCount} tickets for ${prize}`,
        timeAgo: locale === 'ar' ? `منذ ${timeAgo} دقيقة` : `${timeAgo} min ago`,
        color: Math.random() > 0.5 ? 'bg-green-500' : 'bg-blue-500' // success or primary
      };
    }
  };

  // Initialize with 4 activities
  useEffect(() => {
    const initialFeed = [];
    for (let i = 0; i < 4; i++) {
      initialFeed.push(generateRandomActivity());
    }
    setActivities(initialFeed);
    setDisplayedActivities(initialFeed);
  }, [locale]);

  // Add new activity every 3-10 seconds
  useEffect(() => {
    const addNewActivity = () => {
      const newActivity = generateRandomActivity();
      
      setActivities(prev => {
        const updated = [newActivity, ...prev];
        return updated.slice(0, 20); // Keep only last 20 activities
      });

      setDisplayedActivities(prev => {
        const updated = [newActivity, ...prev];
        return updated.slice(0, 4); // Always show only 4 activities
      });
    };

    // Random interval between 3-10 seconds
    const scheduleNext = () => {
      const delay = Math.random() * 7000 + 3000; // 3000-10000ms
      setTimeout(() => {
        addNewActivity();
        scheduleNext();
      }, delay);
    };

    scheduleNext();
  }, [locale]);

  return (
    <div className="bg-gray-50 rounded-lg p-6">
      <div className="space-y-4">
        {displayedActivities.map((activity, index) => (
          <div 
            key={activity.id} 
            className={`flex items-center justify-between p-4 bg-white rounded-lg shadow-sm transition-all duration-500 ${
              index === 0 ? 'animate-fadeInDown' : ''
            }`}
            style={{
              animationDelay: index === 0 ? '0ms' : `${index * 100}ms`
            }}
          >
            <div className="flex items-center space-x-4">
              <div className={`w-2 h-2 ${activity.color} rounded-full animate-pulse`}></div>
              <span 
                className="text-gray-800"
                dangerouslySetInnerHTML={{ __html: activity.text }}
              />
            </div>
            <span className="text-gray-500 text-sm">{activity.timeAgo}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
