'use client';

import { useState, useRef } from 'react';
import { getAuthToken } from '@/utils/auth';
import { getApiUrl } from '@/lib/api';
import {
  PhotoIcon,
  XMarkIcon,
  ArrowUpTrayIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';

interface UploadedImage {
  id: string;
  filename: string;
  originalName: string;
  size: number;
  urls: {
    original: string;
    large: string;
    medium: string;
    small: string;
    thumb: string;
  };
  uploadedAt: string;
}

interface CompetitionImageUploadProps {
  images: string[];
  onImagesChange: (images: string[]) => void;
  maxImages?: number;
  maxFileSize?: number; // in MB
  allowedTypes?: string[];
}

export default function CompetitionImageUpload({
  images,
  onImagesChange,
  maxImages = 5,
  maxFileSize = 10,
  allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
}: CompetitionImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = () => {
    if (Array.isArray(images) && images.length >= maxImages) {
      setError(`Maximum ${maxImages} images allowed`);
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;
    
    // Prevent automatic triggering on page load or browser autofill
    if (!event.isTrusted) {
      console.warn('File change event was not triggered by user interaction');
      return;
    }

    // Check if adding these files would exceed the limit
    const currentImageCount = Array.isArray(images) ? images.length : 0;
    if (currentImageCount + files.length > maxImages) {
      setError(`Cannot upload ${files.length} files. Maximum ${maxImages} images allowed (${currentImageCount} already uploaded)`);
      return;
    }

    // Validate each file
    for (const file of files) {
      const validTypes = Array.isArray(allowedTypes) ? allowedTypes : ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        const typesList = Array.isArray(validTypes) ? validTypes.join(', ') : 'image/jpeg, image/jpg, image/png, image/gif, image/webp';
        setError(`Invalid file type: ${file.name}. Allowed types: ${typesList}`);
        return;
      }

      const fileSizeMB = file.size / (1024 * 1024);
      if (fileSizeMB > maxFileSize) {
        setError(`File ${file.name} is too large. Maximum size: ${maxFileSize}MB`);
        return;
      }
    }

    await uploadFiles(files);
  };

  const uploadFiles = async (files: File[]) => {
    try {
      setUploading(true);
      setError(null);

      const token = getAuthToken();
      if (!token) {
        setError('Authentication token not found. Please login again.');
        return;
      }

      const formData = new FormData();
      files.forEach(file => {
        formData.append('images', file);
      });

      const response = await fetch(`${getApiUrl()}/admin/upload/competition-images`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        const uploadedImages = Array.isArray(data.data?.images) ? data.data.images : [];
        
        // Add the new image URLs to the existing ones
        const newImageUrls = uploadedImages.map((img: any) => img.urls?.original || img.url);
        const currentImages = Array.isArray(images) ? images : [];
        const updatedImages = [...currentImages, ...newImageUrls];
        onImagesChange(updatedImages);

        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to upload images');
      }
    } catch (err) {
      console.error('Upload error:', err);
      setError('Network error during upload');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = (indexToRemove: number) => {
    if (!Array.isArray(images)) return;
    const updatedImages = images.filter((_, index) => index !== indexToRemove);
    onImagesChange(updatedImages);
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
      <div className="flex items-center justify-between">
        <div>
          <button
            type="button"
            onClick={handleFileSelect}
            disabled={uploading || (Array.isArray(images) && images.length >= maxImages)}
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
                Upload Images
              </>
            )}
          </button>
        </div>
        <div className="text-sm text-gray-500">
          {Array.isArray(images) ? images.length : 0} / {maxImages} images
        </div>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={Array.isArray(allowedTypes) ? allowedTypes.join(',') : 'image/jpeg,image/jpg,image/png,image/gif,image/webp'}
        onChange={handleFileChange}
        multiple
        className="hidden"
      />

      {/* Image Preview Grid */}
      {Array.isArray(images) && images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {images.map((imageUrl, index) => {
            // Get the correct base URL for images from API configuration
            const apiUrl = getApiUrl();
            const baseUrl = apiUrl.replace('/api/v1', '');
            const processedUrl = imageUrl.startsWith('http') 
              ? imageUrl 
              : `${baseUrl}${imageUrl.startsWith('/') ? imageUrl : '/' + imageUrl}`;
            return (
            <div key={index} className="relative group">
              <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                <img
                  src={processedUrl}
                  alt={`Competition image ${index + 1}`}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    console.error('Image failed to load:', processedUrl);
                    const apiUrl = getApiUrl();
                    const fallbackBaseUrl = apiUrl.replace('/api/v1', '');
                    e.currentTarget.src = `${fallbackBaseUrl}/placeholder-image.svg`;
                  }}
                />
              </div>
              <button
                type="button"
                onClick={() => handleRemoveImage(index)}
                className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700"
                title="Remove image"
              >
                <XMarkIcon className="h-3 w-3" />
              </button>
            </div>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {(!Array.isArray(images) || images.length === 0) && (
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
          <PhotoIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No images uploaded</h3>
          <p className="mt-1 text-sm text-gray-500">
            Upload images to showcase your competition prize
          </p>
          <div className="mt-4">
            <button
              type="button"
              onClick={handleFileSelect}
              disabled={uploading}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
            >
              <ArrowUpTrayIcon className="h-4 w-4 mr-2" />
              Upload Images
            </button>
          </div>
        </div>
      )}

      {/* Upload Guidelines */}
      <div className="text-xs text-gray-500 space-y-1">
        <p> Maximum {maxImages} images allowed</p>
        <p> Maximum file size: {maxFileSize}MB per image</p>
        <p> Supported formats: {Array.isArray(allowedTypes) && allowedTypes.length > 0 ? allowedTypes.map(type => type.split('/')[1]).join(', ') : 'jpg, png, gif, webp'}</p>
        <p> Images will be automatically resized and optimized</p>
      </div>
    </div>
  );
}