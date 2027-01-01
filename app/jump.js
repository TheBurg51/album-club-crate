// jump menu: highlight the section on screen
// keep the bottom menu's height and the home-screen bar's height in CSS variables so nothing hides behind them
(() => {
  const r = document.documentElement.style,
    j = $("jump"),
    b = $("a2b"),
    set = () => {
      r.setProperty("--jh", j.offsetHeight + "px");
      r.setProperty("--a2h", (b && !b.hidden ? b.offsetHeight : 0) + "px");
    };
  set();
  if (window.ResizeObserver) {
    const o = new ResizeObserver(set);
    o.observe(j);
    b && o.observe(b);
  }
  if (b) new MutationObserver(set).observe(b, { attributes: true, attributeFilter: ["hidden"] });
  addEventListener("resize", set);
})();
// iPhone keyboard: after typing in a box (passphrase, log or list search) the keyboard can leave the page shifted,
// so the bottom tab bar floats halfway up the screen until the next scroll. Once the keyboard is gone, nudge the
// page back into place (scrolling to where it already is resets it).
// Sometimes iPhone also leaves what's on screen out of step with the page after a pinch, which drags the bars
// pinned to the top and bottom into the middle of the screen. At normal zoom, the bars follow what's actually on
// screen (--vvt / --vvb), so they stay put whatever iPhone does.
(() => {
  const v = window.visualViewport,
    r = document.documentElement.style,
    typing = () => document.activeElement?.matches("input,textarea,select");
  const fix = () => {
    if (v && v.scale < 1.01 && !typing() && (v.offsetTop > 1 || innerHeight - v.height > 1))
      scrollTo(scrollX, scrollY);
  };
  document.addEventListener("focusout", e => {
    if (e.target.matches && e.target.matches("input,textarea,select"))
      [60, 350, 700].forEach(t => setTimeout(fix, t));
  });
  // It only steps in once the page has settled: never while a finger is down, and never while the page is stretched
  // past its top or bottom (pull to refresh, the end-of-page bounce), when iPhone reports odd numbers on purpose.
  if (!v) return;
  let raf = 0,
    down = 0;
  const follow = () => {
    raf = 0;
    if (down) return;
    let t = 0,
      b = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    if (v.scale < 1.01 && !typing() && scrollY > 0 && scrollY < max) {
      t = Math.round(v.offsetTop);
      b = Math.round(v.offsetTop + v.height - innerHeight);
      if (t < 2) t = 0;
      if (Math.abs(b) < 2) b = 0;
    }
    r.setProperty("--vvt", t + "px");
    r.setProperty("--vvb", b + "px");
  };
  const q = () => {
      raf || (raf = requestAnimationFrame(follow));
    },
    later = () => setTimeout(q, 450);
  addEventListener(
    "touchstart",
    () => {
      down++;
    },
    { passive: true, capture: true }
  );
  addEventListener(
    "touchend",
    e => {
      if (!e.touches.length) {
        down = 0;
        later();
      }
    },
    { passive: true, capture: true }
  );
  addEventListener(
    "touchcancel",
    () => {
      down = 0;
      later();
    },
    { passive: true, capture: true }
  );
  v.addEventListener("scroll", q);
  v.addEventListener("resize", q);
  addEventListener("scroll", q, { passive: true });
  addEventListener("pageshow", later);
  document.addEventListener("focusout", later);
  q();
})();
// While the keyboard is up (typing in a box on a phone or tablet), tuck the bars pinned to the top and bottom away.
// iPhone moves what's on screen around the keyboard, and bars pinned to the screen edges can't keep up, so they
// jumped around mid-screen. They slide back once the keyboard closes. Switching boxes doesn't flash them back.
(() => {
  if (!matchMedia("(pointer:coarse)").matches) return;
  const h = document.documentElement,
    kb = e =>
      e &&
      e.matches &&
      e.matches(
        "textarea,input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=range]):not([type=file])"
      );
  let t = 0;
  document.addEventListener("focusin", e => {
    if (kb(e.target)) {
      clearTimeout(t);
      h.classList.add("kbd");
    }
  });
  document.addEventListener("focusout", e => {
    if (kb(e.target)) {
      clearTimeout(t);
      t = setTimeout(() => {
        if (!kb(document.activeElement)) h.classList.remove("kbd");
      }, 250);
    }
  });
})();
// highlight the tab for the section you're in: the last section whose top has passed about a third of the way down the screen.
// A section whose tab is hidden (the turntable on phones) keeps the tab before it lit.
(() => {
  const links = [...Q(".jump a")],
    secs = links.map(a => $(a.hash.slice(1))),
    nav = $("jump"),
    phone = () => innerWidth <= 640;
  let cur = null,
    raf = 0,
    lock = null,
    lockT = 0;
  const setCur = a => {
    if (!a || a === cur) return;
    cur && cur.classList.remove("on");
    cur = a;
    a.classList.add("on");
    if (!phone()) a.scrollIntoView({ inline: "nearest", block: "nearest" });
  };
  const secAt = () => {
    const y = innerHeight * 0.35;
    let i = 0;
    secs.forEach((x, k) => {
      if (x && x.offsetParent !== null && x.getBoundingClientRect().top < y) i = k;
    });
    return i;
  };
  const hd = $("chd"),
    h1 = document.querySelector(".mast h1"),
    chs = $("chs"),
    hs = [...Q("main h2")];
  let lastSub = "";
  // the slim top bar on phones: shows once the big title has scrolled away, with the name of the part of the page you're in under "The Crate"
  const head = () => {
    const on = phone() && !!h1 && h1.getBoundingClientRect().bottom < 40;
    hd.classList.toggle("on", on);
    hd.inert = !on;
    if (!on) return;
    // Every part of the page has a name: the last heading scrolled past, or (above the first one, e.g. the holiday banner)
    // the next heading coming up. Headings are re-read each time, since some (Your Wrapped) are drawn later.
    let t = "";
    for (const h of Q("main h2")) {
      if (h.offsetParent === null) continue;
      const n = h.dataset.sub || h.textContent.trim();
      if (!n) continue;
      if (h.getBoundingClientRect().top < hd.offsetHeight + 24) t = n;
      else {
        if (!t) t = n;
        break;
      }
    }
    if (t !== lastSub) {
      lastSub = t;
      swapSub(t);
    }
  };
  // the section name fades and slides instead of snapping: the old one lifts away, the new one rises in, and
  // "The Crate" glides to the middle when there's no section name (the space for it stays, so nothing jumps)
  let subT = 0;
  const tw = chs.parentElement;
  tw.classList.toggle("nosub", !chs.textContent);
  function swapSub(t) {
    clearTimeout(subT);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      chs.textContent = t;
      tw.classList.toggle("nosub", !t);
      return;
    }
    if (!chs.textContent) {
      chs.textContent = t;
      chs.classList.add("from");
      void chs.offsetWidth;
      chs.classList.remove("from");
      tw.classList.toggle("nosub", !t);
      return;
    }
    chs.classList.add("out");
    tw.classList.toggle("nosub", !t);
    subT = setTimeout(() => {
      chs.textContent = t;
      chs.classList.remove("out");
      chs.classList.add("from");
      void chs.offsetWidth;
      chs.classList.remove("from");
    }, 160);
  }
  // the ? and Share in the bar do the same as the ones at the top of the page
  $("chdHelp").onclick = () => window.crateFaq?.();
  $("chdShare").onclick = () => $("shareBtn").click();
  hd.addEventListener(
    "click",
    e =>
      !e.target.closest(".chb") &&
      scrollTo({
        top: 0,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
      })
  );
  const pick = () => {
    raf = 0;
    head();
    if (lock) return;
    let i = secAt();
    while (i > 0 && !links[i].offsetParent) i--;
    setCur(links[i]);
    slide();
  };
  // tapping a tab: light it straight away and hold it while the page scrolls there, so the highlight doesn't walk through every section on the way
  const hold = a => {
    lock = a;
    setCur(a);
    slide();
    clearTimeout(lockT);
    lockT = setTimeout(() => {
      lock = null;
      pick();
    }, 1200);
  };
  // Swipe on a phone: scroll far enough that the rating buttons sit above the nav bar, not just the heading at the top
  const go = t => {
    const b = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      r = t.id === "s-rate" && phone() && $("rUndo")?.closest(".rund");
    if (r && !$("rDeck").classList.contains("done")) {
      const top = t.getBoundingClientRect().top + scrollY - 62,
        lim = Math.min($("jump").getBoundingClientRect().top, innerHeight) - 12;
      return scrollTo({ top: Math.max(top, r.getBoundingClientRect().bottom + scrollY - lim), behavior: b });
    }
    t.scrollIntoView({ behavior: b });
  };
  window.goSec = go;
  links.forEach(a =>
    a.addEventListener("click", e => {
      hold(a);
      const t = $(a.hash.slice(1));
      if (!t || e.defaultPrevented) return;
      e.preventDefault();
      go(t);
      history.replaceState(history.state, "", a.hash);
    })
  );
  addEventListener(
    "scroll",
    () => {
      if (lock) {
        clearTimeout(lockT);
        lockT = setTimeout(() => {
          lock = null;
          pick();
        }, 180);
      }
      raf || (raf = requestAnimationFrame(pick));
    },
    { passive: true }
  );
  // phones: a bubble under the lit tab that slides between tabs, and can be dragged along the bar like iOS
  const ind = el("span");
  ind.className = "jind";
  ind.setAttribute("aria-hidden", "true");
  nav.prepend(ind);
  let lx = -1,
    lw = -1;
  const place = (x, w) => {
    ind.style.translate = `${x}px 0`;
    ind.style.width = w + "px";
  };
  const slide = () => {
    if (!cur || !phone() || drag) return;
    const x = cur.offsetLeft,
      w = cur.offsetWidth;
    if (x === lx && w === lw) return;
    lx = x;
    lw = w;
    place(x, w);
    if (!ind.classList.contains("ready"))
      requestAnimationFrame(() => requestAnimationFrame(() => ind.classList.add("ready")));
    else if (ind.classList.contains("press")) {
      ind.classList.add("moving");
      clearTimeout(mvT);
      mvT = setTimeout(settle, down ? 720 : 360);
    }
  };
  let mvT = 0;
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => {
      lx = -1;
      slide();
    });
    links.forEach(l => ro.observe(l));
  }
  new MutationObserver(() =>
    requestAnimationFrame(() => {
      lx = -1;
      slide();
    })
  ).observe(nav, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
  let drag = false,
    x0 = 0,
    down = false,
    hov = null,
    moved = false;
  const vis = () => links.filter(l => l.offsetParent),
    barX = cx => {
      const r = nav.getBoundingClientRect();
      return ((cx - r.left) * nav.offsetWidth) / (r.width || 1) - nav.clientLeft;
    },
    under = cx => {
      const x = barX(cx);
      return (
        vis().find(l => x >= l.offsetLeft && x < l.offsetLeft + l.offsetWidth) ||
        (x < 0 ? vis()[0] : vis().at(-1))
      );
    };
  links.forEach(l => (l.draggable = false));
  nav.addEventListener("dragstart", e => e.preventDefault());
  nav.addEventListener("contextmenu", e => {
    if (phone()) e.preventDefault();
  });
  let pt = 0;
  const settle = () => {
    if (down || drag) return;
    clearTimeout(mvT);
    ind.classList.remove("press", "moving");
    nav.classList.remove("pressing");
    if (hov) {
      hov.classList.remove("hov");
      hov = null;
    }
    lx = -1;
    slide();
    ind.classList.remove("moving");
  };
  const unpress = wait => {
    clearTimeout(pt);
    pt = setTimeout(() => {
      if (!ind.classList.contains("moving")) settle();
    }, wait);
  };
  nav.addEventListener(
    "pointerdown",
    e => {
      if (!phone() || e.button) return;
      down = true;
      moved = false;
      x0 = e.clientX;
      clearTimeout(pt);
      ind.classList.add("press");
      nav.classList.add("pressing");
      const t = under(e.clientX);
      if (t) {
        hov && hov.classList.remove("hov");
        hov = t;
        t.classList.add("hov");
      }
      if (t && t !== cur) {
        lx = -1;
        place(t.offsetLeft, t.offsetWidth);
      }
    },
    { passive: true }
  );
  nav.addEventListener("pointermove", e => {
    if (!down || !cur) return;
    if (!drag) {
      if (Math.abs(e.clientX - x0) < 8) return;
      drag = moved = true;
      try {
        nav.setPointerCapture(e.pointerId);
      } catch (_) {}
      ind.classList.add("drag");
    }
    const w = cur.offsetWidth,
      vs = vis(),
      min = vs[0].offsetLeft,
      max = vs.at(-1).offsetLeft + vs.at(-1).offsetWidth - w;
    place(Math.max(min, Math.min(max, barX(e.clientX) - w / 2)), w);
    const h = under(e.clientX);
    if (h !== hov) {
      hov && hov.classList.remove("hov");
      hov = h;
      h && h.classList.add("hov");
    }
  });
  const end = e => {
    if (!down) return;
    down = false;
    unpress(drag ? 0 : 150);
    if (!drag) return;
    drag = false;
    ind.classList.remove("drag");
    hov && hov.classList.remove("hov");
    const t = under(e.clientX);
    hov = null;
    lx = -1;
    if (t) {
      hold(t);
      const s = $(t.hash.slice(1));
      s && go(s);
      history.replaceState(null, "", t.hash);
    } else slide();
  };
  nav.addEventListener("pointerup", end);
  nav.addEventListener("pointercancel", e => {
    down = false;
    unpress(0);
    lx = -1;
    requestAnimationFrame(slide);
    if (drag) {
      drag = false;
      ind.classList.remove("drag");
      hov && hov.classList.remove("hov");
      hov = null;
      lx = -1;
      slide();
    }
  });
  nav.addEventListener(
    "click",
    e => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    },
    true
  );
  // iPhone browsers: right after a refresh or a toolbar change, a tap drawn on the bar can be delivered to whatever is behind it
  // (e.g. the favorite star on this week's album). Catch any click inside the bar's area that didn't land on the bar and send it to the right tab.
  const inBar = (x, y) => {
    const r = nav.getBoundingClientRect();
    return r.height > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };
  for (const ev of ["pointerdown", "pointerup", "click"])
    addEventListener(
      ev,
      e => {
        if (!phone() || !e.isTrusted || nav.contains(e.target) || !inBar(e.clientX, e.clientY)) return;
        const top = document.elementFromPoint(e.clientX, e.clientY);
        if (!top || !nav.contains(top)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (ev === "click") {
          const t = under(e.clientX);
          t && t.click();
        }
      },
      true
    );
  const resync = () => {
    lock = null;
    down = drag = false;
    ind.classList.remove("press", "drag");
    nav.classList.remove("pressing");
    hov && hov.classList.remove("hov");
    hov = null;
    lx = -1;
    cur && cur.classList.remove("on");
    cur = null;
    pick();
  };
  addEventListener("resize", () => {
    lx = -1;
    pick();
  });
  addEventListener("load", pick);
  addEventListener("pageshow", resync);
  document.addEventListener("visibilitychange", () => {
    document.visibilityState === "visible" && resync();
  });
  pick();
})();
const lost = [];
for (let w = 1; w < lastWeek; w++) groups[w] || lost.push(w);
$("lost").closest("p").hidden = !lost.length;
if (lost.length)
  $("lost").textContent =
    lost.length > 1 ? `Weeks ${lost.slice(0, -1).join(", ")} and ${lost.at(-1)} are` : `Week ${lost[0]} is`;
