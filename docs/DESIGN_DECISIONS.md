# Design decisions

One place for the tools used to design the site, the looks that were tried, and the rules the interface follows. The full decisions live in DESIGN (§2 log, §7 visual design); this file explains why, and points to where each choice was made. It is also the draft for the "Tools and choices" page (ROADMAP, ideas to evaluate).

## Agent skills and design tools

Project-only skills live in `.kiro/skills/` (sources and licenses in its README). Project rules in `AGENTS.md` and the owner's decisions in `docs/` win over anything a skill suggests.

| Tool                                              | Status            | What it was for, and why                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Emil Kowalski's skills (emilkowalski/skills, MIT) | Used              | The motion rules behind every transition: durations, easing, origin-aware menus, interruptible motion, reduced motion. `review-animations` and `find-animation-opportunities` drove the page-by-page audit (`docs/MOTION_AUDIT.md`), and the motion pass was built from it (`docs/MOTION_CHECKLIST.md`). |
| Emil's `animate-expo` and `write-swift`           | Skipped           | React Native and Swift; this site uses neither.                                                                                                                                                                                                                                                          |
| Anthropic's frontend-design (Apache 2.0)          | Used              | Guidance for the restyle so the site stops looking generic: committed type, palette and layout choices instead of defaults.                                                                                                                                                                              |
| Craft rules from a video the owner shared         | Used              | Listed under "Interface rules" below.                                                                                                                                                                                                                                                                    |
| Impeccable                                        | Parked (owner)    | Owner installs it on his own laptop and brings findings back. Its `.impeccable/`, `PRODUCT.md` and `DESIGN.md` are not committed.                                                                                                                                                                        |
| tasteskill.dev                                    | Not yet evaluated | On the ideas list.                                                                                                                                                                                                                                                                                       |
| Figma MCP                                         | Not yet evaluated | Nothing is designed in Figma; the review pages play that role.                                                                                                                                                                                                                                           |
| Playwright CLI                                    | Skipped           | Playwright is already used directly for screenshots, review videos and the e2e suite.                                                                                                                                                                                                                    |
| Watermark-removal skill (Guillaume Meyer)         | Skipped           | A search of the repo found no hidden watermarks to remove (the only match was `CLAUDE.md`, which is not shipped).                                                                                                                                                                                        |
| Hyperframes, Sellbird                             | Later             | Promotional videos and business outreach, decided closer to launch.                                                                                                                                                                                                                                      |

Libraries (Radix, Motion, Rive, Sonner and so on) and the rules for adding one are in DESIGN §7.2.

## How choices get made

New art, sounds and effects are shown on a review page first, and the owner picks. Review pages live on the `review/companions` branch, which is never merged (its PR, #128, was closed on 2026-12-17 once every option was decided). New review pages go on the same branch. They stay online at https://review-companions.memorial-garden-2ub.pages.dev/companion-review/:

| Page         | Topic                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------- |
| r2–r15       | Companions: vase and candle cluster, birds, dogs, rabbit, cat coats, companion sounds and idle movement |
| r16–r18, r21 | Memorial stones, the Japanese family pillar, stone edges                                                |
| r19–r20      | Small motions, publish petals, menus, search clear, titles                                              |
| r22          | Garden speed                                                                                            |
| r23          | Restyle directions A, B and C                                                                           |
| r24          | B without dots, and B2 (chosen)                                                                         |

The earlier garden scene directions (painted, layered paper, pressed flower) and why layered paper won are in `docs/VISUAL_DIRECTION.md`.

## Interface looks (December 2026)

Everything around the garden was restyled so it would stop looking generic or AI-made. Three directions were shown on the real pages (r23), then two variants (r24).

| Direction              | Palette                                        | Fonts                                                  | Shapes                                                                           | Outcome                                                                                                |
| ---------------------- | ---------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| A. Carved stone        | Limestone grey, granite ink, moss green        | Cormorant Garamond, Alegreya Sans                      | Flat carved tablets for buttons, plaques with a groove border for cards          | Clean, but less personal than B. Its palette and groove carried into B2.                               |
| B. Paper and twine     | Airmail-blue paper, ink-blue text              | Young Serif, Karla                                     | Paper tags with a punched hole for buttons, taped paper slips set a little askew | The taped, tilted paper felt personal. The blue and the punched-hole dot on every button were dropped. |
| C. Garden markers      | Linen and moss, wood-stained secondary buttons | Bitter, Figtree                                        | Seed packets with a coloured band                                                | Rejected.                                                                                              |
| **B2. Paper on stone** | A's stone grey and moss                        | Young Serif headings, Karla text, Cinzel on the stones | B's tape and tilt with A's carved groove                                         | **Chosen (2026-12-15).**                                                                               |

What B2 looks like in practice (full spec in DESIGN §7.0):

- `.paper-slip` (groove, tape, alternating tilt) for cards, garden lists, How it works, the garden's name card, the home welcome and desktop windows.
- `.paper-panel` (groove only) for forms, settings, help, notifications and admin.
- Buttons have 3 px corners and a ledge shadow. No pills and no dots.
- The home welcome is a note taped over a full-width garden; on phones it sits under the garden.
- No all-caps labels and no "·" joined details (Your gardens shows a Draft badge).

Fonts removed in the restyle: Fraunces, Nunito, Cormorant Garamond, Alegreya Sans, Bitter, Figtree.

## Interface rules

- **Nested corners:** inner radius = outer radius − padding. The radius scale is 2–6 px.
- **Borders** are a see-through tint of the text colour, not a solid hex. No raw hex colours in components.
- **Colour** tokens are in OKLCH, and gradients blend `in oklch`.
- **Icon strokes** match the text weight: 2.25 in bold buttons.
- **Dark mode** (planned "evening" theme): show depth with lighter surfaces instead of shadows.
- **Viewport height:** `dvh`, not `100vh`, so phone toolbars don't cut off content. The garden uses `svh`.
- **Touch and width:** targets are at least 44 px, and every layout works from 320 px wide.
- **Text:** as little interface text as possible. All of it lives in `apps/web/src/locales/en/common.json`.
- **Motion:** respect reduced motion. Animate only `transform` and `opacity` where possible, so the compositor thread can run it (the falling leaves and fireflies work this way). The owner's motion rules are in ROADMAP "Motion rules".

## Parked

- **Gooey plus** (a + that splits into a fan of actions): on the music button it would lose its labels, and on the strings it would repeat the "add" slot. Revisit if a place with several actions appears.
- **Pre-building the keepsake panels:** on hold since the owner found the panels smooth enough (2026-12-16).
