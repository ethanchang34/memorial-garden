import { verifyStripeEvent } from '../../adapters/stripe';
import { serviceRpc } from '../../adapters/supabaseService';
import { json } from '../../media';
import { handleShareEvent, stripeMode, type ShareEnv } from '../../share';

const MAX_BYTES = 64 * 1024;

export const onRequestPost: PagesFunction<ShareEnv> = async ({ request, env }) => {
  const key = env.STRIPE_SECRET_KEY;
  const secret = env.STRIPE_WEBHOOK_SECRET;
  const mode = stripeMode(key);
  const rpc = serviceRpc(env);
  if (!key || !secret || !mode || !rpc) return json({ error: 'unavailable' }, 503);

  const signature = request.headers.get('stripe-signature');
  if (!signature) return json({ error: 'invalid' }, 400);
  const payload = await request.text();
  if (payload.length > MAX_BYTES) return json({ error: 'invalid' }, 413);

  const event = await verifyStripeEvent(key, payload, signature, secret);
  if (!event) return json({ error: 'invalid' }, 400);

  const outcome = await handleShareEvent(event, mode, rpc);
  return json({ result: outcome.result }, outcome.status);
};
