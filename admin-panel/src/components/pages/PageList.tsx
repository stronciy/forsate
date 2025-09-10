'use client';

import { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api';
import { getTokenInfo } from '@/utils/auth';
import {
  PencilIcon,
  TrashIcon,
  EyeIcon,
  PlusIcon,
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

interface PageListProps {
  onEdit?: (page: Page) => void;
  onView?: (page: Page) => void;
  onAdd?: () => void;
  refreshTrigger?: number;
}

export default function PageList({ onEdit, onView, onAdd, refreshTrigger }: PageListProps) {
  const [pages, setPages] = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);

  const fetchPages = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const tokenInfo = getTokenInfo();
      if (!tokenInfo.isValid) {
        setError('Authentication required. Please log in again.');
        return;
      }

      const response = await adminApi.getPages();
      
      if (response.ok) {
        const data = await response.json();
        setPages(Array.isArray(data) ? data : []);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to fetch pages');
      }
    } catch (err) {
      console.error('Error fetching pages:', err);
      setError('Network error. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPages();
  }, [refreshTrigger]);

  const handleDelete = async (page: Page) => {
    if (!window.confirm(`Are you sure you want to delete "${page.title}"? This action cannot be undone.`)) {
      return;
    }

    try {
      setDeleteLoading(page.id);
      
      const response = await adminApi.deletePage(page.id);
      
      if (response.ok) {
        setPages(prev => prev.filter(p => p.id !== page.id));
      } else {
        const errorData = await response.json();
        alert(errorData.message || 'Failed to delete page');
      }
    } catch (err) {
      console.error('Error deleting page:', err);
      alert('Network error. Please try again.');
    } finally {
      setDeleteLoading(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status: string) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
    
    switch (status) {
      case 'published':
        return `${baseClasses} bg-green-100 text-green-800`;
      case 'draft':
        return `${baseClasses} bg-yellow-100 text-yellow-800`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
        <span className="ml-2 text-gray-600">Loading pages...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
        <p>{error}</p>
        <button
          onClick={fetchPages}
          className="mt-2 text-sm underline hover:no-underline"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900">
          Pages ({pages.length})
        </h3>
        {onAdd && (
          <button
            onClick={onAdd}
            className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            <PlusIcon className="h-4 w-4 mr-1" />
            Add Page
          </button>
        )}
      </div>

      {/* Pages List */}
      {pages.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-sm font-medium text-gray-900 mb-1">No pages found</h3>
          <p className="text-sm text-gray-500 mb-4">Get started by creating your first page.</p>
          {onAdd && (
            <button
              onClick={onAdd}
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            >
              <PlusIcon className="h-4 w-4 mr-2" />
              Create Page
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <ul className="divide-y divide-gray-200">
            {pages.map((page) => (
              <li key={page.id}>
                <div className="px-4 py-4 flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-3">
                      <h4 className="text-sm font-medium text-gray-900 truncate">
                        {page.title}
                      </h4>
                      <span className={getStatusBadge(page.status)}>
                        {page.status}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center space-x-4 text-sm text-gray-500">
                      <span>Slug: /{page.slug}</span>
                      <span></span>
                      <span>Updated: {formatDate(page.updated_at)}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {onView && (
                      <button
                        onClick={() => onView(page)}
                        className="p-1 text-gray-400 hover:text-gray-600"
                        title="View page"
                      >
                        <EyeIcon className="h-4 w-4" />
                      </button>
                    )}
                    
                    {onEdit && (
                      <button
                        onClick={() => onEdit(page)}
                        className="p-1 text-gray-400 hover:text-blue-600"
                        title="Edit page"
                      >
                        <PencilIcon className="h-4 w-4" />
                      </button>
                    )}
                    
                    <button
                      onClick={() => handleDelete(page)}
                      disabled={deleteLoading === page.id}
                      className="p-1 text-gray-400 hover:text-red-600 disabled:opacity-50"
                      title="Delete page"
                    >
                      {deleteLoading === page.id ? (
                        <div className="animate-spin h-4 w-4 border-2 border-red-600 border-t-transparent rounded-full"></div>
                      ) : (
                        <TrashIcon className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
