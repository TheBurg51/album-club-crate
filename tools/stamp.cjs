// Stamps each app/ file link in index.html with a short hash of the file (app/core.js?v=1a2b3c4d), so phones
// keep the code and styles until they actually change. Run from the repo root after editing anything in app/:
//   node tools/stamp.cjs
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..'), indexPath = path.join(root, 'index.html');
const hash = f => crypto.createHash('sha1').update(fs.readFileSync(path.join(root, f))).digest('hex').slice(0, 8);
let html = fs.readFileSync(indexPath, 'utf8'), n = 0;
html = html.replace(/(["'])(app\/[\w.-]+\.(?:js|css))\?v=[\w]*\1/g, (m, q, f) => { n++; return `${q}${f}?v=${hash(f)}${q}`; });
fs.writeFileSync(indexPath, html);
console.log(`Stamped ${n} app files`);
