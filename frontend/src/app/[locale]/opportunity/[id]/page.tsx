'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { getImageUrl } from '@/lib/api';
import Layout from '@/components/Layout';
import { useCart } from '@/contexts/CartContext';
import EnhancedTicketPurchase from '@/components/EnhancedTicketPurchase';
import TimeRemainingBadge from '@/components/TimeRemainingBadge';

interface Opportunity {
  id: string;
  title: string;
  description: string;
  prizeTitle: string;
  prizeDescription: string;
  prizeValue: number;
  prizeImages: {
    images: { url: string; alt: string; thumbnail?: string; type?: string; mimeType?: string }[];
    featured_image?: string;
    featured_thumbnail?: string;
  };
  ticketPrice: number;
  maxTickets: number;
  soldTickets: number;
  remainingTickets: number;
  completionPercentage: number;
  daysRemaining: number;
  status: string;
  startDate: string;
  endDate: string;
  drawDate: string;
  winnerId?: string;
  organization?: {
    name: string;
    nameAr?: string;
    logo?: string;
    description?: string;
    descriptionAr?: string;
  };
  metadata?: {
    multilingual?: {
      title?: { ar: string; en: string };
      description?: { ar: string; en: string };
      prizeTitle?: { ar: string; en: string };
      prizeDescription?: { ar: string; en: string };
    };
    category?: string;
    brand?: string;
    location?: string;
  };
}

export default function OpportunityDetailPage() {
  const params = useParams();
  const locale = params.locale as string;
  const opportunityId = params.id as string;
  
  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [isCarouselPlaying, setIsCarouselPlaying] = useState(true);
  const [isAddingToCart, setIsAddingToCart] = useState(false);

  const { addItem, openCart } = useCart();

  useEffect(() => {
    const fetchOpportunity = async () => {
      try {
        setLoading(true);
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/public/competitions/${opportunityId}`);

        if (response.ok) {
          const data = await response.json();
          // Transform data to ensure multilingual fields are properly handled
          const transformedOpportunity = {
            ...data.data,
            // Ensure string fields are properly handled based on locale
            title: typeof data.data.title === 'string' ? data.data.title : (data.data.title?.[locale] || data.data.title?.en || data.data.title?.ar || ''),
            description: typeof data.data.description === 'string' ? data.data.description : (data.data.description?.[locale] || data.data.description?.en || data.data.description?.ar || ''),
            prizeTitle: typeof data.data.prizeTitle === 'string' ? data.data.prizeTitle : (data.data.prizeTitle?.[locale] || data.data.prizeTitle?.en || data.data.prizeTitle?.ar || ''),
            prizeDescription: typeof data.data.prizeDescription === 'string' ? data.data.prizeDescription : (data.data.prizeDescription?.[locale] || data.data.prizeDescription?.en || data.data.prizeDescription?.ar || ''),
          };
          setOpportunity(transformedOpportunity);
        } else {
          setError('Opportunity not found');
        }
      } catch (error) {
        console.error('Error fetching opportunity:', error);
        setError('Error loading opportunity');
      } finally {
        setLoading(false);
      }
    };

    if (opportunityId) {
      fetchOpportunity();
    }
  }, [opportunityId, locale]);

  // Carousel auto-rotation effect
  useEffect(() => {
    if (!opportunity || !opportunity.prizeImages || !opportunity.prizeImages.images || opportunity.prizeImages.images.length <= 1 || !isCarouselPlaying) {
      return;
    }

    const interval = setInterval(() => {
      setSelectedImageIndex((prevIndex) =>
        (prevIndex + 1) % opportunity.prizeImages.images.length
      );
    }, 5000); // Change image every 5 seconds

    return () => clearInterval(interval);
  }, [opportunity, isCarouselPlaying]);

  const handleAddToCart = () => {
    if (!opportunity) return;

    setIsAddingToCart(true);
    addItem({
      opportunityId: opportunity.id,
      opportunityTitle: getLocalizedText('title'),
      ticketPrice: opportunity.ticketPrice,
      quantity: 1,
      maxTickets: opportunity.maxTickets,
      remainingTickets: opportunity.remainingTickets,
      prizeTitle: getLocalizedText('prizeTitle'),
      prizeValue: opportunity.prizeValue,
      prizeImage: opportunity.prizeImages?.featured_image || opportunity.prizeImages?.images?.[0]?.url || '/placeholder-chance.svg',
      organizationName: opportunity.organization?.name || 'Unknown Organization',
      endDate: opportunity.endDate,
      metadata: opportunity.metadata || {}
    });

    setTimeout(() => {
      setIsAddingToCart(false);
      openCart();
    }, 500);
  };

  const getLocalizedText = (field: 'title' | 'description' | 'prizeTitle' | 'prizeDescription') => {
    if (opportunity?.metadata?.multilingual?.[field]) {
      return opportunity.metadata.multilingual[field][locale as 'ar' | 'en'] || opportunity[field];
    }
    return opportunity?.[field] || '';
  };

  const getImageAlt = (image: { url: string; alt: string; thumbnail?: string }) => {
    return image.alt || getLocalizedText('prizeTitle');
  };

  if (loading) {
    return (
      <Layout locale={locale}>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">
              Loading opportunity details...
            </p>
          </div>
        </div>
      </Layout>
    );
  }

  if (error || !opportunity) {
    return (
      <Layout locale={locale}>
        <div className="min-h-screen bg-gray-50 py-8 flex items-center justify-center">
          <div className="text-center">
            <div className="text-red-500 text-6xl mb-4">⚠️</div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Error Loading Opportunity
            </h1>
            <p className="text-gray-600 mb-4">{error || 'Opportunity not found'}</p>
            <Link
              href={`/${locale}/opportunities`}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
            >
              Back to Opportunities
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout locale={locale}>
        <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav className="flex mb-8 overflow-x-auto" aria-label="Breadcrumb">
            <ol className="flex items-center space-x-1 md:space-x-3 rtl:space-x-reverse whitespace-nowrap min-w-0">
              <li className="flex items-center flex-shrink-0">
                <Link href={`/${locale}`} className="text-gray-700 hover:text-red-600 text-sm md:text-base">
                  Home
                </Link>
              </li>
              <li className="flex-shrink-0">
                <div className="flex items-center">
                  <span className="mx-1 md:mx-2 text-gray-400 text-sm">/</span>
                  <Link href={`/${locale}/opportunities`} className="text-gray-700 hover:text-red-600 text-sm md:text-base">
                    Opportunities
                  </Link>
                </div>
              </li>
              <li aria-current="page" className="min-w-0">
                <div className="flex items-center">
                  <span className="mx-1 md:mx-2 text-gray-400 text-sm">/</span>
                  <span className="text-gray-500 truncate text-sm md:text-base max-w-[120px] md:max-w-xs">
                    {getLocalizedText('title')}
                  </span>
                </div>
              </li>
            </ol>
          </nav>

          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Image Gallery */}
              <div className="p-6">
                {opportunity.prizeImages && opportunity.prizeImages.images && opportunity.prizeImages.images.length > 0 ? (
                  <div className="space-y-4">
                    {/* Main Media */}
                    <div className="relative aspect-square bg-gray-100 rounded-lg overflow-hidden">
                      {(() => {
                        const currentMedia = opportunity.prizeImages.images[selectedImageIndex];
                        const isVideo = currentMedia.type === 'video' || (currentMedia.mimeType && currentMedia.mimeType.startsWith('video/'));
                        
                        if (isVideo) {
                          return (
                            <video
                              src={getImageUrl(currentMedia)}
                              className="w-full h-full object-cover"
                              controls
                              autoPlay
                              muted
                              loop
                              playsInline
                              onError={(e) => {
                                console.error('Video failed to load:', e);
                              }}
                            >
                              Your browser does not support the video tag.
                            </video>
                          );
                        } else {
                          return (
                            <img
                              src={getImageUrl(currentMedia)}
                              alt={getImageAlt(currentMedia)}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.src = '/placeholder-chance.svg';
                              }}
                            />
                          );
                        }
                      })()}
                      
                      {/* Carousel Controls */}
                      {opportunity.prizeImages.images.length > 1 && (
                        <>
                          <button
                            onClick={() => setSelectedImageIndex((prev) => 
                              prev === 0 ? opportunity.prizeImages.images.length - 1 : prev - 1
                            )}
                            className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-75 transition-all"
                          >
                            ←
                          </button>
                          <button
                            onClick={() => setSelectedImageIndex((prev) => 
                              (prev + 1) % opportunity.prizeImages.images.length
                            )}
                            className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-75 transition-all"
                          >
                            →
                          </button>
                          
                          {/* Play/Pause Button */}
                          <button
                            onClick={() => setIsCarouselPlaying(!isCarouselPlaying)}
                            className="absolute top-2 right-2 bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-75 transition-all"
                          >
                            {isCarouselPlaying ? '⏸️' : '▶️'}
                          </button>
                        </>
                      )}
                    </div>
                    
                    {/* Thumbnail Gallery */}
                    {opportunity.prizeImages.images.length > 1 && (
                      <div className="flex space-x-2 rtl:space-x-reverse overflow-x-auto pb-2">
                        {opportunity.prizeImages.images.map((media, index) => {
                          const isVideo = media.type === 'video' || (media.mimeType && media.mimeType.startsWith('video/'));
                          
                          return (
                            <button
                              key={index}
                              onClick={() => setSelectedImageIndex(index)}
                              className={`relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all ${
                                selectedImageIndex === index
                                  ? 'border-red-500 ring-2 ring-red-200'
                                  : 'border-gray-200 hover:border-gray-300'
                              }`}
                            >
                              {isVideo ? (
                                <>
                                  <div className="w-full h-full bg-gray-800 flex items-center justify-center">
                                    <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                                    </svg>
                                  </div>
                                  <div className="absolute bottom-0 right-0 bg-black bg-opacity-75 text-white text-xs px-1 rounded-tl">
                                    VIDEO
                                  </div>
                                </>
                              ) : (
                                <img
                                   src={getImageUrl(media)}
                                   alt={getImageAlt(media)}
                                   className="w-full h-full object-cover"
                                   onError={(e) => {
                                     const target = e.target as HTMLImageElement;
                                     target.src = '/placeholder-chance.svg';
                                   }}
                                 />
                               )}
                             </button>
                           );
                         })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center">
                    <img
                      src="/placeholder-chance.svg"
                      alt="Prize Image"
                      className="w-32 h-32 text-gray-400"
                    />
                  </div>
                )}
              </div>

              {/* Opportunity Details */}
              <div className="p-6 space-y-6">
                {/* Organization */}
                <div className="flex items-center space-x-3 rtl:space-x-reverse">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                    <span className="text-white font-bold text-sm">
                      {opportunity.organization?.name?.charAt(0)?.toUpperCase() || 'O'}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">
                      By
                    </p>
                    <p className="font-medium text-gray-900">
                      {String(opportunity.organization?.name || 'Unknown Organization')}
                    </p>
                  </div>
                </div>

                {/* Title and Status */}
                <div>
                  <div className="flex items-start justify-between mb-2">
                    <h1 className="text-2xl font-bold text-gray-900 flex-1">
                      {getLocalizedText('title')}
                    </h1>
                    <TimeRemainingBadge
                    endDate={opportunity.endDate}
                    drawDate={opportunity.drawDate}
                    status={opportunity.status}
                    locale={locale}
                  />
                  </div>
                  <p className="text-gray-600 leading-relaxed">
                    {getLocalizedText('description')}
                  </p>
                </div>

                {/* Prize Information */}
                <div className="bg-gradient-to-r from-red-50 to-pink-50 p-4 rounded-lg">
                  <h2 className="text-lg font-semibold text-gray-900 mb-2">
                    {getLocalizedText('prizeTitle')}
                  </h2>
                  <p className="text-gray-700 mb-3">
                    {getLocalizedText('prizeDescription')}
                  </p>
                  <div className="text-2xl font-bold text-red-600">
                    {opportunity.prizeValue ? opportunity.prizeValue.toLocaleString() : 'N/A'} JOD
                  </div>
                </div>

                {/* Progress and Stats */}
                <div className="space-y-4">
                  {/* Progress Bar */}
                  <div>
                    <div className="flex justify-between text-sm text-gray-600 mb-2">
                      <span>Progress</span>
                      <span>{opportunity.completionPercentage}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-red-500 to-pink-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${Math.min(opportunity.completionPercentage, 100)}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-3 bg-gray-50 rounded-lg">
                      <div className="text-lg font-bold text-gray-900">
                        {opportunity.soldTickets.toLocaleString()}
                      </div>
                      <div className="text-sm text-gray-600">
                        Tickets Sold
                      </div>
                    </div>
                    <div className="text-center p-3 bg-gray-50 rounded-lg">
                      <div className="text-lg font-bold text-gray-900">
                        {opportunity.remainingTickets.toLocaleString()}
                      </div>
                      <div className="text-sm text-gray-600">
                        Remaining
                      </div>
                    </div>
                  </div>
                </div>

                {/* Purchase Section */}
                {opportunity.status === 'active' && opportunity.remainingTickets > 0 && (
                  <EnhancedTicketPurchase
                  competition={{
                    id: opportunity.id,
                    title: getLocalizedText('title'),
                    titleAr: opportunity.metadata?.multilingual?.title?.ar,
                    prizeTitle: getLocalizedText('prizeTitle'),
                    prizeTitleAr: opportunity.metadata?.multilingual?.prizeTitle?.ar,
                    ticketPrice: opportunity.ticketPrice,
                    maxTickets: opportunity.maxTickets,
                    soldTickets: opportunity.soldTickets,
                    status: opportunity.status,
                    endDate: opportunity.endDate,
                    organizationName: opportunity.organization?.name || 'Unknown Organization'
                  }}
                  locale={locale}
                />
                )}

                {/* Winner Information */}
                {opportunity.status === 'completed' && opportunity.winnerId && (
                  <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                    <h3 className="font-semibold text-green-800 mb-2">
                      🎉 Winner Selected!
                    </h3>
                    <p className="text-green-700">
                      Congratulations to the winner!
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Additional Information */}
          {(opportunity.metadata?.category || opportunity.metadata?.brand || opportunity.metadata?.location) && (
            <div className="mt-8 bg-white rounded-lg shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Additional Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {opportunity.metadata.category && (
                  <div>
                    <span className="text-sm text-gray-600">Category:</span>
                    <div className="font-medium">{opportunity.metadata.category}</div>
                  </div>
                )}
                {opportunity.metadata.brand && (
                  <div>
                    <span className="text-sm text-gray-600">Brand:</span>
                    <div className="font-medium">{opportunity.metadata.brand}</div>
                  </div>
                )}
                {opportunity.metadata.location && (
                  <div>
                    <span className="text-sm text-gray-600">Location:</span>
                    <div className="font-medium">{opportunity.metadata.location}</div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}