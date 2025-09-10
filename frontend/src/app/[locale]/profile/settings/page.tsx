'use client';

import { useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import ChangePasswordForm from '@/components/auth/ChangePasswordForm';
import VerifyPhoneForm from '@/components/auth/VerifyPhoneForm';
import DeleteProfileForm from '@/components/auth/DeleteProfileForm';
import { 
  KeyIcon, 
  PhoneIcon, 
  ExclamationTriangleIcon,
  ArrowLeftIcon 
} from '@heroicons/react/24/outline';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

type SettingsTab = 'security' | 'phone' | 'danger';

export default function ProfileSettingsPage() {
  const params = useParams();
  const locale = params.locale as string;
  const t = useTranslations('profile-settings');
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const router = useRouter();
  
  const [activeTab, setActiveTab] = useState<SettingsTab>('security');
  const [showModal, setShowModal] = useState(false);
  const [modalContent, setModalContent] = useState<'changePassword' | 'verifyPhone' | 'deleteProfile' | null>(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/' + locale + '/login');
    }
  }, [isAuthenticated, isLoading, router, locale]);

  const handleModalOpen = (content: 'changePassword' | 'verifyPhone' | 'deleteProfile') => {
    setModalContent(content);
    setShowModal(true);
  };

  const handleModalClose = () => {
    setShowModal(false);
    setModalContent(null);
  };

  const handleDeleteSuccess = async () => {
    // Profile deleted, user will be logged out automatically
    setShowModal(false);
    router.push('/' + locale);
  };

  const handleChangePasswordSuccess = () => {
    setShowModal(false);
    // Show success message or redirect
  };

  const handleVerifyPhoneSuccess = () => {
    setShowModal(false);
    // Reload user data to reflect phone verification status
    window.location.reload();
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

  const tabs = [
    {
      id: 'security' as SettingsTab,
      name: t('security'),
      icon: KeyIcon,
    },
    {
      id: 'phone' as SettingsTab,
      name: t('phone'),
      icon: PhoneIcon,
    },
    {
      id: 'danger' as SettingsTab,
      name: t('dangerZone'),
      icon: ExclamationTriangleIcon,
    },
  ];

  return (
    <Layout locale={locale}>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back to Profile */}
          <div className="mb-6">
            <Link 
              href={`/${locale}/profile`}
              className="inline-flex items-center text-red-600 hover:text-red-700 transition-colors"
            >
              <ArrowLeftIcon className="h-5 w-5 mr-2" />
              {t('backToProfile')}
            </Link>
          </div>

          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            {/* Header */}
            <div className="bg-red-500 px-6 py-4">
              <h1 className="text-2xl font-bold text-white">
                {t('accountSettings')}
              </h1>
            </div>

            <div className="flex flex-col lg:flex-row">
              {/* Sidebar */}
              <div className="lg:w-1/4 bg-gray-50 border-r border-gray-200">
                <nav className="p-4 space-y-2">
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`w-full flex items-center px-4 py-3 text-left rounded-lg transition-colors ${
                          activeTab === tab.id
                            ? 'bg-red-100 text-red-700 border border-red-200'
                            : 'text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        <Icon className="h-5 w-5 mr-3" />
                        {tab.name}
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Content */}
              <div className="lg:w-3/4 p-6">
                {activeTab === 'security' && (
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900 mb-6">
                      {t('securitySettings')}
                    </h2>
                    
                    <div className="space-y-4">
                      <div className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="text-lg font-medium text-gray-900">
                              {t('password')}
                            </h3>
                            <p className="text-sm text-gray-500">
                              {t('changePassword')}
                            </p>
                          </div>
                          <button
                            onClick={() => handleModalOpen('changePassword')}
                            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
                          >
                            {t('change')}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'phone' && (
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900 mb-6">
                      {t('phoneSettings')}
                    </h2>
                    
                    <div className="space-y-4">
                      <div className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="text-lg font-medium text-gray-900">
                              {t('phoneNumber')}
                            </h3>
                            <p className="text-sm text-gray-500">
                              {user?.phone || t('noPhoneAdded')}
                            </p>
                            <div className="flex items-center mt-2">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                user?.phone_verified 
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {user?.phone_verified 
                                  ? t('verified')
                                  : t('notVerified')
                                }
                              </span>
                            </div>
                          </div>
                          <button
                            onClick={() => handleModalOpen('verifyPhone')}
                            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
                          >
                            {user?.phone_verified 
                              ? t('change')
                              : t('verify')
                            }
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'danger' && (
                  <div>
                    <h2 className="text-xl font-semibold text-red-600 mb-6">
                      {t('dangerZone')}
                    </h2>
                    
                    <div className="space-y-4">
                      <div className="border border-red-200 rounded-lg p-4 bg-red-50">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="text-lg font-medium text-red-900">
                              {t('deleteAccount')}
                            </h3>
                            <p className="text-sm text-red-700">
                              {t('deleteAccountDescription')}
                            </p>
                          </div>
                          <button
                            onClick={() => handleModalOpen('deleteProfile')}
                            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
                          >
                            {t('delete')}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
            {modalContent === 'changePassword' && (
              <div className="p-6">
                <ChangePasswordForm
                  onSuccess={handleChangePasswordSuccess}
                  onCancel={handleModalClose}
                />
              </div>
            )}
            
            {modalContent === 'verifyPhone' && (
              <div className="p-6">
                <VerifyPhoneForm
                  phone={user?.phone}
                  onSuccess={handleVerifyPhoneSuccess}
                  onCancel={handleModalClose}
                />
              </div>
            )}
            
            {modalContent === 'deleteProfile' && (
              <div className="p-6">
                <DeleteProfileForm
                  onSuccess={handleDeleteSuccess}
                  onCancel={handleModalClose}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}