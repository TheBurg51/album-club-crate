// Last Week's Verdict (under This Week's Albums) and one-line takes (album notes), both from the club data in sync.js.
// Takes stay hidden until you've rated the album yourself, so nobody's opinion colors yours.
safe("club verdict + takes", () => {
  if (!window.clubData) return;
  const lb = ["⭐", "👍", "😐", "👎"],
    nm = ["favorite", "liked", "fine", "not for me"],
    PT = [10, 8, 5, 1],
    all = [...A, ...NEXT, ...BONUS],
    byK = new Map(all.map(x => [x.t + "|" + x.a, x]));
  const mine = () => store.get("ac.takes", {}),
    rated = t => typeof VOTE[t] === "number";
  // how split the club was: spread of the ratings on the 10-point scale
  const spread = c => {
    const n = c.reduce((a, v) => a + v, 0);
    if (n < 3) return 0;
    const m = c.reduce((a, v, i) => a + v * PT[i], 0) / n;
    return Math.sqrt(c.reduce((a, v, i) => a + v * (PT[i] - m) ** 2, 0) / n);
  };
  // ---- Last Week's Verdict ----
  const lw = NEXT[0].w - 1,
    last = A.filter(x => x.w === lw);
  if (last.length) {
    const box = el("div");
    box.className = "vdc";
    box.id = "vdc";
    $("twb").after(box);
    const draw = d => {
      const ab = (d && d.albums) || {};
      const rows = last
        .map(x => {
          const c = ab[x.t + "|" + x.a],
            my = VOTE[x.t];
          return `<li class="vdr" data-n="${esc(x.t + "|" + x.a)}"><i class="cv sm" data-k="${esc(key(x))}"></i><span class="vda"><a class="tt ttl" href="#">${esc(x.t)}</a><span class="ar">${esc(x.a)}</span>${
            c
              ? `<span class="tpc">${c.c
                  .map((v, j) => (v ? `<span title="${nm[j]}">${lb[j]} ${v}</span>` : ""))
                  .filter(Boolean)
                  .join(" ")}</span>`
              : ""
          }</span>${c && c.s10 != null ? `<span class="vds"><b>${c.s10.toFixed(1)}</b><small>/10</small></span>` : `<span class="vdw">${typeof my === "number" ? "Waiting on a few more ratings" : "Not enough ratings yet"}</span>`}</li>`;
        })
        .join("");
      const sc = last.map(x => [x, ab[x.t + "|" + x.a]]).filter(r => r[1] && r[1].s10 != null);
      let line = "";
      if (sc.length) {
        const sp = sc.map(([x, c]) => [x, spread(c.c)]).sort((p, q) => q[1] - p[1]);
        line =
          sp[0][1] >= 3
            ? `The club was split on <b>${esc(sp[0][0].t)}</b>.`
            : sc.length > 1
              ? `<b>${esc(sc.sort((p, q) => q[1].s10 - p[1].s10)[0][0].t)}</b> came out on top.`
              : "";
      }
      const todo = last.filter(x => !rated(x.t)).length;
      box.innerHTML = `<div class="vdh"><h3>Last Week's Verdict</h3><span class="eyebrow">Week ${lw}</span></div><ul class="vdl">${rows}</ul><p class="vdf">${line ? line + " " : ""}${join !== null && todo ? `Rate ${todo === last.length && todo > 1 ? "them" : "it"} to add your vote and read the club’s takes.` : "Tap an album to read the club’s takes."}</p>`;
      typeof paintArt === "function" && paintArt();
    };
    draw(null);
    clubData()
      .then(draw)
      .catch(() => {});
    box.addEventListener("click", e => {
      const li = e.target.closest(".vdr");
      if (!li) return;
      e.preventDefault();
      window.openNotes && openNotes(li.dataset.n, li.querySelector("a.ttl"), null);
    });
    document.addEventListener(
      "click",
      e => {
        e.target.closest(".vt button") &&
          setTimeout(
            () =>
              clubData()
                .then(draw)
                .catch(() => {}),
            50
          );
      },
      true
    );
  }
  // ---- takes in album notes ----
  const P = $("ndCl");
  if (!P) return;
  const T = el("div");
  T.className = "ndTk";
  T.id = "ndTk";
  T.hidden = true;
  P.after(T);
  const draw = () => {
    const k = $("ndT").dataset.k;
    const x = k && byK.get(k);
    if (!x || !window.crateTake) {
      T.hidden = true;
      return;
    }
    clubData()
      .then(d => {
        if ($("ndT").dataset.k !== k) return;
        // only once the sheet's script knows about takes (an older one would read a take as a progress update)
        if (!d || !d.takes) {
          T.hidden = true;
          return;
        }
        const me = store.get("ac.me", null),
          my = mine()[k] || "";
        const ts = ((d && d.takes && d.takes[k]) || []).filter(([n, s]) => !(my && n === me && s === my));
        const n = ts.length + (my ? 1 : 0);
        if (!rated(x.t)) {
          T.innerHTML = `<p class="tkl"><span aria-hidden="true">🔒</span> ${n ? `${n} take${n === 1 ? "" : "s"} from the club.` : "No takes yet."} Rate it to ${n ? "read them" : "add the first one"}.</p>`;
          T.hidden = false;
          return;
        }
        T.innerHTML = `<h4>Club Takes</h4>${ts.length || my ? `<ul class="tkL">${my ? `<li class="tkMe"><q>${esc(my)}</q> <span>— you</span></li>` : ""}${ts.map(([w, s]) => `<li><q>${esc(s)}</q> <span>— ${esc(w)}</span></li>`).join("")}</ul>` : `<p class="tkl">No takes yet. Be the first.</p>`}
  <form class="tkF" id="tkF"><label for="tkI">${my ? "Change your take" : "Your take, in a line"}</label>${me ? "" : `<select id="tkN" aria-label="Your name"><option value="">Pick your name</option>${ROT.map(p => `<option>${esc(p)}</option>`).join("")}</select>`}<div class="tkR"><input id="tkI" maxlength="140" autocomplete="off" enterkeyhint="send" placeholder="What stuck with you?" value="${esc(my)}"><button type="submit" class="xb">${my ? "Update" : "Post"}</button></div>${my ? `<button type="button" class="wlink" id="tkDel">Remove my take</button>` : ""}<p class="tkm" aria-live="polite"></p></form>`;
        T.hidden = false;
        const send = s => {
          const sel = $("tkN");
          if (sel && !sel.value) {
            T.querySelector(".tkm").textContent = "Pick your name first, so the club knows who said it.";
            sel.focus();
            return;
          }
          if (sel) store.set("ac.me", sel.value);
          const m = mine();
          s ? (m[k] = s) : delete m[k];
          store.set("ac.takes", m);
          crateTake({ album: x.t, artist: x.a, text: s });
          draw();
          toast(s ? "<b>Posted.</b> The club sees it after they rate it." : "Your take is removed.");
        };
        $("tkF").onsubmit = e => {
          e.preventDefault();
          const s = $("tkI").value.replace(/\s+/g, " ").trim().slice(0, 140);
          if (!s) {
            T.querySelector(".tkm").textContent = "Type a line first.";
            return;
          }
          send(s);
        };
        $("tkDel") && ($("tkDel").onclick = () => send(""));
      })
      .catch(() => {
        T.hidden = true;
      });
  };
  new MutationObserver(() => {
    const t = $("ndT").textContent,
      a = $("ndA").textContent.split(" \u00b7 ")[0];
    const k = t + "|" + a;
    if ($("ndT").dataset.k !== k) {
      $("ndT").dataset.k = k;
      T.hidden = true;
      draw();
    }
  }).observe($("ndA"), { childList: true, characterData: true, subtree: true });
  document.addEventListener(
    "click",
    e => {
      e.target.closest("#ndR .vt button") && setTimeout(draw, 30);
    },
    true
  );
  $("ndlg").addEventListener("close", () => {
    $("ndT").dataset.k = "";
  });
});
