# Motion checklist

Hand tests for the small UI motions (WORK_LOG 74 to 77). The site has no custom tooltips; the only one is the browser's own label when you hover the music button.

## Computer

### Menus

- [ ] Opening the music menu or your name menu doesn't hide the page's scrollbar or shift the page sideways.
- [ ] Tap the music button (top right, in a garden). A pill the size of the button appears just under it and grows into the menu.
- [ ] Music and Sound effects slide in one after the other, after the menu has opened.
- [ ] Open and close the music menu many times, quickly and slowly, by tapping the button and by clicking outside. Music and Sound effects never change by themselves.
- [ ] Tick Music on, then off. The music icon blurs and grows between the two looks.
- [ ] Your name menu grows the same way, its rows arrive one by one, and no row (including Notifications) flashes.
- [ ] Closing your name menu doesn't make the button's hover highlight flicker.
- [ ] Pick a row, such as Your gardens. It takes you there.

### Dialogs

- [x] Share, Place a flower, the report form and the "are you sure" windows open quickly and smoothly.

### Favorite

- [ ] Signed in, open a shared garden and tap Favorite. The heart fills in with one small pop.
- [ ] The button doesn't fade or flicker while it saves.
- [ ] Tap again to unfavorite. The heart empties with no pop.
- [ ] Tap several times quickly. The heart settles on on or off, and the favorites list on the home page agrees with it.

### Share and petals

- [ ] Open a shared garden and tap Share. The site's share window opens (not the Mac share menu), with Copy link.
- [ ] Tap Copy link. Petals drift up from the button and fade, and "Copy link" eases into "Copied".
- [ ] Tap Copy link again. A fresh set of petals plays.
- [ ] Tap Share… in the window. The Mac share menu opens.
- [ ] Close the window and open Share again. No petals appear until you copy.
- [ ] Make a draft garden and tap Share this garden. The window says "Your garden is shared", and petals rise from along its whole bottom edge.
- [ ] The petals never make the link or the buttons hard to read.

### Forms

- [ ] In Settings > Profile, set the display name to "Admin" and save. The box gives a short side-to-side nudge, and the message under it fades in.
- [ ] Save again without changing it. It nudges again.
- [ ] Change it to "Free $$$" and save. It nudges again and shows the new message.
- [ ] On the Contact page, enter a bad email, leave the subject and message empty, and send. Each problem field nudges. Send again: they nudge again.

### Search

- [ ] Type in a search box. A clear button (×) fades in at the right once there's text, and it's easy to click.
- [ ] Type two words and click ×. The words blur and fade away one at a time, and the box empties.
- [ ] Start typing again right after clicking ×. The new text shows normally.
- [ ] Results rise into place one after another as you type.

### Home search suggestions

- [ ] On the home page, tap Find someone and type "ro". The page stays put, and matching gardens appear in a list under the box (picture, name, years), one after another.
- [ ] Click a suggestion. It opens that garden.
- [ ] Type again and press Enter (or click Search). It goes to the full results page.
- [ ] Use the down and up arrows to move through the list, then Enter to open the highlighted garden. Escape closes the list.
- [ ] Clicking elsewhere closes the list.

### Pages

- [x] On the home page, the small heading, the big title and the text under it rise in one after another.
- [ ] Below the hero, Your favorites, How it works and A gentle place rise in as you scroll to them (any already on screen rise in just after the hero).
- [x] A garden fades in, and the name, years and buttons rise in line by line.
- [ ] My gardens shows no empty boxes while it loads (on a slow connection, faint boxes appear after half a second), then the rows rise in one after another.

### Garden speed

- [ ] Open Notes, Photos and Voice memos on a garden. Each opens without a pause, and the falling leaves (and fireflies in the evening) keep moving behind the panel.
- [ ] Hover the candles, vase, incense, stone and companion. Each still lifts or brightens as before, and the garden looks the same as before.

## Motion pass (WORK_LOG 85)

Computer:

- [ ] Open a garden's Notes and tap a note. It grows out of the card you tapped (the card looks lifted off the string). Close it: it shrinks back onto its clothespin.
- [ ] Same with a photo on the Photos string.
- [ ] As the owner, add a photo. The string scrolls to it, it drops onto the line with a small swing, and the clothespin clips.
- [ ] Record and save a voice memo. It lands the same way.
- [ ] Place a flower. In the picker, the flowers appear one after another. After placing, the flower arcs into the vase from the right.
- [ ] Share → Copy link. "Copy link" blurs out while "Copied" blurs in, in the same spot.
- [ ] Music menu: tick Music on and off. The old icon blurs out as the new one comes in. The tick next to Music draws itself on.
- [ ] Favorite a garden. The heart fills from the bottom up, then pops.
- [ ] Settings → Profile: change your name and Save. The button briefly shows a check and "Saved", then goes back to "Save".
- [ ] Settings → Notifications: flip a switch. The knob stretches a little as it slides, and the colour fills in behind it.
- [ ] Notifications page (with a few notifications): rows arrive one after another.
- [ ] Help page: open a question. The answer opens smoothly and the arrow turns. Close it again.
- [ ] Close any window (Share, Place a flower, the report form). It fades out quickly instead of vanishing, and you can click straight away on whatever is behind it.

Phone (later):

- [ ] Notes and photos grow out of their card and shrink back.
- [ ] Phone sheets (Share, Place a flower) slide down and fade when closed.
- [ ] A new photo or voice memo lands on the string.

## Phone sheets (WORK_LOG 87)

- [ ] Open the life story on a phone. Drag the grey bar down slowly past about half the sheet and let go: it slides away and closes.
- [ ] Drag it down a little and let go: it springs back up.
- [ ] Flick it down quickly, even a short way: it closes.
- [ ] Drag it up: it stretches only slightly and springs back.
- [ ] Try the same on Place a flower and on a note you're reading.
- [ ] The × button still closes each sheet.

## Loading (WORK_LOG 95)

- [ ] With a slow connection (DevTools, Network, "Slow 4G"), open a garden: the grey stone shape fades into the real garden instead of vanishing.
- [ ] Open Your gardens on the same slow connection: the grey boxes fade into your cards. On a normal connection no boxes appear at all.

## Number pop-in (WORK_LOG 96)

- [ ] On a garden with notes, write a note: on a computer, the "Notes (n)" label beside the stone rolls up to the new number.
- [ ] Delete one of your notes: the number rolls down.
- [ ] With some of the notes yours, open the notes and check the Yours (n) filter does the same.

## Candle flames (WORK_LOG 97)

- [ ] On a garden with several candles, the flames look and flicker as before.
- [ ] Hover the candles on a computer, and press and hold them: the flames lift and sink with the candles and stay on the wicks.
- [ ] Light a new candle: its flame still pops up after the hold.
- [ ] On a phone, open Notes or Photos: the flames keep flickering while the panel opens.

## Phone (later)

- [ ] Open Notes, Photos and Voice memos. No freeze; leaves and fireflies keep moving behind the panel.

- [ ] Pressing any button dips it slightly, and it springs back when you let go.
- [ ] Both menus (music and your name) open fully on screen, grow out of their button, and never change Music or Sound effects by themselves.
- [ ] The Photos and Notes panels slide up quickly.
- [ ] Favorite: the heart pops, and the button doesn't fade while saving.
- [ ] Tap Share on a shared garden. The phone's own share sheet opens.
- [ ] Share to any app (or Copy) from the sheet. Petals rise from the Share button. Close the sheet without sharing: no petals.
- [ ] Make a draft and tap Share this garden. The window says "Your garden is shared", and petals rise from its bottom edge.
- [ ] Settings > Profile with "Admin", then "Free $$$": the box nudges on every save, and the message fades in.
- [ ] Home search suggestions appear under the box and are easy to tap.
- [ ] Search: the × is easy to hit with a thumb. Tapping it dissolves the words, and the keyboard stays up.
- [ ] Home page: the hero rises in, and the sections below rise in as you scroll.
- [ ] A garden fades in, and the name and years rise in line by line.
- [ ] My gardens shows no empty boxes during a normal load.

## Reduced motion (optional)

Turn on Reduce Motion (iPhone: Settings > Accessibility > Motion; Mac: System Settings > Accessibility > Display). Nothing above should move, and everything should still work.
