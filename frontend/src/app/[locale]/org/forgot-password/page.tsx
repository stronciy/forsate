'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

export default function ForgotPasswordPage() {
  const params = useParams();
  const locale = params.locale as string;
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/organizations/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          lang: locale
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(true);
      } else {
        setError(data.error || 'Failed to send reset email');
      }
    } catch (error) {
      console.error('Forgot password error:', error);
      setError(locale === 'ar' ? 'خطأ في الاتصال' : 'Connection error');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 relative">
        {/* Language Switcher */}
        <div className="absolute top-4 right-4 z-10">
          <Link
            href={`/${locale === 'ar' ? 'en' : 'ar'}/org/forgot-password`}
            className="flex items-center space-x-2 rtl:space-x-reverse bg-white/80 backdrop-blur-sm hover:bg-white/90 text-gray-700 hover:text-blue-600 px-4 py-2 rounded-lg shadow-sm transition-all duration-200 border border-white/20"
          >
            <span className="text-lg">🌐</span>
            <span className="font-medium text-sm">
              {locale === 'ar' ? 'English' : 'العربية'}
            </span>
          </Link>
        </div>

        <div className="flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 min-h-screen">
          <div className="max-w-md w-full space-y-8">
            <div className="text-center">
              <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse mb-6">
                <span className="text-3xl">📧</span>
                <h1 className="text-3xl font-bold text-gray-900">
                  {locale === 'ar' ? 'تم إرسال البريد الإلكتروني' : 'Email Sent'}
                </h1>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-8">
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-6">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-green-800">
                      {locale === 'ar' ? 'تم إرسال رابط إعادة التعيين' : 'Reset Link Sent'}
                    </h3>
                    <div className="mt-2 text-sm text-green-700">
                      <p>
                        {locale === 'ar'
                          ? 'إذا كان هناك حساب بهذا البريد الإلكتروني، فقد تم إرسال رابط إعادة تعيين كلمة المرور. يرجى التحقق من صندوق الوارد الخاص بك.'
                          : 'If an account with that email exists, a password reset link has been sent. Please check your inbox.'
                        }
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg">
                  <h4 className="font-medium mb-2">
                    {locale === 'ar' ? 'الخطوات التالية:' : 'Next Steps:'}
                  </h4>
                  <ul className="text-sm space-y-1">
                    <li>
                      {locale === 'ar' 
                        ? '1. تحقق من صندوق الوارد الخاص بك' 
                        : '1. Check your email inbox'
                      }
                    </li>
                    <li>
                      {locale === 'ar' 
                        ? '2. انقر على رابط إعادة التعيين' 
                        : '2. Click the reset link'
                      }
                    </li>
                    <li>
                      {locale === 'ar' 
                        ? '3. أدخل كلمة المرور الجديدة' 
                        : '3. Enter your new password'
                      }
                    </li>
                  </ul>
                </div>

                <div className="text-center space-y-4">
                  <Link
                    href={'/' + locale + '/org/login'}
                    className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200"
                  >
                    {locale === 'ar' ? 'العودة إلى تسجيل الدخول' : 'Back to Login'}
                  </Link>
                  
                  <div>
                    <button
                      onClick={() => setSuccess(false)}
                      className="text-blue-600 hover:text-blue-700 text-sm"
                    >
                      {locale === 'ar' ? 'إرسال مرة أخرى' : 'Send Again'}
                    </button>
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 relative">
      {/* Language Switcher */}
      <div className="absolute top-4 right-4 z-10">
        <Link
          href={`/${locale === 'ar' ? 'en' : 'ar'}/org/forgot-password`}
          className="flex items-center space-x-2 rtl:space-x-reverse bg-white/80 backdrop-blur-sm hover:bg-white/90 text-gray-700 hover:text-blue-600 px-4 py-2 rounded-lg shadow-sm transition-all duration-200 border border-white/20"
        >
          <span className="text-lg">🌐</span>
          <span className="font-medium text-sm">
            {locale === 'ar' ? 'English' : 'العربية'}
          </span>
        </Link>
      </div>

      <div className="flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 min-h-screen">
        <div className="max-w-md w-full space-y-8">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse mb-6">
              <span className="text-3xl">🔐</span>
              <h1 className="text-3xl font-bold text-gray-900">
                {locale === 'ar' ? 'نسيت كلمة المرور؟' : 'Forgot Password?'}
              </h1>
            </div>
            <p className="text-gray-600">
              {locale === 'ar' 
                ? 'أدخل بريدك الإلكتروني وسنرسل لك رابط إعادة تعيين كلمة المرور' 
                : 'Enter your email address and we\'ll send you a password reset link'
              }
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  {locale === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={locale === 'ar' ? 'البريد الإلكتروني للمنظمة' : 'organization@example.com'}
                  dir="ltr"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200"
              >
                {loading 
                  ? (locale === 'ar' ? 'جاري الإرسال...' : 'Sending...') 
                  : (locale === 'ar' ? 'إرسال رابط إعادة التعيين' : 'Send Reset Link')
                }
              </button>
            </form>

            <div className="mt-6 text-center">
              <Link
                href={'/' + locale + '/org/login'}
                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                {locale === 'ar' ? '← العودة إلى تسجيل الدخول' : '← Back to Login'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
