// Where the Music Comes From: where the artists behind the club's albums are from (notes.json "o", placed with
// places.json, drawn on world-map.json: an Equal Earth projection made with d3-geo from world-atlas).
// World view: one bubble per continent, sized by how many albums come from it; tap one to zoom to that continent.
// Continent views: a dot per state/province or country; tap a dot to list its albums, and tap an album
// to open its notes. Tapping a chip in the list under the map does the same. The list counts by country (World), state/province (North America, Oceania) or
// country with England and Scotland apart (Europe). "Every place" lists every hometown as buttons for keyboard users.
safe("artist map", () => {
  const S = $("s-wmap");
  if (!S) return;
  const A1 = 1.340264,
    A2 = -0.081106,
    A3 = 0.000893,
    A4 = 0.003796,
    M = Math.sqrt(3) / 2,
    R = Math.PI / 180;
  const proj = (m, lng, lat) => {
    const l = Math.asin(M * Math.sin(lat * R)),
      l2 = l * l,
      l6 = l2 * l2 * l2;
    return [
      (m.k * lng * R * Math.cos(l)) / (M * (A1 + 3 * A2 * l2 + l6 * (7 * A3 + 9 * A4 * l2))) + m.dx,
      m.dy - m.k * l * (A1 + A2 * l2 + l6 * (A3 + A4 * l2))
    ];
  };
  // continents: name, where its World bubble sits [lng, lat], its zoomed window [west, south, east, north], what the list counts
  const CONT = [
    ["North America", [-100, 44], [-128, 14, -60, 56], "By state and province"],
    ["South America", [-60, -15], [-82, -56, -34, 13], "By country"],
    ["Europe", [12, 51], [-25, 35, 30, 67], "By country"],
    ["Africa", [20, 4], [-20, -36, 52, 38], "By country"],
    ["Asia", [95, 36], [60, -10, 150, 56], "By country"],
    ["Oceania", [140, -25], [112, -47, 179, -9], "By state"]
  ];
  const BYC = {
    "United States": 0,
    Canada: 0,
    Mexico: 0,
    Jamaica: 0,
    Cuba: 0,
    "Puerto Rico": 0,
    Brazil: 1,
    Argentina: 1,
    Colombia: 1,
    Chile: 1,
    Peru: 1,
    Venezuela: 1,
    "United Kingdom": 2,
    Ireland: 2,
    France: 2,
    Germany: 2,
    Iceland: 2,
    Sweden: 2,
    Norway: 2,
    Denmark: 2,
    Finland: 2,
    Netherlands: 2,
    Belgium: 2,
    Spain: 2,
    Portugal: 2,
    Italy: 2,
    Switzerland: 2,
    Austria: 2,
    Poland: 2,
    Russia: 2,
    Nigeria: 3,
    Ghana: 3,
    "South Africa": 3,
    Mali: 3,
    Senegal: 3,
    Ethiopia: 3,
    Kenya: 3,
    Egypt: 3,
    Japan: 4,
    "South Korea": 4,
    China: 4,
    India: 4,
    Australia: 5,
    "New Zealand": 5
  };
  // countries not in the table fall back to a rough guess from where the point is ([lat, lng])
  const contOf = (c, ll) => {
    if (c in BYC) return BYC[c];
    const [la, lo] = ll;
    return lo < -30
      ? la > 13
        ? 0
        : 1
      : lo > 110 && la < 0
        ? 5
        : lo > 60 || (lo > 40 && la > 12)
          ? 4
          : la < 35 && lo > -20 && lo < 52
            ? 3
            : 2;
  };
  const go = async () => {
    const [N, P, m] = await Promise.all(
      ["notes.json", "places.json", "world-map.json"].map(u => fetch(u).then(r => r.json()))
    );
    // albums heard so far (this week's join next Sunday), so the count matches "albums heard" in the numbers above
    const al = A.filter((x, i, a) => a.findIndex(y => y.t === x.t && y.a === x.a) === i);
    const pts = [],
      hits = [];
    let n = 0;
    al.forEach(x => {
      const o = N[x.t + "|" + x.a] && N[x.t + "|" + x.a].o,
        p = o && P[o];
      if (!p) return;
      n++;
      hits.push(p.ll.map((ll, j) => ({ c: p.c, r: (p.r && p.r[j]) || p.c, k: contOf(p.c, ll) })));
      p.ll.forEach((ll, j) => {
        let f = pts.find(z => z.o === o && z.j === j);
        if (!f)
          pts.push(
            (f = {
              o,
              j,
              n: 0,
              al: [],
              c: p.c,
              r: (p.r && p.r[j]) || p.c,
              k: contOf(p.c, ll),
              p: proj(m, ll[1], ll[0])
            })
          );
        f.n++;
        f.al.push(x);
      });
    });
    if (!n) return;
    // a point's own name: "Oxnard, California, and Long Island, New York" is two points, each named for its half
    pts.forEach(x => {
      const parts = x.o.split(/, and /);
      x.name = (parts[x.j] || parts[0]).trim();
    });
    pts.sort((p, q) => q.n - p.n || (p.name < q.name ? -1 : 1));
    const used = CONT.map((c, i) => i).filter(i => pts.some(x => x.k === i));
    const keyOf = (v, h) =>
      v < 0
        ? h.c
        : h.k === v && (v === 0 || v === 5 ? h.r : v === 2 ? (h.c === "United Kingdom" ? h.r : h.c) : h.c);
    const tally = v => {
      const by = new Map();
      hits.forEach(hs =>
        new Set(hs.map(h => keyOf(v, h)).filter(Boolean)).forEach(k => by.set(k, (by.get(k) || 0) + 1))
      );
      return [...by].sort((p, q) => q[1] - p[1] || (p[0] < q[0] ? -1 : 1));
    };
    const cs = tally(-1);
    $("wmapE").textContent = `${n} albums from ${cs.length} countr${cs.length === 1 ? "y" : "ies"}`;
    // long lists (North America has 20+ states) show the top 8 with a button for the rest, so switching views doesn't jump the page
    const list = (v, all) => {
      const t = tally(v),
        cut = all || t.length <= 10 ? t.length : 8;
      $("wmapLH").textContent = v < 0 ? "By country" : CONT[v][3];
      $("wmapL").innerHTML =
        t
          .slice(0, cut)
          .map(
            ([c, k]) =>
              `<li><button type="button" aria-pressed="false" data-key="${esc(c)}"><b>${k}</b> ${esc(c)}</button></li>`
          )
          .join("") +
        (cut < t.length
          ? `<li class="wmm"><button type="button" class="wlink" data-all="${v}">+ ${t.length - cut} more</button></li>`
          : "");
    };
    $("wmapL").onclick = e => {
      const b = e.target.closest("[data-all]");
      if (b) {
        list(+b.dataset.all, true);
        $("wmapL").children[8]?.querySelector("button")?.focus();
        return;
      }
      // a chip shows the same album list as tapping its dot (on the World view: every album from that country)
      const c = e.target.closest("[data-key]");
      if (!c) return;
      const key = c.dataset.key,
        ms = pts.filter(x => keyOf(view, x) === key);
      if (!ms.length) return;
      Q("#wmapL [data-key]").forEach(x => x.setAttribute("aria-pressed", String(x === c)));
      Q("#wmapV .wmb").forEach((g, j) => g.classList.toggle("on", view >= 0 && cl[j] && cl[j].name === key));
      show(key, ms);
      $("wmapD").scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    $("wmapT").innerHTML = [-1, ...used]
      .map(
        v =>
          `<button type="button" aria-pressed="${v < 0}" data-v="${v}">${v < 0 ? "World" : CONT[v][0]}</button>`
      )
      .join("");
    $("wmapP").innerHTML =
      `<summary>Every place (${pts.length})</summary><ul>${pts.map((x, i) => `<li><button type="button" class="wlink" data-p="${i}"><b>${x.n}</b> ${esc(x.name)}</button></li>`).join("")}</ul>`;
    const D = $("wmapD");
    let view = -1,
      cl = [];
    const hint = () => {
      D.innerHTML = `<p class="wmc">${view < 0 ? "Tap a continent to zoom in." : "Tap a dot to see its albums."}</p>`;
    };
    // the album list for a dot, a chip or a place from Every place. It's grouped by city whenever the title isn't the city itself
    // (biggest first). Long lists (53 from the United States) show 12 albums and a button for the rest.
    // group by city unless the list is already a single city (a place picked from Every place), so a state with one city still names it
    const show = (name, ps, all) => {
      const multi = ps.length > 1 || ps[0].name.split(",")[0] !== name.split(",")[0],
        uniq = new Set(ps.flatMap(x => x.al)),
        k = uniq.size;
      const row = a =>
        `<li><button type="button" class="wma" data-n="${esc(a.t + "|" + a.a)}"><b>${esc(a.t)}</b> <span>${esc(a.a)}</span></button></li>`;
      let left = all || k <= 15 ? 1e9 : 12,
        body = "";
      if (!multi) body = `<ul>${[...uniq].slice(0, left).map(row).join("")}</ul>`;
      else {
        const gs = [];
        ps.forEach(x => {
          const city = x.name.split(",")[0];
          let g = gs.find(g => g.city === city);
          if (!g) gs.push((g = { city, al: [] }));
          x.al.forEach(a => g.al.includes(a) || g.al.push(a));
        });
        gs.sort((p, q) => q.al.length - p.al.length || (p.city < q.city ? -1 : 1));
        body = gs
          .map(g => {
            if (left <= 0) return "";
            const show = g.al.slice(0, left);
            left -= show.length;
            return `<section class="wmg"><h4>${esc(g.city)} <span>${g.al.length}</span></h4><ul>${show.map(row).join("")}</ul></section>`;
          })
          .join("");
      }
      D.innerHTML = `<div class="wmd"><h3>${esc(name)} <span>${k} album${k === 1 ? "" : "s"}</span></h3>${body}${!all && k > 15 ? `<button type="button" class="wlink wmore">Show all ${k}</button>` : ""}</div>`;
      const mb = D.querySelector(".wmore");
      if (mb)
        mb.onclick = () => {
          const n = D.querySelectorAll(".wma").length;
          show(name, ps, true);
          D.querySelectorAll(".wma")[n]?.focus();
        };
    };
    D.onclick = e => {
      const b = e.target.closest(".wma");
      if (b && window.openNotes) openNotes(b.dataset.n, b, null);
    };
    const draw = v => {
      view = v;
      let box = [0, 0, m.w, m.h];
      if (v >= 0) {
        const bb = CONT[v][2],
          a = proj(m, bb[0], bb[3]),
          b = proj(m, bb[2], bb[1]),
          c = proj(m, bb[0], bb[1]),
          d = proj(m, bb[2], bb[3]);
        const x0 = Math.min(a[0], c[0]),
          x1 = Math.max(b[0], d[0]),
          y0 = Math.min(a[1], d[1]),
          y1 = Math.max(b[1], c[1]);
        let w = x1 - x0,
          h = y1 - y0;
        const ar = m.w / m.h;
        if (w / h < ar) {
          const nw = h * ar;
          box = [x0 - (nw - w) / 2, y0, nw, h];
        } else {
          const nh = w / ar;
          box = [x0, y0 - (nh - h) / 2, w, nh];
        }
      }
      const z = m.w / box[2],
        f = x => x.toFixed(2),
        hit = (14 * box[2]) / Math.max(200, $("wmapV").clientWidth || 340); // every bubble is at least ~24px to tap
      // count albums, not places, so an act with two hometowns on one continent (Madvillain) counts once
      if (v < 0) {
        cl = used.map(i => {
          const k = hits.filter(hs => hs.some(h => h.k === i)).length;
          return { cont: i, name: CONT[i][0], n: k, p: proj(m, ...CONT[i][1]), r: 13 + 7.5 * Math.sqrt(k) };
        });
      } else {
        // one dot per state/province (North America, Oceania) or country (elsewhere; England and Scotland apart),
        // placed at the average of its places, so a busy region like the Northeast stays readable
        const by = new Map();
        pts
          .filter(x => x.k === v)
          .forEach(x => {
            const key = keyOf(v, x);
            (by.get(key) || by.set(key, []).get(key)).push(x);
          });
        cl = [...by].map(([name, ms]) => {
          const n = ms.reduce((a, x) => a + x.n, 0),
            p = [ms.reduce((a, x) => a + x.p[0] * x.n, 0) / n, ms.reduce((a, x) => a + x.p[1] * x.n, 0) / n];
          return { name, n, m: ms.sort((p, q) => q.n - p.n), p, r: (5 + 3.4 * Math.sqrt(n)) / Math.sqrt(z) };
        });
        cl.sort((p, q) => q.r - p.r);
        for (let it = 0; it < 60; it++) {
          let mv = false;
          for (let i = 0; i < cl.length; i++)
            for (let j = i + 1; j < cl.length; j++) {
              const a = cl[i],
                b = cl[j],
                dx = b.p[0] - a.p[0],
                dy = b.p[1] - a.p[1],
                d = Math.hypot(dx, dy) || 1,
                need = a.r + b.r + 2 / z;
              if (d < need) {
                const k = (need - d) / d / 2;
                a.p = [a.p[0] - dx * k, a.p[1] - dy * k];
                b.p = [b.p[0] + dx * k, b.p[1] + dy * k];
                mv = true;
              }
            }
          if (!mv) break;
        }
      }
      const lbl =
        v < 0
          ? `World map with ${cl.map(c => `${c.name}, ${c.n}`).join("; ")} albums`
          : `Map of ${CONT[v][0]}: ${tally(v)
              .map(([c, k]) => `${c}, ${k}`)
              .join("; ")}`;
      $("wmapV").innerHTML =
        `<svg viewBox="${box.map(f).join(" ")}" role="img" aria-label="${esc(lbl + ".")}"><path class="mpl" d="${m.land}"/><path class="mpi wmi" d="${m.inner}"/>${cl.map((c, i) => `<g class="mpb wmb${v < 0 ? " wmk" : ""}" data-i="${i}"><circle class="wmh" cx="${f(c.p[0])}" cy="${f(c.p[1])}" r="${f(Math.max(c.r, hit))}"/><circle cx="${f(c.p[0])}" cy="${f(c.p[1])}" r="${f(c.r)}"><title>${esc(c.name)}: ${c.n}</title></circle>${c.r * Math.sqrt(z) >= 9 ? `<text x="${f(c.p[0])}" y="${f(c.p[1])}" font-size="${f(c.r * 0.95 + 3 / Math.sqrt(z))}">${c.n}</text>` : ""}${v < 0 ? `<text class="wmn" x="${f(c.p[0])}" y="${f(c.p[1] + c.r + 3)}" font-size="${f(hit * 0.95)}">${esc(c.name)}</text>` : ""}</g>`).join("")}</svg>`;
      Q("#wmapT button").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.v === v)));
      list(v);
      hint();
    };
    draw(-1);
    $("wmapT").onclick = e => {
      const b = e.target.closest("button");
      if (b) draw(+b.dataset.v);
    };
    $("wmapV").onclick = e => {
      const g = e.target.closest(".wmb");
      if (!g) return;
      const c = cl[+g.dataset.i];
      if (view < 0) {
        draw(c.cont);
        return;
      }
      Q("#wmapV .wmb.on").forEach(x => x.classList.remove("on"));
      g.classList.add("on");
      Q("#wmapL [data-key]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.key === c.name)));
      show(c.name, c.m);
    };
    $("wmapP").onclick = e => {
      const b = e.target.closest("[data-p]");
      if (!b) return;
      const x = pts[+b.dataset.p];
      if (view !== x.k) draw(x.k);
      const i = cl.findIndex(c => c.m.includes(x));
      Q("#wmapV .wmb").forEach((g, j) => g.classList.toggle("on", j === i));
      show(x.name, [x]);
      D.querySelector(".wma")?.focus();
    };
    S.hidden = false;
  };
  const near = $("nums") || document.body,
    io = window.IntersectionObserver
      ? new IntersectionObserver(
          es => {
            if (es.some(e => e.isIntersecting)) {
              io.disconnect();
              go().catch(() => {});
            }
          },
          { rootMargin: "900px" }
        )
      : null;
  io ? io.observe(near) : go().catch(() => {});
});
