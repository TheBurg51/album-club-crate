# Changelog

Changes to how the Album Club Crate site works. Weekly album updates, corrections to past weeks and Show & Tell rotation changes are data, not features, so they aren't listed here. The site's own Release notes show only the two most recent versions in a few short lines each. Older, longer notes are in this file's git history.

## Club Top Albums fix · Jan 1, 2027

- Club Top Albums (shows from Jan 1) was squeezed into a narrow side-by-side row: the section's class `tops` clashed with the header's Help/Share button group (`.tops`, absolutely positioned flex row). Renamed the section class to `topsec`, and the test now checks it's full width with the heading above the list. Its score bars were drawn in the faint divider color and looked empty; they're now filled with the accent color.

## Pick one for me options · Jan 1, 2027

- **Pick one for me** (Back Catalog) gets an "Include Show & Tell and bonus albums" checkbox, on by default and remembered per phone (`ac.spall`). Off: only Rolling Stone list albums come up; if none are left, it says so. The checkbox only shows when the Back Catalog has both kinds. Test 6f.

## Docs and readable code · Jan 1, 2027

- **Code reformatted** with Prettier (width 110, double quotes, no trailing commas): `app/*.js` went from ~1,400 dense lines (some over 1,500 characters) to ~8,000 readable ones; `app/app.css` from one rule per line to standard blocks. No behavior change: all browser tests pass. check.cjs reads the trait list from genres.js with a pattern that works either way.
- **New docs:** WEEKLY-UPDATE.md (the Sunday update by hand, every file with examples), HOW-IT-WORKS.md (how a visit flows, shared helpers and data, each script, every saved `ac.*` key). README gets a docs table, a page map, the newer files (`places.json`, `tags.json`, maps) and the current rotation behavior; CLUB-RULES links the new checklist.

## v3.8 · Dec 29, 2026

- **New rotation names show up right away** (Dec 30): names added to the Rotation tab now appear in Find my turn and the other name pickers as soon as the sheet answers, on the first visit, instead of on the next one; the sheet is checked at most every 2 minutes (was 10). Test 6e.

- **Your Taste, shorter:** summary, Genres and Try Next stay up front; Eras, sub-genres, What Grabs You and Less Your Thing fold behind "See the full breakdown" (remembered per phone, `ac.tastex`). Try Next reasons name the group ("political lyrics", "synth-heavy production").
- **Wrapped "Your taste"** now comes from the genre profile (`crateTasteLine()`, e.g. "Art Rock & Soul · political lyrics, synth-heavy production"); falls back to the old decade line under 5 ratings. tags.json is preloaded at idle so Wrapped has it.

- **UI/UX review fixes:** accent orange #c4552a → #be5227 (white text on it was 4.49:1) plus `--onco` for text on orange (white in light, near-black in dark), applied to the 7 orange-fill buttons; Show & Tell Picks dates no longer read "by December 2026" (class `ar` → `ar stD`); desktop "25 of the 500" sticker moved below the Help/Share buttons; "No backup yet" line hidden while the backup card shows; survey "Not now" and "See the next 12 months" get 44px tap areas; Your Taste only lists sub-genres and traits at or above your average under "That Hit" / "What Grabs You", chips show the score (count in screen-reader text and the tag detail), bars say "N albums".

- **Your Taste** (Stats, `app/genres.js`, section `#s-genres`): new `tags.json` gives every club album a genre (fixed list of 15), 1–3 sub-genres and 3+ traits from a fixed vocabulary in four groups (Lyrics, Production, Vocals, Feel). A member's ratings (⭐10 👍8 😐5 👎1) are averaged per tag and pulled toward their own average by one album; shows a one-line summary, genre bars, eras, sub-genres that hit, top traits per group, "Less Your Thing", and "Try Next" (unrated club albums predicted from tag scores). Tags open their albums inline. "The Club" view uses club scores (3+ ratings). Needs 5 ratings.
- check.cjs now requires a valid tags.json entry for every album on the site (and none for upcoming ones). The Sunday task adds tags for each new week.
- The old decade-only "Your taste" panel is retired (its `tasteRead()` still feeds Wrapped).

## v3.7 · Dec 25, 2026

- **Heard on your own** (Dec 29, for members who did part of the 500 solo): All 500 rows get a 44px ✓ toggle; "Heard Some on Your Own?" panel marks a run of ranks or matches a pasted list (title + artist, exact title, or #rank; ambiguous and unmatched lines are listed), with Undo. Stored as ranks in `ac.own` (backed up); `ac.ownA` records which club albums were applied once, so a later untick in the Back Catalog sticks. Ticking before joining starts them this week. Counts: "N heard by the club · M by you", plus a Your Crate line for solo listens the club hasn't played. New "Hide ones I've heard" filter. Tests 6c.

- **New Year's countdown** (Dec 27): the holiday strip shows a live d/h/m/s clock (role="timer", per-second, synced to the second) to local midnight on Jan 1, pulses in the last 10 seconds (not with reduced motion), then switches to "Happy New Year!" with confetti and a toast. `?nyt=20` tests the turn 20 seconds out.

- **Less intimidating for new members** (a friend balked at "34 weeks to catch up on"):
  - Welcome card leads with "No catching up needed"; the main button is **Start with this week** (sets the join week to this week and an `ac.fresh` flag, which backups carry). "I joined earlier" is the second option.
  - Fresh starters (join week = this week or last) get softer copy: no "N to go", no hollow squares on the grid, stats default to the club view, Back Catalog folded behind a **Browse the Back Catalog** button, gentler cheers. Picking an earlier week returns the old catch-up view.
  - "Catch-up list" renamed **Back Catalog** everywhere (welcome, FAQ, swipe, toasts, backup summary).
  - New `app/starter.js`: **New Here? Start With These** under This Week's Albums (club's top 5 rated albums with 3+ ratings, with year, length and score). Shows only for visitors with no join week or fresh starters, until they've rated 5 albums or tap Hide.
  - This Week's cards show running time from LEN.
  - Link preview (preview.png v e2 and og text): "The Crate", "Jump in anytime. No catching up needed", 2 albums a week / ~50 minutes each / 0 homework.
  - Welcome button darkened to #b44c24 for contrast; new tests for the whole flow.

## v3.6 · Dec 23, 2026

- **Album vs artist:** every artist name gets a lighter "by " in front (CSS `::before` on `.ar`, `#ndA`, `.llist .a`, `.rct span`, `.wma span`), so search, sharing and the notes observer still see the bare name. This Week's card artist dropped to weight 500 so the serif title leads. Also fixed take names in album notes falling just under contrast on the tan card.

## Year-end survey card · Dec 22, 2026

- app/survey.js: a "How's Album Club Going?" card at the top of This Week's Albums linking to Nathan's Google Forms survey (https://forms.gle/UHx9Pi6KZWyDKNz58), shown Dec 27, 2026 – Jan 10, 2027 (or any time with `?survey`). "Not now" hides it for good on that phone; after someone opens the survey it thanks them once, then stays hidden. Dates and link are constants at the top of the file. (Its class is `.svy`; `.svc` is the "Listen on" card.)

## v3.5 · Dec 21, 2026

- **Where the Music Comes From** (app/worldmap.js, world-map.json, places.json): a world map in Stats of where the artists behind every album on the site are from (notes.json `o`), with World / North America / Europe / Australia views; the list under the map follows the view (countries for World, states and provinces for North America and Australia, countries with England and Scotland apart for Europe, top 8 then "+ N more"). places.json entries also carry `"r"`, the state, province or nation for each point. Places within about 250 km at world size share a bubble; tapping one names its places. Countries are listed underneath. `places.json` maps each hometown to `{"ll": [[lat, lng], ...], "c": "Country"}` (Madvillain gets two points), and check.cjs fails if a hometown on the site has no entry. Map: Equal Earth projection built with d3-geo from world-atlas 110m, Antarctica left out.

- **Continents first** (Dec 21, later): the World view shows one bubble per continent (albums counted once each), and tapping one zooms to it. In a continent, there's one dot per state/province (North America, Oceania) or country (Europe; England and Scotland apart), placed at the average of its places and nudged apart; tapping one lists its albums, each opening its notes; "Every place" entries do the same for keyboard and screen-reader users. Views are World plus whichever continents have albums (`CONT` in worldmap.js; countries map to continents in `BYC`, with a rough fallback by coordinates).

## v3.4 · Dec 19, 2026

- **Last Week's Verdict** (app/club.js): a card under This Week's Albums with each of last week's albums' club score out of 10, the ⭐/👍/😐/👎 counts, and which album came out on top or split the club (spread ≥ 3 on the 10-point scale). The Sunday group text opens with the same numbers.
- **Club Takes** (app/club.js): one line (140 characters) per person per album, posted from album notes to a new Takes tab in the sheet (tick Hide to pull one). The sheet's `?club=1` returns them by first name; the site only shows them once you've rated the album.
- **Where the Crate Listens** (app/map.js, us-map.json): counts per city from the Rotation tab's City column (`?map=1`, geocoded once by Apps Script's Maps service and remembered). Lower-48 Albers map built with d3-geo from us-atlas; nearby cities share one bubble; every city is listed under it. No names.
- **How far through the 500:** a new stats tile, "60/500 of Rolling Stone's 500 done", next to the total albums heard; the sticker by the title shows the count instead of a percentage.
- **Where the artist is from:** notes.json entries have a new `o` field ("Compton, California"), shown under the artist on This Week's cards and in album notes. check.cjs now requires it.
- `?club=1` also returns `avg10`, the average of every rating on the 10-point scale, so the site and the Sunday text pull scores toward the same number.

## v3.3 · Dec 19, 2026

- **Club score out of 10:** ⭐ 10, 👍 8, 😐 5, 👎 1, evened out toward the club average by 3 ratings. The site works it out from the sheet's counts (`score10` in sync.js), and the Summary tab's Club favorites uses the same scale.

- **Picks to the sheet:** "Send it to Nathan" in Send my pick posts `{pick:{for,album,artist,note}}`; the Apps Script appends it to a Picks tab (`window.cratePick` in sync.js).
- **Club totals:** Apps Script `?club=1` returns per-album counts and the adjusted average (albums with 3+ ratings only, no names; cached 10 min); `window.clubData()` keeps it 30 min. Album notes show "The club ⭐ · 👍 · 😐 · 👎"; `app/top.js` draws Club Top Albums (`#s-top`) in Jan–Feb 2027 or with `?top`.
- **Tests:** organizer view (no Send my pick, Not you? works), every `data-k` matches an album key, `esc()` escapes quotes, club totals in notes, pick posted to the sheet, `?top`, a bonus-only week; axe runs with the Top Albums list showing.
- **check.cjs:** prints a non-failing note listing albums with no saved cover (`--covers` for the list).

## v3.2 · Dec 16, 2026

- UX pass: backup reminder (`.bkn`) is a card in Your crate (before `#bks`/`#xfer`) instead of a fixed bar; home-screen bar has a close button (`#a2c`, hides 14 days via `ac.a2x`); milestone confetti waits until its card is on screen; welcome copy covers 😐, Swipe and 🎧, and "My crate" is "Your crate" everywhere; Show & Tell (`.snt`) moved right after This week's albums; non-members see "Have a crate on another phone?" on the backup card; Log week chip wraps under the week on phones ≤400px.
- `esc()` escapes quotes (fixes covers and keys for Missy "Misdemeanor" Elliott). Find my turn: "Send my <date> pick", hidden for the organizer.

## v3.1 · Dec 15, 2026

- **Review my 👍 albums** (`RT.rev` in `swipe.js`): Swipe your crate can deal out every album rated Liked to re-rate; each shows once, Undo restores the old rating. Started from the all-rated card, or from a one-time "New rating: 😐 It was fine" card shown to members with 👍 ratings (`ac.mehNews`).
- **Sharing:** after turning sharing on, the update is sent again at 15 s and 60 s, so a quick Stop → Share can't end with the removal landing last.

## v3.0 · Dec 13, 2026

- **Your crate layout:** a progress header (`#mprog`: heard count and a bar for the whole club list), a shorter summary, a "Catch-up list" heading with the count and 🎲 Pick one for me, unheard albums listed first, badges moved below "Missed some since you joined?".
- **Swipe: 🎧 Haven't heard it** (`rateMiss` in `swipe.js`): unticks a pre-join album or marks a since-joining one as missed (`skip`), so it lands on the catch-up list; Undo reverses it.
- **This week's cards:** the four rating buttons share a 4-column grid, so they always fit.

## v2.9 · Dec 10, 2026

- **😐 It was fine** (rating `0`): a neutral rating next to Not for me (−1), Liked (1) and Favorite (2), on every rating row and in Swipe your crate (button or ↓). `0` is a real rating, so code checks `t in VOTE` (`vOf()` in `core.js`) instead of truthiness. Sent to the progress Sheet as "It was fine".
- **Show & Tell rotation from the Sheet:** the Rotation tab overrides `rotData.rot` (see README). Renamed members are mapped in `RNM` so saved Find my turn names carry over.
- **Club favorites (Sheet):** ranked by an adjusted average (each album's ratings plus 3 ratings at the club average) instead of the raw total, so albums played earlier don't win just by being heard by more people.

## v2.8 · Dec 9, 2026

- **Share my progress with Nathan (Dec 10, opt-in):** `app/sync.js` sends name (from Find my turn), join week, albums heard and ratings to a Google Sheet (`tools/progress-sheet.gs`: People, Ratings and Summary tabs) when something changes and once a day; Stop sharing removes the row. Hidden until `SHEET_URL` is set. The privacy answer in Questions? explains it.
- **Pop-up cards are phone sheets** (`app/sheets.js`): welcome, Questions?, Send my pick and Restore your crate rise from the bottom with a grabber and a pinned close button, lock the page behind, and close when dragged down. Any new `.wel` card gets this automatically. A ? button next to Share opens Questions?, and the slim top bar on phones has round ? and Share buttons, a frosted look, slides in, and names the section you're in under "The Crate" (tapping the bar elsewhere still scrolls to the top). Footer tidied into one card.
- **Fewer questions** (`app/help.js`):
  - Questions? Help & FAQ (footer button, or open straight from a link: `?help`, or `?help=home` etc. to open one answer). Ten short answers with buttons that jump to the right spot, plus "Copy a link to this page".
  - Find my turn under Show & Tell: pick your name once (`ac.me`) to see your next turn (looked up across about four years with `mkSch`), your row highlighted in the rotation, a banner above This week's albums two weeks out (Later hides it for three days), and Send my pick: album, artist and a note, checked against `list.json` and what the club has heard, then sent as a ready-made text (`sms:`) or copied.
  - Backup check-up line in Your crate (from `ac.bk`), with a warning in iPhone Safari pointing to the home-screen app.
  - This week's albums says when the next albums arrive ("Next albums Sunday, Dec 13").
- **Back up or move your crate** (`app/backup.js`, replaces `handoff.js`): Save a backup shares the backup link on phones (Messages, Notes, AirDrop) and copies it everywhere; Restore my crate reads the link off the clipboard, shows what's in it ("joined in Week 20 · 3 ratings") and restores with one tap, with a paste box as the fallback. Backups also carry the Wrapped name, Listen on service, theme and December countdown. Opening a backup link asks before replacing anything, and in iPhone Safari offers to copy it for the home-screen app (which keeps separate progress). The welcome card's "already got a crate" and the backup nudge use the same flow. Old crate links and codes still work.
- Fixes from Dec 9 listed under v2.7.

## v2.7 · Dec 6, 2026

- **Covers for albums with no Apple Music ID (Dec 8):** `PIN` can now hold a cover keyed by `"Title|Artist"` for an album with no Apple Music ID, as an Apple or Spotify 300px cover address. `tools/check.cjs` accepts those keys.
- **Fixes (Dec 9):** albums with no list rank (0) now count as off the list, so the list totals are right (59 heard, not 62); "Newest album" names the newest list album heard instead of a fixed year; the update banner also notices code-only updates; the join-week picker, holiday strip and catch-up list fit 320px-wide phones; a Christmas pick on the December switch sticks through Hanukkah's blue days; pinned bars stay put after pull to refresh and the keyboard.
- **Backend cleanup (Dec 8):**
  - Code and styles moved out of `index.html` into `app/` (one file per feature plus `app.css`). `index.html` keeps the markup and the album data block (`R`, `NEXT`, `LINER`, `BONUS`, `picks`, `LEN`, `PIN`), so a weekly update is a small change. Each link carries a content stamp (`?v=…`, set by `node tools/stamp.cjs`); the service worker (`crate-v8`) keeps each stamped file until it changes.
  - `tools/check.cjs` now also checks the album data: repeats, week order, ranks and names against `list.json`, Apple IDs, every album having notes, nothing extra in `notes.json` (an upcoming album would be a leak), `PIN`/`LEN`, the rotation, an encrypted `ahead.json`, and stale `?v=` stamps.
  - `tools/test.cjs`: browser tests (renders for new visitors, members and holidays; one broken feature doesn't stop the rest; lazy loading; album sheet; axe accessibility in light and dark).
  - Fraunces italic trimmed to the sizes and style the page uses (`fraunces-italic-sm.woff2`, 51 KB, was 130 KB). Link-preview build fonts are woff2 now (910 KB to 324 KB) and an unused one is gone.
  - Pull to refresh compares against the page the service worker saved (it read an old cache that was being deleted).
- **Faster loading (Dec 8):** covers load as they near the screen; running times come from `LEN` or batched lookups (about 24 Apple requests on a fresh phone, was about 150); smaller Rocco pictures, not preloaded; the B-sides and All 500 load only when opened.
- **Album notes sheet:** tap any album's cover or title for The vibe, Best paired with, Why it's important and Who it influenced (`notes.json`), a zoomable cover, your rating and a pinned Listen button. Pick one for me opens it too.
- **Shorter page:** Your crate moved up, Wrapped folds after you've seen it, deeper stats under More stats, a log / All 500 switch, compact log rows on phones.
- **Listen on** YouTube Music and Amazon Music, alongside Spotify, Apple Music and TIDAL.
- **Turntable:** scratch with the needle up, songs fade out at the end, and it no longer pauses other apps' audio.
- **Holidays:** every big holiday gets a look and greeting; a 25-day Christmas tree, a Hanukkah menorah and a switch between them in December.
- **Sunday weeks** from Week 32 (`wkStart`), an evergreen link preview, Show & Tell twice a month with organizer months (`orgMonths`).
- **Phones:** no accidental zoom, no long-press menus on controls, poster-style Rocco pictures, and a hidden B-sides surprise.

## v2.6 · Nov 30, 2026

- Cover check from the footer, pinned covers (`PIN`), self-healing and paced cover lookups, initials when a cover can't load.
- App-style bottom tab bar on phones, "The Crate" bar at the top, smoother pull to refresh, a now-playing chip for the turntable.
- Listen on switch (Spotify, Apple Music, TIDAL), bigger rating buttons, grid magnifier on phones, Light/Dark switch.
- Hide Wrapped, Your taste moved into Stats, a break notice when part of the page fails, welcome-card restore link.

## v2.5 · Nov 30, 2026

- Covers no longer go missing from the offline copy; accessibility fixes (contrast, 12px minimum, landmarks, labels); battery and Data Saver friendliness; lighter update check; full Reduce Motion support.

## v2.4 · Nov 30, 2026

- Each feature in its own script so one failure can't stop the rest (`safe()`, `tools/check.cjs`); offline copy via a service worker; self-hosted fonts.
- Log search, NEW tags since your last visit, Undo on cheers, a backup nudge, faster first visit.

## v2.3 · Nov 30, 2026

- Personal features wait for a join week; a welcome card for first-time visitors; holiday mode; liner notes; badges.

## v2.2 · Nov 30, 2026

- Private likes, dislikes and favorites; Swipe your crate; Your taste; Your Wrapped with a shareable picture; hours of music; side-eye Rocco.

## v2.1 · Nov 26, 2026

- Holiday bonus albums (`BONUS`), an organizer slot in the Show & Tell rotation, "Missed some since you joined?".

## v2.0 · Nov 23, 2026

- Warm "liner notes" look; new log layout; realistic tonearm and colored vinyl; projected finish week; Rocco label and cheers; the turntable Easter egg.

## v1.9 · Nov 23, 2026

- Automatic tonearm, softer crackle, jump menu, shorter log, phone layout fixes, Show & Tell picks row.

## v1.8 · Nov 23, 2026

- Show & Tell gallery, milestones, Your numbers, album birthdays, Club Wrapped, add to home screen, the organizer's Coming up list (`?ahead`), refresh in the home-screen app, catch-up cheers, Move your crate.

## v1.7 · Nov 23, 2026

- Moved to GitHub Pages; album covers from Apple Music; `?covers` check; link preview; Pick one for me; the turntable.

## v1.6 · Nov 3, 2026

- Move your crate between devices; consistent album names; Apple Music links straight to the album.

## v1.5 · Oct 19, 2026

- Album titles link to Spotify or Apple Music.

## v1.4 · Oct 19, 2026

- Your crate with a catch-up checklist, a release-year timeline, a projected finish, release notes on the page.

## v1.0–v1.3 · Oct 18–19, 2026

- Launch: the 500-slot grid, headline numbers, coverage by list position, fun facts, the week-by-week log, the Show & Tell banner and the April warm-up albums.
