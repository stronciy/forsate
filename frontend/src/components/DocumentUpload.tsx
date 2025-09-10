'use client';

import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { X, Upload, FileText, Image } from 'lucide-react';

interface DocumentFile {
  id: string;
  file: File;
  preview?: string;
  type: 'pdf' | 'image';
}

interface DocumentUploadProps {
  onDocumentsChange: (documents: DocumentFile[]) => void;
  maxFiles?: number;
  className?: string;
}

const DocumentUpload: React.FC<DocumentUploadProps> = ({
  onDocumentsChange,
  maxFiles = 10,
  className = ''
}) => {
  const [documents, setDocuments] = useState<DocumentFile[]>([]);
  const [uploading, setUploading] = useState(false);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newDocuments: DocumentFile[] = acceptedFiles.map(file => {
      const id = Math.random().toString(36).substr(2, 9);
      const type = file.type.startsWith('image/') ? 'image' : 'pdf';
      
      let preview: string | undefined;
      if (type === 'image') {
        preview = URL.createObjectURL(file);
      }
      
      return {
        id,
        file,
        preview,
        type
      };
    });

    const updatedDocuments = [...documents, ...newDocuments].slice(0, maxFiles);
    setDocuments(updatedDocuments);
    onDocumentsChange(updatedDocuments);
  }, [documents, maxFiles, onDocumentsChange]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp']
    },
    maxFiles: maxFiles - documents.length,
    disabled: documents.length >= maxFiles
  });

  const removeDocument = (id: string) => {
    const updatedDocuments = documents.filter(doc => {
      if (doc.id === id && doc.preview) {
        URL.revokeObjectURL(doc.preview);
      }
      return doc.id !== id;
    });
    setDocuments(updatedDocuments);
    onDocumentsChange(updatedDocuments);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">
          Документы для администратора
        </h3>
        <span className="text-sm text-gray-500">
          {documents.length}/{maxFiles}
        </span>
      </div>
      
      <p className="text-sm text-gray-600">
        Загрузите документы (PDF или изображения), которые будут видны только администратору
      </p>

      {/* Upload Area */}
      <div
        {...getRootProps()}
        className={`
          border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
          ${isDragActive 
            ? 'border-blue-400 bg-blue-50' 
            : 'border-gray-300 hover:border-gray-400'
          }
          ${documents.length >= maxFiles ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        <input {...getInputProps()} />
        <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        {isDragActive ? (
          <p className="text-blue-600">Отпустите файлы здесь...</p>
        ) : (
          <div>
            <p className="text-gray-600 mb-2">
              Перетащите файлы сюда или нажмите для выбора
            </p>
            <p className="text-sm text-gray-500">
              Поддерживаются: PDF, PNG, JPG, JPEG, GIF, WebP
            </p>
            <p className="text-sm text-gray-500">
              Максимум {maxFiles} файлов
            </p>
          </div>
        )}
      </div>

      {/* Document List */}
      {documents.length > 0 && (
        <div className="space-y-3">
          <h4 className="font-medium text-gray-900">Загруженные документы:</h4>
          <div className="grid grid-cols-1 gap-3">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg bg-gray-50"
              >
                {/* File Icon/Preview */}
                <div className="flex-shrink-0">
                  {doc.type === 'image' && doc.preview ? (
                    <img
                      src={doc.preview}
                      alt={doc.file.name}
                      className="w-12 h-12 object-cover rounded"
                    />
                  ) : doc.type === 'pdf' ? (
                    <div className="w-12 h-12 bg-red-100 rounded flex items-center justify-center">
                      <FileText className="w-6 h-6 text-red-600" />
                    </div>
                  ) : (
                    <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center">
                      <Image className="w-6 h-6 text-gray-600" />
                    </div>
                  )}
                </div>

                {/* File Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {doc.file.name}
                  </p>
                  <p className="text-sm text-gray-500">
                    {formatFileSize(doc.file.size)} • {doc.type.toUpperCase()}
                  </p>
                </div>

                {/* Remove Button */}
                <button
                  onClick={() => removeDocument(doc.id)}
                  className="flex-shrink-0 p-1 text-gray-400 hover:text-red-500 transition-colors"
                  title="Удалить документ"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentUpload;