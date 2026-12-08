import { ReportError, type ReportErrorCode, type ReportRepository } from '@/core/reports';
import type { AppSupabaseClient } from './client';

const HINTS: Record<string, ReportErrorCode> = {
  already_reported: 'already_reported',
  report_rate_limit: 'rate_limit',
  report_needs_account: 'needs_account',
};

export function createSupabaseReports(client: AppSupabaseClient): ReportRepository {
  return {
    async report(target, targetId, reason, details) {
      const { error } = await client.rpc('report_content', {
        target_type: target,
        target_id: targetId,
        reason,
        ...(details ? { details } : {}),
      });
      if (error) throw new ReportError((error.hint && HINTS[error.hint]) || 'unknown');
    },
  };
}
