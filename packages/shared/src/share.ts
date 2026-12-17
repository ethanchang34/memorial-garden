import { z } from 'zod';

export const shareCheckoutRequest = z.object({ memorialId: z.uuid() }).strict();
export type ShareCheckoutRequest = z.infer<typeof shareCheckoutRequest>;

export const SHARE_CHECKOUT_ERRORS = [
  'sharing_closed',
  'not_a_draft',
  'not_found',
  'needs_account',
  'unavailable',
  'invalid',
] as const;
export type ShareCheckoutError = (typeof SHARE_CHECKOUT_ERRORS)[number];
