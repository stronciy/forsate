'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import Link from 'next/link';

interface OrderDetails {
  id: string;
  amount: number;
  status: string;
  payment_method: string;
  created_at: string;
  items: Array<{
    id: string;
    opportunity_id: string;
  opportunity_title: string;
    prize_title: string;
    ticket_price: number;
    quantity: number;
    ticket_numbers: string;
    status: string;
  }>;
}

export default function OrderSuccessPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const locale = params.locale as string;
  const orderId = searchParams.get('orderId');
  
  const { user, isAuthenticated, token } = useAuth();
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (orderId && isAuthenticated && token) {
      fetchOrderDetails();
    } else if (!orderId) {
      setError(locale === 'ar' ? 'معرف الطلب مفقود' : 'Order ID is missing');
      setLoading(false);
    }
  }, [orderId, isAuthenticated, token]);

  const fetchOrderDetails = async () => {
    try {
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/orders/${orderId}', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setOrder(data.data.order);
      } else {
        setError(locale === 'ar' ? 'فشل في تحميل تفاصيل الطلب' : 'Failed to load order details');
      }
    } catch (error) {
      console.error('Error fetching order details:', error);
      setError(locale === 'ar' ? 'حدث خطأ في تحميل الطلب' : 'Error loading order');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'JOD',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(locale === 'ar' ? 'ar-JO' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <Layout locale={locale}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-red-500"></div>
        </div>
      </Layout>
    );
  }

  if (error || !order) {
    return (
      <Layout locale={locale}>
        <div className="min-h-screen bg-gray-50 py-8">
          <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-white rounded-lg shadow-lg p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"/>
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                {locale === 'ar' ? 'خطأ' : 'Error'}
              </h1>
              <p className="text-gray-600 mb-6">
                {error || (locale === 'ar' ? 'لم يتم العثور على الطلب' : 'Order not found')}
              </p>
              <Link
                href={'/' + locale + ''}
                className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-red-600 hover:bg-red-700"
              >
                {locale === 'ar' ? 'العودة للصفحة الرئيسية' : 'Back to Homepage'}
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout locale={locale}>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            {/* Success Header */}
            <div className="bg-green-500 px-6 py-8 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-white rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/>
                </svg>
              </div>
              <h1 className="text-3xl font-bold text-white mb-2">
                {locale === 'ar' ? 'تم إنشاء الطلب بنجاح!' : 'Order Successful!'}
              </h1>
              <p className="text-green-100">
                {locale === 'ar' ? 'شكراً لك! تم تأكيد طلبك وشراء التذاكر.' : 'Thank you! Your order has been confirmed and tickets purchased.'}
              </p>
            </div>

            <div className="p-6">
              {/* Order Information */}
              <div className="mb-8">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  {locale === 'ar' ? 'معلومات الطلب' : 'Order Information'}
                </h2>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <span className="text-sm text-gray-600">{locale === 'ar' ? 'رقم الطلب:' : 'Order ID:'}</span>
                      <p className="font-mono text-sm">{order.id}</p>
                    </div>
                    <div>
                      <span className="text-sm text-gray-600">{locale === 'ar' ? 'تاريخ الطلب:' : 'Order Date:'}</span>
                      <p className="text-sm">{formatDate(order.created_at)}</p>
                    </div>
                    <div>
                      <span className="text-sm text-gray-600">{locale === 'ar' ? 'المبلغ الإجمالي:' : 'Total Amount:'}</span>
                      <p className="text-lg font-semibold text-red-600">{formatCurrency(order.amount)}</p>
                    </div>
                    <div>
                      <span className="text-sm text-gray-600">{locale === 'ar' ? 'حالة الطلب:' : 'Order Status:'}</span>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        {order.status === 'completed' 
                          ? (locale === 'ar' ? 'مكتمل' : 'Completed')
                          : order.status
                        }
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Purchased Tickets */}
              <div className="mb-8">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  {locale === 'ar' ? 'التذاكر المشتراة' : 'Purchased Tickets'}
                </h2>
                <div className="space-y-4">
                  {order.items.map((item, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h3 className="font-medium text-gray-900">{item.opportunity_title}</h3>
                          <p className="text-sm text-gray-600">{item.prize_title}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-red-600">
                            {formatCurrency(item.ticket_price * item.quantity)}
                          </p>
                          <p className="text-sm text-gray-500">
                            {item.quantity} {locale === 'ar' ? 'تذكرة' : 'ticket(s)'}
                          </p>
                        </div>
                      </div>
                      
                      {/* Ticket Numbers */}
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">
                          {locale === 'ar' ? 'أرقام التذاكر:' : 'Ticket Numbers:'}
                        </h4>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                          {JSON.parse(item.ticket_numbers).map((ticketNumber: string, ticketIndex: number) => (
                            <div key={ticketIndex} className="bg-blue-50 border border-blue-200 rounded px-3 py-1 text-center">
                              <span className="text-sm font-mono text-blue-800">{ticketNumber}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Next Steps */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
                <h3 className="text-lg font-semibold text-blue-900 mb-3">
                  {locale === 'ar' ? 'الخطوات التالية' : 'What\'s Next?'}
                </h3>
                <ul className="space-y-2 text-blue-800">
                  <li className="flex items-start">
                    <span className="mr-2 rtl:mr-0 rtl:ml-2"></span>
                    {locale === 'ar' 
                      ? 'ستتلقى رسالة تأكيد عبر البريد الإلكتروني مع تفاصيل تذاكرك'
                      : 'You will receive a confirmation email with your ticket details'
                    }
                  </li>
                  <li className="flex items-start">
                    <span className="mr-2 rtl:mr-0 rtl:ml-2"></span>
                    {locale === 'ar' 
                      ? 'يمكنك متابعة حالة تذاكرك في صفحة "تذاكري"'
                      : 'You can track your tickets in the "My Tickets" section'
                    }
                  </li>
                  <li className="flex items-start">
                    <span className="mr-2 rtl:mr-0 rtl:ml-2"></span>
                    {locale === 'ar' 
                      ? 'سيتم إجراء السحب في التاريخ المحدد وإعلان النتائج'
                      : 'The draw will be conducted on the scheduled date and results announced'
                    }
                  </li>
                </ul>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  href={'/' + locale + '/profile/tickets'}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 text-center"
                >
                  {locale === 'ar' ? 'عرض تذاكري' : 'View My Tickets'}
                </Link>
                <Link
                  href={'/' + locale + '/opportunities'}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-6 rounded-lg transition-colors duration-200 text-center"
                >
                  {locale === 'ar' ? 'تصفح المزيد من الفرص' : 'Browse More Opportunities'}
                </Link>
                <Link
                  href={'/' + locale + ''}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-6 rounded-lg transition-colors duration-200 text-center"
                >
                  {locale === 'ar' ? 'العودة للصفحة الرئيسية' : 'Back to Homepage'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
