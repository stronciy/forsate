'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from '@/components/layout/AdminLayout';
import { adminApi } from '@/lib/api';
import {
  ChartBarIcon,
  UsersIcon,
  TrophyIcon,
  BuildingOfficeIcon,
  CurrencyDollarIcon,
  EyeIcon,
  UserPlusIcon,
  NoSymbolIcon,
  ClockIcon,
} from '@heroicons/react/24/outline';

interface DashboardStats {
  totalOrganizations: number;
  activeCompetitions: number;
  totalUsers: number;
  totalRevenue: number;
  pendingApprovals: number;
  todayViews: number;
  activeUsers: number;
  blockedUsers: number;
  newUsersToday: number;
  pendingUsers: number;
  organizationsChange: string;
  competitionsChange: string;
  usersChange: string;
  revenueChange: string;
  pendingApprovalsChange: string;
  todayViewsChange: string;
  activeUsersChange: string;
  blockedUsersChange: string;
  newUsersTodayChange: string;
  pendingUsersChange: string;
}

interface ActivityLog {
  id: string;
  admin_email: string;
  action_type: string;
  target_type: string;
  target_id: string;
  description: string;
  created_at: string;
  admin_first_name?: string;
  admin_last_name?: string;
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [activitiesLoading, setActivitiesLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/');
      return;
    }

    // Fetch dashboard stats and activities
    fetchDashboardStats();
    fetchRecentActivity();
  }, [router]);

  const fetchDashboardStats = async () => {
    try {
      const token = localStorage.getItem('adminToken');

      // Try to fetch from real API first
      if (token && token !== 'demo-token') {
        try {
          const response = await adminApi.getDashboardStats();

          if (response.ok) {
            const result = await response.json();
            if (result.success) {
              setStats(result.data);
              setLoading(false);
              return;
            }
          }
        } catch (apiError) {
          console.error('Failed to fetch dashboard stats from API:', apiError);
          setStats({
            totalOrganizations: 0,
            activeCompetitions: 0,
            totalUsers: 0,
            totalRevenue: 0,
            pendingApprovals: 0,
            todayViews: 0,
            activeUsers: 0,
            blockedUsers: 0,
            newUsersToday: 0,
            pendingUsers: 0,
            // Default growth data
            organizationsChange: '0%',
            competitionsChange: '0%',
            usersChange: '0%',
            revenueChange: '0%',
            pendingApprovalsChange: '0',
            todayViewsChange: '0%',
            activeUsersChange: '0%',
            blockedUsersChange: '0',
            newUsersTodayChange: '0',
            pendingUsersChange: '0',
          });
          setLoading(false);
        }
      }
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
      setLoading(false);
    }
  };

  const fetchRecentActivity = async () => {
    try {
      const token = localStorage.getItem('adminToken');

      // Try to fetch from real API first
      if (token && token !== 'demo-token') {
        try {
          const response = await adminApi.getRecentActivity();

          if (response.ok) {
            const result = await response.json();
            if (result.success) {
              setActivities(result.data);
              setActivitiesLoading(false);
              return;
            }
          }
        } catch (apiError) {
          console.error('Failed to fetch recent activity from API:', apiError);
        }
      }

      // Fallback to empty array if API fails
      setActivities([]);
      setActivitiesLoading(false);
    } catch (error) {
      console.error('Failed to fetch recent activity:', error);
      setActivities([]);
      setActivitiesLoading(false);
    }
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

  // Helper function to determine change type
  const getChangeType = (change: string) => {
    if (change.startsWith('+') && !change.includes('0%') && !change.includes('+0')) {
      return 'positive';
    } else if (change.startsWith('-')) {
      return 'negative';
    }
    return 'neutral';
  };

  const statCards = [
    {
      name: 'Total Organizations',
      value: stats?.totalOrganizations || 0,
      icon: BuildingOfficeIcon,
      color: 'bg-blue-500',
      change: stats?.organizationsChange || '0%',
      changeType: getChangeType(stats?.organizationsChange || '0%'),
    },
    {
      name: 'Active Competitions',
      value: stats?.activeCompetitions || 0,
      icon: TrophyIcon,
      color: 'bg-green-500',
      change: stats?.competitionsChange || '0%',
      changeType: getChangeType(stats?.competitionsChange || '0%'),
    },
    {
      name: 'Total Users',
      value: stats?.totalUsers || 0,
      icon: UsersIcon,
      color: 'bg-purple-500',
      change: stats?.usersChange || '0%',
      changeType: getChangeType(stats?.usersChange || '0%'),
    },
    {
      name: 'Total Revenue',
      value: `$${(stats?.totalRevenue || 0).toLocaleString()}`,
      icon: CurrencyDollarIcon,
      color: 'bg-yellow-500',
      change: stats?.revenueChange || '0%',
      changeType: getChangeType(stats?.revenueChange || '0%'),
    },
    {
      name: 'Pending Approvals',
      value: stats?.pendingApprovals || 0,
      icon: ChartBarIcon,
      color: 'bg-red-500',
      change: stats?.pendingApprovalsChange || '0',
      changeType: getChangeType(stats?.pendingApprovalsChange || '0'),
    },
    {
      name: 'Today Views',
      value: stats?.todayViews || 0,
      icon: EyeIcon,
      color: 'bg-indigo-500',
      change: stats?.todayViewsChange || '0%',
      changeType: getChangeType(stats?.todayViewsChange || '0%'),
    },
    {
      name: 'Active Users',
      value: stats?.activeUsers || 0,
      icon: UsersIcon,
      color: 'bg-green-600',
      change: stats?.activeUsersChange || '0%',
      changeType: getChangeType(stats?.activeUsersChange || '0%'),
    },
    {
      name: 'Blocked Users',
      value: stats?.blockedUsers || 0,
      icon: NoSymbolIcon,
      color: 'bg-red-600',
      change: stats?.blockedUsersChange || '0',
      changeType: getChangeType(stats?.blockedUsersChange || '0'),
    },
    {
      name: 'New Users Today',
      value: stats?.newUsersToday || 0,
      icon: UserPlusIcon,
      color: 'bg-blue-600',
      change: stats?.newUsersTodayChange || '0',
      changeType: getChangeType(stats?.newUsersTodayChange || '0'),
    },
    {
      name: 'Pending Users',
      value: stats?.pendingUsers || 0,
      icon: ClockIcon,
      color: 'bg-orange-500',
      change: stats?.pendingUsersChange || '0',
      changeType: getChangeType(stats?.pendingUsersChange || '0'),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">
            Welcome to Dream Draw Admin Panel. Here's what's happening today.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {statCards.map((stat) => (
            <div
              key={stat.name}
              className="relative bg-white pt-5 px-4 pb-12 sm:pt-6 sm:px-6 shadow rounded-lg overflow-hidden"
            >
              <dt>
                <div className={`absolute ${stat.color} rounded-md p-3`}>
                  <stat.icon className="h-6 w-6 text-white" aria-hidden="true" />
                </div>
                <p className="ml-16 text-sm font-medium text-gray-500 truncate">
                  {stat.name}
                </p>
              </dt>
              <dd className="ml-16 pb-6 flex items-baseline sm:pb-7">
                <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                <p
                  className={`ml-2 flex items-baseline text-sm font-semibold ${
                    stat.changeType === 'positive' ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {stat.change}
                </p>
              </dd>
            </div>
          ))}
        </div>

        {/* Recent Activity */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              Recent Activity
            </h3>
            <div className="mt-5">
              <div className="flow-root">
                {activitiesLoading ? (
                  <div className="text-center py-4">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="mt-2 text-sm text-gray-500">Loading activity...</p>
                  </div>
                ) : activities.length === 0 ? (
                  <div className="text-center py-4">
                    <p className="text-sm text-gray-500">No recent activity</p>
                  </div>
                ) : (
                  <ul className="-mb-8">
                    {activities.map((activity, activityIdx) => {
                      const timeAgo = new Date(activity.created_at).toLocaleString();
                      const adminName = activity.admin_first_name && activity.admin_last_name 
                        ? `${activity.admin_first_name} ${activity.admin_last_name}`
                        : activity.admin_email;
                      
                      return (
                        <li key={activity.id}>
                          <div className="relative pb-8">
                            {activityIdx !== activities.length - 1 ? (
                              <span
                                className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200"
                                aria-hidden="true"
                              />
                            ) : null}
                            <div className="relative flex space-x-3">
                              <div>
                                <span className="h-8 w-8 rounded-full bg-indigo-500 flex items-center justify-center ring-8 ring-white">
                                  <ChartBarIcon className="h-5 w-5 text-white" aria-hidden="true" />
                                </span>
                              </div>
                              <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                                <div>
                                  <p className="text-sm text-gray-900">{activity.description}</p>
                                  <p className="text-xs text-gray-500">by {adminName}</p>
                                </div>
                                <div className="text-right text-sm whitespace-nowrap text-gray-500">
                                  {timeAgo}
                                </div>
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
