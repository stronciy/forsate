'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { adminApi, getApiUrl, getBaseUrl } from '@/lib/api';
import { getAuthToken } from '@/utils/auth';
import { getTokenInfo } from '@/utils/auth';
import RichTextEditor from '@/components/editor/RichTextEditor';
import ImageUpload from '@/components/upload/ImageUpload';

interface Page {
  id?: string;
  title: string;
  body: string;
  status: 'draft' | 'published';
  slug?: string;
  title_ar?: string;
  body_ar?: string;
  slug_ar?: string;
  created_at?: string;
  updated_at?: string;
}

interface PageFormProps {
  page?: Page;
  isEditing?: boolean;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function PageForm({ page: initialPage, isEditing = false, onSuccess, onCancel }: PageFormProps) {
  const [page, setPage] = useState<Page>(initialPage || {
    title: '',
    body: '',
    status: 'draft',
    title_ar: '',
    body_ar: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setPage(prev => ({ ...prev, [name]: value }));
    setError(null);
    setSuccess(null);
  };

  const handleContentChange = (content: string) => {
    setPage(prev => ({ ...prev, body: content }));
    setError(null);
    setSuccess(null);
  };

  const handleContentChangeAr = (content: string) => {
    setPage(prev => ({ ...prev, body_ar: content }));
    setError(null);
    setSuccess(null);
  };

  const handleImageUpload = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('image', file);

    // Get token using utility function
    const token = getAuthToken();

    if (!token) {
      throw new Error('Authentication token not found. Please login again.');
    }

    try {
      // Direct API call like in test page
      const response = await fetch(`${getApiUrl()}/admin/upload/image`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        // Handle different response formats (like in test page)
        const imageUrl = data.data?.url || data.url;
        console.log('Image uploaded successfully:', imageUrl);
        const baseUrl = getBaseUrl();
        console.log('Image will be accessible at:', `${baseUrl}${imageUrl.startsWith('/') ? imageUrl : '/' + imageUrl}`);
        return imageUrl;
      } else {
        const errorData = await response.json();
        console.error('Upload failed:', errorData);
        throw new Error(errorData.message || 'Failed to upload image');
      }
    } catch (error) {
      console.error('Upload error:', error);
      throw new Error(error instanceof Error ? error.message : 'Failed to upload image');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!page.title.trim()) {
      setError('English title is required.');
      return;
    }

    if (!page.body.trim()) {
      setError('English content is required.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const tokenInfo = getTokenInfo();
      if (!tokenInfo.isValid) {
        setError('Authentication required. Please log in again.');
        return;
      }

      let response;
      if (isEditing && page.id) {
        response = await adminApi.put(`/admin/pages/${page.id}`, page);
      } else {
        response = await adminApi.post(`/admin/pages`, page);
      }

      if (response.ok) {
        const result = await response.json();
        setSuccess(isEditing ? 'Page updated successfully!' : 'Page created successfully!');
        
        // Call success callback if provided
        if (onSuccess) {
          setTimeout(() => onSuccess(), 1000);
        } else {
          // Default behavior: redirect to content page
          setTimeout(() => router.push('/content'), 1000);
        }
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'An error occurred. Please try again.');
      }
    } catch (err) {
      console.error('Page form error:', err);
      setError('Network error. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
            {error}
          </div>
        )}
        
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-md">
            {success}
          </div>
        )}
        
        <div className="bg-white shadow-sm rounded-lg p-6">
          <div className="grid grid-cols-1 gap-6">
            {/* English Title */}
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                Page Title (English) *
              </label>
              <input
                type="text"
                id="title"
                name="title"
                value={page.title}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                placeholder="Enter page title in English"
                required
                disabled={isSubmitting}
              />
            </div>

            {/* Arabic Title */}
            <div>
              <label htmlFor="title_ar" className="block text-sm font-medium text-gray-700 mb-2">
                Page Title (Arabic) - عنوان الصفحة
              </label>
              <input
                type="text"
                id="title_ar"
                name="title_ar"
                value={page.title_ar || ''}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                placeholder="أدخل عنوان الصفحة بالعربية"
                disabled={isSubmitting}
                dir="rtl"
              />
            </div>

            {/* Status */}
            <div>
              <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                id="status"
                name="status"
                value={page.status}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                disabled={isSubmitting}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>

            {/* English Content */}
            <div>
              <label htmlFor="body" className="block text-sm font-medium text-gray-700 mb-2">
                Page Content (English) *
              </label>
              <RichTextEditor
                value={page.body}
                onChange={handleContentChange}
                placeholder="Enter page content in English..."
                disabled={isSubmitting}
                onImageUpload={handleImageUpload}
              />
              <p className="mt-1 text-sm text-gray-500">
                Use the toolbar to format your content. You can also upload images directly in the editor.
              </p>
            </div>

            {/* Arabic Content */}
            <div>
              <label htmlFor="body_ar" className="block text-sm font-medium text-gray-700 mb-2">
                Page Content (Arabic) - محتوى الصفحة
              </label>
              <RichTextEditor
                value={page.body_ar || ''}
                onChange={handleContentChangeAr}
                placeholder="أدخل محتوى الصفحة بالعربية..."
                disabled={isSubmitting}
                onImageUpload={handleImageUpload}
              />
              <p className="mt-1 text-sm text-gray-500">
                استخدم شريط الأدوات لتنسيق المحتوى. يمكنك أيضاً رفع الصور مباشرة في المحرر.
              </p>
            </div>

            {/* Image Upload Section */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Additional Images
              </label>
              <ImageUpload
                onImageSelect={(imageUrl) => {
                  // Insert image at the end of content
                  const imageHtml = `<p><img src="${imageUrl}" alt="Uploaded image" style="max-width: 100%; height: auto;" /></p>`;
                  setPage(prev => ({
                    ...prev,
                    body: prev.body + imageHtml
                  }));
                }}
                maxFileSize={10}
                showGallery={true}
              />
              <p className="mt-1 text-sm text-gray-500">
                Upload images to insert into your page content or use the image button in the editor toolbar.
              </p>
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={onCancel || (() => router.push('/content'))}
            className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white inline" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {isEditing ? 'Updating...' : 'Creating...'}
              </>
            ) : (
              isEditing ? 'Update Page' : 'Create Page'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
