# Changelog

Changes to how the Album Club Crate site works. Weekly album updates, corrections to past weeks and changes to the Show & Tell rotation are data, not features, so they aren't listed here.

The site's own Release notes section shows only the two most recent versions, boiled down to a few short lines each. This file keeps the full detail.

## v2.7 · Dec 6, 2026

- **Pick your December countdown:** in December, when Christmas and Hanukkah share the month, the greeting strip has two round buttons (🕎 / 🎄) to switch its countdown. Hanukkah view: "N days till Hanukkah" with an unlit menorah before it starts, the nightly menorah during it, and a fully lit "Hanukkah wrapped up" after. Christmas view: "N days till Christmas" with a bare tree before Dec 13, then the ornament countdown, Christmas Eve and Christmas Day. The choice is remembered on the phone (`ac.holv`); until someone picks, the strip shows the automatic one. The page colors still follow the date.
- **Poster-style Rocco:** all five Rocco photos (`rocco-party`, `-peek`, `-side`, `-sit`, `-sleep`) are redrawn in the record label's poster style: four flat tones from the page palette (dark brown, rust, mustard, cream), the white sticker border and stray bits of blanket or pillow removed, and cut-off edges faded out instead of ending in hard lines. A thin cream edge keeps the dark parts from melting into dark mode. The B-sides panel uses the sleeping one. Toasts give the peeking picture a little more room. Every link to them carries `?v=2` and the service worker cache moves to `crate-v5`, so phones that saved the old photos for offline use fetch the new ones right away. (A round close-up version was tried first and dropped.)
- **Easter egg: the B-sides.** Pinching out while the page is already at normal size slides two cardboard-box flaps in from the sides (kraft color with corrugation lines and "This side up" / "Fragile · Vinyl" stamps), following your fingers: Rocco asleep in a round, gold-ringed close-up of his face (`img/rocco-face.webp`, cropped from `rocco-sleep.webp`) ("Shh. Rocco's on break back here.") on the left and a joke "Side B" tracklist on the right. Pinch far enough and they stay open (first find shows a toast; `ac.bside`); pinch in or tap to close. Uses Safari's gesture events, or two-finger touch distance elsewhere. Not in release notes on purpose.
- **No accidental zoom on phones:** double-tap zoom is off page-wide (`touch-action:manipulation`), and on phones every text box and drop-down is 16px so iPhones no longer zoom in when you tap the search boxes. Pinch zoom is left on for accessibility, but you can't pinch the page smaller than its normal size: the viewport has `minimum-scale=1`, `html,body` clip sideways overflow, and on very narrow phones (≤350px) the Listen on switch wraps to three columns instead of pushing the page wider.
- **Log week ranges** end the day before the next week starts, so Week 31 reads Nov 30–Dec 5 now that Week 32 starts on a Sunday.
- **No long-press menus on controls:** long-press (and right-click) menus, text callouts and image dragging are off on the grid and its magnifier, the turntable, the swipe deck, album covers and album titles that open the details sheet, rating buttons, the Listen on and Log/All 500 switches, the sheet's picker buttons, the slim Crate bar, holiday graphics, Share and page dots. Text worth copying keeps its menu: album notes, log text, the whole list, release notes, the footer. The zoomed cover keeps its menu so people can save the art.
- **Evergreen link preview:** `preview.png` no longer shows this week's albums, counts or the next Show & Tell. It's a fixed card (title, "Working through Rolling Stone's 500 Greatest Albums together, two a week", 500 / 2 a week / 2× Show & Tell a month, a decorative grid and a "Spin it every Sunday" sticker) with matching evergreen description text, so the weekly task no longer rebuilds it. `tools/preview.cjs` builds it on demand (cache-busting `?v=` comes from its `VERSION`).
- **Sunday weeks:** from Week 32 (Dec 6, 2026) weeks start on Sundays, and the weekly update runs Sunday morning. `wkStart(w)` keeps Weeks 1–31 on their Mondays. The Show & Tell engine still finds the 1st and 3rd Mondays (and `nextDate` is still that Monday), but from Dec 6, 2026 `fmtD` shows each Show & Tell week by its Sunday start (Dec 6, Dec 20, Jan 3, …). Album birthdays "this week" now run Sunday to Saturday, and the welcome card says "Two albums every Sunday." Every week date on the page (This week's header, the join-week picker, Wrapped's year, Coming up and the finish projection) now goes through `wkStart`. `tools/preview.cjs` no longer calls the removed `mon()` helper; it reads the next Show & Tell date from `SCH`.
- **Amazon Music:** a fifth Listen on choice (`ac.svc` = `"amz"`), labeled "Amazon" on the switch and "Listen on Amazon Music" on the album buttons. Links are Amazon Music searches (`music.amazon.com/search/Album Artist`), which open the Amazon Music app on phones that have it. On phones the five choices sit in an even five-column row under the "Listen on" label.
- **YouTube:** a fourth Listen on choice (`ac.svc` = `"ytm"`), labeled "YouTube" everywhere; Apple Music is now labeled "Apple" to match (Spotify, Apple, TIDAL, YouTube). The Listen buttons on the albums use the full names: "Listen on Apple Music" and "Listen on YouTube Music". Every Listen link becomes a YouTube Music search (`music.youtube.com/search?q=Album Artist`), which opens the YouTube Music app on phones that have it. On phones the "Listen on" label sits on its own line above the switch so all four fit on one row.
- **UI/UX pass (shorter page):** the phone page went from about 10,500px to 8,000px tall for a member.
  - Your crate moved up to sit right under This week's albums; Wrapped and the Show & Tell card follow it.
  - Wrapped folds into its slim bar on later visits once you've seen it (`ac.wrseen`); "Show" opens it for that visit only (sessionStorage `ac.wrnow`). Hide still works as before.
  - List position, release year, fun facts and milestones sit in a "More stats" drop-down (`#moreStats`, class `mstats`).
  - This week's liner note moved out of the cards and into the album sheet as a "Liner note" card at the top.
  - The log has a "The log / All 500" switch (`.lgsw`); All 500 swaps the whole list into the same spot, and the separate section is gone. The heading and count follow the switch.
  - Log rows on phones: the thumbs and star moved into the album sheet (a "Your rating" row under the artist, 58×46px buttons). The row's right side shows your rating as a small icon (green thumb, grey thumb down, gold star; CSS `:has` on the hidden buttons) and a chevron, and the whole row opens the sheet. Wider screens keep the inline buttons with a bigger invisible tap area.
  - Fun facts and Show & Tell picks get page dots on phones, and the Show & Tell row shows a sliver of the next card.
  - On touch screens the grid's readout says "Touch and slide across the grid to see each album."
  - Desktop: Share sits beside the % sticker instead of on top of it, This week's covers are bigger, and the add-to-home-screen bar only shows on phones and tablets.
  - Phones: the masthead eyebrow keeps "Rolling Stone's 500" on one line and clears the Share button.
  - Hours of music shows "—" instead of "…" once the track-length lookups have finished (or were skipped) without an answer.
  - Big covers with no picture (swipe deck, album sheet) look like a record sleeve with the disc peeking out.
  - Welcome card: "Just looking around" is now a full-width secondary button above the "another device" link.
- **Show & Tell rules:** the up-next card, the welcome card and the picks section now say twice a month (1st and 3rd Mondays). `rotData` has `orgMonths` ([1,6]): the organizer takes the 1st-Monday slot in January and June. The schedule now gives Jun 7, 2027 to Nathan, which moves later turns one slot.
- **Album notes:** tapping an album's cover or title, on This week's cards or in the log, opens a sheet (a `<dialog>`; a bottom sheet on phones) instead of going straight to the stream. The sheet shows the cover, rank and week, then The vibe, Best paired with, Why it's important and Who it influenced, with a big Listen button that follows the Listen-on choice. Ctrl/cmd-click still opens the stream, and This week's cards keep their own Listen pill. (A first version used an "Album notes" button on every album; it was dropped as too busy.) The cover sits big and centered at the top of the sheet (up to 240px); tapping it opens a full-screen copy (`#zdlg`) that swaps in Apple's 1200px version of the same picture once it loads, with pinch-zoom allowed; tap anywhere to close. Albums without a cover (initials) aren't zoomable. Touch layout: the sheet has a fixed header (a grabber on phones and a 44px close button), a scrolling middle (centered cover, rank and week, title, artist, then each note in its own soft card) and a fixed footer whose full-width Listen button is always in thumb reach. On phones you can drag the sheet down to dismiss it, from the grabber at any time or from the body once it's scrolled to the top; a short drag springs back, a long or fast one slides it away, and ✕ and the backdrop slide it away too. "Pick one for me" (under Missed some since you joined) now opens the picked album's sheet right away, with "Mark as heard" and "Pick another" buttons under Listen; the pick card's cover and title reopen it (`window.openNotes(key, el, {done, again})`). The page behind the sheet doesn't scroll while it's open (`html.ndopen` sets overflow hidden, touches on the backdrop or past the ends of the sheet's own scroll are cancelled for older iPhones, and pull to refresh ignores touches while a dialog is open). The text lives in the new `notes.json`, keyed by `"Title|Artist"` (also on each row as `data-n`) with fields `v`, `p`, `w`, `i`, fetched the first time a sheet opens. All 71 albums played so far were backfilled; the Monday update adds each new week's notes (from that week's group text) when the week goes live, and never adds upcoming albums since the file is public.
- **Holidays all year:** `window.HOL` works out whether today is near a holiday and which one: Christmas (Dec 1-26), Hanukkah (its eight nights, from a hebcal.com table through 2032; it wins over Christmas except on Dec 24-25), New Year (Dec 27-Jan 2), St. Patrick's (Mar 10-17), Easter (computed; the week before through Easter Monday), Juneteenth (Jun 13-19), Fourth of July (Jun 28-Jul 5), Halloween (Oct 18-31) and Thanksgiving (computed; the week before through Friday). The page gets `hol hol-<name>` classes; each holiday has its own greeting with a countdown, one calm color (`--hc`, with a gentle same-color shade `--hg` on the strip), an accent color (`--hs`) for a thin edge, a text color and a confetti palette. On phones the slim "The Crate" bar takes the holiday color, two holiday emoji and a thin accent line. The floating tab bar does too: holiday-colored bar, an accent-tinted rim, text in the holiday's text color, and a deeper shade of the holiday color for the lit tab (`--jbg`/`--jbgp` overridden on `html:root.hol`). Christmas-season decorations (lights, holly, Santa hat, snow) now key off `.xmas` and show through Christmas and December Hanukkah. Fixed: Hanukkah 2027 runs Dec 24, 2027 to Jan 1, 2028 (it was listed as ending Dec 30). Preview any day with `?holiday=YYYY-MM-DD`.
- **Scratch with the needle up:** dragging the record while nothing is playing now makes scratch sounds (bandpassed noise bursts whose filter sweeps up when you push forward and down when you pull back). It uses the "ambient" audio session so it doesn't stop Spotify, and lets the audio go when you let go of the record. A hard spin still drops the needle on the Rick Roll. Audio contexts are recreated if the browser closed them. The audio wakes on the touch itself (touchstart/pointerdown), not mid-drag, because iPhones only start audio inside a touch; this fixes scratching going silent after a song had played and closed the old context. Idle scratching also marks the audio as held, so it gets released afterwards.
- **Soft ending on the turntable:** over the last ~2 seconds of a preview the volume eases out while the needle crackle swells a little, like the run-out groove, then the needle lifts and the crackle fades. Speed and pitch stay put (a wind-down version was tried and dropped: the pitch drop sounded creepy). iPhones ignore volume changes on web audio elements, so there the crackle swell is what softens the cut.
- **Turntable lets go of the audio:** coming back to the site/app after a record had played (or after just touching the record) could pause Spotify or another app. Idle touches now prime the player under the iOS "ambient" audio session, which mixes with other apps, and on Android they don't play the silent primer at all; only dropping the needle claims "playback". About a second after the needle lifts or a preview ends, and right away when the page is hidden while idle, the page empties the audio element and closes the AudioContext outright (suspending wasn't enough on iPhone), then sets the session back to "auto". Nothing audio-related runs when the page comes back. A fresh AudioContext is made on the next drop.
- **The whole list:** new section after the log listing all 500 Rolling Stone albums in rank order, in a short scrolling box (about 6 rows on a phone). Played albums show "✓ Wk N" (or Warm-up) with a muted title; this week's two are tagged "This week". The header counts heard and to go. Search matches album, artist and year (accents ignored, every word must match); `#79` finds that rank, `wk 12` finds that week's albums, `this week` and `heard` work too. "Hide ones we've heard" (remembered on the device, `ac.lhide`) shows only what's left, and a search that only hits played albums says so. Names come from the new `list.json` (rank, album, artist, year), which the service worker keeps for offline use.
- **Shorter Hanukkah theme:** the blue Hanukkah look now lasts only the first three days (Dec 4–6 in 2026). For the rest of the eight nights the page keeps its regular season (usually Christmas), and the greeting strip still shows the menorah, now in gold, lit for the current night. If Hanukkah overlaps the Christmas countdown, the strip also says how many days are left till Christmas.
- **12-day Christmas tree:** from Dec 13 the greeting strip shows a small tree that gains one ornament a day (the newest one twinkles), with "N days till Christmas". On Christmas Eve the 12th ornament and the star go on; the full tree stays through Dec 26. Preview with `?holiday=2026-12-18`.
- **Rolling Stone links:** a line under "Every slot on the list" links to Rolling Stone's 500 Greatest Albums of All Time list and the "Who voted" article (new tab); "Rolling Stone's 500" in the masthead eyebrow links to the list too.
- **Share button** (`#shareBtn`) in the top-right of the masthead: opens the phone's share sheet (`navigator.share`) with the Crate's title, a one-line invite and the site link; where there's no share sheet it copies the link and says so.

## v2.6 · Nov 30, 2026

- **Cover check, in the page.** A footer link ("Cover missing? Check covers") opens the cover check without `?covers`, so it works in the home-screen app. It tests every cover on that device, lists problem covers first in red, runs Apple's lookup, search and picture load live for each problem cover, and gives a copyable report. The report ends with a `PIN {...}` line of working cover addresses.
- **Pinned covers (`PIN`).** Cover addresses saved in the page by Apple Music ID are used before any lookup. Added because Apple's lookup returned nothing for Songs in the Key of Life (1440788438) in the iPhone home-screen app while the browser showed it.
- **Covers no longer go through the service worker.** The browser's own cache keeps them; the old `crate-art2` cache is deleted.
- **Not-found covers are retried** every 12 hours instead of never. **Apple searches are paced** (about 3 s apart, at most 12 per visit) to stay under Apple's rate limit.
- **Reset also clears saved cover addresses** (`ac.art2`, `ac.src`); the crate itself is kept.
- **Readable placeholders:** a cover that can't load shows the album's initials.
- **Can't-save warning:** if localStorage can't be written (private browsing, full storage), a one-time note points to the crate link. The iPhone add-to-home-screen steps mention that Safari clears site data after about a week without a visit.
- **Restore from the welcome card:** the welcome card (shown when nothing is saved, which also happens after Safari clears a site's data) has a "Been here before?" line under the intro that opens Move your crate with the paste box focused. The card now opens at the top instead of scrolling to its button.
- **Home-screen push on iPhone Safari:** the bar reads "Add to home screen to keep your ticks", and the welcome card's home-screen step explains that Safari clears saved data after about a week away while the home-screen app doesn't.
- **Bottom menu on phones:** under 640px wide, the section menu (`.jump`) is fixed to the bottom of the screen, above the add-to-home-screen bar when that shows. `--jh` and `--a2h` hold the two bars' heights (kept current by a ResizeObserver) so the page padding, toasts and backup nudge sit above them. A strip the color of the page covers the status-bar area at the top. On phones the menu is an app-style tab bar: an icon over a short label (Week, Crate, Swipe/Taste, Stats, Log, no Refresh button (pull down at the top of the page to refresh); the Turntable link is left out of the phone bar), evenly spaced with no sideways scrolling. The bar is sized like the Claude iOS app's tab bar (20px side margins, about 59px tall, 22px icons, 11px labels, a full-pill highlight inset 4px) and floats about 16px above the bottom edge on Face ID iPhones (safe area minus 18px, at least 12px; 10px above the add-to-home-screen bar when that shows), Stats stays lit while the Turntable is on screen, as a rounded, lightly frosted pill with a shadow, and the current section gets an orange tint behind it. Wider screens keep the text pills (`.jl` full labels, `.js` short labels).
- **Taste moved into Stats:** the "Your taste" chips (`#s-taste`) sit right under the headline numbers instead of inside the Swipe section, and hide in the Club numbers view. The Swipe section and its tab only appear when there are albums to rate (the old taste-only Swipe mode is gone).
- **Tab highlight follows scrolling:** the lit tab is the last section whose top has passed about a third of the way down the screen (scroll listener, once per frame), so a tab is always lit. On phones the lit tab sits on a neutral pill that slides between tabs as you scroll (staying solid) (`.jind`, `--jbg`: a near-black pill in dark mode and a soft beige one in light mode, like the Claude app's tab bar). Only while it's pressed or dragged, and as it travels after a tap or drop (`.press`, `.moving`), the pill turns into a clear "liquid glass" lens (almost no fill, no blur, a touch of saturation, a hairline edge with a faint inner shade at the bottom, and a soft drop shadow) and settles back into the solid pill after it stops: glass forms in about 0.1 s, holds while the bubble slides and settles, then snaps back to the solid pill in about 0.12 s, matching the Claude iOS app (dark mode tints the glass with the pill's own color, so it only fades in, with no grey in between). While a finger is down, the whole bar also grows about 4% (`.pressing`). After a tap or drop, the enlarged clear lens stays up only while it travels (it settles about 0.36 s after the finger lifts, once it has arrived), then shrinks, turns dark and the bar settles back all at once in about 0.15 s (`settle()`), as in the Claude app; finger positions are measured in the bar's own unscaled coordinates so drags still land on the right tab. All tab icons and labels use the main text color (cream in dark mode, dark brown in light mode); the pill alone marks the current section that slides between tabs with a slight spring over 0.75 s (no slide with reduced motion). Pressing the bar makes the bubble jump to the tab under your finger and swell past the bar's edges (a springy 1.14× wide, 1.3× tall over 0.6 s, with a slightly stronger tint and shadow) until you let go, like iOS. It's positioned with the `translate` property rather than `transform`, so it grows from its own center. The bubble can be dragged along the bar: it follows the finger, the tab under it lights up, and letting go jumps to that section. Tapping a tab lights it at once and holds it while the page scrolls there, so the highlight doesn't step through every section on the way; a section without its own tab (the Turntable on phones) keeps the tab before it lit. After every press the bubble re-syncs to the lit tab (in case the browser swallowed the tap), and the bar and "The Crate" bar fully re-check when the page comes back from another tab or the back/forward cache. iPhone browsers can briefly deliver a tap on the bar to whatever is behind it right after a refresh or a toolbar change (it hit the favorite star on this week's album); a capture-phase guard catches any pointer or click inside the bar's area whose top element is the bar but whose target isn't, cancels it, and opens the tab under the finger. On Android, a long press on a tab opened the browser's link menu and broke the drag, so the tab bar (and the grid while magnifying) now cancels the long-press menu on phones. Tapping a tab now scrolls there and replaces the address (`history.replaceState`) instead of adding a history entry, so Android's Back button leaves the page instead of stepping back through sections.
- **"The Crate" bar (phones):** once the big masthead title scrolls away, the strip behind the clock grows into a plain bar (`#chd`, 40px plus the status-bar area, solid page color, no blur) with "The Crate" centered in the masthead's serif. It fades in and out with no movement, and tapping it scrolls to the top. Section jumps land just below it.
- **Smoother pull to refresh** (home-screen app): only a mostly-downward pull from the very top counts (sideways drags on the tab bar or swipe deck no longer move the spinner); the spinner tracks the finger at about iOS's rubber-band rate, eases back if you let go early, and eases into place when it refreshes. The spinner sits just below the clock and grows in place as you pull, and turns around its own center (it's now an icon inside a positioned circle, centered with a margin instead of translate(-50%), which had made the turn orbit an off-center point) (it used to drop in from above the screen and could be seen spinning behind the clock). A pull first fetches the page and compares it with the saved copy: if nothing changed it skips the reload (the jumpy part on iPhone) and shows "You're up to date"; if something changed, the page fades out for 0.16 s and then reloads. A `color-scheme` meta tag and a page-colored `html` background stop the white flash while the page reloads in dark mode.
- **Fixed: album birthdays never showed.** Since v2.4 the line that starts the feature had ended up inside the feature, so it called itself until it crashed. The new break notice made this visible after a reset. It now runs once after the function, as intended.
- **Tappable rows under Your crate:** "Missed some since you joined?" and "Move your crate" (`details.xfer`) are rounded rows with an icon tile, title and hint, and a chevron that turns down when open, plus hover, press and focus states and an orange outline while open. Opened content is inset from the row edges.
- **Hide Wrapped:** once your Wrapped has been on screen (`ac.wrseen` = year), a "✕ Hide" pill appears in its top-right corner. Hiding (`ac.wrhide` = year) swaps the card for a slim party-orange bar with Rocco, "Your Wrapped 2026" and a Show button that brings it back. A `#wrapped` link always shows the full card, and the choice resets each year.
- **Now-playing chip:** while a turntable preview is live and the turntable is off screen, a pill (`#npc`) above the tab bar (bottom-right on wide screens) shows the track, album and artist with a spinning record or the cover. Tapping it scrolls back to the turntable; the pause button lifts the needle. Toasts move up while it shows.
- **Listen on Spotify, Apple Music or TIDAL** switch (`.twsvc`) right under the This week's albums heading (`ac.svc`); every Listen link follows it. TIDAL links open a TIDAL search for the album and artist (listen.tidal.com/search?q=), since the site only stores Apple Music IDs. The Log's old "Open albums in" switch is removed, since it did the same thing. This week's covers scale with the phone (about a third of the width, 92 px on the narrowest phones).
- **Bigger rating buttons** on this week's cards: Listen is its own pill, and the like, dislike and favorite buttons sit on their own row at 50x42 px.
- **Grid magnifier (phones):** touch and slide across Every slot on the list; the square under the finger grows, a bubble (`.cmag`) above the finger shows the cover, title, rank and artist, and the readout updates. Vertical drags still scroll the page.
- **Light/Dark switch** in the footer (Auto, Light, Dark; `ac.theme`), applied by a tiny script in the head before anything paints, and the browser bar color follows it. Two dark-only style rules that had no manual-dark twin got one. The footer is regrouped: credit, How it works, the Look switch, and a "Something not working?" drop-down holding Reset it and Check covers with one-line explanations.
- **Show & Tell twice a month from December 2026 (`twiceFrom` "2026-12", so December gets a second one on Dec 21 and each schedule row is one month):** `rotData` now has `nextDate` (the Monday of the next Show & Tell week) and `twiceFrom` instead of `nextMonth` (still read if present). The schedule walks Show & Tell Mondays (1st Monday, plus the 3rd from `twiceFrom`), gives January's 1st Monday to the organizer and shows a year (24 slots) with dates. The finish-the-500 estimate counts both Show & Tell weeks a month (one list album each). David M and Rob K join the rotation.
- **Break notice:** if a section throws, a one-time toast says to pull to refresh or use Reset (`crateOops`, called from `safe()` and a page-error listener that ignores other sites' scripts).

## v2.5 · Nov 30, 2026

- **Fixed: covers going missing.** The offline copy could save a cover that had failed to load and keep showing nothing. It now fetches covers in a way that shows whether they loaded, keeps only good ones, and starts with a fresh cover cache (`crate-art2`; the old one is deleted). Covers also heal themselves: if a saved cover address stops working (Apple moves images now and then), the page looks the album up again by its Apple Music ID.
- **Accessibility** (checked with axe in light and dark, new visitor and member: no violations left):
  - Orange text uses a slightly darker shade in light mode (`--cot`, #ad4821, 4.9–5.4:1 on the cream backgrounds, was 4.3:1). Buttons and fills keep #c4552a.
  - Nothing on the page is smaller than 12px (21 sizes raised).
  - The page content sits in a `<main>` landmark, so screen readers can jump straight to it.
  - The Fun facts and Show & Tell rows can be focused and scrolled with the keyboard, with labels.
  - The 500 grid is a labeled group, so its name is read out.
  - The thumbs and star buttons have a taller invisible tap area (about 44px) without looking bigger.
  - Show & Tell name tags in dark mode use light text on a dark mustard tint (they were dark on muddy mustard, 2.7:1).

- **Battery:** the Wrapped record, holiday lights and menorah flames pause while off screen. The turntable keeps its music logic running but stops redrawing while it's out of view, and only rewrites the RPM readout when it changes (it was rewriting it every frame).
- **Lighter update check:** the "New on the Crate" check asks GitHub whether the page changed (`cache: "no-cache"`, so an unchanged page answers with a tiny 304) instead of downloading it again every 10 minutes, and skips the check while the app is in the background.
- **Reduce Motion:** with the setting on, every animation and transition on the page is cut, not just the main ones.
- **Data Saver:** when a browser reports Data Saver (`navigator.connection.saveData`, Android Chrome), the Crate skips the track-length and genre lookups, confetti and snow. Hours of music shows "…" in that case. iPhone's Low Data Mode isn't visible to websites.

## v2.4 · Nov 30, 2026

- In the home-screen app, the ↻ button sits at the start of the menu bar so it's always on screen. After a refresh, a message confirms it and points to the reset link at the bottom of the page; after a reset, a message with Rocco says the saved copy was cleared and your crate is safe.
- **Fixed:** the welcome card popped up over Wrapped when a first-time visitor opened a shared `#wrapped` link.
- **Sturdier page:** the code is split into separate script blocks, one per feature, so an error in one (say, Wrapped) can't stop the rest. Refresh (the ↻ button, pull-to-refresh and the "New on the Crate" check) runs in its own block before everything else. Calls between features go through `safe()`, which logs a failure and carries on. A broken swipe deck hides itself. `tools/check.cjs` syntax-checks every block.
- **Log search:** a search box above the log matches album, artist, year or "week 12", with an "Only ones I liked" filter for anyone with a join week and a count of matches. Searching shows all weeks.
- **New since your last visit:** returning visitors see a NEW tag on This week's albums, and on any log weeks added since they last came by. It stays for a few hours so a reload doesn't lose it. First-time visitors don't get tags.
- **Undo on catch-up cheers:** every cheer after ticking off an album has an Undo link (the cheer stays up a bit longer). Undo puts the album back on your catch-up list, including albums you'd unticked under Missed some since you joined.
- **Backup nudge:** after 5 changes to your crate (ticks, unticks, ratings), a card offers to copy a backup link. "Later" snoozes it for a week, and copying a backup, here or with Copy my crate link, resets the count.
- **Faster first visit:** the Apple Music track-length lookups for hours of music start later (4.5 s), run two at a time and pause while the page is in the background, so covers and the turntable load first. Measured on slow 4G with a 4× slower CPU: first content in about 0.5 s, fully loaded in about 2 s.

- **Saved on your phone:** a service worker (`sw.js`) keeps the page, fonts, Rocco stickers, the wood texture, icons and up to 400 album covers on the device. The page itself is always fetched fresh first; the saved copy is only used if the network takes over 1.5 seconds or is down, so the site opens offline. Fonts, pictures and icons load from the device and refresh in the background. Apple Music lookups, `ahead.json` and the update check always go to the network. To reset (drop the saved copy and reload fresh, keeping your crate): tap "Page acting up? Reset it" at the very bottom of the page (or open the site with `?reset`). ↻ only refreshes, so saved pictures aren't downloaded again. The reset is wired into the first script block, so it works even if the rest of the page is broken. Measured on slow 4G with a 4× slower CPU: a repeat visit loads in about 0.4 s (was about 2.9 s).
- **Fonts on the site:** Fraunces (regular and italic) and Instrument Sans are served from `fonts/` instead of Google Fonts, trimmed to the characters and weights the page uses (277 KB in all) and preloaded.

## v2.3 · Nov 30, 2026

- **Personal features wait for a join week:** until a visitor picks the week they joined, the thumbs and stars and the Swipe your crate section (and its menu link) stay hidden, and My crate explains what picking a week unlocks. The club parts of the page (this week, Wrapped, stats, turntable, log) show for everyone.
- **Welcome for first-time visitors:** on a device that has never saved anything (no join week, ticks, ratings or skips), a card with Rocco explains the club in four steps, with buttons to pick your first week, bring a crate over from another device, or just look around. It shows once per device (not when opening a crate link), and "New here? How it works" in the footer brings it back.
- **Holiday mode:** all of December (or `?holiday` to preview), snow falls over the turntable and Rocco wears a Santa hat on the record label. No snow for visitors who turn off animations. Also: a string of twinkling lights over the masthead, holly on the deck, red-green-gold confetti, and a greeting strip above This week that changes through the month (countdown to Christmas Eve, Merry Christmas on the 24th and 25th, New Year's Eve). During Hanukkah (Dec 4–12, 2026; Dec 24–30, 2027) the strip turns blue with a menorah lighting the right number of candles for the night, blue flakes join the snow and the confetti adds blue and silver. Preview any day with `?holiday=2026-12-06`. Holiday bonus albums already get a 🎄 tag through `BONUS`.
- **Liner notes:** This week's album cards show one fun fact per album, from the `LINER` map (title → fact). The Monday task writes new ones each week. Facts only, never opinions.
- **Badges:** for anyone with a join week, My crate shows six badges, earned ones in mustard and the rest dimmed with how to earn them on hover: Decade hopper (albums from 6 decades), Top 10 club, Deep cut (#400 or lower), Perfect month (every album in a month of club weeks), Show & Tell regular (5 picks heard) and Tastemaker (25 ratings). Earning a new one gets a party-Rocco toast and confetti. Earned badges also show in Your Wrapped, on the page and in the share picture.

## v2.2 · Nov 30, 2026

- **Side-eye Rocco:** a new sticker (`img/rocco-side.webp`). Rating an album "not for me" (thumbs-down or a left swipe) gets a side-eye from Rocco, and he shows up now and then in the catch-up cheers.
- **Cleanup:**
  - This week's albums is first again, with Wrapped right below it.
  - The catch-up lists are back to plain checkboxes (rate albums in the log or the swipe deck).
  - Your taste sits at the top of Swipe your crate, and the section turns into just Your taste once everything is rated.
  - Wrapped shows one row of covers (favorites, else liked, else Show & Tell picks) with the name box by the Share button.
  - Show & Tell albums say "Jerry's pick" everywhere.
  - The on-page release notes for v2.2 are boiled down to five lines (full detail stays here).
- **Fixed:** for anyone with a join week, Your Wrapped tried to read Your taste before it was ready, which stopped the rest of the page from loading (including the refresh buttons).
- **Your Wrapped:** the Came back for more fact is replaced by Your taste (up to two likes and one dislike, e.g. "♥ '70s R&B, ♥ hip-hop · ✕ '90s alternative"), on the page and in the share picture. The club Wrapped keeps Came back for more.
- **Your taste:** a new section built from your private thumbs and stars once you've rated 6 albums. It groups your ratings by decade, genre (from Apple Music, cached in your browser) and artist, and calls out what you clearly like ("You really like '70s R&B", "You can't get enough of Kendrick Lamar") and what you don't ("'90s alternative isn't your thing"). It shows as a small row of tags (up to three likes and one dislike, with the counts on hover) and updates as you rate. Only you see it.
- **Fixed:** Wrapped called liked albums favorites. Your favorites now holds only starred albums, with liked albums in their own Albums you liked row. The share picture uses your favorites, or your liked albums if you haven't starred any, labeled to match.
- **Fixed:** Swipe your crate showed albums people hadn't heard. It now needs a join week (without one it points to My crate instead), leaves out albums still on your catch-up list, and holds back the newest logged week until the next week starts, since people are often still listening.
- **Fixed:** an album you unticked under Missed some since you joined stayed on your catch-up list after you ticked it off. Once heard, it now leaves the catch-up list and counts as heard like any other club album.
- **Fixed:** the Wrapped share picture was a tall 9:16 image that iMessage crops in the chat thumbnail. It's now a 1080×1350 (4:5) portrait with the four numbers in one row, the facts in a 2×2 grid, and the covers, Rocco and site address along the bottom, so it shows in full in chats.
- Sharing the Wrapped picture sends just the picture, with no extra text or link, so it doesn't add extra messages to a group chat.
- **Favorites:** a third rating above a like. A star button sits next to the thumbs on every album row; in Swipe your crate there's a star button, double-tapping a card favorites it (the card floats up with a FAVORITE stamp), and the up arrow works on a keyboard. Favorites are private like the thumbs (stored as `2` in `ac.vote`), lead the Your favorites row in Wrapped with a gold ring, and are counted on the all-rated card.
- **Swipe your crate** (and its menu link) only appears when there are albums to rate. If you finish the deck, the all-rated card stays until you leave the page.
- **Swipe your crate:** a new section (and Swipe in the jump menu) with a Tinder-style deck of the albums you've heard but haven't rated, newest first. Drag right to like or left for not for me, with LIKED IT / NOPE stamps that fade in as you drag. A short drag snaps back. There are also thumb buttons, Undo, and left/right arrow keys. Swipes are the same private likes as the thumbs everywhere else, so the log, catch-up list and Your favorites in Wrapped stay in step. When everything is rated, Rocco shows your liked/not-for-you totals.
- **Fixed:** on phones, a long Your favorites row in Wrapped ran off the right edge. Cover rows in Wrapped now wrap onto more lines.
- **Likes and dislikes:** thumbs-up and thumbs-down buttons on every album in the log, This week's albums, the catch-up list and the Missed some since you joined list. Tap again to clear. Votes are private: they're stored only in the visitor's browser (`ac.vote`), travel with their crate link, and are never shown to anyone else. Voting on an album that's still on your catch-up list ticks it off (with the usual cheer). Your Wrapped gets a Your favorites row of the albums you liked, which also takes the bottom row of the share picture.
- **Your Wrapped:** anyone who has picked their join week gets a Yours / The club switch (remembered). Yours is built from their own listening that year: albums, hours, weeks finished, list albums, oldest to newest, repeat artists, decade, highest on the list and the Show & Tell picks they heard, with "you heard X of the club's Y albums" up top. An optional name turns the title into "Name's Wrapped". It updates as they tick albums off.
- **Share as a picture:** draws a 1080×1920 image of the Wrapped on the visitor's device (gradient, the four numbers on sticker cards, the facts, fanned Show & Tell covers, party Rocco, the site address) and opens the share sheet with it. The picture is prepared in advance so the share sheet opens straight away; where sharing files isn't supported it shows the picture with a Download button. Copy link is still there.
- **Club Wrapped** now appears from Nov 30 through January (it used to wait for December). It has a new layout: four big numbers (albums heard, hours of music, weeks logged, from the Rolling Stone 500) two to a row on phones, then four facts (our decade, highest on the list, oldest to newest, came back for more) under a divider. Party look: a burnt-orange-to-mustard gradient with sparkles and a slowly spinning record, the four numbers on tilted sticker cards that count up when Wrapped scrolls into view, a confetti burst the first time it's seen in a visit, Show & Tell covers fanned like records, party-hat Rocco in the corner and a mustard Share button. Motion is skipped for visitors who turn off animations.
- **Hours of music:** a new headline number adding up the running time of every album heard. Each album's length comes from Apple Music (songs only, no videos) and is cached in the visitor's browser after the first visit. Albums without a known length count as the average of the rest. In Your numbers it shows the hours you've listened.
- **Fixed:** in Your numbers, the weeks tile showed the club's total weeks. It now shows the weeks you've finished, meaning you've heard every album from that week, out of the total (e.g. 11/30).
- The headline numbers sit four to a row on computers, so the eight tiles make two even rows.

## v2.1 · Nov 26, 2026

- **Holiday bonus albums:** a `BONUS` list in the page data holds extra holiday picks for the current week. They show under This week's albums with a holiday tag (🦃 Thanksgiving, 🎄 Christmas, 🎁 otherwise), count as this week's squares on the grid and in the link preview, and keep the tag in the log once they move there (holiday as the 8th item of an `R` row).
- **Show & Tell rotation:** the rotation data can name an organizer (`jan`) who takes every January. The banner works out each month from there, skipping the organizer in the regular order. "See the next 12 months" replaces the seniority list: one box per month, in order, with the organizer marked, wrapping round the rotation, and people whose turn has passed rolled off (their picks are in the Show & Tell gallery).
- **Missed some since you joined?** A fold under the catch-up list shows every club album from your join week on, ticked. Untick one you haven't heard and it joins your catch-up list, shows as a hollow square on the grid, counts against Your numbers and can come up in Pick one for me. Ticking it later counts as catching up. This works for day-one members too, who used to have nothing to tick. Crate links and codes carry the unticked albums between devices.

## v2.0 · Nov 23, 2026

- **Warm "liner notes" look:**
  - Cream paper background with a faint grain, and soft ivory cards with rounded corners and gentle shadows.
  - Fraunces serif for headings and big numbers.
  - Italic serif labels instead of the monospace all-caps ones.
  - Burnt orange (#c4552a) and mustard (#eeb03b) replace the blue and bright yellow.
  - Dark mode is warm espresso.
- **New log layout:**
  - Weeks are grouped under month headings.
  - Each week is its own card, with "Week 29 · Nov 16–22" in the header.
  - Album rows have bigger covers, the title over the artist, and one line for year and rank.
  - A week's two albums sit side by side on computers.
  - Show & Tell weeks get a mustard edge and a tag.
- **Realistic tonearm:** a ribbed counterweight, chrome pivot on a base plate, a polished tube with a gentle bend, an angled headshell with finger lift and cartridge, and an arm rest. The shadow deepens as the arm lifts.
- **Colored vinyl:** when the needle drops, the record takes on the album cover's main colors as a splatter, swirl or split variant (the same style every time for a given album), and fades back to black when the arm lifts.
- **Projected finish** is a specific week: the tile shows the month and year with "projected finish: week N, the week of …", worked out week by week (two list albums a week, one in Show & Tell weeks). The intro line names the same week.
- **Phone polish:**
  - This week's cards use a smaller cover so titles get more room.
  - Log rows stack rank above year so titles don't wrap early.
  - Show & Tell and Off-list tags sit on their own line as soft pills.
  - The catch-up list shows 8 at a time, with a Show all button.
  - Rotation names wrap instead of getting cut off.
  - The leftover all-caps labels became italic serif.
  - Swipe rows fade at the edge, with a "Swipe for more" hint.
- **Rocco label:** the record's default Album Club label has a screen-print portrait of Rocco (`img/rocco.png`) popping out of a burnt-orange circle, with "The Crate · Album Club · 33⅓" curved along the bottom.
- **Rocco cheers:** catch-up cheers come with a Rocco sticker that pops up and wiggles on the message: sitting, peeking over a pillow or napping, with some lines of his own. Halfway, the last three, every tenth album and fully caught up get party-hat Rocco, and so does the milestone banner (the Confetti! button makes him wiggle). Stickers are `img/rocco-*.webp`.
- **Turntable Easter egg:** a hard flick (or a few full turns) of the record while the needle is up drops the arm by itself and plays the "Never Gonna Give You Up" preview, with Rick Astley's cover on the label and matching colored vinyl. The page's release notes only hint at it.
- The turntable deck has a walnut wood-grain finish (`img/wood.jpg`), the home-screen icon is a black record with a burnt-orange label on mustard, and the link-preview card (`preview.png`) uses the new palette and serif.

## v1.9 · Nov 23, 2026

- **Automatic-turntable tonearm:** tapping the arm raises it, swings it slowly over the record (about 2 seconds) and lowers it. The music starts when the needle lands. Lifting stops the sound at once, then the arm rises and swings home.
- **Softer turntable crackle:** a few gentle pops a second over a faint hiss instead of heavy static, and it drops even lower once the song starts.
- **Jump menu:** a sticky row of links (This week · My crate · Stats · Turntable · Log) that highlights the section on screen. In home-screen mode the ↻ refresh button sits in it.
- **Shorter log:** the last four weeks show, with a Show all weeks button for the rest.
- **Phone layout:**
  - Stat tiles go three across, and a seventh tile spans the row.
  - The % sticker sits beside the intro.
  - The release-year chart groups dots by decade, so they're big enough to tap.
  - Fun facts and Show & Tell picks become swipeable rows.
- **Show & Tell picks** are a single scrolling row on every screen (newest first), with ‹ › arrows on computers once the row overflows.
- **Log:** off-list albums get an OFF-LIST tag under the artist instead of "off-list" squeezed into the rank column.
- **Home-screen bar:** one slim line; tap How for the steps.
- **Release notes:** older versions fold behind "Earlier".

## v1.8 · Nov 23, 2026

- **Show & Tell picks gallery:** every off-list pick with its cover, picker and month.
- **Milestones:** badges for what the club has hit (albums heard, share of the list, top-10 albums) and a progress bar to the next one. When a week pushes the club past a milestone, a banner and confetti celebrate it, once per device.
- **Your numbers:** for someone catching up, the headline numbers, the % sticker, coverage by list position and the release-year timeline count only what they've heard: the club's albums from their join week on, plus everything they've ticked off. A Your numbers / Club numbers switch flips back to the club view.
- **Album birthdays:** a Fun facts card naming club albums with a release anniversary this week, or the next one coming up. It uses Apple Music release dates only when their year matches the album's original year, so remaster dates are ignored.
- **Club Wrapped:** a year-in-review card that appears every December and January, with a Share button. Preview it any time with `?wrapped`.
- **Add to Home Screen:** app icon, name and web app manifest, so the Crate opens like an app from a phone's home screen. A bar pinned to the bottom of the screen shows how, tailored to iPhone, Android or desktop, with a one-tap Install button where the browser supports it. It disappears whenever the Crate is opened from the home screen.
- **Coming up (organizer only):** `?ahead` opens a passphrase-locked section with upcoming weeks, their covers and listen links. The weeks are stored encrypted in `ahead.json`, and a week drops off automatically once it becomes this week.
- **Staying fresh on the home screen:** in home-screen mode there's pull-to-refresh and a ↻ button, and whenever the page comes back into view it checks GitHub for a newer version and offers a "New on the Crate · Refresh" bar. Refreshing skips the phone's saved copy.
- **Catch-up cheers:** ticking off a catch-up album (or Mark as heard) shows a motivational message with a small confetti burst, with bigger moments at halfway, the last three, every tenth album and fully caught up.
- A small "Brought to you by Nathan Schomburg" credit at the bottom of the page.
- **Move your crate** folds away behind its heading (closed by default, remembers your choice), and got a cleaner layout: a Send card with one-tap Copy my crate link (opening the link on another device loads your progress), and a Receive card that accepts a link or an older code.
- Opening the site with `?code=<crate code>` loads that progress automatically. The old claude.ai page's button uses this to carry everyone's progress over.
- **Fixed:** hidden sections could still show on the GitHub version of the page.
- The home-screen icon has a yellow background and a bright blue record label, so it stands out on dark and light home screens alike.
- The browser-tab icon has a light rim and lighter grooves in dark mode, so it stands out on dark tab bars.

## v1.7 · Nov 23, 2026

- **New home:** the site moved from a claude.ai page to GitHub Pages at https://theburg51.github.io/album-club-crate/. The old page shows a "we moved" banner. People bring their catch-up progress over with Copy my code / Load code.
- **Album covers** in the log, on the 500 grid and in the catch-up list. Tapping a grid square shows its cover. Covers come from Apple Music in each visitor's browser and are cached there. A search fallback only accepts an exact title, or the title plus an edition note, so it never grabs a different album.
- **Cover check view:** open the page with `?covers` to see every album's cover and where it came from: Apple Music ID, search match, ID not in the US store, or no cover.
- **Link preview:** sharing the link shows a preview card (`preview.png`) with progress and this week's albums. `tools/preview.cjs` rebuilds it.
- **Pick one for me:** a random-album picker in Your crate for people catching up, with a Mark as heard button.
- **Turntable:** a record you can drag and flick. Dropping the needle plays a 30-second Apple Music preview of a random club album, with a needle thump and vinyl crackle. While it plays, holding the record stops the music and spinning it changes the speed and pitch, with a scratch sound. The record shows an Album Club label until the needle drops.
- **Layout:**
  - This week's albums get their own large section at the top.
  - The Show & Tell banner is a slim strip, with the full rotation folded behind "See the full rotation".
  - The turntable sits above the log.
  - The log no longer repeats the current week.
- **Small things:** a record icon for the browser tab, and the page code trimmed to about 28 KB.
- **Fixed:**
  - Turntable audio stuttering, because playback speed was nudged every frame.
  - The arm lifting before a second album's preview started.
  - iPhone silent mode muting the turntable's sound effects.

## v1.6 · Nov 3, 2026

- **Move your crate between devices:** copy your code in Your crate and load it on another phone or computer.
- Album titles and artists use one consistent format throughout.
- Off-list albums are marked OFF-LIST in the catch-up list.
- Apple Music links go straight to the album when an Apple Music ID is known.

## v1.5 · Oct 19, 2026

- Album titles in the log link to Spotify or Apple Music. Visitors pick their service at the top of the log and the page remembers it.

## v1.4 · Oct 19, 2026

- **Your crate:** pick the week you joined to get your own catch-up checklist. Hollow squares on the grid show list albums you still have to hear.
- A release-year timeline, with one dot per album, replaces the decade bars.
- A projected finish date for the full 500.
- Release notes on the page. The site started updating weekly on its own.

## v1.3 · Oct 19, 2026

- Album history backfilled for Weeks 1–24 (data only; no feature changes).

## v1.2 · Oct 19, 2026

- **Show & Tell banner:** whose turn is next, and the full rotation by seniority.
- The April warm-up albums from before Week 1 are part of the log.

## v1.1 · Oct 18, 2026

- The year and rank columns in the log line up.
- The Show & Tell tag only appears on off-list picks, per the rules.

## v1.0 · Oct 18, 2026

- **Launch:** the 500-slot grid, headline numbers, coverage by list position, fun facts and the week-by-week log.
