'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { EyeIcon, EyeSlashIcon, BuildingOfficeIcon } from '@heroicons/react/24/outline';
import api from '@/lib/api';

interface FormData {
  organization_type: 'business' | 'private';
  name: string;
  legal_name: string;
  registration_number: string;
  first_name: string;
  family_name: string;
  national_number: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  website: string;
  address: string;
  description: string;
  logo_url: string;
}

interface OrganizationRegisterFormProps {
  locale: string;
}

export default function OrganizationRegisterForm({ locale }: OrganizationRegisterFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const [formData, setFormData] = useState<FormData>({
    organization_type: 'business',
    name: '',
    legal_name: '',
    registration_number: '',
    first_name: '',
    family_name: '',
    national_number: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    website: '',
    address: '',
    description: '',
    logo_url: '',
  });

  const isRTL = locale === 'ar';

  const labels = {
    en: {
      name: 'Organization Name',
      legal_name: 'Legal Name',
      registration_number: 'Registration Number',
  
      email: 'Email Address',
      password: 'Password',
      confirmPassword: 'Confirm Password',
      phone: 'Phone Number',
      website: 'Website (Optional)',
      address: 'Address',
      description: 'Business Description',
      logo_url: 'Logo URL (Optional)',
      submit: 'Register Organization',
      cancel: 'Cancel',
      loginLink: 'Already have an account? Sign in',
      required: 'Required',
      optional: 'Optional',
    },
    ar: {
      name: 'اسم المنظمة',
      legal_name: 'الاسم القانوني',
      registration_number: 'رقم التسجيل',
  
      email: 'البريد الإلكتروني',
      password: 'كلمة المرور',
      confirmPassword: 'تأكيد كلمة المرور',
      phone: 'رقم الهاتف',
      website: 'الموقع الإلكتروني (اختياري)',
      address: 'العنوان',
      description: 'وصف النشاط التجاري',
      logo_url: 'رابط الشعار (اختياري)',
      submit: 'تسجيل المنظمة',
      cancel: 'إلغاء',
      loginLink: 'لديك حساب بالفعل؟ تسجيل الدخول',
      required: 'مطلوب',
      optional: 'اختياري',
    },
  };

  const t = labels[locale as keyof typeof labels] || labels.en;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (errors[name as keyof typeof errors]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Required fields validation
    const requiredFields = formData.organization_type === 'business' 
      ? ['name', 'legal_name', 'registration_number', 'email', 'password', 'phone', 'address', 'description']
      : ['first_name', 'family_name', 'national_number', 'email', 'password', 'phone', 'address', 'description'];

    requiredFields.forEach(field => {
      if (!formData[field as keyof FormData].trim()) {
        newErrors[field] = `${t[field as keyof typeof t]} is required`;
      }
    });

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Password validation
    if (formData.password && formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters long';
    }

    // Password confirmation
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    // Phone validation
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    if (formData.phone && !phoneRegex.test(formData.phone.replace(/[\s\-\(\)]/g, ''))) {
      newErrors.phone = 'Please enter a valid phone number';
    }

    // Website validation (if provided)
    if (formData.website) {
      try {
        new URL(formData.website);
      } catch {
        newErrors.website = 'Please enter a valid website URL';
      }
    }

    // Logo URL validation (if provided)
    if (formData.logo_url) {
      try {
        new URL(formData.logo_url);
      } catch {
        newErrors.logo_url = 'Please enter a valid logo URL';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setSubmitStatus('idle');

    try {
      const { confirmPassword, ...submitData } = formData;

      console.log('API Base URL:', api.defaults.baseURL);
      console.log('Submitting data:', submitData);

      const response = await api.post('/organizations/register', submitData);
      const result = response.data;

      if (result.success) {
        setSubmitStatus('success');
        // Redirect to success page or login page after a delay
        setTimeout(() => {
          router.push('/' + locale + '/org/login?registered=true');
        }, 2000);
      } else {
        setSubmitStatus('error');
        // Handle specific API errors
        if (result.error) {
          if (result.error.includes('email already exists')) {
            setErrors({ email: 'An organization with this email already exists' });
          } else if (result.error.includes('registration number already exists')) {
            setErrors({ registration_number: 'An organization with this registration number already exists' });
          } else if (result.error.includes('tax ID already exists')) {
            setErrors({ general: 'An organization with this information already exists' });
          } else {
            setErrors({ general: result.error });
          }
        }
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      setSubmitStatus('error');

      if (error.response?.data?.error) {
        const errorMessage = error.response.data.error;
        if (errorMessage.includes('email already exists')) {
          setErrors({ email: 'An organization with this email already exists' });
        } else if (errorMessage.includes('registration number already exists')) {
          setErrors({ registration_number: 'An organization with this registration number already exists' });
        } else if (errorMessage.includes('tax ID already exists')) {
          setErrors({ general: 'An organization with this information already exists' });
        } else {
          setErrors({ general: errorMessage });
        }
      } else {
        setErrors({ general: 'Network error. Please try again.' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (submitStatus === 'success') {
    return (
      <div className="text-center py-12">
        <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
          <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          {locale === 'ar' ? 'تم التسجيل بنجاح!' : 'Registration Successful!'}
        </h3>
        <p className="text-gray-600 mb-4">
          {locale === 'ar' 
            ? 'تم إنشاء حسابك بنجاح! يرجى التحقق من بريدك الإلكتروني لتأكيد عنوان البريد. بعد التأكيد، سيتم مراجعة طلبك من قبل فريقنا.'
            : 'Your account has been created successfully! Please check your email to verify your email address. After verification, your application will be reviewed by our team.'
          }
        </p>
        <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mb-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className={`${isRTL ? 'mr-3' : 'ml-3'}`}>
              <p className="text-sm text-blue-800">
                {locale === 'ar' 
                  ? '📧 تم إرسال رسالة تأكيد إلى بريدك الإلكتروني. يرجى النقر على الرابط في الرسالة لتأكيد حسابك.'
                  : '📧 A verification email has been sent to your email address. Please click the link in the email to confirm your account.'
                }
              </p>
            </div>
          </div>
        </div>
        <p className="text-sm text-gray-500">
          {locale === 'ar' ? 'جاري التوجيه إلى صفحة تسجيل الدخول...' : 'Redirecting to login page...'}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" dir={isRTL ? 'rtl' : 'ltr'}>
      {errors.general && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className={`${isRTL ? 'mr-3' : 'ml-3'}`}>
              <p className="text-sm text-red-800">{errors.general}</p>
            </div>
          </div>
        </div>
      )}

      {/* Organization Type Selector */}
      <div>
        <label htmlFor="organization_type" className="block text-sm font-medium text-gray-700 mb-1">
          {locale === 'ar' ? 'نوع التسجيل' : 'Registration Type'} <span className="text-red-500">*</span>
        </label>
        <select
          id="organization_type"
          name="organization_type"
          value={formData.organization_type}
          onChange={handleInputChange}
          className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm"
        >
          <option value="business">{locale === 'ar' ? 'شركة' : 'Business'}</option>
          <option value="private">{locale === 'ar' ? 'فرد' : 'Private'}</option>
        </select>
      </div>

      {formData.organization_type === 'business' ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {/* Organization Name */}
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
              {t.name} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className={`block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm ${errors.name ? 'border-red-300' : ''}`}
              placeholder={locale === 'ar' ? 'مثال: شركة الأحلام المحدودة' : 'e.g., Dream Company Ltd'}
            />
            {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
          </div>

          {/* Legal Name */}
          <div>
            <label htmlFor="legal_name" className="block text-sm font-medium text-gray-700 mb-1">
              {t.legal_name} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="legal_name"
              name="legal_name"
              value={formData.legal_name}
              onChange={handleInputChange}
              className={`block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm ${errors.legal_name ? 'border-red-300' : ''}`}
              placeholder={locale === 'ar' ? 'الاسم القانوني الكامل' : 'Full legal name'}
            />
            {errors.legal_name && <p className="mt-1 text-sm text-red-600">{errors.legal_name}</p>}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {/* First Name */}
          <div>
            <label htmlFor="first_name" className="block text-sm font-medium text-gray-700 mb-1">
              {locale === 'ar' ? 'الاسم الأول' : 'First Name'} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="first_name"
              name="first_name"
              value={formData.first_name}
              onChange={handleInputChange}
              className={`block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm ${errors.first_name ? 'border-red-300' : ''}`}
              placeholder={locale === 'ar' ? 'أحمد' : 'John'}
            />
            {errors.first_name && <p className="mt-1 text-sm text-red-600">{errors.first_name}</p>}
          </div>

          {/* Family Name */}
          <div>
            <label htmlFor="family_name" className="block text-sm font-medium text-gray-700 mb-1">
              {locale === 'ar' ? 'اسم العائلة' : 'Family Name'} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="family_name"
              name="family_name"
              value={formData.family_name}
              onChange={handleInputChange}
              className={`block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm ${errors.family_name ? 'border-red-300' : ''}`}
              placeholder={locale === 'ar' ? 'الأحمد' : 'Smith'}
            />
            {errors.family_name && <p className="mt-1 text-sm text-red-600">{errors.family_name}</p>}
          </div>
        </div>
      )}

      {formData.organization_type === 'business' ? (
        <div>
          <label htmlFor="registration_number" className="block text-sm font-medium text-gray-700 mb-1">
            {t.registration_number} <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="registration_number"
            name="registration_number"
            value={formData.registration_number}
            onChange={handleInputChange}
            className={`block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm ${errors.registration_number ? 'border-red-300' : ''}`}
            placeholder={locale === 'ar' ? 'رقم السجل التجاري' : 'Commercial registration number'}
          />
          {errors.registration_number && <p className="mt-1 text-sm text-red-600">{errors.registration_number}</p>}
        </div>
      ) : (
        <div>
          <label htmlFor="national_number" className="block text-sm font-medium text-gray-700 mb-1">
            {locale === 'ar' ? 'الرقم الوطني' : 'National Number'} <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="national_number"
            name="national_number"
            value={formData.national_number}
            onChange={handleInputChange}
            className={`block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm ${errors.national_number ? 'border-red-300' : ''}`}
            placeholder={locale === 'ar' ? '1234567890' : '1234567890'}
          />
          {errors.national_number && <p className="mt-1 text-sm text-red-600">{errors.national_number}</p>}
        </div>
      )}

      {/* Email */}
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
          {t.email} <span className="text-red-500">*</span>
        </label>
        <input
          type="email"
          id="email"
          name="email"
          value={formData.email}
          onChange={handleInputChange}
          className={`block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm ${errors.email ? 'border-red-300' : ''}`}
          placeholder={locale === 'ar' ? 'admin@company.com' : 'admin@company.com'}
        />
        {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {/* Password */}
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
            {t.password} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              id="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              className={`block w-full px-3 py-2 pr-10 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm ${errors.password ? 'border-red-300' : ''}`}
              placeholder={locale === 'ar' ? 'كلمة مرور قوية' : 'Strong password'}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeSlashIcon className="h-5 w-5 text-gray-400" />
              ) : (
                <EyeIcon className="h-5 w-5 text-gray-400" />
              )}
            </button>
          </div>
          {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
        </div>

        {/* Confirm Password */}
        <div>
          <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
            {t.confirmPassword} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              id="confirmPassword"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleInputChange}
              className={`block w-full px-3 py-2 pr-10 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm ${errors.confirmPassword ? 'border-red-300' : ''}`}
              placeholder={locale === 'ar' ? 'تأكيد كلمة المرور' : 'Confirm password'}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? (
                <EyeSlashIcon className="h-5 w-5 text-gray-400" />
              ) : (
                <EyeIcon className="h-5 w-5 text-gray-400" />
              )}
            </button>
          </div>
          {errors.confirmPassword && <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {/* Phone */}
        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
            {t.phone} <span className="text-red-500">*</span>
          </label>
          <input
            type="tel"
            id="phone"
            name="phone"
            value={formData.phone}
            onChange={handleInputChange}
            className={`block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm ${errors.phone ? 'border-red-300' : ''}`}
            placeholder={locale === 'ar' ? '+962-6-1234567' : '+962-6-1234567'}
          />
          {errors.phone && <p className="mt-1 text-sm text-red-600">{errors.phone}</p>}
        </div>

        {/* Website */}
        <div>
          <label htmlFor="website" className="block text-sm font-medium text-gray-700 mb-1">
            {t.website}
          </label>
          <input
            type="url"
            id="website"
            name="website"
            value={formData.website}
            onChange={handleInputChange}
            className={`block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm ${errors.website ? 'border-red-300' : ''}`}
            placeholder="https://www.company.com"
          />
          {errors.website && <p className="mt-1 text-sm text-red-600">{errors.website}</p>}
        </div>
      </div>

      {/* Address */}
      <div>
        <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
          {t.address} <span className="text-red-500">*</span>
        </label>
        <textarea
          id="address"
          name="address"
          rows={3}
          value={formData.address}
          onChange={handleInputChange}
          className={`block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm ${errors.address ? 'border-red-300' : ''}`}
          placeholder={locale === 'ar' ? 'العنوان الكامل للمنظمة' : 'Full organization address'}
        />
        {errors.address && <p className="mt-1 text-sm text-red-600">{errors.address}</p>}
      </div>

      {/* Description */}
      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
          {t.description} <span className="text-red-500">*</span>
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          value={formData.description}
          onChange={handleInputChange}
          className={`block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm ${errors.description ? 'border-red-300' : ''}`}
          placeholder={locale === 'ar' ? 'وصف مفصل عن نشاط المنظمة وأهدافها' : 'Detailed description of organization activities and goals'}
        />
        {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
      </div>

      {/* Logo URL */}
      <div>
        <label htmlFor="logo_url" className="block text-sm font-medium text-gray-700 mb-1">
          {t.logo_url}
        </label>
        <input
          type="url"
          id="logo_url"
          name="logo_url"
          value={formData.logo_url}
          onChange={handleInputChange}
          className={`block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500 sm:text-sm ${errors.logo_url ? 'border-red-300' : ''}`}
          placeholder="https://www.company.com/logo.png"
        />
        {errors.logo_url && <p className="mt-1 text-sm text-red-600">{errors.logo_url}</p>}
      </div>

      {/* Submit Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 pt-6">
        <button
          type="submit"
          disabled={isLoading}
          className="flex-1 flex justify-center items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
              {locale === 'ar' ? 'جاري التسجيل...' : 'Registering...'}
            </>
          ) : (
            <>
              <BuildingOfficeIcon className="h-5 w-5 mr-2" />
              {t.submit}
            </>
          )}
        </button>
        
        <Link
          href={'/' + locale + '/org/login'}
          className="flex-1 flex justify-center items-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
        >
          {t.cancel}
        </Link>
      </div>

      {/* Login Link */}
      <div className="text-center pt-4">
        <Link
          href={'/' + locale + '/org/login'}
          className="text-sm text-red-600 hover:text-red-500"
        >
          {t.loginLink}
        </Link>
      </div>
    </form>
  );
}
