import Stripe from 'stripe';
import type { ShareEvent } from '../share';

export type ShareSessionInput = {
  price: string;
  memorialId: string;
  userId: string;
  successUrl: string;
  cancelUrl: string;
};

export type CreateShareSession = (input: ShareSessionInput) => Promise<string | null>;

function client(key: string): Stripe {
  return new Stripe(key, { httpClient: Stripe.createFetchHttpClient() });
}

export function stripeShareSessions(key: string): CreateShareSession {
  const stripe = client(key);
  return async (input) => {
    const metadata = {
      kind: 'memorial_share',
      memorial_id: input.memorialId,
      user_id: input.userId,
    };
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [{ price: input.price, quantity: 1 }],
      client_reference_id: input.memorialId,
      metadata,
      payment_intent_data: { metadata },
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
    });
    return session.url ?? null;
  };
}

export async function verifyStripeEvent(
  key: string,
  payload: string,
  signature: string,
  secret: string,
): Promise<ShareEvent | null> {
  try {
    const event = await client(key).webhooks.constructEventAsync(
      payload,
      signature,
      secret,
      undefined,
      Stripe.createSubtleCryptoProvider(),
    );
    return event as unknown as ShareEvent;
  } catch {
    return null;
  }
}
