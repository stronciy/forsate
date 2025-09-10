'use client';

import { Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { XMarkIcon, BuildingOfficeIcon, EnvelopeIcon, PhoneIcon, GlobeAltIcon, MapPinIcon } from '@heroicons/react/24/outline';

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
  type?: 'business' | 'private';
  registrationDate: string;
  lastActivity: string;
  competitionsCount: number;
  totalRevenue: number;
  created_at?: string;
  updated_at?: string;
  commission_rate?: string;
  // Fields for private individuals
  individual_name?: string;
  individual_name_ar?: string;
  national_number?: string;
}

interface ViewOrganizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  organization: Organization | null;
}

export default function ViewOrganizationModal({ isOpen, onClose, organization }: ViewOrganizationModalProps) {
  if (!organization) return null;

  const getStatusBadge = (status: string) => {
    const baseClasses = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium';
    switch (status) {
      case 'active':
        return `${baseClasses} bg-green-100 text-green-800`;
      case 'pending_approval':
        return `${baseClasses} bg-yellow-100 text-yellow-800`;
      case 'pending_email_verification':
        return `${baseClasses} bg-orange-100 text-orange-800`;
      case 'blocked':
        return `${baseClasses} bg-red-100 text-red-800`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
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
              <Dialog.Panel className="w-full max-w-4xl transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all">
                <div className="flex items-center justify-between mb-6">
                  <Dialog.Title as="h3" className="text-lg font-medium leading-6 text-gray-900 flex items-center">
                    <BuildingOfficeIcon className="h-6 w-6 mr-2 text-red-600" />
                    Organization Details
                  </Dialog.Title>
                  <button
                    type="button"
                    className="rounded-md bg-white text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                    onClick={onClose}
                  >
                    <XMarkIcon className="h-6 w-6" />
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left Column - Basic Info */}
                  <div className="lg:col-span-2 space-y-6">
                    {/* Organization Header */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="text-xl font-semibold text-gray-900 mb-2">{organization.name}</h4>
                          {organization.name_ar && (
                            <p className="text-sm text-gray-600 mb-2" dir="rtl">Arabic Name: {organization.name_ar}</p>
                          )}
                          {organization.legal_name && organization.legal_name !== organization.name && (
                            <p className="text-sm text-gray-600 mb-2">Legal Name: {organization.legal_name}</p>
                          )}
                          {organization.legal_name_ar && (
                            <p className="text-sm text-gray-600 mb-2" dir="rtl">Legal Name (Arabic): {organization.legal_name_ar}</p>
                          )}
                          <div className="flex items-center space-x-4">
                            <span className={getStatusBadge(organization.status)}>
                              {organization.status === 'pending_approval' ? 'Pending Approval' :
                               organization.status === 'blocked' ? 'Blocked' :
                               organization.status.charAt(0).toUpperCase() + organization.status.slice(1)}
                            </span>
                            <span className="text-sm text-gray-500">
                              ID: {organization.id.slice(0, 8)}...
                            </span>
                          </div>
                        </div>
                        {organization.logo_url && (
                          <div className="ml-4">
                            <img
                              src={organization.logo_url}
                              alt={`${organization.name} logo`}
                              className="h-16 w-16 rounded-lg object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Registration Details */}
                    <div>
                      <h5 className="text-lg font-medium text-gray-900 mb-3">Registration Information</h5>
                      {organization.type === 'private' ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Individual Name</label>
                            <p className="mt-1 text-sm text-gray-900">{organization.individual_name || organization.name || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">National Number</label>
                            <p className="mt-1 text-sm text-gray-900">{organization.national_number || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Tax ID</label>
                            <p className="mt-1 text-sm text-gray-900">N/A</p>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Registration Number</label>
                            <p className="mt-1 text-sm text-gray-900">{organization.registration_number || 'N/A'}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Tax ID</label>
                            <p className="mt-1 text-sm text-gray-900">{organization.tax_id || 'N/A'}</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Contact Information */}
                    <div>
                      <h5 className="text-lg font-medium text-gray-900 mb-3">Contact Information</h5>
                      <div className="space-y-3">
                        <div className="flex items-center">
                          <EnvelopeIcon className="h-5 w-5 text-gray-400 mr-3" />
                          <span className="text-sm text-gray-900">{organization.email}</span>
                        </div>
                        <div className="flex items-center">
                          <PhoneIcon className="h-5 w-5 text-gray-400 mr-3" />
                          <span className="text-sm text-gray-900">{organization.phone}</span>
                        </div>
                        {organization.website && (
                          <div className="flex items-center">
                            <GlobeAltIcon className="h-5 w-5 text-gray-400 mr-3" />
                            <a
                              href={organization.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-red-600 hover:text-red-700"
                            >
                              {organization.website}
                            </a>
                          </div>
                        )}
                        {organization.address && (
                          <div className="flex items-start">
                            <MapPinIcon className="h-5 w-5 text-gray-400 mr-3 mt-0.5" />
                            <span className="text-sm text-gray-900">{organization.address}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Business Description */}
                    {organization.description && (
                      <div>
                        <h5 className="text-lg font-medium text-gray-900 mb-3">Business Description</h5>
                        <p className="text-sm text-gray-700 leading-relaxed">{organization.description}</p>
                      </div>
                    )}
                  </div>

                  {/* Right Column - Statistics & Timeline */}
                  <div className="space-y-6">
                    {/* Statistics */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h5 className="text-lg font-medium text-gray-900 mb-4">Statistics</h5>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700">Total Competitions</label>
                          <p className="mt-1 text-2xl font-semibold text-gray-900">{organization.competitionsCount}</p>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700">Total Revenue</label>
                          <p className="mt-1 text-2xl font-semibold text-green-600">
                            ${organization.totalRevenue.toLocaleString()}
                          </p>
                        </div>
                        {organization.commission_rate && (
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Commission Rate</label>
                            <p className="mt-1 text-lg font-semibold text-blue-600">
                              {(parseFloat(organization.commission_rate) * 100).toFixed(1)}%
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Timeline */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h5 className="text-lg font-medium text-gray-900 mb-4">Timeline</h5>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700">Registration Date</label>
                          <p className="mt-1 text-sm text-gray-900">{formatDate(organization.registrationDate)}</p>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700">Last Activity</label>
                          <p className="mt-1 text-sm text-gray-900">{formatDate(organization.lastActivity)}</p>
                        </div>
                        {organization.updated_at && (
                          <div>
                            <label className="block text-sm font-medium text-gray-700">Last Updated</label>
                            <p className="mt-1 text-sm text-gray-900">{formatDate(organization.updated_at)}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div className="mt-6 flex justify-end">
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
