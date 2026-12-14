# Motion checklist

Hand tests for the small UI motions (WORK_LOG 74 and 75). Try each on a phone and a computer. Then turn on reduced motion and run the last section.

Reduced motion:

- iPhone: Settings > Accessibility > Motion > Reduce Motion
- Mac: System Settings > Accessibility > Display > Reduce motion
- Windows: Settings > Accessibility > Visual effects > Animation effects (off)

## Buttons and tooltips

- [ ] Pressing any button dips it slightly and it springs back on release.
- [ ] On a computer, hovering an icon button shows its tooltip growing out of the button. Moving straight to the next button shows the next tooltip at once.

## Menus

- [ ] Tap the music button (top right). The menu starts as a pill over the button and grows down into the menu.
- [ ] The two rows (Music, Sound effects) appear one after the other, not together.
- [ ] Close it (tap outside, or Escape on a computer). It shrinks back into the button.
- [ ] Tick Music on, then off. The music icon blurs and grows between the two looks instead of snapping.
- [ ] Sign in and tap your name (top right). Same pill-to-menu growth, and the rows arrive one by one.
- [ ] Pick a menu row (for example Your gardens). It goes there with no stuck or doubled menu.
- [ ] On a narrow phone (or the smallest window), both menus still open fully on screen.

## Favorite

- [ ] Signed in, open a shared garden and tap Favorite. The heart fills in with one small pop.
- [ ] The button doesn't fade or flicker while it saves.
- [ ] Tap again to unfavorite. The heart empties with no pop.
- [ ] Tap several times quickly. It ends in a sensible state, and the home page's favorites list matches the heart.

## Share and petals

- [ ] Open a shared garden, tap Share (on a computer you get the share window; on a phone the phone's share sheet opens instead, so use the computer for this).
- [ ] Tap Copy link. Petals drift up from the button and fade, and "Copy link" eases into "Copied".
- [ ] Tap Copy link again. A fresh set of petals plays.
- [ ] Close the window and open Share again. No petals until you copy.
- [ ] Make a new draft garden and tap Share this garden. The window says "Your garden is shared" and petals rise from along its whole bottom edge.
- [ ] Petals never cover the link text or the buttons in a way that's hard to read.

## Forms

- [ ] Settings > Profile: type the display name "Admin" and Save. The box gives one short side-to-side nudge and the message under it fades in.
- [ ] Type "Free $$$" and Save. Same nudge, new message.
- [ ] Contact page: enter a bad email, leave the subject and message empty, and send. Each problem field nudges once.

## Search

- [ ] Home page: tap Find someone and type. The clear button (×) fades in at the right of the box once there is text.
- [ ] The × is easy to hit with a thumb.
- [ ] Type two words and tap ×. The words blur and fade away one at a time, the box is empty, and the keyboard stays up (on a phone).
- [ ] Start typing again right after tapping ×. The new text shows normally, with no leftover faded words.
- [ ] Results rise into place one after another as you type.

## Pages

- [ ] Home page: the small heading, the big title and the text under it rise in one after another.
- [ ] Open a garden: the page eases in, and the name, years and buttons under the garden rise in line by line.
- [ ] My gardens: the list rows rise in one after another.

## Reduced motion on

- [ ] None of the above move: menus just appear, no petals, no heart pop, no nudge, no rising text, no word dissolve (the search box empties at once).
- [ ] Everything still works: menus open and close, Favorite saves, Copy link copies, × clears the box.
