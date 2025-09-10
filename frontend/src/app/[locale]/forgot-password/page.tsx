'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Layout from '@/components/Layout';
import { CheckCircleIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';

export default function ForgotPasswordPage() {
  const params = useParams();
  const locale = params.locale as string;
  
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email) {
      setError(locale === 'ar' ? 'البريد الإلكتروني مطلوب' : 'Email is required');
      return;
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      setError(locale === 'ar' ? 'البريد الإلكتروني غير صحيح' : 'Email is invalid');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/user/auth/forgot-password', {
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
        setIsSubmitted(true);
      } else {
        setError(data.error || (locale === 'ar' ? 'حدث خطأ غير متوقع' : 'An unexpected error occurred'));
      }
    } catch (error) {
      console.error('Forgot password error:', error);
      setError(locale === 'ar' ? 'حدث خطأ في الاتصال' : 'Connection error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Layout locale={locale}>
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {locale === 'ar' ? 'فرصتي' : 'Forsate'}
            </h1>
            <h2 className="text-xl font-semibold text-gray-700">
              {locale === 'ar' ? 'نسيت كلمة المرور؟' : 'Forgot Password?'}
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              {locale === 'ar' 
                ? 'أدخل بريدك الإلكتروني وسنرسل لك رابط إعادة تعيين كلمة المرور'
                : 'Enter your email address and we\'ll send you a password reset link'
              }
            </p>
          </div>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            {isSubmitted ? (
              <div className="text-center">
                <CheckCircleIcon className="mx-auto h-12 w-12 text-green-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {locale === 'ar' ? 'تم إرسال البريد الإلكتروني!' : 'Email Sent!'}
                </h3>
                <p className="text-sm text-gray-600 mb-6">
                  {locale === 'ar'
                    ? 'إذا كان البريد الإلكتروني موجود في نظامنا، ستتلقى رابط إعادة تعيين كلمة المرور خلال دقائق قليلة.'
                    : 'If the email exists in our system, you will receive a password reset link within a few minutes.'
                  }
                </p>
                <div className="space-y-3">
                  <Link
                    href={'/' + locale + '/login'}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200 inline-block text-center"
                  >
                    {locale === 'ar' ? 'العودة إلى تسجيل الدخول' : 'Back to Sign In'}
                  </Link>
                  <button
                    onClick={() => {
                      setIsSubmitted(false);
                      setEmail('');
                    }}
                    className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2 px-4 rounded-lg transition-colors duration-200"
                  >
                    {locale === 'ar' ? 'إرسال إلى بريد آخر' : 'Send to different email'}
                  </button>
                </div>
              </div>
            ) : (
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
                    type="email"
                    id="email"
                    name="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    placeholder={locale === 'ar' ? 'أدخل بريدك الإلكتروني' : 'Enter your email address'}
                    dir={locale === 'ar' ? 'rtl' : 'ltr'}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center"
                >
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      {locale === 'ar' ? 'جاري الإرسال...' : 'Sending...'}
                    </>
                  ) : (
                    locale === 'ar' ? 'إرسال رابط إعادة التعيين' : 'Send Reset Link'
                  )}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link 
            href={'/' + locale + '/login'}
            className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 transition-colors duration-200"
          >
            <ArrowLeftIcon className={`h-4 w-4 ${locale === 'ar' ? 'ml-1 rotate-180' : 'mr-1'}`} />
            {locale === 'ar' ? 'العودة إلى تسجيل الدخول' : 'Back to Sign In'}
          </Link>
        </div>
      </div>
    </Layout>
  );
}
