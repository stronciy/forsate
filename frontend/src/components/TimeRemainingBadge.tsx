'use client';

import React from 'react';
import { useCountdown } from '@/hooks/useCountdown';

interface TimeRemainingBadgeProps {
  endDate: string;
  drawDate: string;
  locale: string;
  className?: string;
  showOnlyIfUrgent?: boolean; // Only show if <= 7 days
  status?: string; // Competition status
  winnerId?: string | null; // Winner ID if exists
  soldOut?: boolean; // Whether all tickets are sold
}

export default function TimeRemainingBadge({
  endDate,
  drawDate,
  locale,
  className = '',
  showOnlyIfUrgent = false,
  status = 'active',
  winnerId = null,
  soldOut = false
}: TimeRemainingBadgeProps) {
  const now = new Date().getTime();
  const endTime = new Date(endDate).getTime();
  const drawTime = new Date(drawDate).getTime();
  
  // Determine which phase we're in
  const isTicketSalesActive = now < endTime;
  const isWaitingForDraw = now >= endTime && now < drawTime;
  const isLive = now >= drawTime && !winnerId && status === 'active';
  
  // Use appropriate countdown based on phase
  const targetDate = isTicketSalesActive ? endDate : drawDate;
  const { formattedTime, isLessThan24Hours, isLessThan1Hour, isExpired, timeRemaining } = useCountdown(targetDate, locale);

  // If opportunity is completed (has winner), show completed status
  if (status === 'completed' || winnerId) {
    return (
      <div className={`bg-gray-600 text-white px-3 py-1 rounded-full text-sm font-medium ${className}`}>
        <div className="flex items-center space-x-1 rtl:space-x-reverse">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
          <span>{locale === 'ar' ? 'مكتملة' : 'Completed'}</span>
        </div>
      </div>
    );
  }

  // If opportunity is live (draw time has passed but no winner), show LIVE badge
  if (isLive) {
    return (
      <div className={`bg-red-600 text-white px-3 py-1 rounded-full text-sm font-bold animate-pulse shadow-lg ${className}`}>
        <div className="flex items-center space-x-1 rtl:space-x-reverse">
          <div className="w-2 h-2 bg-white rounded-full animate-ping"></div>
          <svg className="w-4 h-4 animate-bounce" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
          </svg>
          <span className="font-bold tracking-wide">
            {locale === 'ar' ? 'مباشر' : 'LIVE'}
          </span>
        </div>
      </div>
    );
  }

  // If showOnlyIfUrgent is true, only display if sold out or less than 24 hours remaining
  if (showOnlyIfUrgent && !soldOut && !isLessThan24Hours) {
    return null;
  }

  // Don't show if expired (but not live)
  if (isExpired && !isWaitingForDraw) {
    return (
      <div className={`bg-gray-500 text-white px-3 py-1 rounded-full text-sm font-medium ${className}`}>
        {locale === 'ar' ? 'انتهت' : 'Ended'}
      </div>
    );
  }

  // Determine badge color based on urgency
  let badgeColor = 'bg-blue-500'; // Default color for > 24 hours
  let textColor = 'text-white';

  if (isLessThan1Hour) {
    badgeColor = 'bg-red-600 animate-pulse shadow-lg'; // Very urgent - red with pulse and shadow
    textColor = 'text-white font-bold';
  } else if (isLessThan24Hours) {
    badgeColor = 'bg-orange-500 shadow-md'; // Urgent - orange with shadow
    textColor = 'text-white font-semibold';
  } else if (timeRemaining.days <= 1) {
    badgeColor = 'bg-red-500'; // 1 day - red
  } else if (timeRemaining.days <= 3) {
    badgeColor = 'bg-yellow-500'; // 2-3 days - yellow
  } else if (timeRemaining.days <= 7) {
    badgeColor = 'bg-blue-500'; // 4-7 days - blue
  } else {
    badgeColor = 'bg-green-500'; // More than 7 days - green
  }

  // Get appropriate label based on phase
  const getPhaseLabel = () => {
    if (isTicketSalesActive) {
      return locale === 'ar' ? 'ينتهي في:' : 'Ends in:';
    } else if (isWaitingForDraw) {
      return locale === 'ar' ? 'السحب في:' : 'Draw in:';
    }
    return '';
  };

  return (
    <div className={`${badgeColor} ${textColor} px-3 py-1 rounded-full text-sm transition-all duration-300 ${className}`}>
      <div className="flex flex-col items-center space-y-1">
        {/* Phase label */}
        <div className="text-xs opacity-90">
          {getPhaseLabel()}
        </div>
        
        <div className="flex items-center space-x-1 rtl:space-x-reverse">
          {/* Clock icon for countdown */}
          {isLessThan24Hours && (
            <svg className={`w-4 h-4 ${isLessThan1Hour ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          )}

          {/* Calendar icon for days */}
          {!isLessThan24Hours && (
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
            </svg>
          )}

          <span className={isLessThan24Hours ? 'font-mono tracking-wider' : 'font-medium'}>
            {formattedTime}
          </span>

          {/* Urgent indicator for very low time */}
          {isLessThan1Hour && (
            <svg className="w-3 h-3 animate-bounce" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}
