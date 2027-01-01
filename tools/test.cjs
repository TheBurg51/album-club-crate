// Browser tests for the Crate: opens the site in a headless phone-sized Chrome and checks the main parts work.
// Run from the repo root:  node tools/test.cjs
// Needs Playwright (npm i -g playwright && npx playwright install chromium). If axe-core can be found
// (npm i -g axe-core), it also runs an accessibility check in light and dark mode.
// Apple Music lookups are answered with made-up data, so the tests don't depend on the network.
// Prints each check as ✓ or ✗ and exits 1 if any failed.
const http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { console.error('Playwright is not installed: npm i -g playwright && npx playwright install chromium'); process.exit(2); }
let AXE = null;
try { AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch (e) {}

const root = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

// how many albums the site should show, read from the data block
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const data = vm.runInNewContext(html.match(/<script>\s*(\/\/ Album data[\s\S]*?)<\/script>/)[1] + ';({A,NEXT})');
// fake club data: last week's albums with ratings (and the first one a take), plus the first log album
const FAKECLUB = (() => { const d = { albums: {}, top: [], takes: {}, min: 3 }, lw = data.NEXT[0].w - 1;
  [...data.A.filter(x => x.w === lw), data.A[0]].forEach((x, i) => { const k = x.t + '|' + x.a; d.albums[k] = { n: 4, c: i ? [0, 1, 1, 2] : [2, 2, 0, 0], s: 1 }; d.top.push(k); });
  const f = data.A.find(x => x.w === lw) || data.A[0]; d.takes[f.t + '|' + f.a] = [['Noah', 'Turned it up in the car']]; return d; })();

let fails = 0;
const ok = (cond, msg, extra) => { console.log(`${cond ? '✓' : '✗'} ${msg}${!cond && extra ? ` (${extra})` : ''}`); if (!cond) fails++; };

// fake Apple Music lookups: a cover for every ID and eight 5-minute songs per album
async function fakeApple(route) {
  const q = new URL(route.request().url()).searchParams, cb = q.get('callback') || 'cb', ids = (q.get('id') || '').split(',').filter(Boolean), res = [];
  for (const id of ids) {
    res.push({ wrapperType: 'collection', collectionId: +id, artworkUrl100: `http://localhost:${PORT}/icons/icon-192.png?${id}`, primaryGenreName: 'Rock', releaseDate: '1990-01-01T00:00:00Z' });
    if (q.get('entity') === 'song') for (let i = 0; i < 8; i++) res.push({ wrapperType: 'track', kind: 'song', collectionId: +id, trackTimeMillis: 300000 });
  }
  await route.fulfill({ body: `${cb}(${JSON.stringify({ results: res })});`, contentType: 'text/javascript' });
}

const FAKEMAP = { cities: [{ c: 'Raleigh, NC', n: 7, lat: 35.78, lng: -78.64 }, { c: 'Chicago, IL', n: 2, lat: 41.88, lng: -87.63 }, { c: 'Honolulu, HI', n: 1, lat: 21.31, lng: -157.86 }] };
const MEMBER = 'localStorage.setItem("ac.welcomed","1");localStorage.setItem("ac.mehNews","true");localStorage.setItem("ac.join","20");localStorage.setItem("ac.vote",JSON.stringify({"DAMN.":2,"Curtis":1}))';
let PORT;

async function open(b, { setup = '', query = '', route, scheme = 'light' } = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', colorScheme: scheme });
  const pg = await ctx.newPage(), errors = [], reqs = [];
  pg.on('pageerror', e => errors.push(String(e).slice(0, 160)));
  pg.on('request', r => reqs.push(r.url()));
  await pg.route('https://itunes.apple.com/**', fakeApple);
  await pg.route(/^https?:\/\/(?!localhost)/, r => r.request().url().includes('itunes.apple.com') ? r.fallback() : r.abort());
  if (route) await pg.route(route[0], route[1]);
  await pg.goto(`http://localhost:${PORT}/index.html${query}`);
  if (setup) { await pg.evaluate(setup); await pg.reload(); }
  await pg.waitForTimeout(1500);
  return { ctx, pg, errors, reqs };
}

(async () => {
  await new Promise(r => server.listen(0, r));
  PORT = server.address().port;
  const b = await chromium.launch();
  try {
    // 1. the page renders for a first-time visitor, a member, and during a holiday
    for (const [name, setup, query] of [['first visit', '', ''], ['member', MEMBER, ''], ['member, holiday', MEMBER, '?holiday=2026-12-20']]) {
      const { ctx, pg, errors } = await open(b, { setup, query });
      const s = await pg.evaluate(() => ({ tw: document.querySelectorAll('#tw .twc').length, log: document.querySelectorAll('#log .la').length, grid: document.querySelectorAll('#crate .cell').length, stats: document.getElementById('nums').children.length }));
      ok(!errors.length, `${name}: no script errors`, errors.join(' | '));
      ok(s.tw === data.NEXT.length, `${name}: this week's ${data.NEXT.length} albums show`, `${s.tw} shown`);
      ok(s.log === data.A.length, `${name}: the log has all ${data.A.length} heard albums`, `${s.log} shown`);
      ok(s.grid === 500, `${name}: the grid has 500 slots`, `${s.grid}`);
      ok(s.stats > 0, `${name}: stats render`);
      await ctx.close();
    }

    // 2. one broken feature doesn't take the rest down, and people are told
    {
      const { ctx, pg, errors } = await open(b, { setup: MEMBER, route: ['**/app/wrapped.js*', r => r.fulfill({ body: 'throw new Error("test break")', contentType: 'text/javascript' })] });
      const s = await pg.evaluate(() => ({ log: document.querySelectorAll('#log .la').length, swipe: !!document.querySelector('.deck .rec'), toast: document.getElementById('toast').textContent }));
      ok(errors.some(e => e.includes('test break')), 'broken feature: the test break happened');
      ok(s.log > 0 && s.swipe, 'broken feature: the log and swipe deck still work');
      await ctx.close();
    }

    // 3. heavy parts load only when asked for
    {
      const { ctx, pg, reqs } = await open(b, { setup: MEMBER });
      await pg.waitForTimeout(3000);
      ok(!reqs.some(u => u.includes('list.json')), 'All 500: list.json is not fetched up front');
      ok(!reqs.some(u => /permanent-marker|stardos-stencil|rocco-sleep/.test(u)), 'B-sides: fonts and picture are not fetched up front');
      const covers = reqs.filter(u => u.includes('icon-192.png?')).length;
      ok(covers < data.A.length, `covers load as you scroll (${covers} of ${data.A.length + data.NEXT.length} at first)`);
      await pg.click('.lgsw button[data-v="all"]');
      await pg.waitForTimeout(800);
      ok(await pg.evaluate(() => document.querySelectorAll('#leftL li').length) === 500, 'All 500: opens with 500 albums');
      await pg.evaluate(() => document.dispatchEvent(new Event('gesturestart')));
      await pg.waitForTimeout(800);
      ok(reqs.some(u => u.includes('permanent-marker')), 'B-sides: fonts load once a pinch starts');
      const hrs = await pg.evaluate(() => document.getElementById('nums').innerText);
      ok(/\d+\s*hours/.test(hrs), 'hours of music is worked out');
      await ctx.close();
    }

    // 4. the album sheet opens with notes and a cover, for an album far down the log
    {
      const { ctx, pg, errors } = await open(b, { setup: MEMBER });
      await pg.evaluate(() => document.querySelectorAll('#log .la a.ttl')[Math.min(15, document.querySelectorAll('#log .la a.ttl').length - 1)].click());
      await pg.waitForTimeout(800);
      const s = await pg.evaluate(() => ({ open: document.getElementById('ndlg').open, cover: document.querySelector('#ndC .cv')?.className || '', text: document.getElementById('ndlg').innerText }));
      ok(s.open, 'album sheet opens');
      ok(s.cover.includes('art'), 'album sheet shows the cover');
      ok(/vibe/i.test(s.text) && /influenced/i.test(s.text), 'album sheet shows the notes');
      ok(!errors.length, 'album sheet: no script errors', errors.join(' | '));
      await ctx.close();
    }

    // 5. back up on one device, restore on a fresh one
    {
      const { ctx, pg } = await open(b, { setup: MEMBER });
      await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
      await pg.click('#xfer summary'); await pg.click('#cpy'); await pg.waitForTimeout(400);
      const link = await pg.evaluate(() => navigator.clipboard.readText());
      ok(/\?code=/.test(link), 'backup: Save a backup copies a backup link');
      await ctx.close();
      const f = await open(b, { setup: 'localStorage.setItem("ac.welcomed","1")' });
      await f.ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
      await f.pg.evaluate(l => navigator.clipboard.writeText(l), link);
      await f.pg.click('#xfer summary'); await f.pg.click('#rst'); await f.pg.waitForTimeout(400);
      ok(await f.pg.isVisible('#rcf'), 'backup: Restore my crate finds the copied backup');
      await f.pg.click('#rcfY'); await f.pg.waitForTimeout(2500);
      const v = await f.pg.evaluate(() => JSON.parse(localStorage.getItem('ac.vote') || '{}'));
      ok(v['DAMN.'] === 2, 'backup: ratings come back after restoring');
      ok(!f.errors.length, 'backup: no script errors', f.errors.join(' | '));
      await f.ctx.close();
    }

    // 6. help: FAQ opens from a link, and picking your name shows your Show & Tell turn
    {
      const { ctx, pg, errors } = await open(b, { setup: MEMBER, query: '?help=home' });
      await pg.waitForTimeout(800);
      ok(await pg.evaluate(() => document.querySelector('.faq details[open]')?.dataset.q) === 'home', 'help: ?help=home opens the FAQ at that answer');
      await pg.keyboard.press('Escape');
      const who = await pg.evaluate(() => ROT[ROT.length - 1]);
      await pg.selectOption('#mySel', who); await pg.waitForTimeout(200);
      ok(/Your next turn/.test(await pg.innerText('#myt')), `help: picking ${who} shows their next Show & Tell turn`);
      await pg.click('#myCal'); await pg.waitForTimeout(300);
      const g = await pg.getAttribute('.calg', 'href');
      ok(/calendar\.google\.com/.test(g || '') && /dates=\d{8}\/\d{8}/.test(g), 'help: Add to calendar offers a Google Calendar link with the reminder date');
      await pg.keyboard.press('Escape');
      ok(!errors.length, 'help: no script errors', errors.join(' | '));
      await ctx.close();
    }

    // 6b. regressions from Dec 2026: the organizer's own view, quotes in names, a bonus-only week, club totals, picks to the sheet
    {
      const CLUB = { albums: {}, top: [], min: 3 }; data.A.slice(0, 5).forEach((x, i) => { const k = x.t + '|' + x.a; CLUB.albums[k] = { n: 4, c: [2, 1, 1, 0], s: 1.5 - i / 10 }; CLUB.top.push(k); });
      let posted = null;
      const sheetRoute = [/script\.google\.com/, async r => { const u = r.request().url(); if (r.request().method() === 'POST') { posted = r.request().postData(); return r.fulfill({ body: 'ok' }); }
        if (u.includes('club=1')) return r.fulfill({ body: JSON.stringify(CLUB), contentType: 'application/json' }); if (u.includes('rot=1')) return r.fulfill({ body: '{"rot":[]}', contentType: 'application/json' }); r.fulfill({ body: 'ok' }); }];
      // organizer: no "Send my pick", and "Not you?" still works
      let { ctx, pg, errors } = await open(b, { setup: MEMBER + ';localStorage.setItem("ac.me",JSON.stringify(JSON.parse(document.getElementById("rotData").textContent).jan))', route: sheetRoute });
      ok(!(await pg.$('#mySend')), 'organizer: no Send my pick button for Nathan');
      await pg.click('#myChg'); await pg.waitForTimeout(200);
      ok(!!(await pg.$('#mySel')), 'organizer: Not you? brings back the name picker');
      // every cover slot's key matches an album (quotes in names used to cut keys short)
      const bad = await pg.evaluate(() => { const K = new Set([...A, ...NEXT, ...BONUS].map(key)); return [...document.querySelectorAll('[data-k]')].map(e => e.dataset.k).filter(k => k && !K.has(k)).slice(0, 3); });
      ok(!bad.length, 'every cover slot matches an album key', bad.join(' | '));
      ok(await pg.evaluate(() => esc('Missy "Misdemeanor" Elliott') === 'Missy &quot;Misdemeanor&quot; Elliott'), 'esc() escapes quotes for attributes');
      // album notes show the club's totals
      await pg.evaluate(() => openNotes(A[0].t + '|' + A[0].a, document.querySelector('.la a.ttl') || document.body, null)); await pg.waitForTimeout(500);
      ok(/The club/.test(await pg.evaluate(() => document.getElementById('ndCl').hidden ? '' : document.getElementById('ndCl').textContent)), 'album notes: club totals show once an album has enough ratings');
      ok(!errors.length, 'organizer view: no script errors', errors.join(' | '));
      await ctx.close();
      // a member whose turn is next sends a pick to the sheet
      ({ ctx, pg, errors } = await open(b, { setup: MEMBER + ';localStorage.setItem("ac.me",JSON.stringify(ROT[NI]))', route: sheetRoute }));
      if (await pg.$('#mySend')) {
        await pg.click('#mySend'); await pg.waitForTimeout(300);
        await pg.fill('#spA', 'Test Album Not On Any List'); await pg.fill('#spR', 'Test Artist'); await pg.waitForTimeout(500);
        await pg.click('#spSh'); await pg.waitForTimeout(400);
        const p = posted && JSON.parse(posted);
        ok(p && p.pick && p.pick.album === 'Test Album Not On Any List' && p.pick.artist === 'Test Artist', 'Send it to Nathan posts the pick to the sheet');
      } else ok(true, 'pick to sheet: skipped (next turn more than 3 weeks out)');
      ok(!errors.length, 'pick to sheet: no script errors', errors.join(' | '));
      await ctx.close();
      // Club Top Albums with ?top
      ({ ctx, pg, errors } = await open(b, { setup: MEMBER, query: '?top', route: sheetRoute }));
      ok(await pg.evaluate(() => !document.getElementById('s-top').hidden && document.querySelectorAll('#topL li').length === 5), 'Club Top Albums: ?top shows the ranked list');
      ok(await pg.evaluate(() => { const S = document.getElementById('s-top'), cs = getComputedStyle(S), h = document.getElementById('topH').getBoundingClientRect(), l = document.getElementById('topL').getBoundingClientRect(); return cs.position !== 'absolute' && S.getBoundingClientRect().width > innerWidth * 0.8 && h.bottom <= l.top; }), 'Club Top Albums: laid out full width, heading above the list (no class clash with the header buttons)');
      ok(!errors.length, 'Club Top Albums: no script errors', errors.join(' | '));
      await ctx.close();
      // a week that is only bonus albums (Show & Tell pick not in yet)
      const bonusOnly = html.replace(/const NEXT=\[[\s\S]*?\]\.map\(row\);/, () => { const w = data.NEXT[0].w; return `const NEXT=[[${w},"Bonus One","Some Artist",2026,-1,"","","Best of 2026"],[${w},"Bonus Two","Other Artist",1963,-1,"","","Christmas bonus"]].map(row);`; });
      ({ ctx, pg, errors } = await open(b, { setup: MEMBER, route: [/\/index\.html/, r => r.fulfill({ body: bonusOnly, contentType: 'text/html' })] }));
      ok(await pg.evaluate(() => document.querySelectorAll('.twc').length >= 2), 'bonus-only week: both albums show as this week');
      ok(!errors.length, 'bonus-only week: no script errors', errors.join(' | '));
      await ctx.close();
    }

    // 6c. Last Week's Verdict, takes hidden until you rate, and the club map
    {
      const lw = data.NEXT[0].w - 1, last = data.A.filter(x => x.w === lw), k0 = last[0] && last[0].t + '|' + last[0].a;
      let posted = null;
      const route = [/script\.google\.com/, async r => { const u = r.request().url(); if (r.request().method() === 'POST') { posted = r.request().postData(); return r.fulfill({ body: 'ok' }); }
        if (u.includes('map=1')) return r.fulfill({ body: JSON.stringify(FAKEMAP), contentType: 'application/json' });
        if (u.includes('club=1')) return r.fulfill({ body: JSON.stringify(FAKECLUB), contentType: 'application/json' }); r.fulfill({ body: '{"rot":[]}', contentType: 'application/json' }); }];
      const { ctx, pg, errors } = await open(b, { setup: MEMBER, route });
      await pg.waitForTimeout(800);
      if (last.length) {
        ok(/Last Week's Verdict/i.test(await pg.innerText('#vdc')) && /\/10/.test(await pg.innerText('#vdc')), "verdict: last week's albums show with a score out of 10");
        await pg.evaluate(k => { delete VOTE[k.split('|')[0]]; openNotes(k, document.body, null) }, k0); await pg.waitForTimeout(600);
        const locked = await pg.innerText('#ndTk');
        ok(/Rate it to read/.test(locked) && !/Turned it up/.test(locked), 'takes: hidden until you rate the album');
        await pg.click('#ndR .vt button[data-v="1"]'); await pg.waitForTimeout(600);
        ok(/Turned it up/.test(await pg.innerText('#ndTk')), 'takes: show once you rate it');
        if (await pg.$('#tkN')) await pg.selectOption('#tkN', { index: 1 });
        await pg.fill('#tkI', 'A test take'); await pg.click('#tkF button[type=submit]'); await pg.waitForTimeout(400);
        const p = posted && JSON.parse(posted);
        ok(p && p.take && p.take.text === 'A test take' && p.take.album === last[0].t, 'takes: posting sends it to the sheet');
        ok(/A test take/.test(await pg.innerText('#ndTk')), 'takes: your own take shows right away');
        await pg.keyboard.press('Escape');
      } else ok(true, 'verdict: skipped (no albums last week)');
      await pg.evaluate(() => document.getElementById('nums').scrollIntoView()); await pg.waitForTimeout(1200);
      ok(await pg.evaluate(() => !document.getElementById('s-map').hidden && document.querySelectorAll('#mapV circle').length === 2 && document.querySelectorAll('#mapL li').length === 3), 'map: city bubbles on the map, every city in the list (counts only)');
      ok(!/Noah|George/.test(await pg.innerText('#s-map')), 'map: no names');
      ok(await pg.evaluate(() => !document.getElementById('s-wmap').hidden && document.querySelectorAll('#wmapV .wmb.wmk').length >= 2 && /By country/i.test(document.getElementById('wmapLH').textContent)), 'artist map: World view shows a bubble per continent and countries listed');
      await pg.evaluate(() => [...document.querySelectorAll('#wmapV .wmk')].find(g => /North America/.test(g.textContent)).dispatchEvent(new MouseEvent('click', { bubbles: true }))); await pg.waitForTimeout(150);
      ok((await pg.getAttribute('#wmapT button[data-v="0"]', 'aria-pressed')) === 'true' && /state and province/i.test(await pg.innerText('#wmapLH')) && /California/.test(await pg.innerText('#wmapL')), 'artist map: tapping a continent zooms in and lists states and provinces');
      await pg.evaluate(() => document.querySelector('#wmapV .wmb').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await pg.waitForTimeout(150);
      const nA = await pg.$$eval('#wmapD .wma', l => l.length);
      ok(nA > 0, "artist map: tapping a dot lists that place's albums", String(nA));
      await pg.click('#wmapD .wma'); await pg.waitForTimeout(500);
      ok(await pg.evaluate(() => document.getElementById('ndlg').open), 'artist map: tapping an album opens its notes'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
      await pg.click('#wmapL [data-key="California"]'); await pg.waitForTimeout(150);
      ok(/California/.test(await pg.innerText('#wmapD h3')) && (await pg.$$eval('#wmapD .wma', l => l.length)) > 1 && (await pg.getAttribute('#wmapL [data-key="California"]', 'aria-pressed')) === 'true', 'artist map: tapping a state chip lists its albums');
      if (await pg.$('#wmapL [data-all]')) { const before = await pg.$$eval('#wmapL li', l => l.length); await pg.click('#wmapL [data-all]'); ok((await pg.$$eval('#wmapL li', l => l.length)) > before, 'artist map: "more" shows the rest of a long list'); }
      await pg.click('#wmapT button[data-v="2"]'); await pg.waitForTimeout(150);
      ok(/England/.test(await pg.innerText('#wmapL')), 'artist map: Europe lists England and the other countries');
      await pg.click('#wmapP summary'); await pg.click('#wmapP [data-p="0"]'); await pg.waitForTimeout(150);
      ok((await pg.$$eval('#wmapD .wma', l => l.length)) > 0, 'artist map: Every place opens that place\'s albums');
      // nothing that scrolls with the page may stack above the pinned top bar (z-index 39): the inline backup card once did
      const over = await pg.evaluate(() => [...document.querySelectorAll('main *')].filter(e => { const c = getComputedStyle(e); return c.position !== 'fixed' && +c.zIndex >= 39 && e.offsetParent; }).map(e => e.className || e.tagName).slice(0, 3));
      ok(!over.length, 'nothing in the page scrolls over the top bar', over.join(' | '));
      // toasts sit near the bottom of the screen (a leftover rule once lifted them to the middle when the backup card showed)
      const tAt = async () => { await pg.evaluate(() => toast('test')); await pg.waitForTimeout(500); return pg.evaluate(() => Math.round(document.getElementById('toast').getBoundingClientRect().bottom)); };
      const t1 = await tAt(); await pg.evaluate(() => { const o = document.createElement('div'); o.className = 'bkn'; document.getElementById('bks')?.before(o); }); const t2 = await tAt();
      ok(t1 === t2, 'toasts stay put when the backup card is showing', `${t1} vs ${t2}`);
      ok(!errors.length, 'verdict/takes/map: no script errors', errors.join(' | '));
      await ctx.close();
    }

    // 6e. year-end survey card: shows with ?survey, opens the form in a new tab, "Not now" hides it for good
    {
      const { ctx, pg, errors } = await open(b, { setup: MEMBER, query: '?survey' });
      ok(await pg.evaluate(() => { const a = document.getElementById('svGo'); return !!a && a.target === '_blank' && /forms\.gle/.test(a.href) && !!document.querySelector('#s-week .svy'); }), 'survey: card shows at the top of This Week with the form link');
      await pg.click('#svNo'); await pg.waitForTimeout(200);
      ok(!(await pg.$('.svy')) && (await pg.evaluate(() => JSON.parse(localStorage.getItem('ac.sv2026')))) === 'hide', 'survey: "Not now" hides it and remembers');
      ok(!errors.length, 'survey: no script errors', errors.join(' | '));
      await ctx.close();
    }

    // 6b. someone joining now: "Start with this week", the Back Catalog stays folded, the starter pack shows, and nothing nags about catching up
    {
      const NW = data.NEXT[0].w;
      const { ctx, pg, errors } = await open(b, { route: [/script\.google\.com/, r => r.fulfill({ body: JSON.stringify(FAKECLUB), contentType: 'application/json' })] });
      await pg.waitForSelector('.wel [data-go="now"]', { timeout: 5000 });
      ok(/No catching up needed/.test(await pg.locator('.wel').innerText()), 'new member: welcome says no catching up is needed');
      if (AXE) { await pg.addScriptTag({ content: AXE }); const v = await pg.evaluate(async () => (await axe.run(document.querySelector('.wel'), { resultTypes: ['violations'] })).violations.map(x => x.id + ' ' + x.nodes.map(n => n.target + ':' + n.failureSummary.slice(-90)).join(';'))); ok(!v.length, 'new member: welcome card has no axe violations', v.join(', ')); }
      await pg.click('.wel [data-go="now"]'); await pg.waitForTimeout(1500);
      const s = await pg.evaluate(() => ({ join: store.get('ac.join'), fresh: store.get('ac.fresh'), shut: $('catchWrap').classList.contains('bcShut'), btn: !$('bcOpen').hidden, cu: $('cuH').textContent, sum: $('mineSum').textContent, missed: document.querySelectorAll('.missed').length, starter: $('s-new') && !$('s-new').hidden ? document.querySelectorAll('#s-new .tpr').length : 0, len: document.querySelectorAll('#tw .len').length }));
      ok(s.join === NW && s.fresh === true, 'new member: "Start with this week" sets this week as the join week', JSON.stringify([s.join, s.fresh]));
      ok(s.shut && s.btn && /Optional/.test(s.cu), 'new member: Back Catalog is folded away and marked optional', JSON.stringify(s));
      ok(!/to go|caught up with everyone/.test(s.sum) && s.missed === 0, 'new member: no "to go" counts or hollow squares', s.sum);
      ok(s.starter > 0, 'new member: New Here? Start With These shows club favorites', String(s.starter));
      ok(s.len > 0, "This Week's cards show album lengths", String(s.len));
      await pg.click('#bcOpen'); await pg.waitForTimeout(300);
      ok(await pg.evaluate(() => !$('catchWrap').classList.contains('bcShut') && $('catch').children.length > 0), 'new member: Browse the Back Catalog opens the list');
      if (AXE) { for (const id of ['s-new', 's-crate']) { const v = await pg.evaluate(async id => (await axe.run(document.getElementById(id), { resultTypes: ['violations'] })).violations.map(x => `${x.id} (${x.nodes.length})`), id); ok(!v.length, `new member: #${id} has no axe violations`, v.join(', ')); } }
      await pg.selectOption('#joinSel', String(NW - 10)); await pg.waitForTimeout(400);
      const e = await pg.evaluate(() => ({ fresh: store.get('ac.fresh'), starter: $('s-new').hidden, cu: $('cuH').textContent }));
      ok(e.fresh === false && e.starter && /to go/.test(e.cu), 'earlier join week: back to the catch-up view, starter pack hidden', JSON.stringify(e));
      ok(!errors.length, 'new member: no script errors', errors.join(' | '));
      await ctx.close();
    }

    // 6c. heard on your own: tick a row, a run of ranks, a pasted list; the club counts it later; axe on the panel
    {
      const { ctx, pg, errors } = await open(b, {});
      await pg.evaluate(() => localStorage.setItem('ac.welcomed', '1')); await pg.reload(); await pg.waitForTimeout(1200);
      await pg.click('#s-log .lgsw button[data-v="all"]'); await pg.waitForSelector('#leftL .ownT', { timeout: 5000 });
      await pg.click('#ownB summary'); await pg.fill('#owA', '490'); await pg.fill('#owB', '500'); await pg.click('#owRng'); await pg.waitForTimeout(300);
      await pg.fill('#owP', 'Abbey Road – The Beatles\n#14\nNot A Real Album'); await pg.click('#owGo'); await pg.waitForTimeout(200);
      ok(/Found 2 of 3/.test(await pg.$eval('#owOut', e => e.innerText)), 'own: pasted list matches title + artist and #rank, flags the miss');
      await pg.click('#owOk'); await pg.waitForTimeout(300);
      const s = await pg.evaluate(() => ({ join: store.get('ac.join'), own: store.get('ac.own').length, mine: crateOwn.mine(), n: $('leftN').textContent }));
      ok(s.join !== null && s.own === 13 && s.mine === 13 && /13 by you/.test(s.n), 'own: range + list marked 13 albums and the counts agree', JSON.stringify(s));
      const club = await pg.evaluate(() => { const x = A.find(y => y.r > 0 && y.w < store.get('ac.join')); crateOwn.set([x.r], true); return [x.t, caught.has(x.t), crateOwn.heard(x.r)]; });
      ok(club[1] && club[2], 'own: ticking a club album you missed counts it as heard', JSON.stringify(club));
      const un = await pg.evaluate(() => { const x = A.find(y => y.r > 0 && y.w < store.get('ac.join')); crateOwn.set([x.r], false); return caught.has(x.t) || crateOwn.heard(x.r); });
      ok(!un, 'own: unticking it takes it back out');
      await pg.click('#leftL .ownT[aria-pressed="false"]'); await pg.waitForTimeout(200);
      ok(await pg.evaluate(() => store.get('ac.own').length === 14), 'own: tapping a row circle marks it');
      if (AXE) { await pg.addScriptTag({ content: AXE }); const v = await pg.evaluate(async () => (await axe.run(document.getElementById('s-left'), { resultTypes: ['violations'] })).violations.map(x => `${x.id} (${x.nodes.length})`)); ok(!v.length, 'own: All 500 with the new tools has no axe violations', v.join(', ')); }
      ok(!errors.length, 'own: no script errors', errors.join(' | '));
      await ctx.close();
    }

    // 6d. Your Taste: needs 5 ratings, then genres / eras / sub-genres / traits / less your thing / try next; tags open their albums; club view; axe light + dark
    for (const scheme of ['light', 'dark']) {
      const { ctx, pg, errors } = await open(b, { scheme, route: [/script\.google\.com/, r => r.fulfill({ body: JSON.stringify(FAKECLUB), contentType: 'application/json' })] });
      await pg.evaluate(() => { localStorage.setItem('ac.welcomed', '1'); localStorage.setItem('ac.vote', JSON.stringify({ 'Innervisions': 2, "Paul's Boutique": 2 })); });
      await pg.reload(); await pg.waitForTimeout(800); await pg.$eval('#s-genres', e => e.scrollIntoView()); await pg.waitForTimeout(900);
      if (scheme === 'light') ok(/Rate at least 5 albums/.test(await pg.$eval('#gtasteH', e => e.closest('section').innerText)), 'taste: under 5 ratings it asks for more');
      await pg.evaluate(() => { localStorage.setItem('ac.vote', JSON.stringify({ 'Innervisions': 2, "Paul's Boutique": 2, 'Kid A': 2, 'Homework': 1, 'Marquee Moon': 2, 'DAMN.': 2, 'Dig Me Out': -1, 'Third': 0, 'Superunknown': 0, 'Dummy': 0, 'Curtis': 2 })); });
      await pg.reload(); await pg.waitForTimeout(800); await pg.$eval('#s-genres', e => e.scrollIntoView()); await pg.waitForTimeout(1200);
      const t = await pg.$eval('#s-genres', e => e.innerText);
      ok(/You lean toward/.test(t) && /Genres/.test(t) && /See the full breakdown/.test(t) && /Try Next/.test(t), `taste (${scheme}): profile renders with genres, traits and try-next`, t.slice(0, 160));
      ok(await pg.$eval('#tasteMore', e => e.hidden), `taste (${scheme}): full breakdown starts folded`);
      await pg.click('#tasteMoreB'); await pg.waitForTimeout(200);
      await pg.click('#tasteMore .tchip'); await pg.waitForTimeout(300);
      ok(await pg.$eval('#tasteD', e => e.querySelectorAll('.tn').length > 0 && e.previousElementSibling !== null), `taste (${scheme}): tapping a tag lists its albums right below it`);
      ok(await pg.evaluate(() => typeof crateTasteLine === 'function' && /\u00b7|&|[A-Z]/.test(crateTasteLine() || '')), `taste (${scheme}): Wrapped gets a one-line taste summary`);
      if (AXE) { await pg.addScriptTag({ content: AXE }); const v = await pg.evaluate(async () => (await axe.run(document.getElementById('s-genres'), { resultTypes: ['violations'] })).violations.map(x => `${x.id} (${x.nodes.length})`)); ok(!v.length, `taste (${scheme}): no axe violations`, v.join(', ')); }
      ok(!errors.length, `taste (${scheme}): no script errors`, errors.join(' | '));
      await ctx.close();
    }

    // 6e. someone just added to the Rotation tab shows up in Find my turn on their first visit (no reload)
    {
      const rot = JSON.parse(html.match(/<script type="application\/json" id="rotData">([\s\S]*?)<\/script>/)[1]).rot;
      const { ctx, pg, errors } = await open(b, { route: [/script\.google\.com/, r => r.fulfill({ contentType: 'application/json', body: /rot=1/.test(r.request().url()) ? JSON.stringify({ rot: [...rot, 'Newbie Z'] }) : JSON.stringify(FAKECLUB) })] });
      await pg.waitForTimeout(1800);
      ok(await pg.$$eval('#mySel option', o => o.some(x => x.textContent === 'Newbie Z')), 'rotation: a name just added to the sheet appears without a reload');
      ok(!errors.length, 'rotation: no script errors', errors.join(' | '));
      await ctx.close();
    }

    // 6f. Pick one for me: list albums only, or include Show & Tell and bonus albums
    {
      const { ctx, pg, errors } = await open(b, {});
      await pg.evaluate(() => { localStorage.setItem('ac.welcomed', '1'); localStorage.setItem('ac.join', '30'); localStorage.setItem('ac.mehNews', 'true'); localStorage.setItem('ac.a2x', String(9e15)); });
      await pg.reload(); await pg.waitForTimeout(1000);
      ok(await pg.$eval('#spOpt', e => !e.hidden), 'pick: the Show & Tell option shows when the Back Catalog has both kinds');
      const spin = async () => { await pg.$eval('#spin', b => b.click()); await pg.waitForTimeout(30); await pg.keyboard.press('Escape'); return pg.$eval('#spOut .spc', e => e.querySelector('.ol,.tag,.hol,[class*="st"]') ? 'off' : 'list').catch(() => 'none'); };
      await pg.$eval('#spAll', c => { c.checked = false; c.dispatchEvent(new Event('change')); });
      const listOnly = await pg.evaluate(() => { const o = []; for (let i = 0; i < 40; i++) { document.getElementById('spin').click(); const t = document.querySelector('#spOut .spc .tt')?.textContent; o.push(A.find(x => x.t === t)?.off); } document.querySelectorAll('.wel').forEach(w => w.remove()); return o; });
      ok(listOnly.length && listOnly.every(v => v === false), 'pick: unticked, every pick is a list album', JSON.stringify(listOnly.filter(Boolean).length));
      await pg.$eval('#spAll', c => { c.checked = true; c.dispatchEvent(new Event('change')); });
      const withAll = await pg.evaluate(() => { const o = []; for (let i = 0; i < 80; i++) { document.getElementById('spin').click(); const t = document.querySelector('#spOut .spc .tt')?.textContent; o.push(A.find(x => x.t === t)?.off); } document.querySelectorAll('.wel').forEach(w => w.remove()); return o; });
      ok(withAll.some(v => v === true), 'pick: ticked, Show & Tell and bonus albums can come up');
      ok(await pg.evaluate(() => store.get('ac.spall') === true), 'pick: the choice is remembered');
      if (AXE) { await pg.addScriptTag({ content: AXE }); const v = await pg.evaluate(async () => (await axe.run(document.getElementById('spOpt'), { resultTypes: ['violations'] })).violations.map(x => x.id)); ok(!v.length, 'pick: option has no axe violations', v.join(', ')); }
      ok(!errors.length, 'pick: no script errors', errors.join(' | '));
      await ctx.close();
    }

    // 7. accessibility (axe), light and dark
    if (!AXE) console.log('– accessibility check skipped (axe-core not found: npm i -g axe-core)');
    else for (const scheme of ['light', 'dark']) {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme, reducedMotion: 'reduce', serviceWorkers: 'block' });
      const pg = await ctx.newPage();
      await pg.route('https://itunes.apple.com/**', fakeApple);
      await pg.route(/script\.google\.com/, r => { const u = r.request().url(); r.fulfill(u.includes('club=1') ? { body: JSON.stringify(FAKECLUB), contentType: 'application/json' } : u.includes('map=1') ? { body: JSON.stringify(FAKEMAP), contentType: 'application/json' } : { body: 'ok' }); });
      await pg.goto(`http://localhost:${PORT}/index.html?top`); await pg.evaluate(MEMBER); await pg.reload(); await pg.waitForTimeout(1500);
      await pg.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; })); // check what's folded away too
      await pg.addScriptTag({ content: AXE });
      const v = await pg.evaluate(async () => (await axe.run(document, { resultTypes: ['violations'] })).violations.map(x => `${x.id} (${x.nodes.length})`));
      ok(!v.length, `accessibility, ${scheme} mode: no axe violations`, v.join(', '));
      // album notes with the club's takes and the take form
      const lk = await pg.evaluate(() => { const x = A.find(a => a.w === NEXT[0].w - 1) || A[0]; VOTE[x.t] = 1; openNotes(x.t + '|' + x.a, document.body, null); return x.t; }); await pg.waitForTimeout(700);
      const v2 = await pg.evaluate(async () => (await axe.run(document.getElementById('ndlg'), { resultTypes: ['violations'] })).violations.map(x => `${x.id} (${x.nodes.length})`));
      ok(!v2.length, `accessibility, ${scheme} mode: album notes with takes (${lk})`, v2.join(', '));
      await ctx.close();
    }
  } finally { await b.close(); server.close(); }
  console.log(fails ? `${fails} check${fails > 1 ? 's' : ''} failed` : 'All browser checks passed');
  process.exit(fails ? 1 : 0);
})();
