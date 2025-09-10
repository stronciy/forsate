'use client';

import { useState, useEffect } from 'react';

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalHours: number;
  isExpired: boolean;
}

interface CountdownResult {
  timeRemaining: TimeRemaining;
  formattedTime: string;
  isLessThan24Hours: boolean;
  isLessThan1Hour: boolean;
  isExpired: boolean;
}

export const useCountdown = (endDate: string, locale: string = 'en'): CountdownResult => {
  const [timeRemaining, setTimeRemaining] = useState<TimeRemaining>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    totalHours: 0,
    isExpired: false,
  });

  const calculateTimeRemaining = (targetDate: string): TimeRemaining => {
    const now = new Date().getTime();
    const target = new Date(targetDate).getTime();
    const difference = target - now;

    if (difference <= 0) {
      return {
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        totalHours: 0,
        isExpired: true,
      };
    }

    const days = Math.floor(difference / (1000 * 60 * 60 * 24));
    const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((difference % (1000 * 60)) / 1000);
    const totalHours = Math.floor(difference / (1000 * 60 * 60));

    return {
      days,
      hours,
      minutes,
      seconds,
      totalHours,
      isExpired: false,
    };
  };

  const formatTime = (time: TimeRemaining): string => {
    if (time.isExpired) {
      return locale === 'ar' ? 'انتهت' : 'Ended';
    }

    // If more than 24 hours, show days and hours
    if (time.totalHours > 24) {
      if (locale === 'ar') {
        if (time.days === 1) {
          return time.hours === 1
            ? 'يوم واحد وساعة واحدة'
            : time.hours === 0
            ? 'يوم واحد'
            : time.hours === 2
            ? 'يوم واحد وساعتان'
            : `يوم واحد و${time.hours} ساعات`;
        } else if (time.days === 2) {
          return time.hours === 1
            ? 'يومان وساعة واحدة'
            : time.hours === 0
            ? 'يومان'
            : time.hours === 2
            ? 'يومان وساعتان'
            : `يومان و${time.hours} ساعات`;
        } else {
          return time.hours === 1
            ? `${time.days} أيام وساعة واحدة`
            : time.hours === 0
            ? `${time.days} أيام`
            : time.hours === 2
            ? `${time.days} أيام وساعتان`
            : `${time.days} أيام و${time.hours} ساعات`;
        }
      } else {
        const dayText = time.days === 1 ? 'day' : 'days';
        const hourText = time.hours === 1 ? 'hour' : 'hours';

        if (time.hours === 0) {
          return `${time.days} ${dayText}`;
        } else {
          return `${time.days} ${dayText} ${time.hours} ${hourText}`;
        }
      }
    }

    // If 24 hours or less, show HH:MM:SS countdown
    const formattedHours = time.hours.toString().padStart(2, '0');
    const formattedMinutes = time.minutes.toString().padStart(2, '0');
    const formattedSeconds = time.seconds.toString().padStart(2, '0');

    return `${formattedHours}:${formattedMinutes}:${formattedSeconds}`;
  };

  useEffect(() => {
    const updateTimer = () => {
      const newTimeRemaining = calculateTimeRemaining(endDate);
      setTimeRemaining(newTimeRemaining);
    };

    // Initial calculation
    updateTimer();

    // Set up interval for real-time updates
    const interval = setInterval(updateTimer, 1000);

    // Cleanup interval on unmount
    return () => clearInterval(interval);
  }, [endDate]);

  return {
    timeRemaining,
    formattedTime: formatTime(timeRemaining),
    isLessThan24Hours: timeRemaining.totalHours <= 24 && !timeRemaining.isExpired,
    isLessThan1Hour: timeRemaining.totalHours < 1 && !timeRemaining.isExpired,
    isExpired: timeRemaining.isExpired,
  };
};

export default useCountdown;
