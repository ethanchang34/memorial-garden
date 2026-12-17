import type { ServiceRpc, ShareEnv } from '../share';

export function serviceRpc(env: ShareEnv, fetcher: typeof fetch = fetch): ServiceRpc | null {
  const base = env.VITE_SUPABASE_URL;
  const key = env.SUPABASE_SECRET_KEY;
  if (!base || !key) return null;
  return (name, args) =>
    fetcher(new URL(`/rest/v1/rpc/${name}`, base), {
      method: 'POST',
      headers: {
        apikey: key,
        authorization: `Bearer ${key}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(args),
    });
}
