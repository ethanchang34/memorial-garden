import { shareCheckoutRequest, type ShareCheckoutError } from '@memorial-garden/shared';

export type ShareEnv = {
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  SUPABASE_SECRET_KEY?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
};

export type StripeMode = 'test' | 'live';

export const SHARE_PRICES: Record<StripeMode, string | null> = {
  test: 'price_1UnZG6HDWMCJtM0RFiRn59fV',
  live: null,
};

export function stripeMode(key: string | undefined): StripeMode | null {
  const match = /^(?:sk|rk)_(test|live)_[A-Za-z0-9]+$/.exec(key ?? '');
  return match ? (match[1] as StripeMode) : null;
}

export type ServiceRpc = (name: string, args: Record<string, unknown>) => Promise<Response>;

export type ShareEvent = {
  id: string;
  type: string;
  livemode: boolean;
  data: { object: Record<string, unknown> };
};

export type EventOutcome = { status: number; result: string };

function text(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function cents(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : null;
}

function idOf(value: unknown): string | null {
  if (typeof value === 'string') return text(value);
  if (value && typeof value === 'object') return text((value as { id?: unknown }).id);
  return null;
}

async function call(rpc: ServiceRpc, name: string, args: Record<string, unknown>) {
  const response = await rpc(name, args);
  if (!response.ok) return { status: 500, result: `rpc_failed_${response.status}` };
  const result = (await response.json()) as unknown;
  return { status: 200, result: typeof result === 'string' ? result : 'ok' };
}

export async function handleShareEvent(
  event: ShareEvent,
  mode: StripeMode,
  rpc: ServiceRpc,
): Promise<EventOutcome> {
  if (event.livemode !== (mode === 'live')) return { status: 200, result: 'wrong_mode' };
  const object = event.data.object;

  if (
    event.type === 'checkout.session.completed' ||
    event.type === 'checkout.session.async_payment_succeeded'
  ) {
    const metadata = (object['metadata'] ?? {}) as Record<string, unknown>;
    if (metadata['kind'] !== 'memorial_share') return { status: 200, result: 'not_ours' };
    if (object['payment_status'] !== 'paid') return { status: 200, result: 'not_paid' };
    const session = text(object['id']);
    const memorial = text(metadata['memorial_id']);
    const payer = text(metadata['user_id']);
    const amount = cents(object['amount_total']);
    const currency = text(object['currency']);
    if (!session || !memorial || !payer || amount === null || !currency)
      return { status: 200, result: 'incomplete' };
    return call(rpc, 'record_share_payment', {
      event_id: event.id,
      session_id: session,
      payment_intent: idOf(object['payment_intent']),
      memorial_id: memorial,
      payer_id: payer,
      amount_cents: amount,
      currency,
      livemode: event.livemode,
    });
  }

  if (event.type === 'charge.refunded') {
    const charge = text(object['id']);
    const intent = idOf(object['payment_intent']);
    const refunded = cents(object['amount_refunded']);
    const currency = text(object['currency']);
    if (!charge || !intent || refunded === null || !currency)
      return { status: 200, result: 'incomplete' };
    return call(rpc, 'record_share_refund', {
      event_id: event.id,
      charge_id: charge,
      payment_intent: intent,
      refunded_cents: refunded,
      currency,
      livemode: event.livemode,
    });
  }

  if (event.type === 'charge.dispute.created') {
    const dispute = text(object['id']);
    const intent = idOf(object['payment_intent']);
    const amount = cents(object['amount']);
    const currency = text(object['currency']);
    if (!dispute || !intent || amount === null || !currency)
      return { status: 200, result: 'incomplete' };
    return call(rpc, 'record_share_dispute', {
      event_id: event.id,
      dispute_id: dispute,
      payment_intent: intent,
      amount_cents: amount,
      currency,
      livemode: event.livemode,
    });
  }

  return { status: 200, result: 'ignored' };
}

export type UserRpc = (name: string, args: Record<string, unknown>) => Promise<Response>;

export type CheckoutDeps = {
  userRpc: UserRpc | null;
  createSession:
    | ((input: {
        price: string;
        memorialId: string;
        userId: string;
        successUrl: string;
        cancelUrl: string;
      }) => Promise<string | null>)
    | null;
  mode: StripeMode | null;
  origin: string;
};

export type CheckoutOutcome = {
  status: number;
  body: { url: string } | { error: ShareCheckoutError };
};

function failure(status: number, error: ShareCheckoutError): CheckoutOutcome {
  return { status, body: { error } };
}

export async function startShareCheckout(
  body: unknown,
  deps: CheckoutDeps,
): Promise<CheckoutOutcome> {
  const parsed = shareCheckoutRequest.safeParse(body);
  if (!parsed.success) return failure(400, 'invalid');
  if (!deps.userRpc) return failure(401, 'needs_account');

  const response = await deps.userRpc('begin_share_checkout', {
    memorial_id: parsed.data.memorialId,
  });
  if (!response.ok) {
    const problem = (await response.json().catch(() => ({}))) as { code?: string; hint?: string };
    if (problem.hint === 'not_a_draft') return failure(409, 'not_a_draft');
    if (problem.code === 'P0002') return failure(404, 'not_found');
    if (problem.code === '42501' || response.status === 401) return failure(401, 'needs_account');
    return failure(502, 'unavailable');
  }
  const rows = (await response.json()) as {
    slug?: string;
    owner_id?: string;
    is_admin?: boolean;
  }[];
  const row = rows[0];
  if (!row?.slug || !row.owner_id) return failure(404, 'not_found');

  const price = deps.mode ? SHARE_PRICES[deps.mode] : null;
  if (!deps.mode || !price || !deps.createSession) return failure(403, 'sharing_closed');
  if (deps.mode === 'test' && row.is_admin !== true) return failure(403, 'sharing_closed');

  const garden = `${deps.origin}/m/${encodeURIComponent(row.slug)}`;
  try {
    const url = await deps.createSession({
      price,
      memorialId: parsed.data.memorialId,
      userId: row.owner_id,
      successUrl: `${garden}?shared=paid`,
      cancelUrl: garden,
    });
    return url ? { status: 200, body: { url } } : failure(502, 'unavailable');
  } catch {
    return failure(502, 'unavailable');
  }
}
