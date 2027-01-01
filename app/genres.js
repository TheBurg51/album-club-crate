// Your Taste: what genres, sub-genres and traits (lyrics, production, vocals, feel) someone's ratings lean toward,
// from tags.json (one entry per club album: g = genre, s = sub-genres, t = traits). "The Club" does the same with club scores.
// Scores: Favorite 10, Liked 8, It was fine 5, Not for me 1, averaged per tag and pulled toward your overall average (one album's worth).
safe("taste", () => {
  const S = $("s-genres"),
    B = $("tasteB"),
    SW = $("tasteSw");
  if (!S) return;
  const CAT = [
    ["Lyrics", ["Storytelling", "Confessional", "Political", "Wordplay", "Playful"]],
    [
      "Production",
      [
        "Sample-Based",
        "Synth-Heavy",
        "Guitar-Driven",
        "Lush & Orchestral",
        "Lo-Fi & Raw",
        "Polished",
        "Experimental",
        "Live Band"
      ]
    ],
    [
      "Vocals",
      [
        "Big Voice",
        "Falsetto",
        "Rapped",
        "Smooth & Soulful",
        "Deadpan",
        "Raw & Shouted",
        "Ethereal",
        "Harmonies"
      ]
    ],
    [
      "Feel",
      [
        "Danceable",
        "Mellow",
        "Dark & Moody",
        "High-Energy",
        "Atmospheric",
        "Funky",
        "Groove",
        "Sad",
        "Joyful"
      ]
    ]
  ];
  const PTS = { 2: 10, 1: 8, 0: 5, "-1": 1 },
    MIN = 5,
    EM = { 2: "⭐", 1: "👍", 0: "😐", "-1": "👎" };
  let TAGS = null,
    view = store.get("ac.tastev", "me"),
    club = null,
    open = null,
    more = !!store.get("ac.tastex", false);
  const albums = () => A.filter(x => TAGS[x.t + "|" + x.a]);
  // rated albums with points for the chosen view
  const rated = () =>
    view === "club"
      ? club
        ? albums()
            .map(x => {
              const c = club.albums[x.t + "|" + x.a];
              return c && c.n >= (club.min || 3) ? { x, p: c.s10, lab: c.s10.toFixed(1) } : null;
            })
            .filter(Boolean)
        : []
      : albums()
          .filter(x => typeof VOTE[x.t] === "number")
          .map(x => ({ x, p: PTS[VOTE[x.t]], lab: EM[VOTE[x.t]] }));
  const score = rs => {
    const M = rs.reduce((s, r) => s + r.p, 0) / rs.length,
      by = new Map();
    rs.forEach(r => {
      const g = TAGS[r.x.t + "|" + r.x.a],
        dec = Math.floor(r.x.y / 10) * 10;
      [
        ["d", (dec < 2000 ? "’" + String(dec).slice(2) : dec) + "s"],
        ["g", g.g],
        ...g.s.map(v => ["s", v]),
        ...g.t.map(v => ["t", v])
      ].forEach(([k, v]) => {
        const id = k + ":" + v;
        by.has(id) || by.set(id, { k, v, rs: [] });
        by.get(id).rs.push(r);
      });
    });
    by.forEach(o => {
      o.n = o.rs.length;
      o.sc = (o.rs.reduce((s, r) => s + r.p, 0) + M) / (o.n + 1);
    });
    return { M, by };
  };
  const chip = (o, M) =>
    `<button type="button" class="tchip${o.sc >= M + 0.5 ? " up" : o.sc <= M - 1 ? " dn" : ""}" data-id="${esc(o.k + ":" + o.v)}" aria-expanded="${open === o.k + ":" + o.v}" >${esc(o.v)}<small aria-hidden="true">${o.sc.toFixed(1)}</small><span class="sr">, ${o.sc.toFixed(1)} out of 10 from ${o.n} album${o.n === 1 ? "" : "s"}</span></button>`;
  const list = (by, k, min) => [...by.values()].filter(o => o.k === k && o.n >= min);
  function draw() {
    if (!TAGS) return;
    const rs = rated(),
      me = view !== "club";
    SW.hidden = !club;
    SW.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === view));
    $("gtasteH").textContent = me ? "Your Taste" : "The Club’s Taste";
    if (rs.length < MIN) {
      const n = rs.length;
      B.innerHTML = me
        ? `<p class="tsm">Rate at least ${MIN} albums and the Crate will work out what you like: genres, sub-genres, and what grabs you in the lyrics, production and vocals. You’ve rated <b>${n}</b> so far. Use the 👎 😐 👍 ⭐ on any album card.</p><div class="track"><i style="width:${(n / MIN) * 100}%"></i></div>`
        : `<p class="tsm">Not enough club ratings yet. Check back once a few more albums have 3+ ratings.</p>`;
      return;
    }
    const { M, by } = score(rs),
      gen = (list(by, "g", 2).length >= 2 ? list(by, "g", 2) : list(by, "g", 1)).sort((a, b) => b.sc - a.sc),
      sub = list(by, "s", 2)
        .filter(o => o.sc >= M)
        .sort((a, b) => b.sc - a.sc),
      tr = list(by, "t", 2);
    const best = c => {
      const l = tr.filter(o => CAT.find(x => x[0] === c)[1].includes(o.v)).sort((a, b) => b.sc - a.sc),
        up = l.filter(o => o.sc >= M);
      return up.length ? up : l.slice(0, 1);
    };
    const tops = CAT.map(([c]) => [c, best(c)]),
      lead = sub.filter(o => o.sc >= M).slice(0, 2),
      pick = c => {
        const b = tops.find(x => x[0] === c)[1][0];
        return b && b.sc >= M ? b.v.toLowerCase() : null;
      };
    const bits = [
      pick("Lyrics") && `<b>${esc(pick("Lyrics"))}</b> lyrics`,
      pick("Production") && `<b>${esc(pick("Production"))}</b> production`,
      pick("Vocals") && `<b>${esc(pick("Vocals"))}</b> vocals`
    ].filter(Boolean);
    const sum = `${me ? "You lean toward" : "The club leans toward"} ${lead.length ? lead.map(o => `<b>${esc(o.v)}</b>`).join(" and ") : `<b>${esc(gen[0].v)}</b>`}${bits.length ? `, with ${bits.length > 1 ? bits.slice(0, -1).join(", ") + " and " + bits.at(-1) : bits[0]}` : ""}.`;
    const low = [...gen, ...sub, ...tr]
      .filter(o => o.n >= 2 && o.sc <= M - 1)
      .sort((a, b) => a.sc - b.sc)
      .slice(0, 4);
    // try next: club albums you haven't rated, scored by how well their tags did for you
    let next = [];
    if (me) {
      const heard = new Set(rs.map(r => r.x.t));
      next = albums()
        .filter(x => !heard.has(x.t))
        .map(x => {
          const g = TAGS[x.t + "|" + x.a],
            ids = ["g:" + g.g, ...g.s.map(v => "s:" + v), ...g.t.map(v => "t:" + v)]
              .map(i => by.get(i))
              .filter(o => o && o.n >= 2);
          const p = ids.length ? ids.reduce((s, o) => s + o.sc, 0) / ids.length : 0,
            why = ids
              .filter(o => o.sc >= M + 0.3)
              .sort((a, b) => b.sc - a.sc)
              .slice(0, 2)
              .map(o => {
                if (o.k !== "t") return o.v.toLowerCase();
                const c = CAT.find(x => x[1].includes(o.v))[0];
                return (
                  o.v.toLowerCase() +
                  (c === "Lyrics"
                    ? " lyrics"
                    : c === "Production"
                      ? " production"
                      : c === "Vocals"
                        ? " vocals"
                        : "")
                );
              });
          return { x, p, why };
        })
        .filter(o => o.why.length)
        .sort((a, b) => b.p - a.p)
        .slice(0, 3);
    }
    B.innerHTML = `<p class="tsum">${sum}</p>
 <h3>Genres</h3><ul class="tbars">${gen
   .slice(0, 7)
   .map(
     o =>
       `<li><button type="button" class="tbar" data-id="${esc("g:" + o.v)}" aria-expanded="${open === "g:" + o.v}"><span class="tgn">${esc(o.v)}</span><span class="tgb"><i style="width:${o.sc * 10}%"></i></span><span class="tgv">${o.sc.toFixed(1)}<small> · ${o.n} album${o.n === 1 ? "" : "s"}</small></span></button></li>`
   )
   .join("")}</ul>
 ${next.length ? `<h3>Try Next</h3><ul class="tnext">${next.map(o => `<li><button type="button" class="tn" data-n="${esc(o.x.t + "|" + o.x.a)}"><b>${esc(o.x.t)}</b><span class="ar">${esc(o.x.a)}</span><small>Because you like ${o.why.map(esc).join(" and ")}</small></button></li>`).join("")}</ul>` : ""}
 <button type="button" class="tmoreB" id="tasteMoreB" aria-expanded="${more}" aria-controls="tasteMore">${more ? "Hide the full breakdown" : "See the full breakdown"}<span aria-hidden="true">${more ? "▴" : "▾"}</span><small>Eras, sub-genres, lyrics, production, vocals, feel</small></button>
 <div id="tasteMore"${more ? "" : " hidden"}>
 ${(() => {
   const ds = list(by, "d", 2).sort((a, b) => b.sc - a.sc);
   return ds.length > 1 ? `<h3>Eras</h3><div class="tchips">${ds.map(o => chip(o, M)).join("")}</div>` : "";
 })()}
 ${
   sub.length
     ? `<h3>Sub-Genres That Hit</h3><div class="tchips">${sub
         .slice(0, 6)
         .map(o => chip(o, M))
         .join("")}</div>`
     : ""
 }
 <h3>What Grabs You</h3><div class="tcats">${tops
   .map(([c, l]) =>
     l.length
       ? `<div class="tcat"><span class="tcn">${c}</span><div class="tchips">${l
           .slice(0, 3)
           .map(o => chip(o, M))
           .join("")}</div></div>`
       : ""
   )
   .join("")}</div>
 ${low.length ? `<h3>${me ? "Less Your Thing" : "Less the Club’s Thing"}</h3><div class="tchips">${low.map(o => chip(o, M)).join("")}</div>` : ""}
 </div>
 <div class="tdet" id="tasteD" aria-live="polite"></div>
 <p class="tfoot">Based on ${rs.length} ${me ? "albums you’ve rated" : "albums with 3+ club ratings"}. Scores are out of 10. Tap any tag to see the albums behind it.</p>`;
    if (open) det(by);
  }
  // tap a tag: show the albums behind it with your rating (or the club score)
  function det(by) {
    const d = $("tasteD"),
      o = open && by.get(open);
    if (!d) return;
    if (!o) {
      d.innerHTML = "";
      return;
    }
    const c = B.querySelector(`[data-id="${CSS.escape(open)}"]`),
      box = c && c.closest(".tcat,.tbars,.tchips");
    box && box.after(d);
    d.innerHTML = `<div class="tdi"><b>${esc(o.v)}</b> · ${o.sc.toFixed(1)}/10 from ${o.n} album${o.n === 1 ? "" : "s"}<ul>${o.rs
      .sort((a, b) => b.p - a.p)
      .map(
        r =>
          `<li><button type="button" class="tn" data-n="${esc(r.x.t + "|" + r.x.a)}"><span class="tr">${r.lab}</span><b>${esc(r.x.t)}</b><span class="ar">${esc(r.x.a)}</span></button></li>`
      )
      .join("")}</ul></div>`;
  }
  B.addEventListener("click", e => {
    if (e.target.closest("#tasteMoreB")) {
      more = !more;
      store.set("ac.tastex", more);
      if (!more && open && !open.startsWith("g:")) open = null;
      draw();
      $("tasteMoreB").focus({ preventScroll: true });
      return;
    }
    const n = e.target.closest(".tn");
    if (n) {
      window.openNotes && openNotes(n.dataset.n, n, null);
      return;
    }
    const c = e.target.closest("[data-id]");
    if (!c) return;
    open = open === c.dataset.id ? null : c.dataset.id;
    const rs = rated();
    draw();
    const t = B.querySelector(`[data-id="${CSS.escape(c.dataset.id)}"]`);
    t && t.focus({ preventScroll: true });
    open &&
      $("tasteD").scrollIntoView({
        block: "nearest",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
      });
  });
  SW.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    view = b.dataset.v;
    store.set("ac.tastev", view);
    open = null;
    draw();
  });
  // redraw after any rating (album cards, swipe deck, notes)
  document.addEventListener(
    "click",
    e => {
      if (e.target.closest(".rb,.vt button,.sw button,[data-vote]")) setTimeout(draw, 120);
    },
    true
  );
  const load = () =>
    fetch("tags.json")
      .then(r => {
        if (!r.ok) throw 0;
        return r.json();
      })
      .then(d => {
        TAGS = d;
        draw();
        window.clubData &&
          clubData()
            .then(c => {
              if (c && c.albums) {
                club = c;
                draw();
              }
            })
            .catch(() => {});
      })
      .catch(() => {
        B.innerHTML = '<p class="tsm">Couldn’t load the genre tags. Check your connection.</p>';
      });
  "IntersectionObserver" in window
    ? (() => {
        const io = new IntersectionObserver(
          es => {
            if (es.some(e => e.isIntersecting)) {
              io.disconnect();
              load();
            }
          },
          { rootMargin: "400px" }
        );
        io.observe(S);
      })()
    : load();
  // one short line for Club Wrapped ("Alternative Hip-Hop & Art Rock · political lyrics, synth-heavy production"), or null if not enough ratings yet
  window.crateTasteLine = () => {
    if (!TAGS) return null;
    const v0 = view;
    view = "me";
    const rs = rated();
    view = v0;
    if (rs.length < MIN) return null;
    const { M, by } = score(rs),
      all = [...by.values()];
    const top = (k, f = () => true) =>
        all.filter(o => o.k === k && o.n >= 2 && o.sc >= M && f(o)).sort((a, b) => b.sc - a.sc),
      inC = c => o => CAT.find(x => x[0] === c)[1].includes(o.v);
    const lead = top("s")
        .slice(0, 2)
        .map(o => o.v),
      g = top("g")[0],
      ly = top("t", inC("Lyrics"))[0],
      pr = top("t", inC("Production"))[0];
    const head = lead.length ? lead.join(" & ") : g ? g.v : null;
    if (!head) return null;
    const tail = [ly && ly.v.toLowerCase() + " lyrics", pr && pr.v.toLowerCase() + " production"]
      .filter(Boolean)
      .join(", ");
    return head + (tail ? " \u00b7 " + tail : "");
  };
  // Wrapped reads crateTasteLine, so load the tags early (small file) and redraw Wrapped once they're in
  const early = () => {
    if (TAGS) return;
    fetch("tags.json")
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (d && !TAGS) {
          TAGS = d;
          window.WRB && safe("wrapped", () => WRB(false));
        }
      })
      .catch(() => {});
  };
  "requestIdleCallback" in window ? requestIdleCallback(early, { timeout: 3000 }) : setTimeout(early, 1500);
  window.crateTaste = draw;
});
