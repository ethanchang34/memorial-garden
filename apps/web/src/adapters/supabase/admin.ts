import { AdminError, type AdminRepository } from '@/core/admin';
import type { AppSupabaseClient } from './client';

function toError(error: { code?: string; hint?: string | null }): AdminError {
  if (error.code === '42501') return new AdminError('forbidden');
  if (error.hint === 'admin_reason_required') return new AdminError('reason_required');
  return new AdminError('unknown');
}

export function createSupabaseAdmin(client: AppSupabaseClient): AdminRepository {
  return {
    async reportQueue() {
      const { data, error } = await client.rpc('admin_report_queue');
      if (error) throw toError(error);
      return data.map((row) => ({
        noteId: row.note_id,
        body: row.note_body,
        noteStatus: row.note_status,
        noteCreatedAt: row.note_created_at,
        authorName: row.author_name,
        authorStatus: row.author_status,
        memorialSlug: row.memorial_slug,
        memorialName: row.memorial_name,
        reportCount: row.report_count,
        reasons: row.reasons,
        details: row.details,
        firstReportedAt: row.first_reported_at,
      }));
    },

    async mediaReportQueue() {
      const { data, error } = await client.rpc('admin_media_report_queue');
      if (error) throw toError(error);
      return data.map((row) => ({
        kind: row.target_type,
        id: row.target_id,
        status: row.status,
        caption: row.caption,
        durationMs: row.duration_ms,
        createdAt: row.created_at,
        authorName: row.author_name,
        authorStatus: row.author_status,
        memorialSlug: row.memorial_slug,
        memorialName: row.memorial_name,
        reportCount: row.report_count,
        reasons: row.reasons,
        details: row.details,
        firstReportedAt: row.first_reported_at,
      }));
    },

    async resolveMediaReports(kind, id, decision, reason) {
      const { data, error } = await client.rpc('admin_resolve_media_reports', {
        kind,
        target: id,
        decision,
        reason,
      });
      if (error) throw toError(error);
      return data;
    },

    async memorialReportQueue() {
      const { data, error } = await client.rpc('admin_memorial_report_queue');
      if (error) throw toError(error);
      return data.map((row) => ({
        id: row.memorial_id,
        slug: row.memorial_slug,
        name: row.memorial_name,
        epitaph: row.epitaph,
        status: row.status,
        createdAt: row.created_at,
        ownerName: row.owner_name,
        ownerStatus: row.owner_status,
        reportCount: row.report_count,
        reasons: row.reasons,
        details: row.details,
        firstReportedAt: row.first_reported_at,
      }));
    },

    async resolveMemorialReports(id, decision, reason) {
      const { data, error } = await client.rpc('admin_resolve_memorial_reports', {
        target: id,
        decision,
        reason,
      });
      if (error) throw toError(error);
      return data;
    },

    async nameReportQueue() {
      const { data, error } = await client.rpc('admin_name_report_queue');
      if (error) throw toError(error);
      return data.map((row) => ({
        profileId: row.profile_id,
        displayName: row.display_name,
        status: row.status,
        reportCount: row.report_count,
        reasons: row.reasons,
        details: row.details,
        firstReportedAt: row.first_reported_at,
      }));
    },

    async resolveNameReports(profileId, decision, reason) {
      const { data, error } = await client.rpc('admin_resolve_name_reports', {
        target: profileId,
        decision,
        reason,
      });
      if (error) throw toError(error);
      return data;
    },

    async storage() {
      const { data, error } = await client.rpc('admin_storage');
      if (error) throw toError(error);
      const row = data[0];
      if (!row) throw new AdminError('unknown');
      return {
        usedBytes: Number(row.used_bytes),
        capBytes: Number(row.cap_bytes),
        warnBytes: Number(row.warn_bytes),
        photos: Number(row.photos),
        memos: Number(row.memos),
        trash: Number(row.trash),
      };
    },

    async setStorageCap(capGb, reason) {
      const { error } = await client.rpc('admin_set_storage_cap', { cap_gb: capGb, reason });
      if (error) throw toError(error);
    },

    async resolveNoteReports(noteId, decision, reason) {
      const { data, error } = await client.rpc('admin_resolve_note_reports', {
        target_note: noteId,
        decision,
        reason,
      });
      if (error) throw toError(error);
      return data;
    },
  };
}
