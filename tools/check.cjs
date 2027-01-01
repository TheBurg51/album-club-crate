// Checks the site before anything is committed. Run from the repo root: node tools/check.cjs
// 1. Code: every script (the two inline ones in index.html and each app/*.js file) parses, every app/ file is
//    linked from index.html, and each link's ?v= stamp matches the file (run node tools/stamp.cjs after editing app/).
// 2. Album data: the data block in index.html, rotData, notes.json, list.json and ahead.json agree with each other
//    and nothing from an upcoming week has leaked into a public file.
// Prints "OK: ..." and exits 0 when everything passes; otherwise lists each problem and exits 1.
const fs = require('fs'), vm = require('vm'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const html = rd('index.html'), errs = [], bad = m => errs.push(m);

// ---------- 1. code ----------
let n = 0, dataSrc = null;
const inline = /<script(?![^>]*\b(?:type|src)=)[^>]*>([\s\S]*?)<\/script>/g;
for (let m; (m = inline.exec(html));) {
  n++;
  const line = html.slice(0, m.index).split('\n').length;
  try { new vm.Script(m[1], { filename: `index.html inline script (line ${line})` }); }
  catch (e) { bad(`index.html inline script at line ${line}: ${e.message}`); }
  if (/const R=\[/.test(m[1])) dataSrc = m[1];
}
const linked = new Set();
const ref = /(?:src|href)="(app\/[\w.-]+\.(js|css))\?v=(\w*)"/g;
for (let m; (m = ref.exec(html));) {
  const [, f, kind, v] = m;
  linked.add(f);
  if (!fs.existsSync(path.join(root, f))) { bad(`index.html links ${f}, which doesn't exist`); continue; }
  const h = crypto.createHash('sha1').update(fs.readFileSync(path.join(root, f))).digest('hex').slice(0, 8);
  if (v !== h) bad(`${f} changed but its ?v= stamp is old: run node tools/stamp.cjs`);
  if (kind === 'js') {
    n++;
    try { new vm.Script(rd(f), { filename: f }); } catch (e) { bad(`${f}: ${e.message}`); }
  }
}
for (const f of fs.readdirSync(path.join(root, 'app'))) if (!linked.has('app/' + f)) bad(`app/${f} isn't linked from index.html`);

// ---------- 2. album data ----------
const D = (() => {
  if (!dataSrc) { bad('index.html: no inline data script with const R=[ found'); return null; }
  try { return vm.runInNewContext(dataSrc + '\n;({R,A,NEXT,LINER,BONUS,picks,LEN,PIN})'); }
  catch (e) { bad(`data script didn't run: ${e.message}`); return null; }
})();
let rot = null;
try { rot = JSON.parse(html.match(/<script type="application\/json" id="rotData">([\s\S]*?)<\/script>/)[1]); }
catch (e) { bad(`rotData isn't valid JSON: ${e.message}`); }

if (D) {
  const { R, A, NEXT, LINER, BONUS, picks, LEN, PIN } = D;
  const heard = A, now = [...NEXT, ...BONUS], all = [...heard, ...now], k = x => x.t + '|' + x.a;
  const ids = new Set(all.map(x => x.am).filter(Boolean));
  // rows
  all.forEach(x => {
    const where = `"${x.t}" (week ${x.w})`;
    if (!Number.isInteger(x.w) || x.w < 0) bad(`${where}: week must be a whole number`);
    if (!x.t || !x.a) bad(`${where}: missing title or artist`);
    if (!(x.y >= 1900 && x.y <= 2100)) bad(`${where}: year ${x.y} looks wrong`);
    if (x.am && !/^\d{6,12}$/.test(x.am)) bad(`${where}: Apple Music ID "${x.am}" should be digits only`);
    if (x.st && !x.off) bad(`${where}: a Show & Tell pick must have rank -1 (off the list)`);
  });
  for (let i = 1; i < R.length; i++) if (R[i][0] < R[i - 1][0]) bad(`R is out of week order at "${R[i][1]}" (week ${R[i][0]})`);
  const seen = new Map();
  all.forEach(x => { if (seen.has(k(x))) bad(`"${x.t}" by ${x.a} is listed twice (weeks ${seen.get(k(x))} and ${x.w})`); seen.set(k(x), x.w); });
  const byId = new Map();
  all.forEach(x => { if (!x.am) return; const o = byId.get(x.am); if (o && o !== k(x)) bad(`Apple Music ID ${x.am} is used by both ${o} and ${k(x)}`); byId.set(x.am, k(x)); });
  const byRank = new Map();
  all.filter(x => x.r).forEach(x => { if (byRank.has(x.r)) bad(`rank #${x.r} is used by both ${byRank.get(x.r)} and ${k(x)}`); byRank.set(x.r, k(x)); });
  // this week
  const last = Math.max(...heard.map(x => x.w));
  if (!NEXT.length) bad('NEXT is empty');
  if (new Set(NEXT.map(x => x.w)).size > 1) bad('NEXT albums are from different weeks');
  if (NEXT.length && NEXT[0].w <= last) bad(`NEXT is week ${NEXT[0].w}, but R already has week ${last}: move last week into R first`);
  if (NEXT.length && NEXT[0].w > last + 1) bad(`NEXT is week ${NEXT[0].w}, but R stops at week ${last} (a week is missing)`);
  Object.keys(LINER).forEach(t => { if (!now.some(x => x.t === t)) bad(`LINER has "${t}", which isn't one of this week's albums`); });
  // list ranks and names
  let list = [];
  try { list = JSON.parse(rd('list.json')); } catch (e) { bad(`list.json isn't valid JSON: ${e.message}`); }
  const nz = s => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  const rank = new Map(list.map(r => [r[0], r]));
  if (list.length && list.length !== 500) bad(`list.json has ${list.length} albums, not 500`);
  all.filter(x => x.r).forEach(x => {
    const r = rank.get(x.r);
    if (!r) return bad(`"${x.t}" has rank #${x.r}, which isn't in list.json`);
    if (nz(r[1]) !== nz(x.t) || nz(r[2]) !== nz(x.a)) bad(`rank #${x.r} is "${r[1]}" by ${r[2]} in list.json, but the site has "${x.t}" by ${x.a}`);
  });
  // notes.json: every album on the site has notes, and nothing else does (an extra entry could be an upcoming album)
  let notes = {}, places = {};
  try { places = JSON.parse(rd('places.json')); } catch (e) { bad(`places.json isn't valid JSON: ${e.message}`); }
  try { notes = JSON.parse(rd('notes.json')); } catch (e) { bad(`notes.json isn't valid JSON: ${e.message}`); }
  all.forEach(x => {
    const e = notes[k(x)];
    if (!e) return bad(`notes.json has no entry for "${k(x)}"`);
    ['v', 'p', 'w', 'i', 'o'].forEach(f => { if (typeof e[f] !== 'string' || !e[f].trim()) bad(`notes.json "${k(x)}" is missing "${f}"`); });
    // every hometown needs a spot for the artist map: places.json { "<o>": { "ll": [[lat, lng], ...], "c": "<country>" } }
    if (e.o && !(places[e.o] && Array.isArray(places[e.o].ll) && places[e.o].ll.length && places[e.o].ll.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180) && typeof places[e.o].c === 'string' && places[e.o].c && Array.isArray(places[e.o].r) && places[e.o].r.length === places[e.o].ll.length && places[e.o].r.every(r => typeof r === 'string' && r)))
      bad(`places.json needs "${e.o}" (from "${k(x)}") as {"ll": [[latitude, longitude]], "c": "Country", "r": ["State, province or nation (one per point)"]}`);
  });
  Object.keys(notes).forEach(key => { if (!seen.has(key)) bad(`notes.json has "${key}", which isn't on the site yet (upcoming albums must not be in public files)`); });
  // tags.json (the Your Taste section): every album on the site has a genre, sub-genres and traits from the fixed list in app/genres.js
  let tags = {};
  try { tags = JSON.parse(rd('tags.json')); } catch (e) { bad(`tags.json isn't valid JSON: ${e.message}`); }
  const GENRES = ['Hip-Hop', 'R&B & Soul', 'Funk', 'Rock', 'Alternative & Indie', 'Punk & Post-Punk', 'Electronic & Dance', 'Pop', 'Folk & Singer-Songwriter', 'Jazz', 'Country', 'Metal', 'Reggae', 'Latin', 'Classical'];
  const TRAITS = (rd('app/genres.js').match(/const CAT\s*=\s*\[([\s\S]*?)\]\s*,?\s*\]\s*;/) || [, ''])[1].match(/"[^"]+"/g)?.map(t => t.slice(1, -1)).filter(t => !['Lyrics', 'Production', 'Vocals', 'Feel'].includes(t)) || [];
  all.forEach(x => {
    const e = tags[k(x)];
    if (!e) return bad(`tags.json has no entry for "${k(x)}" (needs {"g": genre, "s": [sub-genres], "t": [traits]})`);
    if (!GENRES.includes(e.g)) bad(`tags.json "${k(x)}" has genre "${e.g}"; use one of: ${GENRES.join(', ')}`);
    if (!Array.isArray(e.s) || !e.s.length || !e.s.every(v => typeof v === 'string' && v)) bad(`tags.json "${k(x)}" needs 1 to 3 sub-genres in "s"`);
    if (!Array.isArray(e.t) || e.t.length < 3) bad(`tags.json "${k(x)}" needs at least 3 traits in "t"`);
    else e.t.forEach(t => { if (!TRAITS.includes(t)) bad(`tags.json "${k(x)}" has trait "${t}", which isn't in the list in app/genres.js`); });
  });
  Object.keys(tags).forEach(key => { if (!seen.has(key)) bad(`tags.json has "${key}", which isn't on the site yet (upcoming albums must not be in public files)`); });
  // saved covers and lengths
  const noId = new Set(all.filter(x => !x.am).map(x => x.t + '|' + x.a));
  Object.entries(PIN).forEach(([id, u]) => {
    // albums with no Apple Music ID can pin a cover by "Title|Artist" (an Apple or Spotify 300px cover)
    if (noId.has(id)) { if (!/^https:\/\/(is\d-ssl\.mzstatic\.com\/image\/thumb\/.+\/300x300bb\.jpg|i\.scdn\.co\/image\/ab67616d00001e02[0-9a-f]+)$/.test(u)) bad(`PIN ${id} doesn't look like a 300px Apple or Spotify cover address`); return; }
    if (!ids.has(id)) bad(`PIN has ${id}, which no album uses`);
    if (!/^https:\/\/is\d-ssl\.mzstatic\.com\/image\/thumb\/.+\/300x300bb\.jpg$/.test(u)) bad(`PIN ${id} doesn't look like an mzstatic 300x300bb.jpg address`);
  });
  Object.entries(LEN).forEach(([id, m]) => {
    if (!ids.has(id)) bad(`LEN has ${id}, which no album uses`);
    if (!Number.isInteger(m) || m < 10 || m > 300) bad(`LEN ${id} is ${m} minutes, which looks wrong`);
  });
  // Show & Tell rotation
  if (rot) {
    const names = rot.rot || [];
    if (new Set(names).size !== names.length) bad('rotData rot has a name twice');
    if (!(rot.next >= 0 && rot.next < names.length)) bad('rotData next is outside the rotation');
    else if (names[rot.next] === rot.jan) bad('rotData next points at the organizer; it should be the next regular person');
    const d = new Date(rot.nextDate + 'T00:00');
    if (isNaN(d) || d.getDay() !== 1 || ![1, 3].includes(Math.ceil(d.getDate() / 7))) bad(`rotData nextDate ${rot.nextDate} should be a 1st or 3rd Monday`);
    Object.keys(picks).forEach(p => { if (!names.includes(p)) bad(`picks has "${p}", who isn't in the rotation`); });
    heard.concat(now).filter(x => x.st).forEach(x => { if (!names.some(p => p === x.st || p.split(' ')[0] === x.st)) bad(`"${x.t}" is ${x.st}'s pick, but ${x.st} isn't in the rotation`); });
  }
}
// the Coming up list must stay encrypted, and its plain-text source must never be committed
try {
  const a = JSON.parse(rd('ahead.json'));
  if (!a.ct || !a.iv || !a.salt || a.weeks) bad('ahead.json should be the encrypted form (ct, iv, salt), not a plain list');
} catch (e) { bad(`ahead.json isn't valid JSON: ${e.message}`); }
if (fs.existsSync(path.join(root, 'upcoming.json'))) bad('upcoming.json is in the repo folder: delete it, it must never be committed');

if (errs.length) { errs.forEach(e => console.error('✗ ' + e)); console.error(`${errs.length} problem${errs.length > 1 ? 's' : ''} found`); process.exit(1); }
console.log(`OK: ${n} scripts parse, album data checks pass`);
// not a failure, just a heads-up for the Sunday report: albums on the site with no saved cover (PIN). Those rely on
// a live Apple lookup, so if Apple doesn't answer for that ID the group sees a blank square.
if (typeof D !== 'undefined' && D) {
  const all = [...D.R, ...D.NEXT, ...D.BONUS].map(x => Array.isArray(x) ? { w: x[0], t: x[1], a: x[2], am: x[5] } : x);
  const miss = all.filter(x => !(x.am && D.PIN[x.am]) && !D.PIN[x.t + '|' + x.a]);
  const thisWeek = miss.filter(x => x.w === Math.max(...all.map(y => y.w)));
  if (miss.length) console.log(`Note: ${miss.length} album${miss.length > 1 ? 's have' : ' has'} no saved cover${thisWeek.length ? `, including this week's ${thisWeek.map(x => x.t + ' by ' + x.a).join('; ')}` : ''}. Run node tools/check.cjs --covers to list them.`);
  if (process.argv.includes('--covers')) miss.forEach(x => console.log(`  no saved cover: Week ${x.w}: ${x.t} by ${x.a}${x.am ? ` (Apple ${x.am})` : ' (no Apple ID)'}`));
}
