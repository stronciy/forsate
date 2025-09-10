'use client';

import { Fragment, useState, useEffect } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { XMarkIcon, EnvelopeIcon, CurrencyDollarIcon } from '@heroicons/react/24/outline';

interface TicketDetails {
  id: string;
  ticketNumber: string;
  purchasePrice: number;
  status: string;
  purchasedAt: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    dateOfBirth: string;
  };
  competition: {
    id: string;
    title: string;
    titleAr: string;
    prizeTitle: string;
    prizeTitleAr: string;
  };
  transaction: {
    id: string;
    amount: number;
    status: string;
    paymentMethod: string;
    paymentProvider: string;
    providerTransactionId: string;
    createdAt: string;
    description: string;
  } | null;
}

interface TicketDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticketId: string | null;
  locale: string;
}

export default function TicketDetailsModal({ isOpen, onClose, ticketId, locale }: TicketDetailsModalProps) {
  const [ticket, setTicket] = useState<TicketDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Action states
  const [isMarkingWinner, setIsMarkingWinner] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [isProcessingRefund, setIsProcessingRefund] = useState(false);
  const [showWinnerConfirm, setShowWinnerConfirm] = useState(false);
  const [showRefundConfirm, setShowRefundConfirm] = useState(false);

  useEffect(() => {
    if (isOpen && ticketId) {
      fetchTicketDetails();
    }
  }, [isOpen, ticketId]);

  const fetchTicketDetails = async () => {
    if (!ticketId) return;

    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('orgToken');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/org/competitions/tickets/${ticketId}`, {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setTicket(data.data.ticket);
      } else {
        setError(locale === 'ar' ? 'فشل في تحميل تفاصيل التذكرة' : 'Failed to load ticket details');
      }
    } catch (error) {
      console.error('Error fetching ticket details:', error);
      setError(locale === 'ar' ? 'حدث خطأ أثناء تحميل التفاصيل' : 'Error loading details');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString(locale === 'ar' ? 'ar-JO' : 'en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'purchased':
        return locale === 'ar' ? 'مشترى' : 'Purchased';
      case 'won':
        return locale === 'ar' ? 'فائز' : 'Won';
      case 'lost':
        return locale === 'ar' ? 'خاسر' : 'Lost';
      case 'refunded':
        return locale === 'ar' ? 'مسترد' : 'Refunded';
      case 'cancelled':
        return locale === 'ar' ? 'ملغى' : 'Cancelled';
      default:
        return status;
    }
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'card':
        return '💳';
      case 'bank_transfer':
        return '🏦';
      case 'wallet':
        return '💰';
      default:
        return '💳';
    }
  };

  const getPaymentMethodName = (method: string) => {
    switch (method) {
      case 'card':
        return locale === 'ar' ? 'بطاقة بنكية' : 'Bank Card';
      case 'bank_transfer':
        return locale === 'ar' ? 'تحويل بنكي' : 'Bank Transfer';
      case 'wallet':
        return locale === 'ar' ? 'محفظة إلكترونية' : 'Digital Wallet';
      default:
        return method;
    }
  };

  const handleMarkAsWinner = async () => {
    if (!ticket) return;

    setIsMarkingWinner(true);
    try {
      const token = localStorage.getItem('orgToken');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/org/competitions/tickets/${ticket.id}/mark-winner`, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      if (response.ok) {
        const data = await response.json();
        alert(locale === 'ar'
          ? `تم تحديد التذكرة ${ticket.ticketNumber} كفائزة بنجاح!`
          : `Ticket ${ticket.ticketNumber} marked as winner successfully!`
        );
        onClose(); // Close modal and refresh data
      } else {
        const errorData = await response.json();
        alert(errorData.error || (locale === 'ar' ? 'فشل في تحديد الفائز' : 'Failed to mark as winner'));
      }
    } catch (error) {
      console.error('Error marking as winner:', error);
      alert(locale === 'ar' ? 'حدث خطأ أثناء تحديد الفائز' : 'Error marking as winner');
    } finally {
      setIsMarkingWinner(false);
      setShowWinnerConfirm(false);
    }
  };

  const handleSendTicket = async () => {
    if (!ticket) return;

    setIsSendingEmail(true);
    try {
      const token = localStorage.getItem('orgToken');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/org/competitions/tickets/${ticket.id}/send-email`, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      if (response.ok) {
        alert(locale === 'ar'
          ? `تم إرسال تفاصيل التذكرة إلى ${ticket.user.email} بنجاح!`
          : `Ticket details sent to ${ticket.user.email} successfully!`
        );
      } else {
        const errorData = await response.json();
        alert(errorData.error || (locale === 'ar' ? 'فشل في إرسال البريد الإلكتروني' : 'Failed to send email'));
      }
    } catch (error) {
      console.error('Error sending email:', error);
      alert(locale === 'ar' ? 'حدث خطأ أثناء إرسال البريد الإلكتروني' : 'Error sending email');
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleRefund = async () => {
    if (!ticket) return;

    setIsProcessingRefund(true);
    try {
      const token = localStorage.getItem('orgToken');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/org/competitions/tickets/${ticket.id}/refund`, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      if (response.ok) {
        const data = await response.json();
        alert(locale === 'ar'
          ? `تم استرداد التذكرة ${ticket.ticketNumber} بنجاح! التذكرة الجديدة: ${data.data.newTicket}`
          : `Ticket ${ticket.ticketNumber} refunded successfully! New ticket: ${data.data.newTicket}`
        );
        onClose(); // Close modal and refresh data
      } else {
        const errorData = await response.json();
        alert(errorData.error || (locale === 'ar' ? 'فشل في استرداد التذكرة' : 'Failed to process refund'));
      }
    } catch (error) {
      console.error('Error processing refund:', error);
      alert(locale === 'ar' ? 'حدث خطأ أثناء استرداد التذكرة' : 'Error processing refund');
    } finally {
      setIsProcessingRefund(false);
      setShowRefundConfirm(false);
    }
  };

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black bg-opacity-25" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                  <Dialog.Title as="h3" className="text-lg font-medium leading-6 text-gray-900 flex items-center">
                    <span className="mr-2">🎫</span>
                    {locale === 'ar' ? 'تفاصيل التذكرة' : 'Ticket Details'}
                  </Dialog.Title>
                  <button
                    onClick={onClose}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <XMarkIcon className="h-6 w-6" />
                  </button>
                </div>

                {/* Content */}
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
                  </div>
                ) : error ? (
                  <div className="text-center py-8">
                    <p className="text-red-600">{error}</p>
                  </div>
                ) : ticket ? (
                  <div className="space-y-4">
                    {/* Ticket Number */}
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">
                        {locale === 'ar' ? 'رقم التذكرة' : 'Ticket Number'}
                      </label>
                      <p className="text-lg font-semibold text-gray-900">#{ticket.ticketNumber}</p>
                    </div>

                    {/* Status */}
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">
                        {locale === 'ar' ? 'الحالة' : 'Status'}
                      </label>
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        ticket.status === 'purchased' 
                          ? 'bg-green-100 text-green-800'
                          : ticket.status === 'won'
                          ? 'bg-yellow-100 text-yellow-800'
                          : ticket.status === 'refunded'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {getStatusBadge(ticket.status)}
                      </span>
                    </div>

                    {/* Customer */}
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">
                        {locale === 'ar' ? 'العميل' : 'Customer'}
                      </label>
                      <div className="space-y-1">
                        <p className="font-medium text-gray-900">
                          {ticket.user.firstName} {ticket.user.lastName}
                        </p>
                        <p className="text-sm text-gray-600">{ticket.user.email}</p>
                        <p className="text-sm text-gray-600">{ticket.user.phone}</p>
                      </div>
                    </div>

                    {/* Competition */}
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">
                        {locale === 'ar' ? 'المسابقة' : 'Competition'}
                      </label>
                      <div className="space-y-1">
                        <p className="font-medium text-gray-900">
                          {String(locale === 'ar' ? ticket.competition.titleAr || ticket.competition.title : ticket.competition.title || '')}
                        </p>
                        <p className="text-sm text-gray-600">
                          #{ticket.competition.id.slice(0, 8)}
                        </p>
                      </div>
                    </div>

                    {/* Amount */}
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">
                        {locale === 'ar' ? 'المبلغ' : 'Amount'}
                      </label>
                      <p className="text-lg font-semibold text-gray-900">
                        ${ticket.purchasePrice.toFixed(2)}
                      </p>
                    </div>

                    {/* Purchase Date */}
                    <div>
                      <label className="block text-sm font-medium text-gray-500 mb-1">
                        {locale === 'ar' ? 'تاريخ الشراء' : 'Purchase Date'}
                      </label>
                      <p className="text-gray-900">{formatDate(ticket.purchasedAt)}</p>
                    </div>

                    {/* Payment Method */}
                    {ticket.transaction && (
                      <div>
                        <label className="block text-sm font-medium text-gray-500 mb-1">
                          {locale === 'ar' ? 'طريقة الدفع' : 'Payment Method'}
                        </label>
                        <p className="text-gray-900 flex items-center">
                          <span className="mr-2">{getPaymentMethodIcon(ticket.transaction.paymentMethod)}</span>
                          {getPaymentMethodName(ticket.transaction.paymentMethod)}
                        </p>
                      </div>
                    )}

                    {/* Transaction ID */}
                    {ticket.transaction?.providerTransactionId && (
                      <div>
                        <label className="block text-sm font-medium text-gray-500 mb-1">
                          {locale === 'ar' ? 'معرف المعاملة' : 'Transaction ID'}
                        </label>
                        <p className="text-sm text-gray-900 font-mono">
                          {ticket.transaction.providerTransactionId}
                        </p>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="space-y-3 pt-4 border-t">
                      {/* Mark as Winner Button - only show for purchased tickets */}
                      {ticket.status === 'purchased' && (
                        <button
                          onClick={() => setShowWinnerConfirm(true)}
                          disabled={isMarkingWinner}
                          className="w-full flex items-center justify-center px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <span className="mr-2">🏆</span>
                          {isMarkingWinner
                            ? (locale === 'ar' ? 'جاري التحديد...' : 'Marking...')
                            : (locale === 'ar' ? 'تحديد كفائز' : 'Mark as Winner')
                          }
                        </button>
                      )}

                      <div className="flex space-x-3">
                        <button
                          onClick={handleSendTicket}
                          disabled={isSendingEmail}
                          className="flex-1 flex items-center justify-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <EnvelopeIcon className="h-4 w-4 mr-2" />
                          {isSendingEmail
                            ? (locale === 'ar' ? 'جاري الإرسال...' : 'Sending...')
                            : (locale === 'ar' ? 'إرسال التذكرة' : 'Send Ticket')
                          }
                        </button>

                        {/* Refund Button - only show for purchased tickets */}
                        {ticket.status === 'purchased' && (
                          <button
                            onClick={() => setShowRefundConfirm(true)}
                            disabled={isProcessingRefund}
                            className="flex-1 flex items-center justify-center px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <CurrencyDollarIcon className="h-4 w-4 mr-2" />
                            {isProcessingRefund
                              ? (locale === 'ar' ? 'جاري الاسترداد...' : 'Processing...')
                              : (locale === 'ar' ? 'استرداد' : 'Refund')
                            }
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Close Button */}
                    <button
                      onClick={onClose}
                      className="w-full mt-3 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-lg transition-colors"
                    >
                      {locale === 'ar' ? 'إغلاق' : 'Close'}
                    </button>
                  </div>
                ) : null}
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>

        {/* Winner Confirmation Dialog */}
        {showWinnerConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
            <div className="bg-white rounded-lg p-6 max-w-md mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {locale === 'ar' ? 'تأكيد تحديد الفائز' : 'Confirm Winner Selection'}
              </h3>
              <p className="text-gray-600 mb-6">
                {locale === 'ar'
                  ? 'هل أنت متأكد من أنك تريد تحديد هذه التذكرة كفائزة؟'
                  : 'Are you sure you want to mark this ticket as the winner?'
                }
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowWinnerConfirm(false)}
                  className="flex-1 px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-700 rounded-lg transition-colors"
                >
                  {locale === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  onClick={handleMarkAsWinner}
                  disabled={isMarkingWinner}
                  className="flex-1 px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  {isMarkingWinner
                    ? (locale === 'ar' ? 'جاري التحديد...' : 'Marking...')
                    : (locale === 'ar' ? 'تأكيد' : 'Confirm')
                  }
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Refund Confirmation Dialog */}
        {showRefundConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
            <div className="bg-white rounded-lg p-6 max-w-md mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {locale === 'ar' ? 'تأكيد الاسترداد' : 'Confirm Refund'}
              </h3>
              <p className="text-gray-600 mb-6">
                {locale === 'ar'
                  ? 'هل أنت متأكد من أنك تريد استرداد هذه التذكرة؟ سيتم إصدار تذكرة جديدة تلقائياً.'
                  : 'Are you sure you want to refund this ticket? A new ticket will be automatically issued.'
                }
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowRefundConfirm(false)}
                  className="flex-1 px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-700 rounded-lg transition-colors"
                >
                  {locale === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  onClick={handleRefund}
                  disabled={isProcessingRefund}
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  {isProcessingRefund
                    ? (locale === 'ar' ? 'جاري الاسترداد...' : 'Processing...')
                    : (locale === 'ar' ? 'تأكيد الاسترداد' : 'Confirm Refund')
                  }
                </button>
              </div>
            </div>
          </div>
        )}
      </Dialog>
    </Transition>
  );
}
