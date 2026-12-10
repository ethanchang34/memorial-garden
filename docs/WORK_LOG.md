# Implementation work log

Updated: 2026-12-03

## Current stopping point

The core loop is built and live through PR #77: memorial pages with the garden, candles, flowers, incense, cleaning the stone, notes on the string, reports and admin report review, plus the garden polish and tactile-feedback passes. Next is your testing pass (Owner testing checklist below), then the core-loop test with 5–10 people. Waiting on you: a storage choice for photos and voice memos (R2 or Supabase Storage), and a Resend account for report alerts. `main` is protected (changes go through PRs with passing checks). Hosted accounts exist: Supabase project `qihwhgxpfvwvnuobgfbq` with the `profiles` migration applied, Google OAuth wired into Supabase, Cloudflare Pages deploying `main` to `memorial-garden-2ub.pages.dev` (public; `memorial-garden.pages.dev` is someone else's site), and Sentry projects `web` and `api`.

## Done

- pnpm workspace for `apps/web`, `apps/api`, and `packages/shared`.
- Web shell organized as `app/`, `features/`, `components/`, `lib/`, `locales/`, `styles/`; Playwright tests in `apps/web/e2e/`.
- Hono API split into `index.ts` (Worker entry + Sentry), `app.ts` (routes, testable), `routes/`. `pnpm build` bundles the Worker with a Wrangler dry run.
- `profiles` migration with RLS, a `private` schema for internal functions, a safe default display name, and `set_time_zone()` enforcing the 7-day limit. 25 pgTAP tests. Applied to the hosted project; do not edit it.
- Shared Zod schemas (display name, locale, memorial dates) and `Intl` date formatting (`packages/shared/src/dates.ts`, `useDateFormat()` in web), with unit tests.
- Responsive foundation: `can-hover:`/`touch:` variants, safe-area utilities, `dvh`; Playwright checks no horizontal scroll and 44px targets at every DESIGN §7.1 viewport.
- CI: format, lint, typecheck, build, unit, database, and e2e tests, `pnpm audit`; gitleaks; Semgrep pinned and failing on findings. Local gitleaks pre-commit hook (lefthook).
- Cozy shadcn-style UI kit (`components/ui/`: Button, Dialog/bottom sheet, Tooltip, Toaster) themed by role tokens in `styles/global.css`; React Router with a not-found page; `/dev/ui` component preview (dev and test builds only); CI uploads `ui-screenshots`.
- `AGENTS.md` holds agent rules (CLAUDE.md imports it).
- Env vars follow Supabase's current key names: `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`.

## Next steps

### Done: sign in and your profile

Google sign-in/sign-out (sign-out goes home without flashing the old page), header account menu (display name only), `/settings/profile`, display-name rules in shared code and the database, time zone sent after sign-in, `public_display_names(user_ids)`. Both migrations are applied to the hosted project. Web code reaches Supabase only through `adapters/supabase` via `useServices()`; Playwright fakes Supabase in `e2e/fixtures.ts`.

### Done: visual direction

Layered paper garden with composable objects; honeyed orchard palette; time of day computed at page load and blended between keyframes; code-drawn SVG art (animals from a pack or AI-assisted vectors); moss only on and around the memorial stone. Recorded in DESIGN §2, §6.3, §6.4, §7.0, §7.2 and `docs/VISUAL_DIRECTION.md`. Dev previews: `/dev/directions`, `/dev/palettes`, `/dev/art` (dev and test builds only).

### Decided (pending test): monetization

Build free, pay once to share ($20 to start, test $29); visitors never pay; no coins. See `docs/MONETIZATION.md` (model, competitor pricing, cost model, data-model changes). DESIGN coin sections are marked superseded; ROADMAP M4 rewritten. Confirm price and willingness to pay in the core-loop test. After that, plan funeral-home outreach with a capped free-share pilot (MONETIZATION.md, Outreach); the cap is to be decided together.

### Core loop progress

1. [x] Memorials: drafts, create form, memorial page, Your gardens (PR #29; migration applied). Publishing is admin-only until checkout.
2. [x] Garden scene on the memorial page, with the four owner fixes done (PR "Garden fixes"):
   - Path centered on the stone.
   - Full width at 80% of the viewport height (minimum 288px), no frame; the name and years heading stays below. The view is fitted to the screen shape (`features/garden/view.ts`): the stone, vase and candle always stay in view, more sky shows on phones, and more garden shows on wide screens.
   - Tree canopy framing the top (`features/garden/canopy.ts`): seeded boughs, twigs and three depth layers of leaves, each with a lit half, midrib, side veins, and the occasional blemish; on wide screens it parts around the stone.
   - Night keyframe (22:30–04:00, evening 21:00 and again at dawn). Fireflies: evening 5–8, night 12–16 and brighter, counted when the page loads. Each flashes on its own rhythm (some double-flash), drifts while lit, and moves while dark (`Fireflies.tsx`, CSS in `global.css`). Reduced motion: still, dim glow. They avoid the stone face. Dark pauses shortened after owner review (lit 1.3–3 s, dark 0.7–1.6 s).
   - Owner tuning: boughs arc gently from the corners, ~10% fewer leaves, no blurred leaf shadow (it read as a halo), stone wall removed (a proper cat bed comes with the cat).
   - Bushes redrawn (`hedges.ts`): two rows of overlapping rounded clumps, each with a shadow edge, a sunlit rim scaled to the light level, and small leaf-tip flecks; the back row is hazier. Leaves a gap behind the stone. The ground light patches were removed (they weren't tied to the canopy; real dapples can come with lighting polish).
   - Falling leaves at every time of day: 3–4 leaves drift and sway down from the canopy, then reappear elsewhere (`FallingLeaves.tsx`); hidden with reduced motion.
   - One-screen memorial page (DESIGN §6.1): code-drawn keepsakes on the garden edges on desktop (photo stack and framed life story on the left, notes and voice memos on the right) that lift on hover, and a translucent bottom toolbar of the same icons on phones. Each opens a drawer over the garden (`components/ui/drawer.tsx`, on Radix Dialog): a side drawer up to 40% of the width on desktop, a bottom sheet up to 70% of the height on phones. Escape or × closes it and focus returns to the object. Lists page with wide ‹ › arrows (`components/ui/pager.tsx`, 6 per page). Counts and lists are empty until notes, photos and memos exist; the life story drawer shows the name, years and epitaph.
     Still placeholders: the slot system (objects with attachment points), real flowers in the vase, moss.
3. [x] Light a candle (PR #48; migration `20261112000000_candles` applied). Visitors press and hold the candle beside the stone (or hold Space/Enter; a screen-reader click lights at once). Without an account the app first runs Turnstile (only shows a widget if Cloudflare asks), signs in anonymously with the token, and saves the browser time zone; the header still says "Sign in". `light_candle()` allows one candle per visitor per memorial per day (visitor's local day), only on shared memorials; each candle resets the shared 3-day timer, and the cluster grows in soft tiers to 15 with a glow that widens with each candle (`features/garden/candleSlots.ts`, `CandleCluster.tsx`). `candle_state()` gives the lit count, when they go out, and whether you lit one today. CSP allows `https://challenges.cloudflare.com` (script and frame). Reduced motion: flames hold still.
4. [x] Notes (PR #49; migration `20261113000000_notes` applied). The Notes drawer lists notes newest first (6 per page) as paper cards with the author's display name, date and an "edited · date" label; your own notes have a gold tab and "You". Signed-in members write, edit and delete their own notes (up to 2000 characters, shared rules in `packages/shared/src/notes.ts`); signed-out visitors and anonymous candle-lighters see "Sign in to leave a note". The owner can hide and show any note ("Hidden by the family"); hidden notes leave the count and disappear for visitors. Limits enforced in the database: 10 notes an hour, 5 on an account's first day, banned members refused, shared memorials only (or your own draft). Deferred to M2: paper styles, All/Mine toggle, timeline scrubber, reports, Turnstile on notes (needs the API Worker; the Google account and database limits cover the core-loop test), and keeping an anonymous visitor's candles when they sign in with Google (needs Supabase manual identity linking).
5. [x] Cleaning the stone (PR #51; migration `20261114000000_cleanings` applied). Moss, lichen and dirt build up on the stone and the ground at its base, counted from the last cleaning (or from when the memorial was shared): faint after about a week, heaviest at 60 days, never covering the name and dates. The pattern is seeded by the memorial, so each stone looks the same on every visit (`core/weathering.ts`, `features/garden/moss.ts`, `StoneWeathering.tsx`). Visitors tap the stone (or "Clean the stone"), confirm, and a wipe animation clears it. No account needed: the same Turnstile and anonymous sign-in as candles (`core/visitor.ts`). `clean_stone()` allows one cleaning per visitor per memorial per local day, only on shared memorials; `stone_state()` gives when the dirt started and whether you cleaned today. Owners previewing a draft see moss but can't clean yet. On phones the candle hint steps aside while the stone needs cleaning. Reduced motion: no wipe streak.

### Before the core-loop test (owner's order, 2026-11-17)

1. [x] Edit a memorial and write the life story (PR #57; migration `20261117000000_memorial_editing`). Owners get an "Edit memorial" link under the name, which opens `/m/<slug>/edit` with the create form filled in (name, dates with their precision, epitaph). A draft's address follows its name, so fixing a typo before sharing fixes the URL too; a shared memorial keeps its address. The life story drawer shows the story in paragraphs; the owner writes and edits it there (up to 10,000 characters, shared rules in `packages/shared/src/lifeStory.ts`), and an empty story invites them to write one.
2. [x] Share button and link previews:
   - [x] Share button (PR #58): under the name on every shared memorial. On phones (and computers with a system share menu) it opens the share sheet with the name, a short line and the link; otherwise a dialog shows the link with Copy link. Publishing a draft now opens that dialog ("Your garden is shared") instead of a toast.
   - [x] Link previews (PR #59): a Cloudflare Pages Function (`functions/m/[slug].ts`, deployed with the site, no separate Worker) fills the page's title, description and preview image when a shared memorial's link is fetched, e.g. "Rosa Martínez (1932 – 2024)" with the epitaph. It looks the memorial up with the public key (only shared memorials are visible), caches for 5 minutes, and falls back to the plain page on any problem. The image (`apps/web/public/og-garden.jpg`) is one golden-hour garden with a blank stone; redraw it with `OG_IMAGE=1 pnpm exec playwright test e2e/og-image.spec.ts --project desktop` in `apps/web`. Per-memorial images (name on the stone) can come later.
3. [x] Incense (PR #60; migration `20261118000000_incense`). A small brass bowl sits in front of the stone; visitors press and hold it (like the candle) to light a stick. Up to 3 sticks, one per visitor per memorial per local day, no account needed; each new stick keeps them all burning for another 24 hours, and the next one after they burn out starts fresh. Ember tips glow and smoke drifts up (both hold still with reduced motion). On phones under 640px the "Hold to light incense" label only shows on keyboard focus, so it doesn't collide with the candle label. `features/garden/incense.ts`, `IncenseBurner.tsx`; colors are lit by the time of day through `sceneLit()` in `palette.ts` (shared with flowers).
4. [x] Flower extras (PR #61; migration `20261119000000_flower_extras`). After placing, the toast offers **Undo** for 10 seconds (the database allows taking your own flower back within 2 minutes, and you can choose again). The sheet lists **who left each flower** ("Rose from Sam R. · Nov 3"; anonymous visitors show as "a visitor"; banned members' names and messages disappear) and how long the bouquet stays in bloom; on computers, pointing at the vase shows "Flowers from Sam R., Jo P. and 2 more". Signed-in members can add a **message** (up to 140 characters, plain text, enforced in the database; anonymous visitors are asked to sign in). The owner can hide and show any message. After placing, tapping the vase opens the list ("You placed a flower today").
5. [x] Report button on notes (PR #62; migration `20261120000000_reports`). Opening a note shows **Report** for everyone except its writer. Signed-in members choose a reason (hurtful, spam, private information, not about this person, something else) and can add details (up to 500 characters); signed-out visitors and anonymous candle-lighters are asked to sign in. `report_content()` allows one report per person per note and 20 a day, only on visible notes of shared memorials; the note stays up. Only the reporter and admins can read reports (the family isn't told who reported). There's no admin screen yet: read open reports in the Supabase dashboard (`reports` table, `status = 'open'`) and hide a note from there or as the owner. Turnstile on reports waits for the API Worker, like notes.
6. [x] Notes string opens on the newest note (PR #66; owner feedback 2026-11-18): "Write a note" moves from the first paper on the line to a labeled button in the string's header, on every page; the pager counts notes only; an empty string shows one "No notes yet. Be the first." paper. Memos and photos get the same header button later.
7. [x] Report review (PR #67; migration `20261121000000_admin_reports`): **Reports** in your account menu (admins only) opens `/admin/reports`, listing open reports grouped by note, most reported first, with the note, its garden, the writer, the reasons and any details. For each, choose **Keep the note** (dismiss), **Remove the note**, or **Remove the note and suspend the writer**, and write a short reason. Every decision goes into the append-only `admin_actions` audit log (it can't be edited or deleted), and the reports record who resolved them. The database refuses anyone who isn't an active admin. Removed notes stay in the database; restore one from the dashboard (`notes.status = 'visible'`) if needed. Suspended writers can't write notes or make gestures; un-suspend in the dashboard (`profiles.status = 'active'`).
8. [ ] Email alerts for new reports (needs your Resend account).
9. [x] Garden polish (PR #69, owner feedback 2026-11-18):
   - Hovering (or keyboard focus on) the stone, vase, candle or incense lifts that object slightly toward you with a soft shadow, instead of a white box; with Reduce Motion it brightens instead.
   - No more white oval labels. Hints ("Hold to light a candle", "Place a flower", "Clean the stone", "Hold to light incense") are soft-shadowed text that appears only on hover or focus. A quick tap shows the hint for a moment (how phones discover "hold"). Trying again after today's gesture shows a gentle temporary "You've already … today" in the garden instead of a toast. Keepsake labels and the string title use the same plain text.
   - Strings slide out from the keepsake's side with a slow-fast-slow (ease-in-out) pull, 650 ms on phones and 800 ms on larger screens; each item follows a moment after the one before. (They first covered 75% of the width; item 10 put them back to the full width.)
   - The counter shows what you're looking at: "4–6 of 8" when several fit, "3 of 8" on phones.
   - Notes on the string lift slightly when you point at them, so they read as tappable.
   - Bushes now sit on the grass: each hedge row has a shaded base down to the ground, so there's no gap under them.
10. [x] Incense and string fixes (owner feedback 2026-11-18):
    - The incense bowl moved off the path to the grass between the path and the candles. Pointing anywhere on the sticks, smoke or bowl (down to the bowl's foot) lifts it and shows its hint.
    - Strings stretch across the full width of the garden again.
    - While a string is open, the left and right arrow keys move one note at a time; scrolling the mouse wheel over it moves left and right, one note per notch.
    - Clicking or tapping anywhere outside the notes (above, below, or between them) pulls the string back in. Clicking a note, a button or the counter keeps it open.
11. [x] String fixes (owner feedback 2026-11-18):
    - Mouse-wheel direction: reversing the wheel took one more step the old way before turning around, because scrolling during the short pause between steps was still being counted. Scrolling during the pause is now ignored, and changing direction starts the count fresh.
    - Closing pulls the string back in toward its keepsake (the pull-out in reverse, same slow-fast-slow 650 ms), and the dim fades away with it, instead of vanishing.
    - The string ends with the last note at the right edge. Before, the last page was padded with empty twine, so with 6 notes you could scroll to one note and a lot of empty space. Empty twine now only fills in when there are fewer notes than fit on one screen. The counter follows the first note on screen ("2–6 of 6" at the end).
12. [x] Tactile feedback (owner request 2026-11-18: the feel of haptics without vibration). Everything below turns into small brightness changes, or nothing, with Reduce Motion.
    - Press and hold: the candle, incense, stone and vase sink slightly while pressed. The hold ring fills a little faster at first, brightens and thickens near the end, and drains back smoothly if you let go early. When it completes, the ring swells and fades.
    - Lighting: the new flame pops up with a small overshoot and settles, and a few sparks drift up. New incense gives a soft puff of smoke.
    - Flowers: a new flower drops into the vase, and the vase wobbles once. Undo lifts the flower back out.
    - Stone: after the wipe, a soft gleam sweeps across the clean stone.
    - Already done today: tapping the candle, incense or stone again makes it glow briefly, alongside the message. The vase opens its sheet as before.
    - Strings: notes swing slightly against the direction of travel and settle when the string stops. At the first or last note, an arrow key or mouse wheel stretches the string a little and it springs back. Tapping a note wiggles its clothespin. A note you post flies onto the string and the clothespin clips it.
    - Buttons: every button, pager arrow, close button and keepsake dips a little when pressed.
    - Also fixed: a newly lit candle's flame used to pop in twice (once instantly, again when the server answered). After Undo, the previous flower no longer replays its arrival.
13. [x] Owner feedback after testing sections 1–5 (2026-12-01):
    - The candle flame catches slowly while you hold (a tiny flame grows on the next candle, which fades in if it isn't there yet) and wanes as fast as the ring drains if you let go.
    - Repeat taps on a candle or incense you already lit sink it like any press (only the vase did before).
    - The "already done today" glow no longer wraps the object in a filter halo, which flashed green then yellow on the candle and looked like a shadow around the incense. Now the candle's own glow swells and wanes slowly, the incense ember brightens and its smoke thickens, and the stone brightens slightly.
    - Cleaning is press and hold like the candle (owner's choice over wiping or a restyled confirm). The moss thins while you hold and returns if you let go. The confirm popup and the "The stone is clean." toast are gone.
    - The phone counter no longer flashes the old number while the string slides: arrows, wheel and pager all head for a target note and the counter holds it until the slide ends.
    - Reversing the mouse wheel is no longer swallowed by the pause between steps, so fast alternating keeps moving.
    - Notes swing as the string pulls out and as it slides back in.
    - A posted note flies from the writing box onto the line (it starts where the box was, at its size), the twine dips under it and the neighbors swing.
    - Still to do from this feedback: a crafted look for dialogs and sheets (options first). The ornate stone with fuzzy moss is done (item 16).
14. [x] Delete drafts (migration `20261122000000_delete_drafts`; owner decision 2026-12-01: drafts only). The Edit page of a draft has a "Delete this draft" section with a confirm step. `delete_draft()` lets only the signed-in owner (not anonymous visitors) delete their own draft and refuses shared memorials; nothing else can exist on a draft, since gestures and notes need a shared memorial. Deleting shared memorials stays out for now, because it would also remove other people's notes and flowers.
15. [x] Flowers fade one by one (migration `20261123000000_flower_fading`; owner decision 2026-12-01, no wilting yet). Each flower blooms for 14 days from when it was placed, instead of one shared timer that every new flower restarted. The vases hold the 15 freshest; a new flower in a full vase takes the oldest one's place. The flower sheet shows each flower's days left. No extra storage: each flower already had its placement time.
16. [x] New headstone (owner picked option A and Cinzel lettering, 2026-12-03). The garden's stone is now a carved arch with visible thickness, a carved border and a leaf sprig, standing set back on one deep platform. Its thickness recedes diagonally at the same angle as the platform (`features/garden/headstone.ts`, `Headstone.tsx`). The name and dates are etched in Cinzel capitals: a light lower-right edge and a dark upper-left edge, like a V-cut letter. Names are fitted by `core/stoneName.ts`: up to 3 balanced lines inside the carved border with margins, shrinking no smaller than a readable size, then middle names to initials one at a time (hyphenated middle names last; particles like "de la" and the first and last names never), and an ellipsis only for an unbreakable name. The full name still shows in the page heading. Moss is lumpy, furry clumps that grow from the top edge and its thickness, the foot, the platform edge and the carved groove, with faint specks spreading onto the face; it follows the same grime level, still thins during the cleaning hold and wipes away. Hovering the stone now brightens it slightly instead of lifting it with a shadow. `/dev/stones` previews the stone at three moss levels and with long names. Rejected: two-step plinth (read as stairs), pointed gothic and cottage slab, Fraunces lettering, a hard character limit (real names can be long; the database already caps at 120), round moss cushions (stuck on) and even-width moss bands (a hose).
17. [x] Subtler garden objects and stone fixes (owner feedback 2026-12-03). Hovering the vase, candle or incense now lifts it 1px and 2.5% larger with a lighter shadow (was 3px and 7%), and pressing sinks it 0.5px and 2.5% smaller (was 1.5px and 7%). The headstone is shaded for the sun on the right, like the vase and candle: its right side and the platform's side catch the light, the front of the platform is in shade, the stone's shadow falls on the platform in front, and the etched letters and moss are lit from the upper right. The stone's thickness is one smooth shading from the lit arch top down the side, which removes the hard line where the curve met the straight side. Moss no longer shows in the first days after a cleaning: it starts after 5 days and is faint at a week, then fills in by 60 days as before. Rejected: moving the sun to the left (the vase and candle are already lit from the right).
18. [x] Phone fixes (owner feedback 2026-12-03). The "already done today" messages for the candle, incense and stone wrap onto up to two centered lines (at most 17rem wide) and shift sideways to stay inside the garden and the screen; before, they were one long line that ran off small phones. The link preview image (`og-garden.jpg`) is redrawn with the new headstone, and a blank stone no longer shows the small line between name and dates.
19. [x] Steady garden while scrolling on phones (owner feedback 2026-12-03). The garden's height was 80% of the _dynamic_ viewport height, which changes as the phone's address bar slides away during scrolling. Each change resized the garden, changed its shape, and redrew the tree canopy (corners on a tall garden, across the whole top on a wider one), so it stuttered. It now uses 80% of the _small_ viewport height (with the address bar showing), which stays the same while scrolling.
20. [x] Banded clay vase, carved wreath and letter-style dialogs (owner picks 2026-12-03 from vase sunlit/glazed/banded, carving rose/wreath/dove, dialogs letter/garden). The vases are lit from the upper right with three thrown rings, a shaded inner wall and a shadow cast left across the grass. The leaf sprig at the top of the stone is now a small wreath tied with a bow. Every dialog and bottom sheet is warm paper with a gold inner border, a centered title over a small ornament, and squarer buttons (`[data-sheet]` rules in `styles/global.css`; `Button` now exposes `data-variant`). The link preview image is redrawn. Rejected: sunlit clay, glazed, rose, dove, and the sage "garden" dialog style.
21. [x] Gesture sounds and music (owner picks 2026-12-04 over three listening rounds). Placing a flower plays a soft drop, lighting a candle a small fire woosh, lighting incense a quieter low strike, cleaning a muffled brush, and opening photos, notes, voice memos or the life story a soft page flip (reversed on close). Quiet piano music fades in after the first tap, click or key press on a memorial page. Sound is on by default; the speaker button in the header (garden pages only) turns everything off and the choice is remembered. Howler.js plays the files in `public/sounds/`; sources and CC0 licenses are in `docs/ASSETS.md`. Rejected: realistic field recordings (background noise), synthesized bells for the candle, and the earlier paper rustles.
22. [x] Phone canopy fix (owner feedback 2026-12-07). On phones, where the garden is short enough that the canopy reaches down beside the stone, the leaves were kept off the stone but the branches weren't, so bare branch tips poked inward past the leaves. Each branch now starts further off screen so it ends inside its own leaves, and a unit test checks this for phone shapes. Checked at 320, 360, 375, 393, 414 and 430 px wide with Safari's usual visible heights.
23. [x] Plaque page look (owner pick 2026-12-07 from now/paper/overlay/plaque on #90). On memorial pages the header floats over the top of the garden with a soft dark fade and light text, and turns solid warm paper once you scroll. The page below the garden is warm paper, and the name, dates, epitaph and Share sit on a letter-style card with a gold inner border and a leaf ornament. On computers the card overlaps the bottom of the garden; on phones it sits just below the Photos/Notes toolbar so it never covers it. Other pages keep the normal header, and an owner's draft notice starts below the header so its Share button stays reachable. Rejected: a hide-until-hover bar (phones can't hover), today's white bar, paper, overlay.
24. [x] Supabase security advisor pass (2026-12-07), run locally with splinter. No errors. Fixed every warning except the intended ones: six policies on memorials, notes and profiles now read `auth.uid()` and the JWT claims once per query instead of once per row; the separate "read" policies on memorials, notes and reports are merged into one policy each with the same rules; and six foreign keys (who lit, placed, cleaned or resolved) get indexes. The remaining warnings are the SECURITY DEFINER RPCs that make up the API; DESIGN §8.1 lists them as accepted. Still to do: compare with the hosted project's Security Advisor page, which also checks Auth settings that a local database can't.
25. [x] Backups, incident plan and CI time limits (2026-12-07). A daily GitHub Action dumps the production database, restores it into a fresh local database and checks every table's row count, then encrypts it with age and keeps it for 30 days (`.github/workflows/backup.yml`, `supabase/backup/verify-restore.mjs`). It needs a one-time key setup by the owner (docs/OPERATIONS.md). `docs/OPERATIONS.md` also has the restore steps, how Sentry alerts work once its DSN is set, and an incident plan. Every workflow job now has a time limit (e2e 40 minutes).
26. [x] Account deletion (2026-12-08). Profile settings has a "Delete your account" section that explains what happens, then asks to confirm. `delete_my_account()` removes the sign-in account, profile and notes and the person's drafts; shared gardens stay up without an owner; candles, flowers and incense stay without a name (flower messages are cleared). Admin accounts are refused until the admin role is removed. pgTAP and e2e tests cover it.
27. [x] Contact form and help page (2026-12-08). `/contact` sends a message (email, category, subject, message, optional garden link) that admins read in the `support_requests` table; visitors don't need an account, and a person can send 3 an hour. `/help` answers eight common questions (cost, accounts, editing and hiding notes, reporting, family ownership, deleting, data copies). Both are linked from the footer. Email forwarding waits for Resend. Also fixed: on memorial pages the fixed header covered the keyboard "Skip to content" link; it now shows above the header.
28. [x] Home page and search (2026-12-08). "Find someone" on the home page opens a search box; `/browse` lists shared gardens whose names match, ignoring accents and capitals and allowing small typos, closest first. The home page also shows the six newest shared gardens and a three-step "How it works". Recently tended and the Your gardens row come later.
29. [x] Accessibility pass, automated part (2026-12-08). `e2e/accessibility.spec.ts` runs axe (WCAG 2.2 A/AA) on the home, search, help, contact, memorial, not-found and signed-in pages, the notes string and the flower sheet. Fixed: the primary buttons that are links ("Create a memorial") showed dark text on green because the global link rule overrode the button color; muted gray text was just under 4.5:1 on the warm paper and is a little darker. Turnstile status written down in DESIGN §8.1: account-free writes are covered; notes, reports and memorials need a server step.
30. [x] Candle ghost fix (owner feedback 2026-12-08). After a hold finished, the preview of the next empty candle stayed on for the hold's 650 ms finish, so it jumped to the following slot and a fourth "ghost" candle faded in and out. The preview is now pinned to the candle being held. A test watches for the ghost after lighting the third candle. Also fixed: on phones the home page search box sat right against the buttons above it; it now takes the place of Find someone in the button row, on its own line with the usual gap (tested on every screen size). Also made the wheel turn-around test wait for the string to settle instead of a fixed 900 ms (it failed under load).
31. [x] Backups running, and email alerts (2026-12-08). The owner set up the backup key and secret; the first backup ran green (15 accounts, 3 memorials, every site table test-restored). Two fixes on the way: age 1.4 (the owner's key is post-quantum, which Ubuntu's age can't use), and the test restore now loads only the site's own tables because the hosted login tables are a newer version than the local ones (they are still kept and counted). New: every 10 minutes a GitHub job emails memorialgarden.app@gmail.com a summary of new reports and contact messages through Resend.
32. [x] Separate music and sound effects switches (owner pick 2026-12-08). The header button is now a music note that opens a menu with Music and Sound effects, each on by default and remembered; the note shows a slash while music is off.
33. [x] Photos (2026-12-08). The garden owner adds photos from the Photos string ("Add a photo", optional caption). Each is resized in the browser and stripped of location data on the server before it's stored privately in Cloudflare R2. Visitors see visible photos on shared gardens; the owner can open one to hide or delete it. Storage safety: a 9 GB cap that the admin page shows and can raise (with a reason), warning emails at 7 GB and when full, 60 photos per garden, 30 uploads per person per day, and automatic removal of deleted files. Not yet: reporting photos, a public `media.` domain (needs the real domain), and voice memos.
34. [x] Voice memos (2026-12-09). Signed-in visitors record up to a minute from the Voice memos string ("Record a memo": record, listen back, record again or add). Up to 3 per person per garden, 10 a day, 100 per garden, counted in the same storage cap as photos. Everyone can play memos on shared gardens; the author and the garden owner can download or delete one, and the owner can hide it. Recordings are WebM/Opus (Chrome, Firefox) or MP4/AAC (Safari), checked on the server and streamed with range requests so Safari can play them. Also from the hosted security advisor report: no errors; `rls_auto_enable()` (made by the Supabase dashboard) is no longer callable through the API, and the remaining warnings are written down as accepted.
35. [x] Pop-up frame fix (owner feedback 2026-12-09). On phones, scrolling a tall pop-up (a large photo, a long form) slid its contents across the gold inner frame, because the frame is painted on the pop-up itself. Only an inner area scrolls now, inside the frame. A test checks a tall photo on a phone stays inside it.
36. [x] Reporting photos and voice memos (2026-12-09). A Report button in the photo viewer and on each memo, with the same reasons as notes. The admin page has a "Reported photos and voice memos" queue with a preview and keep / remove / remove-and-suspend. Removed items vanish for everyone but the file is kept as evidence.
37. [x] Recently tended (2026-12-09). The home page shows up to six shared gardens that had candles, flowers, incense, cleaning, notes, memos or photos in the last week, above New gardens. Busier gardens tend to come first, with some shuffling so the same few don't always lead. The row is hidden when nothing was tended.
38. [x] Voice memo waveform (owner request 2026-12-09). Memos play in an iMessage-style player: a round play button, sound-wave bars that fill in as the memo plays (tap or drag to jump), and the time. The bars are measured when you stop recording and saved with the memo. Older memos without bars show a soft flat line.
39. [x] Garden header on wide screens (owner pick 2026-12-09, option A). On computers wider than 1280px, the header's brand and Sign in sat inside a centered column while the keepsakes sit at the garden's edges. On garden pages the header now reaches the screen edges too, so they line up; other pages keep the centered header.
40. [x] Backup restore fix (2026-12-09). The scheduled backup on 2026-12-08 failed its test restore: the photos migration pre-fills `app_settings`, so loading the backup's copy of those rows collided. The test restore now empties the site's tables first. Also found: GitHub runs this repo's scheduled jobs hours late (the 09:17 backup ran at 21:21, and the 10-minute alerts job ran once in 12 hours), so alerts need a more reliable clock.
41. [x] Email alerts moved into Supabase (2026-12-10). GitHub ran the 10-minute alerts job about once in 12 hours, so contact messages and reports weren't emailed. Supabase now runs `private.send_alerts()` every 10 minutes with pg_cron and sends through Resend with `pg_net`; the key lives in Supabase Vault. A failed send is retried on the next run, and every send is logged in `private.alert_sends`. Photo and memo reports now show what was reported. The GitHub job and script are removed (migration `20261210000000_alerts_in_database`).
42. [x] Favorites and quiet gardens (owner request 2026-12-10). A Favorite button (heart) beside Share saves a shared garden to a private Your favorites row at the top of the home page. A new side-scrolling row, These gardens would love a visit, shows up to 10 shared gardens nobody has tended in 30 days, the longest-quiet first, and is hidden when there are none. New gardens is gone from the home page. Migration `20261211000000_favorites_and_love`.
43. [x] Old alerts setup removed (2026-12-09). The owner confirmed Supabase alert emails arrive, then deleted the GitHub `alerts` environment, Cloudflare's `RESEND_API_KEY` and `ALERT_EMAIL`, and the old Resend key. GitHub now has only the `backup` and `production` environments.
44. [x] Home page trim (owner request 2026-12-09). Removed the Recently tended row and its database function (migration `20261212000000_drop_recently_tended`), dropped the "Gardens you keep close." line under Your favorites, and made the home section headings larger.
45. [x] Photo by the stone (owner request 2026-12-09). The garden's owner opens a photo and taps Place by the stone; it appears in the garden as a small print with a rippled paper edge, leaning against the stone below the dates. Placing another photo swaps it. Anyone can tap it to open the photo; the owner also gets Take back from the stone. Hiding or deleting the photo takes it off the stone. Migration `20261213000000_stone_photo`.
46. [x] Turnstile decision (owner 2026-12-09). No per-action Turnstile for now: Supabase already checks Turnstile for visitor accounts, notes, memos, reports and new gardens need Google sign-in, and each has a database limit. Revisit if spam shows up (DESIGN §8.1).
47. [x] Home and loading polish (2026-12-09). The home page's top picture is now the real garden (a stone reading "Forever Loved", flowers, incense and candles, lit for the time of day) instead of the early placeholder drawing. A new "A gentle place" section says it's always free to visit, has no ads, and keeps new gardens private until shared. While a garden loads you see a softly pulsing outline of the garden instead of "Loading…"; Your gardens shows placeholder cards.
48. [x] Footer placeholder removed (owner request 2026-12-09). The "Your garden is taking shape" line left over from the first build is gone; the footer now shows only Help and Contact. The owner also finished testing on his iPhone.
49. [x] Memory prompts (owner request 2026-12-09). Writing a note shows a gentle idea such as "What would you tell Rosa today?" with Use this (starts the note with a matching opening line) and Another idea; 30 ideas in all. It disappears once you type. Recording a voice memo shows the same ideas to talk about. × hides them everywhere, and a small Writing ideas button brings them back.
50. [x] Guides (owner request 2026-12-09). Six short guides at /guides: how to write a eulogy, what to write in a memorial note, how to write an epitaph, remembering on birthdays and anniversaries, talking to children about loss, and remembering a pet. Each ends with a gentle Create a memorial. Linked from the footer, the Help page, and "Ideas for writing one" under the epitaph field.
51. [x] Writing ideas stay put (owner feedback 2026-12-09). The idea above the note box no longer disappears while you type or changes when you clear the text; only Another idea changes it. The Use this button is gone; the idea is just there to write from.

### Before building further: core-loop test

Build only the core loop (one memorial page with the garden, a note, lighting a candle, cleaning the stone), make one real memorial, share it with 5–10 people, watch whether they come back, then decide. Read competitor reviews for complaints first.

### Next: slot and object system

Turn the `/dev/art` still life into reusable parts: scene slots, objects with attachment points (vase mouth, candle wick), parts (flowers, flame), four-layer drawing for vessels, scene lighting applied to all of it, then the honeyed orchard keyframes blended by local time.

- Garden gestures are decided (DESIGN §6.3): candle cluster up to 15, 3 vases of 5 with visitor-chosen flower types, incense up to 3, shared refresh per type, one of each per visitor per day, no account for gestures (anonymous sign-in), calico cat by default.
- [x] Vase and flowers (PR #55; migration `20261116000000_flowers` applied): visitors tap the vase, pick a rose, tulip, daisy or poppy, and place it; it grows in at once and sways gently (still with reduced motion). Up to 3 vases of 5, grouped left of the stone (vase 2 appears when vase 1 is full, then vase 3); one flower per visitor per memorial per local day; each flower refreshes the shared 14-day bloom, and the next one after it fades starts a fresh bouquet. No account needed (same anonymous sign-in as candles). Flowers are lit by the time of day (`features/garden/flowers.ts`, `FlowerVases.tsx`). The vase is matte now, with a clay grain. Deferred: Undo toast, a message on a flower, the "Flowers from Alex" credit.
- Sky-inspired candle ritual: hold to light, spreading glow, rising embers (VISUAL_DIRECTION, Sky reference).

### After that

1. Rest of M1 (ROADMAP), starting with the memorial page and garden scene once the visual direction is decided.

Done earlier: cozy UI kit (restyle by changing role tokens in `apps/web/src/styles/global.css` and variants in `components/ui/*`; review at `/dev/ui` or the `ui-screenshots` CI artifact); migration deploy workflow (`.github/workflows/deploy-migrations.yml`; see SETUP.md).

### You

**On your laptop:** done (pull and install, gitleaks hook, Playwright browser with `pnpm test:e2e` passing, `/dev/ui` checked).

**In a browser** (any device):

- [x] Made yourself an admin (`profiles.is_admin = true`).
- [x] Death date: settled as required, but it can be just the year or "Around"; birth date can also be "Not sure".

- [ ] Work through the **Owner testing checklist** below on the live site (it's grouped by area; start with sections 2, 4 and 5), especially the core loop: light a candle, write and hide notes, and clean the stone. Tell me anything that looks or feels wrong. Do this before the core-loop test with 5–10 people.
- [x] Art style: decided (honeyed orchard palette, layered style B, code-drawn 2D art); see DESIGN §7.0.
- [x] **Turn on the Supabase email alerts.** Supabase dashboard → Integrations → Vault → Secrets → Add new secret, twice: name `resend_api_key` with your Resend key (Resend → API Keys; make a new one if you can't copy the old one), and name `alert_email` with `memorialgarden.app@gmail.com`. Then SQL editor → `select private.send_alerts();` should say "Nothing new" (or send an email if something is waiting). Tell me when it's done.
- [x] **Then remove the old GitHub alerts setup.** (Done 2026-12-09: `alerts` environment, Cloudflare variables and old Resend key deleted.) Once the first Supabase alert email arrives: GitHub → repository Settings → Environments → `alerts` → Delete environment. It only holds a second copy of the Resend key and the database URL, which nothing uses any more. Cloudflare's `RESEND_API_KEY` and `ALERT_EMAIL` variables aren't used either; delete them under Pages → memorial-garden → Settings → Variables.
- [ ] **Check the daily backup is green again** (after the restore fix, PR #113, is live). GitHub → Actions → "Back up the database". The first scheduled run after the fix should have a green tick (GitHub often runs it hours after 09:17 UTC). Open it and check the step "Restore the site's tables into a fresh local database and compare row counts" lists the site's tables with matching row counts, and that a `database-backup` file is listed under Artifacts. Once a month, try opening one with your key (OPERATIONS.md → Backups → Restore, steps 1–2).
- [ ] Shortlist names in `docs/NAMING.md` and run the clearance checks, including a **USPTO trademark search**. Decide by the start of M6, before buying the domain.
- [x] Create a free **Resend** account (resend.com; free plan: 3,000 emails a month, 100 a day) for report alerts to your email. Don't paste the API key in chat: when I build the alerts I'll tell you which GitHub or Cloudflare secret to put it in. Until there's a domain it sends from Resend's test address to your Resend account email only, which is all admin alerts need.
- [x] Keep an anonymous visitor's candles when they sign in with Google (DESIGN §6.3). You turned on **Allow manual linking**; a visitor who has lit a candle or cleaned the stone now links Google to the same account (`linkIdentity`) and gets their Google name and photo (migration `20261115000000_linked_identities`). If that Google account already has an account here, the app signs in to it instead.

Already done: Supabase redirect URLs (`http://localhost:5173/**`, `https://memorial-garden-2ub.pages.dev/**`), Cloudflare Pages variables (`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Production and Preview), the `production` environment (main only, required reviewer `ethanchang34`) with `SUPABASE_DB_URL` (verified by a dry run: "Remote database is up to date"), auto-delete merged branches, secret scanning with push protection, Dependabot alerts and security updates, `main` ruleset (PR required, no force pushes or deletion, `quality`/`database`/`e2e`/`gitleaks`/`semgrep` required).

### Owner testing checklist

Test on https://memorial-garden-2ub.pages.dev whenever it suits you; building carries on meanwhile. "Signed out" means a private (incognito) window. Once-a-day gestures (candle, flower, incense, cleaning) can only be repeated the next day or on another memorial, so the tactile checks in section 4 are easiest on a memorial you haven't visited today. To turn on Reduce Motion: iPhone Settings → Accessibility → Motion; Mac System Settings → Accessibility → Display.

#### New since your 2026-12-01 pass (start here)

- [ ] VoiceOver: on iPhone turn on VoiceOver (Settings → Accessibility), open a memorial and swipe through it; everything should be read in a sensible order with clear names.
- [ ] Search: on the home page tap Find someone, type part of a name without accents ("martinez"), and the garden comes up; drafts never do. New gardens lists the latest shared ones.
- [ ] Contact and help: the footer's Help opens the questions; Contact sends a message in a private window, and it appears in Supabase → Table Editor → `support_requests`.
- [ ] Account deletion: with a spare Google account, make a draft and leave a note on another garden, then Profile settings → Delete my account. You're signed out; the note and draft are gone; signing in again with that Google account starts fresh.
- [ ] Plaque look: on a memorial the top bar is see-through over the trees and turns solid when you scroll down; the name sits on a paper card below the garden (overlapping it on a computer). Sign in and the speaker stay readable.
- [ ] Phone canopy: the top corners show leaves with no bare branches poking toward the middle.
- [ ] Sounds: on a memorial, tap anywhere and quiet piano fades in. Light a candle, light incense, clean the stone and place a flower; each plays its sound as it completes. Open and close Photos or Notes and hear the page flip.
- [ ] Reporting photos and memos: from a second account, report a photo and a memo on your garden. They show on `/admin/reports` under Reported photos and voice memos, with a preview; remove one and it's gone from the garden.
- [x] Favorites: signed in, open a shared garden and tap Favorite (the heart fills). The home page now starts with Your favorites. Tap it again and the row goes away. Signed out, Favorite asks you to sign in.
- [ ] Photo by the stone: on your garden open Photos, tap a photo, then Place by the stone. Close it; the photo leans against the stone below the dates. Hover lifts it a little; tap it and it opens, with Take back from the stone. Placing a different photo swaps it. In a private window it opens with Report instead.
- [ ] Home page: the top picture is the real garden, lit for your time of day, and "A gentle place" sits under How it works. Open a garden on a slow connection and a soft outline of the garden shows while it loads.
- [ ] Memory prompts: write a note and an idea shows above the box and stays while you type; Another idea changes it, × hides them (Writing ideas brings them back). Record a memo and the same ideas show.
- [ ] Guides: footer → Guides; read each one and tell me anything you'd reword. Creating a garden, "Ideas for writing one" under the epitaph opens the epitaph guide in a new tab.
- [ ] Quiet gardens: "These gardens would love a visit" shows only once a shared garden has gone 30 days with nothing lit, placed, cleaned or written. It scrolls sideways on a phone.
- [ ] Memo waveform: record a new memo; it shows sound-wave bars that fill in as it plays, and tapping the bars jumps around.
- [ ] Voice memos: on a shared garden open Voice memos → Record a memo, allow the microphone, say a few words, Stop, listen, Add memo. It plays on the string for you and in a private window. On your own garden, Hide and Delete work. Try it on iPhone too (Safari records MP4).
- [ ] Photos: on your own garden open Photos → Add a photo, pick one from your phone and add a caption. It appears on the string; open it to hide it (a private window no longer shows it) and then delete it. The admin page shows storage use.
- [ ] Music and sounds: the music note next to Sign in opens Music and Sound effects. Turn music off and the gestures still make their sounds; turn effects off and they're silent. Both stay that way after a reload. It isn't on the home page.
- [ ] iPhone: with the ringer switch on silent, check whether you still hear the sounds (iPhone silences web sound in some cases).
- [ ] Candle catch: hold the candle on a memorial where you haven't lit one today. A tiny flame appears on the wick (or a new candle fades in beside the others) and slowly grows while the ring fills. Let go halfway and the flame shrinks back as fast as the ring drains. Hold all the way and it becomes the lit flame without restarting.
- [ ] Repeat taps: on a candle or incense you've already lit today, a press makes it sink slightly, like the vase.
- [ ] Lit candle tapped again: its own warm glow grows a little larger and brighter, then slowly fades back. No green or yellow flash, no shadow around it.
- [ ] Lit incense tapped again: the ember brightens and the smoke thickens for a moment, then settles. No shadow around the bowl.
- [ ] Clean the stone by holding it, like the candle: there's no popup. The moss thins while you hold; let go early and it comes back. When the ring completes, the moss wipes away and the gleam follows. No "The stone is clean." message.
- [ ] Phone counter: on the notes string, tap › or swipe; the counter goes straight from "1 of 6" to "2 of 6" with no flash back.
- [ ] Mouse wheel: alternating scroll down and up quickly keeps moving the string back and forth instead of stalling.
- [ ] Notes swing as the string pulls out, then settle; they swing the other way as it slides back in.
- [ ] Posting a note: the paper you wrote on shrinks out of the writing box and travels onto the line; the twine dips under it, the neighbors swing, and the clothespin clips it.
- [ ] Vase lip: look closely at a vase with flowers; the stems disappear into the dark opening with no thin slit of stem showing through the front of the lip.
- [ ] New headstone: a carved arch standing back on a deep platform (you can see platform in front of it), with its thickness on the right ending in a diagonal at the bottom. The name and years are etched in carved capitals.
- [ ] Long names on the stone: make a draft with a long name (for example "Maria Guadalupe Fernández de la Cruz Villanueva"). It wraps onto up to 3 lines inside the carved border, and only very long names get middle initials. The full name shows under the garden.
- [ ] Moss on the headstone: on a stone that hasn't been cleaned in weeks, the moss is furry clumps growing over the top edge, down the sides, along the base and the platform edge, and in the carved groove. Holding to clean thins it; finishing wipes it away.
- [ ] Hovering the stone on a computer brightens it slightly; it no longer pops forward.
- [ ] Hovering or pressing the vase, candle or incense moves it only slightly now.
- [ ] Right after you clean the stone, there's no moss at all; the first bits come back after about a week.
- [ ] The stone's right side is evenly lit from the arch down the side, with no hard line where the curve meets the straight edge.
- [ ] On your phone, tap the candle, incense or stone a second time on the same day: the "already done today" message wraps onto two lines and stays fully on screen.
- [ ] Paste a memorial link into a chat: the preview picture shows the new carved-arch stone.
- [ ] On your phone, scroll a memorial page slowly up and down so the browser's address bar hides and shows: the garden keeps its size and the tree branches stay put, with no jumping.
- [ ] The vases look round and sit on the grass: lit on the right, three rings around the body, a shadow falling left.
- [ ] The top of the stone shows a small carved wreath with a bow instead of the leaf sprig.
- [ ] Open the flower sheet, write a note, Share, and Delete draft: each is warm paper with a thin gold border and a centered title with a small ornament.

- [ ] Delete a draft: on a draft's Edit page, scroll to "Delete this draft", tap Delete draft, then "Keep the draft" (nothing happens). Do it again and confirm: you land on Your gardens with the draft gone. A shared memorial's Edit page has no delete option.
- [ ] Flowers fade one by one: tap a vase with flowers; under "In the vases" it says each flower blooms for 14 days, and every flower shows its own days left ("in bloom 11 more days").

#### 1. Creating and sharing a memorial

- [x] Dates: create a memorial from the home page and try Year, Around and Not sure. The stone shows e.g. "1932 – 2024" or "c. 1890 – 1952".
- [x] Draft limit: a third draft is refused with the 2-draft message.
- [x] Your gardens (account menu) lists your drafts, and "Share this garden" publishes one.
- [x] Signed out, a shared memorial has no draft notice and no Edit memorial link (Share is still there). A draft's link shows "This path leads nowhere".
- [x] On a phone, the create form and the memorial page don't scroll sideways.
- [x] Editing: on your memorial, tap "Edit memorial" under the name, change the epitaph and save. Write a few paragraphs in the Life story drawer, save, and check a signed-out window shows them. On a draft, change the name and the address changes with it.
- [x] Share: on your phone, Share opens the phone's share sheet with the link. On a computer, it shows the link and Copy link works.
- [x] Link preview: text yourself a shared memorial's link (iMessage, WhatsApp or Slack). The preview shows the name, years, epitaph and a garden picture. A draft's link shows the plain site preview.

#### 2. Garden gestures (signed out)

- [x] Candle: press and hold until the ring fills. The flame appears right away, the label says "Your candle is lit", and the header still says "Sign in". Holding again the same day does nothing; the next day you can add another.
- [x] Candles from two devices (a phone and a computer): the cluster shows both, and the glow spreads.
- [x] Incense: the bowl sits on the grass right of the path, between the path and the candles. Hold it until the ring fills; a stick appears with a glowing tip and smoke. Holding again the same day does nothing.
- [x] Flowers: tap the vase, pick a flower and place it. It appears right away and the header still says "Sign in". The same day the vase says "You placed a flower today". Check it looks right in the morning and at night.
- [x] Flower extras: place a flower and tap Undo in the toast; it comes back out. Signed in, add a short message; tap the vase again to see "from you" with the message. On your own memorial, hide someone else's message.
- [x] Cleaning: a memorial shared more than a week ago has moss (a newer one stays clean until then). Tap the stone and choose "Clean the stone"; the wipe starts right away and the header still says "Sign in". Trying again the same day says you've already cleaned it today. "Not now" leaves the stone as it is.

#### 3. Garden hover and hints

- [x] On a computer, pointing at the stone, vase, candle or incense lifts it slightly with a soft shadow and shows its hint as plain text, with no white box or oval. Pointing at the lower half of the incense bowl lifts it too.
- [x] On a phone, a quick tap on the candle shows "Hold to light a candle" for a moment.
- [x] After lighting, holding the candle again shows "You've already lit a candle here today" briefly in the garden.

#### 4. Tactile feel (new, PR #74)

- [x] Hold the candle: it sinks a little while pressed. The ring fills slightly faster at first, then brightens and thickens near the end. When it completes, the ring swells and fades, and the flame pops up a touch too big, settles, and gives off a few sparks.
- [x] Hold the candle and let go halfway: the ring drains back smoothly instead of vanishing.
- [x] Light incense: the new stick gives a small puff of smoke.
- [x] Place a flower: it drops into the vase with a small bounce, and the vase wobbles once. Tap Undo: the flower lifts back out.
- [x] Clean the stone: after the moss wipes away, a soft gleam sweeps across it.
- [x] Tap the candle, incense or stone again after today's gesture: it glows briefly, alongside the message.
- [x] Buttons dip slightly while pressed: Share, Write a note, the ‹ › arrows, ×, the keepsakes on the garden's sides, and the phone toolbar.
- [x] With Reduce Motion on, none of this moves: pressed objects and buttons dim slightly instead, and there are no sparks, puffs, wobbles or gleams.

#### 5. Notes and the string

- [x] On a computer, Notes slides in from the right across the whole screen with a slow-fast-slow pull. Notes lift when you point at them, and the counter reads like "1–3 of 8".
- [x] On a phone, with one note the string opens on that note with "1 of 1", and "Write a note" is a button in the header. Photos, notes, life story and voice memos open from the bottom toolbar; swipe or use the arrows to move one note at a time; the life story opens as a sheet.
- [x] Tap a note to read it in full; edit, delete and hide are there.
- [x] With 4 or more notes on a computer, ← → and the mouse wheel each move one note. Scroll down a few notches and then up: it turns around on the first notch up.
- [x] Moving along, the notes swing slightly the opposite way and settle when the string stops.
- [x] At the first or last note, pressing ← or → (or scrolling further) stretches the string a little and it springs back.
- [x] With 6 notes, scrolling all the way right ends with the last note at the right edge ("2–6 of 6"), not one note and empty twine.
- [x] Tapping a note wiggles its clothespin as the note opens.
- [x] Post a note: it flies onto the line from above and the clothespin clips it.
- [x] Clicking or tapping outside the notes (above, below, or in the gaps) pulls the string back in, sliding toward its keepsake as the dim fades. Escape and × do the same. Clicking a note, a button or the counter keeps it open.

#### 6. Reports (needs a second Google account)

- [ ] Report review: report one of your notes from a second account. Open **Reports** in your account menu, choose Keep the note, write a reason and save; the queue empties. Report again from a third account (or later) and try Remove.

#### 7. Optional, on your laptop

- [ ] Run `pnpm dev` and look at `/dev/art` (swaying flowers, flickering flame, drifting petal), `/dev/palettes` and `/dev/directions`.

#### Already passed

- [x] Sign in with Google; the header shows your display name (no photo).
- [x] Profile settings: rejected names (`Free $$$`, `Admin`, an emoji) show the right message; a valid name saves and the header updates.
- [x] Sign out from Profile settings lands on the home page with no flash of the settings page.
- [x] The garden matches your local time of day (morning, day, golden hour, evening, night).
- [x] The garden fills the width and most of the screen on phone and computer, with the path centered on the stone, the canopy across the top, and a few leaves falling.
- [x] Fireflies blink in the evening and more of them late at night; with Reduce Motion they hold still.
- [x] On a computer, the photos, life story, notes and voice memos keepsakes sit on the garden's edges and lift on hover; photos, notes and memos pull out on a string, the life story opens a drawer, and Escape or × closes either.
- [x] Notes: signed out you're asked to sign in; signed in you can write (with a blank line), edit ("edited") and delete. On your own memorial, a hidden note disappears for others.
- [x] Reporting: from a second account, report one of your notes; it shows in the `reports` table.
- [x] Linking: light a candle signed out, then sign in with a new Google account; you keep the candle and get the Google name. Your usual Google account just signs you in.

### Reminders

- `pnpm-workspace.yaml` ignores audit advisory GHSA-fc5q-39xc-vjpf (picomatch ReDoS, no patched version yet; only reached through `@sentry/cloudflare` → `vite` at build time, not in the Worker bundle). Remove the `auditConfig` entry once picomatch ships a fix.
- `pnpm-workspace.yaml` overrides `miniflare>ws` to `^8.23.0` for audit advisory GHSA-37g9-w4hg-h9qr (ws memory exhaustion; every miniflare release still pins ws 8.21.0). miniflare only runs inside wrangler for local API development and deploys, not in the Worker or the website. Remove the override once a miniflare release depends on ws 8.23.0 or later.
- When adding Turnstile, Stripe, or Cloudflare Web Analytics, extend the CSP in `apps/web/public/_headers`.
- R2 (M1) needs a card on file; the $5 billing alert is already set under Notifications.
- At launch, publish the Google OAuth app, add the production domain to Supabase's redirect URLs, and remove `X-Robots-Tag: noindex` from `apps/web/public/_headers` (see the NAMING.md rename checklist).

## Environment notes

- Dependabot skips major `@types/node` updates so types match the Node 22 runtime; bump them together with `.nvmrc` and CI.

- pnpm 11 requires explicit approval for package install scripts. `esbuild`, `lefthook`, and `workerd` are approved in `pnpm-workspace.yaml`. pnpm also rejects packages newer than its minimum release age; pick an older version instead of adding an exception.
- Supabase CLI 3 targets the local database by default; use `--remote` (check `--help`) for the hosted project.
- The local Supabase stack publishes ports on all interfaces by default; SETUP.md explains how to limit Docker to localhost.
- No real credentials or secret values are in the repo.
