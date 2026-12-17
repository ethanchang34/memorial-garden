import { expect, test as base, type Page, type Request, type Route } from '@playwright/test';

export const SUPABASE_URL = 'https://test-project.supabase.co';
const STORAGE_KEY = 'sb-test-project-auth-token';
export const TEST_USER_ID = '00000000-0000-4000-8000-000000000001';
export const TEST_VISITOR_ID = '00000000-0000-4000-8000-000000000002';

type ProfileRow = {
  id: string;
  display_name: string;
  time_zone: string;
  locale: string;
  notify_notes: boolean;
  notify_voice_memos: boolean;
  notify_flower_messages: boolean;
  notify_daily_summary: boolean;
};

export type NotificationRow = {
  id: string;
  kind: 'note' | 'voice_memo' | 'flower_message' | 'daily_summary';
  memorial_slug: string;
  memorial_name: string;
  actor_name: string | null;
  counts: { candles: number; flowers: number; incense: number; cleanings: number } | null;
  created_at: string;
  read_at: string | null;
};

export type MemorialRow = {
  id: string;
  slug: string;
  owner_id: string | null;
  full_name: string;
  born_date: string | null;
  born_precision: string | null;
  died_date: string;
  died_precision: string;
  epitaph: string | null;
  life_story: string | null;
  status: 'draft' | 'published' | 'hidden' | 'removed' | 'deleted';
  deleted_at?: string | null;
  stone_photo_id: string | null;
  companion:
    | 'cat_calico'
    | 'cat_tabby'
    | 'cat_ginger'
    | 'cat_black'
    | 'cat_tuxedo'
    | 'cat_grey'
    | 'bird_sparrow'
    | 'bird_robin'
    | 'bird_bluebird'
    | 'dog_corgi'
    | 'dog_corgi_tricolor'
    | 'dog_golden'
    | 'dog_lab_yellow'
    | 'dog_lab_black'
    | 'dog_lab_chocolate'
    | 'dog_shepherd'
    | 'dog_beagle'
    | 'dog_dachshund'
    | 'dog_pug'
    | 'dog_husky'
    | 'dog_collie'
    | 'dog_mixed'
    | 'rabbit_brown'
    | 'rabbit_white'
    | 'rabbit_grey'
    | 'rabbit_black'
    | 'rabbit_dutch'
    | 'none';
  stone_shape: string;
  stone_carving: string;
};

export type FlowerCreditRow = {
  stem: number;
  flower_id: string;
  flower_type: string;
  giver_name: string | null;
  placed_at: string;
  message: string | null;
  message_hidden: boolean;
  mine: boolean;
};

export type AdminQueueRow = {
  note_id: string;
  note_body: string;
  note_status: string;
  note_created_at: string;
  author_id: string | null;
  author_name: string | null;
  author_status: string | null;
  memorial_slug: string;
  memorial_name: string;
  report_count: number;
  reasons: string[];
  details: string[];
  first_reported_at: string;
};

export type NoteRow = {
  id: string;
  memorial_id: string;
  author_id: string;
  body: string;
  status: 'visible' | 'hidden_by_owner' | 'removed';
  created_at: string;
  edited_at: string | null;
};

let noteCounter = 0;
export function noteRow(
  overrides: Partial<NoteRow> & Pick<NoteRow, 'memorial_id' | 'author_id' | 'body'>,
): NoteRow {
  noteCounter += 1;
  return {
    id: `00000000-0000-4000-a000-${String(noteCounter).padStart(12, '0')}`,
    status: 'visible',
    created_at: new Date(Date.UTC(2026, 10, 1, 12) + noteCounter * 60_000).toISOString(),
    edited_at: null,
    ...overrides,
  };
}

let memorialCounter = 0;
export function memorialRow(
  overrides: Partial<MemorialRow> & Pick<MemorialRow, 'full_name' | 'died_date'>,
): MemorialRow {
  memorialCounter += 1;
  return {
    id: `00000000-0000-4000-9000-${String(memorialCounter).padStart(12, '0')}`,
    slug: `memorial-${memorialCounter}`,
    owner_id: null,
    born_date: null,
    born_precision: null,
    died_precision: 'day',
    epitaph: null,
    life_story: null,
    status: 'published',
    stone_photo_id: null,
    companion: 'cat_calico',
    stone_shape: 'arch',
    stone_carving: 'wreath',
    ...overrides,
  };
}

function slugFor(name: string, died: string, taken: MemorialRow[]): string {
  const base =
    name
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'memorial';
  const slug = `${base}-${died.slice(0, 4)}`;
  return taken.some((row) => row.slug === slug) ? `${slug}-${taken.length}` : slug;
}

export type PhotoRow = {
  id: string;
  memorial_id: string;
  caption: string | null;
  width: number;
  height: number;
  status: 'visible' | 'hidden';
  created_at: string;
};

export type MemoRow = {
  id: string;
  memorial_id: string;
  author_id: string;
  content_type: 'audio/webm' | 'audio/mp4';
  duration_ms: number;
  waveform?: number[] | null;
  status: 'visible' | 'hidden_by_owner';
  created_at: string;
};

export type SupabaseMock = {
  signIn(profile?: Partial<Omit<ProfileRow, 'id'>>): Promise<void>;
  profile: ProfileRow;
  notifications: NotificationRow[];
  memorials: MemorialRow[];
  isAdmin: boolean;
  signedIn: boolean;
  visitor: boolean;
  candles: { lit: number; litToday: boolean; failNext?: 'daily_limit' };
  flowers: {
    types: string[];
    placedToday: boolean;
    failNext?: 'daily_limit';
    credits?: FlowerCreditRow[];
    lastPlacedAt?: number;
  };
  incense: { lit: number; litToday: boolean; failNext?: 'daily_limit' };
  stone: { dirtySince: string | null; cleanedToday: boolean; failNext?: 'daily_limit' };
  notes: NoteRow[];
  photos: PhotoRow[];
  memos: MemoRow[];
  memoUploads: {
    memorial: string;
    duration: number;
    bytes: number;
    type: string;
    waveform: number[] | null;
  }[];
  memoFailNext?: string;
  profileFailNext?: 'name_limit';
  uploads: { memorial: string; caption: string | null; bytes: number; type: string }[];
  photoFailNext?: string;
  storage: {
    used_bytes: number;
    cap_bytes: number;
    warn_bytes: number;
    photos: number;
    memos: number;
    trash: number;
  };
  storageCaps: { cap_gb: number; reason: string }[];
  noteFailNext?: 'note_rate_limit' | 'note_new_account_limit';
  memorialFailNext?: boolean;
  reports: { target_type?: string; target_id: string; reason: string; details: string | null }[];
  mediaReportQueue: Record<string, unknown>[];
  memorialReportQueue: Record<string, unknown>[];
  nameReportQueue: Record<string, unknown>[];
  otherDecisions: { rpc: string; target: string; decision: string; reason: string }[];
  needingLove: string[];
  favorites: string[];
  mediaDecisions: { kind: string; target: string; decision: string; reason: string }[];
  reportFailNext?: 'report_rate_limit';
  reportQueue: AdminQueueRow[];
  adminActions: { note: string; decision: string; reason: string }[];
  displayNames: Record<string, string>;
  calls: { method: string; path: string; body: unknown }[];
  supportFailNext?: 'support_rate_limit';
  shareCheckout: { url: string } | { error: string };
  unexpected: string[];
};

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAQAAAADCAIAAAA7ljmRAAAAEklEQVR4nGNgYPgPRgwMDAwMAAt7Af+Ff/nXAAAAAElFTkSuQmCC',
  'base64',
);

function base64Url(value: object | string): string {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return Buffer.from(text).toString('base64url');
}

function fakeSession(anonymous = false) {
  const userId = anonymous ? TEST_VISITOR_ID : TEST_USER_ID;
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + 3600;
  const accessToken = [
    base64Url({ alg: 'HS256', typ: 'JWT' }),
    base64Url({
      sub: userId,
      aud: 'authenticated',
      role: 'authenticated',
      is_anonymous: anonymous,
      exp: expiresAt,
      iat: now,
    }),
    base64Url('signature'),
  ].join('.');

  return {
    access_token: accessToken,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: expiresAt,
    refresh_token: 'test-refresh-token',
    user: {
      id: userId,
      aud: 'authenticated',
      role: 'authenticated',
      is_anonymous: anonymous,
      ...(anonymous ? {} : { email: 'alex@example.com' }),
      app_metadata: anonymous ? {} : { provider: 'google', providers: ['google'] },
      user_metadata: {},
      created_at: new Date(now * 1000).toISOString(),
    },
  };
}

function corsHeaders(request: Request): Record<string, string> {
  return {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'access-control-allow-headers': request.headers()['access-control-request-headers'] ?? '*',
    'access-control-expose-headers': 'content-range',
  };
}

async function installSupabaseMock(page: Page): Promise<SupabaseMock> {
  const mock: SupabaseMock = {
    profile: {
      id: TEST_USER_ID,
      display_name: 'Alex C.',
      time_zone: 'UTC',
      locale: 'en',
      notify_notes: true,
      notify_voice_memos: true,
      notify_flower_messages: true,
      notify_daily_summary: false,
    },
    notifications: [],
    memorials: [],
    isAdmin: false,
    calls: [],
    shareCheckout: { error: 'sharing_closed' },
    unexpected: [],
    signedIn: false,
    visitor: false,
    candles: { lit: 0, litToday: false },
    flowers: { types: [], placedToday: false },
    incense: { lit: 0, litToday: false },
    stone: { dirtySince: null, cleanedToday: false },
    notes: [],
    photos: [],
    memos: [],
    memoUploads: [],
    uploads: [],
    storage: {
      used_bytes: 1_250_000_000,
      cap_bytes: 9_000_000_000,
      warn_bytes: 7_000_000_000,
      photos: 412,
      memos: 37,
      trash: 2,
    },
    storageCaps: [],
    displayNames: {},
    reports: [],
    mediaReportQueue: [],
    memorialReportQueue: [],
    nameReportQueue: [],
    otherDecisions: [],
    needingLove: [],
    favorites: [],
    mediaDecisions: [],
    reportQueue: [],
    adminActions: [],
    async signIn(profile = {}) {
      mock.signedIn = true;
      Object.assign(mock.profile, profile);
      const session = fakeSession();
      await page.addInitScript(([key, value]) => window.localStorage.setItem(key, value), [
        STORAGE_KEY,
        JSON.stringify(session),
      ] as const);
    },
  };

  await page.route('**/api/share/checkout', async (route: Route) => {
    const request = route.request();
    const body = request.postDataJSON() as unknown;
    mock.calls.push({ method: request.method(), path: '/api/share/checkout', body });
    const authorized = /^Bearer .+/.test(request.headers()['authorization'] ?? '');
    const outcome = authorized ? mock.shareCheckout : { error: 'needs_account' };
    await route.fulfill({
      status: 'url' in outcome ? 200 : outcome.error === 'needs_account' ? 401 : 403,
      contentType: 'application/json',
      body: JSON.stringify(outcome),
    });
  });

  await page.route('**/api/memos**', async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const id = url.pathname.split('/')[3];
    mock.calls.push({ method, path: url.pathname, body: null });
    if (method === 'POST' && !id) {
      if (mock.memoFailNext) {
        const error = mock.memoFailNext;
        delete mock.memoFailNext;
        return route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ error }),
        });
      }
      const memorial = url.searchParams.get('memorial') ?? '';
      const duration = Number(url.searchParams.get('duration'));
      const type = request.headers()['content-type'] ?? '';
      const waveform = url.searchParams.get('waveform')?.split(',').map(Number) ?? null;
      mock.memoUploads.push({
        memorial,
        duration,
        bytes: request.postDataBuffer()?.length ?? 0,
        type,
        waveform,
      });
      const memoId = `00000000-0000-4000-9000-${String(mock.memos.length + 1).padStart(12, '0')}`;
      mock.memos.push({
        id: memoId,
        memorial_id: memorial,
        author_id: TEST_USER_ID,
        content_type: type.startsWith('audio/mp4') ? 'audio/mp4' : 'audio/webm',
        duration_ms: duration,
        waveform,
        status: 'visible',
        created_at: new Date().toISOString(),
      });
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ id: memoId }),
      });
    }
    if (method === 'DELETE' && id) {
      mock.memos = mock.memos.filter((memo) => memo.id !== id);
      return route.fulfill({ status: 204, body: '' });
    }
    if (method === 'GET' && id)
      return route.fulfill({ status: 200, contentType: 'audio/webm', body: '' });
    return route.fulfill({ status: 404, body: '' });
  });

  await page.route('**/api/photos**', async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const id = url.pathname.split('/')[3];
    const signedIn = (request.headers()['authorization'] ?? '').startsWith('Bearer ');
    mock.calls.push({ method, path: url.pathname, body: null });
    if (method === 'POST' && !id) {
      if (mock.photoFailNext) {
        const error = mock.photoFailNext;
        delete mock.photoFailNext;
        return route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ error }),
        });
      }
      const memorial = url.searchParams.get('memorial') ?? '';
      const caption = url.searchParams.get('caption');
      const bytes = request.postDataBuffer()?.length ?? 0;
      mock.uploads.push({
        memorial,
        caption,
        bytes,
        type: request.headers()['content-type'] ?? '',
      });
      const photoId = `00000000-0000-4000-8000-${String(mock.photos.length + 1).padStart(12, '0')}`;
      mock.photos.push({
        id: photoId,
        memorial_id: memorial,
        caption,
        width: 4,
        height: 3,
        status: 'visible',
        created_at: new Date().toISOString(),
      });
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ id: photoId }),
      });
    }
    if (method === 'DELETE' && id) {
      if (!signedIn) return route.fulfill({ status: 404, body: '' });
      mock.photos = mock.photos.filter((photo) => photo.id !== id);
      return route.fulfill({ status: 204, body: '' });
    }
    if (method === 'GET' && id) {
      const photo = mock.photos.find((item) => item.id === id);
      if (url.searchParams.get('size') === 'thumb' && photo?.status !== 'visible' && !signedIn)
        return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, contentType: 'image/png', body: TINY_PNG });
    }
    return route.fulfill({ status: 404, body: '' });
  });

  await page.route(`${SUPABASE_URL}/**`, async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const headers = corsHeaders(request);

    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });

    const body = request.postData() ? (request.postDataJSON() as unknown) : undefined;
    mock.calls.push({ method, path: url.pathname, body });
    const json = (data: unknown, status = 200) =>
      route.fulfill({
        status,
        headers: { ...headers, 'content-type': 'application/json' },
        body: JSON.stringify(data),
      });

    if (url.pathname === '/rest/v1/profiles' && method === 'GET')
      return json({ ...mock.profile, is_admin: mock.isAdmin });
    if (url.pathname === '/rest/v1/profiles' && method === 'PATCH') {
      if (mock.profileFailNext === 'name_limit') {
        delete mock.profileFailNext;
        return json(
          {
            code: 'P0001',
            message: 'Display name changed too often',
            hint: 'display_name_rate_limit',
            details: null,
          },
          400,
        );
      }
      Object.assign(mock.profile, body as Partial<ProfileRow>);
      return json(mock.profile);
    }
    if (url.pathname === '/rest/v1/rpc/set_time_zone' && method === 'POST') {
      mock.profile.time_zone = (body as { requested_time_zone: string }).requested_time_zone;
      return json(mock.profile.time_zone);
    }
    if (url.pathname === '/rest/v1/memorials' && method === 'GET') {
      const filters = [...url.searchParams.entries()].filter(
        ([key]) => key === 'slug' || key === 'owner_id' || key === 'status',
      );
      const signedIn = mock.signedIn;
      let rows = mock.memorials.filter(
        (row) =>
          filters.every(
            ([key, value]) =>
              String(row[key as 'slug' | 'owner_id' | 'status']) === value.replace(/^eq\./, ''),
          ) &&
          (row.status === 'published' || (signedIn && row.owner_id === TEST_USER_ID)),
      );
      if (url.searchParams.get('order')?.startsWith('published_at.desc'))
        rows = [...rows].reverse();
      const limit = Number(url.searchParams.get('limit') ?? 'NaN');
      if (Number.isFinite(limit)) rows = rows.slice(0, limit);
      return json(rows);
    }
    if (url.pathname === '/rest/v1/rpc/my_notifications' && method === 'POST')
      return json(mock.signedIn ? mock.notifications : []);
    if (url.pathname === '/rest/v1/rpc/mark_notifications_read' && method === 'POST') {
      const now = new Date().toISOString();
      for (const row of mock.notifications) row.read_at ??= now;
      return json(null);
    }
    if (url.pathname === '/rest/v1/rpc/set_stone_photo' && method === 'POST') {
      const { target_memorial, photo } = body as { target_memorial: string; photo: string | null };
      const row = mock.memorials.find((memorial) => memorial.id === target_memorial);
      if (!row || !mock.signedIn || row.owner_id !== TEST_USER_ID)
        return json({ code: 'P0002', message: 'Memorial not found' }, 400);
      row.stone_photo_id = photo;
      return json(null);
    }
    if (url.pathname === '/rest/v1/rpc/gardens_needing_love' && method === 'POST')
      return json(
        mock.needingLove
          .map((id) => mock.memorials.find((row) => row.id === id))
          .filter((row) => row?.status === 'published'),
      );
    if (url.pathname === '/rest/v1/rpc/my_favorites' && method === 'POST')
      return json(
        mock.favorites
          .map((id) => mock.memorials.find((row) => row.id === id))
          .filter((row) => row?.status === 'published'),
      );
    if (url.pathname === '/rest/v1/favorites') {
      const target = (url.searchParams.get('memorial_id') ?? '').replace(/^eq\./, '');
      if (method === 'GET')
        return json(mock.favorites.includes(target) ? [{ memorial_id: target }] : []);
      if (method === 'POST') {
        const { memorial_id } = body as { memorial_id: string };
        mock.favorites = [memorial_id, ...mock.favorites.filter((id) => id !== memorial_id)];
        return route.fulfill({ status: 201, headers, body: '' });
      }
      if (method === 'DELETE') {
        mock.favorites = mock.favorites.filter((id) => id !== target);
        return route.fulfill({ status: 204, headers, body: '' });
      }
    }
    if (url.pathname === '/rest/v1/rpc/search_memorials' && method === 'POST') {
      const fold = (text: string) =>
        text
          .normalize('NFD')
          .replace(/\p{Diacritic}/gu, '')
          .toLowerCase()
          .trim();
      const query = fold((body as { query: string }).query);
      return json(
        mock.memorials.filter(
          (row) =>
            row.status === 'published' && query.length >= 2 && fold(row.full_name).includes(query),
        ),
      );
    }
    if (url.pathname === '/rest/v1/memorials' && method === 'POST') {
      const input = body as Omit<MemorialRow, 'id' | 'slug' | 'status'>;
      const drafts = mock.memorials.filter(
        (row) => row.owner_id === input.owner_id && row.status === 'draft',
      );
      if (drafts.length >= 2) {
        return json(
          { code: 'P0001', message: 'Draft limit reached', hint: 'draft_limit', details: null },
          400,
        );
      }
      const row = memorialRow({
        ...input,
        status: 'draft',
        slug: slugFor(input.full_name, input.died_date, mock.memorials),
      });
      mock.memorials.push(row);
      return json(row, 201);
    }
    if (url.pathname === '/rest/v1/memorials' && method === 'PATCH') {
      const id = url.searchParams.get('id')?.replace(/^eq\./, '');
      const row = mock.memorials.find((item) => item.id === id);
      if (!row || !mock.signedIn || row.owner_id !== TEST_USER_ID)
        return json({ code: 'PGRST116', message: 'No rows', hint: null, details: null }, 406);
      if (mock.memorialFailNext) {
        delete mock.memorialFailNext;
        return json({ code: '23514', message: 'check violation', hint: null, details: null }, 400);
      }
      const changes = body as Partial<MemorialRow>;
      const renamed =
        (changes.full_name !== undefined && changes.full_name !== row.full_name) ||
        (changes.died_date !== undefined && changes.died_date !== row.died_date);
      Object.assign(row, changes);
      if (renamed && row.status === 'draft')
        row.slug = slugFor(
          row.full_name,
          row.died_date,
          mock.memorials.filter((item) => item !== row),
        );
      return json(row);
    }
    if (url.pathname === '/rest/v1/rpc/set_memorial_resting' && method === 'POST') {
      const args = body as { memorial_id: string; resting: boolean };
      const row = mock.memorials.find((item) => item.id === args.memorial_id);
      if (!row || !mock.signedIn || row.owner_id !== TEST_USER_ID)
        return json(
          { code: 'P0002', message: 'Memorial not found', hint: null, details: null },
          404,
        );
      if (args.resting && row.status === 'published') row.status = 'hidden';
      else if (!args.resting && row.status === 'hidden') row.status = 'published';
      else if (row.status !== (args.resting ? 'hidden' : 'published'))
        return json(
          {
            code: '22023',
            message: 'Only shared gardens can rest',
            hint: 'not_shared',
            details: null,
          },
          400,
        );
      return json(row.status);
    }
    if (url.pathname === '/rest/v1/rpc/delete_resting_garden' && method === 'POST') {
      const args = body as { memorial_id: string; confirm_name: string };
      const row = mock.memorials.find((item) => item.id === args.memorial_id);
      if (!row || !mock.signedIn || row.owner_id !== TEST_USER_ID)
        return json(
          { code: 'P0002', message: 'Memorial not found', hint: null, details: null },
          404,
        );
      if (row.status !== 'hidden')
        return json(
          {
            code: '22023',
            message: 'Only resting gardens can be deleted',
            hint: 'not_resting',
            details: null,
          },
          400,
        );
      if (args.confirm_name.trim() !== row.full_name)
        return json(
          {
            code: '22023',
            message: 'The name does not match',
            hint: 'name_mismatch',
            details: null,
          },
          400,
        );
      row.status = 'deleted';
      row.deleted_at = new Date().toISOString();
      return json(new Date(Date.now() + 30 * 86_400_000).toISOString());
    }
    if (url.pathname === '/rest/v1/rpc/restore_deleted_garden' && method === 'POST') {
      const row = mock.memorials.find(
        (item) => item.id === (body as { memorial_id: string }).memorial_id,
      );
      if (!row || !mock.signedIn || row.owner_id !== TEST_USER_ID || row.status !== 'deleted')
        return json(
          { code: 'P0002', message: 'Memorial not found', hint: null, details: null },
          404,
        );
      row.status = 'hidden';
      row.deleted_at = null;
      return json('hidden');
    }
    if (url.pathname === '/rest/v1/rpc/memorial_is_resting' && method === 'POST') {
      const slug = (body as { slug: string }).slug;
      return json(mock.memorials.some((row) => row.slug === slug && row.status === 'hidden'));
    }
    if (url.pathname === '/rest/v1/rpc/publish_memorial' && method === 'POST') {
      if (!mock.isAdmin) {
        return json(
          {
            code: '42501',
            message: 'Sharing is not open yet',
            hint: 'sharing_closed',
            details: null,
          },
          403,
        );
      }
      const row = mock.memorials.find(
        (item) => item.id === (body as { memorial_id: string }).memorial_id,
      );
      if (!row)
        return json(
          { code: 'P0002', message: 'Memorial not found', hint: null, details: null },
          404,
        );
      row.status = 'published';
      return json(row.slug);
    }
    if (url.pathname === '/rest/v1/memorial_photos' && method === 'GET') {
      const memorialId = url.searchParams.get('memorial_id')?.replace(/^eq\./, '');
      const owned = (id: string) =>
        mock.signedIn &&
        mock.memorials.some((row) => row.id === id && row.owner_id === TEST_USER_ID);
      const published = (id: string) =>
        mock.memorials.some((row) => row.id === id && row.status === 'published');
      return json(
        mock.photos.filter(
          (photo) =>
            (!memorialId || photo.memorial_id === memorialId) &&
            (owned(photo.memorial_id) ||
              (photo.status === 'visible' && published(photo.memorial_id))),
        ),
      );
    }
    if (url.pathname === '/rest/v1/voice_memos' && method === 'GET') {
      const memorialId = url.searchParams.get('memorial_id')?.replace(/^eq\./, '');
      const owned = (id: string) =>
        mock.signedIn &&
        mock.memorials.some((row) => row.id === id && row.owner_id === TEST_USER_ID);
      const published = (id: string) =>
        mock.memorials.some((row) => row.id === id && row.status === 'published');
      return json(
        mock.memos.filter(
          (memo) =>
            (!memorialId || memo.memorial_id === memorialId) &&
            (owned(memo.memorial_id) ||
              (mock.signedIn && memo.author_id === TEST_USER_ID) ||
              (memo.status === 'visible' && published(memo.memorial_id))),
        ),
      );
    }
    if (url.pathname === '/rest/v1/rpc/set_memo_hidden' && method === 'POST') {
      const { memo, hidden } = body as { memo: string; hidden: boolean };
      const row = mock.memos.find((item) => item.id === memo);
      if (row) row.status = hidden ? 'hidden_by_owner' : 'visible';
      return route.fulfill({ status: 204, headers });
    }
    if (url.pathname === '/rest/v1/rpc/set_photo_hidden' && method === 'POST') {
      const { photo, hidden } = body as { photo: string; hidden: boolean };
      const row = mock.photos.find((item) => item.id === photo);
      if (row) row.status = hidden ? 'hidden' : 'visible';
      return route.fulfill({ status: 204, headers });
    }
    if (url.pathname === '/rest/v1/rpc/submit_support_request' && method === 'POST') {
      if (!mock.signedIn && !mock.visitor)
        return json({ code: '42501', message: 'Not signed in', hint: null, details: null }, 401);
      if (mock.supportFailNext) {
        const hint = mock.supportFailNext;
        delete mock.supportFailNext;
        return json({ code: 'P0001', message: 'Too many messages', hint, details: null }, 400);
      }
      return json('00000000-0000-0000-0000-00000000c0de');
    }
    if (url.pathname === '/rest/v1/rpc/delete_my_account' && method === 'POST') {
      if (!mock.signedIn)
        return json({ code: '42501', message: 'Not signed in', hint: null, details: null }, 401);
      if (mock.isAdmin)
        return json(
          {
            code: '42501',
            message: 'Admins remove their admin role first',
            hint: 'admin',
            details: null,
          },
          403,
        );
      mock.memorials = mock.memorials
        .filter((item) => !(item.owner_id === TEST_USER_ID && item.status === 'draft'))
        .map((item) => (item.owner_id === TEST_USER_ID ? { ...item, owner_id: null } : item));
      mock.notes = mock.notes.filter((note) => note.author_id !== TEST_USER_ID);
      mock.signedIn = false;
      return route.fulfill({ status: 204, headers });
    }
    if (url.pathname === '/rest/v1/rpc/delete_draft' && method === 'POST') {
      const index = mock.memorials.findIndex(
        (item) =>
          item.id === (body as { memorial_id: string }).memorial_id &&
          item.owner_id === TEST_USER_ID &&
          mock.signedIn,
      );
      if (index < 0)
        return json(
          { code: 'P0002', message: 'Memorial not found', hint: null, details: null },
          404,
        );
      if (mock.memorials[index]!.status !== 'draft')
        return json(
          {
            code: '42501',
            message: 'Only drafts can be deleted',
            hint: 'not_a_draft',
            details: null,
          },
          403,
        );
      mock.memorials.splice(index, 1);
      return route.fulfill({ status: 204, headers });
    }
    const viewerId = mock.signedIn ? TEST_USER_ID : mock.visitor ? TEST_VISITOR_ID : null;
    const eqParam = (key: string) => url.searchParams.get(key)?.replace(/^eq\./, '');
    if (url.pathname === '/rest/v1/notes' && method === 'GET') {
      const memorialId = eqParam('memorial_id');
      const rows = mock.notes
        .filter((note) => note.memorial_id === memorialId && note.status !== 'removed')
        .filter((note) => {
          const memorial = mock.memorials.find((row) => row.id === note.memorial_id);
          const owner = Boolean(viewerId && memorial?.owner_id === viewerId);
          return (
            owner ||
            note.author_id === viewerId ||
            (note.status === 'visible' && memorial?.status === 'published')
          );
        })
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
      return json(rows);
    }
    if (url.pathname === '/rest/v1/notes' && method === 'POST') {
      if (!mock.signedIn) {
        return json({ code: '42501', message: 'Not allowed', hint: null, details: null }, 403);
      }
      if (mock.noteFailNext) {
        const hint = mock.noteFailNext;
        delete mock.noteFailNext;
        return json({ code: 'P0001', message: 'Limit', hint, details: null }, 400);
      }
      const input = body as Pick<NoteRow, 'memorial_id' | 'author_id' | 'body'>;
      const row = noteRow({ ...input, created_at: new Date().toISOString() });
      mock.notes.push(row);
      return json(row, 201);
    }
    if (url.pathname === '/rest/v1/notes' && (method === 'PATCH' || method === 'DELETE')) {
      const note = mock.notes.find((row) => row.id === eqParam('id'));
      if (!note || note.author_id !== viewerId || !mock.signedIn) {
        return json({ code: 'PGRST116', message: 'No rows', hint: null, details: null }, 406);
      }
      if (method === 'DELETE') {
        mock.notes = mock.notes.filter((row) => row !== note);
        return route.fulfill({ status: 204, headers });
      }
      note.body = (body as { body: string }).body;
      note.edited_at = new Date().toISOString();
      return json(note);
    }
    if (url.pathname === '/rest/v1/rpc/set_note_hidden' && method === 'POST') {
      const input = body as { note_id: string; hidden: boolean };
      const note = mock.notes.find((row) => row.id === input.note_id);
      const memorial = mock.memorials.find((row) => row.id === note?.memorial_id);
      if (!note || !mock.signedIn || memorial?.owner_id !== TEST_USER_ID) {
        return json({ code: 'P0002', message: 'Note not found', hint: null, details: null }, 404);
      }
      note.status = input.hidden ? 'hidden_by_owner' : 'visible';
      return json(note.status);
    }
    if (url.pathname === '/rest/v1/rpc/public_display_names' && method === 'POST') {
      const ids = (body as { user_ids: string[] }).user_ids;
      const names: Record<string, string> = {
        ...mock.displayNames,
        [TEST_USER_ID]: mock.profile.display_name,
      };
      return json(ids.filter((id) => names[id]).map((id) => ({ id, display_name: names[id] })));
    }
    const stoneRows = () => [
      { dirty_since: mock.stone.dirtySince, cleaned_today: mock.stone.cleanedToday },
    ];
    if (url.pathname === '/rest/v1/rpc/stone_state' && method === 'POST') return json(stoneRows());
    if (url.pathname === '/rest/v1/rpc/clean_stone' && method === 'POST') {
      if (!mock.signedIn && !mock.visitor) {
        return json({ code: '42501', message: 'Not signed in', hint: null, details: null }, 401);
      }
      if (mock.stone.cleanedToday || mock.stone.failNext === 'daily_limit') {
        delete mock.stone.failNext;
        return json(
          {
            code: 'P0001',
            message: 'Already cleaned this stone today',
            hint: 'stone_daily_limit',
            details: null,
          },
          400,
        );
      }
      mock.stone = { dirtySince: new Date().toISOString(), cleanedToday: true };
      return json(stoneRows());
    }
    const incenseRows = () => [
      {
        lit_count: mock.incense.lit,
        lit_until: mock.incense.lit > 0 ? new Date(Date.now() + 86_400_000).toISOString() : null,
        lit_today: mock.incense.litToday,
      },
    ];
    if (url.pathname === '/rest/v1/rpc/incense_state' && method === 'POST')
      return json(incenseRows());
    if (url.pathname === '/rest/v1/rpc/light_incense' && method === 'POST') {
      if (!mock.signedIn && !mock.visitor) {
        return json({ code: '42501', message: 'Not signed in', hint: null, details: null }, 401);
      }
      if (mock.incense.litToday || mock.incense.failNext === 'daily_limit') {
        delete mock.incense.failNext;
        return json(
          {
            code: 'P0001',
            message: 'Already lit incense here today',
            hint: 'incense_daily_limit',
            details: null,
          },
          400,
        );
      }
      mock.incense.lit = Math.min(3, mock.incense.lit + 1);
      mock.incense.litToday = true;
      return json(incenseRows());
    }
    const flowerCredits = (): FlowerCreditRow[] => {
      mock.flowers.credits ??= mock.flowers.types.map((type, index) => ({
        stem: index + 1,
        flower_id: `flower-${index + 1}`,
        flower_type: type,
        giver_name: null,
        placed_at: new Date(Date.UTC(2026, 10, 3, 12)).toISOString(),
        message: null,
        message_hidden: false,
        mine: false,
      }));
      return mock.flowers.credits;
    };
    const flowerRows = () => [
      {
        flower_types: mock.flowers.types,
        bloom_until:
          mock.flowers.types.length > 0
            ? new Date(Date.now() + 14 * 86_400_000).toISOString()
            : null,
        placed_today: mock.flowers.placedToday,
      },
    ];
    if (url.pathname === '/rest/v1/rpc/flower_state' && method === 'POST')
      return json(flowerRows());
    if (url.pathname === '/rest/v1/rpc/place_flower' && method === 'POST') {
      if (!mock.signedIn && !mock.visitor) {
        return json({ code: '42501', message: 'Not signed in', hint: null, details: null }, 401);
      }
      if (mock.flowers.placedToday || mock.flowers.failNext === 'daily_limit') {
        delete mock.flowers.failNext;
        return json(
          {
            code: 'P0001',
            message: 'Already placed a flower here today',
            hint: 'flower_daily_limit',
            details: null,
          },
          400,
        );
      }
      const input = request.postDataJSON() as { chosen_type?: string; note?: string };
      if (input.note && !mock.signedIn) {
        return json(
          {
            code: '42501',
            message: 'Sign in to add a message',
            hint: 'flower_message_needs_account',
            details: null,
          },
          403,
        );
      }
      const chosen = String(input.chosen_type);
      const credits = flowerCredits();
      {
        mock.flowers.types = [...mock.flowers.types, chosen].slice(-15);
        credits.push({
          stem: credits.length + 1,
          flower_id: `flower-${credits.length + 1}`,
          flower_type: chosen,
          giver_name: mock.signedIn ? mock.profile.display_name : null,
          placed_at: new Date().toISOString(),
          message: input.note ?? null,
          message_hidden: false,
          mine: true,
        });
      }
      mock.flowers.credits = credits;
      mock.flowers.placedToday = true;
      mock.flowers.lastPlacedAt = Date.now();
      return json(flowerRows());
    }
    if (url.pathname.startsWith('/rest/v1/rpc/admin_') && (!mock.signedIn || !mock.isAdmin))
      return json({ code: '42501', message: 'Admins only', hint: null, details: null }, 403);
    if (url.pathname === '/rest/v1/rpc/admin_report_queue' && method === 'POST')
      return json(mock.reportQueue);
    if (url.pathname === '/rest/v1/rpc/admin_storage' && method === 'POST')
      return json([mock.storage]);
    if (url.pathname === '/rest/v1/rpc/admin_media_report_queue' && method === 'POST')
      return json(mock.mediaReportQueue);
    if (url.pathname === '/rest/v1/rpc/admin_memorial_report_queue' && method === 'POST')
      return json(mock.memorialReportQueue);
    if (url.pathname === '/rest/v1/rpc/admin_name_report_queue' && method === 'POST')
      return json(mock.nameReportQueue);
    if (
      (url.pathname === '/rest/v1/rpc/admin_resolve_memorial_reports' ||
        url.pathname === '/rest/v1/rpc/admin_resolve_name_reports') &&
      method === 'POST'
    ) {
      const input = body as { target: string; decision: string; reason: string };
      const rpc = url.pathname.slice('/rest/v1/rpc/'.length);
      mock.otherDecisions.push({ rpc, ...input });
      if (rpc === 'admin_resolve_memorial_reports')
        mock.memorialReportQueue = mock.memorialReportQueue.filter(
          (row) => row['memorial_id'] !== input.target,
        );
      else
        mock.nameReportQueue = mock.nameReportQueue.filter(
          (row) => row['profile_id'] !== input.target,
        );
      return json(1);
    }
    if (url.pathname === '/rest/v1/rpc/admin_resolve_media_reports' && method === 'POST') {
      const input = body as { kind: string; target: string; decision: string; reason: string };
      mock.mediaDecisions.push(input);
      mock.mediaReportQueue = mock.mediaReportQueue.filter(
        (row) => row['target_id'] !== input.target,
      );
      return json(1);
    }
    if (url.pathname === '/rest/v1/rpc/admin_set_storage_cap' && method === 'POST') {
      const input = body as { cap_gb: number; reason: string };
      mock.storageCaps.push(input);
      mock.storage.cap_bytes = Math.round(input.cap_gb * 1_000_000_000);
      return route.fulfill({ status: 204, headers });
    }
    if (url.pathname === '/rest/v1/rpc/admin_resolve_note_reports' && method === 'POST') {
      const input = request.postDataJSON() as {
        target_note: string;
        decision: string;
        reason: string;
      };
      const row = mock.reportQueue.find((item) => item.note_id === input.target_note);
      if (!row)
        return json({ code: 'P0002', message: 'Note not found', hint: null, details: null }, 404);
      mock.reportQueue = mock.reportQueue.filter((item) => item !== row);
      mock.adminActions.push({
        note: input.target_note,
        decision: input.decision,
        reason: input.reason,
      });
      return json(row.report_count);
    }
    if (url.pathname === '/rest/v1/rpc/report_content' && method === 'POST') {
      const input = request.postDataJSON() as {
        target_type: string;
        target_id: string;
        reason: string;
        details?: string;
      };
      const fail = (status: number, message: string, hint: string | null, code = 'P0001') =>
        json({ code, message, hint, details: null }, status);
      if (!mock.signedIn) return fail(403, 'Sign in to report', 'report_needs_account', '42501');
      if (mock.reportFailNext) {
        delete mock.reportFailNext;
        return fail(400, 'Report limit reached', 'report_rate_limit');
      }
      if (mock.reports.some((report) => report.target_id === input.target_id))
        return fail(400, 'Already reported', 'already_reported');
      mock.reports.push({
        target_type: input.target_type,
        target_id: input.target_id,
        reason: input.reason,
        details: input.details ?? null,
      });
      return json(`report-${mock.reports.length}`);
    }
    if (url.pathname === '/rest/v1/rpc/undo_flower' && method === 'POST') {
      const credits = flowerCredits();
      const last = credits[credits.length - 1];
      if (
        !last?.mine ||
        !mock.flowers.lastPlacedAt ||
        Date.now() - mock.flowers.lastPlacedAt > 120_000
      )
        return json(
          { code: 'P0002', message: 'Nothing to undo', hint: 'flower_undo_expired', details: null },
          404,
        );
      credits.pop();
      mock.flowers.credits = credits;
      mock.flowers.types = mock.flowers.types.slice(0, -1);
      mock.flowers.placedToday = false;
      delete mock.flowers.lastPlacedAt;
      return json(flowerRows());
    }
    if (url.pathname === '/rest/v1/rpc/flower_credits' && method === 'POST')
      return json(flowerCredits());
    if (url.pathname === '/rest/v1/rpc/set_flower_message_hidden' && method === 'POST') {
      const input = request.postDataJSON() as { target_flower: string; hidden: boolean };
      const credit = flowerCredits().find((row) => row.flower_id === input.target_flower);
      if (!credit)
        return json({ code: 'P0002', message: 'Flower not found', hint: null, details: null }, 404);
      credit.message_hidden = input.hidden;
      return json(input.hidden);
    }
    const candleRows = () => [
      {
        lit_count: mock.candles.lit,
        lit_until:
          mock.candles.lit > 0 ? new Date(Date.now() + 3 * 86_400_000).toISOString() : null,
        lit_today: mock.candles.litToday,
      },
    ];
    if (url.pathname === '/rest/v1/rpc/candle_state' && method === 'POST')
      return json(candleRows());
    if (url.pathname === '/rest/v1/rpc/light_candle' && method === 'POST') {
      if (!mock.signedIn && !mock.visitor) {
        return json({ code: '42501', message: 'Not signed in', hint: null, details: null }, 401);
      }
      if (mock.candles.litToday || mock.candles.failNext === 'daily_limit') {
        delete mock.candles.failNext;
        return json(
          {
            code: 'P0001',
            message: 'Already lit a candle here today',
            hint: 'candle_daily_limit',
            details: null,
          },
          400,
        );
      }
      mock.candles.lit = Math.min(9, mock.candles.lit + 1);
      mock.candles.litToday = true;
      return json(candleRows());
    }
    if (url.pathname === '/auth/v1/signup' && method === 'POST' && !mock.signedIn) {
      mock.visitor = true;
      return json(fakeSession(true));
    }
    if (url.pathname === '/auth/v1/logout' && method === 'POST') {
      return route.fulfill({ status: 204, headers });
    }
    if (url.pathname === '/auth/v1/user/identities/authorize' && method === 'GET') {
      const authorize = new URL(`${SUPABASE_URL}/auth/v1/authorize`);
      authorize.searchParams.set('provider', url.searchParams.get('provider') ?? '');
      authorize.searchParams.set('redirect_to', url.searchParams.get('redirect_to') ?? '');
      authorize.searchParams.set('link', '1');
      return json({ url: authorize.toString() });
    }
    if (url.pathname === '/auth/v1/authorize' && method === 'GET') {
      return route.fulfill({
        status: 200,
        headers: { 'content-type': 'text/html' },
        body: '<!doctype html><title>Google sign-in</title><h1>Google sign-in</h1>',
      });
    }

    mock.unexpected.push(`${method} ${url.pathname}${url.search}`);
    return json({ message: 'Unexpected request in test' }, 500);
  });

  return mock;
}

export const test = base.extend<{ supabase: SupabaseMock }>({
  supabase: [
    async ({ page }, use) => {
      const mock = await installSupabaseMock(page);
      await use(mock);
      expect(mock.unexpected, 'requests to Supabase that no test expected').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
