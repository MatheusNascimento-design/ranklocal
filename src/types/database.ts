export type SubscriptionStatus = 'trial' | 'active' | 'past_due';
export type ReplyTone = 'cordial' | 'crise' | 'vendedor';
export type LeadStatus = 'new' | 'contacted' | 'trial' | 'won' | 'discarded';

export interface Profile {
  id: string;
  full_name: string | null;
  is_admin: boolean;
  created_at: string;
}

export interface Business {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  niche: string;
  city_neighborhood: string;
  keywords: string[];
  google_review_url: string;
  contact_whatsapp: string | null;
  subscription_status: SubscriptionStatus;
  trial_ends_at: string;
  created_at: string;
}

export interface PublicBusiness {
  id: string;
  name: string;
  slug: string;
  niche: string;
  city_neighborhood: string;
  google_review_url: string;
}

export interface AiResponse {
  id: string;
  business_id: string;
  reviewer_name: string | null;
  rating: number;
  original_review: string;
  generated_reply: string;
  tone: ReplyTone;
  created_at: string;
}

export interface QrInteraction {
  id: string;
  business_id: string;
  selected_rating: number;
  routed_to_google: boolean;
  customer_name: string | null;
  customer_phone: string | null;
  private_feedback: string | null;
  resolved: boolean;
  created_at: string;
}

export interface ProspectedLead {
  id: string;
  google_place_id: string;
  business_name: string;
  niche: string | null;
  address: string | null;
  phone: string | null;
  rating: number | null;
  total_reviews: number;
  unanswered_sample_count: number;
  opportunity_score: number;
  sample_unanswered_review: string | null;
  sample_reviewer_name: string | null;
  generated_pitch: string | null;
  status: LeadStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface RadarSearchFilters {
  niche: string;
  city_neighborhood: string;
  radius_km: number;
  min_rating: number;
  max_rating: number;
  min_reviews: number;
  only_unanswered: boolean;
  only_with_phone: boolean;
}

export interface MonthlyMetrics {
  aiResponsesCount: number;
  aiQuotaLimit: number;
  qrTotalScans: number;
  routedToGoogleCount: number;
  retainedCriticsCount: number;
  pendingFeedbacksCount: number;
}
