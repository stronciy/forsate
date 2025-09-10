'use client';

import { useEffect, useState, use } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';

interface VerificationResult {
  success: boolean;
  message: string;
  error?: string;
  organizationId?: string;
  email?: string;
  name?: string;
}

export default function VerifyEmailPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  const searchParams = useSearchParams();
  const router = useRouter();
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = searchParams.get('token');
    
    if (!token) {
      setVerificationResult({
        success: false,
        message: '',
        error: locale === 'ar' ? 'رمز التحقق مفقود' : 'Verification token is missing'
      });
      setIsLoading(false);
      return;
    }

    verifyEmail(token);
  }, [searchParams, locale]);

  const verifyEmail = async (token: string) => {
    try {
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/organizations/verify-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        console.error('Non-JSON response:', text);
        throw new Error('Server returned non-JSON response');
      }

      const data = await response.json();

      if (data.success) {
        setVerificationResult({
          success: true,
          message: data.message,
          organizationId: data.data?.organizationId,
          email: data.data?.email,
          name: data.data?.name
        });
      } else {
        setVerificationResult({
          success: false,
          message: '',
          error: data.error
        });
      }
    } catch (error) {
      console.error('Email verification error:', error);
      setVerificationResult({
        success: false,
        message: '',
        error: locale === 'ar' ? 'حدث خطأ أثناء التحقق' : 'An error occurred during verification'
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <h2 className="mt-4 text-lg font-medium text-gray-900">
                {locale === 'ar' ? 'جاري التحقق من البريد الإلكتروني...' : 'Verifying email address...'}
              </h2>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {locale === 'ar' ? 'فرصتي' : 'Forsate'}
          </h1>
          <p className="text-gray-600">
            {locale === 'ar' ? 'منصة المسابقات والجوائز' : 'Competitions & Prizes Platform'}
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          {verificationResult?.success ? (
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              
              <h2 className="text-lg font-medium text-gray-900 mb-2">
                {locale === 'ar' ? '✅ تم التحقق بنجاح!' : '✅ Email Verified Successfully!'}
              </h2>
              
              <p className="text-sm text-gray-600 mb-6">
                {verificationResult.message}
              </p>

              {verificationResult.name && (
                <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mb-6">
                  <h3 className="text-sm font-medium text-blue-800 mb-2">
                    {locale === 'ar' ? 'الخطوات التالية:' : 'Next Steps:'}
                  </h3>
                  <ul className="text-sm text-blue-700 space-y-1">
                    <li>
                      {locale === 'ar' 
                        ? '⏳ انتظار موافقة الإدارة على طلبك'
                        : '⏳ Wait for admin approval of your application'
                      }
                    </li>
                    <li>
                      {locale === 'ar' 
                        ? '📧 سيتم إشعارك عبر البريد الإلكتروني عند الموافقة'
                        : '📧 You\'ll be notified via email when approved'
                      }
                    </li>
                    <li>
                      {locale === 'ar' 
                        ? '🚀 بعد الموافقة يمكنك البدء في إنشاء المسابقات'
                        : '🚀 After approval, you can start creating competitions'
                      }
                    </li>
                  </ul>
                </div>
              )}

              <div className="space-y-3">
                <Link
                  href={'/' + locale + '/org/login'}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  {locale === 'ar' ? 'تسجيل الدخول' : 'Login to Dashboard'}
                </Link>
                
                <Link
                  href={'/' + locale + ''}
                  className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  {locale === 'ar' ? 'العودة للصفحة الرئيسية' : 'Back to Homepage'}
                </Link>
              </div>
            </div>
          ) : (
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              
              <h2 className="text-lg font-medium text-gray-900 mb-2">
                {locale === 'ar' ? '❌ فشل التحقق' : '❌ Verification Failed'}
              </h2>
              
              <p className="text-sm text-red-600 mb-6">
                {verificationResult?.error}
              </p>

              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-6">
                <h3 className="text-sm font-medium text-yellow-800 mb-2">
                  {locale === 'ar' ? 'الأسباب المحتملة:' : 'Possible reasons:'}
                </h3>
                <ul className="text-sm text-yellow-700 space-y-1">
                  <li>
                    {locale === 'ar' 
                      ? '⏰ انتهت صلاحية رابط التحقق (24 ساعة)'
                      : '⏰ Verification link expired (24 hours)'
                    }
                  </li>
                  <li>
                    {locale === 'ar' 
                      ? '🔗 رابط التحقق غير صحيح أو تالف'
                      : '🔗 Invalid or corrupted verification link'
                    }
                  </li>
                  <li>
                    {locale === 'ar' 
                      ? '✅ تم التحقق من البريد الإلكتروني مسبقاً'
                      : '✅ Email already verified'
                    }
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <Link
                  href={'/' + locale + '/org/resend-verification'}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  {locale === 'ar' ? 'إعادة إرسال رابط التحقق' : 'Resend Verification Link'}
                </Link>
                
                <Link
                  href={'/' + locale + '/org/register'}
                  className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  {locale === 'ar' ? 'التسجيل مرة أخرى' : 'Register Again'}
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
