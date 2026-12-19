# Emberly Grove — Design Doc

> Working name. Rename freely. Status: **Draft v3** (2026-11-03, feature round 2)

## 1. Overview

An online cemetery where anyone can create a memorial for someone who has died, and visitors can leave notes and voice memos and place decorations (flowers, candles, incense, lights) at the gravestone. Visitors keep the stone clean of the moss and grime that slowly builds up on it. Building a memorial and visiting are free. Revenue comes from a **one-time fee to share a memorial** and from **donations** to the site ([MONETIZATION.md](MONETIZATION.md)).

### Goals

- A calm, beautiful, light and neutral interface that feels great at every screen size.
- Grieving is always free: creating memorials, writing notes, visiting, and cleaning cost nothing.
- Visiting and tending are always free; the only charge is one honest, one-time fee to share a memorial.
- Easy to extend: new decoration types, themes, and features without rewrites.
- Portable: changing hosting providers means swapping adapters, not rewriting the app.
- About $1/month to run at launch (just the domain).

### Tenets

When tradeoffs conflict, these come first.

1. **Grief is free, and we never exploit it.** Visiting, remembering, and tending never cost money; sharing a memorial is a single, honest, one-time fee, stated before anyone starts building (MONETIZATION.md). **Firm rules:** no loot boxes or random rewards, no ads, and no guilt-driven messaging (e.g. never "Grandma's stone is getting dirty" emails or "only 2 left!" pressure).
2. **Every screen size gets a first-class experience.** Phones, tablets, laptops, and large monitors, in portrait or landscape, and browser windows of any width. No layout is an afterthought, and no feature exists only on desktop (see §7.1).
3. **Calm and cozy over clever.** Warm, soft, and welcoming (see §7.0). No dark patterns and no pressure to buy.
4. **Accessible by default.** Keyboard, screen-reader, and reduced-motion support ship with every feature, not afterward.
5. **Cheap and portable.** Stay on free plans until revenue pays for upgrades, and keep providers swappable.
6. **Use proven libraries; don't reinvent them.** Use well-maintained open-source libraries and asset packs for UI components, animation, audio, icons, and forms instead of building them from scratch. Spend our own effort on what makes the site unique: the grave scene, notes stack, decorations, and weathering. See §7.2 for the approved list and the rules for adding to it.
7. **One memorial, one garden.** Each memorial is its own page and its own garden scene with a single gravestone. Gravestones are never shown side by side in a shared scene. Browsing and search show cards that lead to each garden.
8. **Keep the architecture pointed inward.** Business rules belong in the domain and application layers and must not depend on UI frameworks, databases, payment providers, storage, or hosting. Delivery and infrastructure code depends on inner policies through explicit ports. Follow the dependency rules in §3.1; add boundaries where they protect real business rules, not ceremony.

### Non-goals (v1)

- Native mobile apps.
- Payouts to families (Stripe Connect).
- Private, invite-only memorials (possible later; see §12).
- Proof-of-death verification.

---

## 2. Decisions log

| Topic                  | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Daily coin             | **Superseded 2026-11-10 by [MONETIZATION.md](MONETIZATION.md).** Was: Visiting any memorial **earns** 1 coin, once per user per day. The day resets at the **user's local midnight** (see §5).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Monetization           | **Build free, pay once to share** ($20 to start, test $29): drafts are free and private, visitors never pay, hardship codes, 14-day refunds, no coins, no ads. Full model, competitor pricing, and costs in [MONETIZATION.md](MONETIZATION.md).                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Garden gestures        | One candle cluster up to 9; one vase of up to 15 flowers, the newest replacing the oldest (visitors pick flower types); incense up to 3; a new gesture refreshes all of its type; 1 candle, flower, and incense per visitor per memorial per day; no account needed for gestures, account required for notes, memos, photos, and flower messages; calico companion by default (or another cat coat, a sparrow, robin or bluebird, a corgi, a rabbit, or none). Details in §6.3.                                                                                                                                                                                                                         |
| Donations              | Go to **the site** (a Stripe Checkout tip jar). No donations to families in v1.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Weathering             | Purely cosmetic. **Anyone can clean for free**, once per user per memorial per day.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Moderation             | Notes and memos are **public immediately**. The owner can hide them, anyone can report, and reports go to an admin queue.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Decoration lifetime    | Decorations **fade**: when they expire, the slot is empty again.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Slot sharing           | **One decoration per slot**, credited to the giver ("Flowers from Alex · Nov 3").                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Memorial creation      | Any signed-in user. Limited memorials per account, plus reporting.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Sign-in                | **Google only** (through Supabase Auth).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Voice memos            | **3 free** memos per user per memorial, up to **60s** each. Extra memos, or memos up to **3 min**, cost coins.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Payments               | **Superseded 2026-11-10 by [MONETIZATION.md](MONETIZATION.md).** Was: **Stripe**, selling coin packs (no single-coin purchases).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Hosting                | **Cloudflare Pages** (static site) + Supabase + Cloudflare R2 + a small amount of Hono server code. Vercel rejected (see §9).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Portability            | Provider code is isolated in `src/adapters/`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Name                   | **Emberly Grove** (owner pick 2026-12-18), domain **emberlygrove.com**. Chosen over Remembergrove, Robins Near, Gloaming and others; "Memorial Garden" was dropped because the domains are taken and an online memorial service already uses it. USPTO search: no "Emberly" or "Emberly Grove" mark in classes 9, 38, 41, 42 or 45; no registration planned for now. See [NAMING.md](NAMING.md).                                                                                                                                                                                                                                                                                                        |
| Weathering speed       | Moss is **visible after about 1 week** uncleaned and reaches **maximum grime at about 60 days**.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Decoration renewal     | **Superseded 2026-11-10 by [MONETIZATION.md](MONETIZATION.md).** Was: The giver can **renew before it fades at 75% of the price**. This resets the timer to the full lifetime and keeps the slot.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Owner perks            | **Superseded 2026-11-10 by [MONETIZATION.md](MONETIZATION.md).** Was: **None.** Owners pay the same as everyone else.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Orphaned memorials     | If the owner deletes their account, the memorial **stays up without an owner**, and an admin can reassign it to a family member who asks.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Decoration prices      | **Superseded 2026-11-10 by [MONETIZATION.md](MONETIZATION.md).** Was: Initial values in §5 are accepted. They're stored in the database, so they can be tuned after launch.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Voice memo downloads   | **The memo's author and the memorial owner** can download. Everyone else can only play.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Coin balance UI        | **Superseded 2026-11-10 by [MONETIZATION.md](MONETIZATION.md).** Was: **Always visible in the header** when signed in. Clicking it opens the pack picker.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Private memorials      | **After launch.** The `memorials.visibility` column ships in v1 (always `public`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Page model             | **One memorial = one page = one garden scene with one gravestone** (Tenet 7).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Revenue additions      | **Superseded 2026-11-10 by [MONETIZATION.md](MONETIZATION.md).** Was: **Premium stone styles/scenes** bought with coins (~1,000–1,500), by the owner or caretakers, permanent for that memorial. **v1.**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Rejected revenue ideas | Printed books, QR plaques, charity decorations, coin gifting (could be revisited later).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Memory prompts         | Gentle writing prompts in the note composer. **v1.**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Cultural traditions    | Tradition-specific decorations and stone motifs. **v1** (initial set in §6.12).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Family caretakers      | Can do everything except delete the memorial or manage caretakers. If the owner leaves, the longest-serving caretaker becomes owner. **After launch.**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Anniversary reminders  | Any signed-in visitor can **follow** a memorial and opt in to birthday and anniversary emails (off by default). **After launch.** The email provider is undecided.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Pet memorials          | Same site, with a `kind` field (person or pet) and a separate "Pets" browse section, plus pet stones and decorations. **After launch.**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Business structure     | **Sole proprietor at launch.** Form an LLC when revenue passes about **$200/month**, or earlier if liability protection is wanted.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Regions                | **Worldwide, USD prices.** Privacy follows GDPR principles from day one. Turn on Stripe Tax when foreign or out-of-state sales become noticeable.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Analytics              | **Cloudflare Web Analytics** (free, cookieless, so no cookie banner). Consider PostHog later for funnels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Upload moderation      | **CSAM scanning + user reports + owner moderation.** Automatic image and text filters are added only after the first real abuse problem.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Guardrails             | Firm: no loot boxes, ads, or guilt emails. Decorating uses a placing sheet with one action and a ~10-second **Undo** toast instead of an "are you sure" dialog (MONETIZATION.md).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Coin pack refunds      | **Superseded 2026-11-10 by [MONETIZATION.md](MONETIZATION.md).** Was: Refundable **within 14 days if no coins from that pack have been spent**. Published in the terms of service and refund policy.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Search indexing        | **All public memorials are indexed** by search engines; there's no opt-out. Private memorials (after launch) are never indexed. Takedown requests can still remove a memorial (§6.7).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Display names          | **Editable display name** (1–40 characters), defaulting to Google first name + last initial ("Alex C."; "Mary Ann van Dyke" → "Mary D."; a single name stays as is; no name → "Member"). The full Google name is never shown publicly.                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Signed-in identity     | The header shows the **display name only** in an account menu (Profile settings, Sign out). Google profile photos are never shown. Sign out ends the session on this device only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Display name rules     | 1–40 characters after trimming and collapsing spaces. Letters in any script (with accents and combining marks), numbers, spaces, and `. , ' ’ -`; at least one letter. No other symbols, emoji, invisible or direction-changing characters, web addresses, or reserved words (admin, administrator, moderator, mod, staff, support, official, the site name). Enforced identically in `packages/shared/src/profile.ts` and the database (`private.display_name_problem`), so calling Supabase directly can't bypass it. Default names from Google are cleaned the same way and fall back to "Member". Names can be reported from a note or voice memo; an admin can reset one to "Member" (2026-12-12). |
| Sign-out destination   | Signing out always goes to the home page. Pages that need sign-in show their own prompt to signed-out visitors.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Note edits             | Authors can **edit and delete their own notes anytime**. Edited notes show an "edited · date" label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Dates                  | **Flexible precision:** full date, month + year, year only, or circa. Birth date optional, death year required.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Language               | **English at launch, translation-ready** (all interface text in i18next files).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Launch                 | **Public launch** as soon as M6 is done (no private beta).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Home page              | **Hero scene + "Create a memorial" / "Find someone"**, then cards for recently tended and new memorials (§6.15).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Duplicate memorials    | **Warn and suggest existing matches** during creation. Creating a separate one is still allowed (§6.6).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Owner alerts           | **In-app notification bell** in v1. Email digests come later, once an email service exists (§6.16).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Ambience               | **Time-of-day lighting in v1**, plus gesture sounds and quiet piano music, on by default with a sound button (owner 2026-12-04); nature ambience after launch.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Scene palette          | **Honeyed orchard**: amber light, rust and ochre leaves, warm stone, firefly-gold evenings (chosen from the six-palette study, VISUAL_DIRECTION.md).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Time of day            | The look is computed **when a page loads** from the visitor's local time, blended smoothly between the five keyframes (so 6:40 pm sits between golden hour and evening), and stays fixed for the visit; a refresh picks up the current time. No live shifting while someone is looking. Visitors can pin a look in settings.                                                                                                                                                                                                                                                                                                                                                                            |
| Art source             | **Code-drawn SVG** for the garden, plants, flowers, vessels, candles, stones, and light, with code animation. Complex subjects (animals, figures) come from a **licensed vector pack** or **AI-assisted art converted to vectors and cleaned up**. Only CC0 or properly licensed inputs, recorded in `docs/ASSETS.md`; no illustrator.                                                                                                                                                                                                                                                                                                                                                                  |
| Growth                 | **Built-in sharing + SEO (with helpful guides) + communities** (§13). Partnerships later, maybe.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Support                | **Contact form** on the site, saved to the database and forwarded to the project inbox (§6.17).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Admin tools (v1)       | Report queue, **user lookup + actions, payments view, catalog editor, stats dashboard**, all behind Cloudflare Access (§6.18).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Admin audit log        | **Yes:** every admin action goes into the append-only `admin_actions` table.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

---

## 3. Architecture

```
            ┌───────────────────────────────┐
 Browser ──▶│ Cloudflare Pages (static SPA) │  React + Vite + TS + Tailwind
            └──────────────┬────────────────┘
                           │ supabase-js (anon key + user JWT)
          ┌────────────────┼──────────────────────────────┐
          ▼                ▼                              ▼
   Supabase Auth     Supabase Postgres              Server functions (Hono)
   (Google OAuth)    tables + RLS + SQL funcs       - Stripe checkout + webhook
                     (coin ledger, decorations)     - R2 signed upload/download URLs
                                                    - OG/link-preview meta for /m/:slug
                                                          │
                                                          ▼
                                                   Cloudflare R2 (S3 API)
                                                   photos, voice memos
```

### Stack

| Layer          | Choice                                                                 | Why                                                                                             |
| -------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Frontend       | React 19, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query | Static output, free hosting, suits a highly interactive UI                                      |
| Translations   | i18next + react-i18next                                                | All interface text in `locales/en/*.json` from day one; dates and numbers formatted with `Intl` |
| Animation      | Motion (Framer Motion) + Rive                                          | UI motion (note lift, dialogs) + interactive illustrated animations (see §7.2)                  |
| UI components  | shadcn/ui (Radix primitives + Tailwind)                                | Accessible dialogs, sheets, tooltips, and tabs that we style ourselves                          |
| DB / Auth      | Supabase (Postgres, RLS, Auth)                                         | Free tier, plain Postgres underneath                                                            |
| Server code    | Hono (TypeScript) on Cloudflare Workers / Pages Functions              | Runs unchanged on Workers, Deno, Node, Bun, Lambda                                              |
| Storage        | Cloudflare R2                                                          | Free up to 10GB, no download fees, S3-compatible                                                |
| Payments       | Stripe Checkout + webhooks                                             | Cheapest card processing, hosted checkout (no card data touches us)                             |
| Bot protection | Cloudflare Turnstile                                                   | Free CAPTCHA on note/memo/report submissions                                                    |
| Testing        | Vitest (unit), Playwright (e2e), pgTAP or SQL tests (RLS + functions)  |                                                                                                 |

### 3.1 Clean Architecture boundaries (Tenet 8)

Dependencies point inward, toward policy:

1. **Domain** contains business concepts and deterministic policy. It imports no framework, provider SDK, database client, or transport code.
2. **Application** contains use cases that coordinate domain rules. It depends on domain code and ports (interfaces), never on concrete providers.
3. **Adapters** implement ports for Supabase, Stripe, R2, Cloudflare, and other external systems. Provider SDK imports stay here; framework imports stay at delivery boundaries.
4. **Delivery** (React UI, Hono routes, webhooks, scheduled handlers) translates input into use-case calls and maps results to the appropriate response. It does not own business rules.

Keep these as logical boundaries within the planned `apps/web`, `apps/api`, and `packages/shared` layout; do not add packages or layers solely to match a diagram. Shared domain rules and schemas live in `packages/shared` when both apps need them. Data access that needs secrets or privileged writes stays server-side. Client code may use Supabase Auth and authorized database access through RLS, but feature components must not contain business policy or coin-balance logic. Database constraints and functions may enforce invariants that require atomic transactions or database security; treat them as persistence-boundary enforcement and cover them with database tests.

Test domain rules without infrastructure, application use cases against fake ports, and adapters at their integration boundaries. When a provider or framework changes, changes should be concentrated in its adapter and delivery wiring.

### Portability (adapters)

Application code depends on domain code and the interfaces below, not on provider implementations. Each provider gets an adapter that implements the relevant port.

```ts
// src/adapters/types.ts
interface AuthProvider {
  // apps/web/src/core/auth.ts
  signInWithGoogle(returnTo: string): Promise<void>;
  signOut(): Promise<void>; // this device only
  onChange(cb: (u: AuthUser | null) => void): () => void; // also fires with the initial state
}
interface StorageProvider {
  // implemented server-side (needs secrets)
  createUploadUrl(key: string, contentType: string, maxBytes: number): Promise<string>;
  createDownloadUrl(key: string, ttlSeconds: number): Promise<string>;
  delete(key: string): Promise<void>;
}
interface PaymentProvider {
  // server-side
  createShareCheckout(userId: string, memorialId: string): Promise<{ url: string }>;
  createDonationCheckout(amountCents: number, userId?: string): Promise<{ url: string }>;
  verifyWebhook(req: Request): Promise<PaymentEvent>; // throws if signature is invalid
}
```

Rules:

- Secrets and endpoints live in environment variables only (`.env.local`, never committed).
- The database schema lives in `supabase/migrations/*.sql` (version-controlled and reproducible on any Postgres).
- `src/core/` (weathering math, decoration expiry, cluster rules) imports **no** provider SDKs, so it's pure and unit-testable.

### Repo layout (planned)

```
/
├─ apps/web/                 React SPA
│  └─ src/{core,adapters,features,components,styles}
├─ apps/api/                 Hono server functions
│  └─ src/{routes,adapters}
├─ supabase/migrations/      SQL: tables, RLS, functions
├─ packages/shared/          shared types + zod schemas
└─ docs/
```

(Use pnpm workspaces.)

---

## 4. Data model

All IDs are `uuid`, all timestamps are `timestamptz`. ⚑ = written only by SECURITY DEFINER functions or the server, never directly by clients.

```sql
profiles            (id = auth.users.id, display_name (default: Google first name + last initial,
                     editable, 1–40 chars, trimmed), avatar_url (from Google, not user-editable),
                     time_zone text (IANA, e.g. 'America/Chicago'; changed only through set_time_zone()),
                     time_zone_changed_at (NULL until first set), locale text default 'en', is_admin bool,
                     status: active|suspended|banned, created_at)

memorials           (id, owner_id → profiles NULL ON DELETE SET NULL, slug unique, full_name,
                     born_date date?, born_precision: day|month|year|circa?,
                     died_date date, died_precision: day|month|year|circa,
                     -- stored as the first day of the known range (e.g. 1890-01-01 + 'year');
                     -- shown as "March 4, 1932" / "March 1932" / "1932" / "c. 1890"
                     epitaph text, bio text, cover_photo_key,
                     kind: person|pet (v1: person), stone_style_id → stone_styles,
                     scene text, tradition text?, theme text, last_cleaned_at,
                     visibility: public|private (v1: always public),
                     status: active|hidden|removed, created_at)
                     -- owner_id NULL = orphaned; still visible, owner-only actions are disabled

stone_styles        (id, key unique, name, is_premium bool, price_coins int?, kind: person|pet|any,
                     tradition text?, slot_template jsonb, art_asset text, is_active bool)
                     -- slot_template: [{position_key, slot_kind, x%, y%}] (see §6.3)

memorial_unlocks ⚑  (id, memorial_id, stone_style_id, purchaser_id, ledger_entry_id, created_at,
                     unique(memorial_id, stone_style_id))   -- permanent once bought

memory_prompts      (id, text, kind: person|pet|any, tradition text?, is_active bool)

-- After launch (tables designed now, created when the feature ships):
memorial_caretakers (memorial_id, user_id, added_by, added_at, primary key(memorial_id, user_id))
caretaker_invites   (id, memorial_id, token_hash, created_by, expires_at, accepted_by?, accepted_at?)
memorial_follows    (user_id, memorial_id, remind_birthday bool, remind_anniversary bool, created_at,
                     primary key(user_id, memorial_id))

memorial_photos     (id, memorial_id, uploader_id, storage_key, caption, sort_order, created_at)

timeline_events     (id, memorial_id, occurred_on date, title, body, sort_order)

notes               (id, memorial_id, author_id, body text (≤ 2000 chars), paper_style text,
                     status: visible|hidden_by_owner|removed, created_at, edited_at)

voice_memos         (id, memorial_id, author_id, storage_key, duration_ms int,
                     is_paid bool, coins_spent int, status, created_at)

decoration_types    (id, key unique, name, slot_kind: pot|candle|incense|light|wreath|stone|offering,
                     tradition text?, kind: person|pet|any,
                     price_coins int, lifetime_hours int, art_asset text, is_active bool)
                     -- data-driven: adding a decoration = inserting a row + art

memorial_slots      (id, memorial_id, slot_kind, position_key text)   -- e.g. 'left-pot', 'front-candle-1'
                     -- created from the stone_style's layout template when the memorial is created

decorations ⚑       (id, slot_id, decoration_type_id, giver_id, message text?,
                     placed_at, expires_at, renewed_count int default 0, last_renewed_at,
                     ledger_entry_id)
                     -- a slot is occupied iff it has a decoration with expires_at > now()
                     -- renewal updates expires_at/renewed_count; each renewal has its own ledger row

cleanings ⚑         (id, memorial_id, cleaned_by, cleaned_on date, cleaned_at,
                     unique(memorial_id, cleaned_by, cleaned_on))

daily_rewards ⚑     (user_id, reward_on date  -- the user's LOCAL date, ledger_entry_id, primary key(user_id, reward_on))

coin_ledger ⚑       (id, user_id, delta int (+/-), reason: purchase|daily_visit|decoration|
                     voice_memo|refund|chargeback|admin_adjust, ref_type, ref_id,
                     idempotency_key unique, created_at)
                     -- reason also includes: decoration_renewal, stone_unlock
                     -- APPEND-ONLY. Balance = SUM(delta). Never UPDATE/DELETE.

coin_packs          (id, name, coins int, price_cents int, stripe_price_id, is_active)

payments ⚑          (id, kind: memorial_share|donation, entry: payment|refund|dispute,
                     stripe_event_id unique, stripe_object_id, purchase_id?, amount_cents
                     (negative for refunds and disputes), currency, livemode, created_at)
                     -- APPEND-ONLY (trigger). Built 2026-12-17; replaces the coin_pack version.

memorial_purchases ⚑ (id, memorial_id?, payer_id?, stripe_session_id unique,
                     stripe_payment_intent unique, amount_cents, currency, livemode,
                     refunded_at?, disputed_at?, created_at)

memorial_visits ⚑   (user_id, memorial_id, last_visited_at, primary key(user_id, memorial_id))
                     -- private to the user; powers "Your gardens" and "Recently tended" ranking

notifications ⚑     (id, recipient_id, memorial_id, type: note|decoration|voice_memo|cleaning,
                     actor_id, ref_id, read_at?, created_at)
                     -- created by triggers/functions; recipients = owner (+ caretakers later);
                     -- never notify for your own actions; similar events collapse in the UI

support_requests    (id, user_id?, email, category: account|billing|memorial|bug|other,
                     subject, body, memorial_id?, status: open|replied|closed, created_at)

admin_actions ⚑     (id, admin_id, action text, target_type, target_id, reason text,
                     before jsonb?, after jsonb?, created_at)   -- APPEND-ONLY audit log

reports             (id, reporter_id, target_type: memorial|note|voice_memo|photo|profile, target_id,
                     reason, details, status: open|actioned|dismissed, resolved_by, created_at)
```

> **Superseded (2026-11-10):** the coin tables above (`coin_ledger`, `coin_packs`, `daily_rewards`, `memorial_unlocks`, `price_coins`, coin-pack `payments`) are replaced by the share-fee model; see MONETIZATION.md "Data model changes".

A `coin_balances` view (`SELECT user_id, SUM(delta)`) can be turned into a cached column later if needed, but the ledger stays the source of truth.

### Row-level security summary

| Table                                                        | Read                                         | Write                                                                                                         |
| ------------------------------------------------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| memorials                                                    | anyone if `status=active`                    | owner (insert/update own); admins                                                                             |
| notes / voice_memos                                          | anyone if `visible`; author always           | insert: signed-in user (through a function for memos); owner can set `hidden_by_owner`; author can delete own |
| decorations, cleanings, coin_ledger, daily_rewards, payments | public: decorations; own rows for the others | **functions/server only**                                                                                     |
| reports                                                      | reporter + admins                            | signed-in insert                                                                                              |

---

## 5. Coin economy (superseded)

> **Superseded 2026-11-10 by [MONETIZATION.md](MONETIZATION.md):** no coins; building is free, sharing a memorial is a one-time fee, visitor gestures are free. This section is kept for history only. The time-zone rule below still applies to daily limits.

### Packs (Stripe)

| Pack        | Price  | Stripe fee (2.9% + 30¢) | Net    |
| ----------- | ------ | ----------------------- | ------ |
| 500 coins   | $5.00  | $0.45                   | $4.55  |
| 1,000 coins | $9.00  | $0.56                   | $8.44  |
| 2,000 coins | $17.00 | $0.79                   | $16.21 |

### Earning

- **Daily visit:** 1 coin per user per **local day**, granted by `claim_daily_reward()` when a signed-in user opens any memorial page. Idempotent through the `daily_rewards` primary key.
  - "Today" = `(now() AT TIME ZONE profiles.time_zone)::date`, computed **on the server** from the stored time zone (the client never sends a date).
  - `time_zone` is set from the browser (`Intl.DateTimeFormat().resolvedOptions().timeZone`) after sign-in by calling `set_time_zone()`, which accepts only names in `pg_timezone_names`. The first value is accepted immediately; after that it changes **at most once every 7 days** (`time_zone_changed_at`), so people can't jump time zones to claim extra coins. Clients cannot write `time_zone` or `time_zone_changed_at` directly.

### Spending (initial prices; tunable in `decoration_types`)

| Item                                             | Coins                                                                    | Lifetime                    |
| ------------------------------------------------ | ------------------------------------------------------------------------ | --------------------------- |
| Incense                                          | 30                                                                       | 24 h                        |
| Candle                                           | 50                                                                       | 3 days                      |
| String lights / lantern                          | 100                                                                      | 7 days                      |
| Flower pot + flowers                             | 200                                                                      | 14 days                     |
| Renew a decoration (giver only, before it fades) | 75% of price, rounded up (incense 23, candle 38, lights 75, flowers 150) | resets to full lifetime     |
| Premium stone style / scene (owner or caretaker) | 1,000–1,500                                                              | permanent for that memorial |
| Extra voice memo (beyond 3)                      | 50                                                                       | —                           |
| Extended memo (60s → 3 min)                      | +100                                                                     | —                           |

### Integrity rules

1. All spending goes through Postgres functions (`place_decoration`, `renew_decoration`, `unlock_stone_style`, `create_paid_voice_memo`) that run in **one transaction**: lock the user's ledger rows (`pg_advisory_xact_lock(hash(user_id))`), check the balance, insert a negative ledger row, insert the decoration. The client never writes the ledger.
2. Purchases are credited **only from the Stripe webhook** (`checkout.session.completed`) after the signature is verified. `idempotency_key = stripe_session_id`, so a webhook delivered twice can't credit coins twice.
3. Refunds and chargebacks add a negative `refund`/`chargeback` row. Balances can go negative, and spending is blocked until the balance is positive again.
4. Terms of service: coins have **no cash value**, can't be transferred, and are non-refundable except where the law requires.

### Donations

A Stripe Checkout one-time payment with preset amounts ($3/$5/$10/custom, minimum $2). Recorded in `payments` with `kind=donation`. An optional "Supporter" badge on the donor's profile (later).

---

## 6. Feature specs

### 6.1 Memorial page (`/m/:slug`)

> **Direction (2026-11-11, owner):** the memorial page is **one screen, no scrolling sections**. The garden fills about 80% of the viewport height (full width). Its left and right edges hold **pullable objects** that open the memorial's content in place, instead of sections below:
>
> - a **stack of photos**: hover (or tap) lifts the top photo; opening it shows the gallery;
> - a **notebook**: opening it shows everyone's notes chronologically; pick one to read; write a note from here;
> - a **voice memo object** (e.g. an old radio or a music box): opening it lists the memos;
> - the **life story** (bio) as another object, e.g. a framed letter.
>
> **Decided (2026-11-11):**
>
> - **Phones:** the objects become small icons in a **bottom toolbar** (solid or translucent, to be tried both ways); tapping opens them.
> - **Opening:** a **drawer slides over the garden** from that object's side, out to a fixed maximum (it never covers the whole garden). When there are more items than fit (notes, photos, memos), wide-angle **‹ ›** arrows page through them.
> - **Objects:** photos as a **photo stack**, notes as a **stack of notes**, the bio as a **framed letter**, voice memos as a **sound-wave icon** (provisional; the owner may revisit).
> - **Labels:** every object has a small visible label with a count, e.g. "Notes (12)".
>
> **Built (2026-11-11):** desktop places the photos and life story on the left edge and the notes and voice memos on the right, clear of the stone, vase and candle. The phone toolbar is **translucent** (card color at 75% with a light blur) and sits along the garden's bottom edge in the order photos, notes, life story, voice memos. Drawers reach at most 40% of the width (side drawer, desktop) or 70% of the height (bottom sheet, phone). Lists page six items at a time.
>
> **Changed (2026-11-17, owner feedback):** photos, notes and voice memos now **pull out on a string** from their keepsake's side instead of a drawer: a twine line across the garden with each item hanging from a clothespin and swaying gently (paused on hover or focus; still with reduced motion). The **‹ ›** arrows move a screenful at a time; phones show one item per screen and can also swipe sideways. Tapping a note opens it in full with edit, delete and hide; "Write a note" is a blank paper at the start of the line. The life story stays a side drawer. Code: `features/memorials/objects/KeepsakeString.tsx`, `notes/NotesString.tsx`.
>
> **Changed (2026-11-18, owner feedback):** the string opens on the **newest note**, not on a "Write a note" paper. Writing moves to a labeled **"Write a note" button in the string's header**, visible on every page (signed-out visitors get the sign-in prompt); the pager counts notes only; an empty string shows one "No notes yet. Be the first." paper. Reasons: guest books put the invitation above the entries rather than among them (Legacy.com); a screen's main action belongs in its own always-visible button (Material Design FAB guidance); and actions parked at one end of a swipeable carousel are easy to miss on touch screens (Nielsen Norman Group). Memos and photos will use the same header button. **Also 2026-11-18:** strings cover 75% of the width (92% on phones) from the keepsake's side and slide in with an ease-in-out curve (650 ms phones, 800 ms larger screens; Material Design advises longer durations for longer travel on larger screens), items following in sequence; the counter shows a range ("4–6 of 8"); notes lift on hover.

> **Changed (2026-11-18, owner feedback):** strings go back to the **full width** of the garden. While a string is open, **← →** move one item, and a vertical **mouse-wheel** scroll over it moves one item per notch (horizontal trackpad scrolling stays native; scrolling during the 260 ms pause after a step is ignored, and reversing direction takes effect on the first notch). **Clicking outside** the items (above, below, or in the gaps) pulls the string back in; clicks on an item, a button or the pager keep it open, and Escape still closes it. Closing plays the pull-out in reverse (650 ms ease-in-out back toward the keepsake, backdrop fading with it). The track ends with the last item at the far edge; empty twine pads only a string shorter than one screen, and the pager pages by screenful from the first visible item, with the last page showing the final full screen.
>
> A visible text heading (name and years) stays on the page for search engines and screen readers, and the bio text is always in the page markup even when its object is closed. Open questions are in §12 (item 8). The scroll-based layout below is kept until this is built.

**Each memorial is its own garden** (Tenet 7): one page, one scene, one gravestone. The scene, the stone style, and its decoration slots all belong to that single memorial. Browse and search pages (`/`, `/browse`, later `/pets`) show memorial **cards** (stone thumbnail, name, dates), never a shared multi-grave scene.

Layout, top to bottom:

1. **The grave scene:** the gravestone (name, dates, epitaph) with decoration slots arranged around it, and the weathering overlay on the stone.
2. **Life:** cover photo, bio, photo gallery, timeline.
3. **Notes:** the note string (§6.2).
4. **Voice memos:** the list, plus a record button.
5. Footer actions: Share, Report, Donate to the site.

**Resting gardens (owner decisions 2026-12-17, built):** the owner can unshare a shared garden from the bottom of the Edit page ("Unshare this garden", with a confirmation) and share it again for free, since it's already paid for. It uses `memorials.status = 'hidden'`, set only through `set_memorial_resting()` (owner, signed in, not anonymous; shared ↔ resting only). While it rests, visitors get a "This garden is resting" page (`memorial_is_resting()` tells a resting garden from a missing one) and it drops out of search, New gardens, favorites and link previews. Everything is kept. The owner can still see and edit it and add notes, photos and voice memos, the same as a draft; nobody can add gestures. The owner sees a banner on the garden ("This garden is resting. Only you can see it.") with **Share again**, and Your gardens shows a Resting badge. A chargeback on a resting garden returns it to a draft like a shared one. **Deleting (owner decisions 2026-12-17, built):** only a resting garden can be deleted, from the Edit page, by typing its name exactly (`delete_resting_garden()`, checked again on the server). It becomes `status = 'deleted'` with `deleted_at`, invisible to everyone and read-only for the owner. For 30 days (`RESTORE_DAYS`) the owner can restore it, as resting, from "Recently deleted" at the bottom of Your gardens or from the banner on the garden (`restore_deleted_garden()`); no need to contact us. Every day at 03:41 UTC, pg_cron runs `private.purge_deleted_gardens()`, which deletes gardens past 30 days; the cascade removes their notes, photos, memos and gestures, and the photo and memo files go to `media_trash` for removal from R2. Payment rows stay, unlinked. Database backups keep an erased garden until they age out (30 days), so it's fully gone about 60 days after deletion; the privacy policy should say so. No refund beyond the usual 14 days.

### 6.2 Notes (the note string)

- **Updated 2026-12-12 to match what is built** (the earlier "filing cabinet" stack was replaced by the keepsake string). Tapping Notes opens a string across the garden with notes pinned to it as paper slips, newest first, up to 5 at a time with a pager (arrow keys also page).
- Each slip shows the author's **display name** (§6.8, never their full Google name), the date, and the start of the note. Tapping a slip opens the full note.
- **Hover/focus:** the slip lifts slightly and grows a little; it settles back on press. `prefers-reduced-motion` turns the lift off. Because the name and date are printed on every slip, there is no separate date tooltip.
- **Your notes:** a gold tape tab on the slip and "You" in place of your name.
- **Everyone | Yours (n):** a two-button filter under the Notes title (built 2026-12-12, owner request). It only appears when you're signed in and the garden has notes from you and from other people, so it never offers an empty or identical view. Choosing Yours shows only your notes and goes back to the first page; it resets to Everyone the next time the string opens.
- **Edit and delete:** authors can edit or delete their own notes at any time. Edited notes show a small "edited · Nov 5" label, and only the latest version is stored. Deleting removes the note for good. The owner can still hide notes (§6.7).
- Not planned for now: a timeline scrubber and paper styles (`paper_style`).
- Accessibility: the slips are buttons in a keyboard-navigable list, hover effects also trigger on focus, and the filter buttons use `aria-pressed`.

### 6.3 Decoration slots

- Empty slots are drawn as faint outlines (an empty pot, an unlit candle holder, an incense stand, a light hook).
- **Hover/focus:** ~~a soft glow ring and the label "Place flowers"~~ **Changed 2026-11-18 (owner feedback):** the object lifts slightly toward the viewer (small scale and rise, soft drop shadow; brightness only under reduced motion) and a plain soft-shadowed hint appears; no boxes or oval label backgrounds. Hints never show by default; a short tap shows them briefly on touch screens. Repeating a once-a-day gesture shows a temporary in-garden message instead of a toast; it wraps to at most two centered lines and shifts sideways to stay inside the garden and the screen.
- **Click:** a **placing sheet** (not a payment prompt) shows a live preview, how long it lasts, and for flowers a choice of flower type; signed-in visitors can add a short message. One button places it; `place_decoration()` runs and the fill animation plays. A toast offers **Undo** for about 10 seconds. Candles are lit by **press and hold**. Free for visitors, one of each per visitor per memorial per day (see "Garden gestures" below).
- Filled slot hover: "Flowers from Alex · Nov 3 · fades in 9 days". **Built for flowers (2026-11-18):** the vase's hover shows "Flowers from Alex, Sam and 2 more"; the sheet lists each flower with giver, date and message, plus "In bloom for N more days". Undo lasts 10 seconds in the toast (the database allows 2 minutes). `flower_credits()`, `undo_flower()`, `set_flower_message_hidden()`; `place_flower()` takes an optional `note` (members only, 1–140 characters).
- **Renewal:** refreshing a fading decoration resets its timer; the cluster rules (who can add or refresh, timers, the cap of 5) are open, see §12 item 6.
- When a decoration expires it fades out (handled visually on the client; the server is the source of truth through `expires_at`).
- Slot layouts come from `stone_style` templates (JSON: `[{position_key, slot_kind, x, y}]`), so a new stone style means a new template.
- **Objects and parts (rendering):** a decoration type is drawn as an object (vase, holder, hook) with named attachment points, plus parts attached to them (flowers, a flame, a ribbon). The purchasable item can still be one `decoration_types` row ("pot of spring flowers"); the composition only controls drawing. Objects and parts share one coordinate system and are lit by the scene, never baked with their own lighting. **Vase (owner pick 2026-12-03, banded clay):** terracotta lit from the upper right (darker left side, a warm highlight on the right, darker neck and foot, warm light bounced from the ground at the bottom), three thrown rings around the body, a shaded inner wall in the mouth, and a contact shadow plus a soft shadow cast left across the grass so it sits on the ground. Vessels with an opening draw in four layers, back to front: body, the inside of the opening, contents (stems), then the front lip, so contents read as going inside.
- **Garden gestures (decided 2026-11-10):**
  - **Candles:** one cluster that grows to **15**, arranged in soft tiers (a votive-rack, Sky-like pool of light). An empty garden shows **one unlit fresh candle** as the invitation, never a melted stub.
  - **Flowers:** up to **3 vases of 5 stems**. Only the first vase shows on a new memorial; vase 2 appears when vase 1 is full, then vase 3. Each stem can be a different flower type; **visitors choose the type**. Flower types are code-drawn recipes (petal shape and count, colors, center, stem, leaves) that fit any stem point; stem points set height and lean, so any mix looks balanced. **Changed 2026-12-10 (owner decisions):** one vase of up to 15 flowers (bigger than before, same size whatever the count; the bouquet fills out and leans outward). When it's full, a new flower takes the oldest one's place, but the flower list (tap the vase) still shows every flower and message until it fades 14 days after it was placed. The candle cluster tops out at 9 (each candle the same size; new ones fill in further back); lighting past that keeps the glow going.
  - **Flowers (built 2026-11-17):** the vases group left of the stone, mirroring the candles on the right. Types for now: **rose, tulip, daisy, poppy**. The shared bloom timer is **14 days** from the latest flower; when it runs out the vases empty and the next flower starts a fresh bouquet. Table `flowers` (who placed it, which type, on which local day), timer in `gesture_timers` (`kind = 'flower'`); `place_flower()` and `flower_state()` mirror the candle functions. **Changed 2026-12-02 (owner decision):** each flower fades **14 days after it was placed** instead of sharing one timer, so a vase thins out naturally. The vases show the 15 freshest flowers still in bloom (a new flower in a full vase takes the oldest one's place), drawn oldest first; `bloom_until` is when the newest one fades. The sheet shows each flower's days left. No wilting stage yet. `gesture_timers` is no longer used for flowers (old rows are left in place).
  - **Incense:** one spot, up to **3 sticks**. **Built 2026-11-18:** a brass bowl in front of the stone, lit by press and hold like candles; shared **24-hour** timer from the latest stick; table `incense_sticks`, `light_incense()` and `incense_state()` mirror the candle functions. **Moved 2026-11-18:** the bowl sits on the grass right of the path, between the path and the candles, and its hover and tap area covers the sticks, smoke and bowl.
  - **Candle lifetime (built 2026-11-12):** the shared candle timer is **3 days** from the latest candle. When it runs out the cluster goes dark and the next candle starts a new one. Tables: `candles` (who lit, on which local day) and `gesture_timers` (one row per memorial and type).
  - **Refresh:** a new gesture of a type **refreshes the timer of every decoration of that type** in the garden (lighting a candle keeps all candles lit). When a type is at its cap, a new gesture only refreshes. Data model: one shared expiry per memorial per decoration type, plus the list of items and who added them.
  - **Per-visitor limit:** **one candle, one flower, and one incense stick per visitor per memorial per day** (visitor's local day, using the time-zone rule in §5), enforced in the database.
  - **Cat bed:** a companion cat chosen by the owner or family, **calico by default**, included in the share fee. Start with coat patterns (calico, tabby, ginger, black, tuxedo, grey) on one cat shape; different breed shapes later. The cat shape comes from a licensed vector pack or AI-assisted vector art. **Built 2026-12-10 (owner picks):** a code-drawn sleeping calico (not a vector pack, to match the cut-paper style) in a woven basket on the grass right of the candles where the screen is wide enough, and curled on top of the headstone on phones. Every garden has it by default; the owner can choose No companion on the Edit page (`memorials.companion`: `cat_calico` or `none`). Tapping it plays a petting animation (ear twitch, tail flick, slow breath; reduced motion brightens it instead). No count and no account. **Sparrow built 2026-12-10 (owner picks):** chosen over a robin and a bluebird. It perches on a small branch perch in the same spot as the basket and sits tucked on the stone on phones (body lowered, legs hidden). Detail: feathered notched tail, rust crown, grey cheek, dark eye stripe, streaked wing with a pale bar, faint breast streaks; the head is a plain circle on the body, with no neck shape. `memorials.companion` now also allows `bird_sparrow`. Tapping it ("Say hello to the sparrow") plays a hop, wing flutter and tail flick. **Corgi built 2026-12-10 (owner picks):** chosen over a generic dog in golden, black-and-white or brown. A plump red-and-white Pembroke (upright ears, white blaze, muzzle and paws, short front legs tucked under the chest, clipped tail) sleeping with its chin on its paws, in a soft round sage bed in the basket spot on computers and on top of the stone on phones. `memorials.companion` now also allows `dog_corgi`. Petting perks its ears and wiggles its rump. **Rabbit and coats built 2026-12-11 (owner request):** a brown loaf-shaped rabbit, ears laid flat along its back, cotton tail, asleep in a hay nest (straw-tufted mound) in the basket spot and on top of the stone on phones; petting twitches its ears and puffs its tail. Cat coats: calico (default), tabby, ginger, black, tuxedo, grey, all on the one cat shape. Corgi coats: red and white, and tricolor ("burnt": black saddle and head cap, tan cheeks, eyebrow dots and lower sides, white blaze, muzzle and paws). Rabbit coats (after owner review): brown, white, grey, black, and black and white (Dutch: dark face patches and rump, white blaze and saddle band); paws drawn attached under the chest and the nose kept inside the face. Birds (after owner review): the sparrow drawing became one songbird shape with a species palette, adding a robin (dark grey head with a thin white eye ring, brick-red breast, white under the tail) and an Eastern bluebird (blue head, back and wings, rust throat and breast, white belly); the animal is now called Bird. Stored as one value per coat (`cat_tabby`, `dog_corgi_tricolor`, `rabbit_dutch`, `bird_robin`, ...); the Edit page picks the animal first, with a small drawing of each, then the coat. The companion is part of the Edit form and saves with Save changes, with the rest of the form (2026-12-11; it used to save on tap, which mixed two save styles on one page). Leaving with unsaved changes asks Keep editing or Leave without saving; Cancel discards without asking. **Companion sounds built 2026-12-11 (owner picks from three rounds):** tapping plays a short, soft sound on the effects channel: a gentle meow for every cat coat, a single small-dog bark for the corgi, and each bird's own call. The owner chose no sound for the rabbit (rabbits are nearly silent; its squeals mean distress). **Idle movement built 2026-12-11:** every 7 to 15 s the companion stirs on its own, alternating two small movements per animal (cat: one ear flick, then a tail sway; bird: tail flip, then a head tilt (a look up, then down; replaced a body fluff that read as the bird growing and shrinking, owner review); corgi: one ear twitch, then a sigh; rabbit: one ear twitch, then a tail puff). Paused while the tab is hidden, off with reduced motion, silent, and never during petting. **Dog breeds built 2026-12-12 (owner picks, two review rounds):** the Corgi animal became **Dog**, and its second step is **Breed**: Corgi (default), Corgi tricolor, Golden Retriever, Labrador in yellow, black and chocolate, German Shepherd, Beagle, Dachshund, Pug, Husky, Border Collie, and Mixed breed. The corgis keep their own drawing; the others share one sleeping-dog drawing (`Dog.tsx`) whose body length, ears (prick, drop, long, folded), muzzle, tail, fur and markings come from `DOG_BREEDS` in `palette.ts`. All sleep in the sage bed on computers and on the stone on phones and use the corgi bark. Every tap replays the petting animation, even mid-animation (2026-12-12). Petting perks prick ears, lifts floppy ears and wags the tail; the idle stir flicks an ear (or lifts a floppy one) and sighs. Stored as `dog_<breed>` in `memorials.companion`. The app maps a companion value it doesn't know (from a newer deploy, seen by an older open tab) to the closest known one (`knownCompanion()`: unknown dog → `dog_mixed`, cat → `cat_calico`, bird → `bird_sparrow`, rabbit → `rabbit_brown`). New deploys: Vite writes `version.json` with the Cloudflare commit SHA; when a tab becomes visible the app fetches it (`no-store`) and, if it differs from the bundle's `__BUILD_ID__`, reloads at once unless the visitor is on an edit/new/settings/contact page, has a dialog open or is typing, in which case it reloads on the next route change. Dropped after review: French Bulldog (ears looked wrong), Poodle and Samoyed (the curly and fluffy coats didn't read well in this style). Next: a generic pet bed, then sounds and richer animations.
  - **No account needed for gestures** (candle, flower, incense, petting the cat, cleaning the stone): visitors get a silent **Supabase anonymous sign-in**, created behind Cloudflare Turnstile and capped per network address, so per-visitor limits work. Anonymous gestures are credited "A visitor"; if the person later signs up, the anonymous identity converts and keeps its credit (Google is linked to the same user with `linkIdentity`, and the profile takes the Google name and photo; if that Google account already exists, the app signs in to it and the anonymous gestures stay credited to "A visitor"). **An account is required for content:** notes, voice memos, photos, and a message on a flower.

### 6.4 Weathering & cleaning

- `grime_level = min(1, days_since_clean / FULL_DAYS)`, with `FULL_DAYS = 60`, eased with `level^0.8` so early growth shows up sooner. It's computed on the fly, so no cron job is needed.
  - Rendered opacity = `grime_level × MAX_OPACITY` (`MAX_OPACITY = 0.6`, so the name and dates stay readable).
  - Targets: faint moss is noticeable by **about day 7** (level ≈ 0.18), heavy by about day 30, and maxed by day 60.
  - Every value is a config constant in `core/weathering.ts`.
- Moss grows **only on the memorial stone and the ground immediately around it**, never on ledges, vessels, or other decorative surfaces.
- **Headstone (built 2026-12-03, owner choice):** a carved arch with visible thickness, a carved border and a small carved wreath tied with a bow (the leaf sprig read as wings; wreath picked 2026-12-03 over a rose and a dove), set back on one deep platform. Moss grows as lumpy, furry clumps from the stone's top edge and thickness, its foot, the platform's front edge and the carved groove (the platform counts as part of the stone), with faint specks on the face. The name and dates are etched Cinzel capitals; names fit on up to 3 lines inside the border, then middle names shorten to initials, and an ellipsis is the last resort. Hovering brightens the stone instead of lifting it. Lit from the upper right to match the sun. Moss starts 5 days after a cleaning (faint at a week).
- Drawn as layered moss, dirt, and lichen textures (SVG/PNG with alpha) over the stone, with opacity scaling with the level. A seeded random pattern per memorial keeps each stone's look consistent.
- **Clean:** ~~click the stone, confirm "Clean the stone?", and a wipe animation plays.~~ **Changed 2026-12-01 (owner choice):** press and hold the stone like the candle (Enter or Space on a keyboard); the moss thins while you hold and comes back if you let go early, then the wipe and a gleam play. No confirm dialog and no "stone is clean" toast; the garden shows the result. `clean_stone()` sets `last_cleaned_at = now()` and inserts into `cleanings`. Each visitor can clean a given memorial once per local day, only once it is shared. Free, no account needed (anonymous sign-in, §6.3).
- Days are counted from `coalesce(last_cleaned_at, published_at, created_at)`. `stone_state()` returns that start (`dirty_since`) and whether the caller cleaned today; the client computes the level, so stones keep growing moss between visits without any writes.
- Optional later: a "Recently tended by Alex, Sam, and 3 others" line.

### 6.5 Voice memos

- Recorded in the browser with MediaRecorder (Opus/WebM, falling back to AAC/MP4 on Safari). Live timer, hard stop at the limit, preview before posting.
- Flow: the client asks the API for an upload URL → the API checks the user's quota and the memorial's caps and returns a **signed R2 PUT URL** limited to the content type and a maximum size (about 1.5MB per 60s, 5MB per 3 min) → the client uploads → the client confirms → the row is set to visible.
- Playback uses short-lived signed GET URLs, so hidden or removed memos stop being playable.
- **Downloads:** only the memo's author and the memorial owner see a Download button. The API issues a signed GET URL with `Content-Disposition: attachment` only after checking the requester's role. Everyone else streams through the player with no download link. (A determined person can still record their screen; the terms of service forbid reusing other people's recordings.)
- Quota: free memos per (user, memorial) = 3, plus a per-memorial cap (MONETIZATION.md).
- Later: run speech-to-text for moderation and accessibility captions.

### 6.6 Memorial creation

- Requires sign-in. Limit 5 memorials per account (configurable; admins can raise it).
- Wizard: name and dates → epitaph → stone style → photo/bio (optional) → publish.
- **Duplicate check:** after the name and dates step, the wizard searches for likely matches (similar name using Postgres `pg_trgm`, plus overlapping dates). If any are found, it shows them: "Is this the person you're remembering? Rosa Martinez, 1932–2024." Links let the user visit that memorial (and, once caretakers ship, "Ask to help care for this memorial"). The user can still choose "No, create a new memorial."
- **Dates:** each date has a precision picker (exact date / month + year / year only / circa). The birth date is optional; at least the death year is required. The stone engraves whatever precision is given (e.g. "c. 1890 – 1952").
- Creating a memorial also creates its `memorial_slots` from the stone template.
- Ownership transfer and co-owners come later.
- **Orphaned memorials:** when an owner deletes their account, `owner_id` becomes NULL. The memorial stays public, and visitors can still write notes, decorate, and clean. Owner moderation passes to admins. An "Is this your family member? Request ownership" link sends a request to the admin queue (`reports` with `reason = ownership_request`), and an admin can reassign `owner_id`.

### 6.7 Moderation

- Owner: hide or unhide any note, memo, or photo on their memorial.
- Anyone signed in: report a memorial or any content (with Turnstile).
- Admin queue (`/admin`, `is_admin` only): review reports, remove content, suspend users. **Planned (2026-11-18):** `/admin/reports` first: open reports grouped by item with the content, memorial, reasons, details and report count; actions dismiss, hide, remove or suspend the writer, each requiring a reason and written to `admin_actions`. The database checks `is_admin`; Cloudflare Access is added in front at launch (§6.18). **Built 2026-11-18:** decisions are dismiss, remove, or remove and suspend (no separate admin "hide": the owner's hide can be undone by the owner, so the admin removes instead). `admin_report_queue()`, `admin_resolve_note_reports()`; a trigger makes `admin_actions` append-only. **Built 2026-12-09:** photos and voice memos can be reported the same way (Report in the photo viewer and on each memo; not your own; one report per person per item). `/admin/reports` lists them under "Reported photos and voice memos" with a preview the admin can see or play (admins can read every photo and memo through `is_active_admin()` in the read policies), and the same keep / remove / remove-and-suspend decisions with a logged reason (`admin_media_report_queue()`, `admin_resolve_media_reports()`). Removing sets the status to `removed`, so it disappears for everyone, but the file stays in R2 as evidence in case it has to be reported (for example to NCMEC); it still counts toward storage. **Built 2026-12-12 (owner request):** whole gardens and display names can be reported. "Report this garden" sits under the garden's name for everyone but the owner (shared gardens only); its reasons drop "Not about this person" and add "Fake, a joke, or about someone who is still alive". When reporting a note or voice memo, the form first asks "What would you like to report?": the note or memo, or the name on it (target `profile`, only for names shown on a visible note or memo in a shared garden; not your own). Names on flower credits can't be reported because flower credits don't say who left them. `/admin/reports` adds "Reported gardens" (keep, take down, or take down and suspend the owner; taking down sets `status = removed`, which hides it from visitors, and the owner sees a notice with a Contact us button and no Edit link) and "Reported names" (keep, reset to "Member", or reset and suspend; resets aren't counted against the person's 5 daily name changes). Functions: `admin_memorial_report_queue()`, `admin_resolve_memorial_reports()`, `admin_name_report_queue()`, `admin_resolve_name_reports()`. Admins are accounts with `profiles.is_admin`, which is only set by hand in the database.
- **Report alerts:** an email to the admin for each new report (later a daily digest if volume grows), sent through **Resend** (free plan: 3,000 a month, 100 a day; before a domain exists it sends from Resend's test address to the account's own email). After the domain is bought, Cloudflare Email Service can replace it for free sends to verified addresses. The key lives in a secret, never in code. **Moved 2026-12-10:** GitHub ran the scheduled job hours late, so alerts now run inside Supabase: pg_cron calls `private.send_alerts()` every 10 minutes, which sends through `pg_net` with the Resend key read from Vault (`resend_api_key`, `alert_email`, optional `site_url`). `pg_net` sends after the transaction, so items are stamped `alerted_at` when queued and logged in `private.alert_sends`; the next run reads Resend's answer from `net._http_response` and, on an error or no answer after 30 minutes, clears the stamps so they go out again. The queued request (with the key in its header) sits in `net.http_request_queue` for a moment, readable only by the database's admin roles. The GitHub job, its `alerts` environment and the Cloudflare `RESEND_API_KEY`/`ALERT_EMAIL` variables were deleted on 2026-12-09. **Built 2026-12-08 (retired):** `.github/workflows/alerts.yml` ran every 10 minutes (GitHub environment `alerts`: secrets `SUPABASE_DB_URL`, `RESEND_API_KEY`; variable `ALERT_EMAIL`). `supabase/alerts/send-alerts.mjs` gathers reports and contact messages that have no `alerted_at` yet, sends one plain-text summary from `onboarding@resend.dev`, and only then stamps `alerted_at`, so a failed send is retried on the next run. After the domain is bought and verified in Resend, change the sender to an address on it.
- Rate limits: notes 10/hour per user, reports 20/day, memorial creation 3/day, display name changes 5/day (M2, with reporting, so names can't be churned to dodge moderation).
- **Where limits live:** the browser writes straight to Supabase, so Cloudflare's rate limiting (§8.2) never sees those requests. Every per-user limit on a Supabase write must be enforced in the database (a function or trigger, like the 7-day time-zone rule), with pgTAP tests. Cloudflare limits cover only our own API routes. Supabase Auth has its own built-in limits for sign-in.
- **New-account limits** (first 24 hours after sign-up): at most 1 memorial, no voice memos, and at most 5 notes. This slows down throwaway spam accounts without bothering real users.
- The terms of service forbid memorials for living people and harassment, and a takedown request form covers both.

### 6.8 Auth

- Google OAuth through Supabase. **Google's own button (owner decision 2026-12-19):** the header and the "Sign in to…" panels use Google Identity Services (white rounded pill; "Sign in" in the header, "Sign in with Google" on panels). Google hands the site an ID token and the site passes it to Supabase (`signInWithIdToken`, or `linkIdentity` with the token for an anonymous visitor so their gestures stay theirs), so Google's screen shows the site's own address instead of `….supabase.co`. It only turns on at origins listed in the OAuth client's Authorized JavaScript origins (`adapters/google/config.ts`: emberlygrove.com, www, the pages.dev address, localhost:5173), because Google refuses any other origin; PR previews, and any page where Google's script fails to load, use the redirect sign-in. **Every sign-in uses it (2026-12-19):** the header, sign-in panels, Write a note, Record a memo, the flower message, Report, and Favorite (signed out, the heart opens a small window with Google's button and saves the favorite once you're signed in). All buttons share one Google setup per page. Google may personalize the button ("Sign in as …" with the person's photo) for someone already signed in to Google; the site can't read it, and the owner accepted it (2026-12-19). The CSP allows `https://accounts.google.com/gsi/`. The first sign-in creates a `profiles` row (trigger) with the default display name "First L."; the app then sends the browser's time zone through `set_time_zone()`.
- **Display name:** shown on notes, memos, and decorations ("Flowers from Alex C."). It can be changed in settings up to 5 times in any 24 hours (a trigger on `profiles` counts changes in `display_name_changes`, which keeps only the last day of timestamps and no names; admin resets are not counted), and is moderated like other content. The full Google name and email are never shown publicly.
- Other users' names are looked up with `public_display_names(user_ids)` (at most 100 ids per call, banned users omitted); the `profiles` table itself stays private to its owner.
- Browsing is anonymous. **Garden gestures need no account** (candles, flowers, incense, petting the cat, cleaning the stone) through a silent anonymous sign-in (§6.3). Signing in with Google is required to create or share a memorial, write notes, record memos, add photos, attach a message to a flower, or report.

### 6.9 Coin balance UI (superseded)

> Superseded by MONETIZATION.md: there are no coins or balances.

- When signed in, the header always shows a small gold coin icon with the balance (e.g. `◉ 1,240`).
- Clicking it opens the pack picker (500 / 1,000 / 2,000) and shows recent transactions read from the ledger.
- A brief "+1" animation plays when the daily visit coin is granted.

---

### 6.10 Premium stone styles & scenes (v1)

- v1 ships **1 free classic stone** plus **2–3 premium** stone/scene combinations (e.g. marble under a willow, slate by the sea, a mossy woodland stone). Each is a `stone_styles` row with its own slot template.
- In memorial settings, the owner (and caretakers, after launch) can preview any style live on their own garden. Under MONETIZATION.md all styles are included in the share fee for now. Switching back and forth between unlocked styles is free.
- Changing the stone style changes the slot layout. Active decorations move to the matching slot kind in the new layout. Any that don't fit stay "on the ground" until they expire, so nothing is lost.

### 6.11 Memory prompts (v1)

- The note composer shows a rotating, dismissible prompt ("Share a favorite meal you had together", "What would you tell them today?"). Clicking "Use this" pre-fills a gentle opening line.
- Prompts come from `memory_prompts`, filtered by memorial `kind` and `tradition`. About 30 ship at launch. They're never shown in a way that implies you _should_ write. **Built 2026-12-09:** 30 prompts ship in the locale file (`memorial.notes.prompts.items`, each a question, using the first name), not a `memory_prompts` table yet; move them to a table when the admin catalog editor or pet and tradition prompts arrive. **Changed 2026-12-09 (owner decisions):** ideas are opt-in. The note box starts plain with a **Give me an idea** button; tapping it shows a question and fills its opening line (cursor after it). **Another idea** always shows; it swaps both while the text is still just the opening line, and after the writer adds their own words it changes only the question, so it never deletes what they wrote. **×** closes the idea and keeps the text. Posted notes don't show the question (the opening line gives the context). No ideas in the voice memo recorder.

**Stone shapes and carvings (built 2026-12-13, owner picks from review pages r16–r18):** the owner picks a stone on the Edit page (saved with Save changes): Arch (default), Slab, Tablet, Serpentine, Gothic, Cross, Celtic cross, Japanese family pillar, and Chinese stele, plus a carving above the name: Wreath (default), None, Cross, Star of David, Crescent and star, Lotus, Dharma wheel, Om (the Om is a public-domain outline, not a font character, because phones lack the Devanagari font). The two crosses have no carving, so the Carving choice hides for them. Stored as `memorials.stone_shape` and `memorials.stone_carving` (check constraints; existing gardens keep arch + wreath). Every shape keeps moss, cleaning, etched lettering and the plinth; on phones the companion sits on that stone's top. Search result cards show a small drawing of the garden's stone (`StoneThumb`), which will stay as the stand-in when a garden has no photo. **Photos in results (2026-12-13):** cards show the photo the owner placed by the stone. At upload the browser also makes a preview (240 px on the long side, JPEG 0.78) and sends both as multipart `photo` + `thumb`; the Pages Function strips metadata from the preview, accepts it only if it is a JPEG of at most 64 KB and 320 px, stores it at `photos/<id>.thumb.jpg`, and counts its bytes in the photo's storage. `GET /api/photos/<id>?size=thumb` uses the same visibility check as the photo and falls back to the full photo for older uploads without a preview. Emptying the trash deletes the preview with its photo. A card falls back to the stone drawing when there is no photo by the stone or it can't be loaded (hidden, removed, or a draft). Dropped after review: boulder, heart (the companion clipped into its dip, and it squeezed the lettering). Tradition decorations (visitation stones, marigolds, diya and so on) are still to come; every carving and tradition item still needs review by people from that tradition before launch. **Edges (2026-12-15, owner review r21):** every edge facing up or right is drawn as its own face (tops lighter, sides darker) so each shape looks solid and its corners read; Gothic is a true pointed arch.

### 6.12 Cultural & religious traditions (v1)

- The owner can optionally set a **tradition** on the memorial. It adds tradition-specific decorations and stone motifs to the options, but never restricts anything.
- Initial set (each is just `decoration_types`/`stone_styles` rows plus art):

  | Tradition          | Additions                                                                                       |
  | ------------------ | ----------------------------------------------------------------------------------------------- |
  | Jewish             | Visitation stones (free gesture, small slot kind `stone`), Star of David motif, yahrzeit candle |
  | Christian          | Cross motif, rosary, lilies, votive candle                                                      |
  | Muslim             | Crescent motif, simple green myrtle/rosewater offering (no images on the stone)                 |
  | Buddhist           | Incense, lotus, offering bowl                                                                   |
  | Hindu              | Diya lamp, marigold garland                                                                     |
  | Día de los Muertos | Marigolds (cempasúchil), papel picado, ofrenda items, sugar skull                               |
  | Chinese ancestral  | Incense, fruit offering, joss paper motif (no burning animation by default)                     |
  | Secular/none       | Default set                                                                                     |

- **Review every tradition's items with people from that tradition before launch** to avoid getting them wrong or causing offense (see §12).
- Small, symbolic items that are culturally core (e.g. Jewish visitation stones) are **free**, per Tenet 1.

### 6.13 After launch (designed now, built later)

- **Family caretakers:** the owner sends an invite link (single-use, expires in 7 days). Caretakers can edit the bio, photos, and timeline, hide content, and change or unlock stone styles. They can't delete the memorial or manage caretakers. If the owner deletes their account, the longest-serving caretaker becomes the owner automatically, and the memorial is orphaned only if no caretakers exist.
- **Follow + anniversary reminders:** a "Follow" button on the memorial. Each follower can opt in separately to birthday and death-anniversary emails, which are off by default. Reminder text is gentle ("Today would have been Rosa's 90th birthday") and contains a link, never a sales pitch or coin offer (Tenet 1). Email goes through an `EmailProvider` adapter; the provider is undecided (Resend vs. Amazon SES).
- **Pet memorials:** `kind = pet`, a separate `/pets` browse section, pet stones (paw prints, wooden marker) and pet decorations (toy ball, food bowl, favorite blanket), with pet-specific memory prompts.

### 6.14 Search & sharing (SEO)

All public memorials are indexed (§2), and search is the main free source of new visitors.

- The **link-preview Worker** (§3) also serves search-engine-friendly HTML for `/m/:slug`:
  - Title: "In loving memory of Rosa Martinez (1932–2024) · Emberly Grove"
  - Description: the epitaph or start of the bio
  - Open Graph image: an auto-generated picture of the stone (rendered by the Worker or prebuilt)
  - `schema.org` structured data (`Person` with `birthDate`/`deathDate`)
- `sitemap.xml` of all public memorials, generated by a Worker on request and cached for a day. Also a `robots.txt`.
- Clean, permanent URLs: `/m/rosa-martinez-1932`. A slug never changes once published (renames keep the old address; redirects for a new address can come later). While a memorial is a draft, its slug follows the name and death year, so typos fixed before sharing fix the address. **Deleting (built 2026-12-02, owner decision):** owners can delete a draft from its Edit page after a confirm (`delete_draft()`, owner only, drafts only). Shared memorials can't be deleted yet, since that would also remove other visitors' notes and gestures; revisit with an archive or transfer option.
- Hidden, removed, and (later) private memorials return `noindex` and are left out of the sitemap.

### 6.15 Home page (`/`)

1. **Hero:** an illustrated garden scene using the current time-of-day lighting (**built 2026-12-09:** the real `GardenScene` inside the arched card, stone reading "Forever Loved" with a vase of three flowers, one incense stick and three candles; decorative and hidden from screen readers), a one-line welcome ("A quiet place to remember the people we love"), and two buttons: **Create a memorial** and **Find someone** (a search box that expands inline).
2. **Recently tended:** cards for memorials with recent visits, notes, or decorations. Only memorials with activity in the last 7 days are shown, ranked by activity with some randomness so the same few memorials don't always appear at the top.
3. **These gardens would love a visit:** shared gardens nobody has tended in 30 days (replaced New gardens on 2026-12-10).
4. **How it works:** three short illustrated steps (Create · Visit & write · Tend & decorate).
5. **A gentle place (built 2026-12-09):** three short promises: always free to visit, no ads ever, a new garden stays private until you share it.
6. Footer: About, Donate, Terms, Privacy, DMCA, Contact.

- Signed-in users also get a **"Your favorites"** row at the top. **Changed 2026-12-09 (owner request):** the Recently tended row is removed (and `recently_tended()` dropped); Your favorites has no subtitle; home section headings ("Your favorites", "These gardens would love a visit", "How it works") are larger, 30px on phones and 36px from 640px.
- **Built 2026-12-10 (owner request):** **Favorites:** a Favorite button (heart) beside Share on any shared garden; signed-in people only (visitors and signed-out people are asked to sign in). `public.favorites` (one row per person and garden, RLS: you see, add and remove only your own; only shared gardens; at most 500 per person). `my_favorites()` (security invoker) lists up to 50, newest first; gardens that are hidden or removed drop out. Favorites are private: nobody else, including the garden's owner, sees who favorited. **These gardens would love a visit:** `gardens_needing_love()` (security definer, like Recently tended) returns up to 10 shared gardens that were shared over 30 days ago and have had no candle, flower, incense, cleaning, visible note, memo or photo in 30 days, the longest-quiet first, in a side-scrolling row; hidden when there are none. It takes about 0.3 s with 20,000 gardens; past that, compute it hourly with pg_cron into a small table. **New gardens** is removed from the home page (owner request); search still finds every shared garden.
- Cards never show coin prices or sales pitches (Tenet 1).
- **Built 2026-12-08:** the hero's **Find someone** opens a search box in place and goes to `/browse?q=…`; **New gardens** shows the six most recently shared memorials; **How it works** has three short steps. Search (`search_memorials()`, a security-invoker function so the normal read rules apply) matches shared memorials by name, ignoring accents and case, tolerates small typos (`pg_trgm` word similarity), and ranks the closest names first; it needs 2–100 characters. **As you type (2026-12-12, owner request):** `/browse` searches about 300 ms after typing pauses (no extra library), keeps the previous results faded until the new ones arrive, and replaces the URL (`?q=`) rather than adding history entries; ~~the home box opens `/browse` after 2 letters and keeps focus and the cursor~~ **Changed 2026-12-15 (owner: jumping pages mid-typing was jarring):** the home box stays on the home page and shows up to 5 matching gardens in a list under it (photo or stone, name, years), after the same 300 ms pause. Clicking a suggestion opens that garden; Enter or Search goes to `/browse?q=…`. Arrow keys move through the list, Enter opens the highlighted one, Escape closes it. Built as an ARIA combobox with a listbox (`SearchForm suggest`); `/browse` keeps its results as you type. Owner research request: Find a Grave, Legacy.com and Forever Missed show a photo of the person beside each result. Cards show a small stone, the name, dates and the first line of the epitaph. **Recently tended (built 2026-12-09):** `recently_tended()` (security definer, because visitors can't read individual gestures) counts candles, flowers, incense, cleanings, visible notes, memos and photos from the last 7 days on shared gardens, ranks by the log of that count times a random factor (0.6–1.4) so busy gardens lead without the same few always on top, and returns up to 6 (12 at most). The row only appears when something was tended. **Still to come:** the signed-in Your gardens row.

### 6.16 Owner notifications (in-app)

- A bell icon in the header with an unread count, for memorial owners (and caretakers later).
- Events: new note, decoration placed, voice memo posted, stone cleaned (cleanings are grouped into one alert per day).
- Wording is gentle: "Alex C. left flowers for Rosa · 2h". Clicking an alert opens the memorial at that item.
- Similar events are grouped ("3 people lit candles for Rosa today"). Read state is stored in `notifications.read_at`. Alerts older than 90 days are deleted.
- Supabase Realtime can push alerts live; polling every 60 seconds is the fallback.
- **Built 2026-12-09 (owner decisions):** no bell on the garden page. A dot on the account menu button and a **Notifications** item with the unread count lead to `/notifications`, a list that marks everything read when opened; it polls every 60 seconds and on focus. Settings live in Profile settings → Notifications: New notes, New voice memos, Flowers with a message (on by default), and Daily summary (off by default: one notification per garden at or after 8 pm in the owner's time zone with other people's candles, flowers, incense and cleanings from the last day, via hourly pg_cron `daily-summaries`). Triggers on `notes`, `voice_memos` (when a memo becomes visible) and `flowers` (with a message) call `private.notify_owner()`, which skips drafts, the owner's own actions and switched-off kinds. `my_notifications()` lists 50, newest first, with the writer's display name, and drops notes or memos that were removed. No photo setting: only owners add photos. Email (option B) comes after the domain: same switches, and every email carries a "Change or stop these emails" link to them plus a one-click `List-Unsubscribe` header (Gmail and Yahoo sender rules).
- **Later:** an optional weekly email digest through the `EmailProvider` adapter (opt-in, with an unsubscribe link, following CAN-SPAM).

### 6.17 Sharing, guides & support

**Sharing (the main growth loop):**

- After publishing a memorial, a gentle screen says "Share Rosa's garden with family and friends," with buttons for Copy link, Text (SMS), WhatsApp, Email, and Facebook. On phones, the native share sheet (`navigator.share`) is used.
- The memorial page has a Share button. Shared links show the stone preview image and name (§6.14).
- After someone leaves a note, a small, dismissible "Invite others to leave a note" link. Never a pop-up and never repeated.

**Guides (`/guides/*`):** a handful of static, genuinely helpful articles written in Markdown/MDX, built at compile time and indexed: "How to write a eulogy", "Ways to remember a loved one on their birthday", "How to talk to children about loss", "Remembering a pet". Each ends with a soft "Create a memorial" link. **Built 2026-12-09:** six guides at `/guides` (eulogy, what to write in a note, epitaph, birthdays and anniversaries, talking to children, remembering a pet), linked from the footer, the Help page and the epitaph field. Text lives in the locale file (`guides.items`), structure in `core/guides.ts`. Owner decision: no "not medical advice" line or crisis number on the guides; the guides stay practical and personal, and the Terms carry one general "not professional advice" clause.

**Support (contact form, `/contact`):**

- Fields: email (pre-filled if signed in), category, subject, message, and an optional memorial link. Protected by Turnstile and limited to 3 per hour per IP or user.
- The form posts to the API, which saves a `support_requests` row and forwards a copy to the project inbox using **Cloudflare Email Workers** (`send_email` binding to a verified address, free). Replies are sent from the project Gmail.
- A short **Help/FAQ page** next to the form answers the common questions first: coins and refunds, how to delete content, how to report a memorial, ownership requests.
- Target: reply within 2 business days.
- **Built 2026-12-08:** `/contact` (email, category, subject, message, optional garden link) and `/help` (eight common questions as tap-to-open answers), linked from the footer. Visitors without an account send through the usual Turnstile-backed visitor session; `submit_support_request()` saves a `support_requests` row (3 per hour per sender) that only admins can read. Until email forwarding exists, read new requests in Supabase → Table Editor → `support_requests`. Forwarding to the project inbox will use Resend, like report alerts, once the account is set up. Categories: help, a problem with a garden, a garden for my family member (ownership), privacy, payments, other.

### 6.18 Admin tools (`/admin`, behind Cloudflare Access + `is_admin`)

- **Reports queue:** open reports, a preview of the reported content, and actions (dismiss, hide, remove, suspend author), each requiring a reason.
- **User lookup:** search by display name, email, or ID. Shows the user's memorials, notes, memos, decorations, coin balance, and ledger history. Actions: suspend/unsuspend, ban (removes their content), and **coin adjustment** (positive or negative with a required reason, written as an `admin_adjust` ledger row).
- **Payments:** recent purchases, refunds, and disputes from `payments`, with links to the Stripe dashboard. A **Refund** action calls Stripe and also adds a matching negative ledger row for the pack's unspent coins (within the 14-day, unspent policy).
- **Catalog editor:** forms for `decoration_types`, `stone_styles` (including uploading slot-template JSON and art), `coin_packs` (display only; prices change in Stripe), and `memory_prompts`. Changes take effect without a redeploy.
- **Support inbox:** `support_requests` list with status, linked to the user and memorial.
- **Stats dashboard:** daily and weekly sign-ups, new memorials, notes, voice memos, coins sold vs. spent, revenue (net of Stripe fees), and **usage against free-plan limits** (DB size vs. 500MB, R2 storage vs. 10GB, Worker requests vs. 100k/day). Computed with SQL views and a nightly materialized refresh.
- **Audit log:** every action above writes an `admin_actions` row (who, what, target, reason, before/after). The table is append-only, and nobody can edit or delete rows, including admins.

## 7. Visual design

### 7.0 Art direction: "cozy memorial garden"

**The feeling:** a quiet country churchyard at golden hour, somewhere you'd _want_ to linger. Warm, soft, hand-made, and comforting rather than somber. Mood reference: the cozy, lived-in warmth of farming and life-sim games, **but smooth and layered, never pixelated**, and in our own original style. Research and the rejected alternatives are in [VISUAL_DIRECTION.md](VISUAL_DIRECTION.md).

**What that means in practice:**

- **Illustration style (decided 2026-11-10): layered paper garden.** The scene is built from a few flat, layered vector shapes (backdrop, hedge, wall, stone, ground, branch) with a subtle paper grain and soft gradient shading. Light is painterly (warm glow, dappled sun, candlelight), but the art is not hand-painted. No outlines, no pixel art, no photorealism, no painted raster backgrounds.
- **Composable objects:** everything in the garden is an SVG object that snaps into a slot. The scene has slots (beside the stone, in front, on the wall); objects such as a vase, candle holder, or lantern have their own slots for parts (flowers in the vase mouth, a flame on the wick). A decoration is drawn as an object plus its parts, so a small art library makes many combinations, and the scene's light applies to all of them at every time of day. See §6.3.
- **Scene:** each grave sits in a small garden vignette (grass, a little path, a tree branch or hedge at the edge), not a stone floating on a blank page. On phones, where the canopy reaches down beside the stone, it stays in the top corners and every branch ends inside its own leaves (no bare tips pointing toward the stone).
- **Ambient life (subtle, optional):** grass swaying slightly, a few fireflies at dusk, a petal drifting down, candle flames flickering. All of it can be turned off and respects `prefers-reduced-motion`.
- **Time of day (v1):** the scene's light follows the visitor's local time. There are five looks: morning (cool, soft), day (bright), golden hour (warm), evening (dusk blue, with candles and lights glowing more strongly, and 5–8 fireflies), and night (deep blue, with 12–16 brighter fireflies). Each is a set of color layers and a gradient over the same art, with no separate artwork. The look is computed when the page loads, blended between the two nearest keyframes, and stays fixed until the next page load. Visitors can pin a look in settings.
- **Interface:** rounded corners (12–16px), soft shadows, paper-textured note cards, and friendly rounded type. The interface feels like stationery and wood, not a dashboard.
- **Motion:** slow, soft springs, small "settle" effects (a flower pot sinks gently into place, a note card rustles when it lifts). Never flashy or bouncy.
- **Tactile feedback (added 2026-11-18, owner request):** every touch gets an immediate physical response and every completed gesture gets its own small landing, standing in for haptics (the web can't vibrate on iPhone). Pressed objects sink; hold rings fill with ease-out, brighten near the end, drain back on early release and swell away on completion; flames pop with a small overshoot and sparks; flowers drop in with a vase wobble and lift out on Undo; a gleam follows the stone wipe; repeat taps on a once-a-day gesture glow instead of shaking (a shake reads as an error); strings swing with momentum, stretch at their ends, wiggle a clothespin on tap and clip a newly posted note; buttons dip when pressed (`press` utility in `styles/global.css`). Overshoots stay small (at most about 12% scale or 5px) to keep this calm. Built with CSS keyframes and transitions like the rest of the garden's SVG animation; reduced motion swaps each for a brightness change or nothing. Real vibration was left out because it doesn't work on iPhone; sound is described below. **Refined 2026-12-01 (owner feedback):** the candle flame catches during the hold (a tiny flame grows on the next candle, which fades in if needed, on the same timing as the ring) and wanes at the ring's drain speed on early release (the preview belongs to that one candle; when it lights, no preview appears on the next slot); the "already done today" response brightens the object's own light source (the candle's glow swells and wanes slowly; the incense ember brightens and its smoke thickens; the stone brightens slightly) instead of a filter halo, which read as a shadow and shifted color; any press on a done-today candle or incense sinks it; notes swing when the string pulls out and back in; a posted note flies from the composer onto the line (FLIP from the composer's rectangle), the twine dips and the neighbors swing.
- **Performance (2026-12-15):** the garden must stay smooth when panels open and while things move. Don't use CSS `:has()` (any DOM change makes it restyle the whole garden); mirror states onto `[data-garden]` attributes instead (`useGardenStates`). Keep full-screen effects (grain) and the canopy in their own `.garden-layer` SVGs so they don't repaint the rest. Falling leaves and fireflies are separate HTML layers animated with `transform`/`opacity` only (Web Animations API), so the compositor thread keeps them moving while the main thread is busy. Candle flames work the same way (`CandleFlames.tsx`, 2026-12-16): each flame is a small HTML layer over its wick, and the layer copies the candle cluster's hover, focus, press and hold lift so the flames stay on the wicks. The lighting flame, sparks and glow stay in the SVG because they only play right after a tap. Still in the SVG: incense smoke (5.2 s drift) and flower sway (7 s), where a brief pause is hard to see. Companions have no idle loop; they only move when petted. Animations behind open panels keep running.
- **UI motion (owner picks 2026-12-14, review pages r19 and r20):** small, quick motions on everyday controls, all CSS in `styles/global.css` and all off with reduced motion. Entrances ease out; exits are shorter. Favorite: the heart fills with one small pop. Share: petals (rose, gold, blush) drift up from Copy link, and from the whole bottom edge when a draft is first shared; confetti was rejected as too celebratory. Copy link's text eases into Copied. Invalid fields nudge on every failed try; form messages fade in. Home sections below the hero rise in as they scroll into view. Loading placeholders only appear after half a second. Share on a computer opens the site's share window (with Share… for the system menu); phones go straight to their share sheet, and petals rise from the Share button after a completed share (the site can't see which option was picked; a closed sheet plays nothing). Lists (search results, My gardens, menu rows) rise in 30 ms apart; the garden page and the home and garden titles rise in line by line. Menus grow out of their button: a button-sized pill appears just under it and grows into the menu (280 ms in, 180 ms out), never covering the button, and they don't lock page scrolling. Dialogs, phone sheets and the life story drawer open in 250 ms (owner decision 2026-12-15; were 320–380 ms). Icons that change state cross-fade with scale and blur (music button). The search box clears with a per-word dissolve. Native form dropdowns (the Contact topic) stay native. Loading shapes (the garden, Your gardens) fade out over the page for 200 ms as it fades in (2026-12-16). Counts on the keepsake labels and the notes filter roll in when they change (up when growing, down when shrinking, 260 ms; 2026-12-16). Hand-test list: `docs/MOTION_CHECKLIST.md`.
- **Sound (owner decisions 2026-12-04):** sound is on by default. Each gesture has one short, clean sound: a soft drop for a flower, a small fire woosh for a candle, a quieter low strike for incense, a muffled brush for cleaning, and a soft page flip when photos, notes, voice memos or the life story open (the same flip reversed when they close). Sounds play the moment the gesture completes, with the optimistic visual. Quiet piano music ("Vaporware") loops and fades in after the visitor's first tap, click or key press on a memorial page, because browsers block sound before that. A music-note button in the header (garden pages only) opens a small menu with two switches, **Music** and **Sound effects** (owner pick 2026-12-08, over one mute-all button, two header buttons, or effects that can't be turned off). Both start on, each is remembered on that device, and the note shows a slash while music is off. An earlier "all sound off" choice turns both off. The owner rejected realistic field recordings (they had background noise) in favor of clean, stylized sounds. Files are in `apps/web/public/sounds/` and listed in `docs/ASSETS.md`; playback uses Howler.js behind `SoundPlayer` (`core/sound.ts`, `adapters/howler.ts`). Birdsong or wind ambience comes after launch.
- **Memorial page layout (owner pick 2026-12-07, "plaque"):** the header floats over the top of the garden (soft dark fade, light brand and buttons) and turns solid warm paper after scrolling; it never hides, because phones can't hover to bring it back. The page below the garden is warm paper, and the name, dates, epitaph and Share sit on a letter-style card (gold inner border, leaf ornament) that overlaps the garden's bottom edge on screens 48rem and wider and sits below the phone toolbar on smaller ones. On garden pages the header's contents reach the screen edges (1rem in, like the keepsakes on the garden's sides) instead of the centered 1280px column, so the brand and Sign in line up with Photos and Notes on wide screens (owner pick 2026-12-09). Pages without a garden keep a normal header.
- **Avoid:** pixelation, neon colors, harsh black, gamified pressure (streak counters, "only 2 left!"), cartoonish exaggeration.

A warm, light, neutral palette, like soft morning sun on old stone and moss.

| Token        | Hex       | Use                              |
| ------------ | --------- | -------------------------------- |
| `bg`         | `#F7F5F0` | page background (warm off-white) |
| `surface`    | `#FFFFFF` | cards, notes                     |
| `stone`      | `#C9C6BF` | gravestone base                  |
| `stone-dark` | `#8E8A82` | engraving, borders               |
| `ink`        | `#2F2E2B` | body text                        |
| `muted`      | `#6E6B65` | secondary text                   |
| `sage`       | `#8FA58A` | primary accent, "mine" tabs      |
| `gold`       | `#C8A96A` | coins, candlelight               |
| `rose`       | `#C98F8F` | flowers, sparing use             |
| `moss`       | `#7E9461` | grass, moss accents              |
| `wood`       | `#A47C5B` | frames, signposts, warm details  |
| `sky`        | `#DCE6E8` | scene backdrop (morning)         |

- ~~Fonts: Fraunces and Nunito.~~ **Changed 2026-12-15 (owner pick, "paper on stone", review r24 B2):** headings in _Young Serif_, interface text in _Karla_, stone lettering stays _Cinzel_. All self-hosted through Fontsource (SIL Open Font License).
- **Interface look, "paper on stone" (owner pick 2026-12-15, review pages r23–r24):** everything around the garden is paper on limestone. Page background limestone grey, text granite, actions moss green; colours are defined in OKLCH and gradients blend `in oklch`. Garden lists, How it works, the garden's name card, the home welcome and desktop windows are paper slips with a thin carved groove inside the edge (from the headstone) and a strip of tape at the top; slips in a list tilt slightly, alternating. **Only the paper tilts (2026-12-17, owner pick, review r25):** a rotated box blurs its text and buttons, so the tilt sits on a paper layer behind the content (`--paper-tilt` on a `::before`/`::after` with the card colour, groove, shadow and tape), and the words and buttons stay straight and sharp. Form panels, settings, help answers and notifications are paper panels with the groove but no tape or tilt. Buttons have small square corners (3 px) with a ledge shadow, no pills. On the home page the welcome note is taped over a full-width garden; on phones it sits under it. Borders are a see-through tint of the text colour, not a solid hex. Nested corners use inner radius = outer radius − padding. Icons in bold buttons use a 2.25 stroke to match the text. No all-caps labels and no "·" joined details (Your gardens shows a Draft badge). Rejected: A (carved stone, cleaner but less personal), B in airmail blue, C (garden markers), and the punched-hole dot on B's buttons. The directions, tools and reasoning are collected in `docs/DESIGN_DECISIONS.md`.
- Accessibility target: WCAG 2.2 AA. Check text contrast on `bg` (the `muted` color must pass).
- Dark mode: later (an "evening" theme with candlelight).

### 7.1 Responsive design (Tenet 2)

**Approach:** design mobile-first, then enhance for larger screens. Layouts respond to the space available, not to the device type.

| Width       | Tailwind   | Layout                                                                                                                                                                      |
| ----------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 320–639px   | base       | Single column. The grave scene fills the width; notes, memos, and life story are stacked sections with sticky section tabs. Header collapses to logo + coin balance + menu. |
| 640–1023px  | `sm`/`md`  | Grave scene larger; notes shown as a 2-column stack; gallery as a 3-column grid.                                                                                            |
| 1024–1279px | `lg`       | Two columns: grave scene stays fixed (sticky) on the left, scrollable notes, memos, and life story on the right.                                                            |
| ≥1280px     | `xl`/`2xl` | Same as `lg` with a max content width (~1280px) and generous margins, so it never stretches edge to edge on ultrawide monitors.                                             |

**Rules:**

- **Minimum supported width is 320px.** No horizontal scrolling at any width from 320px to 2560px or more.
- **The grave scene is an SVG with a fixed `viewBox`**, so it scales cleanly. Decoration slots are positioned as percentages of the scene, never in fixed pixels.
- **Use container queries** (`@container`) for components like note cards, slots, and dialogs, so a component adapts to its own container, not just the window.
- **Fluid type and spacing:** `clamp()` for headings and the name engraved on the stone.
- **Every hover interaction has a touch equivalent:**

  | Interaction      | Mouse              | Touch                                                      | Keyboard                 |
  | ---------------- | ------------------ | ---------------------------------------------------------- | ------------------------ |
  | Note lift + date | Hover              | Tap selects (lifts and shows the date); tap again opens it | Focus lifts, Enter opens |
  | Decoration slot  | Hover glow + label | Tap shows the glow + label sheet; button confirms          | Focus + Enter            |
  | Filled slot info | Hover tooltip      | Tap shows a bottom sheet                                   | Focus shows the tooltip  |
  | Clean stone      | Click              | Tap                                                        | Enter                    |

  Detect with `@media (hover: hover) and (pointer: fine)`, not with screen width.

- **Touch targets are at least 44×44px**, including small decoration slots (expand the hit area invisibly if needed).
- **Dialogs:** a centered modal on `md` and up, a bottom sheet on small screens. **Letter style (owner pick 2026-12-03):** warm grain paper with a thin gold inner border, a centered title with a small leaf ornament under it and centered description, gold-tinted inner tiles, squarer primary buttons, dotted-underline quiet buttons, and a warm dimming behind. Applies to every `Dialog` (flower sheet, note composer and note view, share, delete-draft, report); side drawers are unchanged. The frame stays still and only an inner area (`[data-sheet-body]`) scrolls, so tall content never slides across the frame.
- **Respect safe areas** (`env(safe-area-inset-*)`) on phones with notches and home indicators. Use `dvh` units, not `vh`, so mobile browser toolbars don't cut off content. The garden itself uses `svh` (the height with toolbars showing), so it keeps its size and canopy while the toolbars slide away during scrolling.
- **Landscape phones** (short height): the grave scene height is capped so the note stack stays reachable.
- **Images** use `srcset`/`sizes` with responsive variants so phones don't download desktop-sized photos.
- **The voice recorder** works on mobile Safari and Chrome, including the microphone-permission flow.

**Testing:** every UI change is checked at **360×800, 390×844 (iPhone), 768×1024, 1280×800, and 1920×1080**, plus one landscape phone size (844×390). Playwright end-to-end tests run on both a mobile viewport (touch) and a desktop viewport. Before launch, test on real iOS Safari and Android Chrome devices.

### 7.2 Libraries & assets (Tenet 6)

**Approved starting set** (all free and open source, MIT or similar):

| Need                                | Library                                                                 | Notes                                                                                                                                                                                                                             |
| ----------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Accessible UI primitives            | **shadcn/ui** (built on **Radix UI**)                                   | Copies component code into the repo, so we fully restyle it to the cozy look                                                                                                                                                      |
| Bottom sheets (mobile)              | **Radix Dialog** (shadcn `Dialog`), styled as a bottom sheet below `md` | Vaul was dropped: its repo is marked unmaintained, which fails rule 1 below. Add drag-to-dismiss later only if users want it                                                                                                      |
| UI animation                        | **Motion** (Framer Motion)                                              | Note lift, dialog transitions, slot fills                                                                                                                                                                                         |
| Illustrated, interactive animations | **Rive** (`@rive-app/react-canvas`)                                     | Candle flicker, flowers blooming, cleaning wipe. Files are small, and animations can react to hover and clicks. The free editor tier is enough                                                                                    |
| Simple vector animations            | **Lottie** (`lottie-react`)                                             | Alternative to Rive. Large marketplace of ready-made animations at LottieFiles                                                                                                                                                    |
| Ambient particles                   | **tsParticles** (slim build)                                            | Fireflies, drifting petals. Keep particle counts low on mobile                                                                                                                                                                    |
| Icons                               | **Lucide**                                                              | Clean, rounded, consistent                                                                                                                                                                                                        |
| Toasts                              | **Sonner**                                                              | "Flowers placed 🌸"                                                                                                                                                                                                               |
| Forms + validation                  | **React Hook Form** + **Zod**                                           | Zod schemas shared with the API                                                                                                                                                                                                   |
| Data fetching                       | **TanStack Query**                                                      | Caching, optimistic updates                                                                                                                                                                                                       |
| Voice memo waveform                 | **wavesurfer.js**                                                       | Pretty waveform player                                                                                                                                                                                                            |
| Photo gallery / carousel            | **Embla Carousel**                                                      | Light, touch-friendly                                                                                                                                                                                                             |
| Fonts                               | **Fontsource**                                                          | Self-hosted Google Fonts, so we don't call Google from the browser                                                                                                                                                                |
| Payments (server)                   | **stripe** (official Node/Workers SDK)                                  | Pages Functions only (`functions/adapters/stripe.ts`): Checkout Sessions and webhook signature checks with Web Crypto. Adds about 130 KB gzipped to the Functions bundle                                                          |
| Sound                               | **Howler.js**                                                           | Gesture sounds and music. Its last release (2.2.4) is from 2023, older than rule 1 allows, but it was approved before that rule, is the most-used web audio library, and is wrapped by `adapters/howler.ts` so it can be swapped. |

**Art assets** (the biggest factor in the "cozy" look):

- **Option A (recommended start): licensed asset packs.** Flat, layered **vector** (SVG) environment and prop packs from itch.io, Creative Market, or Envato that match §7.0 (no outlines, no pixel art), plus free textures (paper, watercolor) from sites like Poly Haven or Unsplash. **Check every license for commercial web use, and record it in `docs/ASSETS.md`.**
- **Option B: commission an illustrator** for a consistent signature style (stones, decorations, scene backgrounds). Do this once the site has traction.
- **Option C: AI-assisted art**, edited by hand for consistency. Check the tool's terms for commercial use, and be aware that AI-generated images may not be protected by copyright.
- **SVG for everything in the scene** (scales well at every screen size, per Tenet 2), drawn in a vector tool (Figma, Affinity Designer, or Inkscape) rather than hand-coded, and exported without baked-in lighting. Animations in Rive. WebP/AVIF only for photos.

**Rules for adding a library:**

1. It's actively maintained (a release within the last year) and widely used.
2. It has a permissive license (MIT, Apache-2.0, BSD, ISC). No GPL in the frontend bundle.
3. It meets our accessibility and responsive tenets, or we can wrap it so it does.
4. Its bundle-size impact is reasonable. Check bundlephobia and prefer tree-shakeable libraries. Load heavy ones lazily (Rive, wavesurfer, and tsParticles only load on memorial pages).
5. It isn't added for something trivial (if a utility is under about 20 lines of our own code, write it).
6. Pin versions through the lockfile, and let Renovate or Dependabot open update PRs.
7. Add it to the table above in the same PR.

---

## 8. Security, privacy & compliance

> Not legal advice. Before turning on Stripe live mode, do a one-hour review with a lawyer covering the terms of service, privacy policy, and coin terms.

### 8.1 Application security

- **RLS on every table**, with tests (§11). Clients get the anon key only. The service-role key lives only in server secrets (`wrangler secret`), never in the browser bundle or the repo.
- Coin, decoration, cleaning, unlock, and daily-reward writes happen **only** through SECURITY DEFINER functions with a fixed `search_path`, input validation, and per-user locks.
- Run **Supabase's security advisor** (database linter) before every release, and fix all errors and warnings. Locally, run Supabase's [splinter](https://github.com/supabase/splinter) SQL against `pnpm db:start` inside a rolled-back transaction. **Accepted warnings (2026-12-07):** "SECURITY DEFINER function executable by anon/authenticated" for the RPCs that _are_ the API: the gesture writes (`light_candle`, `place_flower`, `undo_flower`, `light_incense`, `clean_stone`), the state reads that summarize tables visitors can't read row by row (`candle_state`, `flower_state`, `flower_credits`, `incense_state`, `stone_state`, `public_display_names`), owner actions (`publish_memorial`, `begin_share_checkout`, `set_memorial_resting`, `delete_resting_garden`, `restore_deleted_garden`, `delete_draft`, `set_stone_photo`, `set_note_hidden`, `set_flower_message_hidden`, `set_time_zone`), `report_content`, `submit_support_request`, `delete_my_account`, `gardens_needing_love` (returns only shared gardens, never who tended them; `recently_tended` was dropped 2026-12-09), `is_active_admin` (a yes/no for the caller, used by read policies), `memorial_is_resting` (a yes/no for a slug, so visitors see the resting page; reveals nothing else), the memo RPCs (`reserve_memo_upload`, `set_memo_waveform`, `confirm_memo_upload`, `delete_memo`, `set_memo_hidden`), the photo RPCs (`reserve_photo_upload`, `confirm_photo_upload`, `delete_photo`, `set_photo_hidden`, `take_media_trash`), and the admin RPCs, which check `is_admin` inside. Each validates its caller and input and has a fixed `search_path`. Any new definer function must be added to this list on purpose. "Unused index" notices are ignored until there is real traffic. **Hosted report (2026-12-08):** no errors. Also accepted: "Anonymous Access Policies" on tables whose policies match `authenticated` — anonymous visitors use that role on purpose (gestures need no account), and each of those policies only shows a person their own rows or needs `is_admin`; "RLS enabled, no policy" on `app_settings`, `media_trash` and `display_name_changes`, which only database functions touch. Fixed: `public.rls_auto_enable()`, created on the hosted project by the dashboard's automatic-RLS setting, was callable through the API; its EXECUTE is revoked (`20261209000100`). "Leaked password protection" only matters for email-and-password sign-in, which the site doesn't use; turning off the Email provider removes password sign-up entirely.
- **Stripe:** use hosted Checkout only, so card data never touches our servers. This keeps PCI scope minimal (the simplest self-assessment form, SAQ A). Verify webhook signatures, process each event only once, and never trust amounts sent by the client. Stripe Radar (basic fraud screening) is on by default. **Built 2026-12-17 (share checkout, test mode):** `POST /api/share/checkout` (Pages Function) checks the caller with their own Supabase token through `begin_share_checkout()` (owner, signed in, not anonymous, draft only) and creates a Checkout Session with the share price; the memorial and user ids go in the session metadata from the database, never from the request. `POST /api/stripe/webhook` verifies the `stripe-signature` header with the Stripe SDK (Web Crypto) and passes `checkout.session.completed`, `charge.refunded` and `charge.dispute.created` to `record_share_payment()`, `record_share_refund()` and `record_share_dispute()`, which only `service_role` can run (the function uses `SUPABASE_SECRET_KEY`). Each is idempotent on the Stripe event id; a paid session publishes the draft, a refund leaves it shared, a chargeback returns it to a draft. Stripe can send the chargeback before the payment (the 0259 test card does), so a chargeback with no purchase yet is kept in the ledger by its payment intent, and the later payment then records the purchase without sharing the garden (2026-12-17). The Stripe mode comes from the key's prefix (`rk_test_`/`sk_test_` or `_live_`); events from the other mode are acknowledged and ignored. **In test mode only admins can check out**, because previews and the live site share one database and test cards are free. Live mode stays closed until a live price is added to `SHARE_PRICES` in `functions/share.ts`. Share greys out while the browser heads to Stripe and comes back on if the browser restores the page from its back-forward cache. The key is a restricted key with only Checkout Sessions: Write.
- **Built 2026-12-09 (owner decisions): photo by the stone.** Only the garden's owner places one, one at a time; placing another swaps it. From the photo viewer: **Place by the stone** / **Take back from the stone**. In the garden it's a small print with a rippled (deckle) paper edge, tilted 3° and leaning back against the lower stone face below the dates, standing on the platform left of the incense, with a contact shadow and a soft cast shadow to the left (light from the upper right), and the scene's light and dusk applied over the photo. It lifts on hover and sinks on press like the other objects; tapping it opens the photo (owners also get Take back). `memorials.stone_photo_id` (cleared when the photo is deleted), set only through `set_stone_photo()` (owner only, visible photos of that garden). A hidden photo leaves the stone until shown again. **Planned: photo at the grave (owner idea 2026-12-09).** From the photo viewer, the owner can choose **Place by the stone** (working wording). The photo then appears in the garden as a small decorative photo card (a framed print with a soft paper border) standing on the ground and leaning against the headstone, lit like the other objects. Open questions: who can place one (owner only, like uploads), how many at once, where it sits so it doesn't cover the vase, candles, incense or the name, and how it's taken back.
- **Uploads:** signed URLs with size and content-type limits, randomized object keys, and photos re-encoded with EXIF data stripped (removes GPS location). **Voice memo waveform (owner request 2026-12-09, built):** like iMessage voice messages. When the recorder stops, the browser decodes the recording and measures 48 loudness bars (0–100, loudest = 100); the upload sends them and `set_memo_waveform()` saves them on the pending memo (16–96 bars, can't change after confirming). Each memo shows a round play/pause button, the bars (stone color, filling with the primary color as it plays; tap or drag to jump) and the time, drawn by wavesurfer.js from the saved bars so nothing is downloaded until play. Memos without saved bars show a soft flat line. **Built for photos 2026-12-08:** only the memorial's owner adds photos (signed in, not anonymous). The browser resizes each photo to at most 2048 px and re-encodes it as JPEG; `POST /api/photos` (Pages Function) checks it really is a JPEG under 3 MB, reads its real size, strips every metadata segment (EXIF/GPS, XMP, comments), reserves a row with `reserve_photo_upload()` using the person's own Supabase token (so the database checks ownership and limits), stores it in R2 under `photos/<id>.jpg`, then confirms it. `GET /api/photos/<id>` streams a photo only when the database (asked with the visitor's own token, or the public key) says that person may see it: visible photos on shared gardens for everyone, plus hidden and draft photos for the owner. Limits: 60 photos per memorial, 30 uploads per person per day, and a storage cap (default 9 GB, changed by an admin with a logged reason) checked under a lock. Deleted photos, photos of deleted drafts and uploads abandoned for an hour go to `media_trash` and are removed from R2 by the next upload or delete. Storage use is on `/admin/reports`, and the alerts job emails at the warning level (7 GB) and when full.
- **Input:** validate everything with Zod on the server. Notes are rendered as plain text (never as raw HTML), and any rich formatting is a strict allowlisted subset.
- **Turnstile** on note, memo, and report submissions and on memorial creation. **Decision 2026-12-09 (owner): not adding per-action Turnstile for now.** Supabase already verifies Turnstile server-side for every visitor (anonymous) account; notes, memos, reports and memorials need a Google account, which can't be mass-created cheaply, and each has a database limit (notes 10/hour, reports 20/day, memorials 3/day, memos 10/day). Moderation (owner hide, reports with email alerts, admin remove and suspend) covers a spammer with a few real accounts. Revisit if spam appears: first lower limits for accounts younger than a day, then route those writes through a Pages Function that checks a Turnstile token. **Status 2026-12-08:** Turnstile guards the visitor (anonymous) sign-in, which every account-free write goes through: gestures and contact messages. Notes, reports and memorials need a Google account, are rate-limited in the database, and are not yet Turnstile-checked, because a Turnstile token has to be verified on a server with the secret key and these writes go straight to Supabase. Closing the gap means sending them through a Pages Function that verifies the token (secret `TURNSTILE_SECRET_KEY`) and then calls the database, with direct inserts revoked.

### 8.2 Edge & platform protection (Cloudflare, free plan)

- **WAF free managed rules** turned on for the domain.
- **Rate limiting:** a rule on `/api/*`, plus per-user limits in the database (§6.7). Requests from the browser to Supabase don't pass through Cloudflare, so those limits must be in the database.
- **Security headers** through the Pages `_headers` file:
  - `Content-Security-Policy` (scripts from self + allowed CDNs only; `frame-ancestors 'none'`)
  - `Strict-Transport-Security`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy` (microphone allowed only on our own origin, for voice memos)
- **Always use HTTPS**, with TLS 1.2 as the minimum.
- Bot Fight Mode turned on.

### 8.3 Code & supply chain

- **Dependabot** for vulnerable-dependency alerts and update PRs.
- **gitleaks** for secret scanning, run as a pre-commit hook and in CI. The repo is public, so also turn on GitHub's free **secret scanning and push protection** (Settings → Code security).
- **Semgrep** (free open-source rules) in CI for common security bugs.
- `pnpm audit` in CI. Fail the build on high or critical issues in production dependencies.
- The lockfile is committed, and new libraries follow §7.2's rules.

### 8.4 Accounts & access

- Sign-in uses Google only, so users get Google's two-factor protection.
- **Admin pages** (`/admin/*` and `/api/admin/*`) sit behind **Cloudflare Access** (Zero Trust, free for up to 50 users). Cloudflare requires its own login (allowlisted email + one-time code or Google) before the request reaches the app, and the app still checks `is_admin` on the server. Two locks, not one.
- **Admin accounts:** the admin's Google account uses a passkey or hardware security key. Admin status is the `is_admin` flag, set by hand in the database, never through the interface.
- Two-factor authentication on Cloudflare, Supabase, Stripe, GitHub, and the domain registrar (see SETUP.md). Only the owner has access to production secrets.

### 8.5 Monitoring & incident response

- **Sentry** (free plan) for error reports from the web app and server code. Personal data is removed from reports before they're sent.
- **Cloudflare Web Analytics** for traffic (no cookies).
- Alerts: Stripe webhook failures, Sentry error spikes, Cloudflare billing over $5, and Supabase nearing free-plan limits.
- **Incident plan** (`docs/INCIDENT.md`, written in M6):
  1. Contain: rotate keys and disable the affected feature with a flag.
  2. Assess what data was exposed.
  3. Fix the problem and restore from backup if needed.
  4. Notify affected users where the law requires (GDPR requires notice within 72 hours if EU users' personal data is at risk).
  5. Write a short postmortem.

### 8.6 Content safety & moderation

- **CSAM:** turn on **Cloudflare's CSAM Scanning Tool** (free) for the domain before launch. US law (18 U.S.C. §2258A) requires reporting known CSAM to **NCMEC**. Have a written procedure: preserve the evidence, report it, remove the content, and ban the account.
  - The tool scans content served through Cloudflare's cache, so **public memorial photos are served from an R2 custom domain proxied by Cloudflare** (e.g. `media.<domain>`), not from raw R2 URLs. Voice memos stay private, with signed URLs.
- User reports, owner moderation, and the admin queue (§6.7).
- **Later, after the first real abuse problem:** an automatic image filter (nudity/violence) and a text filter that flags notes for review rather than blocking them.

### 8.7 Privacy (GDPR-style for everyone)

- **No tracking cookies.** Only essential storage (the sign-in session) is used, so no cookie banner is needed.
- **Privacy policy** listing what we collect (Google profile name, email, and avatar; content you post; payment records through Stripe), why, which services process it (Supabase, Cloudflare, Stripe, Sentry, and the email provider later), and how long it's kept.
- **Your rights:** request a copy of your data by email (handled by hand at first, since there is no self-serve export in v1), delete your account (deletion rules below), and an email address for privacy requests, answered within 30 days.
- **Account deletion:** removes the profile and the user's notes and memos. Ledger and payment rows are kept with personal details removed, for accounting and tax. Memorials pass to caretakers or are orphaned (§6.6). **Built 2026-12-08** (Profile settings → "Delete my account", with a confirmation): `delete_my_account()` deletes the sign-in account, which removes the profile and notes; deletes the user's drafts (no one else could see them); orphans their shared memorials; and keeps their candles, flowers, incense, cleanings and reports without their name, clearing flower messages. Admins must drop the admin role first, so the append-only admin log is never touched. Anonymous visitors can delete their visitor account too.
- Data about deceased people isn't covered by GDPR, but **living people's data is** (visitors' names, voices, and anything written about living relatives), so treat it carefully.
- **Ages 13+ only** (COPPA), stated in the terms and asked during sign-up.

### 8.8 Legal & business

- **Business:** sole proprietor at launch. Form an LLC (in your home state) when revenue passes about $200/month, and get an EIN so Stripe doesn't need your SSN.
- **Employer policy:** check your employer's outside-activities and conflict-of-interest policy before launching or earning money. Build only on personal devices and accounts.
- **Terms of service:** use a template generator (e.g. Termly or GetTerms), then have a lawyer review it. It must cover:
  - Users must be 13 or older.
  - The share fee is a one-time payment per memorial; refundable within 14 days (Stripe requires a refund policy). We can change the price for future purchases.
  - We aim to keep shared memorials online long term, funded by a hosting reserve; describe what happens if the service ever shuts down (e.g. export offered).
  - No memorials of living people. No harassment, hate, or impersonation.
  - Users keep ownership of what they post and give us a license to display it. We can remove content.
  - Voice memos and photos must be the user's own or used with permission.
- **DMCA:** register a **designated agent** with the US Copyright Office (about $6, renewed every 3 years) and publish a DMCA/takedown page. This gives safe-harbor protection for user uploads.
- **Section 230** generally protects us from liability for what users post in the US. Responding quickly to reports still matters.
- **Email law (CAN-SPAM)**, once reminders ship: an unsubscribe link in every email and a **physical postal address** (use a PO box or virtual mailbox, not your home address).
- **Taxes:** report the income (Schedule C as a sole proprietor). Stripe sends a 1099-K. US states and the EU may require sales tax/VAT on digital goods; turn on Stripe Tax when foreign or out-of-state sales are noticeable, and check with a tax professional at the first tax season with revenue.
- **Accessibility:** meeting WCAG 2.2 AA (§7) also reduces the risk of ADA lawsuits.

### 8.9 Upgrade triggers (decide once, then don't re-decide)

| Trigger                                             | Action                                                 |
| --------------------------------------------------- | ------------------------------------------------------ |
| Revenue > ~$200/month                               | Form an LLC, get an EIN, switch Stripe to the business |
| Noticeable sales from outside your state or country | Turn on Stripe Tax                                     |
| First real abuse incident                           | Add the automatic image/text filter                    |
| Need for conversion funnels                         | Add PostHog (and a consent banner for EU visitors)     |
| Revenue > ~$30/month                                | Upgrade to Supabase Pro (daily backups)                |

---

## 9. Hosting & cost

| Service                                                               | Plan                              | Cost       |
| --------------------------------------------------------------------- | --------------------------------- | ---------- |
| Cloudflare Pages (SPA)                                                | Free (commercial use OK)          | $0         |
| Server functions (Workers/Pages Functions or Supabase Edge Functions) | Free tier                         | $0         |
| Supabase                                                              | Free (500MB DB, 50k MAU)          | $0         |
| Cloudflare R2                                                         | Free first 10GB, no download fees | $0         |
| Domain                                                                | Cloudflare Registrar              | ~$10–12/yr |
| Stripe                                                                | Per transaction                   | 2.9% + 30¢ |

**Upgrade triggers:** DB over 400MB or a need for daily backups → Supabase Pro ($25/mo). Worker CPU/bundle limits hit → Workers Paid ($5/mo). _Check current pricing pages before launch; these numbers change._

Back up the database yourself: a weekly `pg_dump` from a GitHub Action to R2 (the free plan has no point-in-time recovery). Keep 8 weekly copies. **Practice a restore once a quarter** into a scratch Supabase project, using the steps in `docs/INCIDENT.md`. A backup you've never restored might not work.

### Cost strategy: upgrade, don't migrate

- **Target:** about $12/year (the domain) until the site has traction.
- When a free limit is reached, **upgrade that provider in place**. Upgrading changes no code and moves no data.
- Upgrade Supabase to Pro only once coin sales reliably exceed about $30/month.
- **Billing safety:** set a $5 billing alert in Cloudflare (R2 needs a card on file) and keep Supabase's spend cap on.
- Free-plan caveat: Supabase pauses projects after 7 days with no activity. Unpausing is one click.
- **Hosting decision (2026-11-03): Cloudflare Pages.** Vercel was rejected because its free Hobby plan doesn't allow commercial use (coins and donations count), so it would cost $20/month from launch. The site is static files plus Hono server code, so moving to another host would take about an hour if ever needed.
- Migration effort if a provider ever has to be replaced: site, server code, and storage take hours. The database is a Postgres export/import plus security rules, about a weekend. Logins are the hardest because user accounts must move too.

---

## 10. Extensibility hooks

- **Decorations:** a row in `decoration_types` plus its art: an object and/or parts that snap into existing slots (§6.3).
- **Stone styles and scenes:** a `stone_styles` row with a JSON slot template plus art. Premium ones set `is_premium` and `price_coins`.
- **Traditions:** add a `tradition` value and tag new `decoration_types`, `stone_styles`, and `memory_prompts` with it.
- **Memorial kinds:** `memorials.kind` (person, pet) filters stones, decorations, and prompts.
- **Seasonal items:** `decoration_types.is_active` plus optional `available_from` and `available_until` dates.
- **New paid features:** add a `coin_ledger.reason` value and one SQL function.
- **Notifications** (later): an `events` table, which email and push notifications can read from.

---

## 11. Testing strategy

- Unit tests (Vitest): weathering math, expiry, price display, quota logic in `core/`.
- Security in CI: gitleaks, Semgrep, `pnpm audit` (§8.3).
- DB tests: RLS policies (anon, user, owner, admin), the coin functions (insufficient balance, concurrent spends, duplicate webhook).
- E2E (Playwright): create a memorial → write a note → buy coins (Stripe test mode) → place flowers → clean.
- CI: GitHub Actions runs lint, typecheck, unit tests, and DB tests (Supabase CLI local stack).

---

## 12. Open questions

All of the original questions were resolved on 2026-11-03 (see §2). Remaining items, none of which block M0–M3:

1. Pick the public name and domain, and clear them (USPTO trademark search) before registering; see [NAMING.md](NAMING.md).
2. Where the art comes from: draw it, commission it, or license it (gravestones, decorations, grime textures).
3. Choose an email provider for anniversary reminders (Resend's free plan vs. Amazon SES); needed only after launch.
4. Find reviewers from each tradition in §6.12 before launch, and adjust items based on their feedback.
5. Premium stone/scene designs and exact prices (1,000–1,500 coins).
6. ~~Candle and flower clusters~~: decided 2026-11-10, see §6.3 "Garden gestures".
7. Whether renewing a decoration should ever be limited
8. ~~One-screen memorial page~~: decided 2026-11-11 (§6.1). Still open: solid vs translucent phone toolbar (try both), the final voice-memo object, and keyboard/screen-reader behavior (each object a labeled button; drawers are dialogs with focus management and Escape to close).

---

## 13. Growth & launch plan

1. **Before launch:** write 4–6 guides (§6.17), and check that memorial pages, the sitemap, and preview images look right using Google's Rich Results Test and a link-preview checker.
2. **Launch day:** create real memorials for your own loved ones (or pets) and share them with family. These become the first real gardens and show what the site can do.
3. **Communities:** share thoughtfully in grief-support, genealogy, and pet-loss communities (e.g. relevant subreddits and Facebook groups). **Read each community's rules on self-promotion first**, lead with something genuinely helpful, and never spam. One good post beats twenty bad ones.
4. **Measure:** Cloudflare Web Analytics referrers + the admin stats dashboard. Watch: memorials created per week, average visitors per memorial (the sharing loop), and visitors coming from search.
5. **Outreach to funeral homes** (owner's idea, after the core-loop test): personal cold emails to funeral homes, pet cremation services, and hospices introducing the product, possibly with a pilot offer of **free shares** for their families. Details and open decisions in [MONETIZATION.md](MONETIZATION.md#outreach-to-funeral-homes).
