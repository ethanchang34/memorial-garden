import { createContext, useContext } from 'react';
import { createSupabaseServices } from '@/adapters/supabase';
import { createTurnstileCaptcha } from '@/adapters/turnstile';
import type { AdminRepository } from '@/core/admin';
import type { AuthProvider } from '@/core/auth';
import { noCaptcha, type CaptchaProvider } from '@/core/captcha';
import type { CandleRepository } from '@/core/candles';
import type { FlowerRepository } from '@/core/flowers';
import type { IncenseRepository } from '@/core/incense';
import type { MemorialRepository } from '@/core/memorial';
import type { MemoRepository } from '@/core/memos';
import type { NoteRepository } from '@/core/notes';
import type { NotificationRepository } from '@/core/notifications';
import type { PhotoRepository } from '@/core/photos';
import type { ProfileRepository } from '@/core/profile';
import type { ReportRepository } from '@/core/reports';
import type { StoneRepository } from '@/core/stone';
import type { SupportRepository } from '@/core/support';

export type AppServices = {
  auth: AuthProvider;
  admin: AdminRepository;
  profiles: ProfileRepository;
  reports: ReportRepository;
  memorials: MemorialRepository;
  candles: CandleRepository;
  flowers: FlowerRepository;
  incense: IncenseRepository;
  notes: NoteRepository;
  notifications: NotificationRepository;
  memos: MemoRepository;
  photos: PhotoRepository;
  stone: StoneRepository;
  support: SupportRepository;
  captcha: CaptchaProvider;
};

export function createAppServices(): AppServices | null {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) return null;
  const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
  return {
    ...createSupabaseServices(url, publishableKey),
    captcha: siteKey ? createTurnstileCaptcha(siteKey) : noCaptcha,
  };
}

export const ServicesContext = createContext<AppServices | null>(null);

export function useServices(): AppServices | null {
  return useContext(ServicesContext);
}
