# Roadmap

Each milestone is shippable on its own. Check items off as you go.

**Before each milestone, complete its prerequisites in [SETUP.md](SETUP.md)** (accounts, keys, local tools).

## M0 — Project setup

- [x] pnpm monorepo: `apps/web` (Vite + React + TS + Tailwind), `apps/api` (Hono), `packages/shared`
- [x] ESLint + Prettier + TypeScript strict
- [x] Local Supabase CLI (`pnpm db:start`); first migration (`profiles`) with RLS + pgTAP tests
- [x] Hosted Supabase project (free); `profiles` migration applied with `supabase db push --remote`
- [x] GitHub Actions workflow that applies new migrations on merge to `main` (approval-gated `production` environment)
- [x] Google OAuth configured in Supabase + Google Cloud console
- [x] Cloudflare Pages connected to the GitHub repo (auto-deploy on push to `main`)
- [x] GitHub Actions CI: format, lint, typecheck, build, unit + DB tests, gitleaks, Semgrep, `pnpm audit`
- [x] Dependabot
- [x] gitleaks pre-commit hook (lefthook, installed by `pnpm install`)
- [x] GitHub secret scanning + push protection, Dependabot alerts; `main` ruleset requiring PRs and all CI checks
- [x] Security headers (`_headers` file); Sentry wired in web + api (no-op until a DSN is set)
- [x] Sentry projects created (`web`, `api`)
- [ ] Sentry DSNs set (web: Cloudflare Pages; api: when the Worker is deployed)
- [x] Open tabs pick up new deploys: `/version.json` check when the tab comes back; unknown companions shown as the closest known one (2026-12-13)
- [x] Design tokens (palette, fonts) in the Tailwind theme
- [x] i18next setup: all interface text in `locales/en`; `Intl` date formatting (`packages/shared/src/dates.ts`, `useDateFormat()` in web) for flexible-precision memorial dates, lifespans, and timestamps
- [x] shadcn/ui-style components (Button, Dialog/bottom sheet, Tooltip, Toaster) + Motion + Lucide + Sonner, restyled to the cozy look (DESIGN §7.0); `/dev/ui` preview; React Router with a not-found page
- [x] Create `docs/ASSETS.md` (asset source + license log)
- [ ] Pick a first art pack or style and record it in `docs/ASSETS.md`
- [x] Responsive foundation: Tailwind breakpoints (match DESIGN §7.1), container queries, `can-hover:`/`touch:` variants, safe-area utilities, `dvh`; Playwright mobile + desktop projects with a no-horizontal-scroll and 44px-target check at every test viewport (runs in CI)

## M1 — Memorials (no money)

- [x] `memorials` table with drafts (2 per owner), slugs, flexible-precision dates, RLS + pgTAP; `publish_memorial()` (admin-only until the share checkout exists)
- [x] Create-memorial form (name, dates with precision, epitaph), memorial page `/m/:slug`, Your gardens `/memorials`
- [ ] `stone_styles`, `memorial_photos`, `timeline_events`; `tradition` on memorials
- [ ] Create-memorial wizard (incl. optional tradition, flexible-precision dates, duplicate-match warning with `pg_trgm`); memorial page = one garden scene with one gravestone
- [x] Stone shapes and carvings, chosen on the Edit page (9 shapes, 8 carvings, 2026-12-13; shown in search results)
- [ ] Slot template for decorations per stone shape
- [x] R2 photo upload (owner only) through Pages Functions with the `MEDIA` binding: resized to 2048 px in the browser, location data stripped on the server, captions, hide and delete (2026-12-08)
- [ ] Serve public photos from a Cloudflare-proxied `media.` custom domain once the domain exists (needed for the CSAM Scanning Tool)
- [x] "Place by the stone" (built 2026-12-09: owner only, one at a time, rippled-edge print leaning on the stone): open a photo from the Photos string and choose to place it at the grave; it appears in the garden as a small framed photo card standing on the ground, leaning against the headstone. Design the card art, its slot (clear of the vase, candles and incense), how many can be placed, and removing it
- [x] Browse + search by name (memorial cards linking to each garden)
- [x] Search as you type (2026-12-12); home page suggestions under the box instead of jumping to the search page (2026-12-15)
- [x] Photo of the person in search results (the photo by the stone, from a small preview made at upload; the stone drawing when there is none) (2026-12-13)
- [x] Edit a memorial (`/m/:slug/edit`) and write the life story (`memorials.life_story`); drafts' slugs follow the name
- [x] Share screen after publishing + Share button (native share sheet on phones)
- [x] Home page: hero, Find someone, Your favorites, These gardens would love a visit, How it works, A gentle place (2026-12-10: favorites and quiet gardens added, New gardens and Recently tended removed; 2026-12-09: real garden scene in the hero; calm loading placeholders)
- [x] Time-of-day lighting: honeyed orchard keyframes (morning, day, golden hour, evening, night) blended by local time at page load
- [ ] Setting to pin a time-of-day look
- [ ] Slot and object system: scene slots, objects with attachment points, parts; code-drawn vase, flowers, and candle as the first objects
- [x] Link previews for `/m/:slug` (title, description, shared OG image) via a Pages Function (image redrawn with the carved-arch headstone, 2026-12-03)
- [ ] SEO: per-memorial OG image, structured data, `sitemap.xml`, `robots.txt` (with the launch domain)
- [x] Sign in with Google / sign out; account menu with display name only
- [x] Profiles: editable display name (default "First L.") at `/settings/profile`; browser time zone sent to `set_time_zone()` after sign-in; `public_display_names()` for showing other users' names

## M2 — Notes

- [x] `notes` table + RLS + rate limit; author edit ("edited" label) + delete
- [x] Note string polish: hover lift, name and date on each slip, gold tab on your notes, Everyone | Yours filter (replaces the filing-cabinet stack)
- [x] Owner hide/unhide
- [x] Report button on notes (`reports`, `report_content()`; one per person per note, 20/day)
- [x] Admin report queue `/admin/reports` (dismiss, remove, remove + suspend; append-only `admin_actions` audit)
- [x] Email alerts for new reports, contact messages and storage via Resend (2026-12-10: runs in Supabase with pg_cron, key in Vault)
- [x] Report memos and photos (2026-12-09; admin queue with preview, remove or remove-and-suspend; removed files are kept as evidence)
- [x] Report display names (from a note or voice memo) and whole memorials ("Report this garden"), with admin review
- [x] Display name change limit (5/day per user) enforced in the database, with pgTAP tests
- [ ] Turnstile on submit (deferred 2026-12-09, owner decision: visitor accounts are already Turnstile-checked by Supabase and the rest need Google plus database limits; revisit if spam appears)
- [x] New-account limits (first 24h): 5 notes (memorial and memo limits come with those features)
- [x] Owner notifications in the site (2026-12-09: account-menu dot and /notifications page, polling; per-kind switches in Profile settings; daily summary)
- [ ] Owner notification emails after the domain exists (same switches; unsubscribe link and one-click List-Unsubscribe header in every email)
- [x] Memory prompts in the note composer and voice memo recorder (2026-12-09; 30 prompts in the locale file for now)

## M3 — Weathering & cleaning

- [x] `last_cleaned_at`, `cleanings`, `clean_stone()` and `stone_state()` functions
- [x] Moss, lichen and dirt overlay + seeded pattern + wipe animation (visible ~day 7, max ~day 60)

## M4 — Decorations & sharing checkout

Model: [MONETIZATION.md](MONETIZATION.md) (no coins).

- [ ] `decoration_types`, `memorial_slots`, `decorations` (candle cluster to 15, 3 vases of 5, incense to 3; shared expiry per type) + RLS + pgTAP
- [x] Placing sheet: flower type choice, Undo toast, message on a flower (account required), "Flowers from Alex" credits (sheet list + hover summary), owner hides messages
- [x] Gesture sounds and music (owner 2026-12-04): a sound for the flower, candle, incense, cleaning and opening/closing keepsakes, plus quiet looping piano; on by default, sound button in the header on garden pages, choice remembered (Howler.js)
- [x] Incense: up to 3 sticks, shared 24-hour timer, 1 per visitor per memorial per day enforced in the database (`incense_sticks`, `light_incense()`, `incense_state()`)
- [x] Flowers: up to 3 vases of 5 (next vase appears when one is full), visitor picks rose, tulip, daisy or poppy; shared 14-day bloom timer; 1 per visitor per memorial per day enforced in the database (`flowers`, `place_flower()`, `flower_state()`)
- [x] Press-and-hold candles: cluster to 15, shared 3-day timer, 1 per visitor per memorial per day enforced in the database (`candles`, `gesture_timers`, `light_candle()`)
- [x] Anonymous gestures: Supabase anonymous sign-in behind Turnstile, conversion to a real account keeps credit (built in M1–M3)
- [x] Cat bed: calico in a woven basket by default (on the stone on phones), petting animation, No companion option (2026-12-10)
- [x] Sparrow companion on a branch perch (tucked on the stone on phones), hop-and-flick greeting (2026-12-10)
- [x] Corgi companion in a round bed (on the stone on phones), ear-perk and rump-wiggle petting (2026-12-10)
- [x] Rabbit in a hay nest in five coats; six cat coats; tricolor corgi; robin and bluebird beside the sparrow; animal-then-coat picker with drawings (2026-12-11)
- [x] Companion idle movement: a small ear, tail or breath movement every 7 to 15 s; never with reduced motion (2026-12-11)
- [x] Companion sounds: meow, corgi bark, a call for each bird; the rabbit stays quiet (2026-12-11)
- [x] Edit page: companion saves with Save changes; date boxes fit on iPhone; leaving with unsaved changes asks first (2026-12-11)
- [x] Dog breeds: Corgi becomes Dog, with 13 breeds in the soft bed (2026-12-12)
- [x] Every tap replays the petting animation and sound (2026-12-12)
- [ ] More companions, each with its own habitat (a generic pet bed), then coat patterns and richer animations
- [x] Drafts: `memorials.status = draft` (owner-only), draft caps (built 2026-11)
- [x] Share checkout: Stripe Checkout per memorial + verified, idempotent webhook (`memorial_purchases`, `payments.kind = memorial_share`); publish on payment; a refund leaves the garden shared, a chargeback returns it to a draft (built in test mode 2026-12-17, admins only until live mode)
- [ ] Live payments: live restricted key, live price in `SHARE_PRICES`, live webhook, statement descriptor (after the name, domain and lawyer review)
- [ ] Refunds from the admin page (needs the Refunds permission on the key)
- [x] Unshare and reshare (owner idea 2026-12-17, built the same day): the owner takes a shared garden offline from the Edit page and shares it again for free from the garden or the Edit page
- [x] Delete a resting garden, restorable by the owner for 30 days from Your gardens, then erased by a daily job (2026-12-17)
- [ ] Back up photos and voice memos (only the database is backed up today); options and costs in OPERATIONS.md → Backups → Photos and voice memos
- [ ] Hardship codes (hashed, admin-issued, single use)
- [x] Price shown before building ("Building is free; sharing is a one-time $20")
- [ ] Premium stone styles and scenes, included in the fee; live preview
- [ ] Cultural decorations + stone motifs (DESIGN §6.12); free visitation stones

## M5 — Voice memos

- [x] Recorder UI (MediaRecorder), 60s cap, preview (2026-12-09)
- [x] Quota (3 per signed-in person per memorial, 10 a day) + per-memorial cap (100)
- [x] R2 upload/playback through Pages Functions (range requests for Safari); owner hide; author or owner delete
- [x] Download button for memo author + memorial owner only
- [x] Waveform player (owner request 2026-12-09): 48 loudness bars measured when recording, saved with the memo; play/pause, bars fill as it plays, tap or drag to jump (wavesurfer.js)
- [x] Storage safety for photos (owner request 2026-12-08; memos reuse it): running total of stored bytes; uploads pause at an admin-adjustable cap (default 9 GB, under R2's free 10 GB); alert emails at 7 GB and at the cap; storage readout on the admin page; files of removed content and abandoned drafts are deleted

## M6 — Donations, moderation, launch prep

- [ ] Donation checkout
- [ ] Admin (behind Cloudflare Access): report queue (incl. ownership requests), user lookup + suspend/ban/coin adjust, payments + refunds, catalog editor, support inbox, stats dashboard
- [x] `admin_actions` audit log (append-only) for every admin action (started with report decisions)
- [x] Contact form (`support_requests`, `/contact`) + Help/FAQ page (`/help`)
- [x] Email new reports and support requests to the project inbox (Resend, every 10 minutes)
- [x] 6 guides under `/guides` (2026-12-09; locale text rather than MDX)
- [x] Account deletion: orphan memorials (`owner_id` → NULL), drafts deleted, notes removed, gestures kept without a name (`delete_my_account()`)
- [ ] Terms of Service, Privacy Policy, DMCA/takedown page (DESIGN §8.7–8.8); lawyer review
- [ ] Register a DMCA designated agent (US Copyright Office)
- [ ] Turn on Cloudflare CSAM Scanning Tool + write the NCMEC reporting procedure
- [ ] Cloudflare WAF managed rules, rate limiting rule, Bot Fight Mode
- [x] Supabase security advisor: zero errors (hosted report 2026-12-08: no errors; warnings reviewed in DESIGN §8.1)
- [ ] Cloudflare Web Analytics
- [x] Incident plan (`docs/OPERATIONS.md`)
- [ ] Check employer outside-activities policy
- [x] Daily DB backup Action (encrypted, kept 30 days), test-restored on every run; owner key setup in `docs/OPERATIONS.md`
- [x] Final name + domain: **Emberly Grove**, emberlygrove.com (bought and connected 2026-12-19; USPTO search done, no filing for now; [NAMING.md](NAMING.md))
- [ ] `noindex` header removed at launch
- [x] Browser tab icon (favicon) and phone home-screen icon: the header's flower, moss on paper (owner pick A on review r26, 2026-12-19)
- [ ] Logo and brand assets at launch (owner request 2026-12-19): logo on Google's sign-in screen (needs Google brand verification, so do it with the privacy and terms pages), logo on Stripe checkout and receipts, the mark on the link-preview image and social profiles
- [x] Google's sign-in screen shows the site's own address: Google's own sign-in button in the header and sign-in panels (2026-12-19), instead of the $10/month Supabase custom domain add-on. Revisit the add-on only if the redirect sign-ins that remain need it
- [ ] Domain + Stripe live mode
- [ ] Accessibility pass (keyboard, contrast, reduced motion) (automated axe WCAG 2.2 AA checks pass on every main page and dialog, `e2e/accessibility.spec.ts`; still to do: a screen-reader walk-through on iPhone VoiceOver)
- [ ] Tradition review with people from each tradition (DESIGN §6.12)
- [ ] Responsive pass on real devices (iOS Safari done by the owner 2026-12-09; Android Chrome left) + all test viewports in DESIGN §7.1

## Ideas to evaluate (owner list, 2026-12-13)

Not started. Each needs research first, then an owner decision on whether it helps the site.

### Tools to look into

- [ ] tasteskill.dev (a GitHub repo): what it is and whether it would improve the site
- [x] emilkowalski/skills: installed for this project only in `.kiro/skills/` (2026-12-13); next, use it to audit the whole site against the transitions list and motion rules below
- [x] Anthropic's frontend-design skill: installed for this project only in `.kiro/skills/frontend-design/` (2026-12-15, owner request), for the planned restyle (buttons, cards and lists, home page) so the site looks less generic; it's one instruction file, no program or hooks
- [x] Restyle so the site looks less generic (owner request): "paper on stone" chosen from three directions plus two variants (2026-12-15)
- [ ] Impeccable: owner action item, install it in the Claude session on his personal laptop (from inside the repo clone; don't commit its `.impeccable/`, `PRODUCT.md` or `DESIGN.md`) and bring findings back
- [ ] Figma MCP
- [x] Playwright CLI: not needed; the agent already uses Playwright directly for screenshots, review videos and the e2e suite
- [ ] A "Tools and choices" page explaining the system design: each tool used and why (owner request). Drafted as `docs/DESIGN_DECISIONS.md` (2026-12-16); a page on the site is still to do
- [ ] Hyperframes, for making promotional videos for social media
- [ ] Sellbird or something similar, for selling to businesses: finding businesses, sending emails, and replying to emails automatically (decide closer to launch: who to sell to, and a separate sending domain)

- [ ] Owner appreciation on keepsakes (owner idea, 2026-12-19): the garden's owner can heart a visitor's note, voice memo, photo or flower message so the person who left it knows the family saw it. Open: owner only, or caretakers or everyone; a quiet mark ("♥ from the family") vs counts (counts and rankings would clash with the calm feel); whether the author gets a notification; which items; undo

### UI transitions (from a TikTok list; "similar to asking for Apple style")

- [x] Number pop-in: keepsake label counts and the notes filter's Yours count (2026-12-16); character counters left alone
- [x] Text state swaps (soft blur): Copy link → Copied (2026-12-14)
- [x] Petals drifting up on share (owner pick instead of confetti, which felt too celebratory for a memorial): on Copy link, and along the whole bottom of the window when a draft is first shared (2026-12-14)
- [ ] "Gooey plus" reveal: a + that splits into a fan of actions. Not doing for now (owner, 2026-12-15): on the music button it would lose the "Music" and "Sound effects" labels, and for notes, memos and photos it would repeat the "add" slot each string already starts with. Revisit if a place with several actions appears.
- [x] Icon swap: the music button between on and off, and the search clear × appearing (2026-12-14)
- [x] Error state shake (invalid email, invalid form fields): every invalid input and text box, and form messages fade in (2026-12-14)
- [x] Input clear with dissolve: the search box's own 44px × clear button (2026-12-14)
- [x] Skeleton loader and reveal: the garden and Your gardens loading shapes fade out over the page as it fades in (2026-12-16)
- [x] Text reveal: the home page hero and the top of each garden (2026-12-14)
- [x] Shimmer text (skipped: loading messages show for a fraction of a second, audit 2026-12-15)
- [x] Dropdown menu morph: the music and account menus (every menu built on `DropdownMenuContent`) grow out of their button as a pill, and rows arrive 30 ms apart (2026-12-14). The Contact page topic picker stays the browser's own dropdown, which phones show as their built-in picker
- [x] Toast open and close (Sonner's own, audit 2026-12-15)
- [x] Like button (the Favorite button): the heart fills with a small pop (2026-12-14)
- [x] "Learn more" hover (Help answers open smoothly and the arrow turns, 2026-12-15)
- [x] Checkbox check (menu ticks draw on, 2026-12-15)

- [x] Phone: smoother keepsake panels and life story (focus a frame later, 2026-12-15; the two-step card build and skipping off-screen cards were removed on 2026-12-16 after they made the strings flash, sit too high, or stop short of the last card). Next: build each string ahead of time so a tap only reveals it, for no visible freeze. What remains is the dialog library's own work.

### Motion rules (apply to the whole site, owner decision)

Page-by-page check of the rules below and the open transitions: `docs/MOTION_AUDIT.md` (2026-12-15), with suggested fixes and feature ideas for the owner to pick from.

- [x] Ease-out for entrances, 250 ms (lists and garden page 2026-12-14; dialogs, phone sheets and the life story drawer 2026-12-15, owner decision; they were 320–380 ms)
- [x] Dropdowns at 150–250 ms (menus 200 ms before 2026-12-14; the morph runs 280 ms so it can be seen, close 180 ms)
- [x] Stagger list rows by 30 ms (search results, My gardens, menu rows, 2026-12-14)
- [x] Scale to 0.97 on press (2026-12-13)
- [x] Stretch moving knobs 12% (notification switches, 2026-12-15)
- [x] Stagger details as they settle (flower picker, notifications list, 2026-12-15)
- [x] Arcs for object movement (new flower into the vase, 2026-12-15)
- [x] Pulse to confirm success (new photos and memos land on the string; profile Save check, 2026-12-15)
- [x] Ease-in-out for moves (already true, audit 2026-12-15)
- [x] Start popovers at 0.95 scale (menus and tooltips, 2026-12-13)
- [x] Enter from the trigger, not the center (menus and tooltips, 2026-12-13)
- [x] Exit back to the trigger, not the center (menus and tooltips, 2026-12-13)
- [x] No bounce on everyday UI (already true; garden gestures keep their small overshoot by owner choice, audit 2026-12-15)
- [x] Don't tween while held (already true, audit 2026-12-15)
- [x] Exits 20% shorter than entrances (menus and tooltips 2026-12-13; windows and phone sheets fade out in 200 ms via an inert copy, 2026-12-15)
- [x] Overlap old and new states (Copy link, music icon, Save, 2026-12-15)
- [x] Use masks for reveals and color changes (Favorite heart, switches, stone cleaning, 2026-12-15)
- [x] Crossfade icons with scale and blur (music button, 2026-12-14)
- [x] Rubber band past drag boundaries (native on the strings, audit 2026-12-15)
- [x] Reuse the same layout id across a shared object (notes and photos open from their card, 2026-12-15)

## Later

- Family caretakers + invite links + automatic owner handoff (DESIGN §6.13)
- Follow + anniversary/birthday reminder emails (pick an email provider)
- Pet memorials + `/pets` section
- Private/invite-only memorials (`visibility` column already exists), ownership transfer
- Ambient nature sound (birdsong, wind) alongside the music
- Weekly email digest for owners
- Evening (dark) theme, seasonal decorations
- Email notifications ("Someone left flowers for Grandma")
- Speech-to-text captions for voice memos
- Look into the notes-string wheel turn-around stopping ~12 px short under heavy load (seen in the phone e2e run, `tactile.spec.ts` "turning the wheel around right after a step")
- Explore compression that people can't notice, to cut storage costs (owner request 2026-12-08): modern photo formats (AVIF/WebP at tuned quality, compared side by side with the originals), Opus for voice memos at speech bitrates, and keeping only the sizes the site actually shows. Ship only what passes a blind side-by-side check.
