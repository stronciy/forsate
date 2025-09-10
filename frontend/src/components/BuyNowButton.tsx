'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useRouter } from 'next/navigation';

interface BuyNowButtonProps {
  opportunityId: string;
  opportunityTitle: string;
  ticketPrice: number;
  maxTickets: number;
  soldTickets: number;
  status: string;
  endDate: string;
  locale: string;
  className?: string;
  prizeTitle?: string;
  prizeValue?: number;
  prizeImage?: string;
  organizationName?: string;
}

export default function BuyNowButton({
  opportunityId,
  opportunityTitle,
  ticketPrice,
  maxTickets,
  soldTickets,
  status,
  endDate,
  locale,
  className = '',
  prizeTitle,
  prizeValue,
  prizeImage,
  organizationName
}: BuyNowButtonProps) {
  const { user, token } = useAuth();
  const { addItem, openCart } = useCart();
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [showQuantitySelector, setShowQuantitySelector] = useState(false);

  const remainingTickets = maxTickets - soldTickets;
  const isActive = status === 'active' && new Date(endDate) > new Date();
  const canPurchase = isActive && remainingTickets > 0;

  const handleDirectPurchase = async () => {
    if (!user || !token) {
      router.push('/' + locale + '/login?redirect=${encodeURIComponent(window.location.pathname)}');
      return;
    }

    setIsProcessing(true);
    setError('');

    try {
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/tickets/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token,
        },
        body: JSON.stringify({
          competitionId: opportunityId,
          quantity: quantity,
          paymentMethod: 'direct',
          lang: locale
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Store success message and redirect to profile tickets page
        const ticketNumbers = data.data.tickets.map((t: any) => t.ticket_number);
        const successMessage = locale === 'ar'
          ? 'تم شراء ' + ticketNumbers.length + ' تذكرة بنجاح!'
          : 'Successfully purchased ' + ticketNumbers.length + ' tickets!';

        // Store success message in sessionStorage for display on profile page
        sessionStorage.setItem('purchaseSuccess', JSON.stringify({
          message: successMessage,
          ticketNumbers: ticketNumbers,
          competition: opportunityTitle,
          transactionId: data.data.transaction?.id
        }));

        router.push('/' + locale + '/profile/tickets');
      } else {
        setError(data.error || (locale === 'ar' ? 'فشل في شراء التذاكر' : 'Failed to purchase tickets'));
      }
    } catch (error) {
      console.error('Direct purchase error:', error);
      setError(locale === 'ar' ? 'حدث خطأ غير متوقع' : 'An unexpected error occurred');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddToCart = () => {
    if (!user) {
      router.push('/' + locale + '/login?redirect=' + encodeURIComponent(window.location.pathname));
      return;
    }

    const cartItem = {
      opportunityId,
      opportunityTitle,
      ticketPrice,
      quantity,
      maxTickets,
      remainingTickets,
      prizeTitle: prizeTitle || opportunityTitle,
      prizeValue: prizeValue || (ticketPrice * maxTickets),
      prizeImage: prizeImage || '/placeholder-chance.svg',
      organizationName: organizationName || '',
      endDate,
      metadata: {}
    };

    addItem(cartItem);
    openCart();
  };

  if (!canPurchase) {
    return (
      <div className={`text-center ${className}`}>
        <button
          disabled
          className="w-full bg-gray-300 text-gray-500 font-semibold py-3 px-6 rounded-lg cursor-not-allowed"
        >
          {!isActive 
            ? (locale === 'ar' ? 'المسابقة منتهية' : 'Competition Ended')
            : (locale === 'ar' ? 'نفدت التذاكر' : 'Sold Out')
          }
        </button>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {/* Quantity Selector */}
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700">
          {locale === 'ar' ? 'عدد التذاكر:' : 'Quantity:'}
        </label>
        <select
          value={quantity}
          onChange={(e) => setQuantity(parseInt(e.target.value))}
          className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
        >
          {Array.from({ length: Math.min(10, remainingTickets) }, (_, i) => i + 1).map(num => (
            <option key={num} value={num}>{num}</option>
          ))}
        </select>
      </div>

      {/* Price Display */}
      <div className="text-center">
        <p className="text-lg font-semibold text-gray-900">
          {locale === 'ar' ? 'المجموع:' : 'Total:'} {(ticketPrice * quantity).toFixed(2)} {locale === 'ar' ? 'د.أ' : 'JOD'}
        </p>
        <p className="text-sm text-gray-600">
          {locale === 'ar' ? `متبقي ${remainingTickets} تذكرة` : `${remainingTickets} tickets remaining`}
        </p>
      </div>

      {/* Action Buttons */}
      <div className="space-y-2">
        {/* Direct Purchase Button */}
        <button
          onClick={handleDirectPurchase}
          disabled={isProcessing}
          className="w-full bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center"
        >
          {isProcessing ? (
            <>
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              {locale === 'ar' ? 'جاري الشراء...' : 'Purchasing...'}
            </>
          ) : (
            <>
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"></path>
              </svg>
              {locale === 'ar' ? 'شراء الآن' : 'Buy Now'}
            </>
          )}
        </button>

        {/* Add to Cart Button */}
        <button
          onClick={handleAddToCart}
          className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.5 5M7 13l2.5 5m6-5v6a2 2 0 01-2 2H9a2 2 0 01-2-2v-6m8 0V9a2 2 0 00-2-2H9a2 2 0 00-2 2v4.01"></path>
          </svg>
          {locale === 'ar' ? 'إضافة للسلة' : 'Add to Cart'}
        </button>
      </div>
    </div>
  );
}
