// Club Wrapped: shows in December and January, or any time with ?wrapped
// Club Wrapped: the year in review, for the club or (once you've picked your join week) just for you.
// "Share as a picture" draws a 1080x1920 card on a canvas, so it works in any chat or story.
// Name on Wrapped: what they typed there, otherwise the name they picked in Find my turn without a last initial ("Eric S" -> "Eric") (clearing the box keeps it blank)
const wrNm = () => {
  const n = store.get("ac.name", null);
  return n !== null ? n : (store.get("ac.me", null) || "").replace(/\s+[A-Za-z]\.?$/, "");
};
const WR = {
  on: false,
  Y: 0,
  mine: store.get("ac.wrv", "me") !== "club",
  name: "",
  blob: null,
  t: 0,
  seen: false
};
(() => {
  const now = new Date(),
    m = now.getMonth();
  WR.Y = m === 0 ? now.getFullYear() - 1 : now.getFullYear();
  WR.on =
    m === 11 ||
    m === 0 ||
    (m === 10 && now.getDate() >= 30) ||
    /[?&]wrapped\b|#wrapped/.test(location.search + location.hash);
})();
function wrData() {
  WR.name = wrNm();
  const Y = WR.Y,
    inY = x => (x.w ? wkStart(x.w) : new Date(2026, 3, 15)).getFullYear() === Y,
    AY = A.filter(inY),
    me = WR.mine && join !== null,
    left = me ? new Set(missedAll().filter(x => !caught.has(x.t))) : new Set(),
    W = AY.filter(x => !left.has(x)),
    wl = W.filter(x => !x.off),
    dec = {},
    ac = {};
  W.forEach(x => {
    const d = Math.floor(x.y / 10) * 10;
    dec[d] = (dec[d] || 0) + 1;
    ac[x.a] = (ac[x.a] || 0) + 1;
  });
  const ws = new Set(AY.filter(x => x.w > 0).map(x => x.w)),
    hs = new Set(W);
  let wk = 0;
  ws.forEach(w => {
    AY.every(x => x.w !== w || hs.has(x)) && wk++;
  });
  const topDec = W.length ? Object.keys(dec).reduce((a, b) => (dec[b] > dec[a] ? b : a)) : null;
  return {
    me,
    Y,
    W,
    all: AY.length,
    wl,
    dec,
    topDec,
    wk: me ? wk : ws.size,
    old: W.length ? W.reduce((m, x) => (x.y < m.y ? x : m)) : null,
    nw: W.length ? W.reduce((m, x) => (x.y > m.y ? x : m)) : null,
    hi: wl.filter(x => x.r).reduce((m, x) => (x.r < m.r ? x : m), { r: 999 }),
    rep: Object.keys(ac).filter(a => ac[a] > 1),
    st: W.filter(x => x.st),
    fav: me ? W.filter(x => VOTE[x.t] === 2).reverse() : [],
    liked: me ? W.filter(x => VOTE[x.t] === 1).reverse() : [],
    who: me ? (WR.name ? WR.name + "’s" : "Your") : "Club"
  };
}
const wrFacts = d =>
    d.W.length
      ? [
          ["Oldest to newest", `${d.old.t} (${d.old.y}) to ${d.nw.t} (${d.nw.y})`],
          d.me
            ? [
                "Your taste",
                (window.crateTasteLine && crateTasteLine()) ||
                  (t =>
                    t.n < 6
                      ? "Rate a few more albums to find out"
                      : t.likes.length || t.dis.length
                        ? [
                            t.likes
                              .slice(0, 2)
                              .map(G => "\u2665\u00a0" + G.lab)
                              .join(", "),
                            t.dis.slice(0, 1).map(G => "\u2715\u00a0" + G.lab)[0]
                          ]
                            .filter(Boolean)
                            .join(" · ")
                        : "A bit of everything")(
                    (() => {
                      try {
                        return tasteRead();
                      } catch (e) {
                        return { n: 0, likes: [], dis: [] };
                      }
                    })()
                  )
              ]
            : ["Came back for more", d.rep.length ? LF(d.rep) : "No repeats"],
          [
            d.me ? "Your decade" : "Our decade",
            `The ${d.topDec}s, with ${d.dec[d.topDec]} album${d.dec[d.topDec] === 1 ? "" : "s"}`
          ],
          ["Highest on the list", d.hi.t ? `${d.hi.t} · #${d.hi.r}` : "Nothing from the list yet"]
        ]
      : [],
  wrNums = d => [
    [d.W.length, d.me ? "albums you heard" : "albums heard"],
    [hrs(d.W), "hours of music"],
    [d.wk, d.me ? "weeks you finished" : "weeks logged"],
    [d.wl.length, "from the Rolling Stone 500"]
  ];
function buildWrapped(anim) {
  if (!WR.on) return;
  const d = wrData();
  if (!d.W.length && !d.me && !d.all) return;
  const sec = $("wrapped");
  sec.hidden = false;
  window.WRW = d.W;
  // Wrapped folds to its slim bar on later visits once you've seen it (or right away if you hid it); "Show" opens it for this visit
  const wrS = v => {
    try {
      return v === undefined ? sessionStorage.getItem("ac.wrnow") : sessionStorage.setItem("ac.wrnow", v);
    } catch (e) {
      return null;
    }
  };
  if (store.get("ac.wrseen", 0) === d.Y && store.get("ac.wrhide", 0) !== d.Y && !wrS() && !WR.seen)
    store.set("ac.wrhide", d.Y);
  if (store.get("ac.wrhide", 0) === d.Y && location.hash !== "#wrapped" && !wrS()) {
    sec.classList.add("mini");
    sec.classList.remove("in");
    sec.innerHTML = `<button type="button" class="wrmini" id="wrOpen"><img src="img/rocco-party.webp?v=4" alt=""><span><b id="wrH">${esc(d.who)} Wrapped ${d.Y}</b><small>Tap to open your year in review</small></span><em>Show</em></button>`;
    $("wrOpen").onclick = () => {
      wrS("1");
      sec.classList.remove("mini");
      buildWrapped(true);
      sec.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    return;
  }
  sec.classList.remove("mini");
  const fmt = v =>
    v === null || v === undefined
      ? window.HRS_DONE
        ? "\u2014"
        : "…"
      : Math.round(v).toLocaleString("en-US");
  sec.innerHTML = `<img class="wrrk" src="img/rocco-party.webp?v=4" alt="Rocco in a party hat">${join !== null ? `<div class="wrsw" role="group" aria-label="Whose Wrapped"><button type="button" data-v="me" aria-pressed="${d.me}">Yours</button><button type="button" data-v="club" aria-pressed="${!d.me}">The club</button></div>` : ""}
<div class="eyebrow">${d.me ? `Year in review · you heard ${d.W.length} of the club’s ${d.all} albums` : "Album of the Week Club · Year in review"}</div><h2 id="wrH">${esc(d.who)} Wrapped <em>${d.Y}</em></h2>
<div class="wg">${wrNums(d)
    .map(([v, l], i) => `<div><b${i === 1 ? ' id="wrHrs"' : ""}>${fmt(v)}</b><span>${l}</span></div>`)
    .join("")}</div>
${
  d.W.length
    ? `<div class="wg wf">${wrFacts(d)
        .map(([l, v]) => `<div><span>${l}</span><strong>${esc(v)}</strong></div>`)
        .join("")}</div>`
    : `<p class="wrnone">Nothing ticked off yet this year. Mark the albums you've heard in Your Crate and your Wrapped fills in.</p>`
}
${(() => {
  const r = d.fav.length ? d.fav : d.liked.length ? d.liked : d.st,
    l = d.fav.length
      ? `Your favorites · ${d.fav.length} \u2605`
      : d.liked.length
        ? `Albums you liked · ${d.liked.length}`
        : d.me
          ? "Show &amp; Tell picks you heard"
          : "Show &amp; Tell picks";
  return r.length
    ? `<div><div class="eyebrow" style="margin-bottom:8px">${l}</div><div class="wst">${r
        .slice(0, 12)
        .map(
          x =>
            `<i class="cv${VOTE[x.t] === 2 && d.me ? " fv" : ""}" data-k="${esc(key(x))}" title="${esc(x.t)} · ${esc(x.st || x.a)}"></i>`
        )
        .join("")}</div></div>`
    : "";
})()}
${d.me && !d.fav.length && !d.liked.length ? `<p class="wrnone wrtip">Rate albums with the thumbs and star and your favorites show up here.</p>` : ""}
${
  d.me
    ? (b =>
        b && b.some(x => x[2])
          ? `<div class="wrbd">${b
              .filter(x => x[2])
              .map(([e, n]) => `<span>${e} ${esc(n)}</span>`)
              .join("")}</div>`
          : "")(myBadges())
    : ""
}
<div class="wrbt">${d.me ? `<label class="wrnm">Name on it <input id="wrName" maxlength="24" placeholder="Optional" autocomplete="given-name" value="${esc(WR.name)}"></label>` : ""}<button type="button" class="xb" id="wrShare">Share as a picture</button><button type="button" class="wrln" id="wrLink">Copy link</button></div>`;
  paintArt();
  sec.classList.toggle("in", WR.seen);
  const offerHide = () => {
    store.set("ac.wrseen", d.Y);
    if ($("wrHide")) return;
    const h = el("button");
    h.type = "button";
    h.id = "wrHide";
    h.className = "wrhide";
    h.innerHTML = '<span aria-hidden="true">\u2715</span> Hide';
    h.setAttribute("aria-label", "Hide Wrapped");
    h.onclick = () => {
      store.set("ac.wrhide", d.Y);
      wrS("");
      try {
        sessionStorage.removeItem("ac.wrnow");
      } catch (e) {}
      buildWrapped(false);
      try {
        toast("<b>Wrapped tucked away.</b> Tap its bar anytime to open it again.", "side");
      } catch (e) {}
    };
    sec.append(h);
  };
  if (store.get("ac.wrseen", 0) === d.Y) offerHide();
  Q("#wrapped .wrsw button").forEach(
    b =>
      (b.onclick = () => {
        WR.mine = b.dataset.v === "me";
        store.set("ac.wrv", b.dataset.v);
        buildWrapped(false);
      })
  );
  const nm = $("wrName");
  if (nm)
    nm.oninput = () => {
      WR.name = nm.value.trim();
      store.set("ac.name", WR.name);
      $("wrH").innerHTML = `${esc(wrData().who)} Wrapped <em>${d.Y}</em>`;
      wrPrep();
    };
  $("wrShare").onclick = wrShare;
  $("wrLink").onclick = () => {
    const u = location.origin + location.pathname + "#wrapped";
    navigator.clipboard
      ? navigator.clipboard.writeText(u).then(() => ($("wrLink").textContent = "Link copied"))
      : prompt("Copy this link", u);
  };
  const rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (anim && !rm) {
    const nums = [...sec.querySelectorAll(".wg:not(.wf) b")],
      run = () => {
        WR.seen = true;
        sec.classList.add("in");
        nums.forEach(b => {
          const m = b.textContent.match(/^(\d[\d,]*)$/);
          if (!m) return;
          const end = +m[1].replace(/,/g, ""),
            t0 = performance.now();
          b.dataset.go = 1;
          setTimeout(offerHide, 1600);
          const f = t => {
            const p = Math.min(1, (t - t0) / 1400);
            b.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))).toLocaleString("en-US");
            p < 1 ? requestAnimationFrame(f) : delete b.dataset.go;
          };
          requestAnimationFrame(f);
        });
        let seen = false;
        try {
          seen = sessionStorage.getItem("ac.wrc");
        } catch (e) {}
        if (!seen) {
          setTimeout(() => confetti(120), 300);
          try {
            sessionStorage.setItem("ac.wrc", 1);
          } catch (e) {}
        }
      };
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (es, o) => {
            if (es.some(e => e.isIntersecting)) {
              o.disconnect();
              run();
            }
          },
          { threshold: 0.35 }
        ).observe(sec)
      : run();
  } else {
    WR.seen = true;
    sec.classList.add("in");
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (es, o) => {
            if (es.some(e => e.isIntersecting)) {
              o.disconnect();
              setTimeout(offerHide, 1200);
            }
          },
          { threshold: 0.35 }
        ).observe(sec)
      : offerHide();
  }
  wrPrep();
}
window.WRB = buildWrapped;
window.WRP = () => wrPrep();
// draw the share picture ahead of time, so tapping Share can open the share sheet straight away
function wrPrep() {
  clearTimeout(WR.t);
  WR.blob = null;
  WR.t = setTimeout(
    () =>
      wrCard()
        .then(b => (WR.blob = b))
        .catch(() => {}),
    800
  );
}
const wrImg = u =>
  new Promise(r => {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => r(i);
    i.onerror = () => r(null);
    i.src = u;
  });
async function wrCard() {
  const d = wrData(),
    C = el("canvas");
  C.width = 1080;
  C.height = 1350;
  const g = C.getContext("2d"),
    F = "Fraunces,Georgia,serif",
    S = '"Instrument Sans",system-ui,sans-serif';
  try {
    await Promise.all(
      [
        `700 150px Fraunces`,
        `italic 400 34px Fraunces`,
        `700 38px "Instrument Sans"`,
        `600 32px "Instrument Sans"`
      ].map(f => document.fonts.load(f))
    );
  } catch (e) {}
  const row = d.fav.length ? d.fav : d.liked.length ? d.liked : d.st,
    [rk, ...cov] = await Promise.all([
      wrImg("img/rocco-party.webp?v=4"),
      ...row.slice(0, 6).map(x => (ART[key(x)] ? wrImg(ART[key(x)]) : null))
    ]);
  const rr = (x, y, w, h, r) => {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };
  const wrap = (t, x, y, w, lh, max) => {
    const ws = String(t).split(" ");
    let ln = "",
      n = 0;
    for (let i = 0; i < ws.length; i++) {
      const tr = ln ? ln + " " + ws[i] : ws[i];
      if (g.measureText(tr).width > w && ln) {
        if (++n === max) {
          let s = ln;
          while (g.measureText(s + "…").width > w && s.length) s = s.slice(0, -1);
          g.fillText(s + "…", x, y);
          return y;
        }
        g.fillText(ln, x, y);
        y += lh;
        ln = ws[i];
      } else ln = tr;
    }
    g.fillText(ln, x, y);
    return y;
  };
  const Wd = 1080,
    Ht = 1350,
    P = 64;
  let gr = g.createLinearGradient(0, 0, Wd, Ht);
  gr.addColorStop(0, "#d9622f");
  gr.addColorStop(0.45, "#b4461f");
  gr.addColorStop(1, "#6e2512");
  g.fillStyle = gr;
  g.fillRect(0, 0, Wd, Ht);
  [
    [110, 120, 620, 0.55],
    [1000, 1300, 620, 0.45]
  ].forEach(([x, y, r, a]) => {
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, `rgba(238,176,59,${a})`);
    q.addColorStop(1, "rgba(238,176,59,0)");
    g.fillStyle = q;
    g.fillRect(0, 0, Wd, Ht);
  });
  const rnd = seeded(d.Y);
  g.fillStyle = "rgba(255,248,236,.22)";
  for (let i = 0; i < 60; i++) {
    const x = rnd() * Wd,
      y = rnd() * Ht,
      s = 2 + rnd() * 3;
    g.beginPath();
    if (i % 4) g.arc(x, y, s, 0, 7);
    else {
      const k = s * 3;
      g.moveTo(x, y - k);
      g.quadraticCurveTo(x, y, x + k, y);
      g.quadraticCurveTo(x, y, x, y + k);
      g.quadraticCurveTo(x, y, x - k, y);
      g.quadraticCurveTo(x, y, x, y - k);
    }
    g.fill();
  }
  // record in the corner
  g.save();
  g.shadowColor = "rgba(0,0,0,.35)";
  g.shadowBlur = 30;
  g.beginPath();
  g.arc(1030, 30, 210, 0, 7);
  g.fillStyle = "#2e221a";
  g.fill();
  g.restore();
  g.strokeStyle = "rgba(20,14,10,.8)";
  g.lineWidth = 2;
  for (let r = 70; r < 208; r += 6) {
    g.beginPath();
    g.arc(1030, 30, r, 0, 7);
    g.stroke();
  }
  g.beginPath();
  g.arc(1030, 30, 58, 0, 7);
  g.fillStyle = "#eeb03b";
  g.fill();
  g.beginPath();
  g.arc(1030, 30, 7, 0, 7);
  g.fillStyle = "#2b211a";
  g.fill();
  // heading
  g.fillStyle = "#fff1d6";
  g.font = `italic 400 32px ${F}`;
  g.fillText(
    d.me
      ? `Year in review · ${d.W.length} of the club’s ${d.all} albums`
      : "Album of the Week Club · Year in review",
    P,
    104
  );
  g.font = `700 100px ${F}`;
  const fit = Math.min(
    124,
    (800 / Math.max(g.measureText(d.who).width, g.measureText("Wrapped " + d.Y).width)) * 100
  );
  g.font = `700 ${fit}px ${F}`;
  const sh = (t, x, y, c) => {
    g.fillStyle = "rgba(110,37,18,.4)";
    g.fillText(t, x, y + 6);
    g.fillStyle = c;
    g.fillText(t, x, y);
  };
  const y1 = 104 + fit * 1.08,
    y2 = y1 + fit * 0.98,
    ww = g.measureText("Wrapped ").width;
  sh(d.who, P, y1, "#fff");
  sh("Wrapped", P, y2, "#fff");
  g.save();
  g.translate(P + ww, y2);
  g.rotate(-0.07);
  sh(String(d.Y), 0, 0, "#ffd36b");
  g.restore();
  // four number cards in one row
  const top = y2 + 54,
    cw = (Wd - 2 * P - 3 * 20) / 4,
    ch = 196,
    bg = ["#fff8ec", "#ffd36b", "#ffe7c2", "#ffd36b"],
    fg = ["#c4552a", "#6e2512", "#c4552a", "#6e2512"],
    short = ["albums heard", "hours of music", d.me ? "weeks finished" : "weeks logged", "from the RS 500"];
  wrNums(d).forEach(([v], i) => {
    const x = P + i * (cw + 20);
    g.save();
    g.translate(x + cw / 2, top + ch / 2);
    g.rotate(((i % 2 ? 1.6 : -1.8) * Math.PI) / 180);
    g.translate(-cw / 2, -ch / 2);
    rr(0, 8, cw, ch, 22);
    g.fillStyle = "rgba(110,37,18,.4)";
    g.fill();
    rr(0, 0, cw, ch, 22);
    g.fillStyle = bg[i];
    g.fill();
    g.fillStyle = fg[i];
    const n = v === null ? "–" : Math.round(v).toLocaleString("en-US");
    g.font = `700 92px ${F}`;
    g.font = `700 ${Math.min(92, ((cw - 44) / g.measureText(n).width) * 92)}px ${F}`;
    g.fillText(n, 22, 104);
    g.fillStyle = "#5a4535";
    g.font = `600 25px ${S}`;
    wrap(short[i], 22, 146, cw - 40, 30, 2);
    g.restore();
  });
  // facts, 2 x 2
  let fy = top + ch + 44;
  g.strokeStyle = "rgba(255,248,236,.45)";
  g.setLineDash([14, 10]);
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(P, fy);
  g.lineTo(Wd - P, fy);
  g.stroke();
  g.setLineDash([]);
  const facts = wrFacts(d),
    fw = (Wd - 2 * P - 40) / 2;
  let fb = fy;
  if (facts.length) {
    [0, 1].forEach(row => {
      const ty = fy + 50 + row * 170;
      facts.slice(row * 2, row * 2 + 2).forEach(([l, v], c) => {
        const x = P + c * (fw + 40);
        g.fillStyle = "#ffe7c2";
        g.font = `italic 400 28px ${F}`;
        g.fillText(l, x, ty);
        g.fillStyle = "#fff";
        g.font = `700 31px ${S}`;
        fb = Math.max(fb, wrap(v, x, ty + 44, fw, 37, row ? 2 : 4));
      });
    });
  } else {
    g.fillStyle = "#fff";
    g.font = `700 36px ${S}`;
    wrap("Nothing ticked off yet this year. The crate awaits.", P, fy + 70, 900, 46, 2);
  }
  // earned badges as pills between the facts and the covers (personal Wrapped only)
  {
    const bd = d.me ? (myBadges() || []).filter(x => x[2]) : [];
    if (bd.length) {
      let x = P,
        y = fb + 62;
      g.font = `600 22px ${S}`;
      bd.forEach(([e, n]) => {
        const t = `${e} ${n}`,
          w = g.measureText(t).width + 30;
        if (x + w > Wd - P) {
          x = P;
          y += 50;
        }
        rr(x, y - 29, w, 40, 20);
        g.fillStyle = "rgba(255,248,236,.16)";
        g.fill();
        g.strokeStyle = "rgba(255,248,236,.45)";
        g.lineWidth = 1.5;
        g.stroke();
        g.fillStyle = "#fff8ec";
        g.fillText(t, x + 15, y - 2);
        x += w + 10;
      });
    }
  }
  // covers, fanned like records, and Rocco
  if (row.length) {
    const cy = Ht - 218,
      cs = 108;
    g.fillStyle = "#ffe7c2";
    g.font = `italic 400 28px ${F}`;
    g.fillText(
      d.fav.length
        ? "Your favorites"
        : d.liked.length
          ? "Albums you liked"
          : d.me
            ? "Show & Tell picks you heard"
            : "Show & Tell picks",
      P,
      cy - 18
    );
    row.slice(0, 6).forEach((x, i) => {
      g.save();
      g.translate(P + i * (cs - 22) + cs / 2, cy + cs / 2 + 4);
      g.rotate(((i % 2 ? 5 : -6) * Math.PI) / 180);
      g.shadowColor = "rgba(0,0,0,.35)";
      g.shadowBlur = 16;
      g.shadowOffsetY = 7;
      rr(-cs / 2, -cs / 2, cs, cs, 9);
      g.fillStyle = "#fff8ec";
      g.fill();
      g.shadowColor = "transparent";
      const q = cs / 2 - 5;
      if (cov[i]) g.drawImage(cov[i], -q, -q, q * 2, q * 2);
      else {
        g.fillStyle = "#eeb03b";
        g.fillRect(-q, -q, q * 2, q * 2);
        g.beginPath();
        g.arc(0, 0, q * 0.8, 0, 7);
        g.fillStyle = "#2b211a";
        g.fill();
        g.beginPath();
        g.arc(0, 0, q * 0.26, 0, 7);
        g.fillStyle = "#c4552a";
        g.fill();
      }
      g.restore();
    });
  }
  if (rk) {
    const h = 270,
      w = (rk.width / rk.height) * h;
    g.drawImage(rk, Wd - 24 - w, Ht - 8 - h, w, h);
  }
  g.fillStyle = "rgba(255,248,236,.85)";
  g.font = `600 26px ${S}`;
  g.fillText("theburg51.github.io/album-club-crate", P, Ht - 38);
  return new Promise((ok, no) => C.toBlob(b => (b ? ok(b) : no()), "image/png"));
}
async function wrShare() {
  const b = $("wrShare");
  let bl = WR.blob;
  if (!bl) {
    b.textContent = "Making your picture…";
    try {
      bl = await wrCard();
    } catch (e) {
      b.textContent = "Share as a picture";
      return;
    }
    b.textContent = "Share as a picture";
  }
  const f = new File([bl], `album-club-wrapped-${WR.Y}.png`, { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [f] }))
    navigator.share({ files: [f] }).catch(e => {
      (e && e.name === "AbortError") || wrShow(f);
    });
  else wrShow(f);
}
// fallback: show the picture big, with a download button (and press-and-hold to save on phones)
function wrShow(f) {
  const u = URL.createObjectURL(f),
    o = el("div");
  o.className = "wrov";
  o.innerHTML = `<figure><img src="${u}" alt="Your Wrapped picture"><figcaption>Press and hold the picture to save it, or download it.</figcaption><div><a class="xb" href="${u}" download="${f.name}">Download</a><button type="button" class="wrln">Close</button></div></figure>`;
  o.onclick = e => {
    if (e.target === o || e.target.tagName === "BUTTON") {
      o.remove();
      URL.revokeObjectURL(u);
    }
  };
  document.body.append(o);
}
buildWrapped(true);
if (WR.on && location.hash === "#wrapped") setTimeout(() => $("wrapped").scrollIntoView(), 50);
