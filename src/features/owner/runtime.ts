import "server-only";
export interface Settings {
  ABUSE_HMAC_KEY?: string;
  ORNAMI_DATABASE_MODE?: string;
  PREVIEW_NEON_BRANCH_ID?: string;
  PREVIEW_DATABASE_URL_POOLED?: string;
  DATABASE_URL_POOLED?: string;
  NEXT_PUBLIC_APP_URL?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
  NEXT_PUBLIC_TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
}
export const settings: Settings = process.env as Settings;
