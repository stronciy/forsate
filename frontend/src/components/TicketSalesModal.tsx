'use client';

import { useState, useEffect } from 'react';
import { X, Search, Filter, ArrowUpDown, ArrowUp, ArrowDown, Download } from 'lucide-react';

interface TicketSale {
  ticketId: string;
  ticketNumber: string;
  purchasePrice: number;
  purchasedAt: string;
  ticketStatus: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  };
  competition: {
    id: string;
    title: string;
    titleAr: string;
    ticketPrice: number;
  };
}

interface TicketSalesModalProps {
  isOpen: boolean;
  onClose: () => void;
  competitionId: string;
  competitionTitle: string;
  locale: string;
}

type SortField = 'ticketNumber' | 'purchasedAt' | 'purchasePrice' | 'ticketStatus' | 'userName';
type SortOrder = 'asc' | 'desc';

export default function TicketSalesModal({
  isOpen,
  onClose,
  competitionId,
  competitionTitle,
  locale
}: TicketSalesModalProps) {
  const [tickets, setTickets] = useState<TicketSale[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState<SortField>('purchasedAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [analytics, setAnalytics] = useState<any>(null);

  const itemsPerPage = 20;

  useEffect(() => {
    if (isOpen && competitionId) {
      fetchTickets();
    }
  }, [isOpen, competitionId, currentPage, sortField, sortOrder, searchTerm, statusFilter]);

  const fetchTickets = async () => {
    setLoading(true);
    setError('');
    
    try {
      const token = localStorage.getItem('orgToken');
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        competitionId,
        sortBy: sortField === 'userName' ? 'first_name' : 
                sortField === 'purchasedAt' ? 'purchased_at' :
                sortField === 'purchasePrice' ? 'purchase_price' :
                sortField === 'ticketStatus' ? 'status' : 'ticket_number',
        sortOrder,
        includeAnalytics: 'true'
      });

      if (searchTerm) {
        params.append('search', searchTerm);
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/org/competitions/ticket-sales?${params}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        setTickets(data.data.ticketSales);
        setAnalytics(data.data.analytics);
        if (data.data.pagination) {
          setTotalPages(data.data.pagination.totalPages || 1);
          setTotalCount(data.data.pagination.totalCount || 0);
        } else {
          setTotalPages(1);
          setTotalCount(0);
        }
      } else {
        const errorData = await response.json();
        setError(errorData.message || (locale === 'ar' ? 'فشل في تحميل البيانات' : 'Failed to load data'));
      }
    } catch (error) {
      console.error('Error fetching tickets:', error);
      setError(locale === 'ar' ? 'حدث خطأ أثناء تحميل البيانات' : 'An error occurred while loading data');
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status);
    setCurrentPage(1);
  };

  const formatCurrency = (value: number): string => {
    return value.toLocaleString();
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString(locale === 'ar' ? 'ar-JO' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'purchased':
        return 'bg-green-100 text-green-800';
      case 'refunded':
        return 'bg-red-100 text-red-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  const getStatusText = (status: string): string => {
    const statusMap: { [key: string]: { ar: string; en: string } } = {
      purchased: { ar: 'مشترى', en: 'Purchased' },
      refunded: { ar: 'مسترد', en: 'Refunded' },
      cancelled: { ar: 'ملغى', en: 'Cancelled' }
    };
    return statusMap[status]?.[locale as 'ar' | 'en'] || status;
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-4 h-4" />;
    }
    return sortOrder === 'asc' ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />;
  };

  const filteredTickets = tickets.filter(ticket => {
    if (statusFilter !== 'all' && ticket.ticketStatus !== statusFilter) {
      return false;
    }
    return true;
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-7xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {locale === 'ar' ? 'التذاكر المباعة' : 'Sold Tickets'}
            </h2>
            <p className="text-gray-600 mt-1">
              {competitionTitle}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Analytics Summary */}
        {analytics && (
          <div className="p-6 bg-gray-50 border-b border-gray-200">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{analytics.ticketsSold}</div>
                <div className="text-sm text-gray-600">
                  {locale === 'ar' ? 'التذاكر المباعة' : 'Tickets Sold'}
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {formatCurrency(analytics.totalRevenue)} {locale === 'ar' ? 'د.أ' : 'JOD'}
                </div>
                <div className="text-sm text-gray-600">
                  {locale === 'ar' ? 'إجمالي الإيرادات' : 'Total Revenue'}
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{analytics.uniqueCustomers}</div>
                <div className="text-sm text-gray-600">
                  {locale === 'ar' ? 'العملاء الفريدون' : 'Unique Customers'}
                </div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{analytics.refundedTickets}</div>
                <div className="text-sm text-gray-600">
                  {locale === 'ar' ? 'التذاكر المستردة' : 'Refunded Tickets'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filters and Search */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder={locale === 'ar' ? 'البحث في التذاكر...' : 'Search tickets...'}
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => handleStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">{locale === 'ar' ? 'جميع الحالات' : 'All Status'}</option>
                <option value="purchased">{locale === 'ar' ? 'مشترى' : 'Purchased'}</option>
                <option value="refunded">{locale === 'ar' ? 'مسترد' : 'Refunded'}</option>
                <option value="cancelled">{locale === 'ar' ? 'ملغى' : 'Cancelled'}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-red-600 text-center">
                <div className="text-6xl mb-4">⚠️</div>
                <p>{error}</p>
              </div>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-gray-500 text-center">
                <div className="text-6xl mb-4">🎫</div>
                <p>{locale === 'ar' ? 'لا توجد تذاكر' : 'No tickets found'}</p>
              </div>
            </div>
          ) : (
            <div className="overflow-auto h-full">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <button
                        onClick={() => handleSort('ticketNumber')}
                        className="flex items-center gap-1 hover:text-gray-700"
                      >
                        {locale === 'ar' ? 'رقم التذكرة' : 'Ticket Number'}
                        {getSortIcon('ticketNumber')}
                      </button>
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <button
                        onClick={() => handleSort('userName')}
                        className="flex items-center gap-1 hover:text-gray-700"
                      >
                        {locale === 'ar' ? 'المشتري' : 'Customer'}
                        {getSortIcon('userName')}
                      </button>
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <button
                        onClick={() => handleSort('purchasePrice')}
                        className="flex items-center gap-1 hover:text-gray-700"
                      >
                        {locale === 'ar' ? 'السعر' : 'Price'}
                        {getSortIcon('purchasePrice')}
                      </button>
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <button
                        onClick={() => handleSort('purchasedAt')}
                        className="flex items-center gap-1 hover:text-gray-700"
                      >
                        {locale === 'ar' ? 'تاريخ الشراء' : 'Purchase Date'}
                        {getSortIcon('purchasedAt')}
                      </button>
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <button
                        onClick={() => handleSort('ticketStatus')}
                        className="flex items-center gap-1 hover:text-gray-700"
                      >
                        {locale === 'ar' ? 'الحالة' : 'Status'}
                        {getSortIcon('ticketStatus')}
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredTickets.map((ticket) => (
                    <tr key={ticket.ticketId} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 font-mono">
                          {ticket.ticketNumber}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {ticket.user.firstName} {ticket.user.lastName}
                          </div>
                          <div className="text-sm text-gray-500">
                            {ticket.user.email}
                          </div>
                          {ticket.user.phone && (
                            <div className="text-sm text-gray-500">
                              {ticket.user.phone}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {formatCurrency(ticket.purchasePrice)} {locale === 'ar' ? 'د.أ' : 'JOD'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {formatDate(ticket.purchasedAt)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(ticket.ticketStatus)}`}>
                          {getStatusText(ticket.ticketStatus)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer with Pagination */}
        {totalPages > 1 && (
          <div className="p-6 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-700">
                {locale === 'ar' 
                  ? `عرض ${((currentPage - 1) * itemsPerPage) + 1} إلى ${Math.min(currentPage * itemsPerPage, totalCount)} من ${totalCount} تذكرة`
                  : `Showing ${((currentPage - 1) * itemsPerPage) + 1} to ${Math.min(currentPage * itemsPerPage, totalCount)} of ${totalCount} tickets`
                }
              </div>
              <div className="flex space-x-2 rtl:space-x-reverse">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {locale === 'ar' ? 'السابق' : 'Previous'}
                </button>
                
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const page = i + Math.max(1, currentPage - 2);
                  if (page > totalPages) return null;
                  return (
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
                  );
                })}
                
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {locale === 'ar' ? 'التالي' : 'Next'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}