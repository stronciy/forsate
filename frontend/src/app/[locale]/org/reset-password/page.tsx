'use client';

import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';

export default function ResetPasswordPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const locale = params.locale as string;
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      setError(locale === 'ar' ? 'رمز إعادة التعيين مفقود' : 'Reset token is missing');
    }
  }, [token, locale]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (password !== confirmPassword) {
      setError(locale === 'ar' ? 'كلمات المرور غير متطابقة' : 'Passwords do not match');
      setLoading(false);
      return;
    }

    if (password.length < 8) {
      setError(locale === 'ar' ? 'يجب أن تكون كلمة المرور 8 أحرف على الأقل' : 'Password must be at least 8 characters long');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/organizations/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token,
          password,
          lang: locale
        }),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(true);
        // Redirect to login after 3 seconds
        setTimeout(() => {
          router.push('/' + locale + '/org/login');
        }, 3000);
      } else {
        setError(data.error || 'Failed to reset password');
      }
    } catch (error) {
      console.error('Reset password error:', error);
      setError(locale === 'ar' ? 'خطأ في الاتصال' : 'Connection error');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 relative">
        {/* Language Switcher */}
        <div className="absolute top-4 right-4 z-10">
          <Link
            href={`/${locale === 'ar' ? 'en' : 'ar'}/org/reset-password${token ? `?token=${token}` : ''}`}
            className="flex items-center space-x-2 rtl:space-x-reverse bg-white/80 backdrop-blur-sm hover:bg-white/90 text-gray-700 hover:text-green-600 px-4 py-2 rounded-lg shadow-sm transition-all duration-200 border border-white/20"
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
                <span className="text-3xl">✅</span>
                <h1 className="text-3xl font-bold text-gray-900">
                  {locale === 'ar' ? 'تم تغيير كلمة المرور' : 'Password Changed'}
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
                      {locale === 'ar' ? 'تم بنجاح!' : 'Success!'}
                    </h3>
                    <div className="mt-2 text-sm text-green-700">
                      <p>
                        {locale === 'ar'
                          ? 'تم إعادة تعيين كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.'
                          : 'Password has been reset successfully. You can now login with your new password.'
                        }
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-center">
                <p className="text-gray-600 mb-4">
                  {locale === 'ar' 
                    ? 'سيتم توجيهك إلى صفحة تسجيل الدخول خلال 3 ثوانٍ...' 
                    : 'You will be redirected to the login page in 3 seconds...'
                  }
                </p>
                
                <Link
                  href={'/' + locale + '/org/login'}
                  className="inline-block bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200"
                >
                  {locale === 'ar' ? 'تسجيل الدخول الآن' : 'Login Now'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-100 relative">
        <div className="flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 min-h-screen">
          <div className="max-w-md w-full space-y-8">
            <div className="text-center">
              <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse mb-6">
                <span className="text-3xl">❌</span>
                <h1 className="text-3xl font-bold text-gray-900">
                  {locale === 'ar' ? 'رابط غير صالح' : 'Invalid Link'}
                </h1>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-8">
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
                <p>
                  {locale === 'ar'
                    ? 'رابط إعادة تعيين كلمة المرور غير صالح أو منتهي الصلاحية.'
                    : 'The password reset link is invalid or has expired.'
                  }
                </p>
              </div>

              <div className="text-center space-y-4">
                <Link
                  href={'/' + locale + '/org/forgot-password'}
                  className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200"
                >
                  {locale === 'ar' ? 'طلب رابط جديد' : 'Request New Link'}
                </Link>
                
                <div>
                  <Link
                    href={'/' + locale + '/org/login'}
                    className="text-blue-600 hover:text-blue-700 text-sm"
                  >
                    {locale === 'ar' ? 'العودة إلى تسجيل الدخول' : 'Back to Login'}
                  </Link>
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
          href={`/${locale === 'ar' ? 'en' : 'ar'}/org/reset-password${token ? `?token=${token}` : ''}`}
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
                {locale === 'ar' ? 'إعادة تعيين كلمة المرور' : 'Reset Password'}
              </h1>
            </div>
            <p className="text-gray-600">
              {locale === 'ar' 
                ? 'أدخل كلمة المرور الجديدة لحسابك' 
                : 'Enter your new password for your account'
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
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                  {locale === 'ar' ? 'كلمة المرور الجديدة' : 'New Password'}
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={locale === 'ar' ? 'أدخل كلمة المرور الجديدة' : 'Enter new password'}
                  minLength={8}
                />
                <p className="text-xs text-gray-500 mt-1">
                  {locale === 'ar' ? 'يجب أن تكون 8 أحرف على الأقل' : 'Must be at least 8 characters'}
                </p>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
                  {locale === 'ar' ? 'تأكيد كلمة المرور' : 'Confirm Password'}
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={locale === 'ar' ? 'أعد إدخال كلمة المرور' : 'Re-enter password'}
                  minLength={8}
                />
              </div>

              <button
                type="submit"
                disabled={loading || !token}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200"
              >
                {loading 
                  ? (locale === 'ar' ? 'جاري التحديث...' : 'Updating...') 
                  : (locale === 'ar' ? 'تحديث كلمة المرور' : 'Update Password')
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
