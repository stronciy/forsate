'use client';

import { Fragment, useState } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { VideoCameraIcon, CalendarIcon, ClockIcon } from '@heroicons/react/24/outline';

interface Competition {
  id: string;
  title: string;
  title_ar?: string;
  sold_tickets: number;
  ticket_price: number;
  status: 'draft' | 'active' | 'paused' | 'stopped' | 'completed' | 'cancelled' | 'under_draw' | 'live';
}

interface LiveStreamDialogProps {
  isOpen: boolean;
  onClose: () => void;
  competition: Competition | null;
  onConfirm: (youtubeUrl: string, streamDateTime: string) => void;
  isLoading?: boolean;
}

export default function LiveStreamDialog({
  isOpen,
  onClose,
  competition,
  onConfirm,
  isLoading = false
}: LiveStreamDialogProps) {
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [streamDateTime, setStreamDateTime] = useState('');
  const [errors, setErrors] = useState<{ youtubeUrl?: string; streamDateTime?: string }>({});

  const validateForm = () => {
    const newErrors: { youtubeUrl?: string; streamDateTime?: string } = {};

    if (!youtubeUrl.trim()) {
      newErrors.youtubeUrl = 'YouTube URL is required';
    } else if (!youtubeUrl.includes('youtube.com') && !youtubeUrl.includes('youtu.be')) {
      newErrors.youtubeUrl = 'Please enter a valid YouTube URL';
    }

    if (!streamDateTime) {
      newErrors.streamDateTime = 'Stream date and time is required';
    } else {
      const selectedDate = new Date(streamDateTime);
      const now = new Date();
      if (selectedDate <= now) {
        newErrors.streamDateTime = 'Stream date must be in the future';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleConfirm = () => {
    if (validateForm()) {
      onConfirm(youtubeUrl.trim(), streamDateTime);
    }
  };

  const handleClose = () => {
    setYoutubeUrl('');
    setStreamDateTime('');
    setErrors({});
    onClose();
  };

  // Set default date to tomorrow at current time
  const getDefaultDateTime = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().slice(0, 16); // Format for datetime-local input
  };

  if (!competition) return null;

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={handleClose}>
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
                <div className="flex items-center space-x-3 mb-4">
                  <div className="flex-shrink-0">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                      <VideoCameraIcon className="h-6 w-6 text-red-600" aria-hidden="true" />
                    </div>
                  </div>
                  <div>
                    <Dialog.Title as="h3" className="text-lg font-medium leading-6 text-gray-900">
                      Start Live Stream
                    </Dialog.Title>
                    <p className="text-sm text-gray-500">
                      {competition.title}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-4">
                  <div>
                    <label htmlFor="youtubeUrl" className="block text-sm font-medium text-gray-700 mb-2">
                      <VideoCameraIcon className="inline h-4 w-4 mr-1" />
                      YouTube Stream URL *
                    </label>
                    <input
                      type="url"
                      id="youtubeUrl"
                      value={youtubeUrl}
                      onChange={(e) => setYoutubeUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 ${
                        errors.youtubeUrl ? 'border-red-300' : 'border-gray-300'
                      }`}
                    />
                    {errors.youtubeUrl && (
                      <p className="mt-1 text-sm text-red-600">{errors.youtubeUrl}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="streamDateTime" className="block text-sm font-medium text-gray-700 mb-2">
                      <CalendarIcon className="inline h-4 w-4 mr-1" />
                      Stream Date & Time *
                    </label>
                    <input
                      type="datetime-local"
                      id="streamDateTime"
                      value={streamDateTime || getDefaultDateTime()}
                      onChange={(e) => setStreamDateTime(e.target.value)}
                      className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 ${
                        errors.streamDateTime ? 'border-red-300' : 'border-gray-300'
                      }`}
                    />
                    {errors.streamDateTime && (
                      <p className="mt-1 text-sm text-red-600">{errors.streamDateTime}</p>
                    )}
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                    <div className="flex">
                      <div className="flex-shrink-0">
                        <ClockIcon className="h-5 w-5 text-blue-400" aria-hidden="true" />
                      </div>
                      <div className="ml-3">
                        <h3 className="text-sm font-medium text-blue-800">
                          What happens next?
                        </h3>
                        <div className="mt-2 text-sm text-blue-700">
                          <ul className="list-disc list-inside space-y-1">
                            <li>Competition status will change to "Live"</li>
                            <li>All ticket holders will receive email notifications</li>
                            <li>Participants can watch the live draw</li>
                            <li>Draw process can begin</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex space-x-3">
                  <button
                    type="button"
                    className="flex-1 inline-flex justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-base font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                    onClick={handleClose}
                    disabled={isLoading}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="flex-1 inline-flex justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    onClick={handleConfirm}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Starting...
                      </>
                    ) : (
                      '🔴 Start Live Stream'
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