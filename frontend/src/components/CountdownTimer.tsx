'use client';

import { useState, useEffect } from 'react';

interface CountdownTimerProps {
  targetDate: string;
  locale: string;
}

export default function CountdownTimer({ targetDate, locale }: CountdownTimerProps) {
  const calculateTimeLeft = () => {
    const difference = +new Date(targetDate) - +new Date();
    let timeLeft = {};

    if (difference > 0) {
      timeLeft = {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
      };
    }

    return timeLeft;
  };

  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());
  const [isTimeUp, setIsTimeUp] = useState(+new Date(targetDate) - +new Date() < 0);

  useEffect(() => {
    if (isTimeUp) return;

    const timer = setTimeout(() => {
      const newTimeLeft = calculateTimeLeft();
      setTimeLeft(newTimeLeft);
      if (Object.keys(newTimeLeft).length === 0) {
        setIsTimeUp(true);
      }
    }, 1000);

    return () => clearTimeout(timer);
  });

  if (isTimeUp) {
    return (
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">{locale === 'ar' ? 'تاريخ بث السحب:' : 'Draw Streaming date:'}</h2>
        <p className="text-lg text-gray-600">{new Date(targetDate).toLocaleString(locale)}</p>
      </div>
    );
  }

  const timerComponents = Object.keys(timeLeft).map((interval) => {
    if (timeLeft[interval as keyof typeof timeLeft] === undefined) {
      return null;
    }

    return (
      <div key={interval} className="text-center">
        <div className="text-5xl font-bold text-gray-800">{timeLeft[interval as keyof typeof timeLeft]}</div>
        <div className="text-lg text-gray-600">{locale === 'ar' ? interval : interval}</div>
      </div>
    );
  });

  return (
    <div className="text-center">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">{locale === 'ar' ? 'تاريخ بث السحب:' : 'Draw Streaming date:'}</h2>
      <div className="flex justify-center space-x-4">
        {timerComponents.length ? timerComponents : <span className="text-2xl font-bold text-gray-800">{locale === 'ar' ? 'انتهى الوقت!' : 'Times up!'}</span>}
      </div>
    </div>
  );
}
