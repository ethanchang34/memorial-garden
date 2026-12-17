import Stripe from 'stripe';
import { describe, expect, it, vi } from 'vitest';
import { verifyStripeEvent } from './adapters/stripe';
import { serviceRpc } from './adapters/supabaseService';
import {
  handleShareEvent,
  SHARE_PRICES,
  startShareCheckout,
  stripeMode,
  type ShareEvent,
  type UserRpc,
} from './share';

const MEMORIAL = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
const OWNER = '00000000-0000-4000-8000-0000000000a1';

function reply(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

function owner(isAdmin: boolean): UserRpc {
  return async () => reply([{ slug: 'rosa-martinez-2024', owner_id: OWNER, is_admin: isAdmin }]);
}

function event(type: string, object: Record<string, unknown>, livemode = false): ShareEvent {
  return { id: 'evt_1', type, livemode, data: { object } };
}

const paidSession = {
  id: 'cs_1',
  payment_status: 'paid',
  payment_intent: 'pi_1',
  amount_total: 2000,
  currency: 'usd',
  metadata: { kind: 'memorial_share', memorial_id: MEMORIAL, user_id: OWNER },
};

describe('stripeMode', () => {
  it('reads the mode from the key prefix', () => {
    expect(stripeMode('rk_test_abc123')).toBe('test');
    expect(stripeMode('sk_live_abc123')).toBe('live');
    expect(stripeMode('pk_test_abc123')).toBeNull();
    expect(stripeMode(undefined)).toBeNull();
    expect(stripeMode('')).toBeNull();
  });
});

describe('startShareCheckout', () => {
  const deps = {
    origin: 'https://example.pages.dev',
    mode: 'test' as const,
  };

  it('rejects a malformed body before calling anything', async () => {
    const userRpc = vi.fn(owner(true));
    const outcome = await startShareCheckout(
      { memorialId: 'x' },
      {
        ...deps,
        userRpc,
        createSession: vi.fn(),
      },
    );
    expect(outcome).toEqual({ status: 400, body: { error: 'invalid' } });
    expect(userRpc).not.toHaveBeenCalled();
  });

  it('needs a signed-in user', async () => {
    const outcome = await startShareCheckout(
      { memorialId: MEMORIAL },
      {
        ...deps,
        userRpc: null,
        createSession: vi.fn(),
      },
    );
    expect(outcome.status).toBe(401);
  });

  it('maps database refusals to error codes', async () => {
    const cases: [unknown, number, string][] = [
      [{ code: '22023', hint: 'not_a_draft' }, 409, 'not_a_draft'],
      [{ code: 'P0002' }, 404, 'not_found'],
      [{ code: '42501' }, 401, 'needs_account'],
      [{ code: 'XX000' }, 502, 'unavailable'],
    ];
    for (const [problem, status, error] of cases) {
      const outcome = await startShareCheckout(
        { memorialId: MEMORIAL },
        {
          ...deps,
          userRpc: async () => reply(problem, 400),
          createSession: vi.fn(),
        },
      );
      expect(outcome).toEqual({ status, body: { error } });
    }
  });

  it('stays closed when Stripe is not set up', async () => {
    const outcome = await startShareCheckout(
      { memorialId: MEMORIAL },
      {
        ...deps,
        mode: null,
        userRpc: owner(true),
        createSession: null,
      },
    );
    expect(outcome).toEqual({ status: 403, body: { error: 'sharing_closed' } });
  });

  it('only lets admins pay in test mode', async () => {
    const createSession = vi.fn();
    const outcome = await startShareCheckout(
      { memorialId: MEMORIAL },
      {
        ...deps,
        userRpc: owner(false),
        createSession,
      },
    );
    expect(outcome).toEqual({ status: 403, body: { error: 'sharing_closed' } });
    expect(createSession).not.toHaveBeenCalled();
  });

  it('stays closed in live mode until a live price exists', async () => {
    expect(SHARE_PRICES.live).toBeNull();
    const outcome = await startShareCheckout(
      { memorialId: MEMORIAL },
      {
        ...deps,
        mode: 'live',
        userRpc: owner(false),
        createSession: vi.fn(),
      },
    );
    expect(outcome.status).toBe(403);
  });

  it('creates a session for the owner, using the user from the database', async () => {
    const createSession = vi.fn(async () => 'https://checkout.stripe.com/c/pay/cs_1');
    const outcome = await startShareCheckout(
      { memorialId: MEMORIAL },
      {
        ...deps,
        userRpc: owner(true),
        createSession,
      },
    );
    expect(outcome).toEqual({
      status: 200,
      body: { url: 'https://checkout.stripe.com/c/pay/cs_1' },
    });
    expect(createSession).toHaveBeenCalledWith({
      price: SHARE_PRICES.test,
      memorialId: MEMORIAL,
      userId: OWNER,
      successUrl: 'https://example.pages.dev/m/rosa-martinez-2024?shared=paid',
      cancelUrl: 'https://example.pages.dev/m/rosa-martinez-2024',
    });
  });

  it('reports a Stripe failure without details', async () => {
    const outcome = await startShareCheckout(
      { memorialId: MEMORIAL },
      {
        ...deps,
        userRpc: owner(true),
        createSession: async () => {
          throw new Error('boom');
        },
      },
    );
    expect(outcome).toEqual({ status: 502, body: { error: 'unavailable' } });
  });
});

describe('handleShareEvent', () => {
  it('records a paid share and passes the right fields', async () => {
    const rpc = vi.fn(async () => reply('published'));
    const outcome = await handleShareEvent(
      event('checkout.session.completed', paidSession),
      'test',
      rpc,
    );
    expect(outcome).toEqual({ status: 200, result: 'published' });
    expect(rpc).toHaveBeenCalledWith('record_share_payment', {
      event_id: 'evt_1',
      session_id: 'cs_1',
      payment_intent: 'pi_1',
      memorial_id: MEMORIAL,
      payer_id: OWNER,
      amount_cents: 2000,
      currency: 'usd',
      livemode: false,
    });
  });

  it('ignores events from the other mode', async () => {
    const rpc = vi.fn();
    const outcome = await handleShareEvent(
      event('checkout.session.completed', paidSession, true),
      'test',
      rpc,
    );
    expect(outcome.result).toBe('wrong_mode');
    expect(rpc).not.toHaveBeenCalled();
  });

  it('ignores unpaid and foreign sessions', async () => {
    const rpc = vi.fn();
    await handleShareEvent(
      event('checkout.session.completed', { ...paidSession, payment_status: 'unpaid' }),
      'test',
      rpc,
    );
    await handleShareEvent(
      event('checkout.session.completed', { ...paidSession, metadata: {} }),
      'test',
      rpc,
    );
    expect(rpc).not.toHaveBeenCalled();
  });

  it('records refunds and chargebacks', async () => {
    const rpc = vi.fn(async () => reply('ok'));
    await handleShareEvent(
      event('charge.refunded', {
        id: 'ch_1',
        payment_intent: 'pi_1',
        amount_refunded: 2000,
        currency: 'usd',
      }),
      'test',
      rpc,
    );
    await handleShareEvent(
      event('charge.dispute.created', {
        id: 'dp_1',
        payment_intent: { id: 'pi_1' },
        amount: 2000,
        currency: 'usd',
      }),
      'test',
      rpc,
    );
    expect(rpc).toHaveBeenNthCalledWith(1, 'record_share_refund', {
      event_id: 'evt_1',
      charge_id: 'ch_1',
      payment_intent: 'pi_1',
      refunded_cents: 2000,
      currency: 'usd',
      livemode: false,
    });
    expect(rpc).toHaveBeenNthCalledWith(2, 'record_share_dispute', {
      event_id: 'evt_1',
      dispute_id: 'dp_1',
      payment_intent: 'pi_1',
      amount_cents: 2000,
      currency: 'usd',
      livemode: false,
    });
  });

  it('asks Stripe to retry when the database call fails', async () => {
    const outcome = await handleShareEvent(
      event('checkout.session.completed', paidSession),
      'test',
      async () => reply({ message: 'down' }, 503),
    );
    expect(outcome.status).toBe(500);
  });

  it('acknowledges events it does not handle', async () => {
    const rpc = vi.fn();
    const outcome = await handleShareEvent(event('customer.created', {}), 'test', rpc);
    expect(outcome).toEqual({ status: 200, result: 'ignored' });
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe('verifyStripeEvent', () => {
  const secret = 'whsec_test_secret';
  const payload = JSON.stringify(event('checkout.session.completed', paidSession));

  async function header(body: string, key = secret) {
    return new Stripe('sk_test_x').webhooks.generateTestHeaderStringAsync({
      payload: body,
      secret: key,
      cryptoProvider: Stripe.createSubtleCryptoProvider(),
    });
  }

  it('accepts an event signed with the endpoint secret', async () => {
    const verified = await verifyStripeEvent('sk_test_x', payload, await header(payload), secret);
    expect(verified?.id).toBe('evt_1');
  });

  it('rejects a wrong secret, a changed body, or a junk header', async () => {
    expect(
      await verifyStripeEvent('sk_test_x', payload, await header(payload, 'whsec_other'), secret),
    ).toBeNull();
    expect(
      await verifyStripeEvent(
        'sk_test_x',
        payload.replace('2000', '1'),
        await header(payload),
        secret,
      ),
    ).toBeNull();
    expect(await verifyStripeEvent('sk_test_x', payload, 't=1,v1=abc', secret)).toBeNull();
  });
});

describe('serviceRpc', () => {
  it('is unavailable without the server key', () => {
    expect(serviceRpc({ VITE_SUPABASE_URL: 'https://x.supabase.co' })).toBeNull();
  });

  it('calls the database with the server key', async () => {
    const fetcher = vi.fn(async () => reply('ok'));
    const rpc = serviceRpc(
      { VITE_SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SECRET_KEY: 'sb_secret_abc' },
      fetcher as unknown as typeof fetch,
    )!;
    await rpc('record_share_payment', { a: 1 });
    expect(fetcher).toHaveBeenCalledWith(
      new URL('https://x.supabase.co/rest/v1/rpc/record_share_payment'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ apikey: 'sb_secret_abc' }),
      }),
    );
  });
});
