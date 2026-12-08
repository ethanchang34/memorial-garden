import type { ReportReason } from '@memorial-garden/shared';

export type ReportTarget = 'note' | 'photo' | 'voice_memo';

export type ReportErrorCode = 'already_reported' | 'rate_limit' | 'needs_account' | 'unknown';

export class ReportError extends Error {
  constructor(readonly code: ReportErrorCode) {
    super(code);
  }
}

export interface ReportRepository {
  report(
    target: ReportTarget,
    targetId: string,
    reason: ReportReason,
    details: string | null,
  ): Promise<void>;
}
