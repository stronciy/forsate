'use client';

import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Layout from '@/components/Layout';

interface AuthErrorPageProps {
  params: {
    locale: string;
  };
}

export default function AuthErrorPage({ params }: AuthErrorPageProps) {
  const { locale } = params;
  const searchParams = useSearchParams();
  const error = searchParams.get('error');

  const getErrorMessage = (errorType: string | null, locale: string) => {
    switch (errorType) {
      case 'AccessDenied':
        return locale === 'ar' 
          ? 'تم رفض الوصول. لم يتم السماح لك بتسجيل الدخول.'
          : 'Access denied. You are not allowed to sign in.';
      case 'Configuration':
        return locale === 'ar'
          ? 'خطأ في التكوين. يرجى المحاولة مرة أخرى لاحقاً.'
          : 'Configuration error. Please try again later.';
      case 'Verification':
        return locale === 'ar'
          ? 'فشل التحقق. يرجى التحقق من بريدك الإلكتروني.'
          : 'Verification failed. Please check your email.';
      case 'Default':
      default:
        return locale === 'ar'
          ? 'حدث خطأ أثناء تسجيل الدخول. يرجى المحاولة مرة أخرى.'
          : 'An error occurred during sign in. Please try again.';
    }
  };

  return (
    <Layout locale={locale}>
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
              <svg
                className="h-6 w-6 text-red-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                />
              </svg>
            </div>
            <h1 className="mt-4 text-3xl font-bold text-gray-900">
              {locale === 'ar' ? 'خطأ في المصادقة' : 'Authentication Error'}
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              {getErrorMessage(error, locale)}
            </p>
            {error && (
              <p className="mt-2 text-xs text-gray-500">
                {locale === 'ar' ? 'رمز الخطأ:' : 'Error code:'} {error}
              </p>
            )}
          </div>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            <div className="space-y-4">
              <Link
                href={`/${locale}/login`}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                {locale === 'ar' ? 'المحاولة مرة أخرى' : 'Try Again'}
              </Link>
              
              <Link
                href={`/${locale}`}
                className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                {locale === 'ar' ? 'العودة إلى الصفحة الرئيسية' : 'Back to Homepage'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
