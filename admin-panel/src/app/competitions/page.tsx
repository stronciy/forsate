'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from '@/components/layout/AdminLayout';
import { adminApi, getApiUrl } from '@/lib/api';
import ViewCompetitionModal from '@/components/competitions/ViewCompetitionModal';
import EditCompetitionModal from '@/components/competitions/EditCompetitionModal';
import CompetitionActionDialog from '@/components/competitions/CompetitionActionDialog';
import CreateCompetitionModal from '@/components/competitions/CreateCompetitionModal';
import LiveStreamDialog from '@/components/competitions/LiveStreamDialog';
import { useToast } from '@/components/ui/ToastContainer';
import {
  PlayIcon,
  PauseIcon,
  StopIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  ClockIcon,
  VideoCameraIcon,
} from '@heroicons/react/24/outline';

interface Competition {
  id: string;
  title: string;
  title_ar?: string;
  description?: string;
  description_ar?: string;
  organization_name: string;
  organization_name_ar?: string;
  status: 'draft' | 'active' | 'paused' | 'stopped' | 'completed' | 'cancelled' | 'under_draw' | 'live';
  prize_value: number;
  prize_title: string;
  prize_title_ar?: string;
  ticket_price: number;
  sold_tickets: number;
  max_tickets: number;
  start_date: string;
  end_date: string;
  draw_date: string;
  created_at: string;
  updated_at: string;
}

export default function Competitions() {
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentLanguage, setCurrentLanguage] = useState<'en' | 'ar'>('en');

  // Modal states
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [actionDialogOpen, setActionDialogOpen] = useState(false);
  const [liveStreamDialogOpen, setLiveStreamDialogOpen] = useState(false);
  const [selectedCompetition, setSelectedCompetition] = useState<Competition | null>(null);
  const [currentAction, setCurrentAction] = useState<'activate' | 'pause' | 'stop' | 'delete' | 'under_draw' | 'live' | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const router = useRouter();
  const { addToast } = useToast();

  // Helper functions
  const getCompetitionDisplayTitle = (competition: Competition) => {
    if (currentLanguage === 'ar') {
      return competition.title_ar || competition.title;
    }
    return competition.title;
  };

  const getOrganizationDisplayName = (competition: Competition) => {
    if (currentLanguage === 'ar') {
      return competition.organization_name_ar || competition.organization_name;
    }
    return competition.organization_name;
  };

  const formatCurrency = (value: any): string => {
    const numValue = typeof value === 'number' ? value : parseFloat(value || '0');
    return isNaN(numValue) ? '0.00' : numValue.toFixed(2);
  };

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/');
      return;
    }

    fetchCompetitions();
  }, [router]);

  const fetchCompetitions = async () => {
    try {
      const token = localStorage.getItem('adminToken');

      // Try to fetch from real API first
      if (token && token !== 'demo-token') {
        try {
          const response = await adminApi.getCompetitions();

          if (response.ok) {
            const result = await response.json();
            if (result.success) {
              // Transform API data to match component interface
              const transformedComps = result.data.competitions.map((comp: any) => ({
                id: comp.id,
                title: comp.title,
                title_ar: comp.title_ar,
                description: comp.description,
                description_ar: comp.description_ar,
                organization_name: comp.organization_name,
                organization_name_ar: comp.organization_name_ar,
                status: comp.status,
                prize_value: typeof comp.prize_value === 'number' ? comp.prize_value : parseFloat(comp.prize_value) || 0,
                prize_title: comp.prize_title,
                prize_title_ar: comp.prize_title_ar,
                ticket_price: typeof comp.ticket_price === 'number' ? comp.ticket_price : parseFloat(comp.ticket_price) || 0,
                sold_tickets: typeof comp.sold_tickets === 'number' ? comp.sold_tickets : parseInt(comp.sold_tickets) || 0,
                max_tickets: typeof comp.max_tickets === 'number' ? comp.max_tickets : parseInt(comp.max_tickets) || 0,
                start_date: comp.start_date,
                end_date: comp.end_date,
                draw_date: comp.draw_date,
                created_at: comp.created_at,
                updated_at: comp.updated_at,
                ...comp // Include all other fields from API
              }));
              setCompetitions(transformedComps);
              setLoading(false);
              return;
            }
          }
        } catch (apiError) {
          console.error('Failed to fetch competitions from API:', apiError);
          setCompetitions([]);
          setLoading(false);
        }
      } else {
        // No fallback - work only with database
        setCompetitions([]);
        setLoading(false);
      }
    } catch (error) {
      console.error('Failed to fetch competitions:', error);
      setLoading(false);
    }
  };

  // Action handlers
  const handleViewCompetition = (competition: Competition) => {
    setSelectedCompetition(competition);
    setViewModalOpen(true);
  };

  const handleEditCompetition = (competition: Competition) => {
    setSelectedCompetition(competition);
    setEditModalOpen(true);
  };

  const handleCompetitionAction = (competition: Competition, action: 'activate' | 'pause' | 'stop' | 'delete' | 'under_draw' | 'live') => {
    setSelectedCompetition(competition);
    setCurrentAction(action);
    
    if (action === 'live') {
      setLiveStreamDialogOpen(true);
    } else {
      setActionDialogOpen(true);
    }
  };

  const handleActionConfirm = async (reason?: string) => {
    if (!selectedCompetition || !currentAction) return;

    setActionLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      let response;

      if (currentAction === 'delete') {
        response = await fetch(`${getApiUrl()}/admin/competitions/${selectedCompetition.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ reason }),
        });
      } else if (currentAction === 'under_draw') {
        // Set competition to under_draw status
        response = await fetch(`${getApiUrl()}/competition-status/${selectedCompetition.id}/under-draw`, {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ reason }),
        });

      } else {
        // For activate/pause/stop actions
        let newStatus;
        if (currentAction === 'activate') {
          newStatus = 'active';
        } else if (currentAction === 'pause') {
          newStatus = 'paused';
        } else {
          newStatus = 'stopped';
        }
        
        response = await fetch(`${getApiUrl()}/admin/competitions/${selectedCompetition.id}/status`, {
          method: 'PUT',
          headers: {
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status: newStatus, reason }),
        });
      }

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          // Refresh competitions table to get updated data from server
          await fetchCompetitions();
          
          setActionDialogOpen(false);
          setSelectedCompetition(null);
          setCurrentAction(null);
          
          // Show success message
          const actionName = currentAction === 'delete' ? 'deleted' : 
                           currentAction === 'activate' ? 'activated' :
                           currentAction === 'pause' ? 'paused' :
                           currentAction === 'stop' ? 'stopped' :
                           currentAction === 'under_draw' ? 'set to under draw' :
                           'updated';
          addToast({ type: 'success', title: 'Success', message: `Competition ${actionName} successfully` });
        }
      }
    } catch (error) {
      console.error('Error performing action:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleLiveStreamConfirm = async (youtubeUrl: string, streamDateTime: string) => {
    if (!selectedCompetition) return;

    setActionLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`${getApiUrl()}/competition-status/${selectedCompetition.id}/live`, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          youtubeStreamUrl: youtubeUrl, 
          streamDateTime: streamDateTime 
        }),
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Live stream started successfully:', result);
        
        // Refresh competitions table to get updated data from server
        await fetchCompetitions();
        
        // Close dialog and reset state
        setLiveStreamDialogOpen(false);
        setSelectedCompetition(null);
        setCurrentAction(null);
        
        // Show success message
        addToast({ type: 'success', title: 'Success', message: 'Live stream started successfully! Email notifications have been sent to all ticket holders.' });
      } else {
        const errorData = await response.json();
        console.error('Failed to start live stream:', errorData);
        alert(`Failed to start live stream: ${errorData.message || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error starting live stream:', error);
      alert(`Error starting live stream: ${error instanceof Error ? error.message : 'Please try again.'}`);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompetitionSave = async (updatedCompetition: Competition) => {
    // Update local state immediately for better UX
    setCompetitions(prev => prev.map(comp =>
      comp.id === updatedCompetition.id ? updatedCompetition : comp
    ));
    
    // Refresh from server to get accurate data including status updates
    try {
      await fetchCompetitions();
    } catch (refreshError) {
      console.log('Could not refresh from server after edit, using local update');
    }
    
    setEditModalOpen(false);
    setSelectedCompetition(null);
  };

  const handleCreateCompetition = async (competitionData: any) => {
    try {
      // Transform adminDocuments to the format expected by the API
      const transformedData = {
        ...competitionData,
        adminDocuments: competitionData.adminDocuments?.map((doc: any) => ({
          id: doc.id,
          name: doc.file.name,
          type: doc.type,
          size: doc.file.size,
          // Note: In a real implementation, files would be uploaded to a file storage service
          // and we would store the URLs here. For now, we'll store basic metadata.
          url: doc.preview || `placeholder-${doc.type}-${doc.id}`
        })) || []
      };

      const response = await adminApi.createCompetition(transformedData);

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          await fetchCompetitions();
          setCreateModalOpen(false);
        }
      } else {
        const errorData = await response.json();
        console.error('Failed to create competition:', errorData.message);
        throw new Error(errorData.message || 'Failed to create competition');
      }
    } catch (error) {
      console.error('Error creating competition:', error);
      throw error;
    }
  };

  const handleStatusChange = async (competitionId: string, action: string) => {
    try {
      const token = localStorage.getItem('adminToken');

      // Map action to status
      let newStatus = '';
      switch (action) {
        case 'activate':
          newStatus = 'active';
          break;
        case 'pause':
          newStatus = 'draft';
          break;
        case 'complete':
          newStatus = 'completed';
          break;
        case 'cancel':
          newStatus = 'cancelled';
          break;
        default:
          return;
      }

      // Try to update via API first
      if (token && token !== 'demo-token') {
        try {
          const response = await fetch(`${getApiUrl()}/admin/competitions/${competitionId}`, {
            method: 'PUT',
            headers: {
              'Authorization': 'Bearer ' + token,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ status: newStatus }),
          });

          if (response.ok) {
            const result = await response.json();
            if (result.success) {
              // Refresh competitions table to get updated status from server
              await fetchCompetitions();
              addToast({ type: 'success', title: 'Success', message: 'Competition status updated successfully' });
              return;
            }
          }
        } catch (apiError) {
          console.log('API not available, updating locally only');
          addToast({ type: 'warning', title: 'Warning', message: 'API not available, status updated locally only' });
        }
      }

      // Fallback to local update only
      setCompetitions(prev =>
        prev.map(comp =>
          comp.id === competitionId ? { ...comp, status: newStatus as any } : comp
        )
      );
      // Try to refresh from server to get accurate status
      try {
        await fetchCompetitions();
      } catch (refreshError) {
        console.log('Could not refresh from server, using local update');
      }
      addToast({ type: 'success', title: 'Success', message: 'Competition status updated locally' });
    } catch (error) {
      console.error('Failed to update competition status:', error);
      addToast({ type: 'error', title: 'Error', message: 'Failed to update competition status' });
    }
  };

  const handleDelete = async (competitionId: string) => {
    if (window.confirm('Are you sure you want to delete this competition?')) {
      try {
        const token = localStorage.getItem('adminToken');

        // Try to delete via API first
        if (token && token !== 'demo-token') {
          try {
            const response = await fetch(`${getApiUrl()}/admin/competitions/${competitionId}`, {
              method: 'DELETE',
              headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json',
              },
            });

            if (response.ok) {
              const result = await response.json();
              if (result.success) {
                // Refresh competitions table to get updated data from server
                await fetchCompetitions();
                addToast({ type: 'success', title: 'Success', message: 'Competition deleted successfully' });
                return;
              }
            }
          } catch (apiError) {
            console.log('API not available, deleting locally only');
          }
        }

        // Fallback to local delete only
        setCompetitions(prev => prev.filter(comp => comp.id !== competitionId));
        // Try to refresh from server to get accurate data
        try {
          await fetchCompetitions();
        } catch (refreshError) {
          console.log('Could not refresh from server, using local delete');
        }
        addToast({ type: 'success', title: 'Success', message: 'Competition deleted locally' });
      } catch (error) {
        console.error('Failed to delete competition:', error);
      }
    }
  };

  const filteredCompetitions = competitions.filter(comp => {
    const matchesSearch = comp.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (comp.title_ar && comp.title_ar.includes(searchTerm)) ||
                         comp.organization_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (comp.organization_name_ar && comp.organization_name_ar.includes(searchTerm));
    const matchesStatus = statusFilter === 'all' || comp.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    const baseClasses = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium';
    switch (status) {
      case 'active':
        return `${baseClasses} bg-green-100 text-green-800`;
      case 'draft':
        return `${baseClasses} bg-gray-100 text-gray-800`;
      case 'paused':
        return `${baseClasses} bg-yellow-100 text-yellow-800`;
      case 'stopped':
        return `${baseClasses} bg-red-100 text-red-800`;
      case 'completed':
        return `${baseClasses} bg-blue-100 text-blue-800`;
      case 'cancelled':
        return `${baseClasses} bg-red-100 text-red-800`;
      case 'under_draw':
        return `${baseClasses} bg-orange-100 text-orange-800`;
      case 'live':
        return `${baseClasses} bg-red-100 text-red-800`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`;
    }
  };

  const getProgressPercentage = (sold: number, max: number) => {
    return Math.round((sold / max) * 100);
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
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
            <h1 className="text-2xl font-bold text-gray-900">Competitions</h1>
            <p className="mt-1 text-sm text-gray-500">
              Monitor and manage all competitions across the platform.
            </p>
          </div>
          <div className="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setCreateModalOpen(true)}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                <PlusIcon className="-ml-1 mr-2 h-5 w-5" aria-hidden="true" />
                Add Competition
              </button>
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
                Search Competitions
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  id="search"
                  className="focus:ring-red-500 focus:border-red-500 block w-full pl-10 sm:text-sm border-gray-300 rounded-md text-gray-900"
                  placeholder="Search by title or organization..."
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
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>

        {/* Competitions Table */}
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Competition
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Progress
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Prize Value
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Dates
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredCompetitions.map((comp) => (
                <tr key={comp.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900" dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}>
                        {getCompetitionDisplayTitle(comp)}
                      </div>
                      {currentLanguage === 'en' && comp.title_ar && (
                        <div className="text-xs text-gray-400" dir="rtl">{comp.title_ar}</div>
                      )}
                      <div className="text-sm text-gray-500" dir={currentLanguage === 'ar' ? 'rtl' : 'ltr'}>
                        {getOrganizationDisplayName(comp)}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={getStatusBadge(comp.status)}>
                      {comp.status.charAt(0).toUpperCase() + comp.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {comp.sold_tickets} / {comp.max_tickets} tickets
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-red-600 h-2 rounded-full"
                        style={{ width: `${getProgressPercentage(comp.sold_tickets, comp.max_tickets)}%` }}
                      ></div>
                    </div>
                    <div className="text-xs text-gray-500">
                      {getProgressPercentage(comp.sold_tickets, comp.max_tickets)}% sold
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatCurrency(comp.prize_value)} JOD
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div>Start: {new Date(comp.start_date).toLocaleDateString()}</div>
                    <div>End: {new Date(comp.end_date).toLocaleDateString()}</div>
                    <div>Draw: {new Date(comp.draw_date).toLocaleDateString()}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end space-x-2">
                      <button
                        onClick={() => handleViewCompetition(comp)}
                        className="text-indigo-600 hover:text-indigo-900"
                        title="View Details"
                      >
                        <EyeIcon className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleEditCompetition(comp)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Edit"
                      >
                        <PencilIcon className="h-5 w-5" />
                      </button>
                      {comp.status === 'draft' && (
                        <button
                          onClick={() => handleCompetitionAction(comp, 'activate')}
                          className="text-green-600 hover:text-green-900"
                          title="Activate"
                        >
                          <PlayIcon className="h-5 w-5" />
                        </button>
                      )}
                      {comp.status === 'active' && (
                        <button
                          onClick={() => handleCompetitionAction(comp, 'pause')}
                          className="text-yellow-600 hover:text-yellow-900"
                          title="Pause"
                        >
                          <PauseIcon className="h-5 w-5" />
                        </button>
                      )}
                      {(comp.status === 'active' || comp.status === 'paused') && (
                        <button
                          onClick={() => handleCompetitionAction(comp, 'stop')}
                          className="text-orange-600 hover:text-orange-900"
                          title="Stop"
                        >
                          <StopIcon className="h-5 w-5" />
                        </button>
                      )}
                      {comp.status === 'active' && (
                        <button
                          onClick={() => handleCompetitionAction(comp, 'under_draw')}
                          className="text-orange-600 hover:text-orange-900"
                          title="Set Under Draw"
                        >
                          <ClockIcon className="h-5 w-5" />
                        </button>
                      )}
                      {comp.status === 'under_draw' && (
                        <button
                          onClick={() => handleCompetitionAction(comp, 'live')}
                          className="text-red-600 hover:text-red-900"
                          title="Start Live Stream"
                        >
                          <VideoCameraIcon className="h-5 w-5" />
                        </button>
                      )}
                      {comp.status !== 'completed' && (
                        <button
                          onClick={() => handleCompetitionAction(comp, 'delete')}
                          className="text-red-600 hover:text-red-900"
                          title="Delete"
                        >
                          <TrashIcon className="h-5 w-5" />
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
      </div>

      {/* Modals */}
      <ViewCompetitionModal
        isOpen={viewModalOpen}
        onClose={() => {
          setViewModalOpen(false);
          setSelectedCompetition(null);
        }}
        competitionId={selectedCompetition?.id || ''}
        currentLanguage={currentLanguage}
      />

      <EditCompetitionModal
        isOpen={editModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setSelectedCompetition(null);
        }}
        competition={selectedCompetition as any}
        onSave={handleCompetitionSave}
      />

      <CreateCompetitionModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSave={handleCreateCompetition}
      />

      <CompetitionActionDialog
        isOpen={actionDialogOpen}
        onClose={() => {
          setActionDialogOpen(false);
          setSelectedCompetition(null);
          setCurrentAction(null);
        }}
        competition={selectedCompetition}
        action={currentAction}
        onConfirm={handleActionConfirm}
        isLoading={actionLoading}
      />

      <LiveStreamDialog
        isOpen={liveStreamDialogOpen}
        onClose={() => {
          setLiveStreamDialogOpen(false);
          setSelectedCompetition(null);
          setCurrentAction(null);
        }}
        competition={selectedCompetition}
        onConfirm={handleLiveStreamConfirm}
        isLoading={actionLoading}
      />
    </AdminLayout>
  );
}
