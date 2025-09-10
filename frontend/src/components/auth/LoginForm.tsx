'use client';

import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import SocialLoginButtons from './SocialLoginButtons';

interface LoginFormProps {
  locale: string;
  onSuccess?: () => void;
  redirectTo?: string;
}

const LoginForm: React.FC<LoginFormProps> = ({ 
  locale, 
  onSuccess,
  redirectTo = `/${locale}` 
}) => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.email) {
      newErrors.email = locale === 'ar' ? 'البريد الإلكتروني مطلوب' : 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = locale === 'ar' ? 'البريد الإلكتروني غير صحيح' : 'Email is invalid';
    }

    if (!formData.password) {
      newErrors.password = locale === 'ar' ? 'كلمة المرور مطلوبة' : 'Password is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      const result = await login(formData.email, formData.password);
      
      if (result.success) {
        if (onSuccess) {
          onSuccess();
        } else {
          // Redirect to specified URL or dashboard after successful login
          router.push(redirectTo);
        }
      } else {
        setErrors({
          general: result.message || (locale === 'ar' ? 'فشل تسجيل الدخول' : 'Login failed')
        });
      }
    } catch (error) {
      setErrors({
        general: locale === 'ar' ? 'حدث خطأ غير متوقع' : 'An unexpected error occurred'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Social Login Buttons */}
      <SocialLoginButtons locale={locale} callbackUrl={redirectTo} />

      <form onSubmit={handleSubmit} className="space-y-6">
        {errors.general && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {errors.general}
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
          value={formData.email}
          onChange={handleChange}
          className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 ${
            errors.email ? 'border-red-300' : 'border-gray-300'
          }`}
          placeholder={locale === 'ar' ? 'أدخل بريدك الإلكتروني' : 'Enter your email'}
          dir={locale === 'ar' ? 'rtl' : 'ltr'}
        />
        {errors.email && (
          <p className="mt-1 text-sm text-red-600">{errors.email}</p>
        )}
      </div>

      <div>
        <div className="flex justify-between items-center mb-2">
          <label htmlFor="password" className="block text-sm font-medium text-gray-700">
            {locale === 'ar' ? 'كلمة المرور' : 'Password'}
          </label>
          <a
            href={`/${locale}/forgot-password`}
            className="text-sm text-red-600 hover:text-red-500 transition-colors duration-200"
          >
            {locale === 'ar' ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
          </a>
        </div>
        <input
          type="password"
          id="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 ${
            errors.password ? 'border-red-300' : 'border-gray-300'
          }`}
          placeholder={locale === 'ar' ? 'أدخل كلمة المرور' : 'Enter your password'}
          dir={locale === 'ar' ? 'rtl' : 'ltr'}
        />
        {errors.password && (
          <p className="mt-1 text-sm text-red-600">{errors.password}</p>
        )}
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
            {locale === 'ar' ? 'جاري تسجيل الدخول...' : 'Signing in...'}
          </>
        ) : (
          locale === 'ar' ? 'تسجيل الدخول' : 'Sign In'
        )}
      </button>
      </form>
    </div>
  );
};

export default LoginForm;
