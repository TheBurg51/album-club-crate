// Syntax-checks every inline script in index.html (the page is split into several blocks so one
// broken feature can't stop the rest). Run from the repo root: node tools/check.cjs
const fs = require('fs'), vm = require('vm'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const re = /<script(?![^>]*type=)[^>]*>([\s\S]*?)<\/script>/g;
let m, n = 0, bad = 0;
while ((m = re.exec(html))) {
  n++;
  const line = html.slice(0, m.index).split('\n').length;
  try { new vm.Script(m[1], { filename: `index.html script ${n} (line ${line})` }); }
  catch (e) { bad++; console.error(`Script ${n} (starts line ${line}): ${e.message}`); }
}
if (bad) { console.error(`${bad} of ${n} scripts have syntax errors`); process.exit(1); }
console.log(`OK: ${n} scripts parse`);
