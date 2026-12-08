import { execFileSync } from 'node:child_process';

const databaseUrl = process.env.SUPABASE_DB_URL;
const apiKey = process.env.RESEND_API_KEY;
const to = process.env.ALERT_EMAIL;
const site = (process.env.SITE_URL ?? '').replace(/\/$/, '');
const dryRun = process.env.ALERTS_DRY_RUN === '1';

if (!databaseUrl || !to || !site || (!dryRun && !apiKey)) {
  console.error('SUPABASE_DB_URL, ALERT_EMAIL, SITE_URL and RESEND_API_KEY must be set');
  process.exit(2);
}

function psql(sql, variables = {}) {
  const args = [databaseUrl, '-At', '-v', 'ON_ERROR_STOP=1'];
  for (const [name, value] of Object.entries(variables)) args.push('-v', `${name}=${value}`);
  return execFileSync('psql', args, { input: sql, encoding: 'utf8' }).trim();
}

const reports = JSON.parse(
  psql(`
    select coalesce(json_agg(r order by r.created_at), '[]') from (
      select r.id, r.reason, r.details, r.created_at,
             left(n.body, 300) as note, m.full_name as memorial, m.slug
      from public.reports r
      left join public.notes n on r.target_type = 'note' and n.id = r.target_id
      left join public.memorials m on m.id = n.memorial_id
      where r.alerted_at is null
      order by r.created_at
      limit 50
    ) r`),
);
const requests = JSON.parse(
  psql(`
    select coalesce(json_agg(s order by s.created_at), '[]') from (
      select id, email, category, subject, left(message, 2000) as message, memorial_link, created_at
      from public.support_requests
      where alerted_at is null
      order by created_at
      limit 50
    ) s`),
);

const [used, cap, warn, alerted] = psql(`
  select public.storage_used_bytes(),
         (select value from public.app_settings where key = 'storage_cap_bytes'),
         (select value from public.app_settings where key = 'storage_warn_bytes'),
         (select value from public.app_settings where key = 'storage_alerted_level')`)
  .split('|')
  .map(Number);
const storageLevel = used >= cap ? 2 : used >= warn ? 1 : 0;
const storageAlert = storageLevel > alerted;
if (storageLevel < alerted && !dryRun) setStorageLevel(storageLevel);

function setStorageLevel(level) {
  psql(
    `update public.app_settings set value = :'level'::bigint, updated_at = now() where key = 'storage_alerted_level'`,
    {
      level: String(level),
    },
  );
}

if (reports.length === 0 && requests.length === 0 && !storageAlert) {
  console.log('Nothing new.');
  process.exit(0);
}

const gb = (bytes) => (bytes / 1e9).toFixed(2);
const lines = [];
if (storageAlert) {
  lines.push(
    storageLevel === 2
      ? `Photo and memo uploads are paused: storage is full at ${gb(used)} GB of the ${gb(cap)} GB limit.`
      : `Storage is getting full: ${gb(used)} GB of the ${gb(cap)} GB limit.`,
    `Raise the limit or see what's using space at ${site}/admin/reports. Cloudflare R2 is free up to 10 GB, then about $0.015 per GB each month.`,
    '',
  );
}
if (reports.length > 0) {
  lines.push(
    `${reports.length} new report${reports.length === 1 ? '' : 's'} — review at ${site}/admin/reports`,
    '',
  );
  for (const report of reports) {
    lines.push(
      `• ${report.reason} on a note${report.memorial ? ` in ${report.memorial}’s garden (${site}/m/${report.slug})` : ''}`,
    );
    if (report.note) lines.push(`  Note: “${report.note}”`);
    if (report.details) lines.push(`  Details: ${report.details}`);
    lines.push('');
  }
}
if (requests.length > 0) {
  lines.push(`${requests.length} new contact message${requests.length === 1 ? '' : 's'}`, '');
  for (const request of requests) {
    lines.push(`• [${request.category}] ${request.subject}`, `  From: ${request.email}`);
    if (request.memorial_link) lines.push(`  Garden: ${request.memorial_link}`);
    lines.push('', ...request.message.split('\n').map((line) => `  ${line}`), '');
  }
}

const parts = [];
if (storageAlert) parts.push(storageLevel === 2 ? 'storage is full' : 'storage warning');
if (reports.length > 0) parts.push(`${reports.length} report${reports.length === 1 ? '' : 's'}`);
if (requests.length > 0)
  parts.push(`${requests.length} message${requests.length === 1 ? '' : 's'}`);
const email = {
  from: 'Memorial Garden <onboarding@resend.dev>',
  to: [to],
  subject: `Memorial Garden: ${parts.join(' and ')}`,
  text: lines.join('\n'),
};

if (dryRun) {
  console.log(JSON.stringify(email, null, 2));
  process.exit(0);
}

const response = await fetch('https://api.resend.com/emails', {
  method: 'POST',
  headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
  body: JSON.stringify(email),
});
if (!response.ok) {
  console.error(`Resend refused the email: ${response.status} ${await response.text()}`);
  process.exit(1);
}

const ids = (rows) => `{${rows.map((row) => row.id).join(',')}}`;
if (reports.length > 0)
  psql(`update public.reports set alerted_at = now() where id = any(:'ids'::uuid[])`, {
    ids: ids(reports),
  });
if (requests.length > 0)
  psql(`update public.support_requests set alerted_at = now() where id = any(:'ids'::uuid[])`, {
    ids: ids(requests),
  });
if (storageAlert) setStorageLevel(storageLevel);
console.log(`Sent: ${email.subject}`);
