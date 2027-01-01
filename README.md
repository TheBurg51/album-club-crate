# Album Club Crate

The Album of the Week Club's progress through Rolling Stone's 500 Greatest Albums of All Time (2023 edition).

**Live site:** https://theburg51.github.io/album-club-crate/

## The Docs

| Doc | Read it when |
| --- | --- |
| [README.md](README.md) (this file) | You want to know what each file is and where the data lives. |
| [WEEKLY-UPDATE.md](WEEKLY-UPDATE.md) | You need to do the Sunday update by hand, step by step. |
| [CLUB-RULES.md](CLUB-RULES.md) | You're picking albums or writing the weekly messages. |
| [HOW-IT-WORKS.md](HOW-IT-WORKS.md) | You want to change the code: how a visit flows, the shared helpers, what each script does, and what each phone saves. |
| [CHANGELOG.md](CHANGELOG.md) | You want to know when and why something changed. |

## How the club works

- Two albums a week from the list. Weeks 1–31 started on Mondays (Week 1 was May 4, 2026); from Week 32 (Dec 6, 2026) weeks start on Sundays.
- **Show & Tell:** twice a month (the weeks of the 1st and 3rd Mondays), whoever's turn it is picks one album that isn't on the list, alongside one regular pick. Turns go by seniority; the organizer takes the 1st-Monday slot in January and June.

## What's in the repo

| File | What it is |
| --- | --- |
| `index.html` | The page's markup, the Show & Tell rotation (`rotData`) and the album data block (`R`, `NEXT`, `LINER`, `BONUS`, `picks`, `LEN`, `PIN`). The weekly update edits it along with `notes.json`, `places.json`, `tags.json` and `ahead.json`, and nothing else. |
| `app/` | The code and styles: `app.css` plus one script per feature (`core.js`, `turntable.js`, `wrapped.js`, …), loaded in order, so a bug in one can't break the rest. Release notes (`NOTES`) are in `core.js`. After editing anything here run `node tools/stamp.cjs`, which updates the `?v=` stamps in `index.html` so phones pick up the change. |
| `sw.js` | Service worker: saves the page and its files on the visitor's device for instant repeat visits and offline use. Network first for the page itself. Album covers are left to the browser's own cache (routing them through the worker left a cover blank in the iPhone home-screen app). Files in `app/` are kept until their `?v=` stamp changes. Bump `V` in it if you ever need everyone to drop their saved files. |
| `fonts/` | The page's fonts (Fraunces, Instrument Sans, and the B-sides' Permanent Marker and Stardos Stencil), trimmed woff2 files. The italic is cut down to the small sizes the page uses. |
| `?help` | Opens Questions? Help & FAQ. `?help=gone`, `move`, `home`, `late`, `rate`, `when`, `snt`, `svc`, `priv` or `broke` opens that answer. Handy to send someone with a question. |
| `tools/check.cjs` | Run after any edit: `node tools/check.cjs`. Syntax-checks every script, catches stale `?v=` stamps, and checks the album data (repeats, ranks and names against `list.json`, Apple IDs, notes, hometowns and genre tags for every album and none for upcoming ones, `PIN`/`LEN`, the rotation, an encrypted `ahead.json`). |
| `tools/progress-sheet.gs` | The Google Apps Script behind the club's progress Sheet (Share my progress with Nathan). Paste it into the Sheet's Apps Script editor and deploy it as a web app; its URL goes in `SHEET_URL` at the top of `app/sync.js`. While `SHEET_URL` is empty the feature stays hidden. |
| `tools/stamp.cjs` | Updates the `?v=` stamps after editing `app/`: `node tools/stamp.cjs`. |
| `tools/test.cjs` | Browser tests in a headless phone-sized Chrome (needs Playwright; uses axe-core for accessibility if installed): `node tools/test.cjs`. Run after changing how the site works. |
| `preview.png` | The image shown when the link is shared in a chat. It's evergreen (no weekly albums, counts or dates), so it doesn't need updating. |
| `tools/preview.cjs` | Builds the evergreen `preview.png` and sets the link-preview text. Run `node tools/preview.cjs` from the repo root (needs Playwright) only when the design changes; bump `VERSION` in it so chat apps fetch the new image. |
| `tools/fonts/` | Fonts used only to render the preview image. |
| `img/wood.jpg`, `img/rocco.png`, `img/rocco-*.webp` | The turntable's walnut wood grain, Rocco on the default record label, and the Rocco stickers for cheers and milestones. |
| `manifest.webmanifest`, `icons/` | App name and icons for Add to Home Screen. |
| `notes.json` | Album notes for every album the site shows: `{"Title|Artist": {"v": vibe, "p": best paired with, "w": why it's important, "i": who it influenced, "o": where the artist is from}}`. Public, so only albums whose week has started. |
| `places.json` | Where each hometown (`o` in notes.json) is, for the Where the Music Comes From map: `{"City, State": {"ll": [[lat, lng]], "c": country, "r": [state or region]}}`. |
| `tags.json` | Genre, sub-genres and traits (lyrics, production, vocals, feel) for every album, for Your Taste: `{"Title|Artist": {"g": genre, "s": [sub-genres], "t": [traits]}}`. Genres and traits come from fixed lists (see WEEKLY-UPDATE.md). |
| `world-map.json`, `us-map.json` | Map outlines for the two maps, already projected. Generated once; never edited. |
| `list.json` | The full Rolling Stone 500 (2023): `[rank, album, artist, year]`, with corrected names. Feeds All 500; fetched the first time someone opens it. |
| `ahead.json` | Upcoming weeks, encrypted (AES-GCM, passphrase-derived key). Unreadable without the passphrase. |
| `tools/ahead.cjs` | Rebuilds `ahead.json`: `AHEAD_PASS='…' node tools/ahead.cjs < upcoming.json`. Never commit `upcoming.json`. |
| `CHANGELOG.md` | Every version of the site and what changed. |

## What's on the Page

- **Week:** This Week's Albums (with running times, hometowns and liner facts), Last Week's Verdict, the year-end survey card, New Here? Start With These (for newcomers), and Show & Tell (who's next, Find my turn, send a pick).
- **Crate:** Your Crate: pick a join week or "Start with this week", the Back Catalog (albums from before you joined, optional), albums you missed since, badges, backups.
- **Swipe:** rate heard albums one card at a time.
- **Stats:** club and personal stats, Club Wrapped, Your Taste (genres and traits from your ratings), Where the Music Comes From (artists' hometowns), Where the Crate Listens (members' cities), Club Top Albums (January–February).
- **Log:** every week so far, All 500 (with Heard on My Own: tick albums you heard before joining, mark a run of ranks or paste a list), Show & Tell Picks, release notes.

## Where the data lives

Everything is in `index.html`, in the album data block near the bottom (`rotData` just above it):

- `rotData`: the Show & Tell rotation. `rot` is the seniority order, `next` the index of the next person due, `nextDate` the Monday inside the next Show & Tell week (the 1st or 3rd Monday; since Dec 2026 that week starts the Sunday before, which is the date the page shows), and `twiceFrom` ("2026-12") the month Show & Tell went to the 1st and 3rd Mondays (before it, 1st Monday only). `jan` names the organizer and `orgMonths` ([1,6]) the months whose 1st-Monday slot the organizer takes (January and June); every other slot goes to the rotation, which skips them. The **Rotation tab** of the progress Sheet can override `rot`: Nathan lists names in column A, the page reads it through the web app (`?rot=1`, at most every 2 minutes, kept in `ac.rot`). Names added at the end show up in the name pickers right away; the full list replaces `rot` from the next visit, but only if it still contains whoever `next` points at (that person's position in the Sheet list becomes `next`). Keep `rot` here roughly in step with the Sheet as the fallback. The page shows the next 24 slots, two per row so each row is one month (if the next slot is a 3rd Monday, that month's 1st-Monday slot is shown first, dimmed as done).
- `R`: every album heard, one per line: `[week, "title", "artist", year, rank, "appleMusicId", "showTellPicker"]`.
  - `rank` is the 2023 list rank, or `-1` for an album that's not on the list.
  - `appleMusicId` must be a **US store** ID. It drives the cover, the Apple Music link and the turntable preview.
- `NEXT`: this week's albums, shown big at the top of the page.
- `LINER`: one fun fact per album for this week's cards, keyed by title. Facts only, no opinions. Replaced every Sunday.
- `BONUS`: holiday bonus albums for this week, same format as `R` plus the holiday as an 8th item (e.g. `"Thanksgiving"`). When the week ends they move into `R` with the holiday kept.
- `picks`: each person's Show & Tell album.
- `NOTES` (in `app/core.js`): the release notes shown on the page, the two most recent versions only, kept to about 4–6 short lines each (full detail goes in CHANGELOG.md).

## Weekly updates

A scheduled Claude task runs every Sunday morning. It picks and sends the albums of the week, moves last week's albums into the log, sets this week's albums, and pushes to `main`. GitHub Pages republishes within a few minutes. An album never appears before its week starts.

The picking rules, the message formats and where the plan lives (the Schedule tab of the progress Sheet) are in [CLUB-RULES.md](CLUB-RULES.md), and every step of the site update, with examples, is in [WEEKLY-UPDATE.md](WEEKLY-UPDATE.md), so the update can be done by hand or with any assistant.

## Handy links

- `?covers`: check every album's cover and where it came from.
- `?wrapped`: preview Club Wrapped outside December and January.
- `?reset`: removes the saved offline copy and saved cover addresses on that device and reloads (checkmarks and ratings are kept), if the page ever seems stuck. In the home-screen app (no address bar), use "Page acting up? Reset it" at the bottom of the page.
- `PIN` (in the data block): saved cover addresses by Apple Music ID. Pinned covers are used first, so the page only asks Apple for albums not pinned yet. The weekly update pins each new week's covers; the cover check report ends with a `PIN {...}` line of working addresses from that phone (`~` = `https://is1-ssl.mzstatic.com/image/thumb/`, add `/300x300bb.jpg`). The footer "Cover check" link shows which covers fail and why.
- `LEN` (in the data block): each album's running time in minutes by Apple Music ID, for Hours of music. The Sunday update fills it alongside `PIN` (up to 25 albums a run); albums not in it are looked up from Apple four at a time and cached on the phone.
- `?holiday` / `?holiday=YYYY-MM-DD`: preview the holiday look (plain `?holiday` shows mid-December). Holidays: Christmas, Hanukkah, New Year, St. Patrick's, Easter, Juneteenth, Fourth of July, Halloween, Thanksgiving; dates and windows are in `window.HOL` in `app/holidays.js` (Hanukkah dates come from hebcal.com and run through 2032).
- `?ahead`: the organizer's passphrase-locked look at upcoming weeks. Nothing shows without the passphrase. In the home-screen app (no address bar), tap the big "The Crate So Far" title 5 times quickly to open it; do it again to leave.

## Rules for changes

- The page shows group progress only: no one's personal ratings or opinions.
- Release notes, here and on the page, cover changes to how the site works, never album, people or data updates.
- Visitors' own progress (join week, Back Catalog ticks, ratings, albums heard on their own, streaming service, Wrapped name) stays in their browser. Nothing is sent anywhere unless they turn on Share my progress, and no one's ratings are ever shown to anyone else. The full list of what's saved is in HOW-IT-WORKS.md.
- `ac.theme` (localStorage): "light" or "dark" when someone picks a look in the footer; absent means Auto (follow the phone).

## Conventions for new UI

- **Pop-up cards:** build them as `<div class="wel"><div class="welc">…</div></div>` and close them when the backdrop (`.wel`) is clicked. `app/sheets.js` then makes every one a phone sheet automatically: it rises from the bottom, has a grabber and a pinned close button, the page behind can't scroll, and dragging it down closes it, like the album sheet.
