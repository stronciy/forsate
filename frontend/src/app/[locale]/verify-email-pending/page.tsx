'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';

interface VerifyEmailPendingPageProps {
  params: Promise<{ locale: string }>;
}

export default function VerifyEmailPendingPage({ params }: VerifyEmailPendingPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [locale, setLocale] = useState('ar');
  const [email, setEmail] = useState('');
  const [isResending, setIsResending] = useState(false);
  const [resendStatus, setResendStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [resendMessage, setResendMessage] = useState('');

  // Get locale from params
  useEffect(() => {
    params.then(({ locale: paramLocale }) => {
      setLocale(paramLocale);
    });
  }, [params]);

  // Get email from URL params
  useEffect(() => {
    const emailParam = searchParams.get('email');
    if (emailParam) {
      setEmail(decodeURIComponent(emailParam));
    }
  }, [searchParams]);

  const handleResendEmail = async () => {
    if (!email) {
      setResendStatus('error');
      setResendMessage(locale === 'ar' ? 'البريد الإلكتروني مطلوب' : 'Email is required');
      return;
    }

    setIsResending(true);
    setResendStatus('idle');

    try {
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/user/auth/resend-verification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          lang: locale
        }),
      });

      const responseText = await response.text();
      if (!responseText) {
        throw new Error('Empty response from server');
      }

      const data = JSON.parse(responseText);

      // Handle 400 status with already verified email
      if (!response.ok && response.status === 400) {
        if (data.error === 'Email is already verified' || data.error === 'البريد الإلكتروني مؤكد بالفعل') {
          setResendStatus('success');
          setResendMessage(locale === 'ar' 
            ? 'البريد الإلكتروني مؤكد بالفعل! سيتم توجيهك إلى لوحة التحكم...' 
            : 'Email is already verified! Redirecting to dashboard...');
          
          // Redirect to dashboard after 2 seconds
          setTimeout(() => {
            router.push('/' + locale + '/dashboard');
          }, 2000);
          return;
        } else {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
      }

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      if (data.success) {
        setResendStatus('success');
        setResendMessage(data.message || (locale === 'ar' 
          ? 'تم إرسال رسالة التحقق مرة أخرى' 
          : 'Verification email sent again'));
      } else {
        // Check if email is already verified
        if (data.error === 'Email is already verified' || data.error === 'البريد الإلكتروني مؤكد بالفعل') {
          setResendStatus('success');
          setResendMessage(locale === 'ar' 
            ? 'البريد الإلكتروني مؤكد بالفعل! سيتم توجيهك إلى لوحة التحكم...' 
            : 'Email is already verified! Redirecting to dashboard...');
          
          // Redirect to dashboard after 2 seconds
          setTimeout(() => {
            router.push('/' + locale + '/dashboard');
          }, 2000);
        } else {
          setResendStatus('error');
          setResendMessage(data.error || (locale === 'ar' 
            ? 'فشل في إرسال البريد الإلكتروني' 
            : 'Failed to send email'));
        }
      }
    } catch (error) {
      console.error('Resend email error:', error);
      setResendStatus('error');
      setResendMessage(locale === 'ar' ? 'حدث خطأ في الاتصال' : 'Connection error');
    } finally {
      setIsResending(false);
    }
  };

  const handleGoToLogin = () => {
    router.push('/' + locale + '/login');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center">
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-blue-100 mb-6">
            <svg className="h-8 w-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          
          <h2 className="text-3xl font-extrabold text-gray-900 mb-4">
            {locale === 'ar' ? 'تحقق من بريدك الإلكتروني' : 'Check Your Email'}
          </h2>
          
          <p className="text-lg text-gray-600 mb-2">
            {locale === 'ar' 
              ? 'تم إرسال رسالة تحقق إلى بريدك الإلكتروني'
              : 'A verification email has been sent to your email address'
            }
          </p>
          
          {email && (
            <p className="text-sm font-medium text-blue-600 mb-6">
              {email}
            </p>
          )}
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <div className="space-y-6">
            {/* Instructions */}
            <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
              <h3 className="text-sm font-medium text-blue-800 mb-2">
                {locale === 'ar' ? 'الخطوات التالية:' : 'Next Steps:'}
              </h3>
              <ul className="text-sm text-blue-700 space-y-2">
                <li className="flex items-start">
                  <span className="mr-2 rtl:mr-0 rtl:ml-2">1.</span>
                  <span>
                    {locale === 'ar' 
                      ? 'تحقق من صندوق الوارد في بريدك الإلكتروني'
                      : 'Check your email inbox'
                    }
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2 rtl:mr-0 rtl:ml-2">2.</span>
                  <span>
                    {locale === 'ar' 
                      ? 'انقر على رابط التحقق في الرسالة'
                      : 'Click the verification link in the email'
                    }
                  </span>
                </li>
                <li className="flex items-start">
                  <span className="mr-2 rtl:mr-0 rtl:ml-2">3.</span>
                  <span>
                    {locale === 'ar' 
                      ? 'سيتم تفعيل حسابك وتوجيهك لتسجيل الدخول'
                      : 'Your account will be activated and you\'ll be redirected to login'
                    }
                  </span>
                </li>
              </ul>
            </div>

            {/* Resend Status Messages */}
            {resendStatus === 'success' && (
              <div className="bg-green-50 border border-green-200 rounded-md p-4">
                <div className="flex">
                  <CheckCircleIcon className="h-5 w-5 text-green-400" />
                  <div className="ml-3 rtl:ml-0 rtl:mr-3">
                    <p className="text-sm text-green-700">{resendMessage}</p>
                  </div>
                </div>
              </div>
            )}

            {resendStatus === 'error' && (
              <div className="bg-red-50 border border-red-200 rounded-md p-4">
                <div className="flex">
                  <ExclamationTriangleIcon className="h-5 w-5 text-red-400" />
                  <div className="ml-3 rtl:ml-0 rtl:mr-3">
                    <p className="text-sm text-red-700">{resendMessage}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Resend Email Button */}
            <div>
              <button
                onClick={handleResendEmail}
                disabled={isResending}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isResending ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2 rtl:mr-0 rtl:ml-2"></div>
                    {locale === 'ar' ? 'جاري الإرسال...' : 'Sending...'}
                  </div>
                ) : (
                  locale === 'ar' ? 'إعادة إرسال البريد الإلكتروني' : 'Resend Verification Email'
                )}
              </button>
            </div>

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">
                  {locale === 'ar' ? 'أو' : 'or'}
                </span>
              </div>
            </div>

            {/* Go to Login Button */}
            <div>
              <button
                onClick={handleGoToLogin}
                className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                {locale === 'ar' ? 'العودة إلى تسجيل الدخول' : 'Back to Login'}
              </button>
            </div>

            {/* Help Text */}
            <div className="text-center">
              <p className="text-xs text-gray-500">
                {locale === 'ar' 
                  ? 'لم تتلق البريد الإلكتروني؟ تحقق من مجلد الرسائل غير المرغوب فيها'
                  : 'Didn\'t receive the email? Check your spam folder'
                }
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
