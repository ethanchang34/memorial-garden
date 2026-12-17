import { REPORT_REASONS, type ReportReason } from '@memorial-garden/shared';

export type ReportTarget = 'note' | 'photo' | 'voice_memo' | 'memorial' | 'profile';

export function reportReasons(target: ReportTarget): ReportReason[] {
  return REPORT_REASONS.filter((reason) => {
    if (reason === 'fake') return target === 'memorial';
    if (reason === 'not_about') return target !== 'memorial' && target !== 'profile';
    return true;
  });
}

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
