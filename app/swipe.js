// Swipe your crate: a Tinder-style deck of heard-but-unrated albums. Right = like, left = not for me.
const RT = { hist: [], busy: false, rev: null };
// Review mode: go back through the albums you gave a 👍 (from before 😐 It was fine existed) and re-rate them.
// RT.rev holds the ones already looked at this time, so each shows once; Undo puts the old rating back.
function rateList() {
  if (join === null) return [];
  if (RT.rev) {
    const seen = new Set();
    return A.slice()
      .reverse()
      .filter(x => VOTE[x.t] === 1 && !RT.rev.has(x.t) && !seen.has(x.t) && seen.add(x.t));
  }
  const left = new Set(missedAll().filter(x => !caught.has(x.t))),
    newest = Math.max(...A.map(x => x.w)),
    seen = new Set();
  return A.slice()
    .reverse()
    .filter(x => !left.has(x) && x.w !== newest && !(x.t in VOTE) && !seen.has(x.t) && seen.add(x.t));
}
function rateCard(x, i) {
  return `<div class="rc" data-t="${esc(x.t)}" style="--i:${i}"${i ? ' aria-hidden="true"' : " data-top"}><i class="cv" data-k="${esc(key(x))}"></i><span class="rst ryes">Liked it</span><span class="rst rno">Nope</span><span class="rst rfv">Favorite</span><div class="rct"><b>${esc(x.t)}</b><span>${esc(x.a)}</span><small>${x.y}${x.r ? ` · #${x.r} on the list` : x.st ? ` · ${esc(x.st)}’s pick` : " · off the list"} · ${x.w ? "week " + x.w : "April warm-up"}</small></div></div>`;
}
function rateBuild() {
  if (RT.busy) return;
  const L = rateList(),
    d = $("rDeck"),
    liked = Object.values(VOTE).filter(v => v === 1).length,
    favs = Object.values(VOTE).filter(v => v === 2).length,
    nope = Object.values(VOTE).filter(v => v === -1).length,
    meh = Object.values(VOTE).filter(v => v === 0).length,
    tonly = false,
    show = join !== null && (L.length > 0 || RT.hist.length > 0 || tonly || !!RT.rev);
  $("s-rate").classList.toggle("tonly", tonly);
  $("rateH").textContent = tonly ? "Your Taste" : "Swipe Your Crate";
  const jl0 = document.querySelector('#jump a[href="#s-rate"]');
  jl0 &&
    (jl0.querySelectorAll("span").forEach(x => (x.textContent = tonly ? "Taste" : "Swipe")),
    jl0.setAttribute("aria-label", tonly ? "Taste" : "Swipe"));
  $("rRev").hidden = !RT.rev;
  $("rMiss").hidden = !!RT.rev;
  $("s-rate").classList.toggle("reviewing", !!RT.rev);
  $("s-rate").hidden = !show;
  $("s-rate").classList.toggle("alldone", !L.length);
  const jl = document.querySelector('#jump a[href="#s-rate"]');
  jl && (jl.hidden = !show || !L.length);
  if (!show) return;
  $("rateSub").textContent = RT.rev
    ? L.length
      ? `${L.length} 👍 to review`
      : "All reviewed"
    : L.length
      ? `${L.length} to rate`
      : "All rated";
  if (join === null) {
    $("rateSub").textContent = "";
    d.classList.add("done");
    d.innerHTML = `<div class="rdone"><img src="img/rocco-peek.webp?v=4" alt="Rocco peeking over a pillow"><b>Which albums have you heard?</b><span>Pick the week you joined in Your Crate (and untick anything you missed), then the albums you\u2019ve heard show up here to swipe.</span><a class="xb" href="#s-crate">Go to Your Crate</a></div>`;
    $("s-rate").classList.add("alldone");
    $("rUndo").disabled = true;
    return;
  }
  const anyHeard = A.some(x => !missedAll().includes(x) || caught.has(x.t));
  d.classList.toggle("done", !L.length);
  d.innerHTML = L.length
    ? L.slice(0, 3)
        .reverse()
        .map((x, j, a) => rateCard(x, a.length - 1 - j))
        .join("")
    : RT.rev
      ? `<div class="rdone"><img src="img/rocco-sit.webp?v=4" alt="Rocco sitting pretty"><b>All your 👍 albums are reviewed.</b><span>${favs ? `${favs} favorite${favs === 1 ? "" : "s"} · ` : ""}${liked} liked · ${meh} fine · ${nope} not for you.</span><button type="button" class="xb" data-rev="off">Done</button></div>`
      : `<div class="rdone"><img src="img/rocco-sit.webp?v=4" alt="Rocco sitting pretty"><b>${anyHeard ? "Every album you’ve heard is rated." : "Nothing to rate yet."}</b><span>${anyHeard ? `${favs ? `${favs} favorite${favs === 1 ? "" : "s"} · ` : ""}${liked} liked${meh ? ` · ${meh} fine` : ""} · ${nope} not for you. New ones show up here as you listen.${liked ? `</span><button type="button" class="xb" data-rev="on">Review my ${liked} 👍 albums</button><span>` : ""}` : "Tick off albums you’ve heard in Your Crate and they’ll show up here."}</span></div>`;
  $("rNo").disabled =
    $("rYes").disabled =
    $("rFav").disabled =
    $("rMeh").disabled =
    $("rMiss").disabled =
      !L.length;
  $("rUndo").disabled = !RT.hist.length;
  paintArt();
  const top = d.querySelector(".rc[data-top]");
  top && rateDrag(top);
}
function rateVote(t, v, el) {
  if (RT.busy) return;
  RT.busy = true;
  const prev = vOf(t);
  VOTE[t] = v;
  v === -1 && nope(t);
  store.set("ac.vote", VOTE);
  if (RT.rev) {
    RT.rev.add(t);
    RT.hist.push({ t, prev });
  } else RT.hist.push(t);
  syncVotes();
  navigator.vibrate?.(12);
  $("rLive").textContent =
    `${v === 2 ? "Favorite" : v > 0 ? "Liked" : v === 0 ? "It was fine" : "Not for you"}: ${t}`;
  const c = el || $("rDeck").querySelector(".rc[data-top]");
  const done = () => {
    RT.busy = false;
    rateBuild();
    safe("taste", () => window.TB && TB());
    renderBadges();
    safe("wrapped", () => window.WRB && WRB(false));
  };
  if (!c || matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
  c.style.transition = "transform .35s ease-in,opacity .35s";
  c.style.transform =
    v === 2
      ? "translateY(-120%) scale(1.05) rotate(-4deg)"
      : v === 0
        ? "translateY(110%) scale(.92)"
        : `translate(${v * 130}vw,${(c._dy || 0) - 40}px) rotate(${v * 30}deg)`;
  c.style.opacity = 0;
  c.classList.add(v === 2 ? "fv" : v > 0 ? "yes" : v === 0 ? "meh" : "no");
  setTimeout(done, v >= 2 || v === 0 ? 420 : 320);
}
function rateDrag(c) {
  let x0 = 0,
    y0 = 0,
    t0 = 0,
    dx = 0,
    on = false;
  const t = c.dataset.t;
  c.onpointerdown = e => {
    if (RT.busy) return;
    on = true;
    x0 = e.clientX;
    y0 = e.clientY;
    t0 = e.timeStamp;
    dx = 0;
    c.setPointerCapture(e.pointerId);
    c.style.transition = "none";
  };
  c.onpointermove = e => {
    if (!on) return;
    dx = e.clientX - x0;
    const dy = (e.clientY - y0) * 0.3;
    c._dy = dy;
    c.style.transform = `translate(${dx}px,${dy}px) rotate(${dx / 14}deg)`;
    c.style.setProperty("--y", Math.max(0, Math.min(1, dx / 110)));
    c.style.setProperty("--n", Math.max(0, Math.min(1, -dx / 110)));
  };
  c.onpointerup = c.onpointercancel = e => {
    if (!on) return;
    on = false;
    if (e.type === "pointerup" && Math.abs(dx) < 8 && Math.abs(e.clientY - y0) < 8) {
      if (e.timeStamp - (RT.tap || 0) < 320) {
        RT.tap = 0;
        c.style.transition = "";
        c.style.transform = "";
        return rateVote(t, 2, c);
      }
      RT.tap = e.timeStamp;
    }
    const v = Math.abs(dx) / Math.max(1, e.timeStamp - t0);
    if (e.type === "pointerup" && (Math.abs(dx) > 110 || (v > 0.6 && Math.abs(dx) > 40)))
      rateVote(t, dx > 0 ? 1 : -1, c);
    else {
      c.style.transition = "transform .3s cubic-bezier(.3,1.5,.5,1)";
      c.style.transform = "";
      c.style.setProperty("--y", 0);
      c.style.setProperty("--n", 0);
    }
  };
}
$("rYes").innerHTML = $("rNo").innerHTML = TH;
$("rFav").innerHTML = TS;
$("rMeh").innerHTML = TM;
$("rMeh").onclick = () => {
  const c = $("rDeck").querySelector(".rc[data-top]");
  c && rateVote(c.dataset.t, 0, c);
};
$("rFav").onclick = () => {
  const c = $("rDeck").querySelector(".rc[data-top]");
  c && rateVote(c.dataset.t, 2, c);
};
$("rYes").onclick = () => {
  const c = $("rDeck").querySelector(".rc[data-top]");
  c && rateVote(c.dataset.t, 1, c);
};
$("rNo").onclick = () => {
  const c = $("rDeck").querySelector(".rc[data-top]");
  c && rateVote(c.dataset.t, -1, c);
};
// Haven't heard it: back into the Back Catalog (untick a pre-join album, or mark a since-joining one as missed)
const heardIt = (t, on) => {
  const x = A.find(a => a.t === t);
  if (!x) return;
  if (x.w < join) on ? caught.add(t) : caught.delete(t);
  else {
    caught.delete(t);
    on ? skip.delete(t) : skip.add(t);
  }
  save();
  buildList();
  paint();
};
function rateMiss(t, c) {
  if (RT.busy) return;
  RT.busy = true;
  RT.hist.push({ miss: t });
  navigator.vibrate?.(12);
  $("rLive").textContent = `Added to your Back Catalog: ${t}`;
  const done = () => {
    RT.busy = false;
    heardIt(t, false);
    toast(`<b>${esc(t)}</b> is in your Back Catalog now.`);
  };
  if (!c || matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
  c.style.transition = "transform .35s ease-in,opacity .35s";
  c.style.transform = "scale(.6)";
  c.style.opacity = 0;
  setTimeout(done, 360);
}
$("rMiss").onclick = () => {
  const c = $("rDeck").querySelector(".rc[data-top]");
  c && rateMiss(c.dataset.t, c);
};
$("rUndo").onclick = () => {
  const t = RT.hist.pop();
  if (t === undefined) return;
  if (t.miss) {
    heardIt(t.miss, true);
    $("rLive").textContent = `Undid: ${t.miss}`;
    return;
  }
  if (t.t) {
    VOTE[t.t] = t.prev;
    RT.rev && RT.rev.delete(t.t);
    store.set("ac.vote", VOTE);
    syncVotes();
    $("rLive").textContent = `Undid: ${t.t}`;
    rateBuild();
    return;
  }
  delete VOTE[t];
  store.set("ac.vote", VOTE);
  syncVotes();
  safe("taste", () => window.TB && TB());
  $("rLive").textContent = `Undid: ${t}`;
  rateBuild();
  safe("wrapped", () => window.WRB && WRB(false));
};
$("rDeck").onkeydown = e => {
  const k = { ArrowRight: "rYes", ArrowLeft: "rNo", ArrowUp: "rFav", ArrowDown: "rMeh" }[e.key];
  if (k) {
    e.preventDefault();
    $(k).click();
  }
};
window.RB = () => {
  try {
    rateBuild();
  } catch (e) {
    $("s-rate").hidden = true;
    throw e;
  }
};
safe("swipe", RB);

// start / leave review mode (from the done card, the banner, or the "new rating" card)
window.rateReview = on => {
  RT.rev = on ? new Set() : null;
  RT.hist = [];
  rateBuild();
  if (on)
    setTimeout(() => {
      const t = $("s-rate");
      window.goSec ? goSec(t) : t.scrollIntoView({ behavior: "smooth" });
    }, 120);
};
document.addEventListener("click", e => {
  const b = e.target.closest("[data-rev]");
  if (b) rateReview(b.dataset.rev === "on");
});
// One-time heads-up for members who rated before 😐 It was fine existed: what's new, and a way to fix old 👍s.
safe("meh news", () => {
  if (join === null || store.get("ac.mehNews", false)) return;
  const n = Object.values(VOTE).filter(v => v === 1).length;
  if (!n) {
    store.set("ac.mehNews", true);
    return;
  }
  const show = () => {
    if (document.querySelector(".wel") || document.hidden) return setTimeout(show, 4000);
    store.set("ac.mehNews", true);
    const o = el("div");
    o.className = "wel";
    o.setAttribute("role", "dialog");
    o.setAttribute("aria-modal", "true");
    o.setAttribute("aria-labelledby", "mehH");
    o.innerHTML = `<div class="welc mehn"><img src="img/rocco-sit.webp?v=4" alt="" class="mehr"><h2 id="mehH">New Rating: 😐 It Was Fine</h2>
  <p>For albums that didn’t grab you either way. It sits between 👎 Not for me and 👍 Liked, everywhere you rate.</p>
  <p>Gave a 👍 to something that was really just okay? You can change it. You have <b>${n}</b> 👍 album${n === 1 ? "" : "s"} to look back over, one swipe each.</p>
  <div class="shpb"><button type="button" class="xp" data-m="go">Review my 👍 albums</button><button type="button" class="rcfn" data-m="no">Maybe later</button></div>
  <p class="mehs">You can also change any rating by tapping the album in the Log.</p></div>`;
    const close = () => {
        o.remove();
        document.removeEventListener("keydown", k);
      },
      k = e => {
        e.key === "Escape" && close();
      };
    document.addEventListener("keydown", k);
    o.addEventListener("click", e => {
      const b = e.target.closest("[data-m]");
      if (b) {
        close();
        b.dataset.m === "go" && setTimeout(() => rateReview(true), 250);
        return;
      }
      if (e.target === o) close();
    });
    document.body.append(o);
    o.querySelector("[data-m=go]").focus({ preventScroll: true });
  };
  setTimeout(show, 2500);
});
