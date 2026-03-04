export type PredictionStatus = 'pending' | 'expired' | 'partially_true' | 'debunked'
export type PredictionType = 'job_loss' | 'agi' | 'automation' | 'other'
export type DeadlineConfidence = 'exact' | 'estimated' | 'vague'
export type Platform = 'twitter' | 'linkedin'
export type PostStatus = 'draft' | 'approved' | 'posted' | 'failed'

export interface Prediction {
  id: string
  claimant: string
  claimant_title: string | null
  claimant_company: string | null
  claimant_image_url: string | null
  quote: string
  summary: string
  prediction_type: PredictionType
  deadline_date: string | null
  deadline_raw: string | null
  deadline_confidence: DeadlineConfidence
  source_url: string
  source_name: string | null
  published_at: string | null
  status: PredictionStatus
  status_note: string | null
  virality_score: number
  times_shared: number
  posted_twitter: boolean
  posted_linkedin: boolean
  posted_at: string | null
  created_at: string
  updated_at: string
  content_hash: string | null
}

export interface SocialPost {
  id: string
  prediction_id: string
  platform: Platform
  post_type: string
  content: string
  status: PostStatus
  posted_at: string | null
  platform_post_id: string | null
  created_at: string
}

export interface ScrapeRun {
  id: string
  ran_at: string
  articles_found: number
  predictions_added: number
  status: 'success' | 'failed'
  error_message: string | null
}

export interface Stats {
  total: number
  pending: number
  expired: number
  debunked: number
  partially_true: number
}

export interface ExtractedPrediction {
  claimant: string
  claimant_title: string
  claimant_company: string
  quote: string
  summary: string
  prediction_type: PredictionType
  deadline_raw: string
  deadline_date: string
  deadline_confidence: DeadlineConfidence
  virality_score: number
}
