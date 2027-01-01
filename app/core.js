// safe(): runs one feature; if it breaks, it logs and the rest of the page carries on
const safe = (n, f) => {
  try {
    return f();
  } catch (e) {
    console.error("[crate] " + n + " failed", e);
    window.crateOops && crateOops();
  }
};
// data saver on (Android Chrome): skip optional background lookups (track lengths, genres) and decorations
const LITE = !!(navigator.connection && navigator.connection.saveData);
LITE && document.documentElement.classList.add("lite");
// private likes and dislikes: kept in this browser only, never shown to anyone else
let VOTE = (() => {
  try {
    return JSON.parse(localStorage.getItem("ac.vote")) || {};
  } catch (e) {
    return {};
  }
})();
const TH =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10v11H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0 3.6-7.2A1.6 1.6 0 0 1 15.6 4L15 9h4.6a2 2 0 0 1 2 2.3l-1.3 8a2 2 0 0 1-2 1.7H9z"/></svg>';
const TS =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z"/></svg>';
const TM =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 15h7M9.2 9.6h.01M14.8 9.6h.01"/></svg>';
// a rating, or null if not rated (0 is a real rating: "It was fine")
const vOf = t => (t in VOTE ? VOTE[t] : null);
function vt(x) {
  const v = vOf(x.t),
    t = x.t.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  return `<span class="vt" data-t="${t}"><button type="button" data-v="-1" aria-pressed="${v === -1}" title="Not for me" aria-label="Not for me: ${t}">${TH}</button><button type="button" data-v="0" aria-pressed="${v === 0}" title="It was fine" aria-label="It was fine: ${t}">${TM}</button><button type="button" data-v="1" aria-pressed="${v === 1}" title="Liked it" aria-label="Liked ${t}">${TH}</button><button type="button" data-v="2" aria-pressed="${v === 2}" title="Favorite" aria-label="Favorite: ${t}">${TS}</button></span>`;
}
const $ = id => document.getElementById(id);
const NOTES = [
  {
    v: "3.8",
    d: "Dec 29, 2026",
    items: [
      "New in Stats: Your Taste. Your ratings show which genres, eras and sub-genres you lean toward, plus what grabs you in the lyrics, production, vocals and feel.",
      "Tap any tag to see the albums behind it, and check Try Next for club albums you’re likely to love.",
      "Flip to The Club to see the whole group’s taste.",
      "Your Wrapped now sums up your taste in one line.",
      "Pick one for me can stick to Rolling Stone list albums, or include Show & Tell and bonus albums."
    ]
  },
  {
    v: "3.7",
    d: "Dec 25, 2026",
    items: [
      "New here? Tap Start with this week and jump right in. No catching up needed.",
      "The catch-up list is now your Back Catalog. If you started this week, it stays tucked away until you want it.",
      "New Here? Start With These shows the club’s five favorites so far.",
      "This Week’s cards show how long each album runs.",
      "New Year’s week has a live countdown to midnight, down to the second.",
      "Heard some of the list on your own? Tick them in All 500, mark a run of ranks or paste your list. They count when the club gets there."
    ]
  }
];
// escapes quotes too: esc() also fills attributes (data-k, titles), and an artist like Missy "Misdemeanor" Elliott cut them short
const esc = s =>
    String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"),
  Q = s => document.querySelectorAll(s),
  H = (i, h) => ($(i).innerHTML = h),
  LF = a => new Intl.ListFormat("en").format(a),
  MY = { month: "long", year: "numeric" },
  N = A.length;
const lastWeek = Math.max(...A.map(x => x.w)),
  L = A.filter(x => !x.off),
  snt = A.filter(x => x.st),
  weeks = new Set(A.filter(x => x.w).map(x => x.w)).size;
// Show & Tell rotation: built into the page, swapped for the copy last fetched from the Rotation tab of Nathan's sheet
// (see sync.js). The sheet list is used only if it still has whoever is up next, so the schedule can't jump.
const RNM = { "George Price": "George P", "Bryan Bland": "Bryan B", "Eric Sanford": "Eric S" },
  RD = (() => {
    const d = JSON.parse($("rotData").textContent);
    try {
      const c = JSON.parse(localStorage.getItem("ac.rot"));
      if (c && Array.isArray(c.rot)) c.rot = c.rot.map(n => RNM[n] || n);
      const k = c && Array.isArray(c.rot) ? c.rot.indexOf(d.rot[d.next]) : -1;
      if (k >= 0 && c.rot.length > 1) {
        d.rot = c.rot;
        d.next = k;
      }
    } catch (e) {}
    return d;
  })(),
  // renamed rotation members (old → new), so a saved "Find my turn" name still matches
  RENAMED = (() => {
    try {
      const me = JSON.parse(localStorage.getItem("ac.me"));
      if (RNM[me]) localStorage.setItem("ac.me", JSON.stringify(RNM[me]));
    } catch (e) {}
    return RNM;
  })(),
  ROT = RD.rot,
  NI = RD.next,
  ORG = RD.jan || null,
  ORGM = (RD.orgMonths || [1]).map(n => n - 1),
  // nth Monday of a month; Show & Tell is the week of the 1st Monday (since Dec 2026 that week starts the Sunday before, and fmtD shows the Sunday), and from twiceFrom ("YYYY-MM") also the 3rd Monday
  nthMon = (y, m, n) => {
    const d = new Date(y, m, 1);
    d.setDate(1 + ((8 - d.getDay()) % 7) + 7 * (n - 1));
    return d;
  },
  [twY, twM] = (RD.twiceFrom || "9999-12").split("-").map(Number),
  twice = (y, m) => y > twY || (y === twY && m + 1 >= twM),
  STD = (() => {
    if (RD.nextDate) return new Date(RD.nextDate + "T00:00");
    const [y, m] = RD.nextMonth.split("-").map(Number);
    return nthMon(y, m - 1, 1);
  })(),
  // Show & Tell schedule: walk the Show & Tell Mondays from the next one. The 1st Monday of each month in orgMonths (1-12; January and June) goes to the organizer (jan);
  // every other slot goes to the next person in the rotation, skipping the organizer.
  mkSch = N => {
    const o = [];
    let k = NI,
      y = STD.getFullYear(),
      m = STD.getMonth(),
      g = 0;
    while (o.length < N && g++ < N * 2) {
      for (const n of twice(y, m) ? [1, 3] : [1]) {
        const d = nthMon(y, m, n);
        if (d < STD || o.length >= N) continue;
        if (ORG && ORGM.includes(m) && n === 1) {
          o.push({ p: ORG, d });
          continue;
        }
        k %= ROT.length;
        if (ROT[k] === ORG) {
          k = (k + 1) % ROT.length;
        }
        o.push({ p: ROT[k], d });
        k++;
      }
      if (++m > 11) {
        m = 0;
        y++;
      }
    }
    return o;
  },
  SCH = mkSch(24),
  when = p => SCH.find(x => x.p === p),
  NOWP = SCH.length ? SCH[0].p : ROT[NI],
  fmtD = (d, yr) =>
    (d >= new Date(2026, 11, 6) && d.getDay() === 1
      ? new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1)
      : d
    ).toLocaleDateString(
      "en-US",
      yr ? { month: "short", day: "numeric", year: "numeric" } : { month: "short", day: "numeric" }
    );
$("sntWhen").textContent = "Show & Tell · up next · " + fmtD(SCH[0] ? SCH[0].d : STD, true);
$("sntH").textContent = NOWP + "\u2019s Pick";
const SCHV = (() => {
  const f = SCH[0];
  if (!f || f.d.getDate() <= 7 || !twice(f.d.getFullYear(), f.d.getMonth())) return SCH.map(x => ({ ...x }));
  const y = f.d.getFullYear(),
    m = f.d.getMonth();
  let k = (NI - 1 + ROT.length) % ROT.length;
  if (ROT[k] === ORG) k = (k - 1 + ROT.length) % ROT.length;
  return [{ p: ORG && ORGM.includes(m) ? ORG : ROT[k], d: nthMon(y, m, 1), past: 1 }, ...SCH.slice(0, 23)];
})();
H(
  "rot",
  SCHV.map(({ p, d, past }, i) =>
    past
      ? `<li class="done"><span class="when">${fmtD(d, true)}</span><span class="who">${esc(p)}</span></li>`
      : `<li class="${SCHV[0].past ? (i === 1 ? "now" : "") : i ? "" : "now"}"><span class="when">${(SCHV[0].past ? i === 1 : i === 0) ? "Up next · " + fmtD(d, true) : fmtD(d, d.getMonth() === 0 && d.getDate() <= 7)}</span><span class="who">${esc(p)}${p === ORG ? " <small>organizer</small>" : ""}</span></li>`
  ).join("")
);
const ranked = L.filter(x => x.r),
  wkStart = w => new Date(2026, 4, 7 * w - (w >= 32 ? 4 : 3)),
  FIN = (() => {
    let left = 500 - L.length,
      w = NEXT[0].w;
    left -= NEXT.filter(x => !x.off).length;
    while (left > 0) {
      w++;
      const w0 = wkStart(w),
        ws = new Date(w0.getFullYear(), w0.getMonth(), w0.getDate() + (w0.getDay() === 0 ? 1 : 0)),
        dt = ws.getDate();
      left -= dt <= 7 || (dt >= 15 && dt <= 21 && twice(ws.getFullYear(), ws.getMonth())) ? 1 : 2;
    }
    return w;
  })(),
  fD = wkStart(FIN);
const byR = new Map(ranked.map(x => [x.r, x])),
  nR = new Map([...NEXT, ...BONUS].map(x => [x.r, x])),
  cellOf = new Map(),
  el = t => document.createElement(t);
let ART = {},
  SRC = {},
  REL = {};
try {
  ART = JSON.parse(localStorage.getItem("ac.art2")) || {};
  SRC = JSON.parse(localStorage.getItem("ac.src")) || {};
  REL = JSON.parse(localStorage.getItem("ac.rel")) || {};
} catch (e) {}
const pinOf = x => PIN[x.am] || (!x.am && PIN[x.t + "|" + x.a]) || "";
const key = x => x.t + "|" + x.a + "|" + (x.am || ""),
  btn = (c, s, o, k) => {
    const b = el("button");
    b.type = "button";
    b.className = c;
    if (k) b.dataset.k = k;
    s
      ? (b.setAttribute("aria-label", s),
        (b.onclick =
          b.onmouseenter =
          b.onfocus =
            () => {
              o.textContent = s;
              const u = k && ART[k];
              u && o.insertAdjacentHTML("afterbegin", `<img src="${u}" alt="">`);
            }))
      : ((b.tabIndex = -1), b.setAttribute("aria-hidden", "true"));
    return b;
  };
for (let i = 1; i <= 500; i++) {
  const x = byR.get(i),
    n = nR.get(i),
    b = btn(
      "cell" + (x ? " on" + (x.w == lastWeek ? " recent" : "") : n ? " next" : ""),
      x
        ? `#${i} · ${x.t} — ${x.a} (${x.y}) · ${x.w ? "week " + x.w : "warm-up"}`
        : n && `#${i} · ${n.t} — ${n.a} (${n.y}) · up next`,
      $("readout"),
      x ? key(x) : n && key(n)
    );
  x && cellOf.set(x.t, b);
  $("crate").append(b);
}
const top10 = ranked.filter(x => x.r <= 10).length,
  cnt = {},
  yc = {},
  groups = {};
A.forEach(x => {
  cnt[x.a] = (cnt[x.a] || 0) + 1;
  yc[x.y] = (yc[x.y] || 0) + 1;
  (groups[x.w] = groups[x.w] || []).push(x);
});
for (let dc = 1960; dc < 2030; dc += 10) {
  const c = el("div");
  c.className = "dcol";
  c.innerHTML = `<div class="dd"></div><span>${String(dc).slice(2)}s</span>`;
  A.filter(x => x.y >= dc && x.y < dc + 10)
    .sort((a, b) => a.y - b.y)
    .forEach(x => {
      const s = `${x.y} · ${x.t} — ${x.a}`,
        d = btn("d" + (x.off ? " off" : ""), s, $("tlRead"));
      d.title = s;
      d.dataset.i = A.indexOf(x);
      c.firstChild.append(d);
    });
  $("tld").append(c);
}
for (let y = 1960; y < 2030; y++) {
  const c = el("div");
  c.className = "yc";
  A.filter(x => x.y == y).forEach(x => {
    const s = `${x.y} · ${x.t} — ${x.a}`,
      d = btn("d" + (x.off ? " off" : ""), s, $("tlRead"));
    d.title = s;
    d.dataset.i = A.indexOf(x);
    c.append(d);
  });
  $("tl").append(c);
}
const deep = ranked.reduce((m, x) => (x.r > m.r ? x : m)),
  nw = A.reduce((m, x) => (x.y > m.y ? x : m)),
  tY = Object.keys(yc).reduce((m, y) => (yc[y] > yc[m] ? y : m)),
  yA = A.filter(x => x.y == tY);
H(
  "supers",
  [
    ["Deepest cut", deep.t, `#${deep.r} is the furthest down the list we've gone.`],
    [
      "Top-10 tally",
      top10 + " of 10",
      "What's Going On, Blue, Songs in the Key of Life, Rumours and Miseducation."
    ],
    [
      "Repeat artists",
      LF(Object.keys(cnt).filter(a => cnt[a] > 1)),
      "Artists we've heard more than one album from."
    ],
    ["Most common year", tY, `${yA.length} albums: ${yA.map(x => x.a).join(", ")}.`],
    [
      "Newest album",
      `${nw.t} (${nw.y})`,
      nw.off
        ? (() => {
            const nl = A.filter(x => !x.off).reduce((m, x) => (!m || x.y > m.y ? x : m), null);
            return nl
              ? `Not on the list. Newest from the list so far: ${nl.t} (${nl.y}).`
              : "Not on the list.";
          })()
        : "Straight off the list."
    ],
    ["Show & Tell picks", snt.length + " so far", "Picked by " + LF(snt.map(x => x.st)) + "."]
  ]
    .map(
      ([k, t, d]) =>
        `<div class="sup"><span class="k">${k}</span><span class="t">${esc(t)}</span><span class="d">${esc(d)}</span></div>`
    )
    .join("")
);
const tag = x =>
    x.st
      ? `<span class="st">${x.st}\u2019s pick</span>`
      : x.hol
        ? `<span class="st hl">${{ Thanksgiving: "\u{1F983}", Christmas: "\u{1F384}" }[x.hol] || "\u{1F381}"} ${esc(x.hol)} bonus</span>`
        : "",
  alb = x =>
    `<div class="alb"><i class="cv" data-k="${esc(key(x))}"></i><div class="ta"><a class="tt" data-q="${esc(x.t + " " + x.a)}" data-am="${x.am || ""}" target="_blank" rel="noopener">${esc(x.t)}</a><span class="ar">${esc(x.a)}${x.st || x.hol ? tag(x) : x.off ? '<span class="ol">Off-list</span>' : ""}</span></div><span class="yr">${x.y}</span><span class="rk${x.r ? "" : " dim"}">${x.r ? "#" + x.r : "—"}</span></div>`,
  wk = (c, n, s, a) =>
    `<div class="wk${c}"><div class="n">${n}<small>${s}</small></div><div class="albums">${a.map(alb).join("")}</div></div>`;
{
  const la = x => {
      const q = `data-q="${esc(x.t + " " + x.a)}" data-am="${x.am || ""}" target="_blank" rel="noopener"`;
      return `<div class="la" data-n="${esc(x.t + "|" + x.a)}"><a class="tt lac" ${q} tabindex="-1" aria-hidden="true"><i class="cv" data-k="${esc(key(x))}"></i></a><div class="lat"><a class="tt ttl" ${q}>${esc(x.t)}</a><span class="ar">${esc(x.a)}</span><span class="lmt">${x.y}${x.r ? ` · <b>#${x.r}</b> on the list` : x.st ? ` · <b>${esc(x.st)}’s pick</b>` : " · off the list"}</span>${x.hol ? tag(x) : ""}</div>${vt(x)}<span class="lgo" aria-hidden="true"><i class="g1">${TH}</i><i class="g0">${TH}</i><i class="gm">${TM}</i><i class="g2">${TS}</i><svg class="chev" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></span></div>`;
    },
    fmt = d => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  let lastM = "",
    h = "";
  Object.keys(groups)
    .sort((a, b) => b - a)
    .forEach((w, i) => {
      w = +w;
      const st = wkStart(w),
        m = w ? st.toLocaleDateString("en-US", { month: "long", year: "numeric" }) : "April 2026",
        old = i > 3 ? " old" : "",
        sw = groups[w].some(x => x.st);
      if (m !== lastM) {
        h += `<div class="lm${old}"><span>${m}</span></div>`;
        lastM = m;
      }
      const end = w ? wkStart(w + 1) : new Date(st);
      end.setDate(end.getDate() - 1);
      h += `<article class="lwk${old}${sw ? " lsw" : ""}"><header class="lwh"><b>${w ? "Week " + w : "Warm-up"}</b><span>${w ? fmt(st) + "–" + (end.getMonth() === st.getMonth() ? end.getDate() : fmt(end)) : "before Week 1"}</span>${sw ? '<em class="swt">Show &amp; Tell</em>' : ""}</header><div class="lwa">${groups[w].map(la).join("")}</div></article>`;
    });
  H("log", h);
}
{
  const n = Object.keys(groups).length,
    lb = $("logMore");
  lb.hidden = n <= 4;
  lb.textContent = `Show all ${n} weeks`;
  lb.onclick = () => {
    const all = $("log").classList.toggle("all");
    lb.textContent = all ? "Show fewer weeks" : `Show all ${n} weeks`;
    lb.setAttribute("aria-expanded", all);
    all || $("s-log").scrollIntoView();
  };
}
$("twWhen").textContent =
  `Week ${NEXT[0].w} · from ${wkStart(NEXT[0].w).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
const twCard = x => {
  const q = `data-q="${esc(x.t + " " + x.a)}" data-am="${x.am || ""}" target="_blank" rel="noopener"`;
  return `<div class="twc" data-n="${esc(x.t + "|" + x.a)}"><a class="tt cvl" ${q} aria-hidden="true" tabindex="-1"><i class="cv" data-k="${esc(key(x))}"></i></a><div class="tx"><a class="tt ttl" ${q}>${esc(x.t)}</a><span class="ar">${esc(x.a)}</span><span class="mt"><span>${x.y}</span>${(() => {
    const m = x.am && (LEN[x.am] || store.get("ac.dur", {})[x.am]);
    return m ? `<span class="len">${m} min</span>` : "";
  })()}${x.r ? `<b>#${x.r} on the list</b>` : x.off ? (x.st ? tag(x) : "<span>Off the list</span>") : ""}</span><span class="twv"><a class="tt go" ${q}>Listen \u2197</a>${vt(x)}</span></div></div>`;
};
H("tw", NEXT.map(twCard).join(""));
H(
  "twb",
  BONUS.length
    ? `<p class="twbh"><b>${tag(BONUS[0])}</b> One extra for the holiday, on top of this week's two.</p><div class="tw">${BONUS.map(twCard).join("")}</div>`
    : ""
);
H(
  "notes",
  NOTES.map((n, i) => {
    const r = `<div class="rel"><div class="v"><b>v${n.v}</b>${n.d}</div><ul>${n.items.map(i => `<li>${esc(i)}</li>`).join("")}</ul></div>`;
    return i ? `<details class="relx"><summary>Earlier: v${n.v} \u00b7 ${n.d}</summary>${r}</details>` : r;
  }).join("")
);
const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v === null ? d : JSON.parse(v);
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {
      window.crateNoSave && crateNoSave();
    }
  }
};
const SVC = { spotify: "Spotify", apple: "Apple", tidal: "TIDAL", ytm: "YouTube", amz: "Amazon" },
  SVL = { apple: "Apple Music", ytm: "YouTube Music", amz: "Amazon Music" },
  sb = Q(".svc button");
function setSvc(s) {
  SVC[s] || (s = "spotify");
  store.set("ac.svc", s);
  sb.forEach(b => b.setAttribute("aria-pressed", b.dataset.svc == s));
  Q("a.tt").forEach(a => {
    const m = a.dataset.am,
      q = encodeURIComponent(a.dataset.q);
    a.href =
      s == "apple"
        ? m
          ? "https://music.apple.com/us/album/" + m
          : "https://www.google.com/search?q=site%3Amusic.apple.com%2Fus%2Falbum+" + q
        : s == "tidal"
          ? "https://listen.tidal.com/search?q=" + q
          : s == "ytm"
            ? "https://music.youtube.com/search?q=" + q
            : s == "amz"
              ? "https://music.amazon.com/search/" + q
              : "https://open.spotify.com/search/" + q;
    a.title = "Find on " + SVC[s];
  });
  Q("a.go").forEach(a => (a.textContent = "Listen on " + (SVL[s] || SVC[s]) + " \u2197"));
}
sb.forEach(b => (b.onclick = () => setSvc(b.dataset.svc)));
setSvc(store.get("ac.svc", "spotify"));
const sel = $("joinSel"),
  NW = NEXT[0].w;
sel.innerHTML =
  '<option value="">Pick a week</option>' +
  Array.from({ length: NW }, (_, i) => {
    i = NW - i;
    return `<option value="${i}">Week ${i} · ${wkStart(i).toLocaleDateString("en-US", { month: "short", day: "numeric" })}${i == NW ? " (this week)" : ""}</option>`;
  }).join("") +
  '<option value="0">Day one (I did the April warm-up)</option>';
let DUR = Object.assign(store.get("ac.dur", {}), LEN);
let freshStart = store.get("ac.fresh", false),
  bcOpen = false,
  join = store.get("ac.join", null),
  caught = new Set(store.get("ac.caught", [])),
  skip = new Set(store.get("ac.skip", []));
// heard it after all: an album you unticked since joining and then ticked off goes back to plain "heard"
const unskip = () =>
  caught.forEach(t => {
    if (skip.has(t)) {
      skip.delete(t);
      caught.delete(t);
    }
  });
unskip();
if (join !== null) sel.value = join;
// Heard on your own: list albums (by rank) someone heard outside the club, e.g. a newcomer who's been working through the 500 solo.
// ac.own holds the ranks. When the club plays one (now or later), it counts as heard for them once (ac.ownA remembers which were applied,
// so unticking it in the Back Catalog afterwards sticks).
let own = new Set(store.get("ac.own", [])),
  ownA = new Set(store.get("ac.ownA", []));
const applyOwn = () => {
  if (join === null) return;
  A.forEach(x => {
    if (x.r > 0 && own.has(x.r) && !ownA.has(x.r)) {
      ownA.add(x.r);
      x.w < join ? caught.add(x.t) : skip.delete(x.t);
    }
  });
  store.set("ac.ownA", [...ownA]);
};
applyOwn();
// Back Catalog (was the catch-up list): everything from before you joined, plus club albums since then that you unticked (skip)
const missedAll = () => (join === null ? [] : A.filter(x => x.w < join || skip.has(x.t))),
  save = () => {
    unskip();
    store.set("ac.join", join);
    store.set("ac.fresh", freshStart);
    store.set("ac.caught", [...caught]);
    store.set("ac.skip", [...skip]);
  },
  redo = () => {
    buildList();
    paint();
    window.crateAllRedraw && crateAllRedraw();
  };
// stats: personal numbers for someone catching up (club albums from their join week on, plus the ones they've ticked off)
let sv = store.get("ac.sv", null);
const svNow = () => sv ?? (freshStart ? "club" : "me");
function renderStats() {
  const left = new Set(missedAll().filter(x => !caught.has(x.t))),
    me = left.size > 0 && svNow() !== "club",
    S = me ? A.filter(x => !left.has(x)) : A,
    SL = S.filter(x => !x.off),
    SR = SL.filter(x => x.r),
    t10 = SR.filter(x => x.r <= 10).length;
  $("sv").hidden = !left.size;
  $("s-taste").classList.toggle("clubv", left.size > 0 && !me);
  Q("#sv button").forEach(b => b.setAttribute("aria-pressed", (b.dataset.v === "me") === me));
  $("stickerPct").textContent = SL.length;
  $("lede").textContent = me
    ? `You've heard ${S.length} of the club's ${N} albums, ${SL.length} of them from the list. ${freshStart ? `The other ${left.size} are in your Back Catalog, whenever you want them.` : `${left.size} more and you're caught up with everyone.`}`
    : `${N} albums across ${weeks} logged weeks plus a warm-up, ${L.length} of them from the list. At this pace we'll reach the end of the 500 around the week of ${fD.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} (week ${FIN}).`;
  const hr = hrs(S);
  if (window.WRW && $("wrHrs")) {
    const h = hrs(WRW);
    $("wrHrs").dataset.go ||
      ($("wrHrs").textContent = h === null ? "…" : Math.round(h).toLocaleString("en-US"));
    safe("wrapped picture", () => window.WRP && WRP());
  }
  H(
    "nums",
    [
      [S.length, me ? "albums you've heard in all" : "albums heard in all"],
      [SL.length + "/500", me ? "of Rolling Stone's 500 you've heard" : "of Rolling Stone's 500 done"],
      [
        hr === null ? (window.HRS_DONE ? "\u2014" : "…") : Math.round(hr).toLocaleString("en-US"),
        me ? "hours you've listened" : "hours of music"
      ],
      (() => {
        if (!me) return [weeks, "weeks logged"];
        const ws = new Set(A.filter(x => x.w > 0).map(x => x.w)),
          hs = new Set(S);
        let d = 0;
        ws.forEach(w => {
          A.every(x => x.w !== w || hs.has(x)) && d++;
        });
        return [d + "/" + ws.size, "weeks you've finished"];
      })(),
      [500 - SL.length, "list albums to go"],
      [t10 + "/10", "of the top 10 done"],
      [new Set(S.map(x => x.a)).size, "different artists"],
      [Math.round(S.reduce((s, x) => s + x.y, 0) / S.length), "average release year"],
      [
        fD.toLocaleDateString("en-US", { month: "short", year: "numeric" }),
        `projected finish: week ${FIN}, the week of ${fD.toLocaleDateString("en-US", { month: "long", day: "numeric" })}`
      ]
    ]
      .map(([b, s]) => `<div class="num"><b>${b}</b><span>${s}</span></div>`)
      .join("")
  );
  let h = "";
  for (let lo = 1; lo < 500; lo += 100) {
    const c = SR.filter(x => x.r >= lo && x.r < lo + 100).length;
    h += `<div class="drow"><span>${lo}–${lo + 99}</span><div class="track"><i style="width:${c}%"></i></div><b>${c}/100</b></div>`;
  }
  H("bands", h);
  $("bandsSub").textContent = `How much of each hundred ${me ? "you've" : "we've"} covered.`;
  Q(".d[data-i]").forEach(d => d.classList.toggle("miss", me && left.has(A[d.dataset.i])));
  $("tlSub").textContent =
    "One dot per album, 1960 to today. Hollow dots are off the list." +
    (me ? " Faded dots are albums you haven\u2019t caught up on yet." : "");
}
Q("#sv button").forEach(
  b =>
    (b.onclick = () => {
      sv = b.dataset.v;
      store.set("ac.sv", sv);
      renderStats();
    })
);
// hours of music: each album's running time from Apple Music (songs only), cached in this browser.
// Albums without a known length count as the average of the rest.
function hrs(S) {
  const k = S.filter(x => x.am && DUR[x.am] > 0),
    t = k.reduce((s, x) => s + DUR[x.am], 0);
  return k.length ? (t + (t / k.length) * (S.length - k.length)) / 60 : null;
}
setTimeout(async () => {
  if (LITE) {
    window.HRS_DONE = 1;
    return renderStats();
  }
  const todo = [...new Set(A.filter(x => x.am && !(x.am in DUR)).map(x => x.am))];
  if (!todo.length) {
    window.HRS_DONE = 1;
    return renderStats();
  }
  let n = 0;
  const done = () => {
    store.set("ac.dur", DUR);
    renderStats();
  };
  // Lengths still unknown are looked up four albums per request (one request used to cover one album).
  const tl = r => r.wrapperType === "track" && r.kind === "song",
    sum = (d, id) =>
      Math.round(
        d.results
          .filter(r => tl(r) && String(r.collectionId) === id)
          .reduce((s, r) => s + (r.trackTimeMillis || 0), 0) / 60000
      );
  while (todo.length) {
    if (document.hidden)
      await new Promise(r => document.addEventListener("visibilitychange", r, { once: true }));
    const g = todo.splice(0, 4);
    try {
      const d = await jsonp(`https://itunes.apple.com/lookup?id=${g.join(",")}&entity=song&limit=200`);
      for (const id of g) {
        const m = sum(d, id);
        if (m) DUR[id] = m;
        else if (g.length > 1)
          try {
            DUR[id] = sum(await jsonp(`https://itunes.apple.com/lookup?id=${id}&entity=song&limit=200`), id);
          } catch (e) {}
        else DUR[id] = 0;
      }
    } catch (e) {}
    if (++n % 3 === 0) done();
  }
  window.HRS_DONE = 1;
  done();
}, 4500);
const nope = t => {
  const T = `<b>${esc(t)}</b>`,
    l = [
      `Rocco gives ${T} the side-eye too.`,
      `Not for you? Rocco\u2019s side-eye agrees.`,
      `Noted. Rocco wasn\u2019t feeling ${T} either.`
    ];
  toast(l[(Math.random() * l.length) | 0], "side");
};

// personal badges, worked out from what you've heard and rated (private, like everything in My crate)
function myBadges() {
  if (join === null) return null;
  const left = new Set(missedAll().filter(x => !caught.has(x.t))),
    H = A.filter(x => !left.has(x)),
    mo = {};
  A.filter(x => x.w > 0).forEach(x => {
    const d = wkStart(x.w),
      k = d.getFullYear() + "-" + d.getMonth();
    (mo[k] = mo[k] || []).push(x);
  });
  const dec = new Set(H.map(x => Math.floor(x.y / 10))).size,
    rated = Object.keys(VOTE).length;
  return [
    ["\u{1F570}\uFE0F", "Decade hopper", dec >= 6, `Albums from 6 decades (${Math.min(dec, 6)}/6)`],
    ["\u{1F3C6}", "Top 10 club", H.some(x => x.r && x.r <= 10), "Hear a top-10 album"],
    ["\u{1F50D}", "Deep cut", H.some(x => x.r >= 400), "Hear an album ranked #400 or lower"],
    [
      "\u{1F4C5}",
      "Perfect month",
      Object.values(mo).some(xs => new Set(xs.map(x => x.w)).size >= 3 && xs.every(x => !left.has(x))),
      "Hear every album in a month of club weeks"
    ],
    [
      "\u{1F3A4}",
      "Show & Tell regular",
      H.filter(x => x.st).length >= 5,
      `Hear 5 Show & Tell picks (${Math.min(H.filter(x => x.st).length, 5)}/5)`
    ],
    ["\u2B50", "Tastemaker", rated >= 25, `Rate 25 albums (${Math.min(rated, 25)}/25)`]
  ];
}
function renderBadges() {
  const b = myBadges(),
    box = $("bdg");
  if (!box) return;
  box.hidden = !b;
  if (!b) return;
  const got = b.filter(x => x[2]);
  H(
    "bdg",
    `<span class="eyebrow">Your badges · ${got.length} of ${b.length}</span><ul>${b.map(([e, n, ok, h]) => `<li class="${ok ? "on" : ""}" title="${esc(ok ? n : h)}"><span aria-hidden="true">${e}</span>${esc(n)}${ok ? "" : `<small>${esc(h)}</small>`}</li>`).join("")}</ul>`
  );
  let seen = store.get("ac.bdg", null);
  const now = got.map(x => x[1]);
  if (seen === null) {
    store.set("ac.bdg", now);
    return;
  }
  const nb = now.filter(n => !seen.includes(n));
  if (nb.length) {
    store.set("ac.bdg", now);
    setTimeout(() => {
      toast(`New badge: <b>${esc(nb[0])}</b>! Rocco\u2019s impressed.`, "party");
      confetti(50);
    }, 900);
  }
}
function syncVotes() {
  Q(".vt").forEach(s => {
    const v = vOf(s.dataset.t);
    s.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", v === +b.dataset.v));
  });
}
document.addEventListener(
  "click",
  e => {
    const b = e.target.closest(".vt button");
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    const t = b.parentElement.dataset.t,
      v = +b.dataset.v;
    VOTE[t] === v ? delete VOTE[t] : (VOTE[t] = v);
    store.set("ac.vote", VOTE);
    VOTE[t] === -1 && nope(t);
    syncVotes();
    safe("taste", () => window.TB && TB());
    renderBadges();
    b.classList.remove("pop");
    void b.offsetWidth;
    VOTE[t] && b.classList.add("pop");
    const x = A.find(a => a.t === t);
    if (t in VOTE && x && join !== null && missedAll().includes(x) && !caught.has(t)) {
      caught.add(t);
      save();
      redo();
      cheer(t);
    } else safe("wrapped", () => window.WRB && WRB(false));
    safe("swipe", () => window.RB && RB());
  },
  true
);
function paint() {
  document.documentElement.classList.toggle("nojoin", join === null);
  window.LS && safe("log search", LS);
  const m = missedAll(),
    left = m.filter(x => !caught.has(x.t)),
    done = m.length - left.length;
  cellOf.forEach(b => b.classList.remove("missed"));
  (freshStart ? [] : left).forEach(x => cellOf.get(x.t)?.classList.add("missed"));
  $("lgMissed").hidden = !left.length || freshStart;
  const shut = freshStart && !bcOpen && left.length > 0;
  $("catchWrap").classList.toggle("bcShut", shut);
  $("bcOpen").hidden = !shut;
  $("bcOpen").textContent = `Browse the Back Catalog (${left.length} albums)`;
  $("spin").hidden = !left.length;
  $("catchWrap").hidden = !m.length;
  $("mprog").hidden = join === null || (freshStart && !done);
  {
    const xt = $("xfer").querySelector(".xt"),
      nj = join === null;
    if (xt.dataset.nj !== String(nj)) {
      xt.dataset.nj = nj;
      xt.innerHTML = nj
        ? "<b>Have a crate on another phone?</b><span>Bring your ticks and ratings here with your backup link</span>"
        : "<b>Back Up or Move Your Crate</b><span>Keep your ticks and ratings safe, or bring them to a new phone</span>";
    }
  }
  $("catchBar").style.width = ((N - left.length) / N) * 100 + "%";
  $("mpH").textContent = N - left.length;
  $("mpL").textContent = ` of ${N} club albums heard`;
  {
    const l = missedAll().filter(x => !caught.has(x.t));
    $("spOpt").hidden = !(l.some(x => x.off) && l.some(x => !x.off));
  }
  $("cuH").innerHTML =
    `Back Catalog <span>${freshStart ? "Optional" : left.length ? left.length + " to go" : "all done"}</span>`;
  $("mineSum").innerHTML =
    join === null
      ? '<b>New here?</b> Start with this week’s two albums. No catching up needed. Your Crate unlocks ratings, the swipe deck, badges and your own Wrapped.<span class="msGo"><button type="button" class="xb" data-start>Start with this week</button><span>or pick the week you joined above</span></span>'
      : freshStart && m.length
        ? `You’re in from Week ${join}. 🎉 Just keep up with each week’s albums. The ${A.filter(x => x.w < join).length} the club heard before you are in your Back Catalog, there whenever you’re curious.${done ? ` You’ve heard ${done} of them so far.` : ""}`
        : m.length
          ? (left.length
              ? `<b>${left.length}</b> to go and you're caught up with everyone. `
              : "You're fully caught up with the club. 🎉 ") +
            (() => {
              const b = A.filter(x => x.w < join).length,
                k = m.length - b;
              return b && k
                ? `Your Back Catalog: ${b} from before you joined, ${k} you missed since.`
                : b
                  ? `Your Back Catalog is the ${b} the club heard before you joined.`
                  : `Your Back Catalog is the ${k} you missed since you joined.`;
            })() +
            (left.length ? " Hollow squares on the grid are list albums you still need." : "")
          : `You've been here for all <b>${N}</b> albums. Missed a few? Open <b>Missed some since you joined?</b> below and untick them.`;
  safe("stats", renderStats);
  safe("badges", renderBadges);
  safe("wrapped", () => window.WRB && WRB(false));
  safe("swipe", () => window.RB && RB());
}
function buildSince() {
  const sn = $("since"),
    on = join !== null;
  sn.hidden = !on;
  if (!on) return H("sinceList", "");
  H(
    "sinceList",
    A.filter(x => x.w >= join)
      .reverse()
      .map(
        (x, i) =>
          `<label for="sj${i}"><input type="checkbox" id="sj${i}" data-t="${esc(x.t)}"${!skip.has(x.t) || caught.has(x.t) ? " checked" : ""}><i class="cv sm" data-k="${esc(key(x))}"></i><span class="ta"><span class="tt">${esc(x.t)}</span><span class="ar">${esc(x.a)}${x.st || x.hol ? tag(x) : x.off ? '<span class="ol">Off-list</span>' : ""}</span></span><span class="rk">${x.w ? "wk " + x.w : "April"}</span></label>`
      )
      .join("")
  );
  setTimeout(paintArt);
}
function buildList() {
  buildSince();
  setTimeout(() => {
    const n = $("catch").children.length,
      b = $("catchMore"),
      c = $("catch");
    c.classList.toggle("short", n > 8 && !c.dataset.all);
    b.hidden = n <= 8;
    b.textContent = c.dataset.all ? "Show fewer" : `Show all ${n} albums`;
    b.onclick = () => {
      c.dataset.all = c.dataset.all ? "" : "1";
      c.classList.toggle("short", !c.dataset.all);
      b.textContent = c.dataset.all ? "Show fewer" : `Show all ${n} albums`;
      b.setAttribute("aria-expanded", !!c.dataset.all);
    };
  });
  setTimeout(paintArt);
  H(
    "catch",
    missedAll()
      .map((x, i) => [x, i])
      .sort((p, q) => caught.has(p[0].t) - caught.has(q[0].t) || p[1] - q[1])
      .map(
        ([x], i) =>
          `<label for="cu${i}"><input type="checkbox" id="cu${i}" data-t="${esc(x.t)}"${caught.has(x.t) ? " checked" : ""}><i class="cv sm" data-k="${esc(key(x))}"></i><span class="ta"><span class="tt">${esc(x.t)}</span><span class="ar">${esc(x.a)}${x.st || x.hol ? tag(x) : x.off ? '<span class="ol">Off-list</span>' : ""}</span></span><span class="rk">${x.w ? "wk " + x.w : "April"}</span></label>`
      )
      .join("")
  );
}
let lastPick = null;
// Pick one for me: a random album from your Back Catalog. The checkbox under it (remembered per phone, ac.spall) chooses
// whether off-list albums (Show & Tell picks, holiday bonuses, warm-up extras) can come up, or only Rolling Stone list albums.
$("spAll").checked = store.get("ac.spall", true) !== false;
$("spAll").onchange = () => {
  store.set("ac.spall", $("spAll").checked);
  lastPick = null;
  H("spOut", "");
  $("spin").textContent = "🎲 Pick one for me";
};
$("spin").onclick = () => {
  const all = missedAll().filter(x => !caught.has(x.t)),
    left = $("spAll").checked ? all : all.filter(x => !x.off),
    pool = left.length > 1 ? left.filter(x => x !== lastPick) : left;
  if (!pool.length) {
    if (all.length)
      H(
        "spOut",
        `<p class="sub">No list albums left in your Back Catalog. Tick <b>Include Show &amp; Tell and bonus albums</b> to keep picking.</p>`
      );
    return;
  }
  const x = (lastPick = pool[(Math.random() * pool.length) | 0]);
  H(
    "spOut",
    `<div class="spc" data-n="${esc(x.t + "|" + x.a)}"><i class="cv" data-k="${esc(key(x))}"></i><div class="ta"><span class="eyebrow">Your pick · ${x.w ? "week " + x.w : "April warm-up"}</span><a class="tt" data-q="${esc(x.t + " " + x.a)}" data-am="${x.am || ""}" target="_blank" rel="noopener">${esc(x.t)}</a><span class="ar">${esc(x.a)}${x.st || x.hol ? tag(x) : x.off ? '<span class="ol">Off-list</span>' : ""}</span></div><button type="button" class="xb" id="spDone">Mark as heard</button></div>`
  );
  $("spin").textContent = "🎲 Pick another";
  setSvc(store.get("ac.svc", "spotify"));
  paintArt();
  // show the pick’s album details straight away, with Mark as heard and Pick another in the sheet
  setTimeout(() => {
    const l = $("spOut").querySelector(".spc a.tt");
    window.openNotes &&
      l &&
      openNotes(x.t + "|" + x.a, l, {
        done: () => $("spDone") && $("spDone").click(),
        again: () => $("spin").click()
      });
  }, 60);
  $("spDone").onclick = () => {
    caught.add(x.t);
    save();
    redo();
    cheer(x.t);
    lastPick = null;
    $("spin").textContent = "🎲 Pick one for me";
    H("spOut", `<p class="sub">Nice, <b>${esc(x.t)}</b> is checked off.</p>`);
  };
};
$("catch").onchange = e => {
  const t = e.target.dataset.t;
  if (t) {
    e.target.checked ? caught.add(t) : caught.delete(t);
    save();
    redo();
    e.target.checked && cheer(t);
  }
};
$("sinceList").onchange = e => {
  const t = e.target.dataset.t;
  if (!t) return;
  if (e.target.checked) {
    caught.add(t);
    save();
    redo();
    cheer(t);
  } else {
    skip.add(t);
    caught.delete(t);
    save();
    redo();
    toast(`<b>${esc(t)}</b> is in your Back Catalog now. No rush.`, "peek");
  }
};
// motivation when someone ticks off a Back Catalog album
let tT = 0;
const toast = (h, rk) => {
  const e = $("toast");
  e.innerHTML =
    (rk ? `<span>${h}</span>` : h) + (rk ? `<img class="rk" src="img/rocco-${rk}.webp?v=4" alt="">` : "");
  e.classList.toggle("hasrk", !!rk);
  e.classList.toggle("rkw", rk === "side");
  e.classList.remove("on");
  void e.offsetWidth;
  e.classList.add("on");
  clearTimeout(tT);
  tT = setTimeout(() => e.classList.remove("on"), rk ? 4300 : 3800);
};
// Rocco stickers: load them early so the first cheer shows him straight away
function cheer(t) {
  cheer0(t);
  const e = $("toast");
  e.insertAdjacentHTML("beforeend", `<button type="button" class="tundo" data-t="${esc(t)}">Undo</button>`);
  clearTimeout(tT);
  tT = setTimeout(() => e.classList.remove("on"), 6500);
}
function cheer0(t) {
  const m = missedAll(),
    left = m.filter(x => !caught.has(x.t)).length,
    done = m.length - left,
    pick = a => a[(Math.random() * a.length) | 0],
    T = `<b>${esc(t)}</b>`;
  if (!left) {
    toast(
      `\ud83c\udf89 <b>You're all caught up!</b> All ${m.length} albums heard. Rocco put on his party hat for this one.`,
      "party"
    );
    confetti(140);
    return;
  }
  if (freshStart && left > 3) {
    const [h, rk] = pick([
      [`${T}, checked. Nice dig through the Back Catalog.`, "sit"],
      [`Needle drop! ${T} \u2713. Now you can weigh in with the group.`, "peek"],
      [`Rocco gives ${T} a nod from the couch.`, "sit"],
      [`${done} from the Back Catalog so far. Look at you go.`, "peek"]
    ]);
    toast(h, rk);
    confetti(24);
    return;
  }
  if (done === Math.ceil(m.length / 2)) {
    toast(
      `Halfway there! <b>${done} of ${m.length}</b> down. Rocco's celebrating. Keep that needle moving.`,
      "party"
    );
    confetti(80);
    return;
  }
  if (left <= 3) {
    toast(
      `So close: just <b>${left}</b> album${left === 1 ? "" : "s"} until you're caught up with everyone!`,
      "party"
    );
    confetti(50);
    return;
  }
  if (done % 10 === 0) {
    toast(`<b>${done} albums</b> caught up. That's a whole crate's worth. Party hat on.`, "party");
    confetti(60);
    return;
  }
  const [h, rk] = pick([
    [`${T} is in the crate. ${left} to go!`],
    [`Needle drop! ${T} \u2713. ${left} left.`],
    [`You're on a roll. ${done} down, ${left} to go.`],
    [`Another one for the crate: ${T}.`],
    [`${T}, checked. Now you can weigh in with the group.`],
    [`Spin, listen, tick. ${left} more and you're caught up.`],
    [`Look at you go! ${done} caught up so far.`],
    [`Rocco napped through ${T}. You didn't. ${left} to go.`, "sleep"],
    [`Rocco's keeping an eye on your progress: ${done} down, ${left} to go.`, "peek"],
    [`Rocco gives ${T} a nod from the couch. ${left} left.`, "sit"],
    [`Rocco is side-eyeing the ${left} albums still on your list.`, "side"]
  ]);
  toast(h, rk || pick(["sit", "peek", "sit", "peek", "sleep"]));
  confetti(24);
}
window.crateOwn = {
  // has this person heard list album #r (club album they've ticked, or one marked heard on their own)?
  heard(r) {
    const x = A.find(y => y.r === r);
    return x ? join !== null && (x.w < join ? caught.has(x.t) : !skip.has(x.t)) : own.has(r);
  },
  club(r) {
    return A.some(y => y.r === r);
  },
  mine() {
    let n = 0;
    for (let r = 1; r <= 500; r++) if (this.heard(r)) n++;
    return n;
  },
  solo() {
    return [...own].filter(r => !A.some(y => y.r === r)).length;
  },
  ranks() {
    return [...own];
  },
  set(rs, on) {
    if (join === null) {
      sel.value = String(NW);
      join = NW;
      freshStart = true;
    }
    rs.forEach(r => {
      const x = A.find(y => y.r === r);
      if (on) {
        own.add(r);
        ownA.delete(r);
      } else {
        own.delete(r);
        ownA.delete(r);
        if (x) x.w < join ? caught.delete(x.t) : skip.add(x.t);
      }
    });
    store.set("ac.own", [...own]);
    applyOwn();
    save();
    redo();
  }
};
// Your Crate summary: mention albums heard on your own that the club hasn't played yet
new MutationObserver(() => {
  const m = $("mineSum"),
    n = window.crateOwn ? crateOwn.solo() : 0;
  if (!m || m.querySelector(".ownN") || !n || join === null) return;
  m.insertAdjacentHTML(
    "beforeend",
    ` <span class="ownN">Plus ${n} more from the list you’ve heard on your own.</span>`
  );
}).observe($("mineSum"), { childList: true });
window.crateStartNow = () => {
  sel.value = String(NW);
  sel.onchange();
  toast(`You’re in! 🎉 Start with this week’s two albums up top. No catching up needed.`, "party");
  confetti(40);
};
document.addEventListener("click", e => {
  if (e.target.closest("[data-start]")) {
    crateStartNow();
    setTimeout(() => $("s-week").scrollIntoView({ behavior: "smooth", block: "start" }), 300);
  }
  if (e.target.closest("#bcOpen")) {
    bcOpen = true;
    paint();
    $("cuH").scrollIntoView({ block: "nearest" });
    $("spin").focus({ preventScroll: true });
  }
});
sel.onchange = () => {
  join = sel.value === "" ? null : +sel.value;
  freshStart = join !== null && join >= NW - 1;
  ownA.clear();
  applyOwn();
  save();
  redo();
  H("spOut", "");
  lastPick = null;
  $("spin").textContent = "🎲 Pick one for me";
};
redo();
try {
  $("xfer").open = localStorage.getItem("ac.xfer") === "1";
} catch (e) {}
$("xfer").ontoggle = () => store.set("ac.xfer", $("xfer").open ? 1 : 0);
// Back up / restore: app/backup.js
// album covers: looked up from Apple Music in the viewer's browser and cached there; a cover that wasn't found gets another try every 12 hours
let RV = /[?&]covers\b/.test(location.search);
function renderReview() {
  if (!RV) return;
  const all = [...A, ...NEXT, ...BONUS];
  $("review").hidden = false;
  let q = 0,
    x = 0;
  H(
    "rv",
    all
      .map(a => {
        const k = key(a),
          st =
            SRC[k] === "id"
              ? ["", "Apple Music ID"]
              : SRC[k] === "pin"
                ? ["", "Saved backup cover"]
                : ART[k]
                  ? (q++, ["q", a.am ? "ID not in US store, matched by search" : "Matched by search"])
                  : (x++,
                    [
                      "x",
                      k in ART ? (a.am ? "ID not in US store, no cover" : "No cover found") : "Looking…"
                    ]);
        return `<div><i class="cv" data-k="${esc(k)}"></i><b>${esc(a.t)}</b><span>${esc(a.a)} · ${a.w ? "wk " + a.w : "April"}</span><span class="s ${st[0]}">${st[1]}</span></div>`;
      })
      .join("")
  );
  $("rvSum").textContent = `${all.length} albums · ${q} to check · ${x} missing`;
}
const ini = k => {
  const w = k
      .split("|")[0]
      .replace(/[^\p{L}\p{N}\s]/gu, "")
      .split(/\s+/)
      .filter(Boolean),
    m = w.filter(x => !/^(a|an|the|and|of|in|on|to|for)$/i.test(x));
  return (
    (m.length ? m : w)
      .slice(0, 2)
      .map(x => x[0])
      .join("") || "\u266a"
  ).toUpperCase();
};
// Covers load as they come near the screen, so a phone only downloads the ones someone scrolls to.
const artIO =
  "IntersectionObserver" in window
    ? new IntersectionObserver(
        es =>
          es.forEach(en => {
            if (!en.isIntersecting) return;
            artIO.unobserve(en.target);
            showArt(en.target);
          }),
        { rootMargin: "600px 0px" }
      )
    : null;
function showArt(e) {
  const k = e.dataset.k,
    u = ART[k];
  if (u && !e.classList.contains("art")) {
    e.style.backgroundImage = `url("${u}")`;
    e.classList.add("art");
    checkArt(k, u);
  }
}
function paintArt() {
  Q("[data-k]").forEach(e => {
    const k = e.dataset.k;
    e.dataset.ini || (e.dataset.ini = ini(k));
    if (ART[k] && !e.classList.contains("art")) artIO ? artIO.observe(e) : showArt(e);
  });
}
// in-page cover check (footer link): works in the home-screen app, which has no address bar for ?covers
async function coverCheck() {
  RV = true;
  renderReview();
  paintArt();
  const sec = $("review"),
    sub = sec.querySelector(".sub");
  sub.textContent = "Checking every cover on this device…";
  sec.scrollIntoView({ behavior: "smooth", block: "start" });
  const all = [...A, ...NEXT, ...BONUS],
    bad = [],
    rows = new Map([...$("rv").children].map(d => [d.querySelector("[data-k]").dataset.k, d]));
  await Promise.all(
    all.map(
      a =>
        new Promise(ok => {
          const k = key(a),
            u = ART[k],
            row = rows.get(k);
          let done = 0;
          const say = (t, b) => {
            if (done++) return;
            if (row) {
              const s = el("span");
              s.className = "dg";
              s.textContent = t;
              row.append(s);
              b && (row.classList.add("bad"), $("rv").prepend(row));
            }
            b && bad.push(`${a.t} / ${a.a} / id ${a.am || "none"} / ${SRC[k] || "-"}: ${t}`);
            ok();
          };
          if (!u) return say(k in ART ? "Apple had no cover for it" : "No cover address saved", 1);
          const i = new Image(),
            t = setTimeout(() => say("Picture didn't load within 15s: " + u, 1), 15000);
          i.onload = () => {
            clearTimeout(t);
            say(`Loads OK (${i.naturalWidth}×${i.naturalHeight})`);
          };
          i.onerror = () => {
            clearTimeout(t);
            say("Address saved but the picture won't load: " + u, 1);
          };
          i.src = u;
        })
    )
  );
  const img = u =>
    new Promise(ok => {
      const i = new Image(),
        t = setTimeout(() => ok("timeout"), 15000);
      i.onload = () => {
        clearTimeout(t);
        ok(`ok ${i.naturalWidth}x${i.naturalHeight}`);
      };
      i.onerror = () => {
        clearTimeout(t);
        ok("won't load");
      };
      i.src = u;
    });
  for (const a of all.filter(a => !rows.get(key(a)) || rows.get(key(a)).classList.contains("bad"))) {
    const L = [];
    if (a.am)
      try {
        const d = await jsonp("https://itunes.apple.com/lookup?id=" + a.am),
          r = d.results[0];
        L.push(
          `  lookup: ${d.results.length} result(s)` +
            (r ? `, "${r.collectionName}" art=${r.artworkUrl100 || "none"}` : "")
        );
        if (r && r.artworkUrl100) {
          L.push(`  big: ${big(r.artworkUrl100)} -> ${await img(big(r.artworkUrl100))}`);
          L.push(`  small: ${r.artworkUrl100} -> ${await img(r.artworkUrl100)}`);
        }
      } catch (e) {
        L.push("  lookup: failed to answer");
      }
    try {
      const d = await jsonp(
        "https://itunes.apple.com/search?media=music&entity=album&limit=10&term=" +
          encodeURIComponent(a.t + " " + a.a)
      );
      L.push(`  search: ${d.results.length} result(s)`);
      d.results
        .slice(0, 4)
        .forEach(r => L.push(`    ${r.collectionId} "${r.collectionName}" / ${r.artistName}`));
    } catch (e) {
      L.push("  search: failed to answer");
    }
    const i = bad.findIndex(b => b.startsWith(a.t + " /"));
    i >= 0 && (bad[i] += "\n" + L.join("\n"));
  }
  const where =
      matchMedia("(display-mode: standalone)").matches || navigator.standalone
        ? "home-screen app"
        : "browser",
    rep = `Cover check, ${new Date().toLocaleString()} (${where})\n${bad.length ? bad.join("\n") : "All covers load."}\nSW: ${navigator.serviceWorker?.controller ? "on" : "off"} · ${navigator.userAgent}\nPIN ${JSON.stringify(Object.fromEntries(all.filter(a => a.am && ART[key(a)] && !PIN[a.am] && SRC[key(a)] !== "search").map(a => [a.am, ART[key(a)].replace("https://is1-ssl.mzstatic.com/image/thumb/", "~").replace("/300x300bb.jpg", "")])))}`;
  sub.innerHTML = `${bad.length ? `<b>${bad.length} cover${bad.length == 1 ? "" : "s"} with a problem</b>, shown first in red.` : "<b>Every cover loads on this device.</b>"} Copy the report and paste it to Claude.<br><button type="button" class="wlink" id="rvCopy">Copy report</button><textarea id="rvRep" readonly></textarea>`;
  $("rvRep").value = rep;
  $("rvCopy").onclick = () => {
    const f = () => {
      $("rvRep").select();
      $("rvCopy").textContent = "Selected, now copy it";
    };
    navigator.clipboard
      ? navigator.clipboard.writeText(rep).then(() => ($("rvCopy").textContent = "Copied ✓"), f)
      : f();
  };
}
$("covBtn").onclick = () => safe("cover check", coverCheck);
// self-healing covers: if a saved cover address stops working (Apple moves images now and then), look it up again once
const artChecked = new Set();
function checkArt(k, u) {
  if (artChecked.has(u)) return;
  artChecked.add(u);
  const i = new Image();
  i.onerror = () => {
    const x = [...A, ...NEXT, ...BONUS].find(a => key(a) === k);
    delete ART[k];
    delete SRC[k];
    store.set("ac.art2", ART);
    Q(`[data-k="${CSS.escape(k)}"]`).forEach(e => {
      e.classList.remove("art");
      e.style.backgroundImage = "";
    });
    const pin = () => {
      if (x && pinOf(x) && pinOf(x) !== u) {
        ART[k] = pinOf(x);
        SRC[k] = "pin";
        store.set("ac.art2", ART);
        paintArt();
      }
    };
    if (x && x.am)
      jsonp("https://itunes.apple.com/lookup?id=" + x.am)
        .then(d => {
          const r = d.results.find(r => r.artworkUrl100);
          if (!r || big(r.artworkUrl100) === u) return pin();
          ART[k] = big(r.artworkUrl100);
          SRC[k] = "id";
          store.set("ac.art2", ART);
          paintArt();
        })
        .catch(pin);
    else pin();
  };
  i.src = u;
}
const jsonp = u =>
  new Promise((ok, no) => {
    const c = "it" + Math.random().toString(36).slice(2),
      s = el("script"),
      end = () => {
        delete window[c];
        s.remove();
      },
      t = setTimeout(() => {
        end();
        no();
      }, 9000);
    window[c] = d => {
      clearTimeout(t);
      end();
      ok(d);
    };
    s.onerror = () => {
      clearTimeout(t);
      end();
      no();
    };
    s.src = u + "&callback=" + c;
    document.head.append(s);
  });
const big = u => u.replace(/\/\d+x\d+bb\./, "/300x300bb."),
  nz = s =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[^a-z0-9]/g, "");
renderReview();
(async () => {
  [...A, ...NEXT, ...BONUS].forEach(x => {
    const k = key(x);
    if (!ART[k] && pinOf(x)) {
      ART[k] = pinOf(x);
      SRC[k] = "pin";
    }
  });
  const all = [...A, ...NEXT, ...BONUS],
    retry = Date.now() - store.get("ac.artTry", 0) > 432e5,
    miss = x => !(key(x) in ART) || (retry && !ART[key(x)]),
    need = all.filter(miss),
    ids = all.filter(x => x.am && (miss(x) || !(x.am in REL)));
  if (retry && all.some(x => key(x) in ART && !ART[key(x)])) store.set("ac.artTry", Date.now());
  paintArt();
  safe("birthdays", () => typeof bday === "function" && bday());
  if (!need.length && !ids.length) return;
  if (ids.length)
    try {
      const d = await jsonp("https://itunes.apple.com/lookup?id=" + ids.map(x => x.am).join(",")),
        m = {};
      d.results.forEach(r => {
        r.artworkUrl100 && (m[r.collectionId] = r.artworkUrl100);
        r.releaseDate && (REL[r.collectionId] = r.releaseDate.slice(0, 10));
      });
      ids.forEach(x => x.am in REL || (REL[x.am] = 0));
      store.set("ac.rel", REL);
      safe("birthdays", () => typeof bday === "function" && bday());
      ids.forEach(x => {
        if (m[x.am]) {
          ART[key(x)] = big(m[x.am]);
          SRC[key(x)] = "id";
        }
      });
    } catch (e) {}
  all.forEach(x => {
    if (!ART[key(x)] && pinOf(x)) {
      ART[key(x)] = pinOf(x);
      SRC[key(x)] = "pin";
    }
  });
  paintArt();
  store.set("ac.art2", ART);
  let ns = 0;
  for (const x of need.filter(x => !ART[key(x)]).slice(0, 12)) {
    if (ns++) await new Promise(r => setTimeout(r, 3200));
    try {
      const d = await jsonp(
          "https://itunes.apple.com/search?media=music&entity=album&limit=10&term=" +
            encodeURIComponent(x.t + " " + x.a)
        ),
        t = nz(x.t),
        a = nz(x.a),
        ok = r => nz(r.artistName).includes(a) || a.includes(nz(r.artistName)),
        ed = r => {
          const c = r.collectionName
              .toLowerCase()
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, ""),
            tt = x.t
              .toLowerCase()
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "");
          return c.startsWith(tt) && /^\s*[(\[-]/.test(c.slice(tt.length));
        },
        r = d.results.find(r => ok(r) && nz(r.collectionName) === t) || d.results.find(r => ok(r) && ed(r));
      ART[key(x)] = r ? big(r.artworkUrl100) : 0;
      if (r) SRC[key(x)] = "search";
    } catch (e) {}
  }
  renderReview();
  paintArt();
  store.set("ac.art2", ART);
  store.set("ac.src", SRC);
})();
