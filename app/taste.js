// Your taste: reads your private thumbs and stars by decade and genre (genre from Apple Music, cached here)
let GEN = store.get("ac.gen", {});
const GN = {
  "R&B/Soul": "R&B",
  "Hip-Hop/Rap": "hip-hop",
  Rap: "hip-hop",
  Alternative: "alternative",
  Rock: "rock",
  Pop: "pop",
  Electronic: "electronic",
  Dance: "dance",
  "Singer/Songwriter": "singer-songwriter",
  Country: "country",
  Jazz: "jazz",
  Soul: "soul",
  Funk: "funk",
  Blues: "blues",
  Folk: "folk",
  Metal: "metal",
  "Hard Rock": "hard rock",
  Punk: "punk",
  "Indie Rock": "indie rock",
  Reggae: "reggae",
  Soundtrack: "soundtracks",
  Latin: "Latin",
  World: "world music"
};
const gOf = x => {
  const g = GEN[x.am];
  return g ? GN[g] || g.toLowerCase() : null;
};
function tasteRead() {
  const all = [...A, ...NEXT, ...BONUS],
    seen = new Set(),
    R = all.filter(x => x.t in VOTE && !seen.has(x.t) && seen.add(x.t)),
    grp = {};
  const add = (k, lab, lvl, x) => {
    (grp[k] = grp[k] || { lab, lvl, xs: [] }).xs.push(x);
  };
  R.forEach(x => {
    const d = Math.floor(x.y / 10) * 10,
      dl = (d % 100 === 0 ? "2000" : String(d).slice(2)) + "s",
      g = gOf(x);
    add("d" + d, `${x.y < 2000 ? "’" : ""}${x.y < 2000 ? String(d).slice(2) : d}s albums`, 1, x);
    if (g) {
      add("g" + g, g, 2, x);
      add("dg" + d + g, `${x.y < 2000 ? "’" + String(d).slice(2) : d}s ${g}`, 3, x);
    }
    add("a" + x.a, x.a, 4, x);
  });
  const L = [],
    D = [];
  Object.values(grp).forEach(G => {
    const n = G.xs.length,
      v = G.xs.map(x => VOTE[x.t]),
      pos = v.filter(a => a > 0).length,
      neg = v.filter(a => a < 0).length,
      fv = v.filter(a => a === 2).length,
      sc = v.reduce((a, b) => a + b, 0) / n;
    if (G.lvl === 4 && n < 2) return;
    if (n < 2) return;
    if (pos / n >= 0.75 && sc >= 1) L.push({ ...G, n, pos, neg, fv, w: sc + n * 0.15 + G.lvl * 0.35 });
    else if (neg / n >= 0.67) D.push({ ...G, n, pos, neg, fv, w: -sc + n * 0.15 + G.lvl * 0.35 });
  });
  const pick = (arr, k) => {
    arr.sort((a, b) => b.w - a.w);
    const out = [],
      used = new Set();
    for (const G of arr) {
      const sig = G.xs
        .map(x => x.t)
        .sort()
        .join("|");
      if (used.has(sig)) continue;
      if (out.some(o => G.xs.every(x => o.xs.includes(x)))) continue;
      if (out.some(o => o.lvl > G.lvl && o.xs.some(x => G.xs.includes(x)))) continue;
      out.push(G);
      used.add(sig);
      if (out.length === k) break;
    }
    return out;
  };
  return { n: R.length, likes: pick(L, 4), dis: pick(D, 2), fav: R.filter(x => VOTE[x.t] === 2) };
}
// the little decade panel is retired: the Your Taste section (app/genres.js) covers it. tasteRead() still feeds Wrapped.
function tasteBuild() {
  const sec = $("s-taste");
  sec.hidden = true;
  if (sec) return;
  const t = tasteRead();
  const chip = (G, good) =>
    `<li class="${good ? "tsy" : "tsn"}" title="${good ? `${G.pos} of ${G.n} liked${G.fv ? `, ${G.fv} favorite${G.fv > 1 ? "s" : ""}` : ""}` : `${G.neg} of ${G.n} not for you`}">${good ? "♥" : "✕"} ${esc(G.lab)}</li>`;
  const need = Math.max(0, 6 - t.n);
  $("tasteSub").textContent = "";
  H(
    "tasteBody",
    need
      ? `<p class="tnone">Rate ${need} more album${need === 1 ? "" : "s"} to see your taste.</p>`
      : t.likes.length || t.dis.length
        ? `<ul class="tlist">${t.likes
            .slice(0, 3)
            .map(G => chip(G, true))
            .join("")}${t.dis
            .slice(0, 1)
            .map(G => chip(G, false))
            .join("")}</ul>`
        : `<p class="tnone">A bit of everything so far.</p>`
  );
}
window.TB = () => {
  tasteBuild();
  safe("wrapped", () => window.WRB && WRB(false));
  safe("swipe", () => window.RB && RB());
};
tasteBuild();
safe("wrapped", () => window.WRB && WRB(false));
safe("swipe", () => window.RB && RB());
setTimeout(async () => {
  if (LITE) return;
  const ids = [...new Set([...A, ...NEXT, ...BONUS].filter(x => x.am && !(x.am in GEN)).map(x => x.am))];
  for (let i = 0; i < ids.length; i += 50) {
    try {
      const d = await jsonp("https://itunes.apple.com/lookup?id=" + ids.slice(i, i + 50).join(","));
      d.results.forEach(r => r.primaryGenreName && (GEN[r.collectionId] = r.primaryGenreName));
      ids.slice(i, i + 50).forEach(id => id in GEN || (GEN[id] = ""));
    } catch (e) {}
  }
  store.set("ac.gen", GEN);
  TB();
}, 2200);
