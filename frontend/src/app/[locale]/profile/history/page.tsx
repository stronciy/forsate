'use client';

import { useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import Link from 'next/link';

interface TransactionItem {
  id: string;
  opportunity_id: string;
  opportunity_title: string;
  prize_title: string;
  ticket_price: number;
  quantity: number;
  ticket_numbers: string[];
  status: string;
}

interface Transaction {
  id: string;
  amount: number;
  status: string;
  payment_method: string;
  created_at: string;
  items: TransactionItem[];
}

export default function PurchaseHistoryPage() {
  const params = useParams();
  const locale = params.locale as string;
  const { user, isAuthenticated, isLoading, token, logout } = useAuth();
  const router = useRouter();
  
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalPurchases: 0,
    totalSpent: 0,
    opportunitiesParticipated: 0,
    prizesWon: 0,
    totalWinnings: 0,
  });

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/' + locale + '/login');
    }
  }, [isAuthenticated, isLoading, router, locale]);

  useEffect(() => {
    if (isAuthenticated && token) {
      fetchTransactions();
      fetchStats();
    }
  }, [isAuthenticated, token]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/users/transactions', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setTransactions(data.data.transactions || []);
      } else {
        if (response.status === 401) {
          console.log('Token invalid, logging out user');
          logout();
          router.push(`/${locale}/login?redirect=${encodeURIComponent(window.location.pathname)}`);
          return;
        }
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/users/stats', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStats(data.data.stats || {});
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return locale === 'ar' ? 'مكتمل' : 'Completed';
      case 'pending':
        return locale === 'ar' ? 'في الانتظار' : 'Pending';
      case 'failed':
        return locale === 'ar' ? 'فشل' : 'Failed';
      default:
        return status;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'JOD',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  if (isLoading || loading) {
    return (
      <Layout locale={locale}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-red-500"></div>
        </div>
      </Layout>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <Layout locale={locale}>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            {/* Header */}
            <div className="bg-red-500 px-6 py-4">
              <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-white">
                  {locale === 'ar' ? 'سجل المشتريات' : 'Purchase History'}
                </h1>
                <Link
                  href={'/' + locale + '/profile'}
                  className="text-white hover:text-red-200 transition-colors"
                >
                  {locale === 'ar' ? '← العودة للملف الشخصي' : '← Back to Profile'}
                </Link>
              </div>
            </div>

            {/* Stats */}
            <div className="p-6 border-b border-gray-200">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">{stats.totalPurchases}</div>
                  <div className="text-sm text-blue-800">
                    {locale === 'ar' ? 'إجمالي المشتريات' : 'Total Purchases'}
                  </div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">{formatCurrency(stats.totalSpent)}</div>
                  <div className="text-sm text-green-800">
                    {locale === 'ar' ? 'إجمالي المبلغ' : 'Total Spent'}
                  </div>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">{stats.opportunitiesParticipated}</div>
                  <div className="text-sm text-purple-800">
                    {locale === 'ar' ? 'الفرص المشاركة' : 'Opportunities Joined'}
                  </div>
                </div>
                <div className="bg-yellow-50 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-yellow-600">{stats.prizesWon}</div>
                  <div className="text-sm text-yellow-800">
                    {locale === 'ar' ? 'الجوائز المربوحة' : 'Prizes Won'}
                  </div>
                </div>
                <div className="bg-red-50 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-red-600">{formatCurrency(stats.totalWinnings)}</div>
                  <div className="text-sm text-red-800">
                    {locale === 'ar' ? 'إجمالي الأرباح' : 'Total Winnings'}
                  </div>
                </div>
              </div>
            </div>

            {/* Transactions */}
            <div className="p-6">
              {transactions.length === 0 ? (
                <div className="text-center py-12">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900">
                    {locale === 'ar' ? 'لا توجد مشتريات' : 'No purchases found'}
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {locale === 'ar' ? 'لم تقم بأي مشتريات بعد' : 'You haven\'t made any purchases yet'}
                  </p>
                  <div className="mt-6">
                    <Link
                      href={'/' + locale + '/opportunities'}
                      className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700"
                    >
                      {locale === 'ar' ? 'تصفح الفرص' : 'Browse Opportunities'}
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {transactions.map((transaction) => (
                    <div key={transaction.id} className="bg-gray-50 rounded-lg p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-4 rtl:space-x-reverse">
                          <span className={'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ' + getStatusColor(transaction.status)}>
                            {getStatusText(transaction.status)}
                          </span>
                          <span className="text-sm text-gray-500">
                            {new Date(transaction.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-semibold text-gray-900">
                            {formatCurrency(transaction.amount)}
                          </div>
                          <div className="text-sm text-gray-500">
                            {transaction.payment_method}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3">
                        {transaction.items.map((item, index) => (
                          <div key={index} className="bg-white rounded-lg p-4 border border-gray-200">
                            <div className="flex items-center justify-between">
                              <div>
                                <h4 className="font-medium text-gray-900">{item.opportunity_title}</h4>
                                <p className="text-sm text-gray-600">{item.prize_title}</p>
                                <div className="flex items-center space-x-4 rtl:space-x-reverse mt-2 text-sm text-gray-500">
                                  <span>
                                    {locale === 'ar' ? 'الكمية:' : 'Quantity:'} {item.quantity}
                                  </span>
                                  <span>
                                    {locale === 'ar' ? 'السعر:' : 'Price:'} {formatCurrency(item.ticket_price)}
                                  </span>
                                </div>
                              </div>
                              <Link
                                href={`/${locale}/opportunity/${item.opportunity_id}`}
                                className="text-red-600 hover:text-red-800 text-sm font-medium"
                              >
                                {locale === 'ar' ? 'عرض' : 'View'}
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
