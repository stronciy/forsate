'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircleIcon, XCircleIcon, InformationCircleIcon } from '@heroicons/react/24/outline';
import { useAuth } from '@/contexts/AuthContext';

interface VerificationResult {
  success: boolean;
  message: string;
  error?: string;
}

interface VerifyEmailPageProps {
  params: Promise<{ locale: string }>;
}

export default function VerifyEmailPage({ params }: VerifyEmailPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loadProfile } = useAuth();
  const [locale, setLocale] = useState('ar');
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Get locale from params
  useEffect(() => {
    params.then(({ locale: paramLocale }) => {
      setLocale(paramLocale);
    });
  }, [params]);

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

  // Remove auto redirect - user will manually navigate using Login button

  const verifyEmail = async (token: string) => {
    try {
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/user/auth/verify-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          token,
          lang: locale 
        }),
      });

      const data = await response.json();

      if (data.success) {
        setVerificationResult({
          success: true,
          message: data.message || (locale === 'ar' 
            ? 'تم تأكيد البريد الإلكتروني بنجاح' 
            : 'Email verified successfully')
        });
        
        // Update user profile to reflect email verification
        try {
          await loadProfile();
        } catch (error) {
          console.error('Failed to update profile after email verification:', error);
        }
      } else {
        setVerificationResult({
          success: false,
          message: '',
          error: data.error || (locale === 'ar' 
            ? 'فشل في تأكيد البريد الإلكتروني' 
            : 'Email verification failed')
        });
      }
    } catch (error) {
      console.error('Email verification error:', error);
      setVerificationResult({
        success: false,
        message: '',
        error: locale === 'ar' ? 'حدث خطأ في الاتصال' : 'Connection error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoToLogin = () => {
    window.location.href = 'https://forsate.com/' + locale + '/login';
  };

  const handleResendVerification = () => {
    router.push('/' + locale + '/verify-email-pending');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-lg">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-blue-100 mb-4">
              <InformationCircleIcon className="h-8 w-8 text-blue-600 animate-pulse" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              {locale === 'ar' ? 'جاري التحقق من البريد الإلكتروني' : 'Verifying Your Email'}
            </h2>
            <p className="text-lg text-gray-600">
              {locale === 'ar'
                ? 'يرجى الانتظار بينما نتحقق من بريدك الإلكتروني'
                : 'Please wait while we verify your email address'
              }
            </p>
          </div>

          {/* Loading Card */}
          <div className="bg-white shadow-xl rounded-lg p-8">
            <div className="text-center">
              {/* Animated Spinner */}
              <div className="relative mx-auto mb-6">
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 mx-auto"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-8 h-8 bg-blue-600 rounded-full animate-pulse"></div>
                </div>
              </div>

              {/* Progress Steps */}
              <div className="space-y-4 mb-6">
                <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse">
                  <div className="w-3 h-3 bg-blue-600 rounded-full animate-pulse"></div>
                  <span className="text-sm text-gray-600">
                    {locale === 'ar' ? 'التحقق من صحة الرابط...' : 'Validating verification link...'}
                  </span>
                </div>
                <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse">
                  <div className="w-3 h-3 bg-gray-300 rounded-full"></div>
                  <span className="text-sm text-gray-400">
                    {locale === 'ar' ? 'تفعيل الحساب...' : 'Activating account...'}
                  </span>
                </div>
                <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse">
                  <div className="w-3 h-3 bg-gray-300 rounded-full"></div>
                  <span className="text-sm text-gray-400">
                    {locale === 'ar' ? 'إعداد الحساب...' : 'Setting up account...'}
                  </span>
                </div>
              </div>

              {/* Information Panel */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start">
                  <InformationCircleIcon className="h-5 w-5 text-blue-400 mt-0.5 mr-2 rtl:mr-0 rtl:ml-2 flex-shrink-0" />
                  <div className="text-left rtl:text-right">
                    <h4 className="text-sm font-medium text-blue-800 mb-2">
                      {locale === 'ar' ? 'ما يحدث الآن:' : 'What\'s happening now:'}
                    </h4>
                    <ul className="text-sm text-blue-700 space-y-1">
                      <li>
                        {locale === 'ar'
                          ? ' التحقق من صحة رمز التأكيد'
                          : ' Verifying your confirmation token'
                        }
                      </li>
                      <li>
                        {locale === 'ar'
                          ? ' تفعيل حسابك في النظام'
                          : ' Activating your account in our system'
                        }
                      </li>
                      <li>
                        {locale === 'ar'
                          ? ' إعداد ملفك الشخصي'
                          : ' Setting up your profile'
                        }
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold text-gray-900">
            {locale === 'ar' ? 'تأكيد البريد الإلكتروني' : 'Email Verification'}
          </h2>
          <p className="mt-2 text-gray-600">
            {locale === 'ar' ? 'نتيجة عملية التحقق من بريدك الإلكتروني' : 'Your email verification result'}
          </p>
        </div>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-lg">
        <div className="bg-white shadow-xl rounded-lg py-8 px-6 sm:px-10">
          {verificationResult?.success ? (
            <div className="text-center">
              {/* Success Animation */}
              <div className="relative mx-auto mb-6">
                <div className="mx-auto flex items-center justify-center h-20 w-20 rounded-full bg-green-100 animate-pulse">
                  <CheckCircleIcon className="h-12 w-12 text-green-600" />
                </div>
                <div className="absolute -top-2 -right-2 h-6 w-6 bg-green-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-bold">✓</span>
                </div>
              </div>

              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                {locale === 'ar' ? '🎉 تم التحقق بنجاح!' : '🎉 Email Verified Successfully!'}
              </h3>

              <p className="text-gray-600 mb-6">
                {verificationResult.message}
              </p>

              {/* Success Information Panel */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
                <div className="text-left rtl:text-right">
                  <h4 className="text-lg font-semibold text-green-800 mb-4 text-center">
                    {locale === 'ar' ? 'تم تفعيل حسابك بنجاح!' : 'Your Account is Now Active!'}
                  </h4>

                  <div className="space-y-3">
                    <div className="flex items-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-3 rtl:mr-0 rtl:ml-3"></div>
                      <span className="text-sm text-green-700">
                        {locale === 'ar'
                          ? 'تم تأكيد عنوان بريدك الإلكتروني'
                          : 'Your email address has been confirmed'
                        }
                      </span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-3 rtl:mr-0 rtl:ml-3"></div>
                      <span className="text-sm text-green-700">
                        {locale === 'ar'
                          ? 'يمكنك الآن تسجيل الدخول إلى حسابك'
                          : 'You can now sign in to your account'
                        }
                      </span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-3 rtl:mr-0 rtl:ml-3"></div>
                      <span className="text-sm text-green-700">
                        {locale === 'ar'
                          ? 'جميع ميزات المنصة متاحة لك الآن'
                          : 'All platform features are now available'
                        }
                      </span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-3 rtl:mr-0 rtl:ml-3"></div>
                      <span className="text-sm text-green-700">
                        {locale === 'ar'
                          ? 'يمكنك البدء في شراء التذاكر والمشاركة'
                          : 'You can start purchasing tickets and participating'
                        }
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={handleGoToLogin}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-base font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors"
              >
                {locale === 'ar' ? 'تسجيل الدخول الآن' : 'Login Now'}
              </button>
            </div>
          ) : (
            <div className="text-center">
              {/* Error Animation */}
              <div className="relative mx-auto mb-6">
                <div className="mx-auto flex items-center justify-center h-20 w-20 rounded-full bg-red-100">
                  <XCircleIcon className="h-12 w-12 text-red-600" />
                </div>
                <div className="absolute -top-2 -right-2 h-6 w-6 bg-red-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-bold">!</span>
                </div>
              </div>

              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                {locale === 'ar' ? '❌ فشل التحقق' : '❌ Verification Failed'}
              </h3>

              <p className="text-gray-600 mb-6">
                {verificationResult?.error}
              </p>

              {/* Error Information Panel */}
              <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6">
                <div className="text-left rtl:text-right">
                  <h4 className="text-lg font-semibold text-red-800 mb-4 text-center">
                    {locale === 'ar' ? 'الأسباب المحتملة للفشل:' : 'Possible Reasons for Failure:'}
                  </h4>

                  <div className="space-y-3">
                    <div className="flex items-start">
                      <div className="w-2 h-2 bg-red-500 rounded-full mr-3 rtl:mr-0 rtl:ml-3 mt-2"></div>
                      <div>
                        <span className="text-sm font-medium text-red-800">
                          {locale === 'ar' ? 'انتهاء صلاحية الرابط' : 'Link Expired'}
                        </span>
                        <p className="text-xs text-red-600 mt-1">
                          {locale === 'ar'
                            ? 'روابط التحقق صالحة لمدة 24 ساعة فقط من وقت الإرسال'
                            : 'Verification links are valid for only 24 hours from sending'
                          }
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start">
                      <div className="w-2 h-2 bg-red-500 rounded-full mr-3 rtl:mr-0 rtl:ml-3 mt-2"></div>
                      <div>
                        <span className="text-sm font-medium text-red-800">
                          {locale === 'ar' ? 'تم استخدام الرابط مسبقاً' : 'Link Already Used'}
                        </span>
                        <p className="text-xs text-red-600 mt-1">
                          {locale === 'ar'
                            ? 'كل رابط تحقق يمكن استخدامه مرة واحدة فقط'
                            : 'Each verification link can only be used once'
                          }
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start">
                      <div className="w-2 h-2 bg-red-500 rounded-full mr-3 rtl:mr-0 rtl:ml-3 mt-2"></div>
                      <div>
                        <span className="text-sm font-medium text-red-800">
                          {locale === 'ar' ? 'رابط غير صحيح' : 'Invalid Link'}
                        </span>
                        <p className="text-xs text-red-600 mt-1">
                          {locale === 'ar'
                            ? 'الرابط قد يكون تالفاً أو غير مكتمل'
                            : 'The link may be corrupted or incomplete'
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Help Panel */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <div className="flex items-start">
                  <InformationCircleIcon className="h-5 w-5 text-blue-400 mt-0.5 mr-2 rtl:mr-0 rtl:ml-2 flex-shrink-0" />
                  <div className="text-left rtl:text-right">
                    <h4 className="text-sm font-medium text-blue-800 mb-2">
                      {locale === 'ar' ? 'ماذا يمكنك فعله الآن:' : 'What you can do now:'}
                    </h4>
                    <ul className="text-sm text-blue-700 space-y-1">
                      <li>
                        {locale === 'ar'
                          ? ' اطلب رابط تحقق جديد من الأسفل'
                          : ' Request a new verification link below'
                        }
                      </li>
                      <li>
                        {locale === 'ar'
                          ? ' تحقق من صندوق البريد الوارد والرسائل المهملة'
                          : ' Check your inbox and spam folder'
                        }
                      </li>
                      <li>
                        {locale === 'ar'
                          ? ' تأكد من نسخ الرابط كاملاً'
                          : ' Make sure you copied the complete link'
                        }
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={handleResendVerification}
                  className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-base font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                >
                  <svg className="w-5 h-5 mr-2 rtl:mr-0 rtl:ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                  </svg>
                  {locale === 'ar' ? 'إرسال رابط جديد' : 'Send New Verification Link'}
                </button>

                <button
                  onClick={handleGoToLogin}
                  className="w-full flex justify-center py-3 px-4 border border-gray-300 rounded-lg shadow-sm text-base font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                >
                  <svg className="w-5 h-5 mr-2 rtl:mr-0 rtl:ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 17l-5-5m0 0l5-5m-5 5h12"/>
                  </svg>
                  {locale === 'ar' ? 'العودة إلى تسجيل الدخول' : 'Back to Login'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
