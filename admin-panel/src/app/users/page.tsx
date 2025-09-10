'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from '@/components/layout/AdminLayout';
import { adminApi } from '@/lib/api';
import ViewUserModal from './ViewUserModal';
import EditUserModal from './EditUserModal';
import ConfirmationDialog from './ConfirmationDialog';

import {
  CheckIcon,
  XMarkIcon,
  EyeIcon,
  PencilIcon,
  MagnifyingGlassIcon,
  UserIcon,
  ShieldCheckIcon,
  ShieldExclamationIcon,
  NoSymbolIcon,
  CheckBadgeIcon,
} from '@heroicons/react/24/outline';

interface User {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  status: 'active' | 'suspended' | 'banned' | 'pending_verification';
  is_active: boolean;
  email_verified: boolean;
  phone_verified: boolean;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
  last_login?: string;
  total_tickets: number;
  total_orders: number;
  total_spent: number;
}

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState<'ASC' | 'DESC'>('DESC');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [limit] = useState(20);

  // Modal states
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: string;
    userId: string;
    userName: string;
    newStatus?: string;
  } | null>(null);

  const router = useRouter();

  // Helper function to get user display name
  const getUserDisplayName = (user: User) => {
    if (user.first_name || user.last_name) {
      return `${user.first_name || ''} ${user.last_name || ''}`.trim();
    }
    return user.email;
  };

  // Helper function to get status badge color
  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'suspended':
        return 'bg-yellow-100 text-yellow-800';
      case 'banned':
        return 'bg-red-100 text-red-800';
      case 'pending_verification':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Helper function to get status icon
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <ShieldCheckIcon className="h-4 w-4" />;
      case 'suspended':
        return <ShieldExclamationIcon className="h-4 w-4" />;
      case 'banned':
        return <NoSymbolIcon className="h-4 w-4" />;
      case 'pending_verification':
        return <CheckBadgeIcon className="h-4 w-4" />;
      default:
        return <UserIcon className="h-4 w-4" />;
    }
  };

  useEffect(() => {
    // Check authentication
    let token = localStorage.getItem('adminToken');
    if (!token) {
      console.log('🔑 No token found, setting demo token');
      localStorage.setItem('adminToken', 'demo-token');
      token = 'demo-token';
    }

    fetchUsers();
  }, [router, currentPage, searchTerm, statusFilter, sortBy, sortOrder]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      console.log('🔍 Fetching users with token:', token ? 'present' : 'missing');

      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: limit.toString(),
        sortBy,
        sortOrder,
      });

      // Add search and filter parameters only if they have values
      if (searchTerm.trim()) {
        params.append('search', searchTerm.trim());
      }
      if (statusFilter !== 'all') {
        params.append('status', statusFilter);
      }

      const response = await adminApi.getUsers(params.toString());

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('adminToken');
          window.location.href = 'https://admin.forsate.com';
          return;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log('📊 Users data received:', data);

      if (data.success) {
        setUsers(data.data.users);
        setTotalPages(data.data.pagination.totalPages);
        setTotalUsers(data.data.pagination.totalUsers);
      } else {
        console.error('❌ Failed to fetch users:', data.message);
      }
    } catch (error) {
      console.error('❌ Error fetching users:', error);
      setUsers([]);
      setTotalUsers(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  };

  const handleViewUser = (user: User) => {
    setSelectedUser(user);
    setViewModalOpen(true);
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setEditModalOpen(true);
  };

  const handleStatusChange = (user: User, newStatus: string) => {
    setConfirmAction({
      type: 'status_change',
      userId: user.id,
      userName: getUserDisplayName(user),
      newStatus,
    });
    setConfirmDialogOpen(true);
  };

  const handleDeleteUser = (user: User) => {
    setConfirmAction({
      type: 'delete',
      userId: user.id,
      userName: getUserDisplayName(user),
    });
    setConfirmDialogOpen(true);
  };

  const handleVerifyUser = (user: User) => {
    setConfirmAction({
      type: 'verify',
      userId: user.id,
      userName: getUserDisplayName(user),
    });
    setConfirmDialogOpen(true);
  };

  const executeAction = async () => {
    if (!confirmAction) return;

    try {
      setActionLoading(confirmAction.userId);
      const token = localStorage.getItem('adminToken');

      let response: Response | undefined;
      
      if (confirmAction.type === 'status_change') {
        response = await adminApi.updateUserStatus(confirmAction.userId, {
          status: confirmAction.newStatus,
          reason: 'Admin action',
        });
      } else if (confirmAction.type === 'delete') {
        response = await adminApi.deleteUser(confirmAction.userId);
      } else if (confirmAction.type === 'verify') {
        response = await adminApi.verifyUser(confirmAction.userId);
      }

      if (!response || !response.ok) {
        throw new Error(`HTTP error! status: ${response?.status || 'Unknown'}`);
      }

      const data = await response.json();
      if (data.success) {
        console.log('✅ Action completed successfully');
        await fetchUsers(); // Refresh the list
      } else {
        console.error('❌ Action failed:', data.message);
      }
    } catch (error) {
      console.error('❌ Error executing action:', error);
    } finally {
      setActionLoading(null);
      setConfirmDialogOpen(false);
      setConfirmAction(null);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
  };

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'ASC' ? 'DESC' : 'ASC');
    } else {
      setSortBy(field);
      setSortOrder('DESC');
    }
    setCurrentPage(1);
  };

  // Add debounced search effect
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (currentPage === 1) {
        fetchUsers();
      } else {
        setCurrentPage(1);
      }
    }, 300); // Debounce search

    return () => clearTimeout(timeoutId);
  }, [searchTerm, statusFilter]);

  // Since filtering is now done on the server, we don't need client-side filtering
  const filteredUsers = users;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
            <p className="text-gray-600">Manage and monitor user accounts</p>
          </div>
          <div className="text-sm text-gray-500">
            Total Users: {totalUsers}
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <form onSubmit={handleSearch} className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search users by name, email, or username..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </form>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
              }}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="blocked">Blocked</option>
              <option value="pending">Pending</option>
              <option value="pending_verification">Pending Verification</option>
            </select>

            {/* Sort */}
            <select
              value={`${sortBy}_${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split('_');
                setSortBy(field);
                setSortOrder(order as 'ASC' | 'DESC');
              }}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="created_at_DESC">Newest First</option>
               <option value="created_at_ASC">Oldest First</option>
               <option value="email_ASC">Email A-Z</option>
               <option value="email_DESC">Email Z-A</option>
               <option value="last_login_DESC">Last Login</option>
            </select>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('email')}
                      >
                        User
                        {sortBy === 'email' && (
                          <span className="ml-1">{sortOrder === 'ASC' ? '↑' : '↓'}</span>
                        )}
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Contact
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Verification
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Activity
                      </th>
                      <th 
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                        onClick={() => handleSort('created_at')}
                      >
                        Joined
                        {sortBy === 'created_at' && (
                          <span className="ml-1">{sortOrder === 'ASC' ? '↑' : '↓'}</span>
                        )}
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-10 w-10">
                              {user.avatar_url ? (
                                <img
                                  className="h-10 w-10 rounded-full object-cover"
                                  src={user.avatar_url}
                                  alt={getUserDisplayName(user)}
                                />
                              ) : (
                                <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                                  <UserIcon className="h-6 w-6 text-gray-600" />
                                </div>
                              )}
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">
                                {getUserDisplayName(user)}
                              </div>
                              <div className="text-sm text-gray-500">
                                {user.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">{user.email}</div>
                          {user.phone && (
                            <div className="text-sm text-gray-500">{user.phone}</div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadgeColor(user.status)}`}>
                            {getStatusIcon(user.status)}
                            <span className="ml-1 capitalize">{user.status}</span>
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div className="flex flex-col space-y-1">
                            <div className="flex items-center">
                              {user.email_verified ? (
                                <CheckIcon className="h-4 w-4 text-green-500 mr-1" />
                              ) : (
                                <XMarkIcon className="h-4 w-4 text-red-500 mr-1" />
                              )}
                              Email
                            </div>
                            {user.phone && (
                              <div className="flex items-center">
                                {user.phone_verified ? (
                                  <CheckIcon className="h-4 w-4 text-green-500 mr-1" />
                                ) : (
                                  <XMarkIcon className="h-4 w-4 text-red-500 mr-1" />
                                )}
                                Phone
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div className="flex flex-col space-y-1">
                            <div>Tickets: {user.total_tickets}</div>
                            <div>Orders: {user.total_orders}</div>
                            <div>Spent: ${user.total_spent}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          <div className="flex flex-col space-y-1">
                            <div>{new Date(user.created_at).toLocaleDateString()}</div>
                            {user.last_login && (
                              <div className="text-xs">
                                Last: {new Date(user.last_login).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex justify-end space-x-2">
                            <button
                              onClick={() => handleViewUser(user)}
                              className="text-blue-600 hover:text-blue-900 p-1 rounded"
                              title="View Details"
                            >
                              <EyeIcon className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleEditUser(user)}
                              className="text-green-600 hover:text-green-900 p-1 rounded"
                              title="Edit User"
                            >
                              <PencilIcon className="h-4 w-4" />
                            </button>
                            
                            {/* Status Change Dropdown */}
                            <div className="relative inline-block text-left">
                              <select
                                onChange={(e) => {
                                  if (e.target.value) {
                                    handleStatusChange(user, e.target.value);
                                    e.target.value = ''; // Reset select
                                  }
                                }}
                                className="text-xs border border-gray-300 rounded px-2 py-1 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                disabled={actionLoading === user.id}
                              >
                                <option value="">Change Status</option>
                                {user.status !== 'active' && <option value="active">Activate</option>}
                                {user.status !== 'suspended' && <option value="suspended">Suspend</option>}
                                {user.status !== 'banned' && <option value="banned">Ban</option>}
                                {user.status !== 'pending_verification' && <option value="pending_verification">Set Pending Verification</option>}
                              </select>
                            </div>
                            
                            {/* Verify Button */}
                            {(!user.email_verified || !user.phone_verified) && (
                              <button
                                onClick={() => handleVerifyUser(user)}
                                className="text-purple-600 hover:text-purple-900 p-1 rounded text-xs"
                                title="Verify User"
                                disabled={actionLoading === user.id}
                              >
                                Verify
                              </button>
                            )}
                            
                            {/* Delete Button */}
                            <button
                              onClick={() => handleDeleteUser(user)}
                              className="text-red-600 hover:text-red-900 p-1 rounded text-xs"
                              title="Delete User"
                              disabled={actionLoading === user.id}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
                  <div className="flex-1 flex justify-between sm:hidden">
                    <button
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                  <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm text-gray-700">
                        Showing{' '}
                        <span className="font-medium">{(currentPage - 1) * limit + 1}</span>
                        {' '}to{' '}
                        <span className="font-medium">
                          {Math.min(currentPage * limit, totalUsers)}
                        </span>
                        {' '}of{' '}
                        <span className="font-medium">{totalUsers}</span>
                        {' '}results
                      </p>
                    </div>
                    <div>
                      <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                        <button
                          onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                          disabled={currentPage === 1}
                          className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Previous
                        </button>
                        
                        {/* Page Numbers */}
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          let pageNum;
                          if (totalPages <= 5) {
                            pageNum = i + 1;
                          } else if (currentPage <= 3) {
                            pageNum = i + 1;
                          } else if (currentPage >= totalPages - 2) {
                            pageNum = totalPages - 4 + i;
                          } else {
                            pageNum = currentPage - 2 + i;
                          }
                          
                          return (
                            <button
                              key={pageNum}
                              onClick={() => setCurrentPage(pageNum)}
                              className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                currentPage === pageNum
                                  ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                                  : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                              }`}
                            >
                              {pageNum}
                            </button>
                          );
                        })}
                        
                        <button
                          onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                          disabled={currentPage === totalPages}
                          className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Next
                        </button>
                      </nav>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      
      {/* Modals */}
      {viewModalOpen && selectedUser && (
        <ViewUserModal
          user={selectedUser}
          isOpen={viewModalOpen}
          onClose={() => {
            setViewModalOpen(false);
            setSelectedUser(null);
          }}
        />
      )}
      
      {editModalOpen && selectedUser && (
        <EditUserModal
          user={selectedUser}
          isOpen={editModalOpen}
          onClose={() => {
            setEditModalOpen(false);
            setSelectedUser(null);
          }}
          onSave={async (userData: Partial<User>) => {
            // Handle user update logic here if needed
            await fetchUsers();
          }}
        />
      )}
      
      {confirmDialogOpen && confirmAction && (
        <ConfirmationDialog
          isOpen={confirmDialogOpen}
          title={`Confirm ${confirmAction.type === 'delete' ? 'Delete' : confirmAction.type === 'verify' ? 'Verify' : 'Status Change'}`}
          message={
            confirmAction.type === 'delete'
              ? `Are you sure you want to delete user "${confirmAction.userName}"? This action cannot be undone.`
              : confirmAction.type === 'verify'
              ? `Are you sure you want to verify user "${confirmAction.userName}"?`
              : `Are you sure you want to change the status of user "${confirmAction.userName}" to "${confirmAction.newStatus}"?`
          }
          confirmText={confirmAction.type === 'delete' ? 'Delete' : 'Confirm'}
          cancelText="Cancel"
          onConfirm={executeAction}
          onClose={() => {
             setConfirmDialogOpen(false);
             setConfirmAction(null);
           }}
          loading={actionLoading === confirmAction.userId}
        />
      )}
    </AdminLayout>
  );
}