'use client';

import { useEffect, useState } from 'react';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { CheckCircleIcon, XMarkIcon } from '@heroicons/react/24/outline';

interface CartRecoveryNotificationProps {
  locale: string;
}

export default function CartRecoveryNotification({ locale }: CartRecoveryNotificationProps) {
  const { state: cartState } = useCart();
  const { isAuthenticated, user } = useAuth();
  const [showNotification, setShowNotification] = useState(false);
  const [hasShownNotification, setHasShownNotification] = useState(false);

  useEffect(() => {
    // Show notification when user logs in and has items in cart
    if (isAuthenticated && user && cartState.items.length > 0 && !hasShownNotification) {
      // Check if there was a guest cart that got merged
      const guestCartKey = 'forsate_cart_guest';
      if (typeof window !== 'undefined') {
        const hadGuestCart = localStorage.getItem(guestCartKey + '_merged');
        if (hadGuestCart) {
          setShowNotification(true);
          setHasShownNotification(true);
          // Clean up the marker
          localStorage.removeItem(guestCartKey + '_merged');
          
          // Auto-hide after 8 seconds
          setTimeout(() => {
            setShowNotification(false);
          }, 8000);
        }
      }
    }
  }, [isAuthenticated, user, cartState.items.length, hasShownNotification]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(locale === 'ar' ? 'ar-JO' : 'en-JO', {
      style: 'currency',
      currency: 'JOD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const handleDismiss = () => {
    setShowNotification(false);
  };

  if (!showNotification) return null;

  return (
    <div className="fixed top-4 right-4 left-4 z-50 max-w-md mx-auto">
      <div className="bg-green-50 border border-green-200 rounded-lg shadow-lg p-4">
        <div className="flex items-start">
          <CheckCircleIcon className="h-5 w-5 text-green-400 mt-0.5 mr-3 rtl:mr-0 rtl:ml-3 flex-shrink-0" />
          <div className="flex-1">
            <h3 className="text-sm font-medium text-green-800">
              {locale === 'ar' ? 'تم استرداد سلة التسوق!' : 'Cart Restored!'}
            </h3>
            <p className="mt-1 text-sm text-green-700">
              {locale === 'ar' 
                ? 'تم استرداد العناصر التي أضفتها قبل تسجيل الدخول'
                : 'Your items from before signing in have been restored'
              }
            </p>
            <div className="mt-2 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-green-600">
                  {locale === 'ar' ? 'عدد التذاكر:' : 'Tickets:'}
                </span>
                <span className="font-medium text-green-800">{cartState.totalItems}</span>
              </div>
              <div className="flex justify-between items-center mt-1">
                <span className="text-green-600">
                  {locale === 'ar' ? 'المجموع:' : 'Total:'}
                </span>
                <span className="font-semibold text-green-900">{formatCurrency(cartState.totalAmount)}</span>
              </div>
            </div>
          </div>
          <button
            onClick={handleDismiss}
            className="ml-3 rtl:ml-0 rtl:mr-3 flex-shrink-0 text-green-400 hover:text-green-600 transition-colors"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
