'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Layout from '@/components/Layout';

interface PurchaseSuccessPageProps {
  params: { locale: string };
}

function PurchaseSuccessContent({ locale }: { locale: string }) {
  const searchParams = useSearchParams();
  const [tickets, setTickets] = useState<string[]>([]);
  const [competitionTitle, setCompetitionTitle] = useState('');

  useEffect(() => {
    const ticketsParam = searchParams.get('tickets');
    const competitionParam = searchParams.get('competition');

    if (ticketsParam) {
      setTickets(ticketsParam.split(','));
    }
    if (competitionParam) {
      setCompetitionTitle(decodeURIComponent(competitionParam));
    }
  }, [searchParams]);

  return (
    <Layout locale={locale}>
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            {/* Success Header */}
            <div className="bg-green-50 px-6 py-8 text-center">
              <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-4">
                <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                </svg>
              </div>
              <h1 className="text-3xl font-bold text-green-800 mb-2">
                {locale === 'ar' ? 'تم الشراء بنجاح!' : 'Purchase Successful!'}
              </h1>
              <p className="text-green-600">
                {locale === 'ar' 
                  ? 'تم إنشاء تذاكرك بنجاح وهي جاهزة للاستخدام'
                  : 'Your tickets have been successfully created and are ready to use'
                }
              </p>
            </div>

            {/* Purchase Details */}
            <div className="px-6 py-8">
              {competitionTitle && (
                <div className="mb-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-2">
                    {locale === 'ar' ? 'تفاصيل المسابقة' : 'Competition Details'}
                  </h2>
                  <p className="text-gray-700 text-lg">{competitionTitle}</p>
                </div>
              )}

              {/* Ticket Numbers */}
              {tickets.length > 0 && (
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    {locale === 'ar' ? 'أرقام التذاكر' : 'Ticket Numbers'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {tickets.map((ticketNumber, index) => (
                      <div
                        key={index}
                        className="bg-gradient-to-r from-red-500 to-red-600 text-white p-4 rounded-lg text-center"
                      >
                        <div className="text-xs font-medium opacity-90 mb-1">
                          {locale === 'ar' ? 'رقم التذكرة' : 'Ticket #'}
                        </div>
                        <div className="text-lg font-bold font-mono">
                          {ticketNumber}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Next Steps */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
                <h3 className="text-lg font-semibold text-blue-800 mb-3">
                  {locale === 'ar' ? 'الخطوات التالية' : 'Next Steps'}
                </h3>
                <ul className="space-y-2 text-blue-700">
                  <li className="flex items-start">
                    <svg className="w-5 h-5 text-blue-500 mr-2 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                    {locale === 'ar' 
                      ? 'يمكنك عرض تذاكرك في صفحة الملف الشخصي'
                      : 'You can view your tickets in your profile page'
                    }
                  </li>
                  <li className="flex items-start">
                    <svg className="w-5 h-5 text-blue-500 mr-2 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                    {locale === 'ar' 
                      ? 'ستتلقى إشعاراً عند إجراء السحب'
                      : 'You will be notified when the draw takes place'
                    }
                  </li>
                  <li className="flex items-start">
                    <svg className="w-5 h-5 text-blue-500 mr-2 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                    {locale === 'ar' 
                      ? 'احتفظ بأرقام تذاكرك للمراجعة'
                      : 'Keep your ticket numbers for reference'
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
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-3 px-6 rounded-lg transition-colors duration-200 text-center"
                >
                  {locale === 'ar' ? 'تصفح المزيد' : 'Browse More'}
                </Link>
              </div>
            </div>
          </div>

          {/* Additional Information */}
          <div className="mt-8 text-center">
            <p className="text-sm text-gray-600">
              {locale === 'ar' 
                ? 'هل تحتاج مساعدة؟ تواصل معنا عبر صفحة الدعم'
                : 'Need help? Contact us through our support page'
              }
            </p>
            <Link
              href={'/' + locale + '/support'}
              className="text-red-600 hover:text-red-700 font-medium text-sm"
            >
              {locale === 'ar' ? 'الدعم الفني' : 'Support Center'}
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}

export default function PurchaseSuccessPage({ params: { locale } }: PurchaseSuccessPageProps) {
  return (
    <Suspense fallback={
      <Layout locale={locale}>
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">
              {locale === 'ar' ? 'جاري التحميل...' : 'Loading...'}
            </p>
          </div>
        </div>
      </Layout>
    }>
      <PurchaseSuccessContent locale={locale} />
    </Suspense>
  );
}
