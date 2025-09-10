'use client';

import { Fragment, useState, useEffect } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { XMarkIcon, UserIcon, CurrencyDollarIcon, CalendarIcon, TrophyIcon, StarIcon } from '@heroicons/react/24/outline';
import { getTokenInfo, authenticatedFetch, handleApiError } from '../../utils/auth';
import { getApiUrl, getBaseUrl } from '@/lib/api';

interface Competition {
  id: string;
  title: string;
  title_ar?: string;
  description?: string;
  description_ar?: string;
  prize_title: string;
  prize_title_ar?: string;
  prize_description?: string;
  prize_description_ar?: string;
  prize_value: number;
  prize_images?: string[];
  ticket_price: number;
  max_tickets: number;
  sold_tickets: number;
  status: 'draft' | 'active' | 'paused' | 'stopped' | 'completed' | 'cancelled' | 'under_draw' | 'live';
  start_date: string;
  end_date: string;
  draw_date: string;
  organization_name: string;
  organization_name_ar?: string;
  participant_count: number;
  total_revenue: number;
  created_at: string;
  winner?: {
    ticketId: string;
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
    selectedAt: string;
  };
}

interface Participant {
  ticket_id: string;
  ticket_number: string;
  price: number;
  purchased_at: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
}

interface MediaFile {
  id: string;
  filename: string;
  original_name: string;
  mime_type: string;
  image_urls: {
    original?: string;
    large?: string;
    medium?: string;
    small?: string;
    thumbnail?: string;
  };
  created_at: string;
}

interface Document {
  id?: string;
  name: string;
  url: string;
  type?: string;
  size?: number;
}

interface ViewCompetitionModalProps {
  isOpen: boolean;
  onClose: () => void;
  competitionId: string;
  currentLanguage?: 'en' | 'ar';
}

export default function ViewCompetitionModal({ 
  isOpen, 
  onClose, 
  competitionId,
  currentLanguage = 'en'
}: ViewCompetitionModalProps) {
  const [competition, setCompetition] = useState<Competition | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [media, setMedia] = useState<MediaFile[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [selectingWinner, setSelectingWinner] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && competitionId) {
      fetchCompetitionDetails();
    }
  }, [isOpen, competitionId]);

  const fetchCompetitionDetails = async () => {
    setLoading(true);
    try {
      const tokenInfo = getTokenInfo();

      if (!tokenInfo.isValid) {
        console.warn('No valid token available for competition details');
        setLoading(false);
        return;
      }

      const response = await authenticatedFetch(`${getApiUrl()}/admin/competitions/${competitionId}`);

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          setCompetition(result.data.competition);
          setParticipants(result.data.participants || []);
          setMedia(result.data.media || []);
          setDocuments(result.data.documents || []);
        } else {
          console.error('API returned unsuccessful response:', result);
        }
      } else if (response.status === 401) {
        console.error('Authentication failed - token may be expired');
        // Could trigger a re-login flow here
      } else {
        console.error('API request failed with status:', response.status);
      }
    } catch (error) {
      handleApiError(error, 'Fetch competition details');
    } finally {
      setLoading(false);
    }
  };

  const getDisplayTitle = () => {
    if (!competition) return '';
    if (currentLanguage === 'ar') {
      return competition.title_ar || competition.title;
    }
    return competition.title;
  };

  const getDisplayDescription = () => {
    if (!competition) return '';
    if (currentLanguage === 'ar') {
      return competition.description_ar || competition.description;
    }
    return competition.description;
  };

  const getDisplayPrizeTitle = () => {
    if (!competition) return '';
    if (currentLanguage === 'ar') {
      return competition.prize_title_ar || competition.prize_title;
    }
    return competition.prize_title;
  };

  const getStatusBadge = (status: string) => {
    const statusClasses = {
      draft: 'bg-gray-100 text-gray-800',
      active: 'bg-green-100 text-green-800',
      paused: 'bg-yellow-100 text-yellow-800',
      stopped: 'bg-red-100 text-red-800',
      completed: 'bg-blue-100 text-blue-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    return `inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusClasses[status as keyof typeof statusClasses] || 'bg-gray-100 text-gray-800'}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount: number | string) => {
    const numValue = typeof amount === 'number' ? amount : parseFloat(amount || '0');
    return `${isNaN(numValue) ? '0.00' : numValue.toFixed(2)} JOD`;
  };

  const handleSelectWinner = async (ticketId: string) => {
    setSelectingWinner(ticketId);
    try {
      const tokenInfo = getTokenInfo();
      if (!tokenInfo.isValid) {
        console.warn('No valid token available for selecting winner');
        return;
      }

      const response = await authenticatedFetch(`${getApiUrl()}/org/competitions/tickets/${ticketId}/mark-winner`, {
         method: 'POST',
         headers: {
           'Content-Type': 'application/json',
         },
       });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          // Refresh competition details to show updated status
          await fetchCompetitionDetails();
          // You might want to show a success message here
          console.log('Winner selected successfully');
        } else {
          console.error('Failed to select winner:', result.message);
        }
      } else {
        console.error('API request failed with status:', response.status);
      }
    } catch (error) {
      handleApiError(error, 'Select winner');
    } finally {
      setSelectingWinner(null);
    }
  };

  // Remove the loading condition that was blocking the modal content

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
              <Dialog.Panel className="w-full max-w-6xl transform overflow-hidden rounded-2xl bg-white text-left align-middle shadow-xl transition-all">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <div className="flex-1">
                    <Dialog.Title as="h3" className="text-xl font-semibold text-gray-900">
                      Competition Details
                    </Dialog.Title>
                    <p className="mt-1 text-sm text-gray-500">
                      View complete competition information and participants
                    </p>
                  </div>
                  <button
                    type="button"
                    className="rounded-md bg-white text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                    onClick={onClose}
                  >
                    <span className="sr-only">Close</span>
                    <XMarkIcon className="h-6 w-6" aria-hidden="true" />
                  </button>
                </div>

                {loading ? (
                  <div className="p-6 flex items-center justify-center min-h-[400px]">
                    <div className="flex items-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
                      <span className="ml-2 text-gray-600">Loading competition details...</span>
                    </div>
                  </div>
                ) : competition ? (
                  <div className="p-6 max-h-[80vh] overflow-y-auto">
                    {/* Competition Header */}
                    <div className="bg-gray-50 rounded-lg p-6 mb-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="text-2xl font-bold text-gray-900 mb-2" dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}>
                            {getDisplayTitle()}
                          </h4>
                          {currentLanguage === 'en' && competition.title_ar && (
                            <p className="text-lg text-gray-600 mb-2" dir="rtl">{competition.title_ar}</p>
                          )}
                          <div className="flex items-center space-x-4 mb-4">
                            <span className={getStatusBadge(competition.status)}>
                              {competition.status.charAt(0).toUpperCase() + competition.status.slice(1)}
                            </span>
                            <span className="text-sm text-gray-500">
                              ID: {competition.id.slice(0, 8)}...
                            </span>
                          </div>
                          <p className="text-gray-700" dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}>
                            {getDisplayDescription()}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Competition Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                      <div className="bg-white border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center">
                          <TrophyIcon className="h-8 w-8 text-yellow-500" />
                          <div className="ml-3">
                            <p className="text-sm font-medium text-gray-500">Prize Value</p>
                            <p className="text-lg font-semibold text-gray-900">{formatCurrency(competition.prize_value)}</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center">
                          <CurrencyDollarIcon className="h-8 w-8 text-green-500" />
                          <div className="ml-3">
                            <p className="text-sm font-medium text-gray-500">Ticket Price</p>
                            <p className="text-lg font-semibold text-gray-900">{formatCurrency(competition.ticket_price)}</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center">
                          <UserIcon className="h-8 w-8 text-blue-500" />
                          <div className="ml-3">
                            <p className="text-sm font-medium text-gray-500">Participants</p>
                            <p className="text-lg font-semibold text-gray-900">
                              {competition.participant_count} / {competition.max_tickets}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center">
                          <CurrencyDollarIcon className="h-8 w-8 text-purple-500" />
                          <div className="ml-3">
                            <p className="text-sm font-medium text-gray-500">Total Revenue</p>
                            <p className="text-lg font-semibold text-gray-900">{formatCurrency(competition.total_revenue)}</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Competition Details */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                      {/* Prize Information */}
                      <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <h5 className="text-lg font-semibold text-gray-900 mb-4">Prize Information</h5>
                        <div className="space-y-3">
                          <div>
                            <label className="text-sm font-medium text-gray-500">Prize Title</label>
                            <p className="text-gray-900" dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}>
                              {getDisplayPrizeTitle()}
                            </p>
                          </div>
                          {competition.prize_description && (
                            <div>
                              <label className="text-sm font-medium text-gray-500">Prize Description</label>
                              <p className="text-gray-900" dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}>
                                {currentLanguage === 'ar' 
                                  ? (competition.prize_description_ar || competition.prize_description)
                                  : competition.prize_description
                                }
                              </p>
                            </div>
                          )}
                          <div>
                            <label className="text-sm font-medium text-gray-500">Organization</label>
                            <p className="text-gray-900" dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}>
                              {currentLanguage === 'ar' 
                                ? (competition.organization_name_ar || competition.organization_name)
                                : competition.organization_name
                              }
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Timeline */}
                      <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <h5 className="text-lg font-semibold text-gray-900 mb-4">Timeline</h5>
                        <div className="space-y-3">
                          <div className="flex items-center">
                            <CalendarIcon className="h-5 w-5 text-gray-400 mr-3" />
                            <div>
                              <label className="text-sm font-medium text-gray-500">Start Date</label>
                              <p className="text-gray-900">{formatDate(competition.start_date)}</p>
                            </div>
                          </div>
                          <div className="flex items-center">
                            <CalendarIcon className="h-5 w-5 text-gray-400 mr-3" />
                            <div>
                              <label className="text-sm font-medium text-gray-500">End Date</label>
                              <p className="text-gray-900">{formatDate(competition.end_date)}</p>
                            </div>
                          </div>
                          <div className="flex items-center">
                            <CalendarIcon className="h-5 w-5 text-gray-400 mr-3" />
                            <div>
                              <label className="text-sm font-medium text-gray-500">Draw Date</label>
                              <p className="text-gray-900">{formatDate(competition.draw_date)}</p>
                            </div>
                          </div>
                          <div className="flex items-center">
                            <CalendarIcon className="h-5 w-5 text-gray-400 mr-3" />
                            <div>
                              <label className="text-sm font-medium text-gray-500">Created</label>
                              <p className="text-gray-900">{formatDate(competition.created_at)}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Media Files */}
                    {media.length > 0 && (
                      <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
                        <h5 className="text-lg font-semibold text-gray-900 mb-4" dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}>
                          {currentLanguage === 'ar' ? 'ملفات الوسائط' : 'Media Files'} ({media.length})
                        </h5>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {media.map((file, index) => (
                            <div key={file.id} className="relative group">
                              {file.mime_type.startsWith('image/') ? (
                                <div className="aspect-w-16 aspect-h-9 bg-gray-100 rounded-lg overflow-hidden">
                                  <img
                                    src={`${getBaseUrl()}${file.image_urls.medium || file.image_urls.original}`}
                                    alt={file.original_name}
                                    className="w-full h-48 object-cover cursor-pointer hover:opacity-75 transition-opacity"
                                    onClick={() => setCurrentMediaIndex(index)}
                                  />
                                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 flex items-center justify-center">
                                    <span className="text-white opacity-0 group-hover:opacity-100 text-sm font-medium">
                                      Click to view
                                    </span>
                                  </div>
                                </div>
                              ) : file.mime_type.startsWith('video/') ? (
                                <div className="aspect-w-16 aspect-h-9 bg-gray-100 rounded-lg overflow-hidden">
                                  <video
                                    src={`${getBaseUrl()}${file.image_urls.original}`}
                                    poster={file.image_urls.thumbnail ? `${getBaseUrl()}${file.image_urls.thumbnail}` : undefined}
                                    className="w-full h-48 object-cover"
                                    controls
                                    autoPlay
                                    muted
                                    loop
                                    playsInline
                                  />
                                </div>
                              ) : null}
                              <div className="mt-2">
                                <p className="text-sm font-medium text-gray-900 truncate">
                                  {file.original_name}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {file.mime_type}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Documents */}
                    {documents.length > 0 && (
                      <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
                        <h5 className="text-lg font-semibold text-gray-900 mb-4" dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}>
                          {currentLanguage === 'ar' ? 'المستندات' : 'Documents'} ({documents.length})
                        </h5>
                        <div className="space-y-3">
                          {documents.map((doc, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                              <div className="flex items-center">
                                <div className="flex-shrink-0">
                                  <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                  </svg>
                                </div>
                                <div className="ml-3">
                                  <p className="text-sm font-medium text-gray-900">{doc.name}</p>
                                  {doc.type && (
                                    <p className="text-xs text-gray-500">{doc.type}</p>
                                  )}
                                </div>
                              </div>
                              <a
                                href={doc.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-blue-700 bg-blue-100 hover:bg-blue-200 transition-colors"
                              >
                                Download
                              </a>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Participants List */}
                    {participants.length > 0 && (
                      <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <h5 className="text-lg font-semibold text-gray-900 mb-4" dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}>
                          {currentLanguage === 'ar' ? 'المشاركون' : 'Participants'} ({participants.length})
                        </h5>
                        <div className="overflow-auto max-h-96">
                          <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Ticket #
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Participant
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Contact
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Price
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  Purchase Date
                                </th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                  {currentLanguage === 'ar' ? 'الإجراءات' : 'Actions'}
                                </th>
                              </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                              {participants.map((participant) => (
                                <tr key={participant.ticket_id} className={`${competition?.winner?.ticketId === participant.ticket_id ? 'bg-green-50 border-2 border-green-300 shadow-md' : 'hover:bg-gray-50'}`}>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                    #{participant.ticket_number}
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap">
                                    <div>
                                      <div className="text-sm font-medium text-gray-900">
                                        {participant.first_name} {participant.last_name}
                                      </div>
                                      <div className="text-sm text-gray-500">
                                        ID: {participant.user_id?.slice(0, 8)}...
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap">
                                    <div>
                                      <div className="text-sm text-gray-900">{participant.email}</div>
                                      <div className="text-sm text-gray-500">{participant.phone}</div>
                                    </div>
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                    {formatCurrency(participant.price)}
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {formatDate(participant.purchased_at)}
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                    {(competition?.status === 'active' || competition?.status === 'under_draw' || competition?.status === 'live') && !competition.winner ? (
                                      <button
                                        onClick={() => handleSelectWinner(participant.ticket_id)}
                                        disabled={selectingWinner === participant.ticket_id}
                                        className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded-md text-white bg-yellow-600 hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 disabled:opacity-50 disabled:cursor-not-allowed"
                                      >
                                        {selectingWinner === participant.ticket_id ? (
                                          <>
                                            <svg className="animate-spin -ml-1 mr-2 h-3 w-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            {currentLanguage === 'ar' ? 'جاري التحديد...' : 'Selecting...'}
                                          </>
                                        ) : (
                                          <>
                                            <StarIcon className="h-3 w-3 mr-1" />
                                            {currentLanguage === 'ar' ? 'اختيار كفائز' : 'Select Winner'}
                                          </>
                                        )}
                                      </button>
                                    ) : (
                                      <span className={`text-xs font-medium px-3 py-2 rounded-full ${
                                        competition.winner?.ticketId === participant.ticket_id 
                                          ? 'bg-green-600 text-white border-2 border-green-700 shadow-lg font-bold' 
                                          : 'text-gray-400'
                                      }`}>
                                        {competition.winner?.ticketId === participant.ticket_id ? (
                                          <>
                                            <StarIcon className="h-4 w-4 inline mr-1 text-yellow-300" />
                                            {currentLanguage === 'ar' ? 'الفائز' : 'Winner'}
                                          </>
                                        ) : (
                                          currentLanguage === 'ar' ? 'غير متاح' : 'Not available'
                                        )}
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {participants.length === 0 && (
                      <div className="bg-white border border-gray-200 rounded-lg p-6 text-center">
                        <UserIcon className="mx-auto h-12 w-12 text-gray-400" />
                        <h3 className="mt-2 text-sm font-medium text-gray-900">No participants yet</h3>
                        <p className="mt-1 text-sm text-gray-500">
                          This competition doesn&apos;t have any participants yet.
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-6 flex items-center justify-center min-h-[400px]">
                    <div className="text-center">
                      <div className="text-gray-400 mb-2">
                        <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
                        </svg>
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">Unable to load competition details</h3>
                      <p className="text-gray-500 mb-4">There was an error loading the competition information. Please try again.</p>
                      <button
                        onClick={fetchCompetitionDetails}
                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                      >
                        Try Again
                      </button>
                    </div>
                  </div>
                )}

                {/* Footer */}
                <div className="flex justify-end px-6 py-4 border-t border-gray-200 bg-gray-50">
                  <button
                    type="button"
                    className="inline-flex justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                    onClick={onClose}
                  >
                    Close
                  </button>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
