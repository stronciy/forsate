export interface Competition {
  id: string;
  title: string;
  title_ar?: string;
  description?: string;
  description_ar?: string;
  prize_title: string;
  prize_title_ar?: string;
  prize_description?: string;
  prize_description_ar?: string;
  prize_value: number;
  prize_images?: string[] | {
    images: { url: string | { large?: string; medium?: string; small?: string; thumb?: string; original?: string }; alt: string; thumbnail?: string | { large?: string; medium?: string; small?: string; thumb?: string; original?: string } }[];
    featured_image?: string;
    featured_thumbnail?: string;
  };
  ticket_price: number;
  total_tickets: number;
  sold_tickets: number;
  draw_date: string;
  status: 'draft' | 'active' | 'paused' | 'stopped' | 'completed' | 'cancelled' | 'under_draw' | 'live';
  youtube_stream_url?: string;
  created_at: string;
  updated_at: string;
  organization_id: string;
  organization_name: string;
  organization_name_ar?: string;
  organization_logo?: string;
  organization_website?: string;
}

export interface CompetitionPagination {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface UnderDrawResponse {
  success: boolean;
  data: {
    competitions: Competition[];
    pagination: CompetitionPagination;
  };
  error?: string;
}