# How the Crate Works

A guide to the site's code for someone reading it without help. [README.md](README.md) says what each file is for, [WEEKLY-UPDATE.md](WEEKLY-UPDATE.md) walks through the Sunday update by hand, and [CLUB-RULES.md](CLUB-RULES.md) covers how albums are picked. This file explains how the pieces fit together.

## The Big Picture

The Crate is one static web page (`index.html`) hosted on GitHub Pages. There is no server and no database of our own:

- **Club data** (which albums, which week, the Show & Tell rotation) is written straight into `index.html` and a few JSON files in the repo. Changing the site's content means editing those files and pushing to `main`; GitHub Pages republishes within a few minutes.
- **Each member's own progress** (join week, ticks, ratings, settings) lives only in their own browser's `localStorage`. Nobody else can see it. It moves between phones only through a backup link (`app/backup.js`).
- **The Google Sheet** ("Album Club progress") is the only shared, live piece. Members can opt in to send their progress and ratings to it; the page reads the club-wide results, the Show & Tell rotation and member cities back from it. The glue is a small Google Apps Script web app (`tools/progress-sheet.gs`), whose address is `SHEET_URL` at the top of `app/sync.js`.

## What Happens on a Visit

1. **`index.html` loads.** A tiny inline script in `<head>` applies a saved Light or Dark look before anything draws, so the page doesn't flash.
2. **The data block runs** (the long inline `<script>` near the bottom of `index.html`). It defines the album data: `R` (every album heard), `NEXT` (this week's albums), `BONUS`, `LINER`, `picks`, `LEN`, `PIN`. The `row()` function turns each raw array like `[35,"Illmatic","Nas",1994,44,"662324135"]` into an object `{w, t, a, y, r, am, st, hol, off}` (week, title, artist, year, rank, Apple Music ID, Show & Tell picker, holiday, off-list). `A` is every heard album as one of those objects.
3. **The feature scripts in `app/` load in order** (the order is the list of `<script src="app/...">` tags near the end of `index.html`). `app/core.js` comes early because it defines the shared helpers the others use. Every feature is wrapped in `safe("name", () => {...})`, so if one feature throws an error, it's logged and the rest of the page keeps working (`app/oops.js` then shows a one-time "part of the page broke" note with the fix).
4. **`core.js` reads this browser's saved progress** (join week, ticks, ratings) and draws Your Crate, the grid of all 500 slots, stats and the rotation.
5. **Background lookups start** when needed: covers from Apple Music (unless already pinned in `PIN`), running times, the club data from the Sheet (`app/sync.js`), the rotation from the Sheet, the genre tags (`tags.json`), the world map data. None of these block the page; each section fills in when its data arrives.
6. **`sw.js`** (the service worker) saves the page and its files on the device, so repeat visits are instant and the site works offline. The `?v=` stamps on the `app/` links tell it when a file has changed.

## Shared Helpers and Data

All the `app/*.js` files are plain scripts (not modules), so a `const` or `let` at the top level of one file is visible in every file loaded after it. These are the shared ones, almost all defined in `app/core.js` or the data block:

| Name | What it is |
| --- | --- |
| `safe(name, fn)` | Runs one feature and catches its errors so the rest of the page survives. |
| `$(id)` | Shorthand for `document.getElementById(id)`. |
| `el(tag)` | Shorthand for `document.createElement(tag)`. |
| `esc(text)` | Escapes text before it's put into HTML, including quotes (so titles can go inside attributes). Use it on anything that comes from data or from a person. |
| `store.get(key, fallback)` / `store.set(key, value)` | Read and write `localStorage` as JSON, without crashing when storage is full or blocked (private browsing). |
| `toast(html, rocco)` | A short message at the bottom of the screen. The second argument picks a Rocco sticker (`"sit"`, `"peek"`, `"party"`, …). |
| `confetti(n)` | Celebration confetti (`app/milestones.js`). |
| `R`, `A` | Every album the club has heard: `R` as raw arrays, `A` as objects (see above). |
| `L`, `ranked` | The heard albums that are on the Rolling Stone list (off-list ones left out). |
| `NEXT`, `BONUS` | This week's albums and this week's bonus albums, same object shape. |
| `NW` | This week's number (`NEXT[0].w`). |
| `LINER` | One fact per album for This Week's cards, by title. |
| `picks` | Each person's Show & Tell album, by rotation name. |
| `PIN`, `LEN` | Saved cover image addresses and running times (minutes), by Apple Music ID. |
| `RD`, `ROT` | The Show & Tell rotation: `RD` is the `rotData` JSON from `index.html` (possibly replaced by the Sheet's Rotation tab), `ROT` its list of names in order. |
| `SCH` | The upcoming Show & Tell schedule worked out from the rotation: who picks, and which week. |
| `VOTE` | This person's ratings by album title: `2` Favorite, `1` Liked, `0` It was fine, `-1` Not for me. |
| `join` | The week this person joined (`null` until they pick one; `0` means the April warm-up). |
| `caught` | Albums from before their join week that they've ticked off (the Back Catalog). |
| `skip` | Albums since their join week that they missed (unticked). Albums since joining count as heard unless they're in `skip`. |
| `freshStart` | `true` if they joined this week or last ("Start with this week"), which softens the catch-up wording and folds the Back Catalog away. |
| `paint()` / `redo()` | Redraw Your Crate and the grid after something changes (`redo()` also rebuilds the lists). |
| `vt(album)` | The 👎 😐 👍 ⭐ rating buttons for one album. |

A few features expose a function on `window` so another file can call it: `crateStartNow()` (join this week), `crateOwn` (albums heard on your own), `crateDrawTurn()` (redraw Find my turn), `crateAllRedraw()` (redraw All 500), `crateTaste()` and `crateTasteLine()` (Your Taste and its one-line summary for Wrapped), `crateSave()` / `crateRestore()` (backups), `crateFaq()` (open an FAQ answer), `cratePick` (send a Show & Tell pick), `crateTake` (send a one-line take), `WRB()` (rebuild Wrapped), `HOL` (today's holiday, from `app/holidays.js`).

## The Feature Files

Each file starts with a comment describing what it does. In load order:

| File | Feature |
| --- | --- |
| `oops.js` | The "part of the page broke" note, the Light / Dark / Auto switch, and `?reset`. |
| `core.js` | Shared helpers; This Week's cards; Your Crate (join week, Back Catalog, missed albums); the 500-slot grid; stats; the rotation; release notes (`NOTES`). |
| `sheets.js` | Makes every pop-up card (`<div class="wel">`) a phone sheet you can drag down to close. |
| `turntable.js` | The turntable: spin the record, tap the arm to play a random album. |
| `birthdays.js` | Album birthdays from Apple Music release dates. |
| `milestones.js` | Milestone cards and confetti. |
| `showtell.js` | The Show & Tell Picks gallery. |
| `wrapped.js` | Club Wrapped, the year in review (December and January, or `?wrapped`). |
| `swipe.js` | Swipe Your Crate: rate heard albums one card at a time. |
| `welcome.js` | The first-visit welcome card ("Start with this week"). |
| `holidays.js` / `greetings.js` | Holiday themes and greetings, including the New Year's countdown. |
| `taste.js` | Older decade-based taste reading; now only feeds Wrapped when someone has fewer than 5 ratings. |
| `storage.js` | Warns once if progress can't be saved (private browsing, full phone). |
| `ahead.js` | The organizer's locked Coming up list (`?ahead`, decrypts `ahead.json`). |
| `backup.js` | Back up and move your crate (one link holds everything personal). |
| `extras.js` | Undo, the backup nudge, "New since your last visit", log search, album notes, the All 500 list and Heard on My Own. |
| `battery.js` | Pauses animations that are off screen. |
| `jump.js` | The bottom menu and section highlighting. |
| `magnifier.js` | The magnifier on the 500-slot grid on phones. |
| `help.js` | Questions? Help & FAQ, and Find my turn (Show & Tell date, calendar, send a pick). |
| `sync.js` | Everything that talks to the Google Sheet: sharing progress, club data, the rotation, picks and takes. |
| `survey.js` | The year-end survey card (change the link and dates at the top for the next one). |
| `club.js` | Last Week's Verdict and one-line takes. |
| `worldmap.js` / `map.js` | Where the Music Comes From (artists' hometowns) and Where the Crate Listens (members' cities). |
| `top.js` | Club Top Albums (January and February, or `?top`). |
| `genres.js` | Your Taste: genres, eras, sub-genres and traits from ratings, using `tags.json`. |
| `starter.js` | New Here? Start With These: the club's top-rated albums for newcomers. |

Styles for everything are in `app/app.css`, in roughly the same order, with a comment before each feature's block. Colors come from CSS variables at the top (`--co` is the orange accent, `--in` the ink color, `--pa` the paper color, `--mu` muted text); dark mode swaps their values.

## Data Files

| File | Shape | Who edits it |
| --- | --- | --- |
| `index.html` data block | `R`, `NEXT`, `BONUS`, `LINER`, `picks`, `LEN`, `PIN` (see README) | The weekly update |
| `index.html` `rotData` | `{rot, next, nextDate, twiceFrom, jan, orgMonths}` | The weekly update (kept in step with the Rotation tab) |
| `notes.json` | `{"Title|Artist": {v, p, w, i, o}}`: vibe, best paired with, why it's important, who it influenced, hometown | The weekly update |
| `places.json` | `{"Hometown": {ll: [[lat, lng]], c: country, r: [region]}}` | The weekly update, one line per new hometown |
| `tags.json` | `{"Title|Artist": {g: genre, s: [sub-genres], t: [traits]}}` | The weekly update; genres and traits must come from the fixed lists in `tools/check.cjs` and `app/genres.js` |
| `list.json` | The Rolling Stone 500: `[rank, album, artist, year]` | Rarely (corrections only) |
| `ahead.json` | Upcoming weeks, encrypted | `tools/ahead.cjs`, with the passphrase |
| `world-map.json`, `us-map.json` | Map outlines, already projected to screen coordinates | Never (generated once) |

Public files (`index.html`, `notes.json`, `places.json`, `tags.json`) must never contain an album before its week starts. `node tools/check.cjs` enforces that.

## What Each Phone Saves

Everything personal is in the browser's `localStorage`, under keys that start with `ac.`. Nothing here is sent anywhere unless the person turns on Share my progress (`app/sync.js`). The backup link (`app/backup.js`) carries the ones marked ✓.

| Key | Holds | Backup |
| --- | --- | --- |
| `ac.join` | Join week (`null` = not picked, `0` = April warm-up) | ✓ |
| `ac.fresh` | Joined this week or last ("Start with this week") | ✓ |
| `ac.caught` | Back Catalog albums ticked off (titles) | ✓ |
| `ac.skip` | Albums since joining that they missed (titles) | ✓ |
| `ac.vote` | Ratings by title (`2`, `1`, `0`, `-1`) | ✓ |
| `ac.own`, `ac.ownA` | List ranks heard on their own, and which of those have already been counted as club albums | ✓ |
| `ac.name` | Name used in Wrapped | ✓ |
| `ac.svc` | Listen on service (Spotify, Apple Music, …) | ✓ |
| `ac.theme` | Light or Dark (absent = Auto) | ✓ |
| `ac.holv` | Christmas or Hanukkah look, when the two overlap | ✓ |
| `ac.me` | Their name from Find my turn | |
| `ac.welcomed` | Has seen the welcome card | |
| `ac.takes` | One-line takes they've written | |
| `ac.share`, `ac.did`, `ac.synch` | Share my progress: on or off, a random device ID, and what was last sent | |
| `ac.club` | Cached club data from the Sheet | |
| `ac.rot`, `ac.rotAt` | Cached rotation from the Sheet, and when it was fetched | |
| `ac.map` | Cached member-city counts for the map | |
| `ac.art2`, `ac.src`, `ac.rel`, `ac.artTry` | Cached cover addresses, where each came from, release dates, last retry time | |
| `ac.dur` | Cached running times | |
| `ac.gen` | Cached Apple Music genres (older taste reading) | |
| `ac.bk` | When and how big their last backup was | |
| `ac.seen` | What they'd seen last visit (for "New since your last visit") | |
| `ac.bdg`, `ac.ms` | Badges and milestones already celebrated | |
| `ac.sv` | Stats view (You or Club) | |
| `ac.tastev`, `ac.tastex` | Your Taste: You or Club view, and whether the full breakdown is open | |
| `ac.lhide`, `ac.lhideme` | All 500 filters (hide ones we've heard / I've heard) | |
| `ac.spall` | Pick one for me: include Show & Tell and bonus albums (on unless turned off) | |
| `ac.stx` | Hid the New Here? card | |
| `ac.sv2026` | Year-end survey card: hidden, opened or done | |
| `ac.mysent`, `ac.mysnz` | Show & Tell pick sent, and the reminder snooze | |
| `ac.mehNews` | The one-time "Review my 👍 albums" notice was shown | |
| `ac.a2x` | Add to Home Screen tip snoozed until this time | |
| `ac.bside` | A hidden turntable extra has been found | |
| `ac.xfer` | Back Up or Move panel left open | |
| `ac.wrseen`, `ac.wrhide`, `ac.wrv` | Wrapped: seen this year, hidden, You or Club view | |
| `ac.ahead` | The organizer's Coming up passphrase, if they chose to remember it on that device | |
| `ac.t` | A test write to check storage works | |

## Checking Your Work

- `node tools/check.cjs` after any edit. It syntax-checks every script, catches stale `?v=` stamps, and checks all the album data. Its messages say exactly what's wrong and where.
- `node tools/stamp.cjs` after editing anything in `app/`, so phones download the new version.
- `node tools/test.cjs` after changing how the site works. It opens the page in a phone-sized headless Chrome and clicks through every feature, with accessibility checks if axe-core is installed. It needs Playwright (`npm i playwright` and `npx playwright install chromium`).
- To see the site on your own computer, run `python3 -m http.server 8123` in the repo folder and open http://localhost:8123.
- The code is formatted with Prettier (`npx prettier --write "app/*.js" app/app.css`, settings: print width 110, double quotes, no trailing commas). Running it after hand edits keeps things readable.
