'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import TicketDetailsModal from '@/components/TicketDetailsModal';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  avatarUrl?: string;
}

interface Competition {
  id: string;
  title: string;
  titleAr: string;
  ticketPrice: number;
}

interface TicketSale {
  ticketId: string;
  ticketNumber: string;
  purchasePrice: number;
  purchasedAt: string;
  ticketStatus: string;
  user: User;
  competition: Competition;
}

interface Pagination {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

interface Analytics {
  ticketsSold: number;
  totalRevenue: number;
  uniqueCustomers: number;
  refundedTickets: number;
  refundedAmount: number;
}

export default function TicketSalesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  const router = useRouter();
  
  const [ticketSales, setTicketSales] = useState<TicketSale[]>([]);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [pagination, setPagination] = useState<Pagination>({
    currentPage: 1,
    totalPages: 1,
    totalCount: 0,
    hasNextPage: false,
    hasPrevPage: false
  });
  
  // Filters
  const [selectedCompetition, setSelectedCompetition] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  // Modal state
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    if (!loading) {
      loadTicketSales();
    }
  }, [selectedCompetition, debouncedSearchTerm, currentPage, itemsPerPage]);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('orgToken');
      if (!token) {
        router.push('/' + locale + '/org/login');
        return;
      }

      // Load competitions for filter
      await loadCompetitions(token);
      // Load ticket sales
      await loadTicketSales(token);
    } catch (error) {
      console.error('Auth check error:', error);
      router.push('/' + locale + '/org/login');
    } finally {
      setLoading(false);
    }
  };

  const loadCompetitions = async (token?: string) => {
    try {
      const authToken = token || localStorage.getItem('orgToken');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/org/competitions?limit=100`, {
        headers: {
          'Authorization': 'Bearer ' + authToken,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setCompetitions(data.data.competitions || []);
      }
    } catch (error) {
      console.error('Load competitions error:', error);
    }
  };

  const loadTicketSales = async (token?: string) => {
    try {
      const authToken = token || localStorage.getItem('orgToken');
      
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        sortBy: 'purchased_at',
        sortOrder: 'desc',
        includeAnalytics: 'true'
      });

      if (selectedCompetition) {
        params.append('competitionId', selectedCompetition);
      }

      if (debouncedSearchTerm) {
        params.append('search', debouncedSearchTerm);
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/org/competitions/ticket-sales?${params}`, {
        headers: {
          'Authorization': 'Bearer ' + authToken,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setTicketSales(data.data.ticketSales || []);
        setAnalytics(data.data.analytics);
        setPagination(data.data.pagination);
      }
    } catch (error) {
      console.error('Load ticket sales error:', error);
    }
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

  const formatAge = (dateOfBirth: string) => {
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    return age;
  };

  const handleTicketClick = (ticketId: string) => {
    setSelectedTicketId(ticketId);
    setIsTicketModalOpen(true);
  };

  const handleCloseTicketModal = () => {
    setIsTicketModalOpen(false);
    setSelectedTicketId(null);
  };

  const handleExportToExcel = async () => {
    if (!selectedCompetition) return;

    setExporting(true);
    try {
      const token = localStorage.getItem('orgToken');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/org/competitions/ticket-sales/export?competitionId=${selectedCompetition}`, {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;

        // Get filename from response headers or create default
        const contentDisposition = response.headers.get('content-disposition');
        const filename = contentDisposition
          ? contentDisposition.split('filename=')[1]?.replace(/"/g, '')
          : 'ticket_sales_' + new Date().toISOString().split('T')[0] + '.xlsx';

        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        throw new Error('Export failed');
      }
    } catch (error) {
      console.error('Export error:', error);
      alert(locale === 'ar' ? 'فشل في تصدير البيانات' : 'Failed to export data');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">
            {locale === 'ar' ? 'جاري التحميل...' : 'Loading...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {locale === 'ar' ? 'مبيعات التذاكر' : 'Ticket Sales'}
              </h1>
              <p className="text-gray-600 mt-1">
                {locale === 'ar' 
                  ? 'عرض جميع العملاء الذين اشتروا تذاكر' 
                  : 'View all customers who purchased tickets'
                }
              </p>
            </div>
            <button
              onClick={() => router.push('/' + locale + '/org/dashboard')}
              className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg transition-colors"
            >
              {locale === 'ar' ? 'العودة للوحة التحكم' : 'Back to Dashboard'}
            </button>
          </div>
        </div>
      </div>

      {/* Analytics Dashboard */}
      {analytics && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
            {/* Tickets Sold */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className={'flex items-center ' + (locale === 'ar' ? 'flex-row-reverse' : '')}>
                <div className="p-2 bg-blue-100 rounded-lg">
                  <span className="text-2xl">🎫</span>
                </div>
                <div className={(locale === 'ar' ? 'mr-4 text-right' : 'ml-4') + ' flex-1'}>
                  <p className="text-sm text-gray-600">
                    {locale === 'ar' ? 'التذاكر المباعة' : 'Tickets Sold'}
                  </p>
                  <p className="text-2xl font-bold text-gray-900">{analytics.ticketsSold}</p>
                </div>
              </div>
            </div>

            {/* Total Revenue */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className={'flex items-center ' + (locale === 'ar' ? 'flex-row-reverse' : '')}>
                <div className="p-2 bg-green-100 rounded-lg">
                  <span className="text-2xl">💰</span>
                </div>
                <div className={(locale === 'ar' ? 'mr-4 text-right' : 'ml-4') + ' flex-1'}>
                  <p className="text-sm text-gray-600">
                    {locale === 'ar' ? 'إجمالي الإيرادات' : 'Total Revenue'}
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {analytics.totalRevenue.toFixed(2)} {locale === 'ar' ? 'د.أ' : 'JOD'}
                  </p>
                </div>
              </div>
            </div>

            {/* Unique Customers */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className={'flex items-center ' + (locale === 'ar' ? 'flex-row-reverse' : '')}>
                <div className="p-2 bg-purple-100 rounded-lg">
                  <span className="text-2xl">👥</span>
                </div>
                <div className={(locale === 'ar' ? 'mr-4 text-right' : 'ml-4') + ' flex-1'}>
                  <p className="text-sm text-gray-600">
                    {locale === 'ar' ? 'العملاء الفريدون' : 'Unique Customers'}
                  </p>
                  <p className="text-2xl font-bold text-gray-900">{analytics.uniqueCustomers}</p>
                </div>
              </div>
            </div>



            {/* Refunds */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className={'flex items-center ' + (locale === 'ar' ? 'flex-row-reverse' : '')}>
                <div className="p-2 bg-red-100 rounded-lg">
                  <span className="text-2xl">↩️</span>
                </div>
                <div className={(locale === 'ar' ? 'mr-4 text-right' : 'ml-4') + ' flex-1'}>
                  <p className="text-sm text-gray-600">
                    {locale === 'ar' ? 'المبالغ المستردة' : 'Refunds'}
                  </p>
                  <p className="text-lg font-bold text-gray-900">{analytics.refundedTickets}</p>
                  <p className="text-sm text-gray-500">
                    {analytics.refundedAmount.toFixed(2)} {locale === 'ar' ? 'د.أ' : 'JOD'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Competition Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {locale === 'ar' ? 'فلترة حسب المسابقة' : 'Filter by Competition'}
              </label>
              <select
                value={selectedCompetition}
                onChange={(e) => {
                  setSelectedCompetition(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">
                  {locale === 'ar' ? 'جميع المسابقات' : 'All Competitions'}
                </option>
                {competitions.map((competition) => (
                  <option key={competition.id} value={competition.id}>
                    {String(locale === 'ar' ? competition.titleAr || competition.title : competition.title || '')}
                  </option>
                ))}
              </select>
            </div>

            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {locale === 'ar' ? 'البحث' : 'Search'}
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder={locale === 'ar' ? 'البحث بالاسم، الإيميل، الهاتف، أو رقم التذكرة' : 'Search by name, email, phone, or ticket number'}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Export Button */}
            <div className="flex items-end">
              <div className="flex flex-col space-y-2">
                <div className="text-sm text-gray-600">
                  {locale === 'ar'
                    ? 'إجمالي النتائج: ' + pagination.totalCount
                    : 'Total Results: ' + pagination.totalCount
                  }
                </div>
                {selectedCompetition && (
                  <button
                    onClick={handleExportToExcel}
                    disabled={exporting}
                    className="flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="mr-2">📊</span>
                    {exporting
                      ? (locale === 'ar' ? 'جاري التصدير...' : 'Exporting...')
                      : (locale === 'ar' ? 'تصدير إلى Excel' : 'Export to Excel')
                    }
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Ticket Sales Table */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {ticketSales.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {locale === 'ar' ? 'رقم التذكرة' : 'Ticket Number'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {locale === 'ar' ? 'العميل' : 'Customer'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {locale === 'ar' ? 'المسابقة' : 'Competition'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {locale === 'ar' ? 'السعر' : 'Price'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {locale === 'ar' ? 'تاريخ الشراء' : 'Purchase Date'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {locale === 'ar' ? 'الحالة' : 'Status'}
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {ticketSales.map((sale) => (
                    <tr
                      key={sale.ticketId}
                      className="hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => handleTicketClick(sale.ticketId)}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {sale.ticketNumber}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10">
                            <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                              <span className="text-sm font-medium text-blue-600">
                                {sale.user.firstName.charAt(0)}{sale.user.lastName.charAt(0)}
                              </span>
                            </div>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">
                              {sale.user.firstName} {sale.user.lastName}
                            </div>
                            <div className="text-sm text-gray-500">
                              {sale.user.email}
                            </div>
                            <div className="text-xs text-gray-400">
                              {sale.user.phone}  {locale === 'ar' ? 'العمر:' : 'Age:'} {formatAge(sale.user.dateOfBirth)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {String(locale === 'ar' ? sale.competition.titleAr || sale.competition.title : sale.competition.title || '')}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {sale.purchasePrice} {locale === 'ar' ? 'د.أ' : 'JOD'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {formatDate(sale.purchasedAt)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={'inline-flex px-2 py-1 text-xs font-semibold rounded-full ' +
                          (sale.ticketStatus === 'purchased'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800')
                        }>
                          {sale.ticketStatus === 'purchased' 
                            ? (locale === 'ar' ? 'مشترى' : 'Purchased')
                            : sale.ticketStatus
                          }
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <span className="text-4xl mb-4 block">🎫</span>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {locale === 'ar' ? 'لا توجد مبيعات تذاكر' : 'No ticket sales found'}
              </h3>
              <p className="text-gray-500">
                {locale === 'ar' 
                  ? 'لم يتم بيع أي تذاكر حتى الآن أو لا توجد نتائج تطابق البحث'
                  : 'No tickets have been sold yet or no results match your search'
                }
              </p>
            </div>
          )}
        </div>

        {/* Pagination Controls */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mt-6 gap-4">
          {/* Items per page selector */}
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <label className="text-sm text-gray-700">
              {locale === 'ar' ? 'عرض:' : 'Show:'}
            </label>
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1); // Reset to first page when changing items per page
              }}
              className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span className="text-sm text-gray-700">
              {locale === 'ar' ? 'عنصر لكل صفحة' : 'items per page'}
            </span>
          </div>

          {/* Results info */}
          <div className="text-sm text-gray-700">
            {locale === 'ar'
              ? 'عرض ' + (((currentPage - 1) * itemsPerPage) + 1) + ' إلى ' + Math.min(currentPage * itemsPerPage, pagination.totalCount) + ' من ' + pagination.totalCount + ' نتيجة'
              : 'Showing ' + (((currentPage - 1) * itemsPerPage) + 1) + ' to ' + Math.min(currentPage * itemsPerPage, pagination.totalCount) + ' of ' + pagination.totalCount + ' results'
            }
          </div>
        </div>

        {/* Pagination Navigation */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-center mt-4">
            <div className="flex space-x-1 rtl:space-x-reverse">
              {/* Previous button */}
              <button
                onClick={() => setCurrentPage(currentPage - 1)}
                disabled={!pagination.hasPrevPage}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {locale === 'ar' ? 'السابق' : 'Previous'}
              </button>

              {/* Page numbers */}
              {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                let pageNum;
                if (pagination.totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= pagination.totalPages - 2) {
                  pageNum = pagination.totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }

                return (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={'px-3 py-2 text-sm font-medium rounded-md ' +
                      (pageNum === currentPage
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50')
                    }
                  >
                    {pageNum}
                  </button>
                );
              })}

              {/* Next button */}
              <button
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={!pagination.hasNextPage}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {locale === 'ar' ? 'التالي' : 'Next'}
              </button>
            </div>
          </div>
        )}

        {/* Ticket Details Modal */}
        <TicketDetailsModal
          isOpen={isTicketModalOpen}
          onClose={handleCloseTicketModal}
          ticketId={selectedTicketId}
          locale={locale}
        />
      </div>
    </div>
  );
}
