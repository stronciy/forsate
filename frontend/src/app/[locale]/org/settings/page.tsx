'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getImageUrl } from '@/lib/api';

interface Organization {
  id: string;
  name: string;
  nameAr: string;
  legalName: string;
  legalNameAr: string;
  registrationNumber: string;
  taxId: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  addressAr: string;
  description: string;
  descriptionAr: string;
  logoUrl: string;
  commissionRate: number;
  status: string;
  emailVerified: boolean;
  emailVerifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

interface FormData {
  name: string;
  nameAr: string;
  phone: string;
  website: string;
  address: string;
  addressAr: string;
  description: string;
  descriptionAr: string;
}

export default function OrgSettingsPage() {
  const params = useParams();
  const locale = params.locale as string;
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [formData, setFormData] = useState<FormData>({
    name: '',
    nameAr: '',
    phone: '',
    website: '',
    address: '',
    addressAr: '',
    description: '',
    descriptionAr: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const router = useRouter();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('orgToken');

      if (!token) {
        router.push('/' + locale + '/org/login');
        return;
      }

      // Load organization settings
      await loadSettings(token);
    } catch (error) {
      console.error('Auth check error:', error);
      router.push('/' + locale + '/org/login');
    } finally {
      setLoading(false);
    }
  };

  const loadSettings = async (token: string) => {
    try {
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/org/auth/settings', {
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      if (response.ok) {
        const data = await response.json();
        const org = data.data.organization;
        setOrganization(org);
        setFormData({
          name: org.name || '',
          nameAr: org.nameAr || '',
          phone: org.phone || '',
          website: org.website || '',
          address: org.address || '',
          addressAr: org.addressAr || '',
          description: org.description || '',
          descriptionAr: org.descriptionAr || ''
        });
      } else {
        throw new Error('Failed to load settings');
      }
    } catch (error) {
      console.error('Load settings error:', error);
      setMessage({
        type: 'error',
        text: locale === 'ar' ? 'فشل في تحميل الإعدادات' : 'Failed to load settings'
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const token = localStorage.getItem('orgToken');
      
      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/org/auth/settings', {
        method: 'PUT',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const data = await response.json();
        setOrganization(data.data.organization);
        setMessage({
          type: 'success',
          text: locale === 'ar' ? 'تم حفظ الإعدادات بنجاح' : 'Settings saved successfully'
        });
      } else {
        throw new Error('Failed to save settings');
      }
    } catch (error) {
      console.error('Save settings error:', error);
      setMessage({
        type: 'error',
        text: locale === 'ar' ? 'فشل في حفظ الإعدادات' : 'Failed to save settings'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleLogoUpload = async (file: File) => {
    setUploading(true);
    setMessage(null);

    try {
      const token = localStorage.getItem('orgToken');
      const formData = new FormData();
      formData.append('logo', file);

      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/admin/upload/logo', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token,
        },
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();

        // Update organization data with new logo URL
        setOrganization(prev => prev ? {
          ...prev,
          logoUrl: getImageUrl(data.data.logoUrl)
        } : null);

        setMessage({
          type: 'success',
          text: locale === 'ar' ? 'تم رفع الشعار بنجاح' : 'Logo uploaded successfully'
        });
      } else {
        throw new Error('Failed to upload logo');
      }
    } catch (error) {
      console.error('Logo upload error:', error);
      setMessage({
        type: 'error',
        text: locale === 'ar' ? 'فشل في رفع الشعار' : 'Failed to upload logo'
      });
    } finally {
      setUploading(false);
    }
  };

  const handleLogoDelete = async () => {
    setUploading(true);
    setMessage(null);

    try {
      const token = localStorage.getItem('orgToken');

      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/admin/upload/logo', {
          method: 'DELETE',
        headers: {
          'Authorization': 'Bearer ' + token,
        },
      });

      if (response.ok) {
        // Update organization data to remove logo
        setOrganization(prev => prev ? {
          ...prev,
          logoUrl: ''
        } : null);

        setMessage({
          type: 'success',
          text: locale === 'ar' ? 'تم حذف الشعار بنجاح' : 'Logo deleted successfully'
        });
      } else {
        throw new Error('Failed to delete logo');
      }
    } catch (error) {
      console.error('Logo delete error:', error);
      setMessage({
        type: 'error',
        text: locale === 'ar' ? 'فشل في حذف الشعار' : 'Failed to delete logo'
      });
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        setMessage({
          type: 'error',
          text: locale === 'ar' ? 'نوع الملف غير مدعوم. يرجى اختيار صورة JPEG أو PNG أو WebP' : 'Unsupported file type. Please choose a JPEG, PNG, or WebP image'
        });
        return;
      }

      // Validate file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        setMessage({
          type: 'error',
          text: locale === 'ar' ? 'حجم الملف كبير جداً. الحد الأقصى 5 ميجابايت' : 'File size too large. Maximum 5MB allowed'
        });
        return;
      }

      handleLogoUpload(file);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">
            {locale === 'ar' ? 'جاري التحميل...' : 'Loading...'}
          </p>
        </div>
      </div>
    );
  }

  if (!organization) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 text-lg mb-4">
            {locale === 'ar' ? 'فشل في تحميل بيانات المنظمة' : 'Failed to load organization data'}
          </p>
          <Link
            href={'/' + locale + '/org/dashboard'}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
          >
            {locale === 'ar' ? 'العودة للوحة التحكم' : 'Back to Dashboard'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4 rtl:space-x-reverse">
              <Link
                href={'/' + locale + '/org/dashboard'}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                ← {locale === 'ar' ? 'العودة للوحة التحكم' : 'Back to Dashboard'}
              </Link>
            </div>
            
            <h1 className="text-xl font-semibold text-gray-900">
              {locale === 'ar' ? 'إعدادات المنظمة' : 'Organization Settings'}
            </h1>
            
            <div className="w-32"></div> {/* Spacer for centering */}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Message */}
        {message && (
          <div className={'mb-6 p-4 rounded-lg ' +
            (message.type === 'success'
              ? 'bg-green-100 border border-green-400 text-green-700'
              : 'bg-red-100 border border-red-400 text-red-700')
          }>
            {message.text}
          </div>
        )}

        {/* Organization Status */}
        <div className="bg-white rounded-xl shadow-sm mb-6">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              {locale === 'ar' ? 'حالة المنظمة' : 'Organization Status'}
            </h2>
          </div>
          <div className="p-6">
            {organization.status === 'pending_email_verification' && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className={(locale === 'ar' ? 'mr-3' : 'ml-3') + ' flex-1'}>
                    <h3 className="text-sm font-medium text-yellow-800">
                      {locale === 'ar' ? '⏳ في انتظار تأكيد البريد الإلكتروني' : '⏳ Pending Email Verification'}
                    </h3>
                    <p className="mt-1 text-sm text-yellow-700">
                      {locale === 'ar'
                        ? 'يرجى التحقق من بريدك الإلكتروني والنقر على رابط التأكيد لتفعيل حسابك.'
                        : 'Please check your email and click the verification link to activate your account.'
                      }
                    </p>
                    <div className="mt-3">
                      <Link
                        href={'/' + locale + '/org/resend-verification'}
                        className="text-sm font-medium text-yellow-800 hover:text-yellow-900 underline"
                      >
                        {locale === 'ar' ? 'إعادة إرسال رابط التأكيد' : 'Resend verification link'}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {organization.status === 'pending_approval' && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className={(locale === 'ar' ? 'mr-3' : 'ml-3') + ' flex-1'}>
                    <h3 className="text-sm font-medium text-blue-800">
                      {locale === 'ar' ? '⏳ في انتظار موافقة الإدارة' : '⏳ Pending Admin Approval'}
                    </h3>
                    <p className="mt-1 text-sm text-blue-700">
                      {locale === 'ar'
                        ? 'تم تأكيد بريدك الإلكتروني بنجاح. حسابك الآن في انتظار موافقة الإدارة. سيتم إشعارك عبر البريد الإلكتروني عند الموافقة.'
                        : 'Your email has been verified successfully. Your account is now pending admin approval. You will be notified via email when approved.'
                      }
                    </p>
                    {organization.emailVerifiedAt && (
                      <p className="mt-2 text-xs text-blue-600">
                        {locale === 'ar' ? 'تم تأكيد البريد في:' : 'Email verified on:'} {' '}
                        {new Date(organization.emailVerifiedAt).toLocaleDateString(locale === 'ar' ? 'ar-JO' : 'en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {organization.status === 'active' && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className={(locale === 'ar' ? 'mr-3' : 'ml-3') + ' flex-1'}>
                    <h3 className="text-sm font-medium text-green-800">
                      {locale === 'ar' ? '✅ منظمة نشطة' : '✅ Active Organization'}
                    </h3>
                    <p className="mt-1 text-sm text-green-700">
                      {locale === 'ar'
                        ? 'منظمتك نشطة ويمكنك الوصول إلى جميع الميزات. يمكنك إنشاء المسابقات وإدارة المبيعات.'
                        : 'Your organization is active and you have access to all features. You can create competitions and manage sales.'
                      }
                    </p>
                  </div>
                </div>
              </div>
            )}

            {organization.status === 'blocked' && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className={(locale === 'ar' ? 'mr-3' : 'ml-3') + ' flex-1'}>
                    <h3 className="text-sm font-medium text-red-800">
                      {locale === 'ar' ? '🚫 منظمة محظورة' : '🚫 Organization Blocked'}
                    </h3>
                    <p className="mt-1 text-sm text-red-700">
                      {locale === 'ar'
                        ? 'تم حظر منظمتك. يرجى التواصل مع الدعم الفني لمزيد من المعلومات.'
                        : 'Your organization has been blocked. Please contact support for more information.'
                      }
                    </p>
                    <div className="mt-3">
                      <a
                        href={'mailto:' + (process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@forsate.com')}
                        className="text-sm font-medium text-red-800 hover:text-red-900 underline"
                      >
                        {locale === 'ar' ? 'التواصل مع الدعم' : 'Contact Support'}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Settings Form */}
        <div className="bg-white rounded-xl shadow-sm">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              {locale === 'ar' ? 'معلومات المنظمة' : 'Organization Information'}
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              {locale === 'ar'
                ? 'يمكنك تحديث معلومات المنظمة الأساسية هنا'
                : 'Update your organization basic information here'
              }
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Read-only fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {locale === 'ar' ? 'الاسم القانوني' : 'Legal Name'}
                </label>
                <input
                  type="text"
                  value={organization.legalName}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {locale === 'ar' ? 'رقم التسجيل' : 'Registration Number'}
                </label>
                <input
                  type="text"
                  value={organization.registrationNumber}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {locale === 'ar' ? 'الرقم الضريبي' : 'Tax ID'}
                </label>
                <input
                  type="text"
                  value={organization.taxId}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {locale === 'ar' ? 'البريد الإلكتروني' : 'Email'}
                </label>
                <input
                  type="email"
                  value={organization.email}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                />
              </div>
            </div>

            {/* Editable fields */}
            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-md font-medium text-gray-900 mb-4">
                {locale === 'ar' ? 'المعلومات القابلة للتحديث' : 'Editable Information'}
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {locale === 'ar' ? 'اسم المنظمة (بالإنجليزية)' : 'Organization Name (English)'}
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder={locale === 'ar' ? 'اسم المنظمة' : 'Organization name'}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {locale === 'ar' ? 'اسم المنظمة (بالعربية)' : 'Organization Name (Arabic)'}
                  </label>
                  <input
                    type="text"
                    name="nameAr"
                    value={formData.nameAr}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder={locale === 'ar' ? 'اسم المنظمة بالعربية' : 'Organization name in Arabic'}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {locale === 'ar' ? 'رقم الهاتف' : 'Phone Number'}
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="+962XXXXXXXXX"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {locale === 'ar' ? 'الموقع الإلكتروني' : 'Website'}
                  </label>
                  <input
                    type="url"
                    name="website"
                    value={formData.website}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="https://example.com"
                  />
                </div>
              </div>

              {/* Address Fields */}
              <div className="mt-6">
                <h4 className="text-md font-medium text-gray-900 mb-4">
                  {locale === 'ar' ? 'العنوان' : 'Address'}
                </h4>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {locale === 'ar' ? 'العنوان (بالإنجليزية)' : 'Address (English)'}
                    </label>
                    <textarea
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder={locale === 'ar' ? 'عنوان المنظمة بالإنجليزية' : 'Organization address in English'}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {locale === 'ar' ? 'العنوان (بالعربية)' : 'Address (Arabic)'}
                    </label>
                    <textarea
                      name="addressAr"
                      value={formData.addressAr}
                      onChange={handleInputChange}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder={locale === 'ar' ? 'عنوان المنظمة بالعربية' : 'Organization address in Arabic'}
                    />
                  </div>
                </div>
              </div>

              {/* Description Fields */}
              <div className="mt-6">
                <h4 className="text-md font-medium text-gray-900 mb-4">
                  {locale === 'ar' ? 'وصف المنظمة' : 'Organization Description'}
                </h4>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {locale === 'ar' ? 'الوصف (بالإنجليزية)' : 'Description (English)'}
                    </label>
                    <textarea
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder={locale === 'ar' ? 'وصف مختصر عن المنظمة بالإنجليزية' : 'Brief description about the organization in English'}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {locale === 'ar' ? 'الوصف (بالعربية)' : 'Description (Arabic)'}
                    </label>
                    <textarea
                      name="descriptionAr"
                      value={formData.descriptionAr}
                      onChange={handleInputChange}
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder={locale === 'ar' ? 'وصف مختصر عن المنظمة بالعربية' : 'Brief description about the organization in Arabic'}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {locale === 'ar' ? 'شعار المنظمة' : 'Organization Logo'}
                </label>

                {/* Current Logo Display */}
                {organization?.logoUrl && organization.logoUrl.trim() !== '' && (
                  <div className="mb-4">
                    <div className="flex items-center space-x-4 rtl:space-x-reverse">
                      <img
                        src={getImageUrl(organization.logoUrl)}
                        alt="Organization Logo"
                        className="w-20 h-20 object-cover rounded-lg border border-gray-300"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                      <div className="flex-1">
                        <p className="text-sm text-gray-600 mb-2">
                          {locale === 'ar' ? 'الشعار الحالي' : 'Current Logo'}
                        </p>
                        <button
                          type="button"
                          onClick={handleLogoDelete}
                          disabled={uploading}
                          className="text-red-600 hover:text-red-700 text-sm font-medium disabled:opacity-50"
                        >
                          {uploading
                            ? (locale === 'ar' ? 'جاري الحذف...' : 'Deleting...')
                            : (locale === 'ar' ? 'حذف الشعار' : 'Delete Logo')
                          }
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Logo Upload */}
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
                  <input
                    type="file"
                    id="logo-upload"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handleFileSelect}
                    disabled={uploading}
                    className="hidden"
                  />
                  <label
                    htmlFor="logo-upload"
                    className={'cursor-pointer ' + (uploading ? 'opacity-50 cursor-not-allowed' : '')}
                  >
                    <div className="flex flex-col items-center">
                      <svg className="w-12 h-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      <p className="text-lg font-medium text-gray-900 mb-2">
                        {uploading
                          ? (locale === 'ar' ? 'جاري الرفع...' : 'Uploading...')
                          : (locale === 'ar' ? 'اختر شعار المنظمة' : 'Choose Organization Logo')
                        }
                      </p>
                      <p className="text-sm text-gray-500">
                        {locale === 'ar'
                          ? 'PNG، JPEG، WebP حتى 5 ميجابايت'
                          : 'PNG, JPEG, WebP up to 5MB'
                        }
                      </p>
                    </div>
                  </label>
                </div>

                <p className="text-xs text-gray-500 mt-2">
                  {locale === 'ar'
                    ? 'سيتم تغيير حجم الشعار تلقائياً إلى 400x400 بكسل للحصول على أفضل جودة'
                    : 'Logo will be automatically resized to 400x400 pixels for optimal quality'
                  }
                </p>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end pt-6 border-t border-gray-200">
              <button
                type="submit"
                disabled={saving}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-2 rounded-lg font-medium transition-colors"
              >
                {saving 
                  ? (locale === 'ar' ? 'جاري الحفظ...' : 'Saving...')
                  : (locale === 'ar' ? 'حفظ التغييرات' : 'Save Changes')
                }
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
