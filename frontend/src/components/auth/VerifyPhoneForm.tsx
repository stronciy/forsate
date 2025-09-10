'use client';

import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslations } from 'next-intl';

interface VerifyPhoneFormProps {
  phone?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const VerifyPhoneForm: React.FC<VerifyPhoneFormProps> = ({ phone, onSuccess, onCancel }) => {
  const [phoneNumber, setPhoneNumber] = useState(phone || '');
  const [verificationCode, setVerificationCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const { verifyPhone } = useAuth();
  const t = useTranslations('auth');

  const handleSendCode = async () => {
    if (!phoneNumber.trim()) {
      setError(t('verifyPhone.phoneRequired'));
      return;
    }

    setIsLoading(true);
    setError('');
    setMessage('');

    try {
      const result = await verifyPhone(phoneNumber, '');
      
      if (result.success) {
        setCodeSent(true);
        setMessage(result.message || t('verifyPhone.codeSent'));
      } else {
        setError(result.message || t('verifyPhone.sendFailed'));
      }
    } catch (error) {
      setError(t('common.networkError'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setMessage('');

    try {
      const result = await verifyPhone(phoneNumber, verificationCode);
      
      if (result.success) {
        setMessage(result.message || t('verifyPhone.success'));
        setTimeout(() => {
          onSuccess?.();
        }, 2000);
      } else {
        setError(result.message || t('verifyPhone.verifyFailed'));
      }
    } catch (error) {
      setError(t('common.networkError'));
    } finally {
      setIsLoading(false);
    }
  };

  const formatPhoneNumber = (value: string) => {
    // Remove all non-digits
    const digits = value.replace(/\D/g, '');
    
    // Format as +7 (XXX) XXX-XX-XX for Russian numbers
    if (digits.startsWith('7') && digits.length <= 11) {
      const match = digits.match(/^7(\d{0,3})(\d{0,3})(\d{0,2})(\d{0,2})$/);
      if (match) {
        let formatted = '+7';
        if (match[1]) formatted += ` (${match[1]}`;
        if (match[2]) formatted += `) ${match[2]}`;
        if (match[3]) formatted += `-${match[3]}`;
        if (match[4]) formatted += `-${match[4]}`;
        return formatted;
      }
    }
    
    return `+${digits}`;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneNumber(e.target.value);
    setPhoneNumber(formatted);
  };

  return (
    <div className="max-w-md mx-auto bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-center mb-6 text-gray-800">
        {t('verifyPhone.title')}
      </h2>
      
      <p className="text-gray-600 text-center mb-6">
        {codeSent ? t('verifyPhone.codeDescription') : t('verifyPhone.description')}
      </p>

      {!codeSent ? (
        <div className="space-y-4">
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
              {t('common.phone')}
            </label>
            <input
              type="tel"
              id="phone"
              value={phoneNumber}
              onChange={handlePhoneChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="+7 (999) 999-99-99"
              disabled={isLoading}
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          {message && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
              {message}
            </div>
          )}

          <div className="flex space-x-3">
            <button
              type="button"
              onClick={handleSendCode}
              disabled={isLoading || !phoneNumber.trim()}
              className="flex-1 bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? t('common.loading') : t('verifyPhone.sendCode')}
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
        </div>
      ) : (
        <form onSubmit={handleVerifyCode} className="space-y-4">
          <div>
            <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-1">
              {t('verifyPhone.verificationCode')}
            </label>
            <input
              type="text"
              id="code"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              required
              maxLength={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent text-center text-lg tracking-widest"
              placeholder="123456"
              disabled={isLoading}
            />
            <p className="text-sm text-gray-500 mt-1">
              {t('verifyPhone.codeSentTo')} {phoneNumber}
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          {message && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
              {message}
            </div>
          )}

          <div className="flex space-x-3">
            <button
              type="submit"
              disabled={isLoading || verificationCode.length !== 6}
              className="flex-1 bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? t('common.loading') : t('verifyPhone.verify')}
            </button>
            
            <button
              type="button"
              onClick={() => {
                setCodeSent(false);
                setVerificationCode('');
                setMessage('');
                setError('');
              }}
              className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
            >
              {t('verifyPhone.changePhone')}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default VerifyPhoneForm;