import { stripeShareSessions } from '../../adapters/stripe';
import { bearerToken, json, supabaseRpc } from '../../media';
import { startShareCheckout, stripeMode, type ShareEnv } from '../../share';

export const onRequestPost: PagesFunction<ShareEnv> = async ({ request, env }) => {
  const token = bearerToken(request);
  const key = env.STRIPE_SECRET_KEY;
  const body = await request.json().catch(() => null);
  const outcome = await startShareCheckout(body, {
    userRpc: token ? supabaseRpc(env, token) : null,
    createSession: key ? stripeShareSessions(key) : null,
    mode: stripeMode(key),
    origin: new URL(request.url).origin,
  });
  return json(outcome.body, outcome.status);
};
