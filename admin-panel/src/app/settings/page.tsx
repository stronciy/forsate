'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from '@/components/layout/AdminLayout';
import { useForm } from 'react-hook-form';
import { getApiUrl } from '@/lib/api';
import {
  CogIcon,
  BellIcon,
  ShieldCheckIcon,
  CurrencyDollarIcon,
  GlobeAltIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';

interface Settings {
  platform: {
    siteName: string;
    siteDescription: string;
    supportEmail: string;
    maintenanceMode: boolean;
  };
  payments: {
    minTicketPrice: number;
    maxTicketPrice: number;
    platformFeePercentage: number;
    paymentMethods: string[];
  };
  notifications: {
    emailNotifications: boolean;
    smsNotifications: boolean;
    pushNotifications: boolean;
    adminAlerts: boolean;
  };
  security: {
    requireEmailVerification: boolean;
    maxLoginAttempts: number;
    sessionTimeout: number;
    twoFactorAuth: boolean;
  };
  localization: {
    defaultLanguage: string;
    supportedLanguages: string[];
    timezone: string;
    currency: string;
  };
}

export default function Settings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('platform');
  const [clearing, setClearing] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const router = useRouter();

  // API base URL
  const API_BASE_URL = getApiUrl();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<Settings>();

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/');
      return;
    }

    fetchSettings();
  }, [router]);

  const fetchSettings = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/');
        return;
      }

      // Fetch settings from API
      const response = await fetch(`${API_BASE_URL}/admin/settings`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.status === 401) {
        localStorage.removeItem('adminToken');
        router.push('/');
        return;
      }

      let settingsData: Settings;

      if (response.ok) {
        const result = await response.json();
        if (result.success && result.data && result.data.length > 0) {
          // Transform API data to Settings interface
          const apiSettings = result.data;
          const settingsMap = apiSettings.reduce((acc: any, setting: any) => {
            acc[setting.key] = setting.value;
            return acc;
          }, {});

          settingsData = {
            platform: {
              siteName: settingsMap.site_name || '',
              siteDescription: settingsMap.site_description || '',
              supportEmail: settingsMap.support_email || '',
              maintenanceMode: settingsMap.maintenance_mode === 'true' || false,
            },
            payments: {
              minTicketPrice: parseFloat(settingsMap.min_ticket_price) || 0,
              maxTicketPrice: parseFloat(settingsMap.max_ticket_price) || 0,
              platformFeePercentage: parseFloat(settingsMap.platform_fee_percentage) || 0,
              paymentMethods: settingsMap.payment_methods ? JSON.parse(settingsMap.payment_methods) : [],
            },
            notifications: {
              emailNotifications: settingsMap.email_notifications === 'true' || false,
              smsNotifications: settingsMap.sms_notifications === 'true' || false,
              pushNotifications: settingsMap.push_notifications === 'true' || false,
              adminAlerts: settingsMap.admin_alerts === 'true' || false,
            },
            security: {
              requireEmailVerification: settingsMap.require_email_verification === 'true' || false,
              maxLoginAttempts: parseInt(settingsMap.max_login_attempts) || 0,
              sessionTimeout: parseInt(settingsMap.session_timeout) || 0,
              twoFactorAuth: settingsMap.two_factor_auth === 'true' || false,
            },
            localization: {
              defaultLanguage: settingsMap.default_language || 'en',
              supportedLanguages: settingsMap.supported_languages ? JSON.parse(settingsMap.supported_languages) : [],
              timezone: settingsMap.timezone || '',
              currency: settingsMap.currency || '',
            },
          };
        } else {
          // No settings found, use defaults
          settingsData = {
            platform: {
              siteName: '',
              siteDescription: '',
              supportEmail: '',
              maintenanceMode: false,
            },
            payments: {
              minTicketPrice: 0,
              maxTicketPrice: 0,
              platformFeePercentage: 0,
              paymentMethods: [],
            },
            notifications: {
              emailNotifications: false,
              smsNotifications: false,
              pushNotifications: false,
              adminAlerts: false,
            },
            security: {
              requireEmailVerification: false,
              maxLoginAttempts: 0,
              sessionTimeout: 0,
              twoFactorAuth: false,
            },
            localization: {
              defaultLanguage: 'en',
              supportedLanguages: [],
              timezone: '',
              currency: '',
            },
          };
        }
      } else {
        // API call failed, use defaults
        settingsData = {
          platform: {
            siteName: '',
            siteDescription: '',
            supportEmail: '',
            maintenanceMode: false,
          },
          payments: {
            minTicketPrice: 0,
            maxTicketPrice: 0,
            platformFeePercentage: 0,
            paymentMethods: [],
          },
          notifications: {
            emailNotifications: false,
            smsNotifications: false,
            pushNotifications: false,
            adminAlerts: false,
          },
          security: {
            requireEmailVerification: false,
            maxLoginAttempts: 0,
            sessionTimeout: 0,
            twoFactorAuth: false,
          },
          localization: {
            defaultLanguage: 'en',
            supportedLanguages: [],
            timezone: '',
            currency: '',
          },
        };
      }

      setSettings(settingsData);
      reset(settingsData);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch settings:', error);
      // Use default settings on error
      const defaultSettings: Settings = {
        platform: {
          siteName: '',
          siteDescription: '',
          supportEmail: '',
          maintenanceMode: false,
        },
        payments: {
          minTicketPrice: 0,
          maxTicketPrice: 0,
          platformFeePercentage: 0,
          paymentMethods: [],
        },
        notifications: {
          emailNotifications: false,
          smsNotifications: false,
          pushNotifications: false,
          adminAlerts: false,
        },
        security: {
          requireEmailVerification: false,
          maxLoginAttempts: 0,
          sessionTimeout: 0,
          twoFactorAuth: false,
        },
        localization: {
          defaultLanguage: 'en',
          supportedLanguages: [],
          timezone: '',
          currency: '',
        },
      };
      setSettings(defaultSettings);
      reset(defaultSettings);
      setLoading(false);
    }
  };

  const onSubmit = async (data: Settings) => {
    setSaving(true);

    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/');
        return;
      }

      // Transform Settings interface to API format
      const settingsToUpdate = [
        // Platform settings
        { key: 'site_name', value: data.platform.siteName },
        { key: 'site_description', value: data.platform.siteDescription },
        { key: 'support_email', value: data.platform.supportEmail },
        { key: 'maintenance_mode', value: data.platform.maintenanceMode.toString() },
        
        // Payment settings
        { key: 'min_ticket_price', value: data.payments.minTicketPrice.toString() },
        { key: 'max_ticket_price', value: data.payments.maxTicketPrice.toString() },
        { key: 'platform_fee_percentage', value: data.payments.platformFeePercentage.toString() },
        { key: 'payment_methods', value: JSON.stringify(data.payments.paymentMethods) },
        
        // Notification settings
        { key: 'email_notifications', value: data.notifications.emailNotifications.toString() },
        { key: 'sms_notifications', value: data.notifications.smsNotifications.toString() },
        { key: 'push_notifications', value: data.notifications.pushNotifications.toString() },
        { key: 'admin_alerts', value: data.notifications.adminAlerts.toString() },
        
        // Security settings
        { key: 'require_email_verification', value: data.security.requireEmailVerification.toString() },
        { key: 'max_login_attempts', value: data.security.maxLoginAttempts.toString() },
        { key: 'session_timeout', value: data.security.sessionTimeout.toString() },
        { key: 'two_factor_auth', value: data.security.twoFactorAuth.toString() },
        
        // Localization settings
        { key: 'default_language', value: data.localization.defaultLanguage },
        { key: 'supported_languages', value: JSON.stringify(data.localization.supportedLanguages) },
        { key: 'timezone', value: data.localization.timezone },
        { key: 'currency', value: data.localization.currency },
      ];

      // Bulk update settings
      const response = await fetch(`${API_BASE_URL}/admin/settings/bulk`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ settings: settingsToUpdate }),
      });

      if (response.status === 401) {
        localStorage.removeItem('adminToken');
        router.push('/');
        return;
      }

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          alert('Settings saved successfully!');
          // Refresh settings to get updated data
          await fetchSettings();
        } else {
          alert('Error saving settings: ' + (result.message || 'Unknown error'));
        }
      } else {
        const error = await response.json();
        alert('Error saving settings: ' + (error.message || 'Unknown error'));
      }

    } catch (error) {
      console.error('Failed to save settings:', error);
      alert('Error saving settings: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setSaving(false);
    }
  };

  const handleClearDatabase = async () => {
    setClearing(true);
    
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/admin/database/clear`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const result = await response.json();
        alert('Database cleared successfully! Deleted records: ' + JSON.stringify(result.data.deletedCounts));
      } else {
        const error = await response.json();
        alert('Error clearing database: ' + (error.message || 'Unknown error'));
      }
    } catch (error) {
      console.error('Failed to clear database:', error);
      alert('Error clearing database: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setClearing(false);
      setShowConfirmDialog(false);
    }
  };



  const tabs = [
    { id: 'platform', name: 'Platform', icon: CogIcon },
    { id: 'payments', name: 'Payments', icon: CurrencyDollarIcon },
    { id: 'notifications', name: 'Notifications', icon: BellIcon },
    { id: 'security', name: 'Security', icon: ShieldCheckIcon },
    { id: 'localization', name: 'Localization', icon: GlobeAltIcon },
    { id: 'database', name: 'Database', icon: TrashIcon },
  ];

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
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="mt-1 text-sm text-gray-500">
            Configure global platform settings and preferences.
          </p>
        </div>

        <div className="bg-white shadow rounded-lg">
          {/* Tabs */}
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8 px-6">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`${
                      activeTab === tab.id
                        ? 'border-red-500 text-red-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
                  >
                    <Icon className="h-5 w-5 mr-2" />
                    {tab.name}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="p-6">
            {/* Platform Settings */}
            {activeTab === 'platform' && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Site Name</label>
                  <input
                    type="text"
                    {...register('platform.siteName', { required: 'Site name is required' })}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                  />
                  {errors.platform?.siteName && (
                    <p className="mt-1 text-sm text-red-600">{errors.platform.siteName.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Site Description</label>
                  <textarea
                    {...register('platform.siteDescription')}
                    rows={3}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Support Email</label>
                  <input
                    type="email"
                    {...register('platform.supportEmail', { required: 'Support email is required' })}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    {...register('platform.maintenanceMode')}
                    className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
                  />
                  <label className="ml-2 block text-sm text-gray-900">
                    Enable Maintenance Mode
                  </label>
                </div>
              </div>
            )}

            {/* Payment Settings */}
            {activeTab === 'payments' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Min Ticket Price ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      {...register('payments.minTicketPrice', { required: true, min: 0.01 })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Max Ticket Price ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      {...register('payments.maxTicketPrice', { required: true, min: 0.01 })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Platform Fee (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    {...register('payments.platformFeePercentage', { required: true, min: 0, max: 100 })}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                  />
                </div>
              </div>
            )}

            {/* Notification Settings */}
            {activeTab === 'notifications' && (
              <div className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      {...register('notifications.emailNotifications')}
                      className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Email Notifications
                    </label>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      {...register('notifications.smsNotifications')}
                      className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      SMS Notifications
                    </label>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      {...register('notifications.pushNotifications')}
                      className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Push Notifications
                    </label>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      {...register('notifications.adminAlerts')}
                      className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Admin Alerts
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Security Settings */}
            {activeTab === 'security' && (
              <div className="space-y-6">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    {...register('security.requireEmailVerification')}
                    className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
                  />
                  <label className="ml-2 block text-sm text-gray-900">
                    Require Email Verification
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Max Login Attempts</label>
                  <input
                    type="number"
                    {...register('security.maxLoginAttempts', { required: true, min: 1 })}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Session Timeout (minutes)</label>
                  <input
                    type="number"
                    {...register('security.sessionTimeout', { required: true, min: 5 })}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    {...register('security.twoFactorAuth')}
                    className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
                  />
                  <label className="ml-2 block text-sm text-gray-900">
                    Enable Two-Factor Authentication
                  </label>
                </div>
              </div>
            )}

            {/* Localization Settings */}
            {activeTab === 'localization' && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Default Language</label>
                  <select
                    {...register('localization.defaultLanguage')}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                  >
                    <option value="en">English</option>
                    <option value="ar">Arabic</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Timezone</label>
                  <select
                    {...register('localization.timezone')}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                  >
                    <option value="Asia/Amman">Asia/Amman</option>
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">America/New_York</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Currency</label>
                  <select
                    {...register('localization.currency')}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                  >
                    <option value="USD">USD</option>
                    <option value="JOD">JOD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>
              </div>
            )}

            {/* Database Settings */}
            {activeTab === 'database' && (
              <div className="space-y-6">
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                  <div className="flex">
                    <ExclamationTriangleIcon className="h-5 w-5 text-yellow-400" />
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-yellow-800">
                        Warning!
                      </h3>
                      <div className="mt-2 text-sm text-yellow-700">
                        <p>
                          The database cleanup function will delete ALL data from the following tables:
                        </p>
                        <ul className="list-disc list-inside mt-2">
                          <li>Users</li>
                          <li>Organizations</li>
                          <li>Competitions</li>
                          <li>Tickets</li>
                          <li>Transactions</li>
                          <li>Notifications</li>
                          <li>User Sessions</li>
                          <li>Activity Logs</li>
                        </ul>
                        <p className="mt-2 font-medium">
                          Site settings and email configurations will be preserved.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-red-50 border border-red-200 rounded-md p-4">
                  <div className="flex">
                    <TrashIcon className="h-5 w-5 text-red-400" />
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-red-800">
                        Database Cleanup
                      </h3>
                      <div className="mt-2 text-sm text-red-700">
                        <p>
                          This action is irreversible! All data will be permanently deleted.
                        </p>
                      </div>
                      <div className="mt-4">
                        <button
                          type="button"
                          onClick={() => setShowConfirmDialog(true)}
                          disabled={clearing}
                          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
                        >
                          <TrashIcon className="h-4 w-4 mr-2" />
                          {clearing ? 'Clearing...' : 'Clear Database'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}



            {/* Save Button */}
            {activeTab !== 'database' && (
              <div className="pt-6 border-t border-gray-200">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            )}
          </form>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {showConfirmDialog && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3 text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
                <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mt-4">
Confirm Database Clearing
              </h3>
              <div className="mt-2 px-7 py-3">
                <p className="text-sm text-gray-500">
                  Are you sure you want to clear the database? This action will delete all user data, organizations, giveaways and other information. This action is irreversible.
                </p>
              </div>
              <div className="items-center px-4 py-3">
                <button
                  onClick={handleClearDatabase}
                  disabled={clearing}
                  className="px-4 py-2 bg-red-500 text-white text-base font-medium rounded-md w-full shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-300 disabled:opacity-50 mb-2"
                >
                  {clearing ? 'Clearing...' : 'Yes, clear database'}
                </button>
                <button
                  onClick={() => setShowConfirmDialog(false)}
                  disabled={clearing}
                  className="px-4 py-2 bg-gray-500 text-white text-base font-medium rounded-md w-full shadow-sm hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-300 disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
