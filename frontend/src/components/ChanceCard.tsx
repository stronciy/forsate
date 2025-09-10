'use client';

import Link from 'next/link';
import { useCart } from '@/contexts/CartContext';
import { useState } from 'react';
import TimeRemainingBadge from './TimeRemainingBadge';
import { useCountdown } from '@/hooks/useCountdown';
import { getImageUrl } from '@/lib/api';

interface Opportunity {
  id: string;
  title: string;
  description: string;
  prizeTitle: string;
  prizeDescription: string;
  prizeValue: number;
  prizeImages: {
    images: { url: string | { large?: string; medium?: string; small?: string; thumb?: string; original?: string }; alt: string; thumbnail?: string | { large?: string; medium?: string; small?: string; thumb?: string; original?: string }; type?: string; mimeType?: string }[];
    featured_image?: string;
    featured_thumbnail?: string;
  } | null;
  ticketPrice: number;
  maxTickets: number;
  soldTickets: number;
  remainingTickets: number;
  completionPercentage: number;
  daysRemaining: number;
  startDate: string;
  endDate: string;
  drawDate: string;
  status?: string;
  winnerId?: string;
  youtubeStreamUrl?: string;
  organization?: {
    name: string;
    logo?: string;
  };
  metadata?: {
    multilingual?: {
      title?: { ar: string; en: string };
      description?: { ar: string; en: string };
      prizeTitle?: { ar: string; en: string };
      prizeDescription?: { ar: string; en: string };
    };
  };
}

interface ChanceCardProps {
  opportunity: Opportunity;
  locale: string;
}

export default function ChanceCard({ opportunity, locale }: ChanceCardProps) {
  const { addItem, openCart } = useCart();
  const [isAdding, setIsAdding] = useState(false);
  const { isLessThan24Hours: isDrawSoon, formattedTime: drawCountdown } = useCountdown(opportunity.drawDate, locale);

  // Calculate days remaining until draw
  const getDaysUntilDraw = () => {
    const now = new Date();
    const drawDate = new Date(opportunity.drawDate);
    const timeDiff = drawDate.getTime() - now.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));
    return Math.max(0, daysDiff);
  };

  const daysUntilDraw = getDaysUntilDraw();

  const getLocalizedText = (field: 'title' | 'description' | 'prizeTitle' | 'prizeDescription') => {
    if (opportunity.metadata?.multilingual?.[field]) {
      const multilingualValue = opportunity.metadata.multilingual[field];
      if (multilingualValue && typeof multilingualValue === 'object') {
        const localizedText = multilingualValue[locale as 'ar' | 'en'];
        if (localizedText && typeof localizedText === 'string') {
          return localizedText;
        }
        // Fallback to the other language if current locale is not available
        const fallbackLocale = locale === 'ar' ? 'en' : 'ar';
        const fallbackText = multilingualValue[fallbackLocale];
        if (fallbackText && typeof fallbackText === 'string') {
          return fallbackText;
        }
      }
    }
    // Ensure we return a string, not an object
    const fieldValue = opportunity[field];
    if (typeof fieldValue === 'string') {
      return fieldValue;
    }
    // If field value is an object (multilingual), extract the appropriate language
    if (fieldValue && typeof fieldValue === 'object' && 'ar' in fieldValue && 'en' in fieldValue) {
      const localizedValue = (fieldValue as any)[locale as 'ar' | 'en'] || (fieldValue as any)['en'] || (fieldValue as any)['ar'];
      return typeof localizedValue === 'string' ? localizedValue : String(localizedValue || '');
    }
    return fieldValue ? String(fieldValue) : '';
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(locale === 'ar' ? 'ar-JO' : 'en-JO', {
      style: 'currency',
      currency: 'JOD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(
      locale === 'ar' ? 'ar-JO' : 'en-JO',
      {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }
    );
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString(
      locale === 'ar' ? 'ar-JO' : 'en-JO',
      {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }
    );
  };

  const getMainImage = () => {
    if (!opportunity.prizeImages || !opportunity.prizeImages.images || opportunity.prizeImages.images.length === 0) {
      return '/placeholder-chance.svg';
    }

    const firstImage = opportunity.prizeImages.images[0];
    const isVideo = firstImage.type === 'video' || (firstImage.mimeType && firstImage.mimeType.startsWith('video/'));
    
    if (isVideo) {
      // For videos, we'll show a video thumbnail or placeholder
      if (firstImage.thumbnail) {
        if (typeof firstImage.thumbnail === 'string') {
          return getImageUrl(firstImage.thumbnail);
        } else if (typeof firstImage.thumbnail === 'object') {
          const thumbnailUrl = firstImage.thumbnail.medium || firstImage.thumbnail.small || firstImage.thumbnail.thumb || firstImage.thumbnail.original;
          return thumbnailUrl ? getImageUrl(thumbnailUrl) : '/placeholder-video.svg';
        }
      }
      return '/placeholder-video.svg';
    }

    // Handle image URL - can be string or object with different sizes
    if (firstImage && firstImage.url) {
      if (typeof firstImage.url === 'string') {
        return getImageUrl(firstImage.url);
      } else if (typeof firstImage.url === 'object') {
        // Use medium size for listing, fallback to other sizes
        const imageUrl = firstImage.url.medium || firstImage.url.large || firstImage.url.small || firstImage.url.original;
        return imageUrl ? getImageUrl(imageUrl) : '/placeholder-chance.svg';
      }
    }

    return '/placeholder-chance.svg';
  };

  const mainImage = getMainImage();

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent navigation to detail page
    e.stopPropagation();

    console.log('Add to Cart clicked for opportunity:', opportunity.id, getLocalizedText('title'));
    console.log('Opportunity status:', opportunity.status, 'Remaining tickets:', opportunity.remainingTickets);

    if (opportunity.status !== 'active' || opportunity.remainingTickets <= 0) {
      console.log('Cannot add to cart: opportunity not active or no tickets remaining');
      return;
    }

    setIsAdding(true);

    try {
      // Get primary image
      const primaryImage = opportunity.prizeImages?.images?.[0] || null;

      const getCartImageUrl = (image: any) => {
        if (typeof image === 'string') {
          return getImageUrl(image);
        }
        if (image?.url) {
          if (typeof image.url === 'string') {
            return getImageUrl(image.url);
          } else if (typeof image.url === 'object') {
            // Use small size for cart, fallback to other sizes
            const imageUrl = image.url.small || image.url.medium || image.url.large || image.url.original;
            return imageUrl ? getImageUrl(imageUrl) : mainImage;
          }
        }
        return mainImage;
      };

      const cartItem = {
          opportunityId: opportunity.id,
        opportunityTitle: getLocalizedText('title'),
          ticketPrice: opportunity.ticketPrice,
          quantity: 1,
          maxTickets: opportunity.maxTickets,
          remainingTickets: opportunity.remainingTickets,
          prizeTitle: getLocalizedText('prizeTitle'),
          prizeValue: opportunity.prizeValue,
          prizeImage: primaryImage ? getCartImageUrl(primaryImage) : '/placeholder-chance.svg',
          organizationName: opportunity.organization?.name || '',
          endDate: opportunity.endDate,
          metadata: opportunity.metadata,
      };

      console.log('Adding item to cart:', cartItem);
      addItem(cartItem);
      console.log('Opening cart');
      openCart();
    } catch (error) {
      console.error('Error adding to cart:', error);
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300 group h-full flex flex-col">
      {/* Image */}
      <Link href={`/${locale}/opportunity/${opportunity.id}`} className="block">
        <div className="relative h-48 bg-gray-200">
        <div className="relative w-full h-full">
          <img
            src={mainImage}
            alt={getLocalizedText('prizeTitle')}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.src = '/placeholder-chance.svg';
            }}
          />
          {(() => {
            const firstImage = opportunity.prizeImages?.images?.[0];
            const isVideo = firstImage && (firstImage.type === 'video' || (firstImage.mimeType && firstImage.mimeType.startsWith('video/')));
            
            if (isVideo) {
              return (
                <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30">
                  <div className="bg-white bg-opacity-90 rounded-full p-3">
                    <svg className="w-8 h-8 text-gray-800" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                    </svg>
                  </div>
                </div>
              );
            }
            return null;
          })()}
        </div>
        <div className="absolute top-4 right-4 px-3 py-1 rounded-full text-sm font-medium">
          {opportunity.remainingTickets <= 0 ? (
            <div className="bg-purple-500 text-white">
              {locale === 'ar' ? 'تحت السحب' : 'Under Draw'}
            </div>
          ) : (
            <div className="bg-green-500 text-white">
              {isDrawSoon ? (
                <span className="font-mono">{drawCountdown}</span>
              ) : (
                <span>
                  {daysUntilDraw > 1 
                    ? `${daysUntilDraw} ${locale === 'ar' ? 'أيام' : 'days'}` 
                    : (locale === 'ar' ? 'نشط' : 'Active')
                  }
                </span>
              )}
            </div>
          )}
        </div>
        <TimeRemainingBadge
          endDate={opportunity.endDate}
          drawDate={opportunity.drawDate}
          locale={locale}
          className="absolute top-4 left-4"
          showOnlyIfUrgent={true}
          status={opportunity.status}
          winnerId={opportunity.winnerId}
        />
      </div>
      </Link>

      {/* Content */}
      <div className="p-6 flex-1 flex flex-col">
        {/* Organization */}
        <div className="flex items-center mb-3">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mr-2 rtl:mr-0 rtl:ml-2">
            <span className="text-white font-bold text-xs">
              {opportunity.organization?.name?.charAt(0)?.toUpperCase() || 'O'}
            </span>
          </div>
          <span className="text-sm text-gray-600">{String(opportunity.organization?.name || 'Unknown Organization')}</span>
        </div>

        {/* Title */}
        <Link href={`/${locale}/opportunity/${opportunity.id}`}>
          <h3 className="text-xl font-bold text-gray-900 mb-2 hover:text-blue-600 transition-colors cursor-pointer truncate" title={getLocalizedText('title')}>
            {getLocalizedText('title')}
          </h3>
        </Link>

        {/* Prize */}
        <div className="mb-4">
          <h4 className="text-lg font-semibold text-blue-600 mb-1 truncate overflow-hidden whitespace-nowrap">
            {getLocalizedText('prizeTitle')}
          </h4>
          <div className="inline-block bg-gray-50 px-4 py-2 rounded-md shadow-sm border border-gray-100">
            <p className="text-xl font-bold font-mono tracking-wider text-red-600">
              {formatCurrency(opportunity.prizeValue)}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-sm text-gray-600 mb-1">
            <span>
              {locale === 'ar' ? 'التذاكر المباعة' : 'Tickets Sold'}
            </span>
            <span>{opportunity.soldTickets} / {opportunity.maxTickets}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${opportunity.completionPercentage}%` }}
            ></div>
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {opportunity.completionPercentage}% {locale === 'ar' ? 'مكتمل' : 'complete'}
          </div>
        </div>

        {/* Ticket Price */}
        <div className="flex justify-between items-center mb-4">
          <span className="text-sm text-gray-600">
            {locale === 'ar' ? 'سعر التذكرة' : 'Ticket Price'}
          </span>
          <div className="relative">
            <div className="bg-red-600 text-white px-3 py-1 rounded-lg font-bold text-lg shadow-md transform -rotate-1 border-2 border-red-700">
              <div className="flex items-center gap-1">
                <span className="text-xs">🎫</span>
                <span>{formatCurrency(opportunity.ticketPrice)}</span>
              </div>
              {/* Ticket perforations effect */}
              <div className="absolute -left-1 top-1/2 transform -translate-y-1/2 w-2 h-2 bg-white rounded-full opacity-30"></div>
              <div className="absolute -right-1 top-1/2 transform -translate-y-1/2 w-2 h-2 bg-white rounded-full opacity-30"></div>
            </div>
          </div>
        </div>

        {/* Dates */}
        <div className="text-xs text-gray-500 mb-3">
          <div className="flex justify-between">
            <span>{locale === 'ar' ? 'يبدأ في:' : 'Start:'}</span>
            <span>{formatDate(opportunity.startDate)}</span>
          </div>
          <div className="flex justify-between">
            <span>{locale === 'ar' ? 'ينتهي في:' : 'Ends:'}</span>
            <span>{formatDate(opportunity.endDate)}</span>
          </div>
          <div className="flex justify-between">
            <span>{locale === 'ar' ? 'السحب:' : 'Draw:'}</span>
            <span>{formatDateTime(opportunity.drawDate)}</span>
          </div>
        </div>

        {/* Time Remaining - only show if sold out or less than 24 hours remaining */}
        <div className="mb-4 flex justify-center">
          <TimeRemainingBadge
            endDate={opportunity.endDate}
            drawDate={opportunity.drawDate}
            locale={locale}
            showOnlyIfUrgent={true}
            status={opportunity.status}
            winnerId={opportunity.winnerId}
            soldOut={opportunity.remainingTickets <= 0}
          />
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 mt-auto">
          {opportunity.remainingTickets <= 0 && opportunity.youtubeStreamUrl ? (
            <Link
              href={`/${locale}/stream/${opportunity.id}`}
              className="w-full bg-red-500 hover:bg-red-600 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2 rtl:space-x-reverse"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
              </svg>
              <span>
                {locale === 'ar' ? 'مشاهدة البث المباشر' : 'Watch Live Stream'}
              </span>
            </Link>
          ) : (
            <button
              onClick={handleAddToCart}
              disabled={opportunity.status !== 'active' || opportunity.remainingTickets <= 0 || isAdding}
              className="w-full bg-red-500 hover:bg-red-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2 rtl:space-x-reverse"
            >
              {isAdding ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>{locale === 'ar' ? 'جاري الإضافة...' : 'Adding...'}</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.5 5M7 13l2.5 5m6-5v6a2 2 0 11-4 0v-6m4 0V9a2 2 0 10-4 0v4.01"/>
                  </svg>
                  <span>
                    {opportunity.remainingTickets <= 0
                      ? (locale === 'ar' ? 'نفدت التذاكر' : 'Sold Out')
                      : (locale === 'ar' ? 'أضف للسلة' : 'Add to Cart')
                    }
                  </span>
                </>
              )}
            </button>
          )}

          <Link
            href={`/${locale}/opportunity/${opportunity.id}`}
            className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2 px-4 rounded-lg transition-colors duration-200 text-center block"
          >
            {locale === 'ar' ? 'عرض التفاصيل' : 'View Details'}
          </Link>
        </div>
      </div>
    </div>
  );
}
