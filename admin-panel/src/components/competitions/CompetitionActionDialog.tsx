'use client';

import { Fragment, useState } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { 
  ExclamationTriangleIcon, 
  PauseIcon, 
  StopIcon, 
  TrashIcon,
  PlayIcon,
  CurrencyDollarIcon,
  UserIcon,
  ClockIcon,
  VideoCameraIcon
} from '@heroicons/react/24/outline';

interface Competition {
  id: string;
  title: string;
  title_ar?: string;
  sold_tickets: number;
  ticket_price: number;
  status: 'draft' | 'active' | 'paused' | 'stopped' | 'completed' | 'cancelled' | 'under_draw' | 'live';
}

interface CompetitionActionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  competition: Competition | null;
  action: 'activate' | 'pause' | 'stop' | 'delete' | 'under_draw' | 'live' | null;
  onConfirm: (reason?: string) => void;
  isLoading?: boolean;
}

export default function CompetitionActionDialog({
  isOpen,
  onClose,
  competition,
  action,
  onConfirm,
  isLoading = false
}: CompetitionActionDialogProps) {
  const [reason, setReason] = useState('');

  const getActionConfig = () => {
    if (!action || !competition) return null;

    const totalRefundAmount = competition.sold_tickets * competition.ticket_price;

    switch (action) {
      case 'activate':
        return {
          title: 'Activate Competition',
          icon: PlayIcon,
          iconColor: 'text-green-600',
          bgColor: 'bg-green-50',
          borderColor: 'border-green-200',
          buttonColor: 'bg-green-600 hover:bg-green-700',
          description: 'This will make the competition active and allow ticket sales.',
          consequences: [
            'Competition will become active immediately',
            'Ticket sales will be enabled',
            'Users can start purchasing tickets',
            'Competition will appear on the public website'
          ],
          requiresReason: false,
          confirmText: 'Activate Competition'
        };

      case 'pause':
        return {
          title: 'Pause Competition',
          icon: PauseIcon,
          iconColor: 'text-yellow-600',
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-200',
          buttonColor: 'bg-yellow-600 hover:bg-yellow-700',
          description: 'This will temporarily suspend ticket sales for this competition.',
          consequences: [
            'Ticket sales will be suspended immediately',
            'Existing participants will remain in the competition',
            'Competition can be resumed later',
            'No refunds will be processed'
          ],
          requiresReason: false,
          confirmText: 'Pause Competition'
        };

      case 'stop':
        return {
          title: 'Stop Competition',
          icon: StopIcon,
          iconColor: 'text-red-600',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          buttonColor: 'bg-red-600 hover:bg-red-700',
          description: 'This will permanently end the competition before its scheduled draw date.',
          consequences: [
            'Competition will be permanently stopped',
            'No new ticket sales will be allowed',
            'Existing participants will remain in the competition',
            'Draw date may need to be rescheduled',
            'No automatic refunds will be processed'
          ],
          requiresReason: true,
          confirmText: 'Stop Competition'
        };

      case 'delete':
        return {
          title: 'Delete Competition',
          icon: TrashIcon,
          iconColor: 'text-red-600',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          buttonColor: 'bg-red-600 hover:bg-red-700',
          description: 'This will permanently delete the competition and process refunds for all participants.',
          consequences: [
            'Competition will be permanently deleted',
            `${competition.sold_tickets} participants will be refunded`,
            `Total refund amount: ${totalRefundAmount.toFixed(2)} JOD`,
            'Refunds will be credited to user account balances',
            'All competition data will be lost',
            'This action cannot be undone'
          ],
          requiresReason: true,
          confirmText: 'Delete & Process Refunds',
          showRefundInfo: true,
          refundAmount: totalRefundAmount,
          participantCount: competition.sold_tickets
        };

      case 'under_draw':
        return {
          title: 'Set to Under Draw',
          icon: ClockIcon,
          iconColor: 'text-orange-600',
          bgColor: 'bg-orange-50',
          borderColor: 'border-orange-200',
          buttonColor: 'bg-orange-600 hover:bg-orange-700',
          description: 'This will set the competition status to "Under Draw" indicating the draw process is about to begin.',
          consequences: [
            'Competition status will change to "Under Draw"',
            'Ticket sales will be stopped if still active',
            'Draw date will be set to tomorrow at the same time',
            'Participants will be notified about the upcoming draw'
          ],
          requiresReason: false,
          confirmText: 'Set Under Draw'
        };

      case 'live':
        return {
          title: 'Start Live Stream',
          icon: VideoCameraIcon,
          iconColor: 'text-red-600',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          buttonColor: 'bg-red-600 hover:bg-red-700',
          description: 'This will start the live stream for the competition draw.',
          consequences: [
            'Competition status will change to "Live"',
            'YouTube stream URL will be set',
            'Participants will be able to watch the live draw',
            'Draw process can begin'
          ],
          requiresReason: false,
          confirmText: 'Start Live Stream'
        };

      default:
        return null;
    }
  };

  const handleConfirm = () => {
    const config = getActionConfig();
    if (config?.requiresReason && !reason.trim()) {
      return;
    }
    onConfirm(reason.trim() || undefined);
  };

  const config = getActionConfig();

  if (!config) return null;

  const IconComponent = config.icon;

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
              <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-2xl bg-white text-left align-middle shadow-xl transition-all">
                <div className="p-6">
                  <div className="flex items-center">
                    <div className={`mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full ${config.bgColor} sm:mx-0 sm:h-10 sm:w-10`}>
                      <IconComponent className={`h-6 w-6 ${config.iconColor}`} aria-hidden="true" />
                    </div>
                    <div className="ml-4 text-left">
                      <Dialog.Title as="h3" className="text-lg font-medium text-gray-900">
                        {config.title}
                      </Dialog.Title>
                      <div className="mt-1">
                        <p className="text-sm text-gray-500">
                          {competition?.title}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4">
                    <p className="text-sm text-gray-700">
                      {config.description}
                    </p>

                    {/* Refund Information */}
                    {config.showRefundInfo && competition && competition.sold_tickets > 0 && (
                      <div className={`mt-4 p-4 rounded-lg border ${config.borderColor} ${config.bgColor}`}>
                        <h4 className="text-sm font-medium text-gray-900 mb-2">Refund Details</h4>
                        <div className="space-y-2">
                          <div className="flex items-center text-sm text-gray-700">
                            <UserIcon className="h-4 w-4 mr-2" />
                            <span>{config.participantCount} participants will be refunded</span>
                          </div>
                          <div className="flex items-center text-sm text-gray-700">
                            <CurrencyDollarIcon className="h-4 w-4 mr-2" />
                            <span>Total refund amount: {config.refundAmount?.toFixed(2)} JOD</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Consequences */}
                    <div className="mt-4">
                      <h4 className="text-sm font-medium text-gray-900 mb-2">What will happen:</h4>
                      <ul className="text-sm text-gray-700 space-y-1">
                        {config.consequences.map((consequence, index) => (
                          <li key={index} className="flex items-start">
                            <span className="text-gray-400 mr-2"></span>
                            <span>{consequence}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Reason Input */}
                    {config.requiresReason && (
                      <div className="mt-4">
                        <label htmlFor="reason" className="block text-sm font-medium text-gray-700">
                          Reason {action === 'delete' ? '(required)' : '(optional)'}
                        </label>
                        <textarea
                          id="reason"
                          name="reason"
                          rows={3}
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                          placeholder={`Enter reason for ${action === 'delete' ? 'deleting' : action === 'stop' ? 'stopping' : 'pausing'} this competition...`}
                          disabled={isLoading}
                        />
                        {action === 'delete' && !reason.trim() && (
                          <p className="mt-1 text-sm text-red-600">Reason is required for deletion</p>
                        )}
                      </div>
                    )}

                    {/* Warning for completed competitions */}
                    {action === 'delete' && competition?.status === 'completed' && (
                      <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <div className="flex">
                          <ExclamationTriangleIcon className="h-5 w-5 text-yellow-400" />
                          <div className="ml-3">
                            <p className="text-sm text-yellow-700">
                              <strong>Warning:</strong> Completed competitions cannot be deleted.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-gray-50 px-6 py-4 flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-3">
                  <button
                    type="button"
                    className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-base font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 sm:mt-0 sm:w-auto sm:text-sm"
                    onClick={onClose}
                    disabled={isLoading}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={`w-full inline-flex justify-center rounded-md border border-transparent px-4 py-2 text-base font-medium text-white shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 sm:w-auto sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed ${config.buttonColor}`}
                    onClick={handleConfirm}
                    disabled={
                      isLoading || 
                      (config.requiresReason && action === 'delete' && !reason.trim()) ||
                      (action === 'delete' && competition?.status === 'completed')
                    }
                  >
                    {isLoading ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Processing...
                      </>
                    ) : (
                      config.confirmText
                    )}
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
