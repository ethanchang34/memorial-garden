# Motion audit (2026-12-15)

A page-by-page check of the site against the owner's motion rules (ROADMAP "Motion rules") and the transitions list still open, using Emil Kowalski's `review-animations` and `find-animation-opportunities` skills. Nothing here is built yet; the owner picks what to do.

Status: **holds** (already true), **gap** (should change), **n/a** (the site has nothing this applies to).

## Rules

| Rule                                            | Status | Evidence                                                                                                                                                                                                                                                                                                         | What to do                                                                                                             |
| ----------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Stretch moving knobs 12%                        | gap    | The notification switches (`NotificationSettingsForm.tsx:62`) slide their knob by animating `left`, a layout property, with no stretch.                                                                                                                                                                          | Move the knob with `translate` and stretch it 12% wider mid-move, so it reads as being pulled.                         |
| Stagger details as they settle                  | gap    | Dialogs show all their contents at once: Place a flower's grid of flowers (`PlaceFlower.tsx:175`), Share, Report, the notifications list (`NotificationsPage.tsx:62`).                                                                                                                                           | Rows or tiles arrive 30 ms apart once the dialog has opened (same as the menus).                                       |
| Arcs for object movement                        | gap    | A posted note flies onto the string in a straight line (`KeepsakeString.tsx:260`); a new flower drops straight down into the vase (`global.css` `garden-flower-new`).                                                                                                                                            | Give both a small arc (the note lifts, then drops onto the line; the flower curves in from the side it was picked on). |
| Pulse to confirm success                        | gap    | A new photo or voice memo appears on its string with no landing, and the toast is the only sign it worked (`PhotosString.tsx:222`, `MemosString.tsx:238`); notes already fly in and get clipped. Save buttons (profile, Edit, life story) only show a toast.                                                     | New photos and memos land like notes (swing in, clothespin clip). Save buttons briefly show a check that settles back. |
| Ease-in-out for moves                           | holds  | The note flight uses `cubic-bezier(0.65, 0, 0.35, 1)`; the string scroll is the browser's smooth scroll; things that enter use ease-out.                                                                                                                                                                         | Nothing.                                                                                                               |
| No bounce on everyday UI                        | holds  | Buttons, menus, dialogs and the search box have no overshoot. The garden gestures do overshoot slightly (candle flame, flower drop), by owner choice for the tactile feel (DESIGN "Tactile feedback"). The Favorite heart's pop (1.22×) is the one small overshoot on everyday UI; it's occasional, so it stays. | Nothing.                                                                                                               |
| Don't tween while held                          | holds  | Hold-to-light rings fill in step with the press (that's their job); swiping the string is native scrolling with nothing added.                                                                                                                                                                                   | Nothing.                                                                                                               |
| Exits 20% shorter than entrances                | gap    | Dialogs and phone sheets still vanish instantly (parked in #149: animating them out swallowed the next tap). Menus and tooltips already exit 20% shorter.                                                                                                                                                        | Fade dialogs out in 200 ms and let the page take taps straight away during it. Needs its own careful change and tests. |
| Overlap old and new states                      | gap    | "Copy link" → "Copied" and the music icon swap the old state out instantly and only animate the new one in.                                                                                                                                                                                                      | Let the old label or icon blur out while the new one blurs in, both stacked in the same spot.                          |
| Use masks for reveals and color changes         | partly | Cleaning the stone already wipes with a mask. The Favorite heart and the switches change colour all at once.                                                                                                                                                                                                     | The heart fills from the bottom up with a mask; the switch track fills behind the knob.                                |
| Rubber band past drag boundaries                | holds  | The strings are native scroll containers: iPhone rubber-bands them and Android stretches them at the ends; arrow keys and the mouse wheel get a small bump at the ends (`KeepsakeString.tsx:139`).                                                                                                               | Nothing.                                                                                                               |
| Reuse the same layout id across a shared object | gap    | Tapping a note or photo on the string opens a separate centred window; nothing connects it to the card you tapped (`PhotosString.tsx:290`).                                                                                                                                                                      | The tapped card grows into the open note or photo, and shrinks back to its spot on the string when closed.             |

## Transitions list (still open)

| Transition                 | Where it would go                                                        | Verdict                                                                            |
| -------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Checkbox check             | The notification switches and the music menu's checks                    | Do: the tick draws itself on.                                                      |
| Toast open and close       | Every toast (Sonner)                                                     | Already handled by Sonner. Nothing to do.                                          |
| Skeleton loader and reveal | The garden's loading shape, Your gardens                                 | Do, small: the loading shape cross-fades into the garden instead of being swapped. |
| Number pop-in              | The counts on the keepsakes ("Notes (3)"), "Yours (n)"                   | Do, small: the number rolls up when a note, photo or memo is added.                |
| Shimmer text               | "Loading…" messages                                                      | Skip: they show for a fraction of a second.                                        |
| "Learn more" hover         | The Help page answers (`HelpPage.tsx:26`, a `<details>` that snaps open) | Do instead: the answer opens smoothly and the arrow turns.                         |

## Feature ideas the rules suggest

These go beyond polish; each is small and fits the garden's calm style.

1. **Notes and photos open from where they hang** (shared object). Tapping a note lifts it off the clothespin and it grows into the reading view; closing puts it back on its pin. This is the biggest single improvement to how the strings feel.
2. **New keepsakes land on the string** (pulse to confirm). A just-added photo or voice memo swings onto the line and gets clipped, like a note does today, so adding something feels finished without reading the toast.
3. **The flower travels into the vase** (arcs). After picking a flower, it arcs from the picker toward the vase before settling, linking the choice to the result.
4. **Saved, with a quiet check** (pulse to confirm). Save buttons on Edit, Profile and the life story turn into a check for a moment, so saving is obvious even if the toast is missed.

## Not done on purpose

- No new motion on anything people do many times a minute (typing, scrolling, the string arrows).
- The garden's ambient life (leaves, fireflies, swaying) keeps running behind panels (owner, 2026-12-15).
- Everything stays off with reduced motion, as now.

## Suggested order

1. Quick fixes: switch knob (stretch, `translate`), overlap for text and icon swaps, dialog content stagger, Help answers opening smoothly, ticks drawing on.
2. Features 2 and 4 (landing on the string, saved check): small and reuse what exists.
3. Feature 1 (notes and photos open from where they hang): the most work, the biggest payoff.
4. Feature 3 (flower arc) and the dialog exit fade, each on its own with careful testing.
