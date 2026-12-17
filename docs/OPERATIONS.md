# Operations

How the live site is backed up and watched, and what to do when something goes wrong.

## Backups

**What runs:** `.github/workflows/backup.yml`, every day at 09:17 UTC and on demand (Actions → "Back up the database" → Run workflow). It:

1. Dumps the production database with the Supabase CLI: roles, schema, and data (`roles.sql`, `schema.sql`, `data.sql`). This includes accounts (`auth.users`) and every public table.
2. **Test-restores every backup.** It starts a fresh local Supabase database from the repo's migrations, empties the site's own tables (the `public` schema; migrations pre-fill a few, like `app_settings`) and loads them from `data.sql`, and checks each has the same number of rows as the dump (`supabase/backup/verify-restore.mjs`). Supabase's login tables (`auth.*`) are kept in the backup and counted, but not test-loaded, because the hosted login system is often a newer version than the local one and its tables don't match column for column. A backup that can't be restored fails the run.
3. Encrypts the three files with [age](https://age-encryption.org) 1.4 (pinned with a checksum; the owner's key is a post-quantum `age1pq1…` key, which older age versions can't use) to the public key in the `BACKUP_AGE_RECIPIENT` variable, and keeps the encrypted file as a workflow artifact for 30 days.

The repository is public, so anyone signed in to GitHub can download the artifact; only the private key can open it. The plain dump never leaves the temporary runner.

GitHub emails the owner when a scheduled run fails. The Supabase free plan has no automatic backups, so these are the only copies until the paid plan.

**One-time setup (owner):**

1. On your computer: `brew install age`, then `age-keygen -o memorial-garden-backup-key.txt`. It prints `Public key: age1…`.
2. Keep `memorial-garden-backup-key.txt` somewhere safe and offline from GitHub, such as your password manager as a secure note. Without it no backup can be opened; never commit it or paste it in chat.
3. GitHub → repository Settings → Environments → `backup`:
   - Secret `SUPABASE_DB_URL`: the same value as in the `production` environment.
   - Variable `BACKUP_AGE_RECIPIENT`: the `age1…` public key.
4. Actions → "Back up the database" → Run workflow, and check it goes green.

**Restoring (after data loss):**

1. Download the newest `database-backup` artifact from a green run and unzip it.
2. Decrypt: `age -d -i memorial-garden-backup-key.txt -o backup.tar.gz memorial-garden-….tar.gz.age && tar -xzf backup.tar.gz`.
3. Practice first: `pnpm db:start`, then
   `{ echo 'set session_replication_role = replica;'; cat data.sql; } | psql postgresql://supabase_admin:postgres@127.0.0.1:54322/postgres -v ON_ERROR_STOP=1 --single-transaction`
   and check the gardens are there: `psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -c 'select slug from memorials'`.
4. For production, restore into a **new** Supabase project rather than over the broken one:
   `psql "$NEW_DB_URL" --single-transaction -v ON_ERROR_STOP=1 -f roles.sql -f schema.sql -c 'set session_replication_role = replica' -f data.sql`.
   Then point the site at it (`VITE_SUPABASE_URL` and key in Cloudflare Pages, `SUPABASE_DB_URL` secrets) and redeploy. Restoring auth into a new project means everyone signs in again with Google; their accounts and gardens are kept.

### Photos and voice memos (not backed up yet)

The daily backup covers only the database. Photo and memo files live once, in the R2 bucket `memorial-garden-media`, so a lost file or a lost Cloudflare account can't be recovered. Researched 2026-12-17 (prices from each provider's pricing page that month; check before relying on them):

| Option                                          | How                                                                                                                                                                                                                                                               | Cost at today's cap (9 GB of media)                                                                                                                        | Protects against                                                                                                                                     |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| A. Add the files to the daily encrypted archive | The backup job downloads every file and adds it to the same `.age` archive as the database                                                                                                                                                                        | $0 storage; R2 reads are free up to 10 million a month                                                                                                     | Lost files, if caught within 30 days. Doesn't scale: the archive grows to the full media size every day, and GitHub runners have about 14 GB of disk |
| B. Second R2 bucket                             | A daily job copies new files (rclone) into another bucket that keeps deleted files for 30 days                                                                                                                                                                    | R2's 10 GB free tier is shared by both buckets, so about 8 GB over: ~$0.15/month at $0.0185/GB-month (R2's rate from March 15, 2027 for existing accounts) | Lost files. Not a lost or locked Cloudflare account                                                                                                  |
| **C. Backblaze B2 (recommended)**               | A daily job copies new files, encrypted with rclone's `crypt` before they leave, into a private B2 bucket that keeps deleted or replaced files for 30 days. The database archive goes to the same bucket, so everything lives in one place with one restore guide | First 10 GB free, then $6.95/TB-month (about $0.07 per extra 10 GB); downloads free up to 3× what's stored                                                 | Lost files and a lost Cloudflare account, since it's a separate company                                                                              |

One single archive holding everything (option A) is only practical while the media is small, so C keeps one _place_ instead: dated database archives plus an incremental, encrypted copy of the files. Setup needs, from the owner: a Backblaze account with a private bucket and an application key limited to that bucket; a read-only R2 API token for `memorial-garden-media`; and an rclone crypt password, kept next to the age key. All go in the `backup` environment's secrets.

## Error monitoring

Sentry is wired into the website and the API and stays off until a DSN is set (SETUP.md → Sentry). Once `VITE_SENTRY_DSN` is set in Cloudflare Pages (Production only) and the site is redeployed, browser errors reach the `web` project, and Sentry emails the owner about each new kind of error.

## Email alerts

Every 10 minutes, Supabase runs `private.send_alerts()` (scheduled with pg_cron, job `send-alerts`). It emails one summary of new reports (notes, photos and voice memos), contact messages and storage warnings through Resend. The Resend key and the address it sends to are Supabase Vault secrets `resend_api_key` and `alert_email` (optional: `site_url` for the links, once there's a domain). Until both are set it sends nothing.

**Set up or change the secrets:** Supabase dashboard → Integrations → Vault → Secrets → Add new secret (or edit the existing one). Use the dashboard rather than the SQL editor, so the key doesn't end up in your saved queries.

**Check it's working:** SQL editor → `select * from private.alert_sends order by id desc limit 10;`. Each row is one email; `status_code` 200 means Resend accepted it. A blank `settled_at` means it was sent in the last few minutes and the answer hasn't been checked yet. Integrations → Cron → `send-alerts` shows each run. To send right away instead of waiting: `select private.send_alerts();` (it returns the email's subject, "Nothing new", or what's missing).

**When a send fails:** the next run sees Resend's error (or no answer after 30 minutes), puts those items back in the queue and tries again, and keeps the error in `alert_sends.error`. If you reset the Resend key, update the Vault secret.

## Photo storage

Photos live in the private R2 bucket `memorial-garden-media` (bound to the site as `MEDIA`); previews use `memorial-garden-media-preview`. Uploads stop at the storage cap (default 9 GB, under R2's free 10 GB). The email alerts warn at 7 GB and when the cap is reached. To raise the cap, open `/admin/reports` → Photo and memo storage, enter a new limit in GB and a reason; it's logged in `admin_actions`. Past 10 GB, R2 charges about $0.015 per GB each month.

## Incident plan

An incident is anything that stops people visiting or tending gardens, loses or exposes data, or shows harmful content.

**1. Notice.** Signals: a Sentry email, a failed backup email, a report in the admin queue, a message from a visitor, or the site not loading.

**2. Stop the harm first.**

| Problem                                        | First move                                                                                                                                                                                                                                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A bad deploy broke the site                    | Cloudflare dashboard → Pages → memorial-garden → Deployments → the last good one → "Rollback to this deployment". Then revert the PR on GitHub.                                                                                                                                             |
| A bad migration                                | Don't edit the applied migration. Write a new migration that undoes it, merge it, and approve the "Deploy migrations" run. If data was damaged, restore from the last backup into a new project (above) and copy back only the damaged rows.                                                |
| Harmful content (abuse, threats, private info) | `/admin/reports` → remove, or remove and suspend. If it involves a child, don't download or share it; report it to NCMEC (CyberTipline) and keep the report's ID.                                                                                                                           |
| Spam or a flood of sign-ups                    | Check Turnstile is on (Cloudflare → Turnstile). Supabase → Authentication → Rate limits can be lowered for a while.                                                                                                                                                                         |
| A leaked secret (key in a commit, chat or log) | Rotate it right away where it was issued (Supabase → Project Settings → API keys or Database password; Cloudflare; Google Cloud OAuth client), update the GitHub and Cloudflare secrets, redeploy. Then delete it from wherever it leaked; gitleaks runs on every PR to catch the next one. |
| Supabase or Cloudflare is down                 | Check status.supabase.com or cloudflarestatus.com. Nothing to fix on our side; post a short note if visitors ask.                                                                                                                                                                           |

**3. Tell people when it matters.** If personal data may have been seen by someone it shouldn't have been, write down what happened and when, and get legal advice the same day: privacy laws set deadlines for telling the affected people (and sometimes a regulator). Then email the affected visitors with what was exposed and what they should do.

**4. Write it down.** Afterwards add a short entry to `docs/WORK_LOG.md`: what happened, when, how it was found, what fixed it, and the change that stops it happening again (a test, a check, or a setting).
