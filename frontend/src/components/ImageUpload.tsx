'use client';

import React, { useState, useRef } from 'react';
import { getBaseUrl } from '@/lib/api';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface UploadedImage {
  id: string;
  filename: string;
  originalName: string;
  size: number;
  type: 'image' | 'video';
  urls: {
    original: string;
    large: string;
    medium: string;
    small: string;
    thumb: string;
  };
  uploadedAt: string;
}

interface ImageUploadProps {
  onImagesUploaded: (images: UploadedImage[]) => void;
  maxFiles?: number;
  maxFileSize?: number; // в MB
  acceptedTypes?: string[];
  className?: string;
  showProgress?: boolean;
  allowMultiple?: boolean;
  tokenType?: 'admin' | 'org'; // Тип токена для авторизации
}

// Sortable item component for drag and drop
interface SortableItemProps {
  image: UploadedImage;
  onRemove: (id: string, filename: string) => void;
}

function SortableItem({ image, onRemove }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: image.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const proxyUrl = `/api/proxy-image?url=${encodeURIComponent(image.urls.thumb)}`;
  const backendUrl = `/images${image.urls.thumb}`;

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`relative group cursor-move ${
        isDragging ? 'z-50' : ''
      }`}
    >
      <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 border-2 border-gray-200 hover:border-blue-300 transition-colors">
        {image.type === 'video' ? (
          <div className="relative w-full h-full">
            <video
              src={proxyUrl}
              className="w-full h-full object-cover"
              onLoad={() => {
                console.log(`✅ Видео успешно загружено: ${proxyUrl}`);
              }}
              onError={(e) => {
                console.log(`❌ Ошибка загрузки видео: ${proxyUrl}`);
                console.log('Пробуем fallback URL:', backendUrl);
                (e.target as HTMLVideoElement).src = backendUrl;
              }}
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30">
              <svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
              </svg>
            </div>
          </div>
        ) : (
          <img
            src={proxyUrl}
            alt={image.originalName}
            className="w-full h-full object-cover"
            onError={(e) => {
              console.error('🚨 Ошибка загрузки миниатюры:', image.originalName);
              console.error('  - Proxy URL:', proxyUrl);
              console.error('  - Backend URL:', backendUrl);
              console.log('🔄 Пробуем прямой URL как fallback...');
              e.currentTarget.src = backendUrl;
              e.currentTarget.onerror = () => {
                console.error('🚨 Прямой URL тоже не работает, используем placeholder');
                e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTUwIiBoZWlnaHQ9IjE1MCIgdmlld0JveD0iMCAwIDE1MCAxNTAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxNTAiIGhlaWdodD0iMTUwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik03NSA0NUw5MCA3NUg2MEw3NSA0NVoiIGZpbGw9IiM5Q0EzQUYiLz4KPGNpcmNsZSBjeD0iNjAiIGN5PSI2MCIgcj0iNSIgZmlsbD0iIzlDQTNBRiIvPgo8L3N2Zz4K';
              };
            }}
            onLoad={() => {
              console.log('✅ Миниатюра успешно загружена:', image.originalName);
              console.log('  - Proxy URL:', proxyUrl);
            }}
          />
        )}
      </div>

      {/* Delete button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onRemove(image.id, image.filename);
        }}
        className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full w-7 h-7 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-lg"
        title="Delete image"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Image overlay with info */}
      <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 text-white p-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="text-xs truncate">{image.originalName}</div>
        <div className="text-xs text-gray-300">{formatFileSize(image.size)}</div>
      </div>
    </div>
  );
}

const ImageUpload: React.FC<ImageUploadProps> = ({
  onImagesUploaded,
  maxFiles = 5,
  maxFileSize = 50,
  acceptedTypes = [
    'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
    'video/mp4', 'video/mov', 'video/avi', 'video/mkv', 'video/webm'
  ],
  className = '',
  showProgress = true,
  allowMultiple = true,
  tokenType = 'admin'
}) => {
  const [uploading, setUploading] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentlyUploading, setCurrentlyUploading] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (active.id !== over?.id) {
      const oldIndex = uploadedImages.findIndex((item) => item.id === active.id);
      const newIndex = uploadedImages.findIndex((item) => item.id === over?.id);

      const newOrder = arrayMove(uploadedImages, oldIndex, newIndex);
      setUploadedImages(newOrder);
      onImagesUploaded(newOrder);
    }
  };

  const validateFile = (file: File): string | null => {
    console.log('File type:', file.type, 'Accepted types:', acceptedTypes);
    if (!acceptedTypes.includes(file.type)) {
      return `Неверный тип файла: ${file.type}. Разрешенные типы: ${acceptedTypes.join(', ')}`;
    }

    const maxSize = file.type.startsWith('video/') ? 50 * 1024 * 1024 : maxFileSize * 1024 * 1024;
    if (file.size > maxSize) {
      const maxSizeMB = file.type.startsWith('video/') ? 50 : maxFileSize;
      return 'File too large. Maximum: ' + maxSizeMB + 'MB';
    }

    return null;
  };

  const uploadFiles = async (files: FileList) => {
    if (files.length === 0) return;
    
    if (uploadedImages.length + files.length > maxFiles) {
      alert(`Maximum ${maxFiles} images allowed`);
      return;
    }

    // Валидация файлов
    const validFiles: File[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const error = validateFile(file);
      if (error) {
        alert(file.name + ': ' + error);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) return;

    setUploading(true);
    setUploadProgress(0);
    setCurrentlyUploading(validFiles.map(f => f.name));

    try {
      const formData = new FormData();
      validFiles.forEach(file => {
        formData.append('images', file);
      });

      const tokenKey = tokenType === 'org' ? 'orgToken' : 'adminToken';
      const token = localStorage.getItem(tokenKey);
      
      if (!token) {
        throw new Error('No authentication token found. Please log in again.');
      }

      // Simulate progress for better UX
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const endpoint = tokenType === 'org' ? '/api/v1/upload/chance-images' : '/api/v1/admin/upload/chance-images';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token
        },
        body: formData
      });

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Upload error');
      }

      const data = await response.json();
      console.log('Upload response:', data);
      console.log('Response data.data:', data.data);
      console.log('Response data.data.images:', data.data?.images);

      const newImages = data.data?.images || data.images || [];
      console.log('Extracted newImages:', newImages);
      
      // Log detailed information about uploaded files
      console.log('=== UPLOADED FILES DETAILS ===');
      newImages.forEach((image: UploadedImage, index: number) => {
        console.log(`File ${index + 1} (${image.type}):`);
        console.log('  ID:', image.id);
        console.log('  Filename:', image.filename);
        console.log('  Original Name:', image.originalName);
        console.log('  Type:', image.type);
        console.log('  Thumbnail URL:', image.urls.thumb);
        console.log('  Proxy URL:', `/api/proxy-image?url=${encodeURIComponent(image.urls.thumb)}`);
        console.log('  Full Backend URL:', `/images${image.urls.thumb}`);
        console.log('  Original URL:', image.urls.original);
        console.log('  Medium URL:', image.urls.medium);
        console.log('  Size:', image.size);
        console.log('  Uploaded At:', image.uploadedAt);
        console.log('---');
      });

      const updatedImages = [...uploadedImages, ...newImages];
      setUploadedImages(updatedImages);
      onImagesUploaded(updatedImages);

    } catch (error) {
      console.error('Upload error:', error);
      alert('Upload error: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setUploading(false);
      setUploadProgress(0);
      setCurrentlyUploading([]);
    }
  };

  const removeImage = async (imageId: string, filename: string) => {
    try {
      const tokenKey = tokenType === 'org' ? 'orgToken' : 'adminToken';
      const token = localStorage.getItem(tokenKey);
      
      if (!token) {
        throw new Error('No authentication token found. Please log in again.');
      }
      
      const endpoint = tokenType === 'org' ? '/api/v1/upload/image/' : '/api/v1/admin/upload/image/';
      const response = await fetch(getBaseUrl() + endpoint + filename, {
        method: 'DELETE',
        headers: {
          'Authorization': 'Bearer ' + token
        }
      });

      if (response.ok) {
        const updatedImages = uploadedImages.filter(img => img.id !== imageId);
        setUploadedImages(updatedImages);
        onImagesUploaded(updatedImages);
      } else {
        throw new Error('Error deleting image');
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('Error deleting image');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    uploadFiles(e.dataTransfer.files);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      uploadFiles(e.target.files);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className={'space-y-4 ' + className}>
      {/* Зона загрузки */}
      <div
        className={'border-2 border-dashed rounded-lg p-6 text-center transition-colors ' +
          (dragOver
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400') + ' ' +
          (uploading ? 'opacity-50 pointer-events-none' : '')}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple={allowMultiple}
          accept={acceptedTypes.join(',')}
          onChange={handleFileSelect}
          className="hidden"
        />
        
        <div className="space-y-2">
          <div className="text-4xl">📸🎬</div>
          <div className="text-lg font-medium">
            {uploading ? 'Uploading...' : 'Upload Images & Videos'}
          </div>
          <div className="text-sm text-gray-500">
            Drag files here or click to select
          </div>
          <div className="text-xs text-gray-400">
            Maximum {maxFiles} files, up to {maxFileSize}MB each
          </div>
          <div className="text-xs text-gray-400">
            Supported: Images (JPEG, PNG, GIF, WebP) and Videos (MP4, MOV, AVI, MKV, WebM)
          </div>
        </div>

        {/* Progress bar */}
        {uploading && showProgress && (
          <div className="mt-4">
            <div className="flex justify-between text-sm text-gray-600 mb-1">
              <span>Uploading {currentlyUploading.length} file(s)...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: uploadProgress + '%' }}
              ></div>
            </div>
            {currentlyUploading.length > 0 && (
              <div className="mt-2 text-xs text-gray-500">
                {currentlyUploading.join(', ')}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Uploaded images and videos */}
      {uploadedImages.length > 0 && (
        <div className="space-y-2">
          <h4 className="font-medium">Uploaded Files ({uploadedImages.length})</h4>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={uploadedImages} strategy={verticalListSortingStrategy}>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {uploadedImages.map((image) => (
                  <SortableItem
                    key={image.id}
                    image={image}
                    onRemove={removeImage}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}
    </div>
  );
};

export default ImageUpload;
