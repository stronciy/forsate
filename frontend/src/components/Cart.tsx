'use client';

import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface CartProps {
  locale: string;
}

export default function Cart({ locale }: CartProps) {
  const { state, removeItem, updateQuantity, clearCart, closeCart } = useCart();
  const { isAuthenticated, isLoading, user, token } = useAuth();
  const router = useRouter();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(locale === 'ar' ? 'ar-JO' : 'en-JO', {
      style: 'currency',
      currency: 'JOD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getLocalizedText = (item: any, field: string): string => {
    if (item.metadata?.multilingual?.[field]) {
      const multilingualValue = item.metadata.multilingual[field];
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
    const fieldValue = item[field];
    if (typeof fieldValue === 'string') {
      return fieldValue;
    }
    // If field value is an object (multilingual), extract the appropriate language
    if (fieldValue && typeof fieldValue === 'object' && 'ar' in fieldValue && 'en' in fieldValue) {
      return String(fieldValue[locale as 'ar' | 'en'] || fieldValue['en'] || fieldValue['ar'] || '');
    }
    return String(fieldValue || '');
  };

  const handleQuantityChange = (opportunityId: string, newQuantity: number) => {
    // Clear messages when cart changes
    setError('');
    setSuccess('');

    if (newQuantity <= 0) {
      removeItem(opportunityId);
    } else {
      updateQuantity(opportunityId, newQuantity);
    }
  };

  const handleCheckout = async () => {
    if (!isAuthenticated || !user || !token) {
      // Redirect to login with cart preservation
      closeCart();
      router.push(`/${locale}/login?redirect=${encodeURIComponent(`/${locale}/checkout`)}&hasCart=true`);
      return;
    }

    setIsProcessing(true);
    setError('');
    setSuccess('');

    try {
      const purchasePromises = state.items.map(async (item) => {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tickets/purchase`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({
            competitionId: item.opportunityId,
            quantity: item.quantity,
            paymentMethod: 'direct',
            lang: locale
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          // Extract detailed validation message if available
          let errorMessage = data.error || data.message || 'Purchase failed';
          if (data.details && Array.isArray(data.details) && data.details.length > 0) {
            errorMessage = data.details[0].message;
          }
          throw new Error(errorMessage);
        }

        return data;
      });

      const results = await Promise.all(purchasePromises);

      // Calculate total tickets purchased
      const totalTickets = results.reduce((sum, result) => sum + (result.data?.tickets?.length || 0), 0);

      setSuccess(
        locale === 'ar'
          ? `تم شراء ${totalTickets} تذكرة بنجاح!`
          : `Successfully purchased ${totalTickets} tickets!`
      );

      // Clear cart after successful purchase
      clearCart();

      // Close cart after 2 seconds
      setTimeout(() => {
        closeCart();
        setSuccess('');
      }, 2000);

    } catch (error: any) {
      console.error('Purchase error:', error);
      
      let errorMessage = '';
      // Handle fetch errors (network issues, etc.)
      if (error.name === 'TypeError' || error.name === 'NetworkError') {
        errorMessage = locale === 'ar'
          ? 'خطأ في الشبكة، يرجى التحقق من اتصالك بالإنترنت'
          : 'Network error, please check your internet connection';
      }
      // Handle backend validation errors
      else if (error.message) {
        errorMessage = error.message;
      }
      // Fallback to generic error
      else {
        errorMessage = locale === 'ar'
          ? 'حدث خطأ أثناء الشراء'
          : 'An error occurred during purchase';
      }

      setError(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };



  if (!state.isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-40"
        onClick={closeCart}
      />
      
      {/* Cart Sidebar */}
      <div className={`fixed top-0 ${locale === 'ar' ? 'left-0' : 'right-0'} h-full w-96 bg-white shadow-xl z-50 transform transition-transform duration-300 ease-in-out`}>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900">
              {locale === 'ar' ? 'سلة التسوق' : 'Shopping Cart'}
            </h2>
            <button
              onClick={closeCart}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>

          {/* Success/Error Messages */}
          {(success || error) && (
            <div className="px-6 py-3">
              {success && (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
                  {success}
                </div>
              )}
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}
            </div>
          )}

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-6">
            {state.items.length === 0 ? (
              <div className="text-center py-12">
                <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.5 5M7 13l2.5 5m6-5v6a2 2 0 11-4 0v-6m4 0V9a2 2 0 10-4 0v4.01"/>
                </svg>
                <p className="text-gray-500 text-lg mb-2">
                  {locale === 'ar' ? 'سلة التسوق فارغة' : 'Your cart is empty'}
                </p>
                <p className="text-gray-400 text-sm mb-6">
                  {locale === 'ar'
                    ? 'أضف بعض التذاكر لبدء التسوق. يمكنك التصفح والإضافة دون تسجيل الدخول!'
                    : 'Add some tickets to get started. You can browse and add items without signing in!'
                  }
                </p>
                <Link
                  href={'/' + locale + '/opportunities'}
                  onClick={closeCart}
                  className="inline-block bg-red-500 hover:bg-red-600 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
                >
                  {locale === 'ar' ? 'تصفح الفرص' : 'Browse Opportunities'}
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {state.items.map((item) => (
                  <div key={item.opportunityId} className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-start space-x-4 rtl:space-x-reverse">
                      {/* Image */}
                      <div className="w-16 h-16 bg-gray-200 rounded-lg overflow-hidden flex-shrink-0">
                        {item.prizeImage ? (
                          <img
                            src={item.prizeImage}
                            alt={getLocalizedText(item, 'prizeTitle') || item.prizeTitle || ''}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.src = '/placeholder-chance.svg';
                            }}
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center">
                            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"/>
                            </svg>
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-medium text-gray-900 truncate">
                          {getLocalizedText(item, 'title') || item.opportunityTitle || ''}
                        </h3>
                        <p className="text-xs text-gray-500 mt-1">
                          {item.organizationName}
                        </p>
                        <p className="text-sm font-semibold text-red-600 mt-1">
                          {formatCurrency(item.ticketPrice)} {locale === 'ar' ? 'للتذكرة' : 'per ticket'}
                        </p>

                        {/* Quantity Controls */}
                        <div className="flex items-center justify-between mt-3">
                          <div className="flex items-center space-x-2 rtl:space-x-reverse">
                            <button
                              onClick={() => handleQuantityChange(item.opportunityId, item.quantity - 1)}
                              className="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center transition-colors"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 12H4"/>
                              </svg>
                            </button>
                            <span className="w-8 text-center font-medium">{item.quantity}</span>
                            <button
                              onClick={() => handleQuantityChange(item.opportunityId, item.quantity + 1)}
                              disabled={item.quantity >= item.remainingTickets}
                              className="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/>
                              </svg>
                            </button>
                          </div>

                          <button
                            onClick={() => removeItem(item.opportunityId)}
                            className="text-red-500 hover:text-red-700 transition-colors"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                            </svg>
                          </button>
                        </div>

                        {/* Subtotal */}
                        <div className="text-right mt-2">
                          <span className="text-sm font-semibold text-gray-900">
                            {formatCurrency(item.ticketPrice * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {state.items.length > 0 && (
            <div className="border-t border-gray-200 p-6">
              {/* Summary */}
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">
                    {locale === 'ar' ? 'عدد التذاكر:' : 'Total Tickets:'}
                  </span>
                  <span className="font-medium">{state.totalItems}</span>
                </div>
                <div className="flex justify-between text-lg font-semibold">
                  <span>{locale === 'ar' ? 'المجموع:' : 'Total:'}</span>
                  <span className="text-red-600">{formatCurrency(state.totalAmount)}</span>
                </div>
              </div>

              {/* Authentication Notice for Guest Users */}
              {!isAuthenticated && !isLoading && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                  <div className="flex items-start">
                    <svg className="w-5 h-5 text-blue-400 mt-0.5 mr-2 rtl:mr-0 rtl:ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                    <div>
                      <p className="text-sm text-blue-800 font-medium">
                        {locale === 'ar' ? 'تسجيل الدخول مطلوب' : 'Login Required'}
                      </p>
                      <p className="text-xs text-blue-600 mt-1">
                        {locale === 'ar'
                          ? 'يجب تسجيل الدخول لإتمام عملية الشراء'
                          : 'You need to sign in to complete your purchase'
                        }
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="space-y-3">
                <button
                  onClick={handleCheckout}
                  disabled={isProcessing}
                  className="w-full bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white font-semibold py-3 px-4 rounded-lg transition-colors"
                >
                  {isProcessing
                    ? (locale === 'ar' ? 'جاري المعالجة...' : 'Processing...')
                    : (locale === 'ar' ? 'إتمام الشراء' : 'Proceed to Checkout')
                  }
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
