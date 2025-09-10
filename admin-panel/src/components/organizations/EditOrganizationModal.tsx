'use client';

import { Fragment, useState, useEffect } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { XMarkIcon, BuildingOfficeIcon } from '@heroicons/react/24/outline';

interface Organization {
  id: string;
  name: string;
  name_ar?: string;
  legal_name?: string;
  legal_name_ar?: string;
  registration_number?: string;
  tax_id?: string;
  email: string;
  phone: string;
  website?: string;
  address?: string;
  description?: string;
  logo_url?: string;
  status: 'pending_approval' | 'pending_email_verification' | 'active' | 'blocked' | 'suspended';
  registrationDate: string;
  lastActivity: string;
  competitionsCount: number;
  totalRevenue: number;
  created_at?: string;
  updated_at?: string;
  commission_rate?: string;
}

interface EditOrganizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  organization: Organization | null;
  onSave: (updatedOrganization: Organization) => Promise<void>;
}

interface FormData {
  name: string;
  name_ar: string;
  legal_name: string;
  legal_name_ar: string;
  registration_number: string;
  tax_id: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  description: string;
  logo_url: string;
  commission_rate: string;
}

export default function EditOrganizationModal({ isOpen, onClose, organization, onSave }: EditOrganizationModalProps) {
  const [formData, setFormData] = useState<FormData>({
    name: '',
    name_ar: '',
    legal_name: '',
    legal_name_ar: '',
    registration_number: '',
    tax_id: '',
    email: '',
    phone: '',
    website: '',
    address: '',
    description: '',
    logo_url: '',
    commission_rate: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (organization) {
      setFormData({
        name: organization.name || '',
        name_ar: organization.name_ar || '',
        legal_name: organization.legal_name || '',
        legal_name_ar: organization.legal_name_ar || '',
        registration_number: organization.registration_number || '',
        tax_id: organization.tax_id || '',
        email: organization.email || '',
        phone: organization.phone || '',
        website: organization.website || '',
        address: organization.address || '',
        description: organization.description || '',
        logo_url: organization.logo_url || '',
        commission_rate: organization.commission_rate ? (parseFloat(organization.commission_rate) * 100).toString() : '',
      });
      setErrors({});
    }
  }, [organization]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Required fields
    if (!formData.name.trim()) newErrors.name = 'Organization name is required';
    if (!formData.legal_name.trim()) newErrors.legal_name = 'Legal name is required';
    if (!formData.registration_number.trim()) newErrors.registration_number = 'Registration number is required';
    if (!formData.tax_id.trim()) newErrors.tax_id = 'Tax ID is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    if (!formData.phone.trim()) newErrors.phone = 'Phone is required';
    if (!formData.address.trim()) newErrors.address = 'Address is required';
    if (!formData.description.trim()) newErrors.description = 'Description is required';

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Website validation (if provided)
    if (formData.website && formData.website.trim()) {
      try {
        new URL(formData.website);
      } catch {
        newErrors.website = 'Please enter a valid website URL';
      }
    }

    // Logo URL validation (if provided)
    if (formData.logo_url && formData.logo_url.trim()) {
      try {
        new URL(formData.logo_url);
      } catch {
        newErrors.logo_url = 'Please enter a valid logo URL';
      }
    }

    // Commission rate validation (if provided)
    if (formData.commission_rate && formData.commission_rate.trim()) {
      const rate = parseFloat(formData.commission_rate);
      if (isNaN(rate) || rate < 0 || rate > 100) {
        newErrors.commission_rate = 'Commission rate must be a number between 0 and 100';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm() || !organization) {
      return;
    }

    setIsLoading(true);

    try {
      const updatedOrganization: Organization = {
        ...organization,
        ...formData,
        commission_rate: formData.commission_rate ? (parseFloat(formData.commission_rate) / 100).toString() : organization.commission_rate,
      };

      await onSave(updatedOrganization);
      onClose();
    } catch (error) {
      console.error('Error updating organization:', error);
      setErrors({ general: 'Failed to update organization. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  if (!organization) return null;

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
                  <Dialog.Title as="h3" className="text-lg font-medium leading-6 text-gray-900 flex items-center">
                    <BuildingOfficeIcon className="h-6 w-6 mr-2 text-red-600" />
                    Edit Organization
                  </Dialog.Title>
                  <button
                    type="button"
                    className="rounded-md bg-white text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                    onClick={handleClose}
                    disabled={isLoading}
                  >
                    <XMarkIcon className="h-6 w-6" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  {errors.general && (
                    <div className="bg-red-50 border border-red-200 rounded-md p-4">
                      <div className="flex">
                        <div className="flex-shrink-0">
                          <XMarkIcon className="h-5 w-5 text-red-400" />
                        </div>
                        <div className="ml-3">
                          <p className="text-sm text-red-800">{errors.general}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    {/* Organization Name */}
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                        Organization Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900 ${errors.name ? 'border-red-300' : ''}`}
                        disabled={isLoading}
                      />
                      {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
                    </div>

                    {/* Legal Name */}
                    <div>
                      <label htmlFor="legal_name" className="block text-sm font-medium text-gray-700">
                        Legal Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="legal_name"
                        name="legal_name"
                        value={formData.legal_name}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900 ${errors.legal_name ? 'border-red-300' : ''}`}
                        disabled={isLoading}
                      />
                      {errors.legal_name && <p className="mt-1 text-sm text-red-600">{errors.legal_name}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    {/* Organization Name (Arabic) */}
                    <div>
                      <label htmlFor="name_ar" className="block text-sm font-medium text-gray-700">
                        Organization Name (Arabic) / اسم المؤسسة
                      </label>
                      <input
                        type="text"
                        id="name_ar"
                        name="name_ar"
                        value={formData.name_ar}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900 ${errors.name_ar ? 'border-red-300' : ''}`}
                        disabled={isLoading}
                        dir="rtl"
                        placeholder="اسم المؤسسة بالعربية"
                      />
                      {errors.name_ar && <p className="mt-1 text-sm text-red-600">{errors.name_ar}</p>}
                    </div>

                    {/* Legal Name (Arabic) */}
                    <div>
                      <label htmlFor="legal_name_ar" className="block text-sm font-medium text-gray-700">
                        Legal Name (Arabic) / الاسم القانوني
                      </label>
                      <input
                        type="text"
                        id="legal_name_ar"
                        name="legal_name_ar"
                        value={formData.legal_name_ar}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900 ${errors.legal_name_ar ? 'border-red-300' : ''}`}
                        disabled={isLoading}
                        dir="rtl"
                        placeholder="الاسم القانوني بالعربية"
                      />
                      {errors.legal_name_ar && <p className="mt-1 text-sm text-red-600">{errors.legal_name_ar}</p>}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    {/* Registration Number */}
                    <div>
                      <label htmlFor="registration_number" className="block text-sm font-medium text-gray-700">
                        Registration Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="registration_number"
                        name="registration_number"
                        value={formData.registration_number}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900 ${errors.registration_number ? 'border-red-300' : ''}`}
                        disabled={isLoading}
                      />
                      {errors.registration_number && <p className="mt-1 text-sm text-red-600">{errors.registration_number}</p>}
                    </div>

                    {/* Tax ID */}
                    <div>
                      <label htmlFor="tax_id" className="block text-sm font-medium text-gray-700">
                        Tax ID <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="tax_id"
                        name="tax_id"
                        value={formData.tax_id}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900 ${errors.tax_id ? 'border-red-300' : ''}`}
                        disabled={isLoading}
                      />
                      {errors.tax_id && <p className="mt-1 text-sm text-red-600">{errors.tax_id}</p>}
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900 ${errors.email ? 'border-red-300' : ''}`}
                      disabled={isLoading}
                    />
                    {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
                  </div>

                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    {/* Phone */}
                    <div>
                      <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                        Phone Number <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        id="phone"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900 ${errors.phone ? 'border-red-300' : ''}`}
                        disabled={isLoading}
                      />
                      {errors.phone && <p className="mt-1 text-sm text-red-600">{errors.phone}</p>}
                    </div>

                    {/* Website */}
                    <div>
                      <label htmlFor="website" className="block text-sm font-medium text-gray-700">
                        Website
                      </label>
                      <input
                        type="url"
                        id="website"
                        name="website"
                        value={formData.website}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900 ${errors.website ? 'border-red-300' : ''}`}
                        disabled={isLoading}
                        placeholder="https://www.example.com"
                      />
                      {errors.website && <p className="mt-1 text-sm text-red-600">{errors.website}</p>}
                    </div>

                    {/* Commission Rate */}
                    <div>
                      <label htmlFor="commission_rate" className="block text-sm font-medium text-gray-700">
                        Commission Rate (%)
                      </label>
                      <input
                        type="number"
                        id="commission_rate"
                        name="commission_rate"
                        min="0"
                        max="100"
                        step="0.1"
                        value={formData.commission_rate}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900 ${errors.commission_rate ? 'border-red-300' : ''}`}
                        disabled={isLoading}
                        placeholder="10.0"
                      />
                      {errors.commission_rate && <p className="mt-1 text-sm text-red-600">{errors.commission_rate}</p>}
                    </div>
                  </div>

                  {/* Address */}
                  <div>
                    <label htmlFor="address" className="block text-sm font-medium text-gray-700">
                      Address <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="address"
                      name="address"
                      rows={3}
                      value={formData.address}
                      onChange={handleInputChange}
                      className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900 ${errors.address ? 'border-red-300' : ''}`}
                      disabled={isLoading}
                    />
                    {errors.address && <p className="mt-1 text-sm text-red-600">{errors.address}</p>}
                  </div>

                  {/* Description */}
                  <div>
                    <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                      Business Description <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      rows={4}
                      value={formData.description}
                      onChange={handleInputChange}
                      className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900 ${errors.description ? 'border-red-300' : ''}`}
                      disabled={isLoading}
                    />
                    {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
                  </div>

                  {/* Logo URL */}
                  <div>
                    <label htmlFor="logo_url" className="block text-sm font-medium text-gray-700">
                      Logo URL
                    </label>
                    <input
                      type="url"
                      id="logo_url"
                      name="logo_url"
                      value={formData.logo_url}
                      onChange={handleInputChange}
                      className={`mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900 ${errors.logo_url ? 'border-red-300' : ''}`}
                      disabled={isLoading}
                      placeholder="https://www.example.com/logo.png"
                    />
                    {errors.logo_url && <p className="mt-1 text-sm text-red-600">{errors.logo_url}</p>}
                  </div>

                  {/* Footer */}
                  <div className="flex justify-end space-x-3 pt-6">
                    <button
                      type="button"
                      className="inline-flex justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50"
                      onClick={handleClose}
                      disabled={isLoading}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="inline-flex justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Saving...
                        </>
                      ) : (
                        'Save Changes'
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
