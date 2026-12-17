import { describe, expect, it } from 'vitest';
import { shareCheckoutRequest } from './share';

describe('shareCheckoutRequest', () => {
  it('accepts a memorial id', () => {
    expect(
      shareCheckoutRequest.safeParse({ memorialId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f' })
        .success,
    ).toBe(true);
  });

  it('rejects anything else', () => {
    expect(shareCheckoutRequest.safeParse({ memorialId: 'nope' }).success).toBe(false);
    expect(
      shareCheckoutRequest.safeParse({
        memorialId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        amount: 1,
      }).success,
    ).toBe(false);
  });
});
