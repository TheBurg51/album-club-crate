// Share my progress with Nathan (opt-in). When it's on, this phone sends a small update to the club's Google
// Sheet (see tools/progress-sheet.gs): the name picked under Find my turn, join week, how many of the club's
// albums they've heard, and their ratings. It sends when something changes (a few seconds later) and once a day
// on opening the Crate. Turning it off sends a removal, so the Sheet drops their row and ratings.
// Nothing is sent until someone taps Share, and nothing shows at all while SHEET_URL is empty.
const SHEET_URL =
  "https://script.google.com/macros/s/AKfycbz6iz2D6WgRlusc8flDTJp3tdHrH1fPowAGRkz8aGy5-wdbUi6FNwLdOthgUAmkmnAo/exec";
window.crateShareOn = !!SHEET_URL;
// Show & Tell picks go into the Picks tab of Nathan's sheet (help.js "Send my pick"). Fire and forget: the sheet can't answer.
window.cratePick = SHEET_URL
  ? q => {
      let id = store.get("ac.did", null);
      if (!id || !/^[a-z0-9]{12,32}$/.test(id)) {
        id = (
          crypto.randomUUID
            ? crypto.randomUUID().replace(/-/g, "")
            : Math.random().toString(36).slice(2) + Date.now().toString(36)
        ).slice(0, 20);
        store.set("ac.did", id);
      }
      return fetch(SHEET_URL, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify({ k: "crate-1", id, name: store.get("ac.me", null) || "", pick: q })
      });
    }
  : null;
// One-line takes (album notes): sent with the name picked under Find my turn; an empty take removes theirs. Fire and forget.
window.crateTake = SHEET_URL
  ? q => {
      let id = store.get("ac.did", null);
      if (!id || !/^[a-z0-9]{12,32}$/.test(id)) {
        id = (
          crypto.randomUUID
            ? crypto.randomUUID().replace(/-/g, "")
            : Math.random().toString(36).slice(2) + Date.now().toString(36)
        ).slice(0, 20);
        store.set("ac.did", id);
      }
      return fetch(SHEET_URL, {
        method: "POST",
        mode: "no-cors",
        keepalive: true,
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify({ k: "crate-1", id, name: store.get("ac.me", null) || "", take: q })
      });
    }
  : null;
// Club rating totals (only albums at least 3 sharing members rated; no names). Kept 30 minutes so it's one request a visit.
// Club score out of 10: each rating counts ⭐ 10, 👍 8, 😐 5, 👎 1; an album's average is evened out toward the club's
// average (every rating in the sheet, avg10) by 3 ratings, so one rave can't top the list. Worked out here from the sheet's counts (c = [⭐,👍,😐,👎]).
const PTS = [10, 8, 5, 1];
function score10(d) {
  const A = Object.values(d.albums);
  let s = 0,
    n = 0;
  A.forEach(x => {
    x.c.forEach((v, i) => {
      s += v * PTS[i];
      n += v;
    });
  });
  const m = typeof d.avg10 === "number" ? d.avg10 : n ? s / n : 6;
  A.forEach(x => {
    const t = x.c.reduce((a, v, i) => a + v * PTS[i], 0);
    x.s10 = Math.round(((t + 3 * m) / (x.n + 3)) * 10) / 10;
  });
  d.top = Object.keys(d.albums)
    .sort((p, q) => d.albums[q].s10 - d.albums[p].s10 || d.albums[q].n - d.albums[p].n || (p < q ? -1 : 1))
    .slice(0, 25);
  return d;
}
let clubP = null;
window.clubData = () =>
  clubP ||
  (clubP = (async () => {
    const c = store.get("ac.club", null);
    if (c && c.d && !Object.values(c.d.albums || {}).every(x => "s10" in x)) score10(c.d);
    if (c && Date.now() - c.t < 18e5) return c.d;
    if (!SHEET_URL || LITE) return c ? c.d : null;
    try {
      const d = await (await fetch(SHEET_URL + "?club=1", { cache: "no-store" })).json();
      if (d && d.albums) {
        score10(d);
        store.set("ac.club", { t: Date.now(), d });
        return d;
      }
    } catch (e) {}
    return c ? c.d : null;
  })());
// Rotation tab: Nathan adds people to the Show & Tell rotation in the sheet. This only reads that list (nothing is sent),
// at most every 10 minutes, and keeps it for the next visit; core.js uses it in place of the built-in list.
// New names (added at the end of the tab) show up in the name pickers right away, without a reload. Checked at most every 2 minutes,
// so someone you just added sees their name within a couple of minutes of opening the Crate.
safe("rotation from sheet", () => {
  if (!SHEET_URL || LITE) return;
  const t = +localStorage.getItem("ac.rotAt") || 0;
  if (Date.now() - t < 12e4) return;
  fetch(SHEET_URL + "?rot=1", { cache: "no-store" })
    .then(r => r.json())
    .then(j => {
      const r = Array.isArray(j && j.rot)
        ? j.rot
            .filter(x => typeof x === "string" && x.trim())
            .map(x => x.trim().slice(0, 40))
            .slice(0, 200)
        : [];
      try {
        localStorage.setItem("ac.rotAt", String(Date.now()));
        if (r.length > 1) localStorage.setItem("ac.rot", JSON.stringify({ rot: [...new Set(r)] }));
      } catch (e) {}
      const add = r.map(n => RNM[n] || n).filter(n => !ROT.includes(n));
      if (add.length) {
        add.forEach(n => ROT.push(n));
        window.crateDrawTurn && crateDrawTurn();
      }
    })
    .catch(() => {});
});
safe("share progress", () => {
  if (!SHEET_URL) return;
  const SA = matchMedia("(display-mode: standalone)").matches || navigator.standalone,
    IOS =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let id = store.get("ac.did", null);
  if (!id || !/^[a-z0-9]{12,32}$/.test(id)) {
    id = (
      crypto.randomUUID
        ? crypto.randomUUID().replace(/-/g, "")
        : Math.random().toString(36).slice(2) + Date.now().toString(36)
    ).slice(0, 20);
    store.set("ac.did", id);
  }
  const on = () => store.get("ac.share", null) === true,
    who = () => store.get("ac.me", null);
  const byT = new Map([...A, ...NEXT, ...BONUS].map(x => [x.t, x.a]));
  const payload = () => {
    const left = new Set(missedAll().filter(x => !caught.has(x.t)));
    return {
      k: "crate-1",
      id,
      name: who() || "",
      join,
      heard: A.length - [...left].length,
      club: A.length,
      r: Object.entries(VOTE)
        .filter(([t, v]) => typeof v === "number" && byT.has(t))
        .map(([t, v]) => [t, byT.get(t), v]),
      app: SA ? "Home screen" : IOS ? "iPhone Safari" : "Browser",
      week: NEXT[0].w
    };
  };
  const post = b =>
    fetch(SHEET_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(b),
      keepalive: true
    }).then(
      () => true,
      () => false
    );
  let tm = 0,
    again = [];
  // The sheet can't answer back (no-cors), so after turning sharing on, send again a little later too. A quick
  // Stop then Share could otherwise arrive out of order and the removal would land last, leaving them off the sheet.
  const resend = () => {
    again.forEach(clearTimeout);
    again = [15e3, 60e3].map(t => setTimeout(() => on() && send(true), t));
  };
  const send = force => {
    clearTimeout(tm);
    if (!on() || join === null) return;
    const p = payload(),
      h = JSON.stringify(p),
      last = store.get("ac.synch", { h: "", t: 0 });
    if (!force && h === last.h && Date.now() - last.t < 20 * 36e5) return;
    if (navigator.onLine === false) return;
    post(p).then(ok => {
      if (ok) store.set("ac.synch", { h, t: Date.now() });
    });
  };
  const later = () => {
    clearTimeout(tm);
    tm = setTimeout(() => send(), 6000);
  };
  // changes to these mean there's something new to send
  const watch = new Set(["ac.join", "ac.caught", "ac.skip", "ac.vote", "ac.me"]),
    set0 = store.set;
  store.set = function (k, v) {
    const r = set0.call(this, k, v);
    if (watch.has(k)) {
      later();
      k === "ac.me" && draw();
    }
    return r;
  };
  addEventListener("pagehide", () => {
    if (tm) send();
  });

  // the card in Your Crate
  const box = el("div");
  box.className = "shp";
  box.id = "shp";
  $("bks").before(box);
  function draw() {
    if (join === null) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    const s = store.get("ac.share", null),
      n = who();
    if (s === true) {
      box.className = "shp shp-on";
      box.innerHTML = `<span aria-hidden="true">\u{1F4CA}</span><span>Sharing your progress with Nathan${n ? ` as <b>${esc(n)}</b>` : ""} ✓ <button type="button" class="wlink" data-s="off">Stop sharing</button></span>`;
      return;
    }
    if (s === false) {
      box.className = "shp shp-off";
      box.innerHTML = `<span aria-hidden="true">\u{1F4CA}</span><span>Not sharing your progress. <button type="button" class="wlink" data-s="ask">Share it with Nathan</button></span>`;
      return;
    }
    box.className = "shp shp-ask";
    box.innerHTML = `<p><b>\u{1F4CA} Share your progress with Nathan?</b> He’ll see your name, how many albums you’ve heard and your ratings in the club’s sheet. Nobody else sees it, and you can stop any time.</p>
 ${n ? "" : `<label class="myl">I’m <select id="shpN"><option value="">Pick your name</option>${ROT.map(p => `<option>${esc(p)}</option>`).join("")}</select></label>`}
 <div class="shpb"><button type="button" class="xp" data-s="on">Share with Nathan</button><button type="button" class="rcfn" data-s="no">No thanks</button></div><p class="shpm" aria-live="polite"></p>`;
  }
  box.addEventListener("click", e => {
    const b = e.target.closest("[data-s]");
    if (!b) return;
    const a = b.dataset.s;
    if (a === "on") {
      const sel = $("shpN");
      if (sel && !sel.value) {
        box.querySelector(".shpm").textContent = "Pick your name first, so Nathan knows who it is.";
        return sel.focus();
      }
      if (sel) store.set("ac.me", sel.value);
      store.set("ac.share", true);
      draw();
      send(true);
      resend();
      toast("<b>Thanks!</b> Nathan can see your progress now.", "sit");
    } else if (a === "no") {
      store.set("ac.share", false);
      draw();
    } else if (a === "ask") {
      localStorage.removeItem("ac.share");
      draw();
    } else if (a === "off") {
      again.forEach(clearTimeout);
      clearTimeout(tm);
      store.set("ac.share", false);
      post({ k: "crate-1", id, stop: true });
      store.set("ac.synch", { h: "", t: 0 });
      draw();
      toast("Stopped. Your row and ratings are removed from Nathan’s sheet.", "sit");
    }
  });
  draw();
  document.addEventListener("change", e => {
    e.target.closest("#joinSel") && setTimeout(draw, 50);
  });
  // once a day on opening (or right away if something changed while offline)
  setTimeout(() => send(), 4000);
});
