# Album Club rules

How the club picks albums and what goes in each week's messages. Anyone running the club, by hand or with any AI assistant, follows these. How the site's files work is in [README.md](README.md).

## Where the plan lives

- **Schedule tab** of the Album Club progress Sheet: one row per album, past, this week and upcoming (Week, Starts, Album, Artist, Year, List rank, Type, Show & Tell picker, Bonus for, Apple Music ID, Status). Log new picks there first. It is the club's plan of record.
- **Rotation tab** of the same Sheet: Show & Tell order (column A) and each member's city (column B). The organizer edits it directly.
- **`R` in `index.html`**: every album the club has heard, as published. It must match the Schedule tab's Heard rows.
- **`list.json`**: the Rolling Stone 500 (2023) with corrected names. Pick only from it, and spell titles, artists and years exactly as it does.

## Weeks

- Two albums a week.
- Weeks 1–31 started on Mondays (Week 1 = May 4, 2026). From Week 32 weeks start on Sunday: Week N (N ≥ 32) starts Dec 6, 2026 + 7 × (N − 32) days.
- Stay at least one week ahead in the Schedule tab. Never change a week that's already logged unless the organizer asks for a swap.

## Picking

1. Only albums on the list, never one already heard or already scheduled.
2. No artist from the previous 6 weeks.
3. Spread picks across the whole 500. Leave the top 20 alone until the rest catches up (about 4% of list albums heard should be top-20), and favour 100-rank bands with fewer picks.
4. The two albums in a week should sound different from each other.
5. Taste guide: dynamic, atmospheric, experimental or funky albums and strong lyrics go over well. Grating vocals, samey albums and old albums that are mainly "influential" don't.

## Show & Tell

- Twice a month: the weeks holding the 1st and 3rd Mondays (each week starts the Sunday before that Monday).
- The picker chooses one album that is **not** on the list and hasn't been heard. That week has two albums: the Show & Tell pick plus one regular pick.
- Turns go in Rotation tab order. The organizer takes the 1st-Monday slot in January and June; every other slot goes to the next person, skipping the organizer.
- Members send picks with "Send it to Nathan" on the site; they arrive in the Sheet's Picks tab. The latest one for that week wins.

## Bonus albums

- Holiday bonus albums are on top of the weekly two and are chosen by the organizer, never picked automatically. They count as heard.
- In `R` and `BONUS` the holiday is the 8th item (e.g. `"Christmas"`, `"Best of 2026"`).

## Sunday group text

One plain-text message (emoji fine, no markdown, no streaming links, no group question):

1. **Last week's verdict:** each of last week's albums' club score out of 10, only once it has 3 or more ratings. Never say who rated what. Say the club was "split" when the album's ratings have a standard deviation of 3 or more. The site's Last Week's Verdict card shows the same numbers.
2. **This week's albums.** A Show & Tell pick goes first: `Show & Tell pick: Title – Artist (year), curated by Name`, plus the picker's note if there is one. Then for each album:

   ```
   1. Album – Artist (year)
   List Rank: #
   The Vibe:
   Best Paired With: (activity + time of day)
   Why it's important:
   Who it influenced:
   ```

   Label any bonus album as a bonus.
3. Last line: `🎧 Listen, see the covers and read the notes on the Crate: https://theburg51.github.io/album-club-crate/`

### Club score

Each rating converts to 10 (Favorite), 8 (Liked), 5 (It was fine) or 1 (Not for me). M is the average of every converted rating in the Ratings tab. For an album with n ratings adding up to S:

    club score = (S + 3 × M) / (n + 3), rounded to one decimal

## Saturday review text

Separate messages, so members can react to each one:

1. `React to the album's text:` / `🔥 loved it  👍 liked it  😐 meh  🙈 DNF` / `Full notes on the Crate: https://theburg51.github.io/album-club-crate/`
2. One per regular album: `1. Title – Artist (year)`. In a Show & Tell week the Show & Tell pick is number 1, without the picker's name.
3. Each bonus album as its own unnumbered message.

## The site

- Never show an album before its week starts. Upcoming weeks go only in the Schedule tab and the encrypted `ahead.json`.
- The page shows group progress only, never anyone's personal opinions.
- A weekly update changes only `index.html` (album data and `rotData`), `notes.json`, `places.json`, `tags.json` and `ahead.json`. Every step, with examples, is in [WEEKLY-UPDATE.md](WEEKLY-UPDATE.md). Run `node tools/check.cjs` before pushing; it must print OK.
- Release notes cover changes to how the site works, never album, people or rotation updates.
