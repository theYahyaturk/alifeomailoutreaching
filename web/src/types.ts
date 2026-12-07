export interface Env {
  DB: D1Database;
  MAIL_DB?: D1Database;
  DOMAIN: string;
  SUBDOMAIN: string;
  APP_URL: string;
  RESEND_API_KEY: string;
  GEMINI_API_KEY?: string;
  ADMIN_PASSWORD: string;
  JWT_SECRET: string;
}

export interface Lead {
  id: string;
  business_name: string;
  email: string;
  category: string;
  address: string;
  website: string;
  phone: string;
  status: 'queued' | 'sent' | 'replied' | 'failed' | 'paused';
  batch_name: string;
  resend_id: string;
  error_msg: string;
  sent_at: string;
  created_at: string;
}

export interface Template {
  id: string;
  name: string;
  subject: string;
  html_body: string;
  banner_image_url: string;
  is_default: number;
  updated_at: string;
}
