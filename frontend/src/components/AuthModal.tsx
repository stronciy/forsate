'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  locale: string;
  redirectPath?: string;
}

export default function AuthModal({ isOpen, onClose, locale, redirectPath }: AuthModalProps) {
  const router = useRouter();

  useEffect(() => {
    if (isOpen) {
      // Auto redirect after 3 seconds
      const timer = setTimeout(() => {
        handleRedirect();
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleRedirect = () => {
    onClose();
    const loginUrl = `/${locale}/login`;
    const finalUrl = redirectPath ? `${loginUrl}?redirect=${encodeURIComponent(redirectPath)}` : loginUrl;
    router.push(finalUrl);
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
        {/* Modal */}
        <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
          {/* Icon */}
          <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full">
            <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>

          {/* Title */}
          <h3 className="text-lg font-semibold text-gray-900 text-center mb-2">
            {locale === 'ar' ? 'مشكلة في المصادقة' : 'Authentication Issue'}
          </h3>

          {/* Message */}
          <p className="text-gray-600 text-center mb-6">
            {locale === 'ar' 
              ? 'انتهت صلاحية جلستك أو حدثت مشكلة في المصادقة. يرجى تسجيل الدخول مرة أخرى.'
              : 'Your session has expired or there was an authentication issue. Please log in again.'
            }
          </p>

          {/* Buttons */}
          <div className="flex space-x-3 rtl:space-x-reverse">
            <button
              onClick={handleRedirect}
              className="flex-1 bg-red-500 hover:bg-red-600 text-white font-medium py-2 px-4 rounded-lg transition-colors"
            >
              {locale === 'ar' ? 'تسجيل الدخول' : 'Login'}
            </button>
            <button
              onClick={onClose}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium py-2 px-4 rounded-lg transition-colors"
            >
              {locale === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
          </div>

          {/* Auto redirect notice */}
          <p className="text-xs text-gray-500 text-center mt-3">
            {locale === 'ar' 
              ? 'سيتم التوجيه تلقائياً خلال 3 ثوانٍ'
              : 'Auto redirecting in 3 seconds'
            }
          </p>
        </div>
      </div>
    </>
  );
}