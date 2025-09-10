'use client';

import { Fragment, useState, useEffect } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { XMarkIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { getApiUrl, getBaseUrl } from '@/lib/api';
import CompetitionImageUpload from './CompetitionImageUpload';

interface Organization {
  id: string;
  name: string;
  name_ar?: string;
  status: string;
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

interface Competition {
  id: string;
  title: string;
  title_ar?: string;
  description?: string;
  description_ar?: string;
  organization_id?: string;
  organization_name: string;
  organization_name_ar?: string;
  status: 'draft' | 'active' | 'paused' | 'stopped' | 'completed' | 'cancelled';
  prize_value: number;
  prize_title: string;
  prize_title_ar?: string;
  prize_description?: string;
  prize_description_ar?: string;
  prize_images?: string[];
  ticket_price: number;
  sold_tickets: number;
  max_tickets: number;
  start_date: string;
  end_date: string;
  draw_date: string;
  terms_conditions?: string;
  created_at: string;
  updated_at: string;
  media?: MediaFile[];
  documents?: Document[];
}

interface FormData {
  organization_id: string;
  title: string;
  title_ar: string;
  description: string;
  description_ar: string;
  prize_title: string;
  prize_title_ar: string;
  prize_description: string;
  prize_description_ar: string;
  prize_value: string;
  prize_images: string[];
  ticket_price: string;
  max_tickets: string;
  start_date: string;
  end_date: string;
  draw_date: string;
  terms_conditions: string;
}

interface EditCompetitionModalProps {
  isOpen: boolean;
  onClose: () => void;
  competition: Competition | null;
  onSave: (updatedCompetition: Competition) => void;
}

export default function EditCompetitionModal({
  isOpen,
  onClose,
  competition,
  onSave
}: EditCompetitionModalProps) {
  // Safe date formatting function
  const formatDateForInput = (dateString: string): string => {
    try {
      if (!dateString) return '';
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return '';
      return date.toISOString().slice(0, 16);
    } catch (error) {
      console.warn('Error formatting date:', dateString, error);
      return '';
    }
  };
  const [formData, setFormData] = useState<FormData>({
    organization_id: '',
    title: '',
    title_ar: '',
    description: '',
    description_ar: '',
    prize_title: '',
    prize_title_ar: '',
    prize_description: '',
    prize_description_ar: '',
    prize_value: '',
    prize_images: [],
    ticket_price: '',
    max_tickets: '',
    start_date: '',
    end_date: '',
    draw_date: '',
    terms_conditions: '',
  });
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [hasParticipants, setHasParticipants] = useState(false);
  const [media, setMedia] = useState<MediaFile[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  useEffect(() => {
    if (isOpen && competition) {
      setHasParticipants(competition.sold_tickets > 0);
      setFormData({
        organization_id: competition.organization_id || '',
        title: competition.title || '',
        title_ar: competition.title_ar || '',
        description: competition.description || '',
        description_ar: competition.description_ar || '',
        prize_title: competition.prize_title || '',
        prize_title_ar: competition.prize_title_ar || '',
        prize_description: competition.prize_description || '',
        prize_description_ar: competition.prize_description_ar || '',
        prize_value: competition.prize_value?.toString() || '',
        prize_images: competition.prize_images || [],
        ticket_price: competition.ticket_price?.toString() || '',
        max_tickets: competition.max_tickets?.toString() || '',
        start_date: formatDateForInput(competition.start_date),
        end_date: formatDateForInput(competition.end_date),
        draw_date: formatDateForInput(competition.draw_date),
        terms_conditions: competition.terms_conditions || '',
      });
      setMedia(competition.media || []);
      setDocuments(competition.documents || []);
      setErrors({});
      fetchOrganizations();
      fetchCompetitionMedia();
    }
  }, [isOpen, competition]);

  const fetchOrganizations = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`${getApiUrl()}/admin/organizations/active`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data?.organizations) {
          setOrganizations(data.data.organizations);
        } else {
          console.error('Invalid organizations data structure:', data);
          setOrganizations([]);
        }
      } else {
        console.error('Failed to fetch organizations:', response.status, response.statusText);
        setOrganizations([]);
      }
    } catch (error) {
      console.error('Error fetching organizations:', error);
      setOrganizations([]);
    }
  };

  const fetchCompetitionMedia = async () => {
    if (!competition?.id) return;
    
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`${getApiUrl()}/admin/competitions/${competition.id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          setMedia(data.data.media || []);
          setDocuments(data.data.documents || []);
        }
      } else {
        console.error('Failed to fetch competition media:', response.status);
      }
    } catch (error) {
      console.error('Error fetching competition media:', error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleImagesChange = (images: string[]) => {
    setFormData(prev => ({
      ...prev,
      prize_images: images
    }));
  };

  const handleMediaUpload = async (files: FileList) => {
    if (!competition?.id || !files.length) return;
    
    setUploadingMedia(true);
    const formData = new FormData();
    
    Array.from(files).forEach(file => {
      formData.append('media', file);
    });
    
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`${getApiUrl()}/admin/competitions/${competition.id}/media`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          // Refresh media list
          fetchCompetitionMedia();
        }
      } else {
        console.error('Failed to upload media:', response.status);
      }
    } catch (error) {
      console.error('Error uploading media:', error);
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleMediaDelete = async (mediaId: string) => {
    if (!competition?.id) return;
    
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`${getApiUrl()}/admin/competitions/${competition.id}/media/${mediaId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        // Remove from local state
        setMedia(prev => prev.filter(m => m.id !== mediaId));
      } else {
        console.error('Failed to delete media:', response.status);
      }
    } catch (error) {
      console.error('Error deleting media:', error);
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.organization_id) {
      newErrors.organization_id = 'Organization is required';
    }

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (!formData.prize_title.trim()) {
      newErrors.prize_title = 'Prize title is required';
    }

    if (!formData.prize_value || parseFloat(formData.prize_value) <= 0) {
      newErrors.prize_value = 'Prize value must be greater than 0';
    }

    if (!hasParticipants) {
      // Only validate these fields if competition has no participants
      if (!formData.ticket_price || parseFloat(formData.ticket_price) <= 0) {
        newErrors.ticket_price = 'Ticket price must be greater than 0';
      }

      if (!formData.max_tickets || parseInt(formData.max_tickets) <= 0) {
        newErrors.max_tickets = 'Max tickets must be greater than 0';
      }

      if (!formData.start_date) {
        newErrors.start_date = 'Start date is required';
      }

      if (!formData.end_date) {
        newErrors.end_date = 'End date is required';
      }

      if (!formData.draw_date) {
        newErrors.draw_date = 'Draw date is required';
      }

      // Validate date logic
      if (formData.start_date && formData.end_date && formData.start_date >= formData.end_date) {
        newErrors.end_date = 'End date must be after start date';
      }

      if (formData.end_date && formData.draw_date && formData.end_date > formData.draw_date) {
        newErrors.draw_date = 'Draw date must be after end date';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !competition) {
      return;
    }

    setIsLoading(true);

    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`${getApiUrl()}/admin/competitions/${competition.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          organization_id: hasParticipants ? undefined : formData.organization_id,
          title: formData.title,
          title_ar: formData.title_ar,
          description: formData.description,
          description_ar: formData.description_ar,
          prize_title: formData.prize_title,
          prize_title_ar: formData.prize_title_ar,
          prize_description: formData.prize_description,
          prize_description_ar: formData.prize_description_ar,
          prize_value: parseFloat(formData.prize_value),
          prize_images: formData.prize_images,
          ticket_price: hasParticipants ? undefined : parseFloat(formData.ticket_price),
          max_tickets: hasParticipants ? undefined : parseInt(formData.max_tickets),
          start_date: hasParticipants ? undefined : formData.start_date,
          end_date: hasParticipants ? undefined : formData.end_date,
          draw_date: hasParticipants ? undefined : formData.draw_date,
          terms_conditions: formData.terms_conditions,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          onSave(result.data.competition);
          onClose();
        } else {
          setErrors({ general: result.error || 'Failed to update competition' });
        }
      } else {
        const errorData = await response.json();
        setErrors({ general: errorData.error || 'Failed to update competition' });
      }
    } catch (error) {
      console.error('Error updating competition:', error);
      setErrors({ general: 'Network error. Please try again.' });
    } finally {
      setIsLoading(false);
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
              <Dialog.Panel className="w-full max-w-4xl transform overflow-hidden rounded-2xl bg-white text-left align-middle shadow-xl transition-all">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-200">
                  <div>
                    <Dialog.Title as="h3" className="text-lg font-medium text-gray-900">
                      Edit Competition
                    </Dialog.Title>
                    <p className="mt-1 text-sm text-gray-500">
                      Update competition details and settings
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

                {/* Warning for competitions with participants */}
                {hasParticipants && (
                  <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 m-6">
                    <div className="flex">
                      <div className="flex-shrink-0">
                        <ExclamationTriangleIcon className="h-5 w-5 text-yellow-400" aria-hidden="true" />
                      </div>
                      <div className="ml-3">
                        <p className="text-sm text-yellow-700">
                          <strong>Limited Editing:</strong> This competition has {competition?.sold_tickets} participants. 
                          Critical fields like ticket price, dates, and max tickets cannot be modified.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="p-6">
                  {errors.general && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                      {errors.general}
                    </div>
                  )}

                  <div className="space-y-6">
                    {/* Basic Information */}
                    <div>
                      <h4 className="text-lg font-medium text-gray-900 mb-4">Basic Information</h4>
                      
                      {/* Organization Selection */}
                      <div className="mb-6">
                        <label htmlFor="organization_id" className="block text-sm font-medium text-gray-700">
                          Organization <span className="text-red-500">*</span>
                        </label>
                        <select
                          id="organization_id"
                          name="organization_id"
                          value={formData.organization_id}
                          onChange={handleInputChange}
                          className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${errors.organization_id ? 'border-red-300' : ''}`}
                          disabled={isLoading}
                        >
                          <option value="">Select an organization</option>
                          {organizations.map((org) => (
                            <option key={org.id} value={org.id}>
                              {org.name}
                            </option>
                          ))}
                        </select>
                        {errors.organization_id && <p className="mt-1 text-sm text-red-600">{errors.organization_id}</p>}
                        {hasParticipants && (
                          <p className="mt-1 text-sm text-yellow-600">Organization cannot be changed after participants join</p>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                        {/* Title (English) */}
                        <div>
                          <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                            Title (English) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            id="title"
                            name="title"
                            value={formData.title}
                            onChange={handleInputChange}
                            className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${errors.title ? 'border-red-300' : ''}`}
                            disabled={isLoading}
                          />
                          {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title}</p>}
                        </div>

                        {/* Title (Arabic) */}
                        <div>
                          <label htmlFor="title_ar" className="block text-sm font-medium text-gray-700">
                            Title (Arabic) / العنوان
                          </label>
                          <input
                            type="text"
                            id="title_ar"
                            name="title_ar"
                            value={formData.title_ar}
                            onChange={handleInputChange}
                            className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${errors.title_ar ? 'border-red-300' : ''}`}
                            disabled={isLoading}
                            dir="rtl"
                            placeholder="عنوان المسابقة بالعربية"
                          />
                          {errors.title_ar && <p className="mt-1 text-sm text-red-600">{errors.title_ar}</p>}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 mt-6">
                        {/* Description (English) */}
                        <div>
                          <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                            Description (English)
                          </label>
                          <textarea
                            id="description"
                            name="description"
                            rows={4}
                            value={formData.description}
                            onChange={handleInputChange}
                            className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${errors.description ? 'border-red-300' : ''}`}
                            disabled={isLoading}
                          />
                          {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
                        </div>

                        {/* Description (Arabic) */}
                        <div>
                          <label htmlFor="description_ar" className="block text-sm font-medium text-gray-700">
                            Description (Arabic) / الوصف
                          </label>
                          <textarea
                            id="description_ar"
                            name="description_ar"
                            rows={4}
                            value={formData.description_ar}
                            onChange={handleInputChange}
                            className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${errors.description_ar ? 'border-red-300' : ''}`}
                            disabled={isLoading}
                            dir="rtl"
                            placeholder="وصف المسابقة بالعربية"
                          />
                          {errors.description_ar && <p className="mt-1 text-sm text-red-600">{errors.description_ar}</p>}
                        </div>
                      </div>
                    </div>

                    {/* Prize Information */}
                    <div>
                      <h4 className="text-lg font-medium text-gray-900 mb-4">Prize Information</h4>
                      
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                        {/* Prize Title (English) */}
                        <div>
                          <label htmlFor="prize_title" className="block text-sm font-medium text-gray-700">
                            Prize Title (English) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            id="prize_title"
                            name="prize_title"
                            value={formData.prize_title}
                            onChange={handleInputChange}
                            className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${errors.prize_title ? 'border-red-300' : ''}`}
                            disabled={isLoading}
                          />
                          {errors.prize_title && <p className="mt-1 text-sm text-red-600">{errors.prize_title}</p>}
                        </div>

                        {/* Prize Title (Arabic) */}
                        <div>
                          <label htmlFor="prize_title_ar" className="block text-sm font-medium text-gray-700">
                            Prize Title (Arabic) / عنوان الجائزة
                          </label>
                          <input
                            type="text"
                            id="prize_title_ar"
                            name="prize_title_ar"
                            value={formData.prize_title_ar}
                            onChange={handleInputChange}
                            className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${errors.prize_title_ar ? 'border-red-300' : ''}`}
                            disabled={isLoading}
                            dir="rtl"
                            placeholder="عنوان الجائزة بالعربية"
                          />
                          {errors.prize_title_ar && <p className="mt-1 text-sm text-red-600">{errors.prize_title_ar}</p>}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 mt-6">
                        {/* Prize Description (English) */}
                        <div>
                          <label htmlFor="prize_description" className="block text-sm font-medium text-gray-700">
                            Prize Description (English)
                          </label>
                          <textarea
                            id="prize_description"
                            name="prize_description"
                            rows={3}
                            value={formData.prize_description}
                            onChange={handleInputChange}
                            className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${errors.prize_description ? 'border-red-300' : ''}`}
                            disabled={isLoading}
                          />
                          {errors.prize_description && <p className="mt-1 text-sm text-red-600">{errors.prize_description}</p>}
                        </div>

                        {/* Prize Description (Arabic) */}
                        <div>
                          <label htmlFor="prize_description_ar" className="block text-sm font-medium text-gray-700">
                            Prize Description (Arabic) / وصف الجائزة
                          </label>
                          <textarea
                            id="prize_description_ar"
                            name="prize_description_ar"
                            rows={3}
                            value={formData.prize_description_ar}
                            onChange={handleInputChange}
                            className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${errors.prize_description_ar ? 'border-red-300' : ''}`}
                            disabled={isLoading}
                            dir="rtl"
                            placeholder="وصف الجائزة بالعربية"
                          />
                          {errors.prize_description_ar && <p className="mt-1 text-sm text-red-600">{errors.prize_description_ar}</p>}
                        </div>
                      </div>

                      {/* Prize Value */}
                      <div className="mt-6">
                        <label htmlFor="prize_value" className="block text-sm font-medium text-gray-700">
                          Prize Value (JOD) <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="number"
                          id="prize_value"
                          name="prize_value"
                          step="0.01"
                          min="0"
                          value={formData.prize_value}
                          onChange={handleInputChange}
                          className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${errors.prize_value ? 'border-red-300' : ''}`}
                          disabled={isLoading}
                        />
                        {errors.prize_value && <p className="mt-1 text-sm text-red-600">{errors.prize_value}</p>}
                      </div>

                      {/* Prize Images */}
                      <div className="mt-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Prize Images
                        </label>
                        <CompetitionImageUpload
                           images={formData.prize_images}
                           onImagesChange={handleImagesChange}
                         />
                      </div>
                    </div>

                    {/* Competition Settings */}
                    <div>
                      <h4 className="text-lg font-medium text-gray-900 mb-4">Competition Settings</h4>
                      
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                        {/* Ticket Price */}
                        <div>
                          <label htmlFor="ticket_price" className="block text-sm font-medium text-gray-700">
                            Ticket Price (JOD) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            id="ticket_price"
                            name="ticket_price"
                            step="0.01"
                            min="0"
                            value={formData.ticket_price}
                            onChange={handleInputChange}
                            className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${errors.ticket_price ? 'border-red-300' : ''}`}
                            disabled={isLoading || hasParticipants}
                          />
                          {errors.ticket_price && <p className="mt-1 text-sm text-red-600">{errors.ticket_price}</p>}
                          {hasParticipants && (
                            <p className="mt-1 text-sm text-yellow-600">Cannot modify - competition has participants</p>
                          )}
                        </div>

                        {/* Max Tickets */}
                        <div>
                          <label htmlFor="max_tickets" className="block text-sm font-medium text-gray-700">
                            Maximum Tickets <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            id="max_tickets"
                            name="max_tickets"
                            min="1"
                            value={formData.max_tickets}
                            onChange={handleInputChange}
                            className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${errors.max_tickets ? 'border-red-300' : ''}`}
                            disabled={isLoading || hasParticipants}
                          />
                          {errors.max_tickets && <p className="mt-1 text-sm text-red-600">{errors.max_tickets}</p>}
                          {hasParticipants && (
                            <p className="mt-1 text-sm text-yellow-600">Cannot modify - competition has participants</p>
                          )}
                        </div>
                      </div>

                      {/* Dates */}
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 mt-6">
                        {/* Start Date */}
                        <div>
                          <label htmlFor="start_date" className="block text-sm font-medium text-gray-700">
                            Start Date <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="datetime-local"
                            id="start_date"
                            name="start_date"
                            value={formData.start_date}
                            onChange={handleInputChange}
                            className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${errors.start_date ? 'border-red-300' : ''}`}
                            disabled={isLoading || hasParticipants}
                          />
                          {errors.start_date && <p className="mt-1 text-sm text-red-600">{errors.start_date}</p>}
                          {hasParticipants && (
                            <p className="mt-1 text-sm text-yellow-600">Cannot modify</p>
                          )}
                        </div>

                        {/* End Date */}
                        <div>
                          <label htmlFor="end_date" className="block text-sm font-medium text-gray-700">
                            End Date <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="datetime-local"
                            id="end_date"
                            name="end_date"
                            value={formData.end_date}
                            onChange={handleInputChange}
                            className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${errors.end_date ? 'border-red-300' : ''}`}
                            disabled={isLoading || hasParticipants}
                          />
                          {errors.end_date && <p className="mt-1 text-sm text-red-600">{errors.end_date}</p>}
                          {hasParticipants && (
                            <p className="mt-1 text-sm text-yellow-600">Cannot modify</p>
                          )}
                        </div>

                        {/* Draw Date */}
                        <div>
                          <label htmlFor="draw_date" className="block text-sm font-medium text-gray-700">
                            Draw Date <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="datetime-local"
                            id="draw_date"
                            name="draw_date"
                            value={formData.draw_date}
                            onChange={handleInputChange}
                            className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${errors.draw_date ? 'border-red-300' : ''}`}
                            disabled={isLoading || hasParticipants}
                          />
                          {errors.draw_date && <p className="mt-1 text-sm text-red-600">{errors.draw_date}</p>}
                          {hasParticipants && (
                            <p className="mt-1 text-sm text-yellow-600">Cannot modify</p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Media Files Management */}
                    <div>
                      <h4 className="text-lg font-medium text-gray-900 mb-4">Media Files & Documents</h4>
                      
                      {/* Upload New Media */}
                      <div className="mb-6">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Upload New Media Files
                        </label>
                        <input
                          type="file"
                          multiple
                          accept="image/*,video/*,.pdf,.doc,.docx"
                          onChange={(e) => e.target.files && handleMediaUpload(e.target.files)}
                          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-red-50 file:text-red-700 hover:file:bg-red-100"
                          disabled={uploadingMedia || isLoading}
                        />
                        {uploadingMedia && (
                          <p className="mt-1 text-sm text-blue-600">Uploading files...</p>
                        )}
                      </div>

                      {/* Current Media Files */}
                      {media.length > 0 && (
                        <div className="mb-6">
                          <h5 className="text-md font-medium text-gray-800 mb-3">Current Media Files ({media.length})</h5>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {media.map((file) => (
                              <div key={file.id} className="border border-gray-200 rounded-lg p-3">
                                {file.mime_type.startsWith('image/') ? (
                                  <img
                                    src={`${getBaseUrl()}${file.image_urls.thumbnail || file.image_urls.small || file.image_urls.medium}`}
                                    alt={file.original_name}
                                    className="w-full h-32 object-cover rounded mb-2"
                                  />
                                ) : file.mime_type.startsWith('video/') ? (
                                  <div className="w-full h-32 bg-gray-100 rounded mb-2 flex items-center justify-center">
                                    <svg className="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                      <path d="M2 6a2 2 0 012-2h6l2 2h6a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
                                    </svg>
                                  </div>
                                ) : (
                                  <div className="w-full h-32 bg-gray-100 rounded mb-2 flex items-center justify-center">
                                    <svg className="w-8 h-8 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                                    </svg>
                                  </div>
                                )}
                                <p className="text-sm font-medium text-gray-900 truncate" title={file.original_name}>
                                  {file.original_name}
                                </p>
                                <p className="text-xs text-gray-500 mb-2">
                                  {file.mime_type} • {new Date(file.created_at).toLocaleDateString()}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => handleMediaDelete(file.id)}
                                  className="w-full text-xs bg-red-50 text-red-700 hover:bg-red-100 px-2 py-1 rounded"
                                  disabled={isLoading}
                                >
                                  Delete
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Current Documents */}
                      {documents.length > 0 && (
                        <div className="mb-6">
                          <h5 className="text-md font-medium text-gray-800 mb-3">Admin Documents ({documents.length})</h5>
                          <div className="space-y-2">
                            {documents.map((doc, index) => (
                              <div key={doc.id || index} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                                <div className="flex items-center space-x-3">
                                  <svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                                  </svg>
                                  <div>
                                    <p className="text-sm font-medium text-gray-900">{doc.name}</p>
                                    {doc.size && (
                                      <p className="text-xs text-gray-500">{(doc.size / 1024 / 1024).toFixed(2)} MB</p>
                                    )}
                                  </div>
                                </div>
                                <a
                                  href={doc.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sm text-blue-600 hover:text-blue-800"
                                >
                                  View
                                </a>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Terms and Conditions */}
                    <div>
                      <label htmlFor="terms_conditions" className="block text-sm font-medium text-gray-700">
                        Terms and Conditions
                      </label>
                      <textarea
                        id="terms_conditions"
                        name="terms_conditions"
                        rows={4}
                        value={formData.terms_conditions}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm ${errors.terms_conditions ? 'border-red-300' : ''}`}
                        disabled={isLoading}
                        placeholder="Enter terms and conditions for this competition..."
                      />
                      {errors.terms_conditions && <p className="mt-1 text-sm text-red-600">{errors.terms_conditions}</p>}
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 mt-6">
                    <button
                      type="button"
                      className="inline-flex justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                      onClick={onClose}
                      disabled={isLoading}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="inline-flex justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Updating...
                        </>
                      ) : (
                        'Update Competition'
                      )}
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
