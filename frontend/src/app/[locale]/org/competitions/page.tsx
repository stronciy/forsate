'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import TicketSalesModal from '@/components/TicketSalesModal';
import { Eye, Edit, Play, Pause, Download, Users, FileSpreadsheet, Settings, CheckCircle, Clock } from 'lucide-react';

interface Competition {
  id: string;
  title: string;
  description: string;
  prizeTitle: string;
  prizeValue: number;
  ticketPrice: number;
  maxTickets: number;
  soldTickets: number;
  minTickets: number;
  status: 'draft' | 'active' | 'completed' | 'cancelled' | 'under_draw' | 'live';
  startDate: string;
  endDate: string;
  drawDate: string;
  createdAt: string;
  remainingTickets: number;
  completionPercentage: number;
  // Winner information
  winningTicketNumber?: string;
  winnerName?: string;
  metadata?: {
    multilingual?: {
      title?: { ar: string; en: string };
      description?: { ar: string; en: string };
      prizeTitle?: { ar: string; en: string };
      prizeDescription?: { ar: string; en: string };
      termsConditions?: { ar: string; en: string };
    };
  };
}

export default function CompetitionsPage() {
  const params = useParams();
  const locale = params.locale as string;
  const router = useRouter();

  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<string | null>(null);
  const [selectedCompetitionTitle, setSelectedCompetitionTitle] = useState<string>('');


  // Safe currency formatting function
  const formatCurrency = (value: any): string => {
    const numValue = typeof value === 'number' ? value : parseFloat(value || '0');
    return isNaN(numValue) ? '0' : numValue.toLocaleString();
  };

  // Safe number formatting function
  const formatNumber = (value: any): string => {
    const numValue = typeof value === 'number' ? value : parseInt(value || '0');
    return isNaN(numValue) ? '0' : numValue.toString();
  };

  // Safe percentage formatting function
  const formatPercentage = (value: any): string => {
    const numValue = typeof value === 'number' ? value : parseFloat(value || '0');
    return isNaN(numValue) ? '0' : Math.round(numValue).toString();
  };

  useEffect(() => {
    // Check authentication on component mount
    const token = localStorage.getItem('orgToken');
    if (!token) {
      router.push('/' + locale + '/org/login');
      return;
    }
    loadCompetitions();
  }, [filter, currentPage, locale, router]);

  const getLocalizedText = (competition: Competition, field: 'title' | 'description' | 'prizeTitle') => {
    // Try to get multilingual version first
    if (competition.metadata?.multilingual?.[field]) {
    const multilingualField = competition.metadata.multilingual[field];
      if (multilingualField && multilingualField[locale as 'ar' | 'en']) {
        return multilingualField[locale as 'ar' | 'en'];
      }
    }
    // Fallback to original field
    return competition[field];
  };

  const handleActivateCompetition = async (competitionId: string) => {
    if (!confirm(locale === 'ar' ? 'هل أنت متأكد من تفعيل هذه المسابقة؟' : 'Are you sure you want to activate this competition?')) {
      return;
    }

    try {
      const token = localStorage.getItem('orgToken');
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + `/org/competitions/${competitionId}/activate`, {
        method: 'PATCH',
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      if (response.ok) {
        alert(locale === 'ar' ? 'تم تفعيل المسابقة بنجاح!' : 'Competition activated successfully!');
        loadCompetitions();
      } else {
        const error = await response.json();
        alert(error.error || (locale === 'ar' ? 'فشل في تفعيل المسابقة' : 'Failed to activate competition'));
      }
    } catch (error) {
      console.error('Error activating competition:', error);
      alert(locale === 'ar' ? 'حدث خطأ أثناء تفعيل المسابقة' : 'Error activating competition');
    }
  };



  const handleSetUnderDraw = async (competitionId: string) => {
    if (!confirm(locale === 'ar' ? 'هل أنت متأكد من تحويل المسابقة إلى حالة انتظار السحب؟' : 'Are you sure you want to set this competition under draw?')) {
      return;
    }

    try {
      const token = localStorage.getItem('orgToken');
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + `/competition-status/${competitionId}/under-draw`, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        alert(locale === 'ar' ? 'تم تحويل المسابقة إلى حالة انتظار السحب بنجاح!' : 'Competition set under draw successfully!');
        loadCompetitions();
      } else {
        const error = await response.json();
        alert(error.error || (locale === 'ar' ? 'فشل في تحويل المسابقة إلى حالة انتظار السحب' : 'Failed to set competition under draw'));
      }
    } catch (error) {
      console.error('Error setting competition under draw:', error);
      alert(locale === 'ar' ? 'حدث خطأ أثناء تحويل المسابقة إلى حالة انتظار السحب' : 'Error setting competition under draw');
    }
  };

  const handleSetLive = async (competitionId: string) => {
    if (!confirm(locale === 'ar' ? 'هل أنت متأكد من بدء البث المباشر للمسابقة؟' : 'Are you sure you want to start live stream for this competition?')) {
      return;
    }

    try {
      const token = localStorage.getItem('orgToken');
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + `/competition-status/${competitionId}/live`, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        alert(locale === 'ar' ? 'تم بدء البث المباشر للمسابقة بنجاح!' : 'Competition live stream started successfully!');
        loadCompetitions();
      } else {
        const error = await response.json();
        alert(error.error || (locale === 'ar' ? 'فشل في بدء البث المباشر للمسابقة' : 'Failed to start competition live stream'));
      }
    } catch (error) {
      console.error('Error starting competition live stream:', error);
      alert(locale === 'ar' ? 'حدث خطأ أثناء بدء البث المباشر للمسابقة' : 'Error starting competition live stream');
    }
  };

  const handleExportExcel = async (competitionId: string) => {
    try {
      const token = localStorage.getItem('orgToken');
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + `/org/competitions/ticket-sales/export?competitionId=${competitionId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `ticket-sales-${competitionId}.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        const errorData = await response.json();
        setError(errorData.message || (locale === 'ar' ? 'فشل في تصدير البيانات' : 'Failed to export data'));
      }
    } catch (error) {
      console.error('Error exporting Excel:', error);
      setError(locale === 'ar' ? 'حدث خطأ أثناء تصدير البيانات' : 'An error occurred while exporting data');
    }
  };

  const handleViewTickets = (competitionId: string, competitionTitle: string) => {
    setSelectedCompetitionId(competitionId);
    setSelectedCompetitionTitle(competitionTitle);
  };

  const handleCloseModal = () => {
    setSelectedCompetitionId(null);
    setSelectedCompetitionTitle('');
  };





  const loadCompetitions = async () => {
    try {
      const token = localStorage.getItem('orgToken');
      if (!token) {
        router.push('/' + locale + '/org/login');
        return;
      }

      setLoading(true);
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '10',
        ...(filter !== 'all' && { status: filter })
      });

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/org/competitions?${params}`, {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      if (response.ok) {
        const data = await response.json();
        const rawCompetitions = data.data.competitions || data.data.opportunities || [];

        // Transform data to ensure proper number types
        const transformedCompetitions = rawCompetitions.map((competition: any) => ({
          ...competition,
          prizeValue: typeof competition.prizeValue === 'number' ? competition.prizeValue : parseFloat(competition.prizeValue) || 0,
          ticketPrice: typeof competition.ticketPrice === 'number' ? competition.ticketPrice : parseFloat(competition.ticketPrice) || 0,
          maxTickets: typeof competition.maxTickets === 'number' ? competition.maxTickets : parseInt(competition.maxTickets) || 0,
          soldTickets: typeof competition.soldTickets === 'number' ? competition.soldTickets : parseInt(competition.soldTickets) || 0,
          minTickets: typeof competition.minTickets === 'number' ? competition.minTickets : parseInt(competition.minTickets) || 0,
          remainingTickets: typeof competition.remainingTickets === 'number' ? competition.remainingTickets : parseInt(competition.remainingTickets) || 0,
          completionPercentage: typeof competition.completionPercentage === 'number' ? competition.completionPercentage : parseFloat(competition.completionPercentage) || 0,
        }));

        setCompetitions(transformedCompetitions);
        setTotalPages(data.data.pagination?.totalPages || 1);
      } else if (response.status === 401) {
        // Token expired or invalid, redirect to login
        localStorage.removeItem('orgToken');
        router.push('/' + locale + '/org/login');
        return;
      } else {
        setError('Failed to load competitions');
      }
    } catch (error) {
      console.error('Load competitions error:', error);
      if (error instanceof Error && error.message === 'Failed to fetch') {
        setError(locale === 'ar' ? 'خطأ في الاتصال بالخادم' : 'Connection error - please check if you are logged in');
      } else {
        setError(locale === 'ar' ? 'خطأ في تحميل البيانات' : 'Failed to load data');
      }
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'under_draw': return 'bg-orange-100 text-orange-800';
      case 'live': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    const statusMap = {
      active: locale === 'ar' ? 'نشط' : 'Active',
      completed: locale === 'ar' ? 'مكتمل' : 'Completed',
      draft: locale === 'ar' ? 'مسودة' : 'Draft',
      cancelled: locale === 'ar' ? 'ملغي' : 'Cancelled',
      under_draw: locale === 'ar' ? 'انتظار السحب' : 'Under Draw',
      live: locale === 'ar' ? 'بث مباشر' : 'Live'
    };
    return statusMap[status as keyof typeof statusMap] || status;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(locale === 'ar' ? 'ar-JO' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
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

  return (
    <div className="min-h-screen bg-gray-50 relative">
      {/* Language Switcher */}
      <div className="absolute top-4 right-4 z-10">
        <Link
          href={`/${locale === 'ar' ? 'en' : 'ar'}/org/competitions`}
          className="flex items-center space-x-1 rtl:space-x-reverse bg-white/80 backdrop-blur-sm hover:bg-white/90 text-gray-700 hover:text-blue-600 px-3 py-2 rounded-lg shadow-sm transition-all duration-200 border border-white/20"
        >
          <span className="text-sm">🌐</span>
          <span className="font-medium text-xs">
            {locale === 'ar' ? 'EN' : 'عر'}
          </span>
        </Link>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {locale === 'ar' ? 'إدارة المسابقات' : 'Opportunity Management'}
              </h1>
              <p className="text-gray-600 mt-2">
                {locale === 'ar' 
                  ? 'عرض وإدارة جميع مسابقاتك'
                  : 'View and manage all your competitions'
                }
              </p>
            </div>
            <div className="flex space-x-4 rtl:space-x-reverse">
              <Link
                href={'/' + locale + '/org/dashboard'}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                {locale === 'ar' ? '← لوحة التحكم' : '← Dashboard'}
              </Link>
              <Link
                href={'/' + locale + '/org/competitions/create'}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                {locale === 'ar' ? '+ مسابقة جديدة' : '+ New Opportunity'}
              </Link>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex flex-wrap gap-2">
            {['all', 'draft', 'active', 'completed', 'cancelled'].map((status) => (
              <button
                key={status}
                onClick={() => {
                  setFilter(status);
                  setCurrentPage(1);
                }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filter === status
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {status === 'all' 
                  ? (locale === 'ar' ? 'الكل' : 'All')
                  : getStatusText(status)
                }
              </button>
            ))}
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Opportunities List */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {competitions.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🎯</div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {locale === 'ar' ? 'لا توجد مسابقات' : 'No Competitions Found'}
              </h3>
              <p className="text-gray-600 mb-4">
                {locale === 'ar' 
                  ? 'لم يتم العثور على مسابقات بالفلتر المحدد'
                  : 'No competitions found with the selected filter'
                }
              </p>
              <Link
                href={'/' + locale + '/org/competitions/create'}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                {locale === 'ar' ? '+ إنشاء مسابقة جديدة' : '+ Create New Opportunity'}
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {locale === 'ar' ? 'المسابقة' : 'Opportunity'}
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {locale === 'ar' ? 'الجائزة' : 'Prize'}
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {locale === 'ar' ? 'التذاكر' : 'Tickets'}
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {locale === 'ar' ? 'الحالة' : 'Status'}
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {locale === 'ar' ? 'التواريخ' : 'Dates'}
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {locale === 'ar' ? 'الإجراءات' : 'Actions'}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {competitions.map((competition) => (
                    <tr key={competition.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {getLocalizedText(competition, 'title')}
                          </div>
                          <div className="text-sm text-gray-500 truncate max-w-xs">
                            {getLocalizedText(competition, 'description')}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {getLocalizedText(competition, 'prizeTitle')}
                          </div>
                          <div className="text-sm text-gray-500">
                            {formatCurrency(competition.prizeValue)} {locale === 'ar' ? 'د.أ' : 'JOD'}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {formatNumber(competition.soldTickets)} / {formatNumber(competition.maxTickets)}
                          </div>
                          <div className="text-sm text-gray-500">
                            {formatPercentage(competition.completionPercentage)}% {locale === 'ar' ? 'مكتمل' : 'complete'}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(competition.status)}`}>
                          {getStatusText(competition.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div>
                          <div>{locale === 'ar' ? 'البداية:' : 'Start:'} {formatDate(competition.startDate)}</div>
                          <div>{locale === 'ar' ? 'السحب:' : 'Draw:'} {formatDate(competition.drawDate)}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2 rtl:space-x-reverse items-center">
                          <Link
                            href={`/${locale}/org/competitions/${competition.id}`}
                            className="p-2 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors"
                            title={locale === 'ar' ? 'عرض تفاصيل المسابقة' : 'View competition details'}
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <button
                            onClick={() => handleViewTickets(competition.id, getLocalizedText(competition, 'title'))}
                            className="p-2 text-purple-600 hover:text-purple-900 hover:bg-purple-50 rounded-lg transition-colors"
                            title={locale === 'ar' ? 'عرض التذاكر المباعة' : 'View sold tickets'}
                          >
                            <Users className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleExportExcel(competition.id)}
                            className="p-2 text-green-600 hover:text-green-900 hover:bg-green-50 rounded-lg transition-colors"
                            title={locale === 'ar' ? 'تصدير بيانات التذاكر إلى Excel' : 'Export ticket data to Excel'}
                          >
                            <FileSpreadsheet className="w-4 h-4" />
                          </button>
                          {competition.status === 'draft' && (
                            <>
                              <Link
                                href={`/${locale}/org/competitions/${competition.id}/edit`}
                                className="p-2 text-orange-600 hover:text-orange-900 hover:bg-orange-50 rounded-lg transition-colors"
                                title={locale === 'ar' ? 'تحرير المسابقة' : 'Edit competition'}
                              >
                                <Edit className="w-4 h-4" />
                              </Link>
                              <button
                                onClick={() => handleActivateCompetition(competition.id)}
                                className="p-2 text-emerald-600 hover:text-emerald-900 hover:bg-emerald-50 rounded-lg transition-colors"
                                title={locale === 'ar' ? 'تفعيل المسابقة' : 'Activate competition'}
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          {competition.status === 'active' && (
                            <>
                              <button
                                onClick={() => handleSetUnderDraw(competition.id)}
                                className="p-2 text-yellow-600 hover:text-yellow-900 hover:bg-yellow-50 rounded-lg transition-colors"
                                title={locale === 'ar' ? 'تحويل إلى حالة انتظار السحب' : 'Set Under Draw'}
                              >
                                <Clock className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          {competition.status === 'under_draw' && (
                            <>
                              <button
                                onClick={() => handleSetLive(competition.id)}
                                className="p-2 text-red-600 hover:text-red-900 hover:bg-red-50 rounded-lg transition-colors"
                                title={locale === 'ar' ? 'بدء البث المباشر' : 'Start Live Stream'}
                              >
                                <Play className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          {competition.status === 'live' && (
                            <>
                              <span className="text-red-500 font-medium">
                                🔴 {locale === 'ar' ? 'بث مباشر' : 'Live Stream'}
                              </span>
                            </>
                          )}

                          
                          {competition.status === 'completed' && (
                            <div className="text-green-600">
                              <div className="font-medium">
                                {locale === 'ar' ? '🏆 مكتمل' : '🏆 Completed'}
                              </div>
                              {competition.winningTicketNumber && competition.winnerName && (
                                <div className="text-xs text-gray-600 mt-1">
                                  <div>
                                    {locale === 'ar' ? 'التذكرة الفائزة:' : 'Winning ticket:'}
                                    <span className="font-mono ml-1">{competition.winningTicketNumber}</span>
                                  </div>
                                  <div>
                                    {locale === 'ar' ? 'الفائز:' : 'Winner:'}
                                    <span className="font-medium ml-1">{competition.winnerName}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                          {competition.status === 'cancelled' && (
                            <span className="text-red-500">
                              {locale === 'ar' ? 'ملغى' : 'Cancelled'}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center mt-6">
            <div className="flex space-x-2 rtl:space-x-reverse">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {locale === 'ar' ? 'السابق' : 'Previous'}
              </button>
              
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`px-3 py-2 text-sm font-medium rounded-md ${
                    currentPage === page
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {page}
                </button>
              ))}
              
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {locale === 'ar' ? 'التالي' : 'Next'}
              </button>
            </div>
          </div>
        )}


      </div>

      {/* Ticket Sales Modal */}
      <TicketSalesModal
        isOpen={selectedCompetitionId !== null}
        onClose={handleCloseModal}
        competitionId={selectedCompetitionId || ''}
        competitionTitle={selectedCompetitionTitle}
        locale={locale}
      />
    </div>
  );
}
