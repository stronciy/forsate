'use client';

import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import SocialLoginButtons from './SocialLoginButtons';

interface RegisterFormProps {
  locale: string;
  onSuccess?: () => void;
  redirectTo?: string;
}

const RegisterForm: React.FC<RegisterFormProps> = ({ 
  locale, 
  onSuccess,
  redirectTo = `/${locale}` 
}) => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    dateOfBirth: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register } = useAuth();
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

    if (!formData.firstName) {
      newErrors.firstName = locale === 'ar' ? 'الاسم الأول مطلوب' : 'First name is required';
    }

    if (!formData.lastName) {
      newErrors.lastName = locale === 'ar' ? 'اسم العائلة مطلوب' : 'Last name is required';
    }

    if (!formData.email) {
      newErrors.email = locale === 'ar' ? 'البريد الإلكتروني مطلوب' : 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = locale === 'ar' ? 'البريد الإلكتروني غير صحيح' : 'Email is invalid';
    }

    if (!formData.phone) {
      newErrors.phone = locale === 'ar' ? 'رقم الهاتف مطلوب' : 'Phone number is required';
    }

    if (!formData.password) {
      newErrors.password = locale === 'ar' ? 'كلمة المرور مطلوبة' : 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = locale === 'ar' ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' : 'Password must be at least 6 characters';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = locale === 'ar' ? 'تأكيد كلمة المرور مطلوب' : 'Password confirmation is required';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = locale === 'ar' ? 'كلمات المرور غير متطابقة' : 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      const result = await register({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        dateOfBirth: formData.dateOfBirth || undefined,
      });
      
      if (result.success) {
        if (onSuccess) {
          onSuccess();
        } else {
          // Redirect to email verification pending page with user's email
          router.push(`/${locale}/verify-email-pending?email=${encodeURIComponent(formData.email)}`);
        }
      } else {
        // Handle specific error messages with Russian translations
        let errorMessage = result.message || 'Registration failed';
        
        if (result.message) {
          if (result.message.includes('This email address is already registered')) {
            errorMessage = locale === 'ar' ? 'هذا البريد الإلكتروني مسجل بالفعل. يرجى استخدام بريد إلكتروني مختلف أو تسجيل الدخول.' : 'This email is already registered. Please use a different email or log in.';
          } else if (result.message.includes('Please enter a valid email address')) {
            errorMessage = locale === 'ar' ? 'يرجى إدخال عنوان بريد إلكتروني صحيح.' : 'Please enter a valid email address.';
          } else if (result.message.includes('Password must be at least 8 characters')) {
            errorMessage = locale === 'ar' ? 'كلمة المرور يجب أن تكون 8 أحرف على الأقل.' : 'Password must be at least 8 characters long.';
          } else if (result.message.includes('First name and last name are required')) {
            errorMessage = locale === 'ar' ? 'الاسم الأول والأخير مطلوبان.' : 'First name and last name are required.';
          } else if (result.message.includes('Please enter a valid phone number')) {
            errorMessage = locale === 'ar' ? 'يرجى إدخال رقم هاتف صحيح.' : 'Please enter a valid phone number.';
          } else if (result.message.includes('Network error')) {
            errorMessage = locale === 'ar' ? 'خطأ في الشبكة. يرجى المحاولة مرة أخرى.' : 'Network error. Please try again.';
          }
        }
        
        setErrors({
          general: errorMessage
        });
      }
    } catch (error) {
      setErrors({
        general: locale === 'ar' ? 'حدث خطأ غير متوقع' : 'An unexpected error occurred. Please try again.'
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-2">
            {locale === 'ar' ? 'الاسم الأول' : 'First Name'}
          </label>
          <input
            type="text"
            id="firstName"
            name="firstName"
            value={formData.firstName}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 ${
              errors.firstName ? 'border-red-300' : 'border-gray-300'
            }`}
            placeholder={locale === 'ar' ? 'أدخل اسمك الأول' : 'Enter your first name'}
            dir={locale === 'ar' ? 'rtl' : 'ltr'}
          />
          {errors.firstName && (
            <p className="mt-1 text-sm text-red-600">{errors.firstName}</p>
          )}
        </div>

        <div>
          <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-2">
            {locale === 'ar' ? 'اسم العائلة' : 'Last Name'}
          </label>
          <input
            type="text"
            id="lastName"
            name="lastName"
            value={formData.lastName}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 ${
              errors.lastName ? 'border-red-300' : 'border-gray-300'
            }`}
            placeholder={locale === 'ar' ? 'أدخل اسم العائلة' : 'Enter your last name'}
            dir={locale === 'ar' ? 'rtl' : 'ltr'}
          />
          {errors.lastName && (
            <p className="mt-1 text-sm text-red-600">{errors.lastName}</p>
          )}
        </div>
      </div>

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
        <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
          {locale === 'ar' ? 'رقم الهاتف' : 'Phone Number'}
        </label>
        <input
          type="tel"
          id="phone"
          name="phone"
          value={formData.phone}
          onChange={handleChange}
          className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 ${
            errors.phone ? 'border-red-300' : 'border-gray-300'
          }`}
          placeholder={locale === 'ar' ? '+962791234567' : '+962791234567'}
          dir="ltr"
        />
        {errors.phone && (
          <p className="mt-1 text-sm text-red-600">{errors.phone}</p>
        )}
      </div>

      <div>
        <label htmlFor="dateOfBirth" className="block text-sm font-medium text-gray-700 mb-2">
          {locale === 'ar' ? 'تاريخ الميلاد (اختياري)' : 'Date of Birth (Optional)'}
        </label>
        <input
          type="date"
          id="dateOfBirth"
          name="dateOfBirth"
          value={formData.dateOfBirth}
          onChange={handleChange}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
            {locale === 'ar' ? 'كلمة المرور' : 'Password'}
          </label>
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

        <div>
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
            {locale === 'ar' ? 'تأكيد كلمة المرور' : 'Confirm Password'}
          </label>
          <input
            type="password"
            id="confirmPassword"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 ${
              errors.confirmPassword ? 'border-red-300' : 'border-gray-300'
            }`}
            placeholder={locale === 'ar' ? 'أعد إدخال كلمة المرور' : 'Re-enter your password'}
            dir={locale === 'ar' ? 'rtl' : 'ltr'}
          />
          {errors.confirmPassword && (
            <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>
          )}
        </div>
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
            {locale === 'ar' ? 'جاري التسجيل...' : 'Creating account...'}
          </>
        ) : (
          locale === 'ar' ? 'إنشاء حساب' : 'Create Account'
        )}
      </button>
      </form>
    </div>
  );
};

export default RegisterForm;
