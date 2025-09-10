'use client';

import { Fragment, useState, useEffect } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { getApiUrl } from '@/lib/api';
import CompetitionImageUpload from './CompetitionImageUpload';
import DocumentUpload from '../DocumentUpload';

interface Organization {
  id: string;
  name: string;
  name_ar?: string;
  status: string;
}

interface DocumentFile {
  id: string;
  file: File;
  preview?: string;
  type: 'pdf' | 'image';
}

interface FormData {
  organizationId: string;
  title: string;
  title_ar: string;
  description: string;
  description_ar: string;
  prizeTitle: string;
  prizeTitle_ar: string;
  prizeDescription: string;
  prizeDescription_ar: string;
  prizeValue: string;
  prizeImages: string[];
  ticketPrice: string;
  maxTickets: string;
  minTickets: string;
  startDate: string;
  endDate: string;
  drawDate: string;
  youtubeStreamUrl: string;
  termsConditions: string;
  adminDocuments: DocumentFile[];
}

interface CreateCompetitionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (competitionData: FormData) => Promise<void>;
}

export default function CreateCompetitionModal({
  isOpen,
  onClose,
  onSave
}: CreateCompetitionModalProps) {
  const [formData, setFormData] = useState<FormData>({
    organizationId: '',
    title: '',
    title_ar: '',
    description: '',
    description_ar: '',
    prizeTitle: '',
    prizeTitle_ar: '',
    prizeDescription: '',
    prizeDescription_ar: '',
    prizeValue: '',
    prizeImages: [],
    ticketPrice: '',
    maxTickets: '',
    minTickets: '1',
    startDate: '',
    endDate: '',
    drawDate: '',
    youtubeStreamUrl: '',
    termsConditions: '',
    adminDocuments: [],
  });

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [loadingOrganizations, setLoadingOrganizations] = useState(false);

  // Fetch organizations when modal opens
  useEffect(() => {
    if (isOpen) {
      fetchOrganizations();
    }
  }, [isOpen]);

  const fetchOrganizations = async () => {
    try {
      setLoadingOrganizations(true);
      const token = localStorage.getItem('adminToken');
      
      const response = await fetch(`${getApiUrl()}/admin/organizations/active`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success && result.data?.organizations) {
          setOrganizations(result.data.organizations);
        } else {
          console.error('Invalid organizations data structure:', result);
          setOrganizations([]);
        }
      } else {
        console.error('Failed to fetch organizations:', response.status, response.statusText);
        setOrganizations([]);
      }
    } catch (error) {
      console.error('Error fetching organizations:', error);
      setOrganizations([]);
    } finally {
      setLoadingOrganizations(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handlePrizeImagesChange = (images: string[]) => {
    setFormData(prev => ({ ...prev, prizeImages: images }));
  };

  const handleDocumentsChange = (documents: DocumentFile[]) => {
    setFormData(prev => ({ ...prev, adminDocuments: documents }));
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.organizationId) newErrors.organizationId = 'Organization is required';
    if (!formData.title.trim()) newErrors.title = 'Title is required';
    if (!formData.prizeTitle.trim()) newErrors.prizeTitle = 'Prize title is required';
    if (!formData.prizeValue || parseFloat(formData.prizeValue) <= 0) {
      newErrors.prizeValue = 'Prize value must be greater than 0';
    }
    if (!formData.ticketPrice || parseFloat(formData.ticketPrice) <= 0) {
      newErrors.ticketPrice = 'Ticket price must be greater than 0';
    }
    if (!formData.maxTickets || parseInt(formData.maxTickets) <= 0) {
      newErrors.maxTickets = 'Max tickets must be greater than 0';
    }
    if (!formData.startDate) newErrors.startDate = 'Start date is required';
    if (!formData.endDate) newErrors.endDate = 'End date is required';
    if (!formData.drawDate) newErrors.drawDate = 'Draw date is required';

    // Date validations
    if (formData.startDate && formData.endDate) {
      const startDate = new Date(formData.startDate);
      const endDate = new Date(formData.endDate);
      if (startDate >= endDate) {
        newErrors.endDate = 'End date must be after start date';
      }
    }

    if (formData.endDate && formData.drawDate) {
      const endDate = new Date(formData.endDate);
      const drawDate = new Date(formData.drawDate);
      if (drawDate <= endDate) {
        newErrors.drawDate = 'Draw date must be after end date';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    try {
      await onSave(formData);
      handleClose();
    } catch (error) {
      console.error('Error creating competition:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      organizationId: '',
      title: '',
      title_ar: '',
      description: '',
      description_ar: '',
      prizeTitle: '',
      prizeTitle_ar: '',
      prizeDescription: '',
      prizeDescription_ar: '',
      prizeValue: '',
      prizeImages: [],
      ticketPrice: '',
      maxTickets: '',
      minTickets: '1',
      startDate: '',
      endDate: '',
      drawDate: '',
      youtubeStreamUrl: '',
      termsConditions: '',
      adminDocuments: [],
    });
    setErrors({});
    onClose();
  };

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
              <Dialog.Panel className="w-full max-w-4xl transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all">
                <div className="flex items-center justify-between mb-6">
                  <Dialog.Title as="h3" className="text-lg font-medium leading-6 text-gray-900">
                    Create New Competition
                  </Dialog.Title>
                  <button
                    type="button"
                    className="rounded-md bg-white text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                    onClick={handleClose}
                  >
                    <span className="sr-only">Close</span>
                    <XMarkIcon className="h-6 w-6" aria-hidden="true" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Organization Selection */}
                  <div>
                    <label htmlFor="organizationId" className="block text-sm font-medium text-gray-700">
                      Organization *
                    </label>
                    <select
                      id="organizationId"
                      name="organizationId"
                      value={formData.organizationId}
                      onChange={handleInputChange}
                      className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${
                        errors.organizationId ? 'border-red-300' : ''
                      }`}
                      disabled={loadingOrganizations}
                    >
                      <option value="">Select an organization</option>
                      {organizations.map((org) => (
                        <option key={org.id} value={org.id}>
                          {org.name}
                        </option>
                      ))}
                    </select>
                    {errors.organizationId && (
                      <p className="mt-1 text-sm text-red-600">{errors.organizationId}</p>
                    )}
                  </div>

                  {/* Competition Details */}
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div>
                      <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                        Title (English) *
                      </label>
                      <input
                        type="text"
                        id="title"
                        name="title"
                        value={formData.title}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${
                          errors.title ? 'border-red-300' : ''
                        }`}
                      />
                      {errors.title && (
                        <p className="mt-1 text-sm text-red-600">{errors.title}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="title_ar" className="block text-sm font-medium text-gray-700">
                        Title (Arabic)
                      </label>
                      <input
                        type="text"
                        id="title_ar"
                        name="title_ar"
                        value={formData.title_ar}
                        onChange={handleInputChange}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm"
                        dir="rtl"
                      />
                    </div>
                  </div>

                  {/* Description */}
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div>
                      <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                        Description (English)
                      </label>
                      <textarea
                        id="description"
                        name="description"
                        rows={3}
                        value={formData.description}
                        onChange={handleInputChange}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm"
                      />
                    </div>

                    <div>
                      <label htmlFor="description_ar" className="block text-sm font-medium text-gray-700">
                        Description (Arabic)
                      </label>
                      <textarea
                        id="description_ar"
                        name="description_ar"
                        rows={3}
                        value={formData.description_ar}
                        onChange={handleInputChange}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm"
                        dir="rtl"
                      />
                    </div>
                  </div>

                  {/* Prize Details */}
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div>
                      <label htmlFor="prizeTitle" className="block text-sm font-medium text-gray-700">
                        Prize Title (English) *
                      </label>
                      <input
                        type="text"
                        id="prizeTitle"
                        name="prizeTitle"
                        value={formData.prizeTitle}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${
                          errors.prizeTitle ? 'border-red-300' : ''
                        }`}
                      />
                      {errors.prizeTitle && (
                        <p className="mt-1 text-sm text-red-600">{errors.prizeTitle}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="prizeTitle_ar" className="block text-sm font-medium text-gray-700">
                        Prize Title (Arabic)
                      </label>
                      <input
                        type="text"
                        id="prizeTitle_ar"
                        name="prizeTitle_ar"
                        value={formData.prizeTitle_ar}
                        onChange={handleInputChange}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm"
                        dir="rtl"
                      />
                    </div>
                  </div>

                  {/* Prize Description */}
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div>
                      <label htmlFor="prizeDescription" className="block text-sm font-medium text-gray-700">
                        Prize Description (English)
                      </label>
                      <textarea
                        id="prizeDescription"
                        name="prizeDescription"
                        rows={3}
                        value={formData.prizeDescription}
                        onChange={handleInputChange}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm"
                      />
                    </div>

                    <div>
                      <label htmlFor="prizeDescription_ar" className="block text-sm font-medium text-gray-700">
                        Prize Description (Arabic)
                      </label>
                      <textarea
                        id="prizeDescription_ar"
                        name="prizeDescription_ar"
                        rows={3}
                        value={formData.prizeDescription_ar}
                        onChange={handleInputChange}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm"
                        dir="rtl"
                      />
                    </div>
                  </div>

                  {/* Prize Value and Ticket Price */}
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                    <div>
                      <label htmlFor="prizeValue" className="block text-sm font-medium text-gray-700">
                        Prize Value (JOD) *
                      </label>
                      <input
                        type="number"
                        id="prizeValue"
                        name="prizeValue"
                        min="0"
                        step="0.01"
                        value={formData.prizeValue}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${
                          errors.prizeValue ? 'border-red-300' : ''
                        }`}
                      />
                      {errors.prizeValue && (
                        <p className="mt-1 text-sm text-red-600">{errors.prizeValue}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="ticketPrice" className="block text-sm font-medium text-gray-700">
                        Ticket Price (JOD) *
                      </label>
                      <input
                        type="number"
                        id="ticketPrice"
                        name="ticketPrice"
                        min="0"
                        step="0.01"
                        value={formData.ticketPrice}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${
                          errors.ticketPrice ? 'border-red-300' : ''
                        }`}
                      />
                      {errors.ticketPrice && (
                        <p className="mt-1 text-sm text-red-600">{errors.ticketPrice}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="maxTickets" className="block text-sm font-medium text-gray-700">
                        Max Tickets *
                      </label>
                      <input
                        type="number"
                        id="maxTickets"
                        name="maxTickets"
                        min="1"
                        value={formData.maxTickets}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${
                          errors.maxTickets ? 'border-red-300' : ''
                        }`}
                      />
                      {errors.maxTickets && (
                        <p className="mt-1 text-sm text-red-600">{errors.maxTickets}</p>
                      )}
                    </div>
                  </div>

                  {/* Dates */}
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                    <div>
                      <label htmlFor="startDate" className="block text-sm font-medium text-gray-700">
                        Start Date *
                      </label>
                      <input
                        type="datetime-local"
                        id="startDate"
                        name="startDate"
                        value={formData.startDate}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${
                          errors.startDate ? 'border-red-300' : ''
                        }`}
                      />
                      {errors.startDate && (
                        <p className="mt-1 text-sm text-red-600">{errors.startDate}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="endDate" className="block text-sm font-medium text-gray-700">
                        End Date *
                      </label>
                      <input
                        type="datetime-local"
                        id="endDate"
                        name="endDate"
                        value={formData.endDate}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${
                          errors.endDate ? 'border-red-300' : ''
                        }`}
                      />
                      {errors.endDate && (
                        <p className="mt-1 text-sm text-red-600">{errors.endDate}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="drawDate" className="block text-sm font-medium text-gray-700">
                        Draw Date *
                      </label>
                      <input
                        type="datetime-local"
                        id="drawDate"
                        name="drawDate"
                        value={formData.drawDate}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${
                          errors.drawDate ? 'border-red-300' : ''
                        }`}
                      />
                      {errors.drawDate && (
                        <p className="mt-1 text-sm text-red-600">{errors.drawDate}</p>
                      )}
                    </div>
                  </div>

                  {/* Prize Images */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Prize Images
                    </label>
                    <CompetitionImageUpload
                      images={formData.prizeImages}
                      onImagesChange={handlePrizeImagesChange}
                      maxImages={5}
                    />
                  </div>

                  {/* YouTube Stream URL */}
                  <div>
                    <label htmlFor="youtubeStreamUrl" className="block text-sm font-medium text-gray-700">
                      YouTube Stream URL
                    </label>
                    <input
                      type="url"
                      id="youtubeStreamUrl"
                      name="youtubeStreamUrl"
                      value={formData.youtubeStreamUrl}
                      onChange={handleInputChange}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm"
                      placeholder="https://youtube.com/watch?v=..."
                    />
                  </div>

                  {/* Terms and Conditions */}
                  <div>
                    <label htmlFor="termsConditions" className="block text-sm font-medium text-gray-700">
                      Terms and Conditions
                    </label>
                    <textarea
                      id="termsConditions"
                      name="termsConditions"
                      rows={4}
                      value={formData.termsConditions}
                      onChange={handleInputChange}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm"
                    />
                  </div>

                  {/* Admin Documents */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Admin Documents (PDF/Images)
                    </label>
                    <p className="text-sm text-gray-500 mb-3">
                      Upload documents that will only be visible to administrators
                    </p>
                    <DocumentUpload
                      onDocumentsChange={handleDocumentsChange}
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                      disabled={isLoading}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoading ? 'Creating...' : 'Create Competition'}
                    </button>
                  </div>
                </form>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}