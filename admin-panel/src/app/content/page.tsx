'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AdminLayout from '@/components/layout/AdminLayout';
import PageList from '@/components/pages/PageList';
import PageForm from '@/components/pages/PageForm';
import PageModal from '@/components/pages/PageModal';
import { requireAuth } from '@/utils/auth';
import {
  PlusIcon,
  DocumentTextIcon,
  NewspaperIcon,
  PhotoIcon,
} from '@heroicons/react/24/outline';

interface Page {
  id: string;
  title: string;
  body: string;
  status: 'draft' | 'published';
  slug: string;
  created_at: string;
  updated_at: string;
}

export default function Content() {
  const [activeTab, setActiveTab] = useState<'pages' | 'news' | 'banners'>('pages');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'view' | 'edit' | 'create'>('view');
  const [selectedPage, setSelectedPage] = useState<Page | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const router = useRouter();

  useEffect(() => {
    // Check authentication
    if (!requireAuth()) {
      return;
    }
  }, [router]);

  // Modal handlers
  const handleAddPage = () => {
    setSelectedPage(null);
    setModalMode('create');
    setModalOpen(true);
  };

  const handleEditPage = (page: Page) => {
    setSelectedPage(page);
    setModalMode('edit');
    setModalOpen(true);
  };

  const handleViewPage = (page: Page) => {
    setSelectedPage(page);
    setModalMode('view');
    setModalOpen(true);
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setSelectedPage(null);
    setModalMode('view');
  };

  const handleFormSuccess = () => {
    setRefreshTrigger(prev => prev + 1);
    handleModalClose();
  };

  const tabs = [
    { id: 'pages', name: 'Pages', icon: DocumentTextIcon },
    { id: 'news', name: 'News', icon: NewspaperIcon },
    { id: 'banners', name: 'Banners', icon: PhotoIcon },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="sm:flex sm:items-center sm:justify-between">
          <div className="sm:flex-auto">
            <h1 className="text-2xl font-bold text-gray-900">Content Management</h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage static pages, news articles, and promotional banners.
            </p>
          </div>
          <div className="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
            {activeTab === 'pages' && (
              <button
                type="button"
                onClick={handleAddPage}
                className="inline-flex items-center justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 sm:w-auto"
              >
                <PlusIcon className="h-4 w-4 mr-2" />
                Add Page
              </button>
            )}
            {activeTab === 'news' && (
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 sm:w-auto opacity-50 cursor-not-allowed"
                disabled
              >
                <PlusIcon className="h-4 w-4 mr-2" />
                Add News (Coming Soon)
              </button>
            )}
            {activeTab === 'banners' && (
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 sm:w-auto opacity-50 cursor-not-allowed"
                disabled
              >
                <PlusIcon className="h-4 w-4 mr-2" />
                Add Banner (Coming Soon)
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`${
                    activeTab === tab.id
                      ? 'border-red-500 text-red-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  } whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm flex items-center`}
                >
                  <Icon className="h-5 w-5 mr-2" />
                  {tab.name}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content Area */}
        {activeTab === 'pages' && (
          <PageList
            onEdit={handleEditPage}
            onView={handleViewPage}
            onAdd={handleAddPage}
            refreshTrigger={refreshTrigger}
          />
        )}

        {activeTab === 'news' && (
          <div className="text-center py-12">
            <NewspaperIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">News Management</h3>
            <p className="mt-1 text-sm text-gray-500">
              News and articles management will be available soon.
            </p>
          </div>
        )}

        {activeTab === 'banners' && (
          <div className="text-center py-12">
            <PhotoIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Banner Management</h3>
            <p className="mt-1 text-sm text-gray-500">
              Banner and media management will be available soon.
            </p>
          </div>
        )}
      </div>

      {/* Page Modal */}
      <PageModal
        isOpen={modalOpen}
        onClose={handleModalClose}
        page={selectedPage}
        mode={modalMode}
      >
        {(modalMode === 'create' || modalMode === 'edit') && (
          <PageForm
            page={selectedPage}
            isEditing={modalMode === 'edit'}
            onSuccess={handleFormSuccess}
            onCancel={handleModalClose}
          />
        )}
      </PageModal>
    </AdminLayout>
  );
}
