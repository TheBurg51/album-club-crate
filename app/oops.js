// if part of the page breaks, say so once with the fix, instead of the section just going missing
(() => {
  let shown = 0;
  window.crateOops = () => {
    if (shown++) return;
    const go = () =>
      setTimeout(() => {
        const m =
          "<b>Part of the page didn’t load.</b> Pull down to refresh. Still broken? Open \u201cSomething not working?\u201d at the very bottom and tap Reset it.";
        try {
          toast(m, "side");
        } catch (e) {
          const d = document.createElement("div");
          d.className = "toast on";
          d.innerHTML = m;
          document.body.append(d);
          setTimeout(() => d.remove(), 7000);
        }
      }, 1200);
    document.readyState === "complete" ? go() : addEventListener("load", go);
  };
  addEventListener("error", e => {
    const f = (e.filename || "").split(/[?#]/)[0];
    if (e.target === window && e.message !== "Script error." && (!f || f === location.href.split(/[?#]/)[0]))
      crateOops();
  });
})();
// light / dark: Auto follows the phone; Light or Dark is remembered on this device
(() => {
  const btns = [...document.querySelectorAll(".thm button")],
    R = document.documentElement,
    mt = [...document.querySelectorAll('meta[name="theme-color"]')];
  const set = (t, save) => {
    if (t === "light" || t === "dark") {
      R.dataset.theme = t;
      R.style.colorScheme = t;
    } else {
      delete R.dataset.theme;
      R.style.colorScheme = "";
      t = "auto";
    }
    btns.forEach(b => b.setAttribute("aria-pressed", b.dataset.thm === t));
    mt.forEach(m => {
      const dk = /dark/.test(m.getAttribute("media") || "") || m.dataset.dk;
      m.dataset.dk = dk ? "1" : "";
      m.setAttribute(
        "media",
        t === "auto"
          ? `(prefers-color-scheme: ${dk ? "dark" : "light"})`
          : (t === "dark") === !!dk
            ? "all"
            : "not all"
      );
    });
    if (save)
      try {
        t === "auto"
          ? localStorage.removeItem("ac.theme")
          : localStorage.setItem("ac.theme", JSON.stringify(t));
      } catch (e) {}
  };
  let cur = "auto";
  try {
    cur = JSON.parse(localStorage.getItem("ac.theme")) || "auto";
  } catch (e) {}
  set(cur);
  btns.forEach(b => (b.onclick = () => set(b.dataset.thm, true)));
})();
// Share button at the top: opens the phone's share sheet with the Crate's link, or copies the link where there's no share sheet
(() => {
  const b = document.getElementById("shareBtn");
  if (!b) return;
  const url = location.origin + location.pathname,
    msg = (h, t) => {
      try {
        toast(h, t);
      } catch (e) {}
    };
  b.onclick = async () => {
    const d = {
      title: "The Crate · Album of the Week Club",
      text: "Follow along with our Album of the Week club as we work through Rolling Stone’s 500 Greatest Albums.",
      url
    };
    if (navigator.share) {
      try {
        await navigator.share(d);
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      msg("<b>Link copied.</b> Paste it anywhere to share the Crate.", "peek");
    } catch (e) {
      msg(`<b>Share the Crate:</b> ${url}`, "peek");
    }
  };
})();
// offline copy: a service worker saves the page and its files on this device (see sw.js). ?reset removes it and everything it saved.
(() => {
  if (!("serviceWorker" in navigator) || !/^https:|^http:\/\/localhost/.test(location.href)) return;
  // reset: drop the saved copy and reload fresh. Your crate (join week, ticks, ratings) is kept.
  const reset = () => {
    try {
      sessionStorage.setItem("ac.after", "reset");
      localStorage.removeItem("ac.art2");
      localStorage.removeItem("ac.src");
    } catch (e) {}
    const b = document.getElementById("resetBtn");
    b && (b.textContent = "Resetting…");
    Promise.all([
      navigator.serviceWorker.getRegistrations().then(rs => Promise.all(rs.map(r => r.unregister()))),
      caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k))))
    ])
      .catch(() => {})
      .finally(() => location.replace(location.pathname));
  };
  document.getElementById("resetBtn").onclick = reset;

  if (/[?&]reset\b/.test(location.search)) return reset();
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
})();
// after a refresh or reset, say which one happened
addEventListener("load", () => {
  let a = null;
  try {
    a = sessionStorage.getItem("ac.after");
    sessionStorage.removeItem("ac.after");
  } catch (e) {}
  if (!a) return;
  const msg =
    a === "reset"
      ? "<b>Fresh start.</b> The saved copy was cleared and the Crate reloaded from scratch. Your ticks and ratings are safe."
      : "<b>\u21bb Refreshed.</b> You\u2019re on the latest Crate. Still acting up? \u201cSomething not working?\u201d at the very bottom has a reset.";
  setTimeout(() => {
    try {
      toast(msg, a === "reset" ? "sit" : undefined);
    } catch (e) {
      const d = document.createElement("div");
      d.className = "toast on";
      d.innerHTML = msg;
      document.body.append(d);
      setTimeout(() => d.remove(), 5000);
    }
  }, 400);
});
// fresh content: home-screen apps on iPhone have no reload button and can show a saved copy, so give them ways to refresh
(() => {
  const $ = id => document.getElementById(id),
    SA = matchMedia("(display-mode: standalone)").matches || navigator.standalone,
    me = [...document.scripts].find(x => x.textContent.includes("const NEXT" + "=["))?.textContent || "",
    // the code and styles are separate files now, so a new version of any of them (a new ?v= stamp) also counts as an update
    mine = [...document.querySelectorAll('script[src^="app/"],link[href^="app/"]')].map(
      e => e.getAttribute("src") || e.getAttribute("href")
    );
  const spin = () => {
      $("ptr").style.opacity = 1;
      $("ptr").classList.add("ready", "go");
      $("ptr").style.transition = "transform .3s cubic-bezier(.2,.9,.3,1),background .15s";
      $("ptr").style.transform = "translateY(18px) scale(1)";
    },
    // a real reload: fade the page out first so the swap doesn't flicker
    hardReload = () => {
      try {
        sessionStorage.setItem("ac.after", "refresh");
      } catch (e) {}
      document.documentElement.classList.add("leaving");
      setTimeout(() => location.reload(), 180);
      setTimeout(() => document.documentElement.classList.remove("leaving"), 4000);
    },
    reload = () => {
      spin();
      fetch(location.pathname, { cache: "reload" })
        .catch(() => {})
        .finally(hardReload);
    },
    // pull to refresh: check for a newer page first. If nothing changed, skip the reload (it's the jumpy part on iPhone) and just say so.
    pullRefresh = async () => {
      spin();
      const t0 = Date.now();
      let fresh = null,
        saved = null;
      try {
        const r = await fetch(location.pathname, { cache: "reload" });
        if (r.ok) fresh = await r.text();
      } catch (e) {}
      // the copy the service worker saved when this page loaded
      try {
        const c = await caches.match("./");
        saved = c ? await c.text() : null;
      } catch (e) {}
      if (fresh && saved && fresh === saved) {
        await new Promise(r => setTimeout(r, Math.max(0, 650 - (Date.now() - t0))));
        const pi = $("ptr");
        pi.classList.remove("go", "ready");
        pi.style.transition = "transform .35s cubic-bezier(.2,.9,.3,1),opacity .25s,background .15s";
        pi.style.transform = "";
        pi.style.opacity = "";
        pi.firstChild.style.rotate = "";
        try {
          toast("<b>\u21bb You\u2019re up to date.</b> Nothing new on the Crate since you opened it.");
        } catch (e) {}
        return;
      }
      hardReload();
    };
  $("updGo").onclick = reload;
  $("rfb").onclick = reload;
  let last = Date.now();
  const check = async () => {
    if (!me || !/^https?:/.test(location.protocol)) return;
    if (document.hidden) return;
    try {
      const r = await fetch(location.pathname, { cache: "no-cache" });
      if (r.ok) {
        const t = await r.text();
        if (!t.includes(me) || mine.some(u => !t.includes(u))) $("upd").hidden = false;
      }
    } catch (e) {}
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && Date.now() - last > 30000) {
      last = Date.now();
      check();
    }
  });
  setInterval(check, 600000);
  if (!SA) return;
  check();
  // pull to refresh: only from the very top, only for a mostly-downward pull (not sideways drags on the tab bar or swipe deck).
  // The spinner moves at about the same rate as iOS's own rubber-band and eases back if you let go early.
  let y0 = null,
    x0 = 0,
    d = 0,
    live = false;
  const pi = $("ptr"),
    PULL = 110,
    ease = "transform .3s cubic-bezier(.2,.9,.3,1),background .15s";
  addEventListener(
    "touchstart",
    e => {
      live = false;
      d = 0;
      y0 =
        scrollY <= 0 &&
        e.touches.length === 1 &&
        !e.target.closest(".rec,.deck,.rdeck,input,select,textarea,#jump,.wel,.wrov,dialog") &&
        !document.querySelector("dialog[open]")
          ? e.touches[0].clientY
          : null;
      x0 = e.touches[0].clientX;
    },
    { passive: true }
  );
  addEventListener(
    "touchmove",
    e => {
      if (y0 == null) return;
      const t = e.touches[0],
        dy = t.clientY - y0,
        dx = t.clientX - x0;
      if (!live) {
        if ((Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) || dy < -4 || scrollY > 0) {
          y0 = null;
          return;
        }
        if (dy < 8) return;
        live = true;
        pi.style.transition = "background .15s";
      }
      d = Math.max(0, dy);
      const p = Math.min(d / PULL, 1);
      pi.style.opacity = Math.max(0, Math.min(1, (d - 16) / 50));
      pi.style.transform = `translateY(${Math.round(p * 18)}px) scale(${(0.4 + 0.6 * p).toFixed(3)})`;
      pi.firstChild.style.rotate = Math.round(p * 270) + "deg";
      pi.classList.toggle("ready", d >= PULL);
    },
    { passive: true }
  );
  const back = () => {
    pi.style.transition = ease + ",opacity .25s";
    pi.style.transform = "";
    pi.style.opacity = "";
    pi.firstChild.style.rotate = "";
    pi.classList.remove("ready");
  };
  addEventListener(
    "touchend",
    () => {
      if (live && d >= PULL) pullRefresh();
      else if (live) back();
      y0 = null;
      d = 0;
      live = false;
    },
    { passive: true }
  );
  addEventListener(
    "touchcancel",
    () => {
      live && back();
      y0 = null;
      d = 0;
      live = false;
    },
    { passive: true }
  );
})();
