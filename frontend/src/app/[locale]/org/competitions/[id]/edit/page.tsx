'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import ImageUpload from '@/components/ImageUpload';
import { getImageUrl } from '@/lib/api';

interface OpportunityFormData {
  title: string;
  description: string;
  prizeTitle: string;
  prizeDescription: string;
  prizeValue: number;
  ticketPrice: number;
  maxTickets: number;
  minTickets: number;
  startDate: string;
  endDate: string;
  drawDate: string;
  youtubeStreamUrl: string;
  termsConditions: string;
  metadata: {
    multilingual: {
      title: { ar: string; en: string };
      description: { ar: string; en: string };
      prizeTitle: { ar: string; en: string };
      prizeDescription: { ar: string; en: string };
      termsConditions: { ar: string; en: string };
    };
  };
  prizeImages: string[];
  prizeImageIds: string[];
}

export default function EditOpportunityPage() {
  const params = useParams();
  const router = useRouter();
  const opportunityId = params.id as string;
  const locale = params.locale as string;
  
  const [currentLang, setCurrentLang] = useState<'ar' | 'en'>('en');
  const [formData, setFormData] = useState<OpportunityFormData>({
    title: '',
    description: '',
    prizeTitle: '',
    prizeDescription: '',
    prizeValue: 0,
    ticketPrice: 0,
    maxTickets: 1000,
    minTickets: 1,
    startDate: '',
    endDate: '',
    drawDate: '',
    youtubeStreamUrl: '',
    termsConditions: '',
    metadata: {
      multilingual: {
        title: { ar: '', en: '' },
        description: { ar: '', en: '' },
        prizeTitle: { ar: '', en: '' },
        prizeDescription: { ar: '', en: '' },
        termsConditions: { ar: '', en: '' },
      },
    },
    prizeImages: [],
    prizeImageIds: [],
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const getMultilingualValue = (field: keyof typeof formData.metadata.multilingual, lang: 'ar' | 'en'): string => {
    return formData.metadata?.multilingual?.[field]?.[lang] || '';
  };

  useEffect(() => {
    fetchOpportunityDetails();
  }, [opportunityId]);

  const fetchOpportunityDetails = async () => {
    try {
      const token = localStorage.getItem('orgToken');
      if (!token) {
        router.push('/' + locale + '/org/login');
        return;
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/org/competitions/${opportunityId}`, {
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('orgToken');
          router.push('/' + locale + '/org/login');
          return;
        }
        throw new Error('Failed to fetch opportunity details');
      }

      const data = await response.json();
      const opportunity = data.data.competition || data.data;

      const formatDateForInput = (dateString: string) => {
        try {
          if (!dateString) return '';
          const date = new Date(dateString);
          if (isNaN(date.getTime())) return '';
          return date.toISOString().slice(0, 16);
        } catch (error) {
          console.warn('Error formatting date:', dateString, error);
          return '';
        }
      };

      setFormData({
        title: opportunity.title || '',
        description: opportunity.description || '',
        prizeTitle: opportunity.prize_title || '',
        prizeDescription: opportunity.prize_description || '',
        prizeValue: parseFloat(opportunity.prize_value) || 0,
        ticketPrice: parseFloat(opportunity.ticket_price) || 0,
        maxTickets: opportunity.max_tickets || 1000,
        minTickets: opportunity.min_tickets || 1,
        startDate: formatDateForInput(opportunity.start_date),
        endDate: formatDateForInput(opportunity.end_date),
        drawDate: formatDateForInput(opportunity.draw_date),
        youtubeStreamUrl: opportunity.youtube_stream_url || '',
        termsConditions: opportunity.terms_conditions || '',
        metadata: {
          multilingual: {
            title: {
              ar: opportunity.metadata?.multilingual?.title?.ar || opportunity.title_ar || '',
              en: opportunity.metadata?.multilingual?.title?.en || opportunity.title || ''
            },
            description: {
              ar: opportunity.metadata?.multilingual?.description?.ar || opportunity.description_ar || '',
              en: opportunity.metadata?.multilingual?.description?.en || opportunity.description || ''
            },
            prizeTitle: {
              ar: opportunity.metadata?.multilingual?.prizeTitle?.ar || opportunity.prize_title_ar || '',
              en: opportunity.metadata?.multilingual?.prizeTitle?.en || opportunity.prize_title || ''
            },
            prizeDescription: {
              ar: opportunity.metadata?.multilingual?.prizeDescription?.ar || opportunity.prize_description_ar || '',
              en: opportunity.metadata?.multilingual?.prizeDescription?.en || opportunity.prize_description || ''
            },
            termsConditions: {
              ar: opportunity.metadata?.multilingual?.termsConditions?.ar || '',
              en: opportunity.metadata?.multilingual?.termsConditions?.en || opportunity.terms_conditions || ''
            },
          },
        },
        prizeImages: opportunity.prize_images || [],
        prizeImageIds: opportunity.prizeImageIds || [],
      });
    } catch (err) {
      console.error('Error fetching opportunity details:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleMultilingualChange = (field: string, lang: 'ar' | 'en', value: string) => {
    setFormData(prev => ({
      ...prev,
      metadata: {
        ...prev.metadata,
        multilingual: {
          ...prev.metadata?.multilingual,
          [field]: {
            ...prev.metadata?.multilingual?.[field as keyof typeof prev.metadata.multilingual],
            [lang]: value
          }
        }
      }
    }));
  };

  const handleImagesUploaded = (images: any[]) => {
    const imageUrls = images.map(img => img.urls.medium);
    const imageIds = images.map(img => img.id);

    setFormData(prev => ({
      ...prev,
      prizeImages: [...prev.prizeImages, ...imageUrls],
      prizeImageIds: [...prev.prizeImageIds, ...imageIds],
    }));
  };

  const handleRemoveImage = async (index: number) => {
    const imageUrl = formData.prizeImages[index];

    try {
      const updatedImages = formData.prizeImages.filter((_, i) => i !== index);
      const updatedImageIds = formData.prizeImageIds.filter((_, i) => i !== index);

      setFormData(prev => ({
        ...prev,
        prizeImages: updatedImages,
        prizeImageIds: updatedImageIds,
      }));

      const token = localStorage.getItem('orgToken');
      const updateResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/org/competitions/${params.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token,
        },
        body: JSON.stringify({
          ...formData,
          prizeImages: updatedImages,
        }),
      });

      if (!updateResponse.ok) {
        throw new Error('Failed to update opportunity');
      }

      console.log('Image removed and opportunity updated successfully');

    } catch (error) {
      console.error('Error removing image:', error);
      setFormData(prev => ({
        ...prev,
        prizeImages: [...prev.prizeImages],
        prizeImageIds: [...prev.prizeImageIds],
      }));
      alert('Failed to remove image. Please try again.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const token = localStorage.getItem('orgToken');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/org/competitions/${opportunityId}`, {
        method: 'PUT',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update opportunity');
      }

      router.push(`/${locale}/org/competitions/${opportunityId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading opportunity details...</p>
        </div>
      </div>
    );
  }

  if (error && !formData.title) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Error Loading Opportunity</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <Link
            href={'/' + locale + '/org/competitions'}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Back to Competitions
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 rtl:space-x-reverse">
              <Link
                href={`/${locale}/org/competitions/${opportunityId}`}
                className="text-blue-600 hover:text-blue-800"
              >
                ← Back to Opportunity
              </Link>
              <h1 className="text-3xl font-bold text-gray-900">Edit Opportunity</h1>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Language Settings</h2>
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={() => setCurrentLang('en')}
                  className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                    currentLang === 'en'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentLang('ar')}
                  className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                    currentLang === 'ar'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  العربية
                </button>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-600">{error}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Opportunity Title ({currentLang === 'ar' ? 'Arabic' : 'English'})
                </label>
                <input
                  type="text"
                  value={getMultilingualValue('title', currentLang)}
                  onChange={(e) => handleMultilingualChange('title', currentLang, e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={`Enter opportunity title in ${currentLang === 'ar' ? 'Arabic' : 'English'}`}
                  required
                  dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description ({currentLang === 'ar' ? 'Arabic' : 'English'})
                </label>
                <textarea
                  value={getMultilingualValue('description', currentLang)}
                  onChange={(e) => handleMultilingualChange('description', currentLang, e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={`Enter opportunity description in ${currentLang === 'ar' ? 'Arabic' : 'English'}`}
                  required
                  dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Prize Title ({currentLang === 'ar' ? 'Arabic' : 'English'})
                </label>
                <input
                  type="text"
                  value={getMultilingualValue('prizeTitle', currentLang)}
                  onChange={(e) => handleMultilingualChange('prizeTitle', currentLang, e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={`Enter prize title in ${currentLang === 'ar' ? 'Arabic' : 'English'}`}
                  required
                  dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Prize Description ({currentLang === 'ar' ? 'Arabic' : 'English'})
                </label>
                <textarea
                  value={getMultilingualValue('prizeDescription', currentLang)}
                  onChange={(e) => handleMultilingualChange('prizeDescription', currentLang, e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={`Enter prize description in ${currentLang === 'ar' ? 'Arabic' : 'English'}`}
                  required
                  dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Prize Images</h2>

            {formData.prizeImages && formData.prizeImages.length > 0 && (
              <div className="mb-6">
                <h3 className="text-lg font-medium mb-3">Current Opportunity Images ({formData.prizeImages.length})</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {formData.prizeImages.map((imageUrl, index) => {
                    const fullUrl = getImageUrl(imageUrl);

                    return (
                      <div key={`opportunity-${index}`} className="relative group">
                        <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 border-2 border-blue-200">
                          <img
                            src={fullUrl}
                            alt={`Opportunity image ${index + 1}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              console.error('Failed to load opportunity image:', fullUrl);
                            }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(index)}
                          className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100"
                          title="Remove opportunity image"
                        >
                          ×
                        </button>
                        <div className="absolute bottom-2 left-2 bg-blue-500 bg-opacity-75 text-white text-xs px-2 py-1 rounded">
                          Opportunity {index + 1}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <ImageUpload
              onImagesUploaded={handleImagesUploaded}
              maxFiles={5}
              maxFileSize={10}
              tokenType="org"
            />
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Opportunity Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Prize Value (USD)
                </label>
                <input
                  type="number"
                  value={formData.prizeValue}
                  onChange={(e) => handleInputChange('prizeValue', parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                  step="0.01"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Ticket Price (USD)
                </label>
                <input
                  type="number"
                  value={formData.ticketPrice}
                  onChange={(e) => handleInputChange('ticketPrice', parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                  step="0.01"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Maximum Tickets
                </label>
                <input
                  type="number"
                  value={formData.maxTickets}
                  onChange={(e) => handleInputChange('maxTickets', parseInt(e.target.value) || 1000)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Minimum Tickets
                </label>
                <input
                  type="number"
                  value={formData.minTickets}
                  onChange={(e) => handleInputChange('minTickets', parseInt(e.target.value) || 1)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Start Date
                </label>
                <input
                  type="datetime-local"
                  value={formData.startDate}
                  onChange={(e) => handleInputChange('startDate', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  End Date
                </label>
                <input
                  type="datetime-local"
                  value={formData.endDate}
                  onChange={(e) => handleInputChange('endDate', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Draw Date
                </label>
                <input
                  type="datetime-local"
                  value={formData.drawDate}
                  onChange={(e) => handleInputChange('drawDate', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  YouTube Stream URL (Optional)
                </label>
                <input
                  type="url"
                  value={formData.youtubeStreamUrl}
                  onChange={(e) => handleInputChange('youtubeStreamUrl', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="https://youtube.com/watch?v=..."
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Terms and Conditions</h2>
            <textarea
              value={getMultilingualValue('termsConditions', currentLang)}
              onChange={(e) => handleMultilingualChange('termsConditions', currentLang, e.target.value)}
              rows={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder={`Enter terms and conditions in ${currentLang === 'ar' ? 'Arabic' : 'English'}`}
              required
              dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
            />
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center">
              <Link
                href={`/${locale}/org/competitions/${opportunityId}`}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {saving ? 'Updating...' : 'Update Opportunity'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
