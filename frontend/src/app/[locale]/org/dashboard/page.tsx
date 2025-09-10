'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import OrganizationLogo from '@/components/OrganizationLogo';

interface OrgUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  organization: {
    id: string;
    name: string;
    legalName: string;
    logoUrl?: string;
  };
}

export default function OrgDashboardPage() {
  const params = useParams();
  const locale = params.locale as string;
  const [user, setUser] = useState<OrgUser | null>(null);
  const [stats, setStats] = useState({
    activeCompetitions: 0,
    totalTicketsSold: 0,
    totalRevenue: 0,
    totalParticipants: 0
  });
  const [recentCompetitions, setRecentCompetitions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('orgToken');
      const userData = localStorage.getItem('orgUser');

      if (!token || !userData) {
        router.push('/' + locale + '/org/login');
        return;
      }

      // Verify token with server
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/org/auth/me', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.data.user);

        // Load opportunity statistics and recent competitions
        await loadStats(token);
        await loadRecentCompetitions(token);
      } else {
        // Token invalid, redirect to login
        localStorage.removeItem('orgToken');
        localStorage.removeItem('orgRefreshToken');
        localStorage.removeItem('orgUser');
        router.push('/' + locale + '/org/login');
      }
    } catch (error) {
      console.error('Auth check error:', error);
      router.push('/' + locale + '/org/login');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async (token: string) => {
    try {
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/org/competitions/stats', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      if (response.ok) {
        const data = await response.json();
        // Map API response to frontend state
        setStats({
          activeCompetitions: data.data.activeCompetitions || 0,
          totalTicketsSold: data.data.totalTicketsSold || 0,
          totalRevenue: data.data.totalRevenue || 0,
          totalParticipants: data.data.totalParticipants || 0
        });
      }
    } catch (error) {
      console.error('Load stats error:', error);
    }
  };

  const loadRecentCompetitions = async (token: string) => {
    try {
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/org/competitions?limit=3&sortBy=created_at&sortOrder=desc', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setRecentCompetitions(data.data.competitions || []);
      }
    } catch (error) {
      console.error('Load recent opportunities error:', error);
    }
  };

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem('orgToken');
      
      if (token) {
        await fetch(process.env.NEXT_PUBLIC_API_URL + '/org/auth/logout', {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + token,
          },
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('orgToken');
      localStorage.removeItem('orgRefreshToken');
      localStorage.removeItem('orgUser');
      window.location.href = `${window.location.origin}/en`;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">
            {locale === 'ar' ? 'جاري التحميل...' : 'Loading...'}
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect to login
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4 rtl:space-x-reverse">
              <OrganizationLogo
                logoUrl={user.organization.logoUrl}
                organizationName={user.organization.name}
                size="md"
              />
              <div>
                <h1 className="text-lg font-semibold text-gray-900">
                  {user.organization.name}
                </h1>
                <p className="text-sm text-gray-500">
                  {user.organization.legalName}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4 rtl:space-x-reverse">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-xs text-gray-500">
                  {user.role === 'admin'
                    ? (locale === 'ar' ? 'مدير' : 'Admin')
                    : (locale === 'ar' ? 'مشرف' : 'Manager')
                  }
                </p>
              </div>

              {/* Language Switcher */}
              <a
                href={'/' + (locale === 'ar' ? 'en' : 'ar') + '/org/dashboard'}
                className="flex items-center space-x-1 rtl:space-x-reverse bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-2 rounded-lg text-sm transition-colors"
              >
                <span className="text-sm">🌐</span>
                <span className="font-medium text-xs">
                  {locale === 'ar' ? 'EN' : 'عر'}
                </span>
              </a>

              <button
                onClick={handleLogout}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
              >
                {locale === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            {locale === 'ar'
              ? `مرحباً، ${user.firstName}!`
              : `Welcome, ${user.firstName}!`
            }
          </h2>
          <p className="text-gray-600">
            {locale === 'ar'
              ? `مرحباً بك في لوحة تحكم ${user.organization.name}. يمكنك من هنا إدارة المسابقات والجوائز.`
              : `Welcome to ${user.organization.name} control panel. From here you can manage competitions and prizes.`
            }
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <span className="text-2xl">🎯</span>
              </div>
              <div className="mr-4">
                <p className="text-sm text-gray-600">
                  {locale === 'ar' ? 'المسابقات النشطة' : 'Active Competitions'}
                </p>
                <p className="text-2xl font-bold text-gray-900">{stats.activeCompetitions}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <span className="text-2xl">🎫</span>
              </div>
              <div className="mr-4">
                <p className="text-sm text-gray-600">
                  {locale === 'ar' ? 'التذاكر المباعة' : 'Tickets Sold'}
                </p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalTicketsSold.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <span className="text-2xl">💰</span>
              </div>
              <div className="mr-4">
                <p className="text-sm text-gray-600">
                  {locale === 'ar' ? 'إجمالي الإيرادات' : 'Total Revenue'}
                </p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.totalRevenue.toLocaleString()} {locale === 'ar' ? 'د.أ' : 'JOD'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <span className="text-2xl">👥</span>
              </div>
              <div className="mr-4">
                <p className="text-sm text-gray-600">
                  {locale === 'ar' ? 'المشاركون' : 'Participants'}
                </p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalParticipants.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {locale === 'ar' ? 'الإجراءات السريعة' : 'Quick Actions'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              href={'/' + locale + '/org/competitions/create'}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-right block"
            >
              <div className="flex items-center">
                <span className="text-2xl ml-3">➕</span>
                <div>
                  <p className="font-medium text-gray-900">
                    {locale === 'ar' ? 'إنشاء مسابقة جديدة' : 'Create New Competition'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {locale === 'ar' ? 'أضف مسابقة جديدة بجوائز مثيرة' : 'Add a new competition with exciting prizes'}
                  </p>
                </div>
              </div>
            </Link>

            <Link
              href={'/' + locale + '/org/competitions'}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-right block"
            >
              <div className="flex items-center">
                <span className="text-2xl ml-3">📊</span>
                <div>
                  <p className="font-medium text-gray-900">
                    {locale === 'ar' ? 'إدارة المسابقات' : 'Manage Competitions'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {locale === 'ar' ? 'عرض وإدارة جميع المسابقات' : 'View and manage all competitions'}
                  </p>
                </div>
              </div>
            </Link>

            <Link
              href={'/' + locale + '/org/settings'}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-right block"
            >
              <div className="flex items-center">
                <span className="text-2xl ml-3">⚙️</span>
                <div>
                  <p className="font-medium text-gray-900">
                    {locale === 'ar' ? 'إعدادات المنظمة' : 'Organization Settings'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {locale === 'ar' ? 'إدارة معلومات المنظمة' : 'Manage organization information'}
                  </p>
                </div>
              </div>
            </Link>

            <Link
              href={'/' + locale + '/org/ticket-sales'}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-right block"
            >
              <div className="flex items-center">
                <span className="text-2xl ml-3">🎫</span>
                <div>
                  <p className="font-medium text-gray-900">
                    {locale === 'ar' ? 'مبيعات التذاكر' : 'Ticket Sales'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {locale === 'ar' ? 'عرض العملاء الذين اشتروا تذاكر' : 'View customers who purchased tickets'}
                  </p>
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {locale === 'ar' ? 'النشاط الأخير' : 'Recent Activity'}
          </h3>
          <div className="space-y-4">
            {recentCompetitions.length > 0 ? (
              recentCompetitions.map((competition, index) => (
                <div key={competition.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center">
                    <span className="text-2xl ml-3">🎯</span>
                    <div>
                      <p className="font-medium text-gray-900">
                        {locale === 'ar' ? 'تم إنشاء مسابقة جديدة' : 'New competition created'}
                      </p>
                      <p className="text-sm text-gray-500">
                        {String(locale === 'ar' ? competition.titleAr || competition.title : competition.title || '')}
                      </p>
                      <div className="flex items-center space-x-4 rtl:space-x-reverse mt-1">
                        <span className="text-xs text-blue-600">
                          {locale === 'ar' ? 'السعر:' : 'Price:'} {competition.ticketPrice} {locale === 'ar' ? 'د.أ' : 'JOD'}
                        </span>
                        <span className="text-xs text-green-600">
                          {locale === 'ar' ? 'مباع:' : 'Sold:'} {competition.soldTickets}/{competition.maxTickets}
                        </span>
                        <span className="text-xs text-purple-600">
                          {locale === 'ar' ? 'الحالة:' : 'Status:'} {
                            competition.status === 'active'
                              ? (locale === 'ar' ? 'نشط' : 'Active')
                              : competition.status === 'draft'
                              ? (locale === 'ar' ? 'مسودة' : 'Draft')
                              : competition.status
                          }
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="text-sm text-gray-500">
                    {new Date(competition.createdAt).toLocaleDateString(locale === 'ar' ? 'ar-JO' : 'en-US')}
                  </span>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <span className="text-4xl mb-4 block">🎯</span>
                <p className="text-gray-500 mb-2">
                  {locale === 'ar' ? 'لا توجد مسابقات حتى الآن' : 'No competitions yet'}
                </p>
                <p className="text-sm text-gray-400">
                  {locale === 'ar' ? 'ابدأ بإنشاء مسابقة جديدة' : 'Start by creating a new competition'}
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
