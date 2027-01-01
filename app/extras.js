// quality of life: Undo on cheers, a backup nudge, "New" since your last visit, and log search
document.addEventListener("click", e => {
  const b = e.target.closest(".tundo");
  if (!b) return;
  const t = b.dataset.t;
  caught.has(t) ? caught.delete(t) : skip.add(t);
  save();
  redo();
  $("toast").classList.remove("on");
  setTimeout(() => toast(`Undone. <b>${esc(t)}</b> is back on your list.`), 250);
});
// backup: everything lives in this browser, so after a handful of changes offer a backup link (at most once a week, until they make one)
function bkSize() {
  return caught.size + skip.size + Object.keys(VOTE).length;
}
function bkMark() {
  store.set("ac.bk", { n: bkSize(), t: Date.now(), s: Date.now() });
  document.querySelector(".bkn")?.remove();
}
function bkNudge() {
  if (join === null || document.querySelector(".bkn,.wel")) return;
  const b = store.get("ac.bk", { n: 0, t: 0, s: 0 });
  if (bkSize() - b.n < 5 || Date.now() - b.s < 7 * 864e5) return;
  const o = el("div");
  o.className = "bkn";
  o.setAttribute("role", "status");
  o.innerHTML = `<span class="bki" aria-hidden="true">\u{1F4BE}</span><p><b>Back up your crate?</b> Your ticks and ratings only live in this ${matchMedia("(display-mode: standalone)").matches || navigator.standalone ? "home-screen app" : "browser"}. A backup link brings them back on any device.</p><div><button type="button" class="xb" id="bkGo">Save a backup</button><button type="button" class="wlink" id="bkNo">Later</button></div>`;
  // sits in Your Crate, above the backup card, rather than pinned over the bottom of every screen
  const at = $("bks") || $("xfer");
  if (!at) return;
  at.before(o);
  $("bkNo").onclick = () => {
    store.set("ac.bk", { ...b, s: Date.now() });
    o.remove();
  };
  $("bkGo").onclick = () => {
    o.remove();
    window.crateSave ? crateSave() : null;
  };
}
setTimeout(() => safe("backup", bkNudge), 4000);
document.addEventListener("change", e => {
  e.target.closest("#catch,#sinceList,#joinSel") && setTimeout(() => safe("backup", bkNudge), 1800);
});
document.addEventListener(
  "click",
  e => {
    e.target.closest(".vt button,.rb") && setTimeout(() => safe("backup", bkNudge), 1800);
  },
  true
);
// "New" since your last visit: this week's albums, and log weeks you haven't seen yet. Kept for a few hours so a reload doesn't lose it.
(() => {
  const cur = NEXT[0].w,
    st = store.get("ac.seen", null),
    now = Date.now();
  let from = null;
  if (st === null) {
    store.set("ac.seen", { w: cur, t: now });
    return;
  }
  if (st.w < cur) {
    from = st.w;
    store.set("ac.seen", { w: cur, t: now, from });
  } else if (st.from != null && now - st.t < 6 * 36e5) from = st.from;
  if (from === null) return;
  $("twWhen").insertAdjacentHTML("beforeend", ' <span class="newt">New</span>');
  Q("#log .lwk").forEach(a => {
    const w = +(a.querySelector(".lwh b").textContent.match(/\d+/) || [0])[0];
    if (w > from && w < cur) {
      a.classList.add("isnew");
      a.querySelector(".lwh b").insertAdjacentHTML("afterend", '<span class="newt">New</span>');
    }
  });
})();
// search the log
(() => {
  const q = $("logQ"),
    lk = $("logLiked"),
    L = $("log"),
    mb = $("logMore");
  const run = () => {
    $("logLikedL").hidden = join === null;
    const v = q.value.trim().toLowerCase(),
      only = lk.checked && join !== null,
      on = !!v || only,
      wm = v.match(/^(?:wk|week)\s*(\d+)$/);
    let hits = 0;
    L.classList.toggle("srch", on);
    mb.style.display = on ? "none" : "";
    Q("#log .lwk").forEach(a => {
      const wn = +(a.querySelector(".lwh b").textContent.match(/\d+/) || [0])[0];
      let any = 0;
      a.querySelectorAll(".la").forEach(r => {
        const t = r.querySelector(".vt")?.dataset.t,
          ok =
            (!v || (wm ? wn === +wm[1] : r.textContent.toLowerCase().includes(v))) && (!only || VOTE[t] > 0);
        r.classList.toggle("nomatch", on && !ok);
        ok && any++;
      });
      a.classList.toggle("nomatch", on && !any);
      hits += on ? any : 0;
    });
    Q("#log .lm").forEach(h => {
      let n = h.nextElementSibling,
        vis = false;
      while (n && !n.classList.contains("lm")) {
        if (!n.classList.contains("nomatch")) vis = true;
        n = n.nextElementSibling;
      }
      h.classList.toggle("nomatch", on && !vis);
    });
    $("logCount").textContent = on
      ? hits
        ? `${hits} album${hits === 1 ? "" : "s"}`
        : "Nothing in the log matches that."
      : "";
  };
  q.oninput = run;
  lk.onchange = run;
  window.LS = run;
  run();
})();
// Album notes: The Vibe, Best Paired With, Why it's important, Who it influenced, from notes.json ("Album|Artist").
// notes.json only ever holds albums whose week has started (the Sunday update adds each week's when it goes live).
safe("album notes", () => {
  const dl = $("ndlg");
  let NO = null;
  const all = [...A, ...NEXT, ...(typeof BONUS !== "undefined" ? BONUS : [])],
    find = k => all.find(x => x.t + "|" + x.a === k);
  const load = () =>
    NO
      ? Promise.resolve(NO)
      : fetch("notes.json", { cache: "no-cache" })
          .then(r => {
            if (!r.ok) throw 0;
            return r.json();
          })
          .then(d => (NO = d));
  const F = [
    ["v", "The vibe"],
    ["p", "Best paired with"],
    ["w", "Why it\u2019s important"],
    ["i", "Who it influenced"]
  ];
  let back = null,
    dismiss = () => dl.close();
  // while the sheet is open the page behind it can't scroll: html gets overflow:hidden, and touches on the backdrop (or past the ends of the sheet's own scroll) are cancelled for older iPhones
  const lock = () => document.documentElement.classList.add("ndopen"),
    unlock2 = () => document.documentElement.classList.remove("ndopen");
  {
    const nd = dl.querySelector(".nd"),
      phone = matchMedia("(max-width:640px)");
    let y0 = 0,
      ty = 0,
      t0 = 0,
      dy = 0,
      drag = false,
      fromBody = false;
    // phones: drag the sheet down to dismiss it (from the grabber/header at any time, or from the body once it's scrolled to the top), like an iOS sheet
    const snap = () => {
      dl.classList.remove("drag");
      dl.style.transition = "transform .3s cubic-bezier(.2,.9,.3,1)";
      dl.style.transform = "";
      setTimeout(() => (dl.style.transition = ""), 320);
    };
    dismiss = () => {
      if (!phone.matches || !dl.open) return dl.close();
      dl.classList.remove("drag");
      dl.style.transition = "transform .22s cubic-bezier(.4,0,1,1)";
      dl.style.transform = "translateY(105%)";
      setTimeout(() => {
        dl.close();
        dl.style.transition = dl.style.transform = "";
      }, 220);
    };
    dl.addEventListener(
      "touchstart",
      e => {
        y0 = ty = e.touches[0].clientY;
        t0 = e.timeStamp;
        dy = 0;
        drag = false;
        fromBody = nd.contains(e.target);
      },
      { passive: true }
    );
    dl.addEventListener(
      "touchmove",
      e => {
        const y = e.touches[0].clientY,
          step = y - ty;
        ty = y;
        dy = y - y0;
        if (phone.matches && !drag && dy > 6 && (!fromBody || nd.scrollTop <= 0) && e.touches.length === 1) {
          drag = true;
          y0 = y - 1;
          dy = 1;
          dl.classList.add("drag");
        }
        if (drag) {
          e.preventDefault();
          dl.style.transform = `translateY(${Math.max(0, dy)}px)`;
          return;
        }
        if (!nd.contains(e.target)) return e.preventDefault();
        const top = nd.scrollTop <= 0,
          end = nd.scrollTop + nd.clientHeight >= nd.scrollHeight - 1;
        if ((step > 0 && top) || (step < 0 && end)) e.preventDefault();
      },
      { passive: false }
    );
    dl.addEventListener(
      "touchend",
      e => {
        if (!drag) return;
        drag = false;
        const v = dy / Math.max(1, e.timeStamp - t0);
        dy > Math.min(140, dl.offsetHeight * 0.25) || (v > 0.55 && dy > 40) ? dismiss() : snap();
      },
      { passive: true }
    );
    dl.addEventListener(
      "touchcancel",
      () => {
        if (drag) {
          drag = false;
          snap();
        }
      },
      { passive: true }
    );
  }
  const open = async (k, btn, pk) => {
    back = btn;
    const P = $("ndP");
    P.hidden = !pk;
    if (pk) {
      $("ndPd").onclick = () => {
        dismiss();
        pk.done();
      };
      $("ndPa").onclick = () => {
        dismiss();
        setTimeout(pk.again, 240);
      };
    }
    const x = find(k),
      [t, a] = k.split("|");
    $("ndT").textContent = t;
    $("ndA").textContent = a + (x && x.y ? " \u00b7 " + x.y : "");
    $("ndE").textContent = x
      ? (x.r ? `#${x.r} on the list` : x.st ? `${x.st}\u2019s Show & Tell` : "Off the list") +
        (x.w ? ` \u00b7 Week ${x.w}` : x.w === 0 ? " \u00b7 Warm-up" : "")
      : "";
    $("ndR").innerHTML = x && typeof vt === "function" ? vt(x) : "";
    // the club's combined ratings, once enough sharing members have rated it (totals only)
    {
      const P = $("ndCl");
      P.hidden = true;
      window.clubData &&
        clubData()
          .then(d => {
            const c = d && d.albums[t + "|" + a];
            if (!c || $("ndT").textContent !== t) return;
            const lb = ["⭐", "👍", "😐", "👎"],
              nm = ["favorite", "liked", "fine", "not for me"];
            P.innerHTML =
              `<b>The club</b> ` +
              c.c
                .map((v, i) => (v ? `<span title="${nm[i]}">${lb[i]} ${v}</span>` : ""))
                .filter(Boolean)
                .join(" · ") +
              ` <small>${c.n} ratings${c.s10 != null ? ` · ${c.s10.toFixed(1)}/10` : ""}</small>`;
            P.hidden = false;
          })
          .catch(() => {});
    }
    const L = $("ndL"),
      row = btn.closest(".twc,.la,.spc");
    L.href = (row?.querySelector("a.ttl") || row?.querySelector("a.tt"))?.href || "#";
    const cv = row?.querySelector(".cv"),
      C = $("ndC");
    C.replaceChildren(...(cv ? [cv.cloneNode(true)] : []));
    typeof showArt === "function" && C.querySelectorAll("[data-k]").forEach(showArt);
    const u =
      (x && typeof ART !== "undefined" && ART[key(x)]) ||
      (cv && cv.classList.contains("art") && (cv.style.backgroundImage.match(/url\("?([^")]+)/) || [])[1]);
    C.dataset.u = u || "";
    C.disabled = !u;
    C.dataset.alt = `Cover of ${t} by ${a}`;
    $("ndB").innerHTML = "<dd>Loading\u2026</dd>";
    if (!dl.open) {
      lock();
      dl.showModal();
    }
    try {
      const n = (await load())[k];
      {
        const O = $("ndO");
        O.hidden = !(n && n.o);
        O.textContent = n && n.o ? "From " + n.o : "";
      }
      const ln =
        x &&
        NEXT.concat(typeof BONUS !== "undefined" ? BONUS : []).includes(x) &&
        typeof LINER !== "undefined" &&
        LINER[t];
      $("ndB").innerHTML =
        (ln ? `<div class="ndln"><dt>Liner note</dt><dd>${esc(ln)}</dd></div>` : "") +
        (n
          ? F.filter(([f]) => n[f])
              .map(([f, l]) => `<div><dt>${l}</dt><dd>${esc(n[f])}</dd></div>`)
              .join("")
          : ln
            ? ""
            : "<dd>No notes for this one yet.</dd>");
    } catch (e) {
      $("ndB").innerHTML = "<dd>Couldn\u2019t load the notes. Pull down to refresh and try again.</dd>";
    }
  };
  // tap an album's cover or title (this week's cards and the log) to open its notes; the sheet has the Listen link. Ctrl/cmd-click still opens the stream.
  // where each of this week's artists is from (notes.json "o"), under the artist on the cards
  load()
    .then(N =>
      Q("#tw .twc[data-n],#twb .twc[data-n]").forEach(c => {
        const o = N[c.dataset.n] && N[c.dataset.n].o,
          ar = c.querySelector(".ar");
        if (o && ar && !c.querySelector(".twO")) {
          const s = el("span");
          s.className = "twO";
          s.textContent = "From " + o;
          ar.after(s);
        }
      })
    )
    .catch(() => {});
  window.openNotes = open;
  document.addEventListener("click", e => {
    const a =
      e.target.closest(".twc a.cvl,.twc a.ttl,.la a.lac,.la a.ttl,.spc a.tt,.spc .cv") ||
      (!e.target.closest(".vt,button,input,a,label") && e.target.closest(".la")?.querySelector("a.ttl"));
    if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const row = a.closest("[data-n]");
    if (!row) return;
    e.preventDefault();
    open(
      row.dataset.n,
      row.querySelector("a.ttl") || row.querySelector("a.tt") || a,
      row.classList.contains("spc") && $("spDone")
        ? { done: () => $("spDone").click(), again: () => $("spin").click() }
        : null
    );
  });
  Q(".twc a.ttl,.la a.ttl").forEach(a => {
    a.setAttribute("aria-haspopup", "dialog");
    a.removeAttribute("target");
  });
  $("ndX").onclick = () => dismiss();
  // tap the cover for a full-screen, sharper copy (Apple serves bigger sizes of the same picture); tap anywhere to close
  {
    const z = $("zdlg"),
      zi = $("zImg");
    $("ndC").onclick = () => {
      const u = $("ndC").dataset.u;
      if (!u) return;
      zi.alt = $("ndC").dataset.alt;
      zi.onerror = () => {
        zi.onerror = null;
        zi.src = u;
      };
      zi.src = u;
      const big = u.replace(/\/\d+x\d+[a-z]*(-\d+)?\.(jpg|jpeg|png|webp)$/i, "/1200x1200bb.jpg");
      if (big !== u) {
        const im = new Image();
        im.onload = () => {
          if (z.open && zi.src === u) zi.src = big;
        };
        im.src = big;
      }
      z.showModal();
    };
    z.addEventListener("click", () => z.close());
    z.addEventListener("close", () => $("ndC").focus({ preventScroll: true }));
  }
  dl.addEventListener("click", e => {
    if (e.target === dl) dismiss();
  });
  dl.addEventListener("close", () => {
    unlock2();
    back && back.focus({ preventScroll: true });
  });
});
// touch screens: the grid's readout says how to use the magnifier
safe("grid hint", () => {
  if (matchMedia("(pointer:coarse)").matches) {
    const r = $("readout");
    if (r && /^Tap a lit square/.test(r.textContent))
      r.textContent = "Touch and slide across the grid to see each album.";
  }
});
// page dots under the sideways rows (Fun facts, Show & Tell picks) so it's clear there's more to swipe
safe("swipe dots", () => {
  ["supers", "stg"].forEach(id => {
    const sc = $(id);
    if (!sc) return;
    const d = el("div");
    d.className = "dots";
    d.setAttribute("aria-hidden", "true");
    sc.after(d);
    const draw = () => {
      const n = Math.ceil((sc.scrollWidth - 4) / Math.max(1, sc.clientWidth)),
        on = Math.min(n - 1, Math.round(sc.scrollLeft / Math.max(1, sc.clientWidth * 0.85)));
      d.hidden = n < 2;
      if (d.childElementCount !== n) d.innerHTML = "<i></i>".repeat(Math.max(0, n));
      [...d.children].forEach((x, i) =>
        x.classList.toggle("on", i === (sc.scrollLeft + sc.clientWidth >= sc.scrollWidth - 4 ? n - 1 : on))
      );
    };
    sc.addEventListener("scroll", () => requestAnimationFrame(draw), { passive: true });
    new ResizeObserver(draw).observe(sc);
    setTimeout(draw, 600);
  });
});
// long-press / right-click menus are off on controls, covers, the grid, the turntable and the swipe deck, where a menu only gets in the way.
// Text you might want to copy (album notes, the log text, the whole list, release notes) and the zoomed cover (so you can save it) keep theirs.
safe("no menus on controls", () => {
  const Z =
    "#crate,.crate,.mag,.deck,.rdeck,.rec,#arm,.cv,a.cvl,a.lac,.ndC,.vt,.svc,.lgsw,.ndP,.ndR,.lgo,#chd,.holbar svg,.shr,.wrapd .wrb,#spin,#spDone,.rfb,.dots,.hsw,.la a.ttl,.twc a.ttl,.spc a.tt";
  document.addEventListener("contextmenu", e => {
    if (e.target.closest(Z) && !e.target.closest("input,textarea,#zdlg")) e.preventDefault();
  });
  document.addEventListener("dragstart", e => {
    if (e.target.closest && e.target.closest(Z)) e.preventDefault();
  });
});
// B-sides: pinching OUT while the page is already at normal size slides two hidden panels in from the sides.
// Pinch far enough and they stay open until you tap. Works with Safari's gesture events and plain two-finger touches.
safe("b-sides", () => {
  const B = $("bsd");
  let d0 = 0,
    on = false,
    lock = false;
  const vv = () => (window.visualViewport ? visualViewport.scale : 1);
  const set = o => {
    o = Math.max(0, Math.min(1, o));
    B.style.setProperty("--o", o);
    return o;
  };
  // The B-sides stay out of the page (so their picture and lettering aren't downloaded) until someone starts a pinch.
  const wake = () => {
    if (B.classList.contains("awake")) return;
    B.classList.add("awake");
    B.querySelectorAll("img[data-src]").forEach(i => {
      i.src = i.dataset.src;
      i.removeAttribute("data-src");
    });
  };
  document.addEventListener("gesturestart", wake);
  // Pinching in to close the B-sides never zooms the page: while they're open (or being pulled open) the pinch is
  // kept from the browser (hold, until the fingers lift).
  let hold = false;
  const shut = () => {
    lock = false;
    B.classList.remove("lock");
    set(0);
  };
  const go = sc => {
    if (lock && sc > 1.05) return shut();
    if (document.querySelector("dialog[open]") || vv() > 1.02) return;
    if (sc >= 1 && !on) return;
    on = true;
    hold = true;
    B.classList.add("drag");
    set((1 - sc) / 0.3);
  };
  const end = () => {
    if (!on) return;
    on = false;
    B.classList.remove("drag");
    const o = +B.style.getPropertyValue("--o");
    if (o > 0.7) {
      set(1);
      lock = true;
      B.classList.add("lock");
      if (!store.get("ac.bside", 0)) {
        store.set("ac.bside", 1);
        toast("You found the B-sides \u{1F575}\uFE0F");
      }
    } else set(0);
  };
  document.addEventListener("gesturestart", e => {
    if (lock) {
      hold = true;
      e.preventDefault();
    }
  });
  document.addEventListener("gesturechange", e => {
    if (hold) e.preventDefault();
    go(e.scale);
  });
  document.addEventListener("gestureend", e => {
    if (hold) {
      e.preventDefault();
      hold = false;
    }
    end();
  });
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  document.addEventListener(
    "touchstart",
    e => {
      if (e.touches.length === 2) {
        wake();
        if (lock) {
          hold = true;
          e.preventDefault();
        }
        if (!("ongesturechange" in window)) d0 = dist(e.touches);
      }
    },
    { passive: false }
  );
  document.addEventListener(
    "touchmove",
    e => {
      if (hold && e.touches.length > 1) e.preventDefault();
      if (d0 && e.touches.length === 2) go(dist(e.touches) / d0);
    },
    { passive: false }
  );
  document.addEventListener(
    "touchend",
    e => {
      if (e.touches.length < 2) hold = false;
      if (d0 && e.touches.length < 2) {
        d0 = 0;
        end();
      }
    },
    { passive: true }
  );
  B.addEventListener("click", () => {
    if (lock) shut();
  });
});
// The log / All 500 switch: All 500 swaps the log for the whole list in the same spot (no extra section on the page)
safe("log switch", () => {
  const B = Q("#s-log .lgsw button"),
    lb = $("logBody"),
    wl = $("s-left"),
    h = $("logH"),
    n = $("logN");
  const set = v => {
    const all = v === "all";
    all && window.loadAll && loadAll();
    B.forEach(b => b.setAttribute("aria-pressed", b.dataset.v === v));
    lb.hidden = all;
    wl.hidden = !all;
    h.textContent = all ? "All 500" : "The log";
    n.textContent = all ? $("leftN").textContent : "";
  };
  B.forEach(b => (b.onclick = () => set(b.dataset.v)));
  new MutationObserver(() => {
    if (!wl.hidden) n.textContent = $("leftN").textContent;
  }).observe($("leftN"), { childList: true, characterData: true, subtree: true });
});
// The whole list: all 500 albums in rank order. Played ones get a check and their week; this week's are tagged. Search box plus "Hide ones we've heard". Names come from list.json.
safe("whole list", () => {
  const q = $("leftQ"),
    hd = $("leftH2"),
    ol = $("leftL"),
    heard = typeof byR !== "undefined" ? byR : new Map(),
    now = typeof nR !== "undefined" ? nR : new Map();
  const fold = t =>
    String(t)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[\u2018\u2019']/g, "'");
  let ALL = [];
  hd.checked = !!store.get("ac.lhide", false);
  const mt = (x, v, ws) => {
    const wm = v.match(/^(?:wk|week)\s*(\d+)$/);
    return wm
      ? x.w == +wm[1]
      : v === "this week"
        ? x.now
        : ws.every(w => (/^#\d+$/.test(w) ? x.r === +w.slice(1) : x.s.includes(w)));
  };
  const draw = () => {
    const v = fold(q.value.trim()).replace(/\s+/g, " "),
      ws = v.split(" ").filter(Boolean),
      hide = hd.checked,
      hideMe = $("leftMe") && $("leftMe").checked,
      hit = ALL.filter(
        x => !(hide && x.h) && !(hideMe && window.crateOwn && crateOwn.heard(x.r)) && mt(x, v, ws)
      );
    const O = window.crateOwn;
    ol.innerHTML = hit.length
      ? hit
          .map(x => {
            const me = O && O.heard(x.r);
            return `<li${x.h ? ' class="hd"' : ""}${me ? ' data-me="1"' : ""}><span class="rk">#${x.r}</span><span class="t">${esc(x.t)}${x.now ? '<span class="tw2">This week</span>' : ""}<span class="a">${esc(x.a)}</span></span><span class="y">${x.h ? `<span class="ck">\u2713 ${x.w ? "Wk " + x.w : "Warm-up"}</span>` : ""}${x.y}</span>${O ? `<button type="button" class="ownT" data-r="${x.r}" aria-pressed="${!!me}" aria-label="I\u2019ve heard ${esc(x.t)}"><i aria-hidden="true">${me ? "\u2713" : ""}</i></button>` : ""}</li>`;
          })
          .join("")
      : `<li class="lmsg">${hide && ws.length && ALL.some(x => x.h && mt(x, v, ws)) ? "We\u2019ve already heard that one. Turn off \u201cHide ones we\u2019ve heard\u201d to see it." : "Nothing on the list matches that."}</li>`;
    $("leftC").textContent =
      ws.length && hit.length ? `${hit.length} match${hit.length === 1 ? "" : "es"}` : "";
    ol.scrollTop = 0;
  };
  // list.json is only fetched (and the 500 rows only built) the first time someone opens All 500.
  let asked = 0;
  window.loadAll = () => {
    if (asked) return;
    asked = 1;
    ol.innerHTML = '<li class="lmsg">Loading the list\u2026</li>';
    fetch("list.json")
      .then(r => {
        if (!r.ok) throw 0;
        return r.json();
      })
      .then(d => {
        ALL = d.map(([r, t, a, y]) => {
          const x = heard.get(r),
            h = !!x;
          return {
            r,
            t,
            a,
            y,
            h,
            w: x && x.w,
            now: !h && now.has(r),
            s: fold(`${t} ${a} ${y}${h ? " heard" : ""}`)
          };
        });
        count();
        draw();
      })
      .catch(() => {
        asked = 0;
        ol.innerHTML =
          '<li class="lmsg">Couldn\u2019t load the list. Check your connection and tap All 500 again.</li>';
      });
  };
  let tm;
  q.oninput = () => {
    clearTimeout(tm);
    tm = setTimeout(draw, 90);
  };
  hd.onchange = () => {
    store.set("ac.lhide", hd.checked);
    draw();
  };
  // club count, plus your own count once you've joined or ticked anything
  function count() {
    const nh = ALL.filter(x => x.h).length,
      O = window.crateOwn,
      me = O ? O.mine() : 0;
    $("leftN").textContent =
      `${nh} heard by the club${me || join !== null ? ` \u00b7 ${me} by you` : ` \u00b7 ${500 - nh} to go`}`;
    $("ownMine") && ($("ownMine").textContent = me ? `You\u2019ve heard ${me} of the 500 so far.` : "");
  }
  const me = $("leftMe");
  if (me) {
    me.checked = !!store.get("ac.lhideme", false);
    me.onchange = () => {
      store.set("ac.lhideme", me.checked);
      draw();
    };
  }
  // tick one row: "I've heard this" (works for albums the club hasn't played yet too)
  ol.addEventListener("click", e => {
    const b = e.target.closest(".ownT");
    if (!b || !window.crateOwn) return;
    const r = +b.dataset.r,
      on = b.getAttribute("aria-pressed") !== "true",
      first = join === null;
    crateOwn.set([r], on);
    count();
    const li = b.closest("li");
    b.setAttribute("aria-pressed", on);
    b.firstChild.textContent = on ? "\u2713" : "";
    on ? (li.dataset.me = "1") : delete li.dataset.me;
    if (first)
      toast(
        "You\u2019re in! 🎉 Keep ticking what you\u2019ve heard. Your Crate starts with this week\u2019s albums.",
        "party"
      );
    if ($("leftMe").checked && on) setTimeout(draw, 600);
  });
  // bulk: a range of ranks, or a pasted list matched against the 500
  const norm = t =>
    fold(t)
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9 ]+/g, " ")
      .replace(/\bthe\b/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  let undo = null;
  const out = $("owOut"),
    done = (rs, msg) => {
      const before = crateOwn.ranks();
      undo = before;
      crateOwn.set(rs, true);
      count();
      draw();
      out.innerHTML = `<p>${msg} <button type="button" class="wlink" id="owUndo">Undo</button></p>`;
      $("owUndo").onclick = () => {
        const now = crateOwn.ranks().filter(r => !undo.includes(r));
        crateOwn.set(now, false);
        count();
        draw();
        out.innerHTML = "<p>Undone.</p>";
      };
    };
  $("owRng") &&
    ($("owRng").onclick = () => {
      let a = +$("owA").value,
        b = +$("owB").value;
      if (!a || !b || a < 1 || b < 1 || a > 500 || b > 500) {
        out.innerHTML = "<p>Enter two ranks between 1 and 500.</p>";
        return;
      }
      if (a > b) [a, b] = [b, a];
      const rs = [];
      for (let r = a; r <= b; r++) rs.push(r);
      done(rs, `Marked #${a} through #${b} as heard (${rs.length} albums).`);
    });
  const match = line => {
    let l = line.trim().replace(/^[-*\u2022]\s*/, "");
    if (!l) return null;
    const rk = l.match(/^#\s*(\d{1,3})\b/) || l.match(/^(\d{1,3})$/);
    if (rk && +rk[1] >= 1 && +rk[1] <= 500) return ALL.find(x => x.r === +rk[1]);
    l = l.replace(/^\d{1,3}[.)]\s+/, "");
    const f = norm(l);
    if (!f) return null;
    let best = [],
      bs = 0;
    for (const x of ALL) {
      const t = norm(x.t),
        a = norm(x.a);
      let sc = 0;
      if (t && f.includes(t) && a && f.includes(a)) sc = 4;
      else if (f === t) sc = 3;
      else if (t.length >= 5 && f.includes(t)) sc = 2;
      else if (f.length >= 5 && t.includes(f)) sc = 1;
      if (sc > bs) {
        bs = sc;
        best = [x];
      } else if (sc && sc === bs) best.push(x);
    }
    return best.length === 1 ? best[0] : best.length > 1 ? { amb: best } : null;
  };
  $("owGo") &&
    ($("owGo").onclick = () => {
      if (!ALL.length) return;
      const lines = $("owP")
        .value.split(/\n|;/)
        .map(t => t.trim())
        .filter(Boolean);
      if (!lines.length) {
        out.innerHTML = "<p>Paste at least one album first.</p>";
        return;
      }
      const hit = new Map(),
        miss = [];
      lines.forEach(l => {
        const m = match(l);
        m && m.r
          ? hit.set(m.r, m)
          : miss.push(
              m && m.amb
                ? `${l} (could be ${m.amb
                    .slice(0, 2)
                    .map(x => x.t + " by " + x.a)
                    .join(" or ")}; add the artist)`
                : l
            );
      });
      const list = [...hit.values()].sort((a, b) => a.r - b.r);
      out.innerHTML = `<p><b>Found ${list.length} of ${lines.length}.</b>${list.length ? "" : " Try one album per line, like “Abbey Road – The Beatles” or “#14”."}</p>${list.length ? `<ul class="owList">${list.map(x => `<li>#${x.r} ${esc(x.t)} <span>by ${esc(x.a)}</span></li>`).join("")}</ul><button type="button" class="xb" id="owOk">Mark these ${list.length} as heard</button>` : ""}${miss.length ? `<p class="owMiss">Couldn’t match: ${miss.map(esc).join(" · ")}. Tick those in the list below instead.</p>` : ""}`;
      const ok = $("owOk");
      ok &&
        (ok.onclick = () =>
          done(
            list.map(x => x.r),
            `Marked ${list.length} albums as heard.`
          ));
    });
  window.crateAllRedraw = () => {
    if (ALL.length) {
      count();
      draw();
    }
  };
});
