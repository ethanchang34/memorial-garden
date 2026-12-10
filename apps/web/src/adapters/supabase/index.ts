import type { AdminRepository } from '@/core/admin';
import type { AuthProvider } from '@/core/auth';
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
import { createSupabaseAdmin } from './admin';
import { createSupabaseAuth } from './auth';
import { createSupabaseCandles } from './candles';
import { createSupabaseClient } from './client';
import { createSupabaseFlowers } from './flowers';
import { createSupabaseIncense } from './incense';
import { createSupabaseMemorials } from './memorials';
import { createSupabaseMemos } from './memos';
import { createSupabaseNotes } from './notes';
import { createSupabaseNotifications } from './notifications';
import { createSupabasePhotos } from './photos';
import { createSupabaseProfiles } from './profiles';
import { createSupabaseReports } from './reports';
import { createSupabaseStone } from './stone';
import { createSupabaseSupport } from './support';

export function createSupabaseServices(
  url: string,
  publishableKey: string,
): {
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
} {
  const client = createSupabaseClient(url, publishableKey);
  return {
    auth: createSupabaseAuth(client),
    admin: createSupabaseAdmin(client),
    profiles: createSupabaseProfiles(client),
    reports: createSupabaseReports(client),
    memorials: createSupabaseMemorials(client),
    candles: createSupabaseCandles(client),
    flowers: createSupabaseFlowers(client),
    incense: createSupabaseIncense(client),
    notes: createSupabaseNotes(client),
    notifications: createSupabaseNotifications(client),
    memos: createSupabaseMemos(client),
    photos: createSupabasePhotos(client),
    stone: createSupabaseStone(client),
    support: createSupabaseSupport(client),
  };
}
