const CLIENT_ID = '720227041626-2vslgepig0o4nop0khek812r5j5cf77r.apps.googleusercontent.com';

const ORIGINS = [
  'https://emberlygrove.com',
  'https://www.emberlygrove.com',
  'https://memorial-garden-2ub.pages.dev',
  'http://localhost:5173',
];

export function googleClientId(
  origin: string,
  extraOrigins: string | undefined = import.meta.env.VITE_GOOGLE_ORIGINS,
): string | null {
  const allowed = [...ORIGINS, ...(extraOrigins ?? '').split(',').filter(Boolean)];
  return allowed.includes(origin) ? CLIENT_ID : null;
}

export const GOOGLE_CLIENT_ID =
  typeof window === 'undefined' ? null : googleClientId(window.location.origin);
