import { SupportError, type SupportRepository } from '@/core/support';
import type { AppSupabaseClient } from './client';

export function createSupabaseSupport(client: AppSupabaseClient): SupportRepository {
  return {
    async submit(request) {
      const { error } = await client.rpc('submit_support_request', {
        email: request.email,
        category: request.category,
        subject: request.subject,
        message: request.message,
        memorial_link: request.memorialLink === '' ? null : request.memorialLink,
      });
      if (error)
        throw new SupportError(
          error.hint === 'support_rate_limit'
            ? 'rate_limit'
            : error.hint === 'support_invalid'
              ? 'invalid'
              : 'unknown',
        );
    },
  };
}
