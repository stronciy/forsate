'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from '@/components/layout/AdminLayout';
import { adminApi, getApiUrl } from '@/lib/api';
import ViewOrganizationModal from '@/components/organizations/ViewOrganizationModal';
import EditOrganizationModal from '@/components/organizations/EditOrganizationModal';
import ConfirmationDialog from '@/components/organizations/ConfirmationDialog';

import {
  CheckIcon,
  XMarkIcon,
  EyeIcon,
  PencilIcon,
  MagnifyingGlassIcon,
  BuildingOfficeIcon,
} from '@heroicons/react/24/outline';

interface Organization {
  id: string;
  name: string;
  name_ar?: string;
  legal_name?: string;
  legal_name_ar?: string;
  registration_number?: string;
  tax_id?: string;
  email: string;
  email_verified?: boolean;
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

export default function Organizations() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentLanguage, setCurrentLanguage] = useState<'en' | 'ar'>('en'); // TODO: Get from context/localStorage

  // Modal states
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [selectedOrganization, setSelectedOrganization] = useState<Organization | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: string;
    orgId: string;
    orgName: string;
    newStatus: string;
  } | null>(null);

  const router = useRouter();

  // Helper function to get organization display name based on language
  const getOrganizationDisplayName = (org: Organization) => {
    if (currentLanguage === 'ar') {
      return org.name_ar || org.name; // Fallback to English if Arabic not available
    }
    return org.name;
  };

  // Helper function to get legal name based on language
  const getOrganizationLegalName = (org: Organization) => {
    if (currentLanguage === 'ar') {
      return org.legal_name_ar || org.legal_name; // Fallback to English if Arabic not available
    }
    return org.legal_name;
  };

  useEffect(() => {
    // Check authentication
    let token = localStorage.getItem('adminToken');
    if (!token) {
      // Set demo token for testing
      console.log('🔑 No token found, setting demo token');
      localStorage.setItem('adminToken', 'demo-token');
      token = 'demo-token';
    }

    fetchOrganizations();
  }, [router]);

  const fetchOrganizations = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      console.log('🔍 Fetching organizations with token:', token ? 'present' : 'missing');

      // Always try to fetch from real API first (including demo-token)
      try {
        console.log('📡 Making API request to organizations endpoint');
        const response = await adminApi.getOrganizations();

        console.log('📡 API Response status:', response.status, response.statusText);

        if (response.ok) {
          const result = await response.json();
          console.log('📡 API Response data:', result);

          if (result.success && result.data) {
            // Transform API data to match component interface
            const transformedOrgs = result.data.map((org: any) => ({
              id: org.id,
              name: org.name,
              name_ar: org.name_ar,
              legal_name: org.legal_name,
              legal_name_ar: org.legal_name_ar,
              registration_number: org.registration_number,
              tax_id: org.tax_id,
              email: org.email,
              phone: org.phone,
              website: org.website,
              address: org.address,
              description: org.description,
              logo_url: org.logo_url,
              status: org.status,
              registrationDate: org.created_at ? org.created_at.split('T')[0] : new Date().toISOString().split('T')[0],
              lastActivity: org.updated_at ? org.updated_at.split('T')[0] : new Date().toISOString().split('T')[0],
              competitionsCount: parseInt(org.competitions_count) || 0,
              totalRevenue: parseFloat(org.total_revenue) || 0,
              created_at: org.created_at,
              updated_at: org.updated_at,
              commission_rate: org.commission_rate,
              email_verified: org.email_verified,
              email_verified_at: org.email_verified_at
            }));

            console.log('✅ Loaded real organizations from API:', transformedOrgs.length);
            setOrganizations(transformedOrgs);
            setLoading(false);
            return;
          } else {
            console.log('❌ API response success=false or no data:', result);
          }
        } else {
          console.log('❌ API response not ok:', response.status, response.statusText);
          const errorText = await response.text();
          console.log('❌ Error response body:', errorText);
        }
      } catch (apiError) {
        console.log('❌ API error:', apiError);
        setOrganizations([]);
        setLoading(false);
      }
    } catch (error) {
      console.error('Failed to fetch organizations:', error);
      setLoading(false);
    }
  };

  const handleStatusChangeRequest = (orgId: string, newStatus: string) => {
    const org = organizations.find(o => o.id === orgId);
    if (!org) return;

    let actionType = '';
    if (newStatus === 'active' && (org.status === 'pending_approval' || org.status === 'pending_email_verification')) {
      actionType = 'approve';
    } else if (newStatus === 'blocked' && org.status === 'active') {
      actionType = 'block';
    } else if (newStatus === 'active' && org.status === 'blocked') {
      actionType = 'reactivate';
    }

    setConfirmAction({
      type: actionType,
      orgId,
      orgName: org.name,
      newStatus
    });
    setConfirmDialogOpen(true);
  };

  const handleStatusChange = async () => {
    if (!confirmAction) return;

    const { orgId, newStatus } = confirmAction;
    setActionLoading(orgId);

    try {
      const token = localStorage.getItem('adminToken');

      // Try to update via API first
      if (token) {
        try {
          const response = await adminApi.updateOrganizationStatus(
            orgId, 
            newStatus, 
            `Status changed to ${newStatus} via admin panel`
          );

          if (response.ok) {
            const result = await response.json();
            if (result.success) {
              // Refresh data from server to ensure consistency
              await fetchOrganizations();
              setConfirmDialogOpen(false);
              setConfirmAction(null);
              return;
            }
          }
        } catch (apiError) {
          console.log('API not available, updating locally only');
        }
      }

      // Fallback to local update only
      setOrganizations(prev =>
        prev.map(org =>
          org.id === orgId ? { ...org, status: newStatus as any } : org
        )
      );

      setConfirmDialogOpen(false);
      setConfirmAction(null);
    } catch (error) {
      console.error('Failed to update organization status:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleViewOrganization = (org: Organization) => {
    setSelectedOrganization(org);
    setViewModalOpen(true);
  };

  const handleEditOrganization = (org: Organization) => {
    setSelectedOrganization(org);
    setEditModalOpen(true);
  };

  const handleSaveOrganization = async (updatedOrganization: Organization) => {
    const token = localStorage.getItem('adminToken');

    if (token) {
      try {
        const response = await fetch(`${getApiUrl()}/admin/organizations/${updatedOrganization.id}/details`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token || 'demo-token'}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: updatedOrganization.name,
            name_ar: updatedOrganization.name_ar,
            legal_name: updatedOrganization.legal_name,
            legal_name_ar: updatedOrganization.legal_name_ar,
            registration_number: updatedOrganization.registration_number,
            tax_id: updatedOrganization.tax_id,
            email: updatedOrganization.email,
            phone: updatedOrganization.phone,
            website: updatedOrganization.website,
            address: updatedOrganization.address,
            description: updatedOrganization.description,
            logo_url: updatedOrganization.logo_url,
            commission_rate: updatedOrganization.commission_rate,
          }),
        });

        if (response.ok) {
          const result = await response.json();
          if (result.success) {
            // Update local state
            setOrganizations(prev =>
              prev.map(org =>
                org.id === updatedOrganization.id ? { ...org, ...updatedOrganization } : org
              )
            );

            return;
          }
        } else {
          const error = await response.json();
          throw new Error(error.error || 'Failed to update organization');
        }
      } catch (apiError) {
        console.error('API error:', apiError);
        throw apiError;
      }
    } else {
      // Demo mode - just update local state
      setOrganizations(prev =>
        prev.map(org =>
          org.id === updatedOrganization.id ? { ...org, ...updatedOrganization } : org
        )
      );
    }
  };

  const handleVerifyEmail = async (orgId: string) => {
    setActionLoading(`verify-${orgId}`);
    
    try {
      const token = localStorage.getItem('adminToken');
      
      if (token) {
        try {
          const response = await fetch(`/api/v1/organizations/admin/${orgId}/verify-email`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${token || 'demo-token'}`,
              'Content-Type': 'application/json',
            },
          });

          if (response.ok) {
            const result = await response.json();
            if (result.success) {
              // Refresh data from server to ensure consistency
              await fetchOrganizations();
              return;
            }
          }
        } catch (apiError) {
          console.log('API not available, updating locally only');
        }
      }

      // Fallback to local update only
      setOrganizations(prev =>
        prev.map(org =>
          org.id === orgId ? { ...org, status: 'active' as const, email_verified: true } : org
        )
      );
    } catch (error) {
      console.error('Failed to verify email:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredOrganizations = organizations.filter(org => {
    const matchesSearch = (org.name && org.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (org.name_ar && org.name_ar.includes(searchTerm)) ||
                         (org.email && org.email.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || org.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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

  if (loading) {
    return (
      <AdminLayout>
        <div className="px-4 sm:px-6 lg:px-8 py-8">
          <div className="sm:flex sm:items-center">
            <div className="sm:flex-auto">
              <div className="h-8 bg-gray-200 rounded w-48 animate-pulse"></div>
              <div className="mt-2 h-4 bg-gray-200 rounded w-96 animate-pulse"></div>
            </div>
          </div>

          <div className="mt-8 space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-white shadow rounded-lg p-6">
                <div className="animate-pulse">
                  <div className="flex items-center space-x-4">
                    <div className="h-12 w-12 bg-gray-200 rounded-full"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/3"></div>
                    </div>
                    <div className="h-6 w-20 bg-gray-200 rounded"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="sm:flex sm:items-center">
          <div className="sm:flex-auto">
            <h1 className="text-2xl font-bold text-gray-900">Organizations</h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage and monitor all registered organizations on the platform.
            </p>
          </div>
          <div className="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-700">Language:</span>
              <button
                onClick={() => setCurrentLanguage('en')}
                className={`px-3 py-1 text-xs font-medium rounded ${
                  currentLanguage === 'en'
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                EN
              </button>
              <button
                onClick={() => setCurrentLanguage('ar')}
                className={`px-3 py-1 text-xs font-medium rounded ${
                  currentLanguage === 'ar'
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                عربي
              </button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white shadow rounded-lg p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="search" className="block text-sm font-medium text-gray-700">
                Search Organizations
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  id="search"
                  className="focus:ring-red-500 focus:border-red-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md text-gray-900"
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label htmlFor="status" className="block text-sm font-medium text-gray-700">
                Filter by Status
              </label>
              <select
                id="status"
                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm rounded-md text-gray-900"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Statuses</option>
                <option value="pending_approval">Pending Approval</option>
                <option value="active">Active</option>
                <option value="blocked">Blocked</option>
              </select>
            </div>
          </div>
        </div>

        {filteredOrganizations.length === 0 ? (
          <div className="bg-white shadow rounded-lg p-12 text-center">
            <BuildingOfficeIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">No organizations found</h3>
            <p className="mt-2 text-sm text-gray-500">
              {searchTerm || statusFilter !== 'all'
                ? 'Try adjusting your search or filter criteria.'
                : 'No organizations have registered yet.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden lg:block bg-white shadow rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Organization
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Competitions
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Revenue
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Last Activity
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredOrganizations.map((org) => (
                <tr key={org.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900" dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}>
                        {getOrganizationDisplayName(org)}
                      </div>
                      {currentLanguage === 'en' && org.name_ar && (
                        <div className="text-xs text-gray-400" dir="rtl">{org.name_ar}</div>
                      )}
                      <div className="text-sm text-gray-500">{org.email}</div>
                      <div className="text-sm text-gray-500">{org.phone}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      org.type === 'business' ? 'bg-blue-100 text-blue-800' : 
                      org.type === 'private' ? 'bg-green-100 text-green-800' : 
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {org.type === 'business' ? 'Business' : 
                       org.type === 'private' ? 'Private' : 
                       'Unknown'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={getStatusBadge(org.status)}>
                      {org.status === 'pending_approval' ? 'Pending Approval' :
                       org.status === 'pending_email_verification' ? 'Pending Email Verification' :
                       org.status === 'blocked' ? 'Blocked' :
                       org.status.charAt(0).toUpperCase() + org.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {org.competitionsCount}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${org.totalRevenue.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(org.lastActivity).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end space-x-2">
                      <button
                        onClick={() => handleViewOrganization(org)}
                        className="text-indigo-600 hover:text-indigo-900"
                        title="View Details"
                      >
                        <EyeIcon className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleEditOrganization(org)}
                        className="text-gray-600 hover:text-gray-900"
                        title="Edit"
                      >
                        <PencilIcon className="h-5 w-5" />
                      </button>
                      {(org.status === 'pending_approval' || org.status === 'pending_email_verification') && (
                        <button
                          onClick={() => handleStatusChangeRequest(org.id, 'active')}
                          className="text-green-600 hover:text-green-900"
                          title="Approve"
                          disabled={actionLoading === org.id}
                        >
                          {actionLoading === org.id ? (
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-green-600"></div>
                          ) : (
                            <CheckIcon className="h-5 w-5" />
                          )}
                        </button>
                      )}
                      {org.status === 'pending_email_verification' && (
                        <button
                          onClick={() => handleVerifyEmail(org.id)}
                          className="text-blue-600 hover:text-blue-900"
                          title="Verify Email"
                          disabled={actionLoading === `verify-${org.id}`}
                        >
                          {actionLoading === `verify-${org.id}` ? (
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                          ) : (
                            <CheckIcon className="h-5 w-5" />
                          )}
                        </button>
                      )}
                      {org.status === 'active' && (
                        <button
                          onClick={() => handleStatusChangeRequest(org.id, 'blocked')}
                          className="text-red-600 hover:text-red-900"
                          title="Block"
                          disabled={actionLoading === org.id}
                        >
                          {actionLoading === org.id ? (
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-red-600"></div>
                          ) : (
                            <XMarkIcon className="h-5 w-5" />
                          )}
                        </button>
                      )}
                      {org.status === 'blocked' && (
                        <button
                          onClick={() => handleStatusChangeRequest(org.id, 'active')}
                          className="text-green-600 hover:text-green-900"
                          title="Reactivate"
                          disabled={actionLoading === org.id}
                        >
                          {actionLoading === org.id ? (
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-green-600"></div>
                          ) : (
                            <CheckIcon className="h-5 w-5" />
                          )}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
              </div>
        </div>

        {/* Mobile Card View */}
        <div className="lg:hidden space-y-4">
          {filteredOrganizations.map((org) => (
            <div key={org.id} className="bg-white shadow rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-medium text-gray-900" dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}>
                    {getOrganizationDisplayName(org)}
                  </h3>
                  {currentLanguage === 'en' && org.name_ar && (
                    <p className="text-sm text-gray-400" dir="rtl">{org.name_ar}</p>
                  )}
                  <p className="text-sm text-gray-600">{org.email}</p>
                  <p className="text-sm text-gray-600">{org.phone}</p>
                  <div className="mt-2 flex items-center space-x-4">
                    <span className={getStatusBadge(org.status)}>
                      {org.status === 'pending_approval' ? 'Pending Approval' :
                       org.status === 'pending_email_verification' ? 'Pending Email Verification' :
                       org.status === 'blocked' ? 'Blocked' :
                       org.status.charAt(0).toUpperCase() + org.status.slice(1)}
                    </span>
                    <span className="text-sm text-gray-500">
                      {org.competitionsCount} competitions
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex justify-end space-x-2">
                <button
                  onClick={() => handleViewOrganization(org)}
                  className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50"
                >
                  View
                </button>
                <button
                  onClick={() => handleEditOrganization(org)}
                  className="inline-flex items-center px-3 py-1.5 border border-gray-300 text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50"
                >
                  Edit
                </button>
                {(org.status === 'pending_approval' || org.status === 'pending_email_verification') && (
                  <button
                    onClick={() => handleStatusChangeRequest(org.id, 'active')}
                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded text-white bg-green-600 hover:bg-green-700"
                    disabled={actionLoading === org.id}
                  >
                    {actionLoading === org.id ? 'Processing...' : 'Approve'}
                  </button>
                )}
                {org.status === 'pending_email_verification' && (
                  <button
                    onClick={() => handleVerifyEmail(org.id)}
                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded text-white bg-blue-600 hover:bg-blue-700"
                    disabled={actionLoading === `verify-${org.id}`}
                  >
                    {actionLoading === `verify-${org.id}` ? 'Processing...' : 'Verify Email'}
                  </button>
                )}
                {org.status === 'active' && (
                  <button
                    onClick={() => handleStatusChangeRequest(org.id, 'blocked')}
                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded text-white bg-red-600 hover:bg-red-700"
                    disabled={actionLoading === org.id}
                  >
                    {actionLoading === org.id ? 'Processing...' : 'Block'}
                  </button>
                )}
                {org.status === 'blocked' && (
                  <button
                    onClick={() => handleStatusChangeRequest(org.id, 'active')}
                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded text-white bg-green-600 hover:bg-green-700"
                    disabled={actionLoading === org.id}
                  >
                    {actionLoading === org.id ? 'Processing...' : 'Reactivate'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
          </>
        )}
      </div>

      {/* View Organization Modal */}
      <ViewOrganizationModal
        isOpen={viewModalOpen}
        onClose={() => {
          setViewModalOpen(false);
          setSelectedOrganization(null);
        }}
        organization={selectedOrganization}
      />

      {/* Edit Organization Modal */}
      <EditOrganizationModal
        isOpen={editModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setSelectedOrganization(null);
        }}
        organization={selectedOrganization}
        onSave={handleSaveOrganization}
      />

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={confirmDialogOpen}
        onClose={() => {
          setConfirmDialogOpen(false);
          setConfirmAction(null);
        }}
        onConfirm={handleStatusChange}
        title={
          confirmAction?.type === 'approve' ? 'Approve Organization' :
          confirmAction?.type === 'block' ? 'Block Organization' :
          confirmAction?.type === 'reactivate' ? 'Reactivate Organization' :
          'Confirm Action'
        }
        message={
          confirmAction?.type === 'approve'
            ? `Are you sure you want to approve "${confirmAction.orgName}"? This will allow them to create competitions.`
            : confirmAction?.type === 'block'
            ? `Are you sure you want to block "${confirmAction.orgName}"? They will not be able to create new competitions.`
            : confirmAction?.type === 'reactivate'
            ? `Are you sure you want to reactivate "${confirmAction.orgName}"? They will be able to create competitions again.`
            : 'Are you sure you want to perform this action?'
        }
        confirmText={
          confirmAction?.type === 'approve' ? 'Approve' :
          confirmAction?.type === 'block' ? 'Block' :
          confirmAction?.type === 'reactivate' ? 'Reactivate' :
          'Confirm'
        }
        type={
          confirmAction?.type === 'approve' ? 'success' :
          confirmAction?.type === 'block' ? 'warning' :
          confirmAction?.type === 'reactivate' ? 'success' :
          'warning'
        }
        isLoading={actionLoading !== null}
      />
    </AdminLayout>
  );
}
