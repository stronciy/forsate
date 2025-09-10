'use client';

import { useState, useEffect } from 'react';
import { competitionsApi, Competition } from '@/lib/api';

export function useCompetitions() {
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCompetitions();
  }, []);

  const fetchCompetitions = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await competitionsApi.getActive();
      
      if (response.success) {
        setCompetitions(response.data.competitions);
      } else {
        setError(response.error || 'Failed to fetch competitions');
      }
    } catch (err: any) {
      console.error('Error fetching competitions:', err);
      setError(err.message || 'Failed to fetch competitions');
      
      // Fallback to mock data for development
      setCompetitions(getMockCompetitions());
    } finally {
      setLoading(false);
    }
  };

  return {
    competitions,
    loading,
    error,
    refetch: fetchCompetitions,
  };
}

export function useFeaturedCompetitions() {
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchFeaturedCompetitions();
  }, []);

  const fetchFeaturedCompetitions = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await competitionsApi.getFeatured();
      
      if (response.success) {
        setCompetitions(response.data.competitions);
      } else {
        setError(response.error || 'Failed to fetch featured competitions');
      }
    } catch (err: any) {
      console.error('Error fetching featured competitions:', err);
      setError(err.message || 'Failed to fetch featured competitions');
      
      // Fallback to mock data for development
      setCompetitions(getMockCompetitions().slice(0, 3));
    } finally {
      setLoading(false);
    }
  };

  return {
    competitions,
    loading,
    error,
    refetch: fetchFeaturedCompetitions,
  };
}

// Mock data for development when backend is not available
function getMockCompetitions(): Competition[] {
  return [
    {
      id: '1',
      title: 'Mercedes-Benz AMG GT',
      title_ar: 'Mercedes-Benz AMG GT',
      description: 'Win this stunning luxury sports car',
      description_ar: 'اربح هذه السيارة الرياضية الفاخرة المذهلة',
      prize_title: 'Mercedes-Benz AMG GT',
      prize_title_ar: 'Mercedes-Benz AMG GT',
      prize_description: 'Luxury sports car',
      prize_description_ar: 'سيارة رياضية فاخرة',
      prize_value: 180000,
      prizeImages: {
        images: {
          large: '/chance-images/mercedes-large.jpg',
          medium: '/chance-images/mercedes-medium.jpg',
          small: '/chance-images/mercedes-small.jpg',
          thumb: '/chance-images/mercedes-thumb.jpg',
          original: '/chance-images/mercedes-original.jpg'
        },
        featured_image: '/chance-images/mercedes-featured.jpg',
        featured_thumbnail: '/chance-images/mercedes-featured-thumb.jpg'
      },
      ticket_price: 25,
      total_tickets: 5000,
      sold_tickets: 4153,
      status: 'active',
      draw_date: '2025-02-02',
      created_at: '2025-01-01',
      updated_at: '2025-01-15',
      organization_id: 'org1',
      organization_name: 'Dream Draw',
      organization_name_ar: 'سحب الأحلام',
      remainingTickets: 847,
      completionPercentage: 83,
      daysRemaining: 22
    },
    {
      id: '2',
      title: 'Luxury Villa in Amman',
      title_ar: 'فيلا فاخرة في عمان',
      description: 'Beautiful 4-bedroom villa in premium location',
      description_ar: 'فيلا جميلة من 4 غرف نوم في موقع مميز',
      prize_title: 'Luxury Villa',
      prize_title_ar: 'فيلا فاخرة',
      prize_description: '4-bedroom villa',
      prize_description_ar: 'فيلا 4 غرف نوم',
      prize_value: 500000,
      prizeImages: {
        images: {
          large: '/chance-images/villa-large.jpg',
          medium: '/chance-images/villa-medium.jpg',
          small: '/chance-images/villa-small.jpg',
          thumb: '/chance-images/villa-thumb.jpg',
          original: '/chance-images/villa-original.jpg'
        },
        featured_image: '/chance-images/villa-featured.jpg',
        featured_thumbnail: '/chance-images/villa-featured-thumb.jpg'
      },
      ticket_price: 50,
      total_tickets: 10000,
      sold_tickets: 7659,
      status: 'active',
      draw_date: '2025-03-02',
      created_at: '2025-01-01',
      updated_at: '2025-01-15',
      organization_id: 'org1',
      organization_name: 'Dream Draw',
      organization_name_ar: 'سحب الأحلام',
      remainingTickets: 2341,
      completionPercentage: 77,
      daysRemaining: 50
    },
    {
      id: '3',
      title: 'BMW X7 2025',
      title_ar: 'BMW X7 2025',
      description: 'Luxury SUV with premium features and comfort',
      description_ar: 'سيارة دفع رباعي فاخرة مع ميزات مميزة وراحة',
      prize_title: 'BMW X7 2025',
      prize_title_ar: 'BMW X7 2025',
      prize_description: 'Luxury SUV',
      prize_description_ar: 'سيارة دفع رباعي فاخرة',
      prize_value: 120000,
      prizeImages: {
        images: {
          large: '/chance-images/bmw-large.jpg',
          medium: '/chance-images/bmw-medium.jpg',
          small: '/chance-images/bmw-small.jpg',
          thumb: '/chance-images/bmw-thumb.jpg',
          original: '/chance-images/bmw-original.jpg'
        },
        featured_image: '/chance-images/bmw-featured.jpg',
        featured_thumbnail: '/chance-images/bmw-featured-thumb.jpg'
      },
      ticket_price: 15,
      total_tickets: 2500,
      sold_tickets: 2344,
      status: 'active',
      draw_date: '2025-01-21',
      created_at: '2025-01-01',
      updated_at: '2025-01-15',
      organization_id: 'org1',
      organization_name: 'Dream Draw',
      organization_name_ar: 'سحب الأحلام',
      remainingTickets: 156,
      completionPercentage: 94,
      daysRemaining: 9
    }
  ];
}
