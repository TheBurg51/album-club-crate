# The Weekly Update, by Hand

Every Sunday a scheduled Claude task does all of this automatically. If it ever can't (or you'd rather do it yourself, or with a different assistant), this is the whole job, step by step. It takes about 30–45 minutes by hand.

How albums are picked and what the messages say is in [CLUB-RULES.md](CLUB-RULES.md). How the code works is in [HOW-IT-WORKS.md](HOW-IT-WORKS.md).

**The golden rule:** the site is public. An album never goes on the site (in `index.html`, `notes.json`, `places.json` or `tags.json`) before its week starts. Upcoming weeks only ever go in the encrypted `ahead.json`.

## What You Need

- The **Album Club progress** Google Sheet (Schedule, Rotation, Picks and Ratings tabs).
- The repo, either:
  - **On GitHub in a browser** (no setup): open a file at github.com/TheBurg51/album-club-crate, click the pencil to edit, then "Commit changes" to `main`. Fine for steps 4–8, but you can't run the checks, so be extra careful with commas and quotes.
  - **On a computer** (recommended): `git clone https://github.com/TheBurg51/album-club-crate`, plus Node.js to run `node tools/check.cjs`.
- For step 9 only: the Coming up passphrase (kept in Nathan's own records, never in the repo).

## Week Numbers

Week 32 started Sunday, Dec 6, 2026, and weeks start on Sundays from then on: Week N starts Dec 6, 2026 + 7 × (N − 32) days. So Week 36 = Jan 3, 2027, Week 37 = Jan 10, Week 40 = Jan 31. ("This week" on a Sunday is the week starting that day.)

## 1. Check the Plan (Schedule Tab)

1. Find this week's rows in the Schedule tab (Week column = this week's number). That's what goes on the site today.
2. If it's a Show & Tell week and the picker's album isn't there yet, look in the **Picks** tab for a row from that person for this week. (No Picks tab just means nobody has sent one yet.) Check the pick isn't on the Rolling Stone list (`list.json`) and hasn't been heard; if it's fine, add it to the Schedule.
3. Make sure next week is planned too (pick it now if not, using CLUB-RULES.md).

## 2. Update the Schedule Tab

- Last week's rows: set **Status** to `Heard`.
- This week's rows: set **Status** to `This week`.
- Any newly picked album: add a row with every column filled and Status `Upcoming`.

## 3. Check the Rotation

If you've added or renamed anyone on the **Rotation** tab, make the `rot` list in `index.html` (step 4) match it, in the same order. The site reads the Rotation tab live, but `rot` is the backup copy.

## 4. Edit `index.html`

Everything is in two inline scripts near the bottom. Use the search box to find each name.

**a. Move last week into the log.** Cut last week's albums out of `NEXT` and `BONUS` and paste them as new lines at the end of `R`, just before the `];` that closes it. Bonus albums keep their holiday as the 8th item:

```js
[34,"Bottomless Pit","Death Grips",2016,-1,"1440843865","Noah"],
[34,"Lost Weekend","Phoebe Bridgers",2026,-1,"6781051268","","Best of 2026"],
[34,"A Christmas Gift for You from Phil Spector","Phil Spector",1963,-1,"336036941","","Christmas"]
];
```

Each line is `[week, "title", "artist", year, rank, "Apple Music ID", "Show & Tell picker", "holiday"]`. Rank is the 2023 list rank, or `-1` for an album not on the list. Leave empty items off the end. Every line except the last ends with a comma.

**b. Set this week's albums.**

```js
const NEXT=[[35,"Currents","Tame Impala",2015,382,"1440838039"],[35,"Illmatic","Nas",1994,44,"662324135"]].map(row);
const BONUS=[[35,"Popstar","Tinashe",2026,-1,"6789739137","","Best of 2026"]].map(row).filter(x=>x.w===NEXT[0].w);
```

If there's no bonus: `const BONUS=[].map(row).filter(x=>x.w===NEXT[0].w);`. Use titles, artists, years and ranks exactly as `list.json` spells them. A Show & Tell pick gets rank `-1` and the picker's name (as written in `rot`) as the 7th item; also add it to `picks`, e.g. `"Murt":"Album Title"`.

**c. Replace `LINER`** with one fact per album for this week (keyed by exact title, facts only, under about 220 characters, no opinions):

```js
const LINER={"Currents":"Kevin Parker wrote, played, recorded and mixed every part himself...","Illmatic":"Nas made his debut at 20..."};
```

If a fact contains a double quote, write it as `\"`, or use curly quotes (“ ”).

**d. Covers and running times.** For each new album, add its cover to `PIN` and its length to `LEN`, both keyed by Apple Music ID:

- **Apple Music ID:** open the album on music.apple.com; it's the number at the end of the address (`.../album/illmatic/662324135`). It must be a US store page.
- **Cover:** right-click (or long-press) the album art, copy the image address, and keep everything up to and including the folder that ends in `.jpg/`, then add `300x300bb.jpg`. Example: `https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/e8/13/50/e813500d-51cd-6c37-c405-53a668cbde97/886444072496.jpg/300x300bb.jpg`
- **Length:** the Apple page says e.g. "10 songs, 39 minutes"; use whole minutes.

```js
const PIN={"662324135":"https://is1-ssl.mzstatic.com/image/thumb/.../886444072496.jpg/300x300bb.jpg", ...existing entries...};
const LEN={"662324135":39, ...existing entries...};
```

Add new entries at the front; never remove existing ones.

**e. Show & Tell rotation (`rotData`).** Once a Show & Tell week has started, set `nextDate` to the Monday inside the *next* Show & Tell week (the 1st or 3rd Monday of a month, `"YYYY-MM-DD"`), and, if this week's picker wasn't the organizer, move `next` to the next person in `rot` (it's a position number counting from 0; skip "Nathan").

## 5. Album Notes (`notes.json`)

Add an entry for each of this week's albums (and bonuses) just before the last `}` of the file, one field per line, no indentation. Put a comma after the entry before it:

```json
,
"Illmatic|Nas": {
"v": "Gritty, jazzy and razor-sharp: dusty piano loops, horn stabs and vivid rhymes.",
"p": "A walk through the city on a cold morning",
"w": "Often called the greatest hip-hop album ever...",
"i": "JAY-Z, Kendrick Lamar, J. Cole, Eminem...",
"o": "Queens, New York"
}
}
```

`v` = The Vibe, `p` = Best Paired With, `w` = Why it's important, `i` = Who it influenced, `o` = where the artist is from (where the band formed or the solo artist grew up). Write `o` as "City, State" with the state spelled out in the US, a borough or "New York City" for NYC, and "City, Country" elsewhere. Reuse the exact wording if that artist is already in the file.

## 6. Hometowns on the Map (`places.json`)

If this week's hometown (`o`) isn't already in `places.json`, add one line before the last `}` (comma on the line before):

```json
"Perth, Australia": {"ll": [[-31.95, 115.86]], "c": "Australia", "r": ["Western Australia"]}
```

`ll` = latitude and longitude (two decimals; look the city up on a map), `c` = country (as other lines write it, e.g. "United States", "United Kingdom"), `r` = the US state, Canadian province, Australian state, England/Scotland/Wales/Northern Ireland, or the country name anywhere else.

## 7. Genre Tags (`tags.json`)

Add one line per album before the last `}` (comma on the line before):

```json
"Illmatic|Nas": {"g":"Hip-Hop","s":["East Coast Hip-Hop","Boom Bap"],"t":["Storytelling","Wordplay","Sample-Based","Rapped","Dark & Moody"]}
```

- `g`: one genre from Hip-Hop, R&B & Soul, Funk, Rock, Alternative & Indie, Punk & Post-Punk, Electronic & Dance, Pop, Folk & Singer-Songwriter, Jazz, Country, Metal, Reggae, Latin, Classical.
- `s`: 1–3 sub-genres. Reuse names already in the file where they fit, so they group together.
- `t`: 3–6 traits, spelled exactly as in this list, ideally at least one Production and one Vocals trait:
  - Lyrics: Storytelling, Confessional, Political, Wordplay, Playful
  - Production: Sample-Based, Synth-Heavy, Guitar-Driven, Lush & Orchestral, Lo-Fi & Raw, Polished, Experimental, Live Band
  - Vocals: Big Voice, Falsetto, Rapped, Smooth & Soulful, Deadpan, Raw & Shouted, Ethereal, Harmonies
  - Feel: Danceable, Mellow, Dark & Moody, High-Energy, Atmospheric, Funky, Groove, Sad, Joyful

## 8. Run the Check

From the repo folder: `node tools/check.cjs`. It must end with `OK`. If it doesn't, each line says what's wrong and where (a missing comma, a misspelled trait, an album with no notes, an upcoming album that slipped in). A "Note: N albums have no saved cover" line is fine.

## 9. Refresh the Coming Up List (`ahead.json`)

This is the organizer's locked preview of upcoming weeks. It's optional; skip it if you don't have the passphrase.

1. Write the upcoming weeks (everything after this week, from the Schedule tab) to a file **outside** the repo, say `~/upcoming.json`:

   ```json
   {"weeks":[{"w":36,"albums":[[36,"The Death of Peace of Mind","Bad Omens",2022,-1,"1817382334"],[36,"Parallel Lines","Blondie",1978,146,"1440929735"]],"note":"Nathan's Show & Tell"}],"art":{}}
   ```

2. From the repo folder: `AHEAD_PASS='the passphrase' node tools/ahead.cjs < ~/upcoming.json`. This rewrites `ahead.json`.
3. Never commit `upcoming.json`, and never put the passphrase in any file or commit message.

## 10. Publish

- With git: `git add index.html notes.json places.json tags.json ahead.json`, `git commit -m "Week N albums"`, `git push origin main`.
- On GitHub in a browser: commit each edited file to `main`.

GitHub Pages republishes in a few minutes. Open https://theburg51.github.io/album-club-crate/ (pull down to refresh on a phone) and check This Week's Albums shows the new week.

## 11. Send the Group Text

Follow the "Sunday group text" section of CLUB-RULES.md: last week's club verdict (from the Ratings tab, the math is in CLUB-RULES.md), this week's albums in the usual format, a heads-up for the next Show & Tell picker if their week is within 3 weeks, and the Crate link at the end. No Spotify links.

## If Something Goes Wrong

- **The page shows a "part of the page broke" note:** a script error, usually a missing comma or quote in the data block. Run `node tools/check.cjs`, or compare your edit against the examples above.
- **A cover is blank:** the `PIN` address is wrong, or the Apple Music ID isn't from the US store. The footer's "Cover check" link (or `?covers`) shows which covers fail and why.
- **You need to undo a change:** on GitHub, open the commit and use "Revert", or edit the file back.
