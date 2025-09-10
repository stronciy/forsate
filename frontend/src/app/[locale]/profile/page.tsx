'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useAuth } from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import Link from 'next/link';
import { CogIcon } from '@heroicons/react/24/outline';

export default function ProfilePage() {
  const params = useParams();
  const locale = params.locale as string;
  const t = useTranslations('profile');
  const { user, isAuthenticated, isLoading, updateProfile, loadProfile } = useAuth();
  const router = useRouter();
  
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    dateOfBirth: '',
    gender: '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/' + locale + '/login');
    }
  }, [isAuthenticated, isLoading, router, locale]);

  // Load fresh profile data when component mounts
  useEffect(() => {
    if (isAuthenticated && !isLoading && !user) {
      loadProfile();
    }
  }, [isAuthenticated, isLoading, user]);

  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.first_name || '',
        lastName: user.last_name || '',
        phone: user.phone || '',
        dateOfBirth: user.date_of_birth || '',
        gender: user.gender || '',
      });
    }
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    setMessage('');

    try {
      const result = await updateProfile({
        first_name: formData.firstName,
        last_name: formData.lastName,
        phone: formData.phone,
        date_of_birth: formData.dateOfBirth,
        gender: formData.gender,
      });

      if (result.success) {
        setIsEditing(false);
        setMessage(locale === 'ar' ? 'تم تحديث الملف الشخصي بنجاح' : 'Profile updated successfully');
      } else {
        setMessage(result.message || (locale === 'ar' ? 'فشل في تحديث الملف الشخصي' : 'Failed to update profile'));
      }
    } catch (error) {
      setMessage(locale === 'ar' ? 'حدث خطأ غير متوقع' : 'An unexpected error occurred');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (user) {
      setFormData({
        firstName: user.first_name || '',
        lastName: user.last_name || '',
        phone: user.phone || '',
        dateOfBirth: user.date_of_birth || '',
        gender: user.gender || '',
      });
    }
    setIsEditing(false);
    setMessage('');
  };

  if (isLoading) {
    return (
      <Layout locale={locale}>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-red-500"></div>
        </div>
      </Layout>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <Layout locale={locale}>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            {/* Header */}
            <div className="bg-red-500 px-6 py-4 flex items-center justify-between">
              <h1 className="text-2xl font-bold text-white">
                {t('title')}
              </h1>
              <Link
                href={`/${locale}/profile/settings`}
                className="inline-flex items-center px-4 py-2 bg-white bg-opacity-20 text-white rounded-lg hover:bg-opacity-30 transition-colors"
              >
                <CogIcon className="h-5 w-5 mr-2" />
                {t('settings')}
              </Link>
            </div>

            {/* Content */}
            <div className="p-6">
              {message && (
                <div className={`mb-6 p-4 rounded-lg ${
                  message.includes('success') || message.includes('بنجاح') 
                    ? 'bg-green-50 border border-green-200 text-green-700'
                    : 'bg-red-50 border border-red-200 text-red-700'
                }`}>
                  {message}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Profile Info */}
                <div className="lg:col-span-2">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-semibold text-gray-900">
                      {t('personalInformation')}
                    </h2>
                    {!isEditing && (
                      <button
                        onClick={() => setIsEditing(true)}
                        className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors"
                      >
                        {t('edit')}
                      </button>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('firstName')}
                        </label>
                        {isEditing ? (
                          <input
                            type="text"
                            name="firstName"
                            value={formData.firstName}
                            onChange={handleChange}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                            dir={locale === 'ar' ? 'rtl' : 'ltr'}
                          />
                        ) : (
                          <p className="text-gray-900 py-2">{user?.first_name || '-'}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t('lastName')}
                        </label>
                        {isEditing ? (
                          <input
                            type="text"
                            name="lastName"
                            value={formData.lastName}
                            onChange={handleChange}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                            dir={locale === 'ar' ? 'rtl' : 'ltr'}
                          />
                        ) : (
                          <p className="text-gray-900 py-2">{user?.last_name || '-'}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {t('email')}
                      </label>
                      <p className="text-gray-900 py-2">{user?.email}</p>
                      <p className="text-sm text-gray-500">
                        {t('emailCannotChange')}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {t('phone')}
                      </label>
                      {isEditing ? (
                        <input
                          type="tel"
                          name="phone"
                          value={formData.phone}
                          onChange={handleChange}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                          dir="ltr"
                        />
                      ) : (
                        <p className="text-gray-900 py-2">{user?.phone || '-'}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {t('dateOfBirth')}
                      </label>
                      {isEditing ? (
                        <input
                          type="date"
                          name="dateOfBirth"
                          value={formData.dateOfBirth}
                          onChange={handleChange}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                        />
                      ) : (
                        <p className="text-gray-900 py-2">
                          {user?.date_of_birth ? new Date(user.date_of_birth).toLocaleDateString() : '-'}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {t('gender')}
                      </label>
                      {isEditing ? (
                        <select
                          name="gender"
                          value={formData.gender}
                          onChange={(e) => setFormData(prev => ({ ...prev, gender: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                        >
                          <option value="">
                            {t('selectGender')}
                          </option>
                          <option value="male">
                            {t('male')}
                          </option>
                          <option value="female">
                            {t('female')}
                          </option>
                          <option value="other">
                            {t('other')}
                          </option>
                        </select>
                      ) : (
                        <p className="text-gray-900 py-2">
                          {user?.gender ?
                            (user.gender === 'male' ? t('male') :
                             user.gender === 'female' ? t('female') :
                             t('other')) : '-'}
                        </p>
                      )}
                    </div>

                    {isEditing && (
                      <div className="flex space-x-4 rtl:space-x-reverse pt-4">
                        <button
                          onClick={handleSave}
                          disabled={isSaving}
                          className="bg-red-500 hover:bg-red-600 disabled:bg-red-300 text-white px-6 py-2 rounded-lg transition-colors flex items-center"
                        >
                          {isSaving ? (
                            <>
                              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              {t('saving')}
                            </>
                          ) : (
                            t('save')
                          )}
                        </button>
                        <button
                          onClick={handleCancel}
                          disabled={isSaving}
                          className="bg-gray-300 hover:bg-gray-400 disabled:bg-gray-200 text-gray-700 px-6 py-2 rounded-lg transition-colors"
                        >
                          {t('cancel')}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Account Status */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    {t('accountStatus')}
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm text-gray-600">
                        {t('email')}
                      </span>
                      <span className={`text-sm font-medium ${
                        user?.email_verified ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {user?.email_verified 
                          ? t('verified')
                          : t('notVerified')
                        }
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm text-gray-600">
                        {t('phone')}
                      </span>
                      <span className={`text-sm font-medium ${
                        user?.phone_verified ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {user?.phone_verified 
                          ? t('verified')
                          : t('notVerified')
                        }
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm text-gray-600">
                        {t('memberSince')}
                      </span>
                      <span className="text-sm text-gray-900">
                        {user?.created_at ? new Date(user.created_at).toLocaleDateString() : '-'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
