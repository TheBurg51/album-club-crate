// Builds preview.png (the image shown when the site link is shared) and sets the link-preview
// text in index.html. It's an evergreen card: no weekly albums, counts or dates, so it never
// goes stale and doesn't need rebuilding each week.
// Run from the repo root only when the design changes:  node tools/preview.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const indexPath = path.join(root, 'index.html');
const font = f => 'file://' + path.join(__dirname, 'fonts', f);
const VERSION = 'e2'; // bump to make chat apps fetch a new image

(async () => {
  // a fixed, decorative grid (same every run): about 1 in 7 squares lit, a few gold
  let seed = 7, cells = '';
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 500; i++) {
    const r = rnd();
    cells += `<i class="${r < 0.13 ? 'h' : r < 0.145 ? 'r' : ''}"></i>`;
  }

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  // open a local file first so the page is allowed to load the file:// fonts
  await page.route(/^https?:/, r => r.abort());
  await page.goto('file://' + path.join(__dirname, 'fonts'));
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:BS;src:url("${font('Fraunces.woff2')}");font-weight:100 900}
@font-face{font-family:IS;src:url("${font('InstrumentSans.woff2')}");font-weight:400 700}
@font-face{font-family:PM;src:url("${font('IBMPlexMono-Medium.woff2')}")}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#f5ede0;color:#2b211a;font-family:IS;display:grid;grid-template-columns:1fr 540px;gap:44px;padding:56px 60px;overflow:hidden}
.ey{font-family:PM;font-size:16px;white-space:nowrap;letter-spacing:.12em;text-transform:uppercase;color:#7a6858}
h1{font-family:BS;font-weight:700;font-size:112px;line-height:.92;letter-spacing:-.02em;margin:16px 0 22px;font-variation-settings:"SOFT" 60}
.tag{font-size:25px;line-height:1.35;color:#4a3b2f;max-width:520px}.tag b{color:#2b211a;font-weight:600}
.facts{display:flex;gap:30px;margin-top:30px}
.facts b{display:block;font-family:BS;font-weight:700;font-size:52px;line-height:1}
.facts span{font-size:18px;color:#7a6858}
.right{position:relative;align-self:center}body>div:first-child{align-self:center}
.g{display:grid;grid-template-columns:repeat(25,1fr);gap:3px;background:#fffaf3;border:1px solid #e6d8c5;border-radius:8px;padding:14px}
.g i{aspect-ratio:1;border-radius:2px;background:#ecdfcc}
.g i.h{background:#c4552a}.g i.r{background:#eeb03b}
.st{position:absolute;right:-22px;top:-40px;width:150px;height:150px;border-radius:50%;background:#eeb03b;display:grid;place-items:center;text-align:center;transform:rotate(9deg);box-shadow:0 3px 0 rgba(0,0,0,.12);font-family:BS;font-weight:700;font-size:40px;line-height:.95}
.st small{display:block;font-family:PM;font-size:13px;letter-spacing:.08em;margin-top:6px}
.foot{margin-top:12px;font-family:PM;font-size:14px;color:#7a6858;display:flex;justify-content:space-between}
</style>
<div>
  <div class="ey">Album of the Week Club · Rolling Stone 500</div>
  <h1>The Crate</h1>
  <p class="tag">Two albums a week from Rolling Stone’s 500 Greatest. <b>Jump in anytime. No catching up needed.</b></p>
  <div class="facts">
    <div><b>2</b><span>albums a week</span></div>
    <div><b>~50</b><span>minutes each</span></div>
    <div><b>0</b><span>homework</span></div>
  </div>
</div>
<div class="right">
  <div class="g">${cells}</div>
  <div class="foot"><span>#1</span><span>Start with this week’s two</span><span>#500</span></div>
  <div class="st"><div>Spin<br>it<small>EVERY SUNDAY</small></div></div>
</div>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(root, 'preview.png') });
  await browser.close();

  const desc = "Two albums a week from Rolling Stone's 500 Greatest Albums, with friends. Jump in with this week's two. No catching up needed.";
  const attr = desc.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  let html = fs.readFileSync(indexPath, 'utf8');
  html = html
    .replace(/(<meta name="description" content=")[^"]*(">)/, `$1${attr}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(">)/, `$1${attr}$2`)
    .replace(/(<meta property="og:image:alt" content=")[^"]*(">)/, `$1The Crate: the Album of the Week Club. Two albums a week, jump in anytime$2`)
    .replace(/(preview\.png\?v=)[A-Za-z0-9]+/g, `$1${VERSION}`);
  fs.writeFileSync(indexPath, html);
  console.log(`preview.png written · ${desc}`);
})();
