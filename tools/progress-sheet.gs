/**
 * Album Club Crate: progress sheet.
 * Paste this whole file into the Sheet's Extensions > Apps Script editor, save, then Deploy > New deployment >
 * Web app (Execute as: Me, Who has access: Anyone) and put the web app URL in SHEET_URL in app/sync.js.
 *
 * Members who turn on "Share my progress with Nathan" send one small update when their crate changes
 * (at most every few seconds) and once a day when they open the Crate. Each phone keeps one row in People,
 * plus its ratings in Ratings. Turning sharing off removes both. Summary works out the club-wide numbers.
 */
const KEY = 'crate-1';               // the site sends this; anything without it is ignored
const PEOPLE = ['Name', 'Joined', 'Heard', 'Club albums', 'Caught up', 'Still to hear', 'Liked', 'It was fine',
  'Not for me', 'Favorites', 'Last active', 'Using', 'Site week', 'Device'];
const RATINGS = ['Name', 'Album', 'Artist', 'Rating', 'Score', 'Device'];
const PICKS = ['Received', 'From', 'For', 'Album', 'Artist', 'Note', 'Device'];
const TAKES = ['Updated', 'Name', 'Album', 'Artist', 'Take', 'Hide', 'Device'];   // tick Hide to take a take off the site
const MIN_RATINGS = 3;   // the site shows an album's club totals only once this many people have rated it

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.k !== KEY || !/^[a-z0-9]{12,32}$/.test(String(d.id))) return reply('ignored');
    const ss = SpreadsheetApp.getActive();
    const txt0 = (v, n) => String(v == null ? '' : v).replace(/[\r\n\t]/g, ' ').replace(/^[=+\-@]/, "'$&").slice(0, n);
    // a Show & Tell pick from "Send my pick": one row in Picks, nothing else touched
    if (d.pick) {
      let K = ss.getSheetByName('Picks');
      if (!K) { K = ss.insertSheet('Picks'); K.appendRow(PICKS); K.setFrozenRows(1); K.getRange(1, 1, 1, PICKS.length).setFontWeight('bold'); }
      const q = d.pick;
      K.appendRow([new Date(), txt0(d.name, 40), txt0(q.for, 40), txt0(q.album, 150), txt0(q.artist, 100), txt0(q.note, 300), d.id]);
      return reply('ok');
    }
    // a one-line take on an album (album notes): one row per phone per album, replaced when they edit it, removed when emptied
    if (d.take) {
      let T = ss.getSheetByName('Takes');
      if (!T) {
        T = ss.insertSheet('Takes'); T.appendRow(TAKES); T.setFrozenRows(1); T.getRange(1, 1, 1, TAKES.length).setFontWeight('bold');
        // no checkboxes down the whole column: Sheets counts them as content, so new takes would land below row 1000
      }
      const q = d.take, album = txt0(q.album, 150), artist = txt0(q.artist, 100), say = txt0(q.text, 140).trim();
      const n = T.getLastRow() - 1, rows = n > 0 ? T.getRange(2, 1, n, TAKES.length).getValues() : [];
      let at = 0, hid = false;
      rows.forEach((r, i) => { if (r[6] === d.id && r[2] === album && r[3] === artist) { at = i + 2; hid = r[5] === true; } });
      if (!say) { if (at) T.deleteRow(at); }
      else {
        const v = [[new Date(), txt0(d.name, 40) || '(no name)', album, artist, say, hid, d.id]];
        if (at) T.getRange(at, 1, 1, TAKES.length).setValues(v); else T.getRange(T.getLastRow() + 1, 1, 1, TAKES.length).setValues(v);
        T.getRange(at || T.getLastRow(), 6).insertCheckboxes();
      }
      CacheService.getScriptCache().remove('club');
      return reply('ok');
    }
    setup_(ss);
    const P = ss.getSheetByName('People'), R = ss.getSheetByName('Ratings');
    const row = findRow_(P, PEOPLE.length, d.id);
    dropRatings_(R, d.id);
    if (d.stop) { if (row) P.deleteRow(row); return reply('removed'); }

    const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));
    const txt = (v, n) => String(v == null ? '' : v).replace(/[\r\n\t]/g, ' ').replace(/^[=+\-@]/, "'$&").slice(0, n);
    const club = num(d.club, 0, 1000), heard = num(d.heard, 0, club);
    const votes = Array.isArray(d.r) ? d.r.slice(0, 600) : [];
    const count = v => votes.filter(x => x && x[2] === v).length;
    const values = [txt(d.name, 40) || '(no name)', d.join === 0 ? 'Day one' : d.join == null ? '' : 'Week ' + num(d.join, 0, 999),
      heard, club, club ? heard / club : 0, club - heard, count(1), count(0), count(-1), count(2), new Date(),
      txt(d.app, 20), num(d.week, 0, 999), d.id];
    if (row) P.getRange(row, 1, 1, values.length).setValues([values]);
    else P.appendRow(values);
    P.getRange(2, 5, Math.max(1, P.getLastRow() - 1), 1).setNumberFormat('0%');
    P.getRange(2, 11, Math.max(1, P.getLastRow() - 1), 1).setNumberFormat('ddd mmm d, h:mm am/pm');

    const label = { '1': 'Liked', '0': 'It was fine', '-1': 'Not for me', '2': 'Favorite' };
    const rows = votes.filter(x => Array.isArray(x) && label[x[2]])
      .map(x => [values[0], txt(x[0], 120), txt(x[1], 80), label[x[2]], x[2], d.id]);
    if (rows.length) R.getRange(R.getLastRow() + 1, 1, rows.length, RATINGS.length).setValues(rows);
    return reply('ok');
  } catch (err) {
    return reply('error');
  } finally {
    lock.releaseLock();
  }
}

// ?rot=1: the Show & Tell rotation from the Rotation tab (column A, from row 2, top to bottom), for the site to read.
// (Column B, City, is only used by ?map=1, as counts.)
// Opening the web app link in a browser without it just says it's running.
function doGet(e) {
  if (e && e.parameter && e.parameter.rot) {
    const sh = SpreadsheetApp.getActive().getSheetByName('Rotation');
    const n = sh ? sh.getLastRow() - 1 : 0;
    const names = n > 0 ? sh.getRange(2, 1, n, 1).getDisplayValues().map(r => String(r[0]).trim()).filter(Boolean) : [];
    return ContentService.createTextOutput(JSON.stringify({ rot: names.slice(0, 200) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  // ?map=1: how many people live in each city, from the Rotation tab's City column (B). Counts and the city's spot on the
  // map only, never names. Cities are looked up once with Google's geocoder and remembered.
  if (e && e.parameter && e.parameter.map) {
    const cache = CacheService.getScriptCache(), hit = cache.get('map');
    if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
    const out = JSON.stringify(map_());
    try { cache.put('map', out, 3600); } catch (err) {}
    return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
  }
  // ?club=1: club-wide rating totals per album, for the album notes and the Top Albums list. Totals only: no names,
  // no devices, and an album needs MIN_RATINGS ratings before it's included at all.
  if (e && e.parameter && e.parameter.club) {
    const cache = CacheService.getScriptCache(), hit = cache.get('club');
    if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
    const out = JSON.stringify(club_());
    try { cache.put('club', out, 600); } catch (err) {}
    return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
  }
  return reply('The Crate progress sheet is running.');
}

function map_() {
  const sh = SpreadsheetApp.getActive().getSheetByName('Rotation');
  const n = sh ? sh.getLastRow() - 1 : 0;
  const rows = n > 0 ? sh.getRange(2, 1, n, 2).getDisplayValues() : [];
  const by = {};
  rows.forEach(([who, city]) => {
    city = String(city).trim().replace(/\s+/g, ' ');
    if (!String(who).trim() || !city) return;
    const k = city.toLowerCase(); (by[k] = by[k] || { c: city, n: 0 }).n++;
  });
  const props = PropertiesService.getScriptProperties(), geo = Maps.newGeocoder().setRegion('us');
  const cities = Object.keys(by).map(k => {
    let ll = props.getProperty('geo:' + k);
    if (!ll) {
      try { const r = geo.geocode(by[k].c); const g = r && r.results && r.results[0];
        ll = g ? JSON.stringify([Math.round(g.geometry.location.lat * 100) / 100, Math.round(g.geometry.location.lng * 100) / 100]) : 'null';
      } catch (err) { ll = 'null'; }
      props.setProperty('geo:' + k, ll);
    }
    const p = JSON.parse(ll);
    return p ? { c: by[k].c, n: by[k].n, lat: p[0], lng: p[1] } : { c: by[k].c, n: by[k].n };
  });
  return { cities: cities, at: new Date().toISOString() };
}

// Totals from the Ratings tab. Club score = the album's average pulled toward the club-wide average by 3 ratings,
// the same formula as the Summary tab, so one rave can't top the list.
function club_() {
  const R = SpreadsheetApp.getActive().getSheetByName('Ratings');
  const n = R ? R.getLastRow() - 1 : 0;
  const rows = n > 0 ? R.getRange(2, 2, n, 4).getValues() : [];   // Album, Artist, Rating, Score
  const by = {}; let sum = 0, cnt = 0;
  rows.forEach(([t, a, , v]) => {
    v = Number(v); if (!t || ![2, 1, 0, -1].includes(v)) return;
    const k = t + '|' + a, x = by[k] || (by[k] = { n: 0, sum: 0, c: [0, 0, 0, 0] });
    x.n++; x.sum += v; x.c[[2, 1, 0, -1].indexOf(v)]++; sum += v; cnt++;
  });
  let s10 = 0; Object.keys(by).forEach(k => by[k].c.forEach((v, i) => { s10 += v * [10, 8, 5, 1][i]; }));
  const avg = cnt ? sum / cnt : 0, albums = {};
  Object.keys(by).forEach(k => { const x = by[k]; if (x.n >= MIN_RATINGS) albums[k] = { n: x.n, c: x.c, s: Math.round((x.sum + 3 * avg) / (x.n + 3) * 100) / 100 }; });
  const top = Object.keys(albums).sort((p, q) => albums[q].s - albums[p].s || albums[q].n - albums[p].n || (p < q ? -1 : 1)).slice(0, 25);
  // takes from the Takes tab (first name and the take; hidden ones left out). The site only shows them after you rate the album.
  const T = SpreadsheetApp.getActive().getSheetByName('Takes'), m = T ? T.getLastRow() - 1 : 0, takes = {};
  (m > 0 ? T.getRange(2, 2, m, 5).getValues() : []).forEach(([who, t, a, say, hide]) => {
    if (!t || !say || hide === true) return; (takes[t + '|' + a] = takes[t + '|' + a] || []).push([String(who), String(say)]);
  });
  return { albums: albums, top: top, takes: takes, avg10: cnt ? Math.round(s10 / cnt * 1000) / 1000 : null, min: MIN_RATINGS, at: new Date().toISOString() };
}

function reply(s) { return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.TEXT); }

function findRow_(sh, idCol, id) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return 0;
  const ids = sh.getRange(2, idCol, n, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (ids[i][0] === id) return i + 2;
  return 0;
}

function dropRatings_(sh, id) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return;
  const ids = sh.getRange(2, RATINGS.length, n, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) if (ids[i][0] === id) sh.deleteRow(i + 2);
}

// creates the three tabs (and the Summary formulas) the first time anything arrives; run it by hand to preview
function setup_(ss) {
  ss = ss || SpreadsheetApp.getActive();
  const make = (name, head) => {
    let sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
      sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
    return sh;
  };
  const P = make('People', PEOPLE);
  // sheets made before "It was fine" existed: add its column after Liked (formulas that point at People shift with it)
  if (P.getRange(1, 8).getValue() === 'Not for me') { P.insertColumnAfter(7); P.getRange(1, 8).setValue('It was fine'); }
  make('Ratings', RATINGS);
  if (!ss.getSheetByName('Summary')) {
    const s = ss.insertSheet('Summary', 0);
    s.getRange('A1').setValue('The Crate · club progress').setFontWeight('bold').setFontSize(14);
    s.getRange('A3:B7').setValues([
      ['Members sharing', '=COUNTA(People!A2:A)'],
      ['All caught up', '=COUNTIF(People!F2:F,0)'],
      ['Average caught up', '=IFERROR(AVERAGE(People!E2:E),0)'],
      ['Active this week', '=COUNTIF(People!K2:K,">="&(TODAY()-7))'],
      ['Ratings given', '=COUNTA(Ratings!B2:B)'],
    ]);
    s.getRange('B5').setNumberFormat('0%');
    s.getRange('A9').setValue('Where everyone is (most caught up first)').setFontWeight('bold');
    s.getRange('A10').setFormula('=IFERROR(QUERY(People!A2:K,"select A, B, C, D, E, F, K where A is not null order by E desc, C desc label A \'Name\', B \'Joined\', C \'Heard\', D \'Club albums\', E \'Caught up\', F \'Still to hear\', K \'Last active\'",0),"Nobody yet")');
    s.getRange('I9').setValue('Club favorites (favorite = 2, liked = 1, it was fine = 0, not for me = −1)').setFontWeight('bold');
    s.getRange('I10').setFormula('=IFERROR(QUERY(Ratings!B2:E,"select B, C, sum(E), count(E) where B is not null group by B, C order by sum(E) desc limit 20 label B \'Album\', C \'Artist\', sum(E) \'Score\', count(E) \'Ratings\'",0),"No ratings yet")');
    s.getRange('E:E').setNumberFormat('0%');
    s.getRange('G:G').setNumberFormat('ddd mmm d');
    s.setFrozenRows(1);
  }
  const blank = ss.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && ss.getSheets().length > 3) ss.deleteSheet(blank);
}

// Run this once from the editor (select setup, press Run) to create the tabs and approve the permissions.
function setup() { setup_(SpreadsheetApp.getActive()); }
