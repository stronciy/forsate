'use client';

import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import Layout from '@/components/Layout';
import Link from 'next/link';
import Image from 'next/image';

export default function CheckoutPage() {
  const params = useParams();
  const locale = params.locale as string;
  const router = useRouter();
  const { user, isAuthenticated, isLoading, token, logout } = useAuth();
  const { state, clearCart } = useCart();
  const items = state.items;
  const getTotalPrice = () => state.totalAmount;
  const t = useTranslations('checkout');
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentMethod] = useState('card'); // Removed setPaymentMethod as it's not used yet
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/' + locale + '/login?redirect=' + encodeURIComponent('/' + locale + '/checkout'));
    }
  }, [isAuthenticated, isLoading, router, locale]);

  useEffect(() => {
    if (items.length === 0 && !isLoading) {
      router.push('/' + locale + '/opportunities');
    }
  }, [items.length, isLoading, router, locale]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'JOD',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getLocalizedText = (item: any, field: string) => {
    // Check if there's multilingual metadata
    if (item.metadata?.multilingual?.[field]) {
      const multilingualField = item.metadata.multilingual[field];
      if (typeof multilingualField === 'object' && multilingualField !== null) {
        return multilingualField[locale as 'ar' | 'en'] || multilingualField.en || multilingualField.ar || '';
      }
    }
    
    // Fallback to direct field access
    const value = item[field];
    if (typeof value === 'object' && value !== null) {
      return value[locale as 'ar' | 'en'] || value.en || value.ar || '';
    }
    
    return (value as any)?.toString?.() || '';
  };

  const handleSubmitOrder = async () => {
    if (!user || !token) {
      setError(locale === 'ar' ? 'يجب تسجيل الدخول أولاً' : 'Please log in first');
      return;
    }

    setIsProcessing(true);
    setError('');

    try {
      const orderItems = items.map(item => ({
        competitionId: item.opportunityId, // Map opportunityId to competitionId for backend
        quantity: item.quantity
      }));

      console.log('🛒 [CHECKOUT] Submitting order with items:', orderItems);
      console.log('🛒 [CHECKOUT] Cart items before mapping:', items);
      console.log('🛒 [CHECKOUT] Payment method:', paymentMethod);
      console.log('🛒 [CHECKOUT] Language:', locale);

      const requestBody = {
        items: orderItems,
        paymentMethod: paymentMethod, // Use state variable
        lang: locale
      };

      console.log('🛒 [CHECKOUT] Request body:', JSON.stringify(requestBody, null, 2));

      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token,
        },
        body: JSON.stringify(requestBody),
      });

      console.log('🛒 [CHECKOUT] Response status:', response.status);

      const data = await response.json();
      console.log('🛒 [CHECKOUT] Response data:', data);

      if (data.success) {
        // Clear cart and redirect to profile tickets page
        clearCart();

        // Show success message and redirect to profile tickets
        const ticketCount = data.data.tickets?.length || 0;
        const successMessage = locale === 'ar'
          ? 'تم شراء ' + ticketCount + ' تذكرة بنجاح!'
          : 'Successfully purchased ' + ticketCount + ' tickets!';

        // Store success message in sessionStorage for display on profile page
        sessionStorage.setItem('purchaseSuccess', JSON.stringify({
          message: successMessage,
          ticketCount: ticketCount,
          transactionId: data.data.transaction.id
        }));

        router.push('/' + locale + '/profile/tickets');
      } else {
        const errorMessage = data.message || (locale === 'ar' ? 'فشل في إنشاء الطلب' : 'Failed to create order');
        
        // Check if it's a token-related error
        if (errorMessage.includes('Invalid or expired token') || errorMessage.includes('Not authorized')) {
          console.log('Token invalid, logging out user');
          logout();
          router.push(`/${locale}/login?redirect=${encodeURIComponent(window.location.pathname)}`);
          return;
        }
        
        setError(errorMessage);
      }
    } catch (error) {
      console.error('Order submission error:', error);
      
      // Check if it's a token-related error
      if (error instanceof Error && error.message && (error.message.includes('Invalid or expired token') || error.message.includes('Not authorized'))) {
        console.log('Token invalid, logging out user');
        logout();
        router.push(`/${locale}/login?redirect=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      
      setError(locale === 'ar' ? 'حدث خطأ غير متوقع' : 'An unexpected error occurred');
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <Layout locale={locale}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-red-500"></div>
        </div>
      </Layout>
    );
  }

  if (!isAuthenticated || items.length === 0) {
    return null;
  }

  return (
    <Layout locale={locale}>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            {/* Header */}
            <div className="bg-red-500 px-6 py-4">
              <h1 className="text-2xl font-bold text-white">
                {t('title')}
              </h1>
            </div>

            <div className="p-6">
              {error && (
                <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Order Summary */}
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">
                    {t('orderSummary')}
                  </h2>
                  
                  <div className="space-y-4">
                    {items.map((item, index) => (
                      <div key={index} className="flex items-center space-x-4 rtl:space-x-reverse p-4 bg-gray-50 rounded-lg">
                        <Image
                          src={item.prizeImage || '/images/placeholder-prize.jpg'}
                          alt={item.opportunityTitle}
                          width={64}
                          height={64}
                          className="w-16 h-16 object-cover rounded-lg"
                        />
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900">{getLocalizedText(item, 'opportunityTitle')}</h3>
                          <p className="text-sm text-gray-600">{getLocalizedText(item, 'prizeTitle')}</p>
                          <div className="flex items-center justify-between mt-2">
                            <span className="text-sm text-gray-500">
                              {t('quantity')} {item.quantity}
                            </span>
                            <span className="font-medium text-red-600">
                              {formatCurrency(item.ticketPrice * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <div className="flex items-center justify-between text-lg font-semibold">
                      <span>{t('total')}</span>
                      <span className="text-red-600">{formatCurrency(getTotalPrice())}</span>
                    </div>
                  </div>
                </div>

                {/* Payment & User Info */}
                <div>
                  <h2 className="text-xl font-semibold text-gray-900 mb-4">
                    {t('paymentInformation')}
                  </h2>

                  {/* User Information */}
                  <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                    <h3 className="font-medium text-gray-900 mb-2">
                      {t('buyerInformation')}
                    </h3>
                    <div className="space-y-1 text-sm text-gray-600">
                      <p><strong>{t('name')}</strong> {user?.first_name} {user?.last_name}</p>
                      <p><strong>{t('email')}</strong> {user?.email}</p>
                      {user?.phone && (
                        <p><strong>{t('phone')}</strong> {user.phone}</p>
                      )}
                    </div>
                  </div>

                  {/* Payment Method - Simplified for Development */}
                  <div className="mb-6">
                    <h3 className="font-medium text-gray-900 mb-3">
                      {t('paymentMethod')}
                    </h3>
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center">
                        <svg className="w-5 h-5 text-blue-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        <div>
                          <p className="text-sm font-medium text-blue-800">
                            {t('developmentMode')}
                          </p>
                          <p className="text-xs text-blue-600">
                            {t('developmentModeDescription')}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Terms and Conditions */}
                  <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm text-yellow-800">
                      {t('termsAndConditions')}
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-3">
                    <button
                      onClick={handleSubmitOrder}
                      disabled={isProcessing}
                      className="w-full bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center"
                    >
                      {isProcessing ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          {t('processing')}
                        </>
                      ) : (
                        <>
                          {t('buyTickets')} - {formatCurrency(getTotalPrice())}
                        </>
                      )}
                    </button>

                    <Link
                      href={'/' + locale + '/opportunities'}
                      className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-3 px-6 rounded-lg transition-colors duration-200 text-center block"
                    >
                      {t('continueShopping')}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
