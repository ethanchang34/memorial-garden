export const ADMIN_DECISIONS = ['dismiss', 'remove', 'remove_and_suspend'] as const;
export type AdminDecision = (typeof ADMIN_DECISIONS)[number];
export const ADMIN_REASON_MAX_LENGTH = 500;

export type ReportedNote = {
  noteId: string;
  body: string;
  noteStatus: string;
  noteCreatedAt: string;
  authorName: string | null;
  authorStatus: string | null;
  memorialSlug: string;
  memorialName: string;
  reportCount: number;
  reasons: string[];
  details: string[];
  firstReportedAt: string;
};

export class AdminError extends Error {
  constructor(readonly code: 'forbidden' | 'reason_required' | 'unknown') {
    super(code);
  }
}

export type ReportedMedia = {
  kind: 'photo' | 'voice_memo';
  id: string;
  status: string;
  caption: string | null;
  durationMs: number | null;
  createdAt: string;
  authorName: string | null;
  authorStatus: string | null;
  memorialSlug: string;
  memorialName: string;
  reportCount: number;
  reasons: string[];
  details: string[];
  firstReportedAt: string;
};

export type ReportedMemorial = {
  id: string;
  slug: string;
  name: string;
  epitaph: string | null;
  status: string;
  createdAt: string;
  ownerName: string | null;
  ownerStatus: string | null;
  reportCount: number;
  reasons: string[];
  details: string[];
  firstReportedAt: string;
};

export type ReportedName = {
  profileId: string;
  displayName: string;
  status: string;
  reportCount: number;
  reasons: string[];
  details: string[];
  firstReportedAt: string;
};

export type StorageUsage = {
  usedBytes: number;
  capBytes: number;
  warnBytes: number;
  photos: number;
  memos: number;
  trash: number;
};

export function storageGb(bytes: number): string {
  return (bytes / 1_000_000_000).toFixed(bytes < 10_000_000_000 ? 2 : 1);
}

export interface AdminRepository {
  storage(): Promise<StorageUsage>;
  setStorageCap(capGb: number, reason: string): Promise<void>;
  reportQueue(): Promise<ReportedNote[]>;
  mediaReportQueue(): Promise<ReportedMedia[]>;
  resolveMediaReports(
    kind: ReportedMedia['kind'],
    id: string,
    decision: AdminDecision,
    reason: string,
  ): Promise<number>;
  resolveNoteReports(noteId: string, decision: AdminDecision, reason: string): Promise<number>;
  memorialReportQueue(): Promise<ReportedMemorial[]>;
  resolveMemorialReports(id: string, decision: AdminDecision, reason: string): Promise<number>;
  nameReportQueue(): Promise<ReportedName[]>;
  resolveNameReports(profileId: string, decision: AdminDecision, reason: string): Promise<number>;
}
