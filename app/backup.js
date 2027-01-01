// Back up and move your crate. A backup is one link that holds everything personal: join week, ticks, skips,
// ratings, plus the Wrapped name, Listen on service, theme and December countdown. "Save a backup" shares it
// (Messages, Notes, AirDrop…) and copies it. "Restore my crate" reads it straight off the clipboard (one tap on
// phones) or from a paste box, shows what's in it, and restores with one tap.
// Opening a backup link (?code=…) asks first. On iPhone, Safari and the home-screen app keep separate progress,
// so a link opened in Safari also offers to hand it on to the home-screen app.
(() => {
  const EXTRA = ["ac.name", "ac.svc", "ac.theme", "ac.holv", "ac.fresh", "ac.own", "ac.ownA"];
  const enc = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))),
    dec = s => JSON.parse(decodeURIComponent(escape(atob(s))));
  const data = () => {
    const d = { j: join, c: [...caught], s: [...skip], v: VOTE },
      x = {};
    EXTRA.forEach(k => {
      try {
        const v = localStorage.getItem(k);
        if (v !== null) x[k] = v;
      } catch (e) {}
    });
    if (Object.keys(x).length) d.x = x;
    return d;
  };
  const link = () => location.origin + location.pathname + "?code=" + encodeURIComponent(enc(data()));
  // accepts a backup link, a link with other text around it (a whole text message), or an old bare crate code
  const parse = t => {
    let v = String(t || "").trim();
    if (!v) return null;
    const m = v.match(/[?&]code=([^&#\s]+)/);
    if (m) v = decodeURIComponent(m[1]);
    v = v.replace(/\s+/g, "");
    try {
      const d = dec(v);
      return d && typeof d === "object" && ("j" in d || d.c || d.v) ? d : null;
    } catch (e) {
      return null;
    }
  };
  const n = (k, w) => `${k} ${w}${k === 1 ? "" : "s"}`;
  const sum = d => {
    const r = Object.values(d.v || {}).filter(Boolean).length,
      c = (d.c || []).length;
    return [
      d.j == null ? "no join week yet" : d.j === 0 ? "joined on day one" : `joined in Week ${d.j}`,
      c ? n(c, "Back Catalog album") + " ticked" : "",
      r ? n(r, "rating") : ""
    ]
      .filter(Boolean)
      .join(" · ");
  };
  const mine = () => join != null || caught.size > 0 || Object.keys(VOTE).length > 0;
  const xm = $("xmsg"),
    box = $("rstIn"),
    ci = $("code"),
    cf = $("rcf");
  // messages go under the buttons, or into a toast when the panel is closed (the backup nudge)
  const say = t => {
    if ($("xfer").open || !t) xm.textContent = t;
    else toast(esc(t), "sit");
  };
  const isIOSweb =
    (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) &&
    !(matchMedia("(display-mode: standalone)").matches || navigator.standalone);
  const phone = matchMedia("(pointer:coarse)").matches;

  // restore: save everything, then reload so every part of the page starts fresh from it
  const apply = d => {
    try {
      localStorage.setItem("ac.join", JSON.stringify(d.j ?? null));
      localStorage.setItem("ac.caught", JSON.stringify(d.c || []));
      localStorage.setItem("ac.skip", JSON.stringify(d.s || []));
      localStorage.setItem("ac.vote", JSON.stringify(d.v || {}));
      Object.entries(d.x || {}).forEach(([k, v]) => {
        if (EXTRA.includes(k) && typeof v === "string") localStorage.setItem(k, v);
      });
      localStorage.setItem("ac.welcomed", "1");
      sessionStorage.setItem("ac.restored", sum(d));
    } catch (e) {
      say(
        "This browser won't let the Crate save anything (private browsing?), so your crate can't be restored here."
      );
      return;
    }
    location.replace(location.pathname + "#s-crate");
    setTimeout(() => location.reload(), 60);
  };

  // "Found your crate" card under the buttons
  const ask = d => {
    box.hidden = true;
    say("");
    $("rcfP").textContent =
      `Your backup: ${sum(d)}.` +
      (mine()
        ? ` It replaces what's on this device now (${sum({ j: join, c: [...caught], v: VOTE })}).`
        : "");
    cf.hidden = false;
    $("rcfY").onclick = () => apply(d);
    $("rcfN").onclick = () => {
      cf.hidden = true;
      say("Nothing changed.");
    };
    $("rcfY").focus({ preventScroll: true });
    cf.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const showBox = t => {
    cf.hidden = true;
    box.hidden = false;
    say(t);
    ci.value = "";
    setTimeout(() => ci.focus({ preventScroll: true }), 50);
  };
  ci.addEventListener("input", () => {
    const d = parse(ci.value);
    if (d) ask(d);
  });
  $("ld").onclick = () => {
    const d = parse(ci.value);
    d ? ask(d) : say("That isn't a whole backup link. Copy the full link from your backup and try again.");
  };

  window.crateRestore = () => {
    const x = $("xfer");
    x.open = true;
    x.scrollIntoView({ behavior: "smooth", block: "center" });
    if (!navigator.clipboard?.readText) return showBox("Paste your backup link in the box.");
    navigator.clipboard.readText().then(
      t => {
        const d = parse(t);
        d
          ? ask(d)
          : showBox(
              "Your backup link isn't copied yet. Find your backup (in Messages, Notes or email), press and hold the link, tap Copy, then tap Restore my crate again. Or paste it here."
            );
      },
      () => showBox("Paste your backup link in the box (press and hold, then Paste).")
    );
  };

  window.crateSave = () => {
    const l = link();
    let copied = false;
    const cp = navigator.clipboard?.writeText(l);
    cp &&
      cp.then(
        () => {
          copied = true;
        },
        () => {}
      );
    const done = t => {
      bkMark();
      say(t);
    };
    const show = () => {
      $("xfer").open = true;
      $("xfer").scrollIntoView({ behavior: "smooth", block: "center" });
      showBox(
        "Here's your backup link. Copy it and keep it somewhere safe, like Notes or an email to yourself."
      );
      ci.value = l;
      ci.select();
    };
    if (phone && navigator.share) {
      navigator
        .share({
          title: "My Album Club crate",
          text: "My Album Club crate backup \u{1F4BE} To restore: copy this link, open the Crate, go to Your crate and tap Restore my crate.",
          url: l
        })
        .then(
          () => done("Backup saved ✓ Keep that message or note: it’s your crate."),
          e => {
            if (e && e.name === "AbortError")
              setTimeout(
                () =>
                  say(
                    copied
                      ? "No backup sent, but the link is copied, so you can paste it anywhere."
                      : "No backup sent."
                  ),
                150
              );
            else
              cp
                ? cp.then(() => done("Backup link copied ✓ Paste it into Notes or a text to yourself."), show)
                : show();
          }
        );
      return;
    }
    cp
      ? cp.then(() => done("Backup link copied ✓ Paste it into an email or note to yourself."), show)
      : show();
  };
  $("cpy").onclick = crateSave;
  $("rst").onclick = crateRestore;

  // after a restore: say so once, and count it as backed up
  try {
    const r = sessionStorage.getItem("ac.restored");
    if (r) {
      sessionStorage.removeItem("ac.restored");
      setTimeout(() => {
        window.bkMark?.();
        toast(`<b>Your crate is back!</b> ${esc(r)}.`, "party");
        $("mineH")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 700);
    }
  } catch (e) {}

  // opened from a backup link: ask before touching anything
  const c = new URLSearchParams(location.search).get("code");
  if (!c) return;
  const u = new URL(location.href);
  u.searchParams.delete("code");
  history.replaceState(null, "", u.pathname + u.search + u.hash);
  const d = parse(c);
  if (!d) {
    setTimeout(
      () => toast("<b>That backup link is cut off.</b> Copy the whole link and try again.", "side"),
      900
    );
    return;
  }
  const o = el("div");
  o.className = "wel";
  o.setAttribute("role", "dialog");
  o.setAttribute("aria-modal", "true");
  o.setAttribute("aria-labelledby", "rsH");
  o.innerHTML = `<div class="welc"><img src="img/rocco-party.webp?v=4" alt=""><h2 id="rsH">Restore your crate?</h2><p>This backup has: <b>${esc(sum(d))}</b>.</p>${mine() ? `<p>It replaces what’s on this ${isIOSweb ? "browser" : "device"} now (${esc(sum({ j: join, c: [...caught], v: VOTE }))}).</p>` : ""}
<div class="welb"><button type="button" class="xb" data-go="here">${isIOSweb ? "Restore it here in Safari" : "Restore my crate"}</button>${isIOSweb ? `<button type="button" class="wsec" data-go="app">I use the Crate app on my home screen</button>` : ""}<button type="button" class="wlink" data-go="no">Not now</button></div><p class="rsm" aria-live="polite"></p></div>`;
  const close = () => {
      o.remove();
      document.removeEventListener("keydown", k);
    },
    k = e => {
      e.key === "Escape" && close();
    };
  o.onclick = e => {
    if (e.target === o) return close();
    const b = e.target.closest("[data-go]");
    if (!b) return;
    const g = b.dataset.go;
    if (g === "here") return apply(d);
    if (g === "no") return close();
    if (g === "app") {
      const l = location.origin + location.pathname + "?code=" + encodeURIComponent(c),
        m = o.querySelector(".rsm"),
        ok = () => {
          b.textContent = "Copied ✓";
          m.innerHTML =
            "<b>Now open the Crate from your home screen</b>, go to <b>Your Crate</b> and tap <b>Restore my crate</b>. It pastes the backup for you.";
        };
      navigator.clipboard
        ? navigator.clipboard.writeText(l).then(ok, () => {
            m.textContent =
              "Couldn’t copy it here. Go back to your backup message, press and hold the link, tap Copy, then open the Crate app and tap Restore my crate.";
          })
        : ok();
    }
  };
  document.addEventListener("keydown", k);
  document.body.append(o);
  setTimeout(() => o.querySelector(".xb").focus({ preventScroll: true }), 50);
})();
