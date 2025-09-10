'use client';

import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslations } from 'next-intl';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';

interface DeleteProfileFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const DeleteProfileForm: React.FC<DeleteProfileFormProps> = ({ onSuccess, onCancel }) => {
  const [password, setPassword] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showConfirmation, setShowConfirmation] = useState(false);
  const { deleteProfile, user } = useAuth();
  const t = useTranslations('auth');

  const CONFIRM_TEXT = 'DELETE';

  const handleInitialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim()) {
      setShowConfirmation(true);
    }
  };

  const handleFinalDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    if (confirmText !== CONFIRM_TEXT) {
      setError(t('deleteProfile.confirmTextMismatch'));
      setIsLoading(false);
      return;
    }

    try {
      const result = await deleteProfile();
      
      if (result.success) {
        // Profile deleted successfully, user will be logged out automatically
        onSuccess?.();
      } else {
        setError(result.message || t('deleteProfile.failed'));
      }
    } catch (error) {
      setError(t('common.networkError'));
    } finally {
      setIsLoading(false);
    }
  };

  if (!showConfirmation) {
    return (
      <div className="max-w-md mx-auto bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-center mb-4">
          <ExclamationTriangleIcon className="h-12 w-12 text-red-500" />
        </div>
        
        <h2 className="text-2xl font-bold text-center mb-6 text-gray-800">
          {t('deleteProfile.title')}
        </h2>
        
        <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
          <p className="text-red-800 text-sm">
            <strong>{t('deleteProfile.warning')}</strong>
          </p>
          <ul className="mt-2 text-red-700 text-sm list-disc list-inside space-y-1">
            <li>{t('deleteProfile.consequence1')}</li>
            <li>{t('deleteProfile.consequence2')}</li>
            <li>{t('deleteProfile.consequence3')}</li>
            <li>{t('deleteProfile.consequence4')}</li>
          </ul>
        </div>

        <form onSubmit={handleInitialSubmit} className="space-y-4">
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
              {t('deleteProfile.confirmPassword')}
            </label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder={t('deleteProfile.passwordPlaceholder')}
              disabled={isLoading}
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div className="flex space-x-3">
            <button
              type="submit"
              disabled={isLoading || !password.trim()}
              className="flex-1 bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {t('deleteProfile.continue')}
            </button>
            
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
              >
                {t('common.cancel')}
              </button>
            )}
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-center mb-4">
        <ExclamationTriangleIcon className="h-12 w-12 text-red-500" />
      </div>
      
      <h2 className="text-2xl font-bold text-center mb-6 text-red-600">
        {t('deleteProfile.finalConfirmation')}
      </h2>
      
      <div className="bg-red-100 border border-red-300 rounded-md p-4 mb-6">
        <p className="text-red-800 text-sm text-center">
          {t('deleteProfile.aboutToDelete')} <strong>{user?.email}</strong>
        </p>
        <p className="text-red-800 text-sm text-center mt-2">
          {t('deleteProfile.irreversible')}
        </p>
      </div>

      <form onSubmit={handleFinalDelete} className="space-y-4">
        <div>
          <label htmlFor="confirmText" className="block text-sm font-medium text-gray-700 mb-1">
            {t('deleteProfile.typeDelete', { text: CONFIRM_TEXT })}
          </label>
          <input
            type="text"
            id="confirmText"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
            placeholder={CONFIRM_TEXT}
            disabled={isLoading}
          />
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        <div className="flex space-x-3">
          <button
            type="submit"
            disabled={isLoading || confirmText !== CONFIRM_TEXT}
            className="flex-1 bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? t('common.loading') : t('deleteProfile.deleteButton')}
          </button>
          
          <button
            type="button"
            onClick={() => {
              setShowConfirmation(false);
              setConfirmText('');
              setError('');
            }}
            className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
          >
            {t('common.back')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default DeleteProfileForm;