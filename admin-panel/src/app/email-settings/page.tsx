'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from '@/components/layout/AdminLayout';
import { useForm } from 'react-hook-form';
import { getApiUrl } from '@/lib/api';
import {
  EnvelopeIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ClockIcon,
} from '@heroicons/react/24/outline';

interface EmailSettings {
  smtpHost: string;
  smtpPort: string;
  smtpAuthUser: string;
  smtpAuthPass: string;
  fromEmail: string;
  fromName: string;
  replyToEmail: string;
  encryptionType: string;
  connectionTimeout: string;
  socketTimeout: string;
}

interface TestResult {
  success: boolean;
  message: string;
  messageId?: string;
  testDetails?: {
    smtpHost?: string;
    smtpPort?: number;
    encryption?: string;
    fromEmail?: string;
    fromName?: string;
    testTime?: string;
    emailLog?: any;
  };
  errorDetails?: {
    smtpHost?: string;
    smtpPort?: number;
    encryption?: string;
    fromEmail?: string;
    testTime?: string;
    errorMessage?: string;
    emailLog?: any;
    troubleshooting?: {
      commonIssues?: string[];
      nextSteps?: string[];
    };
  };
}

export default function EmailSettings() {
  const [settings, setSettings] = useState<EmailSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  const router = useRouter();

  // API base URL
  const API_BASE_URL = getApiUrl();

  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<EmailSettings>();
  const watchedPort = watch('smtpPort');

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('adminToken');
    if (!token) {
      router.push('/');
      return;
    }

    fetchEmailSettings();
  }, [router]);

  // Auto-set encryption based on port
  useEffect(() => {
    if (watchedPort === '465') {
      setValue('encryptionType', 'SSL');
    } else if (watchedPort === '587') {
      setValue('encryptionType', 'STARTTLS');
    }
  }, [watchedPort, setValue]);

  const fetchEmailSettings = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/admin/email-settings/default`, {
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

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          let settings: EmailSettings;
          
          if (result.data) {
             // Use existing settings from database
             settings = {
               smtpHost: result.data.smtp_host || '',
               smtpPort: String(result.data.smtp_port || 587),
               smtpAuthUser: result.data.smtp_auth_user || '',
               smtpAuthPass: result.data.smtp_auth_pass || '',
               fromEmail: result.data.from_email || '',
               fromName: result.data.from_name || 'Forsate',
               replyToEmail: result.data.reply_to_email || '',
               encryptionType: result.data.encryption_type || 'STARTTLS',
               connectionTimeout: String(result.data.connection_timeout || 60000),
               socketTimeout: String(result.data.socket_timeout || 60000),
             };
           } else {
             // No settings found, use defaults
             settings = {
               smtpHost: '',
               smtpPort: '587',
               smtpAuthUser: '',
               smtpAuthPass: '',
               fromEmail: '',
               fromName: 'Forsate',
               replyToEmail: '',
               encryptionType: 'STARTTLS',
               connectionTimeout: '60000',
               socketTimeout: '60000',
             };
          }
          
          setSettings(settings);
          reset(settings);
        }
      } else {
        // If API call failed, use defaults
        const defaultSettings: EmailSettings = {
          smtpHost: '',
          smtpPort: '587',
          smtpAuthUser: '',
          smtpAuthPass: '',
          fromEmail: '',
          fromName: 'Forsate',
          replyToEmail: '',
          encryptionType: 'STARTTLS',
          connectionTimeout: '60000',
          socketTimeout: '60000',
        };
        setSettings(defaultSettings);
        reset(defaultSettings);
      }
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch email settings:', error);
      setLoading(false);
    }
  };

  const onSubmit = async (data: EmailSettings) => {
    console.log('🔄 Form submission started');
    setSaving(true);
    setTestResult(null);

    try {
      const token = localStorage.getItem('adminToken') || localStorage.getItem('admin_token') || 'demo-token';
      console.log('🔑 Using token:', token ? token.substring(0, 10) + '...' : 'none');
      
      if (!token) {
        console.log('❌ No token found, redirecting to login');
        router.push('/');
        return;
      }

      const requestData = {
        smtp_host: data.smtpHost,
        smtp_port: parseInt(data.smtpPort, 10),
        smtp_secure: data.encryptionType === 'SSL',
        smtp_auth_user: data.smtpAuthUser,
        smtp_auth_pass: data.smtpAuthPass,
        from_email: data.fromEmail,
        from_name: data.fromName,
        reply_to_email: data.replyToEmail,
        encryption_type: data.encryptionType,
        connection_timeout: parseInt(data.connectionTimeout, 10),
        socket_timeout: parseInt(data.socketTimeout, 10),
        test_mode: false,
      };

      console.log('📤 Sending request to:', `${API_BASE_URL}/admin/email-settings`);
      console.log('📦 Request data:', requestData);
      
      const response = await fetch(`${API_BASE_URL}/admin/email-settings`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });
      
      console.log('📥 Response status:', response.status);

      if (response.status === 401) {
        localStorage.removeItem('adminToken');
        router.push('/');
        return;
      }

      const result = await response.json();
      console.log('📋 Response result:', result);

      if (response.ok && result.success) {
        console.log('✅ Email settings saved successfully');
        setSettings(data);
        setTestResult({
          success: true,
          message: 'Email settings saved successfully!'
        });
      } else {
        console.log('❌ Failed to save email settings:', result);
        setTestResult({
          success: false,
          message: result.message || 'Failed to save email settings. Please try again.'
        });
      }
    } catch (error) {
      console.error('💥 Exception during save:', error);
      setTestResult({
        success: false,
        message: 'Failed to save email settings. Please check your connection and try again.'
      });
    } finally {
      console.log('🏁 Form submission completed');
      setSaving(false);
    }
  };

  const handleTestEmail = async () => {
    if (!testEmail) {
      setTestResult({
        success: false,
        message: 'Please enter a test email address.'
      });
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/admin/email-settings/test`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          test_email: testEmail
        }),
      });

      if (response.status === 401) {
        localStorage.removeItem('adminToken');
        router.push('/');
        return;
      }

      const result = await response.json();

      if (response.ok && result.success) {
        setTestResult({
          success: true,
          message: `Test email sent successfully to ${testEmail}!`,
          messageId: result.data?.messageId,
          testDetails: result.data?.testDetails
        });
      } else {
        setTestResult({
          success: false,
          message: result.message || result.error || 'Failed to send test email. Please check your configuration.',
          errorDetails: result.errorDetails
        });
      }
    } catch (error) {
      console.error('Failed to test email configuration:', error);
      setTestResult({
        success: false,
        message: 'Failed to send test email. Please check your connection and try again.'
      });
    } finally {
      setTesting(false);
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

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white shadow">
          <div className="px-4 sm:px-6 lg:max-w-6xl lg:mx-auto lg:px-8">
            <div className="py-6 md:flex md:items-center md:justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center">
                  <EnvelopeIcon className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" />
                  <h1 className="text-2xl font-bold leading-7 text-gray-900 sm:leading-9 sm:truncate">
                    Email Settings
                  </h1>
                </div>
                <p className="mt-1 text-sm text-gray-500">
                  Configure SMTP settings for sending emails from your organization
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Settings Form */}
        <div className="bg-white shadow rounded-lg">
          <form onSubmit={handleSubmit(onSubmit)} className="p-6">
            <div className="space-y-6">
              {/* SMTP Configuration */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">SMTP Configuration</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">SMTP Host *</label>
                    <input
                      type="text"
                      {...register('smtpHost', { required: 'SMTP host is required' })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                      placeholder="mail.example.com"
                    />
                    {errors.smtpHost && (
                      <p className="mt-1 text-sm text-red-600">{errors.smtpHost.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">SMTP Port *</label>
                    <input
                      type="number"
                      {...register('smtpPort', { 
                        required: 'SMTP port is required',
                        min: { value: 1, message: 'Port must be greater than 0' },
                        max: { value: 65535, message: 'Port must be less than 65536' }
                      })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                      placeholder="587"
                    />
                    {errors.smtpPort && (
                      <p className="mt-1 text-sm text-red-600">{errors.smtpPort.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">SMTP Username *</label>
                    <input
                      type="text"
                      {...register('smtpAuthUser', { required: 'SMTP username is required' })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                      placeholder="username@example.com"
                    />
                    {errors.smtpAuthUser && (
                      <p className="mt-1 text-sm text-red-600">{errors.smtpAuthUser.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">SMTP Password *</label>
                    <input
                      type="text"
                      {...register('smtpAuthPass', { required: 'SMTP password is required' })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                      placeholder=""
                    />
                    {errors.smtpAuthPass && (
                      <p className="mt-1 text-sm text-red-600">{errors.smtpAuthPass.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Encryption Type</label>
                    <select
                      {...register('encryptionType')}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                    >
                      <option value="NONE">None</option>
                      <option value="SSL">SSL</option>
                      <option value="TLS">TLS</option>
                      <option value="STARTTLS">STARTTLS</option>
                    </select>
                  </div>


                </div>
              </div>



              {/* Email Identity */}
              <div className="border-t border-gray-200 pt-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Email Identity</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">From Email *</label>
                    <input
                      type="email"
                      {...register('fromEmail', { 
                        required: 'From email is required',
                        pattern: {
                          value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                          message: 'Please enter a valid email address'
                        }
                      })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                      placeholder="noreply@forsate.com"
                    />
                    {errors.fromEmail && (
                      <p className="mt-1 text-sm text-red-600">{errors.fromEmail.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">From Name</label>
                    <input
                      type="text"
                      {...register('fromName')}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                      placeholder="Forsate"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700">Reply-To Email (Optional)</label>
                    <input
                      type="email"
                      {...register('replyToEmail', {
                        pattern: {
                          value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                          message: 'Please enter a valid email address'
                        }
                      })}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                      placeholder="support@forsate.com"
                    />
                    {errors.replyToEmail && (
                      <p className="mt-1 text-sm text-red-600">{errors.replyToEmail.message}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="pt-6 border-t border-gray-200">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Email Settings'}
              </button>
            </div>
          </form>
        </div>

        {/* Test Email Configuration */}
        <div className="bg-white shadow rounded-lg">
          <div className="p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Test Email Configuration</h3>
            <p className="text-sm text-gray-500 mb-4">
              Send a test email to verify your configuration is working correctly.
            </p>

            <div className="flex space-x-4">
              <div className="flex-1">
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="Enter test email address"
                  className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                />
              </div>
              <button
                type="button"
                onClick={handleTestEmail}
                disabled={testing || !testEmail}
                className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
              >
                {testing ? (
                  <>
                    <ClockIcon className="w-4 h-4 mr-2 animate-spin" />
                    Testing...
                  </>
                ) : (
                  'Send Test Email'
                )}
              </button>
            </div>

            {/* Test Result */}
            {testResult && (
              <div className={`mt-4 p-4 rounded-md ${
                testResult.success
                  ? 'bg-green-50 border border-green-200'
                  : 'bg-red-50 border border-red-200'
              }`}>
                <div className="flex">
                  <div className="flex-shrink-0">
                    {testResult.success ? (
                      <CheckCircleIcon className="h-5 w-5 text-green-400" />
                    ) : (
                      <ExclamationTriangleIcon className="h-5 w-5 text-red-400" />
                    )}
                  </div>
                  <div className="ml-3 flex-1">
                    <p className={`text-sm font-medium ${
                      testResult.success ? 'text-green-800' : 'text-red-800'
                    }`}>
                      {testResult.message}
                    </p>

                    {/* Success Details */}
                    {testResult.success && testResult.testDetails && (
                      <div className="mt-3 space-y-2">
                        {testResult.messageId && (
                          <p className="text-xs text-green-600">
                            <strong>Message ID:</strong> {testResult.messageId}
                          </p>
                        )}
                        <div className="grid grid-cols-2 gap-4 text-xs text-green-700">
                          <div>
                            <strong>SMTP Server:</strong> {testResult.testDetails.smtpHost}:{testResult.testDetails.smtpPort}
                          </div>
                          <div>
                            <strong>Encryption:</strong> {testResult.testDetails.encryption}
                          </div>
                          <div>
                            <strong>From:</strong> {testResult.testDetails.fromName} &lt;{testResult.testDetails.fromEmail}&gt;
                          </div>
                          <div>
                            <strong>Test Time:</strong> {testResult.testDetails.testTime ? new Date(testResult.testDetails.testTime).toLocaleString() : 'N/A'}
                          </div>
                        </div>
                        {testResult.testDetails.emailLog && (
                          <div className="mt-2 p-2 bg-green-100 rounded text-xs">
                            <strong>Email Log:</strong> Status: {testResult.testDetails.emailLog.status},
                            Sent: {testResult.testDetails.emailLog.sent_at ? new Date(testResult.testDetails.emailLog.sent_at).toLocaleString() : 'Pending'}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Error Details */}
                    {!testResult.success && testResult.errorDetails && (
                      <div className="mt-3 space-y-3">
                        <div className="grid grid-cols-2 gap-4 text-xs text-red-700">
                          <div>
                            <strong>SMTP Server:</strong> {testResult.errorDetails.smtpHost}:{testResult.errorDetails.smtpPort}
                          </div>
                          <div>
                            <strong>Encryption:</strong> {testResult.errorDetails.encryption}
                          </div>
                          <div>
                            <strong>From:</strong> {testResult.errorDetails.fromEmail}
                          </div>
                          <div>
                            <strong>Test Time:</strong> {testResult.errorDetails.testTime ? new Date(testResult.errorDetails.testTime).toLocaleString() : 'N/A'}
                          </div>
                        </div>

                        {testResult.errorDetails.errorMessage && (
                          <div className="p-2 bg-red-100 rounded text-xs">
                            <strong>Error Message:</strong> {testResult.errorDetails.errorMessage}
                          </div>
                        )}

                        {testResult.errorDetails.emailLog && (
                          <div className="p-2 bg-red-100 rounded text-xs">
                            <strong>Email Log:</strong> Status: {testResult.errorDetails.emailLog.status},
                            Error: {testResult.errorDetails.emailLog.error_message}
                          </div>
                        )}

                        {testResult.errorDetails.troubleshooting && (
                          <div className="mt-3 space-y-2">
                            {testResult.errorDetails.troubleshooting.commonIssues && (
                              <div>
                                <strong className="text-xs text-red-800">Common Issues:</strong>
                                <ul className="mt-1 text-xs text-red-700 list-disc list-inside space-y-1">
                                  {testResult.errorDetails.troubleshooting.commonIssues.map((issue, index) => (
                                    <li key={index}>{issue}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {testResult.errorDetails.troubleshooting.nextSteps && (
                              <div>
                                <strong className="text-xs text-red-800">Next Steps:</strong>
                                <ul className="mt-1 text-xs text-red-700 list-disc list-inside space-y-1">
                                  {testResult.errorDetails.troubleshooting.nextSteps.map((step, index) => (
                                    <li key={index}>{step}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Advanced Settings */}
        <div className="bg-white shadow rounded-lg">
          <div className="p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Advanced Settings</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">Connection Timeout (ms)</label>
                <input
                  type="number"
                  {...register('connectionTimeout', {
                    min: { value: 1000, message: 'Timeout must be at least 1000ms' }
                  })}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                  placeholder="60000"
                />
                {errors.connectionTimeout && (
                  <p className="mt-1 text-sm text-red-600">{errors.connectionTimeout.message}</p>
                )}
                <p className="mt-1 text-xs text-gray-500">
                  Time to wait for SMTP connection (default: 60000ms)
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Socket Timeout (ms)</label>
                <input
                  type="number"
                  {...register('socketTimeout', {
                    min: { value: 1000, message: 'Timeout must be at least 1000ms' }
                  })}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-red-500 focus:border-red-500 sm:text-sm text-gray-900"
                  placeholder="60000"
                />
                {errors.socketTimeout && (
                  <p className="mt-1 text-sm text-red-600">{errors.socketTimeout.message}</p>
                )}
                <p className="mt-1 text-xs text-gray-500">
                  Time to wait for socket operations (default: 60000ms)
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
