'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useParams } from 'next/navigation';
import ImageUpload from '@/components/ImageUpload';
import DocumentUpload from '@/components/DocumentUpload';
import Link from 'next/link';

export default function CreateOpportunityPage() {
  const params = useParams();
  const locale = params.locale as string;
  const router = useRouter();
  
interface DocumentFile {
  id: string;
  file: File;
  preview?: string;
  type: 'pdf' | 'image';
}

  const [formData, setFormData] = useState({
    title: {
      ar: '',
      en: ''
    },
    description: {
      ar: '',
      en: ''
    },
    prizeTitle: {
      ar: '',
      en: ''
    },
    prizeDescription: {
      ar: '',
      en: ''
    },
    prizeValue: '',
    prizeImages: [''],
    adminDocuments: [] as DocumentFile[],
    ticketPrice: '',
    maxTickets: '',
    minTickets: '1',
    startDate: '',
    endDate: '',
    drawDate: '',
    youtubeStreamUrl: '',
    termsConditions: {
      ar: '',
      en: ''
    },
    competitionType: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadedImages, setUploadedImages] = useState<any[]>([]);

  // Check authentication on component mount
  useEffect(() => {
    const token = localStorage.getItem('orgToken');
    if (!token) {
      router.push('/' + locale + '/org/login');
      return;
    }
  }, [router, locale]);

  // Auto-calculate Prize Value when component mounts or when ticket price/max tickets change
  useEffect(() => {
    const ticketPrice = parseFloat(formData.ticketPrice) || 0;
    const maxTickets = parseInt(formData.maxTickets) || 0;
    const calculatedPrizeValue = (ticketPrice * maxTickets).toFixed(2);

    if (formData.prizeValue !== calculatedPrizeValue) {
      setFormData(prev => ({
        ...prev,
        prizeValue: calculatedPrizeValue
      }));
    }
  }, [formData.ticketPrice, formData.maxTickets]);

  const handleImagesUploaded = (images: any[]) => {
    setUploadedImages(images);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const newData = {
        ...prev,
        [name]: value
      };

      // Auto-calculate Prize Value when Ticket Price or Maximum Tickets change
      if (name === 'ticketPrice' || name === 'maxTickets') {
        const ticketPrice = name === 'ticketPrice' ? parseFloat(value) || 0 : parseFloat(prev.ticketPrice) || 0;
        const maxTickets = name === 'maxTickets' ? parseInt(value) || 0 : parseInt(prev.maxTickets) || 0;
        newData.prizeValue = (ticketPrice * maxTickets).toFixed(2);
      }

      return newData;
    });
  };

  const handleMultiLangChange = (field: string, lang: 'ar' | 'en', value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: {
        ...prev[field as keyof typeof prev] as { ar: string; en: string },
        [lang]: value
      }
    }));
  };

  const handleImageChange = (index: number, value: string) => {
    const newImages = [...formData.prizeImages];
    newImages[index] = value;
    setFormData(prev => ({
      ...prev,
      prizeImages: newImages
    }));
  };

  const addImageField = () => {
    setFormData(prev => ({
      ...prev,
      prizeImages: [...prev.prizeImages, '']
    }));
  };

  const removeImageField = (index: number) => {
    const newImages = formData.prizeImages.filter((_, i) => i !== index);
    setFormData(prev => ({
      ...prev,
      prizeImages: newImages.length > 0 ? newImages : ['']
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('orgToken');
      if (!token) {
        router.push('/' + locale + '/org/login');
        return;
      }

      // Filter out empty image URLs
      const prizeImages = formData.prizeImages.filter(img => img.trim() !== '');

      const response = await fetch(process.env.NEXT_PUBLIC_API_URL + '/org/competitions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token,
        },
        body: JSON.stringify({
          // Use current locale version for API compatibility
          title: formData.title[locale as 'ar' | 'en'],
          description: formData.description[locale as 'ar' | 'en'],
          prizeTitle: formData.prizeTitle[locale as 'ar' | 'en'],
          prizeDescription: formData.prizeDescription[locale as 'ar' | 'en'],
          termsConditions: formData.termsConditions[locale as 'ar' | 'en'],
          // Store multilingual data in metadata for future use
          metadata: {
            multilingual: {
              title: formData.title,
              description: formData.description,
              prizeTitle: formData.prizeTitle,
              prizeDescription: formData.prizeDescription,
              termsConditions: formData.termsConditions
            }
          },
          prizeValue: parseFloat(formData.prizeValue),
          ticketPrice: parseFloat(formData.ticketPrice),
          maxTickets: parseInt(formData.maxTickets),
          minTickets: parseInt(formData.minTickets),
          startDate: formData.startDate,
          endDate: formData.endDate,
          drawDate: formData.drawDate,
          competitionType: formData.competitionType,
          ...(formData.youtubeStreamUrl && { youtubeStreamUrl: formData.youtubeStreamUrl }),
          prizeImages,
          prizeImageIds: uploadedImages.map(img => img.id),
          // Transform adminDocuments to the format expected by the API
          adminDocuments: formData.adminDocuments?.map((doc) => ({
            id: doc.id,
            name: doc.file.name,
            type: doc.type,
            size: doc.file.size,
            // Note: In a real implementation, files would be uploaded to a file storage service
            // and we would store the URLs here. For now, we'll store basic metadata.
            url: doc.preview || `placeholder-${doc.type}-${doc.id}`
          })) || []
        }),
      });

      const data = await response.json();

      if (data.success) {
        router.push('/' + locale + '/org/competitions');
      } else {
        // Handle validation errors with specific messages
        if (data.details && Array.isArray(data.details)) {
          // Find the first error message from validation details
          const firstError = data.details[0];
          setError(firstError.msg || data.error || 'Failed to create competition');
        } else {
          setError(data.error || 'Failed to create competition');
        }
      }
    } catch (error) {
      console.error('Create opportunity error:', error);
      setError('Connection error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 relative">
      {/* Language Switcher */}
      <div className="absolute top-4 right-4 z-10">
        <Link
          href={'/' + (locale === 'ar' ? 'en' : 'ar') + '/org/competitions/create'}
          className="flex items-center space-x-1 rtl:space-x-reverse bg-white/80 backdrop-blur-sm hover:bg-white/90 text-gray-700 hover:text-blue-600 px-3 py-2 rounded-lg shadow-sm transition-all duration-200 border border-white/20"
        >
          <span className="text-sm">🌐</span>
          <span className="font-medium text-xs">
            {locale === 'ar' ? 'EN' : 'عر'}
          </span>
        </Link>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                {locale === 'ar' ? 'إنشاء مسابقة جديدة' : 'Create New Opportunity'}
                <span className="ml-3 text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                  🌐 {locale === 'ar' ? 'متعدد اللغات' : 'Multilingual'}
                </span>
              </h1>
              <p className="text-gray-600 mt-2">
                {locale === 'ar'
                  ? 'أضف مسابقة جديدة بجوائز مثيرة لعملائك. يمكنك إدخال المحتوى بالعربية والإنجليزية معاً'
                  : 'Add a new opportunity with exciting prizes for your customers. You can enter content in both Arabic and English'
                }
              </p>
            </div>
            <Link
              href={'/' + locale + '/org/dashboard'}
              className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              {locale === 'ar' ? '← العودة للوحة التحكم' : '← Back to Dashboard'}
            </Link>
          </div>
        </div>

        {/* Form */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                {error}
              </div>
            )}

            {/* Basic Information */}
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-gray-900 border-b pb-2">
                {locale === 'ar' ? 'المعلومات الأساسية' : 'Basic Information'}
              </h2>

              {/* Opportunity Title - Both Languages */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-800">
                  {locale === 'ar' ? 'عنوان المسابقة *' : 'Opportunity Title *'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      🇸🇦 {locale === 'ar' ? 'العربية' : 'Arabic'}
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.title.ar}
                      onChange={(e) => handleMultiLangChange('title', 'ar', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="مثال: جائزة بنك الأحلام الكبرى"
                      dir="rtl"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      🇺🇸 {locale === 'ar' ? 'الإنجليزية' : 'English'}
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.title.en}
                      onChange={(e) => handleMultiLangChange('title', 'en', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g., Dream Bank Grand Prize"
                      dir="ltr"
                    />
                  </div>
                </div>
              </div>

              {/* Prize Title - Both Languages */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-800">
                  {locale === 'ar' ? 'اسم الجائزة *' : 'Prize Title *'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      🇸🇦 {locale === 'ar' ? 'العربية' : 'Arabic'}
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.prizeTitle.ar}
                      onChange={(e) => handleMultiLangChange('prizeTitle', 'ar', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="مثال: أودي Q8 2024"
                      dir="rtl"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      🇺🇸 {locale === 'ar' ? 'الإنجليزية' : 'English'}
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.prizeTitle.en}
                      onChange={(e) => handleMultiLangChange('prizeTitle', 'en', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g., Audi Q8 2024"
                      dir="ltr"
                    />
                  </div>
                </div>
              </div>

              {/* Opportunity Description - Both Languages */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-800">
                  {locale === 'ar' ? 'وصف المسابقة' : 'Opportunity Description'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      🇸🇦 {locale === 'ar' ? 'العربية' : 'Arabic'}
                    </label>
                    <textarea
                      rows={4}
                      value={formData.description.ar}
                      onChange={(e) => handleMultiLangChange('description', 'ar', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="وصف تفصيلي للمسابقة وشروط المشاركة..."
                      dir="rtl"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      🇺🇸 {locale === 'ar' ? 'الإنجليزية' : 'English'}
                    </label>
                    <textarea
                      rows={4}
                      value={formData.description.en}
                      onChange={(e) => handleMultiLangChange('description', 'en', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Detailed description of the opportunity and participation terms..."
                      dir="ltr"
                    />
                  </div>
                </div>
              </div>

              {/* Prize Description - Both Languages */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-800">
                  {locale === 'ar' ? 'وصف الجائزة' : 'Prize Description'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      🇸🇦 {locale === 'ar' ? 'العربية' : 'Arabic'}
                    </label>
                    <textarea
                      rows={4}
                      value={formData.prizeDescription.ar}
                      onChange={(e) => handleMultiLangChange('prizeDescription', 'ar', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="وصف تفصيلي للجائزة ومواصفاتها..."
                      dir="rtl"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      🇺🇸 {locale === 'ar' ? 'الإنجليزية' : 'English'}
                    </label>
                    <textarea
                      rows={4}
                      value={formData.prizeDescription.en}
                      onChange={(e) => handleMultiLangChange('prizeDescription', 'en', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Detailed description of the prize and its specifications..."
                      dir="ltr"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Prize Information */}
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-gray-900 border-b pb-2">
                {locale === 'ar' ? 'معلومات الجائزة' : 'Prize Information'}
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label htmlFor="prizeValue" className="block text-sm font-medium text-gray-700 mb-2">
                    {locale === 'ar' ? 'قيمة الجائزة (د.أ) *' : 'Prize Value (JOD) *'}
                    <span className="text-xs text-gray-500 ml-1">
                      {locale === 'ar' ? '(محسوبة تلقائياً)' : '(Auto-calculated)'}
                    </span>
                  </label>
                  <input
                    type="number"
                    id="prizeValue"
                    name="prizeValue"
                    required
                    min="0.01"
                    step="0.01"
                    value={formData.prizeValue}
                    readOnly
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-700 cursor-not-allowed"
                    placeholder="0.00"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {locale === 'ar'
                      ? 'تُحسب تلقائياً: سعر التذكرة × عدد التذاكر الأقصى'
                      : 'Calculated automatically: Ticket Price × Maximum Tickets'
                    }
                  </p>
                </div>

                <div>
                  <label htmlFor="ticketPrice" className="block text-sm font-medium text-gray-700 mb-2">
                    {locale === 'ar' ? 'سعر التذكرة (د.أ) *' : 'Ticket Price (JOD) *'}
                  </label>
                  <input
                    type="number"
                    id="ticketPrice"
                    name="ticketPrice"
                    required
                    min="0.01"
                    step="0.01"
                    value={formData.ticketPrice}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="25.00"
                  />
                </div>

                <div>
                  <label htmlFor="maxTickets" className="block text-sm font-medium text-gray-700 mb-2">
                    {locale === 'ar' ? 'عدد التذاكر الأقصى *' : 'Maximum Tickets *'}
                  </label>
                  <input
                    type="number"
                    id="maxTickets"
                    name="maxTickets"
                    required
                    min="1"
                    value={formData.maxTickets}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="2000"
                  />
                </div>
              </div>

              {/* Competition Type */}
              <div>
                <label htmlFor="competitionType" className="block text-sm font-medium text-gray-700 mb-2">
                  {locale === 'ar' ? 'نوع المسابقة *' : 'Competition Type *'}
                </label>
                <select
                  id="competitionType"
                  name="competitionType"
                  required
                  value={formData.competitionType}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">
                    {locale === 'ar' ? 'اختر نوع المسابقة' : 'Select competition type'}
                  </option>
                  <option value="cars">
                    {locale === 'ar' ? 'سيارات' : 'Cars'}
                  </option>
                  <option value="real_estate">
                    {locale === 'ar' ? 'عقارات' : 'Real Estate'}
                  </option>
                </select>
              </div>

              {/* Prize Images and Videos Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {locale === 'ar' ? 'صور وفيديوهات الجائزة' : 'Prize Images and Videos'}
                </label>
                <ImageUpload
                  onImagesUploaded={handleImagesUploaded}
                  maxFiles={5}
                  maxFileSize={50}
                  acceptedTypes={[
              'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
              'video/mp4', 'video/mov', 'video/avi', 'video/mkv', 'video/webm'
            ]}
                  className="mb-4"
                  tokenType="org"
                />

                {/* Legacy URL inputs (optional) */}
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-500 mb-2">
                    {locale === 'ar' ? 'أو أدخل روابط الصور' : 'Or enter image URLs'}
                  </label>
                  <div className="space-y-3">
                    {formData.prizeImages.map((image, index) => (
                      <div key={index} className="flex items-center space-x-2 rtl:space-x-reverse">
                        <input
                          type="url"
                          value={image}
                          onChange={(e) => handleImageChange(index, e.target.value)}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="https://example.com/image.jpg"
                        />
                        {formData.prizeImages.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeImageField(index)}
                            className="text-red-600 hover:text-red-700 px-2 py-1"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={addImageField}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      + {locale === 'ar' ? 'إضافة رابط صورة' : 'Add image URL'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Admin Documents */}
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-gray-900 border-b pb-2">
                {locale === 'ar' ? 'وثائق الإدارة' : 'Admin Documents'}
              </h2>
              <DocumentUpload
                onDocumentsChange={(documents) => {
                  setFormData(prev => ({
                    ...prev,
                    adminDocuments: documents
                  }));
                }}
                maxFiles={10}
                className=""
              />
            </div>

            {/* Dates and Settings */}
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-gray-900 border-b pb-2">
                {locale === 'ar' ? 'التواريخ والإعدادات' : 'Dates and Settings'}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 mb-2">
                    {locale === 'ar' ? 'تاريخ البداية *' : 'Start Date *'}
                  </label>
                  <input
                    type="datetime-local"
                    id="startDate"
                    name="startDate"
                    required
                    value={formData.startDate}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="endDate" className="block text-sm font-medium text-gray-700 mb-2">
                    {locale === 'ar' ? 'تاريخ النهاية *' : 'End Date *'}
                  </label>
                  <input
                    type="datetime-local"
                    id="endDate"
                    name="endDate"
                    required
                    value={formData.endDate}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="drawDate" className="block text-sm font-medium text-gray-700 mb-2">
                    {locale === 'ar' ? 'تاريخ السحب *' : 'Draw Date *'}
                  </label>
                  <input
                    type="datetime-local"
                    id="drawDate"
                    name="drawDate"
                    required
                    value={formData.drawDate}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="minTickets" className="block text-sm font-medium text-gray-700 mb-2">
                    {locale === 'ar' ? 'الحد الأدنى للتذاكر' : 'Minimum Tickets'}
                  </label>
                  <input
                    type="number"
                    id="minTickets"
                    name="minTickets"
                    min="1"
                    value={formData.minTickets}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="1"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {locale === 'ar'
                      ? 'الحد الأدنى من التذاكر المطلوب بيعها لإجراء السحب'
                      : 'Minimum tickets required to be sold to conduct the draw'
                    }
                  </p>
                </div>

                <div>
                  <label htmlFor="youtubeStreamUrl" className="block text-sm font-medium text-gray-700 mb-2">
                    {locale === 'ar' ? 'رابط البث المباشر (يوتيوب)' : 'YouTube Live Stream URL'}
                  </label>
                  <input
                    type="url"
                    id="youtubeStreamUrl"
                    name="youtubeStreamUrl"
                    value={formData.youtubeStreamUrl}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="https://youtube.com/watch?v=..."
                  />
                </div>
              </div>

              {/* Terms and Conditions - Both Languages */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-gray-800">
                  {locale === 'ar' ? 'الشروط والأحكام' : 'Terms and Conditions'}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      🇸🇦 {locale === 'ar' ? 'العربية' : 'Arabic'}
                    </label>
                    <textarea
                      rows={6}
                      value={formData.termsConditions.ar}
                      onChange={(e) => handleMultiLangChange('termsConditions', 'ar', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="الشروط والأحكام الخاصة بالمسابقة..."
                      dir="rtl"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      🇺🇸 {locale === 'ar' ? 'الإنجليزية' : 'English'}
                    </label>
                    <textarea
                      rows={6}
                      value={formData.termsConditions.en}
                      onChange={(e) => handleMultiLangChange('termsConditions', 'en', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Terms and conditions for the opportunity..."
                      dir="ltr"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end space-x-4 rtl:space-x-reverse pt-6 border-t">
              <Link
                href={'/' + locale + '/org/dashboard'}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                {locale === 'ar' ? 'إلغاء' : 'Cancel'}
              </Link>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors"
              >
                {loading 
                  ? (locale === 'ar' ? 'جاري الإنشاء...' : 'Creating...') 
                  : (locale === 'ar' ? 'إنشاء المسابقة' : 'Create Opportunity')
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
