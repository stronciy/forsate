'use client';

import { useState, useRef } from 'react';
import { adminApi, getApiUrl, getBaseUrl } from '@/lib/api';
import { getTokenInfo, getAuthToken } from '@/utils/auth';
import {
  PhotoIcon,
  XMarkIcon,
  ArrowUpTrayIcon,
} from '@heroicons/react/24/outline';

interface UploadedImage {
  filename: string;
  url: string;
  size: number;
  uploadedAt: string;
}

interface ImageUploadProps {
  onImageSelect?: (imageUrl: string) => void;
  maxFileSize?: number; // in MB
  allowedTypes?: string[];
  showGallery?: boolean;
}

export default function ImageUpload({ 
  onImageSelect,
  maxFileSize = 10,
  allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
  showGallery = true
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [loadingGallery, setLoadingGallery] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadImages = async () => {
    try {
      setLoadingGallery(true);
      setError(null);

      // Get token using utility function
      const token = getAuthToken();

      if (!token) {
        setError('Authentication token not found. Please login again.');
        return;
      }

      // Direct API call like in test page
      const response = await fetch(`${getApiUrl()}/admin/upload/page-images`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setImages(data.data || []);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to load images');
      }
    } catch (err) {
      console.error('Error loading images:', err);
      setError('Network error while loading images');
    } finally {
      setLoadingGallery(false);
    }
  };

  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!allowedTypes.includes(file.type)) {
      setError(`Invalid file type. Allowed types: ${allowedTypes.join(', ')}`);
      return;
    }

    // Validate file size
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > maxFileSize) {
      setError(`File size too large. Maximum size: ${maxFileSize}MB`);
      return;
    }

    await uploadFile(file);
  };

  const uploadFile = async (file: File) => {
    try {
      setUploading(true);
      setError(null);

      // Get token using utility function
      const token = getAuthToken();

      if (!token) {
        setError('Authentication token not found. Please login again.');
        return;
      }

      const formData = new FormData();
      formData.append('image', file);

      // Direct API call like in test page
      const response = await fetch(`${getApiUrl()}/admin/upload/page-image`, {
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

        // Call the callback if provided
        if (onImageSelect) {
          onImageSelect(imageUrl);
        }

        // Refresh gallery if open
        if (galleryOpen) {
          await loadImages();
        }

        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to upload image');
      }
    } catch (err) {
      console.error('Upload error:', err);
      setError('Network error during upload');
    } finally {
      setUploading(false);
    }
  };

  const handleImageSelect = (imageUrl: string) => {
    if (onImageSelect) {
      // Convert relative URL to full URL for proper display in editor
      const baseUrl = getBaseUrl();
      const fullImageUrl = imageUrl.startsWith('http')
        ? imageUrl
        : `${baseUrl}${imageUrl.startsWith('/') ? imageUrl : '/' + imageUrl}`;
      onImageSelect(fullImageUrl);
    }
    setGalleryOpen(false);
  };

  const handleDeleteImage = async (filename: string) => {
    if (!window.confirm('Are you sure you want to delete this image?')) {
      return;
    }

    try {
      // Get token using utility function
      const token = getAuthToken();

      if (!token) {
        setError('Authentication token not found. Please login again.');
        return;
      }

      // Direct API call like in test page
      const response = await fetch(`${getApiUrl()}/admin/upload/page-image/${filename}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        await loadImages(); // Refresh the gallery
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Failed to delete image');
      }
    } catch (err) {
      console.error('Delete error:', err);
      setError('Network error during deletion');
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
          {error}
        </div>
      )}

      {/* Upload Button */}
      <div className="flex space-x-3">
        <button
          type="button"
          onClick={handleFileSelect}
          disabled={uploading}
          className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {uploading ? (
            <>
              <div className="animate-spin -ml-1 mr-2 h-4 w-4 border-2 border-gray-600 border-t-transparent rounded-full"></div>
              Uploading...
            </>
          ) : (
            <>
              <ArrowUpTrayIcon className="h-4 w-4 mr-2" />
              Upload Image
            </>
          )}
        </button>

        {showGallery && (
          <button
            type="button"
            onClick={() => {
              setGalleryOpen(true);
              loadImages();
            }}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            <PhotoIcon className="h-4 w-4 mr-2" />
            Gallery
          </button>
        )}
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={allowedTypes.join(',')}
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Gallery Modal */}
      {galleryOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"></div>

            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-900">Image Gallery</h3>
                  <button
                    onClick={() => setGalleryOpen(false)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <XMarkIcon className="h-6 w-6" />
                  </button>
                </div>

                {loadingGallery ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-h-96 overflow-y-auto">
                    {images.map((image) => (
                      <div key={image.filename} className="relative group">
                        <img
                          src={`${getBaseUrl()}${image.url.startsWith('/') ? image.url : '/' + image.url}`}
                          alt={image.filename}
                          className="w-full h-24 object-cover rounded-lg cursor-pointer hover:opacity-75"
                          onClick={() => handleImageSelect(image.url)}
                        />
                        <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteImage(image.filename);
                            }}
                            className="bg-red-600 text-white rounded-full p-1 hover:bg-red-700"
                          >
                            <XMarkIcon className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="mt-1 text-xs text-gray-500 truncate">
                          {formatFileSize(image.size)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {!loadingGallery && images.length === 0 && (
                  <div className="text-center py-8">
                    <PhotoIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No images</h3>
                    <p className="mt-1 text-sm text-gray-500">Upload your first image to get started.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
