'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';

import { useCart } from '@/contexts/CartContext';

interface Competition {
  id: string;
  title: string;
  titleAr?: string;
  prizeTitle: string;
  prizeTitleAr?: string;
  ticketPrice: number;
  maxTickets: number;
  soldTickets: number;
  status: string;
  endDate: string;
  organizationName: string;
}

interface EnhancedTicketPurchaseProps {
  competition: Competition;
  locale: string;
  className?: string;
  onPurchaseSuccess?: (data: any) => void;
  onPurchaseError?: (error: string) => void;
}

interface PurchaseResponse {
  success: boolean;
  message?: string;
  error?: string;
  data?: {
    transaction: {
      id: string;
      amount: number;
      status: string;
      payment_method: string;
      created_at: string;
    };
    tickets: Array<{
      id: string;
      ticket_number: string;
      purchased_at: string;
      status: string;
    }>;
    competition: {
      id: string;
      title: string;
      organization_name: string;
    };
  };
}

export default function EnhancedTicketPurchase({
  competition,
  locale,
  className = '',
  onPurchaseSuccess,
  onPurchaseError
}: EnhancedTicketPurchaseProps) {
  const { user, token, isAuthenticated, logout } = useAuth();
  const router = useRouter();
  const { addItem, openCart } = useCart();
  
  const [quantity, setQuantity] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [error, setError] = useState('');
  const [purchaseStep, setPurchaseStep] = useState<'select' | 'confirm' | 'processing' | 'success'>('select');
  const [purchaseResult, setPurchaseResult] = useState<PurchaseResponse['data'] | null>(null);

  // Calculate availability
  const remainingTickets = competition.maxTickets - competition.soldTickets;
  const isActive = competition.status === 'active' && new Date(competition.endDate) > new Date();
  const canPurchase = isActive && remainingTickets > 0;
  const maxQuantityAllowed = Math.min(10, remainingTickets);

  // Reset error when quantity changes
  useEffect(() => {
    setError('');
  }, [quantity]);

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(locale === 'ar' ? 'ar-JO' : 'en-JO', {
      style: 'currency',
      currency: 'JOD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  // Get localized text
  const getLocalizedText = (field: keyof Competition) => {
    if (locale === 'ar') {
      const arField = `${field}Ar` as keyof Competition;
      const value = competition[arField] || competition[field];
      return typeof value === 'string' ? value : String(value || '');
    }
    const value = competition[field];
    return typeof value === 'string' ? value : String(value || '');
  };

  // Handle purchase process
  const handlePurchase = async () => {
    if (!isAuthenticated || !user || !token) {
      router.push(`/${locale}/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    if (purchaseStep === 'select') {
      setPurchaseStep('confirm');
      return;
    }

    if (purchaseStep === 'confirm') {
      await processPurchase();
    }
  };

  // Process the actual purchase
  const processPurchase = async () => {
    setIsProcessing(true);
    setPurchaseStep('processing');
    setError('');

    // Additional safety check
    if (!user?.id || !token) {
      setError(locale === 'ar' ? 'خطأ في المصادقة' : 'Authentication error');
      setPurchaseStep('select');
      setIsProcessing(false);
      return;
    }

    try {
      console.log('Starting ticket purchase process...');
      console.log('Competition ID:', competition.id);
      console.log('Quantity:', quantity);
      console.log('User ID:', user?.id);

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tickets/purchase`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          competitionId: competition.id,
          quantity: quantity,
          paymentMethod: 'direct',
          lang: locale
        }),
      });

      const data: PurchaseResponse = await response.json();
      console.log('Purchase response:', data);

      if (data.success && data.data) {
        console.log('✓ Purchase successful!');
        console.log('Transaction ID:', data.data.transaction?.id);
        console.log('Tickets created:', data.data.tickets?.length);
        
        setPurchaseResult(data.data);
        setPurchaseStep('success');
        
        // Call success callback
        if (onPurchaseSuccess) {
          onPurchaseSuccess(data.data);
        }

        // Store success message for profile page
        const ticketNumbers = data.data.tickets?.map(t => t.ticket_number) || [];
        const successMessage = locale === 'ar'
          ? `تم شراء ${ticketNumbers.length} تذكرة بنجاح!`
          : `Successfully purchased ${ticketNumbers.length} tickets!`;

        sessionStorage.setItem('purchaseSuccess', JSON.stringify({
          message: successMessage,
          ticketNumbers: ticketNumbers,
          competition: getLocalizedText('title'),
          transactionId: data.data.transaction.id
        }));

      } else {
        const errorMessage = data.error || (locale === 'ar' ? 'فشل في شراء التذاكر' : 'Failed to purchase tickets');
        console.error('❌ Purchase failed:', errorMessage);
        
        // Check if it's a token-related error
        if (errorMessage.includes('Invalid or expired token') || errorMessage.includes('Not authorized')) {
          console.log('Token invalid, logging out user');
          // Clear invalid token and redirect to login
          logout();
          router.push(`/${locale}/login?redirect=${encodeURIComponent(window.location.pathname)}`);
          return;
        }
        
        setError(errorMessage);
        setPurchaseStep('select');
        
        if (onPurchaseError) {
          onPurchaseError(errorMessage);
        }
      }
    } catch (error) {
      console.error('Purchase error:', error);
      
      // Check if it's a token-related error
       if (error instanceof Error && error.message && (error.message.includes('Invalid or expired token') || error.message.includes('Not authorized'))) {
         console.log('Token invalid, logging out user');
         // Clear invalid token and redirect to login
         logout();
         router.push(`/${locale}/login?redirect=${encodeURIComponent(window.location.pathname)}`);
         return;
       }
      
      const errorMessage = locale === 'ar' ? 'حدث خطأ غير متوقع' : 'An unexpected error occurred';
      setError(errorMessage);
      setPurchaseStep('select');
      
      if (onPurchaseError) {
        onPurchaseError(errorMessage);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle back to selection
  const handleBack = () => {
    setPurchaseStep('select');
    setError('');
  };

  // Handle view tickets
  const handleViewTickets = () => {
    router.push(`/${locale}/profile/tickets`);
  };

  // Handle buy more tickets
  const handleBuyMore = () => {
    setPurchaseStep('select');
    setPurchaseResult(null);
    setQuantity(1);
    setError('');
  };

  // Handle add to cart
  const handleAddToCart = async () => {
    if (!canPurchase) {
      return;
    }

    setIsAddingToCart(true);

    try {
      const cartItem = {
        opportunityId: competition.id,
        opportunityTitle: getLocalizedText('title') as string,
        ticketPrice: competition.ticketPrice,
        quantity: quantity,
        maxTickets: competition.maxTickets,
        remainingTickets: remainingTickets,
        prizeTitle: getLocalizedText('prizeTitle') as string,
        prizeValue: 0, // Competition doesn't have prizeValue, using 0
        prizeImage: '/placeholder-chance.svg', // Default image
        organizationName: competition.organizationName,
        endDate: competition.endDate,
        metadata: {
          multilingual: {
            title: { ar: String(competition.titleAr || competition.title || ''), en: String(competition.title || '') },
            prizeTitle: { ar: String(competition.prizeTitleAr || competition.prizeTitle || ''), en: String(competition.prizeTitle || '') }
          }
        }
      };

      console.log('Adding item to cart:', cartItem);
      addItem(cartItem);
      console.log('Opening cart');
      openCart();
    } catch (error) {
      console.error('Error adding to cart:', error);
    } finally {
      setIsAddingToCart(false);
    }
  };

  if (!canPurchase) {
    return (
      <div className={`text-center ${className}`}>
        <div className="bg-gray-100 border border-gray-300 rounded-lg p-4">
          <div className="text-gray-600 mb-2">
            <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <p className="font-medium text-gray-700">
            {!isActive 
              ? (locale === 'ar' ? 'المسابقة منتهية' : 'Competition Ended')
              : (locale === 'ar' ? 'نفدت التذاكر' : 'Sold Out')
            }
          </p>
          <p className="text-sm text-gray-500 mt-1">
            {!isActive 
              ? (locale === 'ar' ? 'انتهت فترة بيع التذاكر' : 'Ticket sales period has ended')
              : (locale === 'ar' ? 'تم بيع جميع التذاكر المتاحة' : 'All available tickets have been sold')
            }
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start">
            <svg className="w-5 h-5 text-red-400 mt-0.5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <h4 className="text-sm font-medium text-red-800">
                {locale === 'ar' ? 'خطأ في الشراء' : 'Purchase Error'}
              </h4>
              <p className="text-sm text-red-600 mt-1">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Step 1: Selection */}
      {purchaseStep === 'select' && (
        <>
          {/* Quantity Selector */}
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                {locale === 'ar' ? 'عدد التذاكر:' : 'Number of tickets:'}
              </label>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 rtl:space-x-reverse">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-10 h-10 rounded-lg bg-gray-200 hover:bg-gray-300 flex items-center justify-center transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 12H4"/>
                    </svg>
                  </button>
                  <span className="w-16 text-center text-lg font-semibold">{quantity}</span>
                  <button
                    onClick={() => setQuantity(Math.min(maxQuantityAllowed, quantity + 1))}
                    disabled={quantity >= maxQuantityAllowed}
                    className="w-10 h-10 rounded-lg bg-gray-200 hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"/>
                    </svg>
                  </button>
                </div>
                <div className="text-right">
                  <div className="text-xs text-gray-400 mb-1">
                    {formatCurrency(competition.ticketPrice)} × {quantity}
                  </div>
                  <div className="text-sm text-gray-500">
                    {locale === 'ar' ? 'المجموع:' : 'Total:'}
                  </div>
                  <div className="text-lg font-semibold text-red-600">
                    {formatCurrency(competition.ticketPrice * quantity)}
                  </div>
                </div>
              </div>
            </div>



            {/* Availability Info */}
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center">
                <svg className="w-5 h-5 text-blue-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-sm font-medium text-blue-800">
                    {locale === 'ar' ? `متبقي ${remainingTickets} تذكرة` : `${remainingTickets} tickets remaining`}
                  </p>
                  <p className="text-xs text-blue-600">
                    {locale === 'ar' ? `من أصل ${competition.maxTickets} تذكرة` : `out of ${competition.maxTickets} total tickets`}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Add to Cart Button */}
          <button
            onClick={handleAddToCart}
            disabled={isAddingToCart || !canPurchase}
            className="w-full bg-gray-600 hover:bg-gray-700 disabled:bg-gray-300 text-white font-semibold py-4 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center mb-3"
          >
            {isAddingToCart ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>{locale === 'ar' ? 'جاري الإضافة...' : 'Adding...'}</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.5 5M7 13l2.5 5m6-5v6a2 2 0 11-4 0v-6m4 0V9a2 2 0 10-4 0v4.01"/>
                </svg>
                <span>{locale === 'ar' ? 'أضف للسلة' : 'Add to Cart'}</span>
              </>
            )}
          </button>


        </>
      )}

      {/* Step 2: Confirmation */}
      {purchaseStep === 'confirm' && (
        <>
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              {locale === 'ar' ? 'تأكيد الشراء' : 'Confirm Purchase'}
            </h3>
            
            {/* Purchase Summary */}
            <div className="space-y-3 mb-6">
              <div className="flex justify-between">
                <span className="text-gray-600">{locale === 'ar' ? 'المسابقة:' : 'Competition:'}</span>
                <span className="font-medium">{getLocalizedText('title')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">{locale === 'ar' ? 'الجائزة:' : 'Prize:'}</span>
                <span className="font-medium">{getLocalizedText('prizeTitle')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">{locale === 'ar' ? 'عدد التذاكر:' : 'Number of tickets:'}</span>
                <span className="font-medium">{quantity}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">{locale === 'ar' ? 'سعر التذكرة:' : 'Price per ticket:'}</span>
                <span className="font-medium">{formatCurrency(competition.ticketPrice)}</span>
              </div>
              <div className="flex justify-between text-lg font-semibold border-t border-gray-200 pt-3">
                <span>{locale === 'ar' ? 'المجموع:' : 'Total Amount:'}</span>
                <span className="text-red-600">{formatCurrency(competition.ticketPrice * quantity)}</span>
              </div>
            </div>

            {/* Payment Method Info */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
              <div className="flex items-center">
                <svg className="w-5 h-5 text-green-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-sm font-medium text-green-800">
                    {locale === 'ar' ? 'دفع مباشر' : 'Direct Payment'}
                  </p>
                  <p className="text-xs text-green-600">
                    {locale === 'ar' ? 'سيتم خصم المبلغ مباشرة' : 'Amount will be charged directly'}
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3 rtl:space-x-reverse">
              <button
                onClick={handleBack}
                disabled={isProcessing}
                className="flex-1 bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 text-gray-700 font-medium py-3 px-4 rounded-lg transition-colors"
              >
                {locale === 'ar' ? 'رجوع' : 'Back'}
              </button>
              <button
                onClick={handlePurchase}
                disabled={isProcessing}
                className="flex-1 bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white font-semibold py-3 px-4 rounded-lg transition-colors"
              >
                {locale === 'ar' ? 'تأكيد الشراء' : 'Confirm Purchase'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Step 3: Processing */}
      {purchaseStep === 'processing' && (
        <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
          <div className="animate-spin w-12 h-12 border-4 border-red-200 border-t-red-600 rounded-full mx-auto mb-4"></div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {locale === 'ar' ? 'جاري معالجة الشراء...' : 'Processing Purchase...'}
          </h3>
          <p className="text-gray-600">
            {locale === 'ar' ? 'يرجى الانتظار، جاري إنشاء تذاكرك' : 'Please wait, creating your tickets'}
          </p>
        </div>
      )}

      {/* Step 4: Success */}
      {purchaseStep === 'success' && purchaseResult && (
        <div className="bg-white border border-green-200 rounded-lg p-6">
          {/* Success Header */}
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-green-800 mb-2">
              {locale === 'ar' ? 'تم الشراء بنجاح!' : 'Purchase Successful!'}
            </h3>
            <p className="text-green-600">
              {locale === 'ar' 
                ? `تم إنشاء ${purchaseResult.tickets.length} تذكرة بنجاح`
                : `Successfully created ${purchaseResult.tickets.length} tickets`
              }
            </p>
          </div>

          {/* Transaction Details */}
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <h4 className="font-medium text-gray-900 mb-3">
              {locale === 'ar' ? 'تفاصيل المعاملة' : 'Transaction Details'}
            </h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">{locale === 'ar' ? 'رقم المعاملة:' : 'Transaction ID:'}</span>
                <span className="font-mono text-gray-900">{purchaseResult.transaction.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">{locale === 'ar' ? 'المبلغ:' : 'Amount:'}</span>
                <span className="font-medium text-gray-900">{formatCurrency(purchaseResult.transaction.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">{locale === 'ar' ? 'التاريخ:' : 'Date:'}</span>
                <span className="text-gray-900">{new Date(purchaseResult.transaction.created_at).toLocaleString(locale)}</span>
              </div>
            </div>
          </div>

          {/* Ticket Numbers */}
          <div className="mb-6">
            <h4 className="font-medium text-gray-900 mb-3">
              {locale === 'ar' ? 'أرقام التذاكر' : 'Ticket Numbers'}
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {purchaseResult.tickets.map((ticket, index) => (
                <div key={ticket.id} className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center">
                  <div className="text-xs text-blue-600 mb-1">
                    {locale === 'ar' ? 'تذكرة' : 'Ticket'} #{index + 1}
                  </div>
                  <div className="font-mono font-semibold text-blue-800">
                    {ticket.ticket_number}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 rtl:space-x-reverse">
            <button
              onClick={handleViewTickets}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors"
            >
              {locale === 'ar' ? 'عرض تذاكري' : 'View My Tickets'}
            </button>
            <button
              onClick={handleBuyMore}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium py-3 px-4 rounded-lg transition-colors"
            >
              {locale === 'ar' ? 'شراء المزيد' : 'Buy More'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}