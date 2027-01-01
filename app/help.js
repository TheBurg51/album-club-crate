// Fewer questions for Nathan:
// 1. Questions? Help & FAQ: a sheet of short answers, opened from the footer or straight from a link (?help).
// 2. My Show & Tell turn: pick your name once (ac.me), see your next turn, get a banner two weeks out, and send
//    your pick to Nathan as a ready-made text (checked against the list first, since Show & Tell picks can't be on it).
// 3. Backup check-up: when you last saved a backup, plus a warning in iPhone Safari, which can clear the crate.
// 4. When the next albums arrive, next to This week's albums.
(() => {
  const DAY = 864e5,
    today = new Date(new Date().toDateString()),
    sun = d => {
      const x = new Date(d);
      x.setDate(x.getDate() - (x.getDay() === 1 ? 1 : 0));
      return new Date(x.toDateString());
    };
  const long = d => sun(d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const SA = matchMedia("(display-mode: standalone)").matches || navigator.standalone,
    IOS =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
    iosWeb = IOS && !SA;
  const sheet = (id, html) => {
    document.querySelector(".wel")?.remove();
    const o = el("div");
    o.className = "wel";
    o.setAttribute("role", "dialog");
    o.setAttribute("aria-modal", "true");
    o.setAttribute("aria-labelledby", id);
    o.innerHTML = `<div class="welc">${html}<button type="button" class="hcl" aria-label="Close">×</button></div>`;
    const close = () => {
        o.remove();
        document.removeEventListener("keydown", k);
      },
      k = e => {
        e.key === "Escape" && close();
      };
    o.addEventListener("click", e => {
      if (e.target === o || e.target.closest(".hcl")) close();
    });
    document.addEventListener("keydown", k);
    document.body.append(o);
    setTimeout(() => o.querySelector(".hcl").focus({ preventScroll: true }), 50);
    return { o, close };
  };

  // ---------- 4. next albums ----------
  safe("next albums date", () => {
    const w = NEXT[0].w,
      nx = wkStart(w + 1),
      s = el("span");
    s.className = "nxt";
    s.textContent =
      today < nx
        ? ` · Next albums ${nx.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}`
        : " · New albums coming soon";
    const nt = $("twWhen").querySelector(".newt");
    nt ? $("twWhen").insertBefore(s, nt) : $("twWhen").append(s);
  });

  // ---------- 2. my Show & Tell turn ----------
  let me = store.get("ac.me", null);
  if (me && !ROT.includes(me)) me = null;
  const LONG = mkSch(90),
    turn = p => LONG.find(x => x.p === p && sun(x.d) >= new Date(today - 6 * DAY));
  const inDays = d => Math.round((sun(d) - today) / DAY),
    rel = n =>
      n <= 0
        ? "this week"
        : n < 7
          ? `in ${n} day${n === 1 ? "" : "s"}`
          : n < 14
            ? "next week"
            : n < 60
              ? `in ${Math.round(n / 7)} weeks`
              : `in ${Math.round(n / 30.4)} months`;
  let LIST = null;
  const getList = () =>
    LIST ||
    (LIST = fetch("list.json")
      .then(r => r.json())
      .catch(() => []));
  const nz = s =>
    String(s)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/^the /, "")
      .replace(/[^a-z0-9]/g, "");

  function sendPick() {
    const t = turn(me),
      when = t ? long(t.d) : "my Show & Tell";
    const { o, close } = sheet(
      "spH",
      `<h2 id="spH">Send My Show &amp; Tell Pick</h2><p>For <b>${esc(when)}</b>. It has to be an album that isn’t on Rolling Stone’s 500, and one the club hasn’t heard yet.</p>
 <label class="spf"><span>Album</span><input id="spA" autocomplete="off" autocapitalize="words"></label><label class="spf"><span>Artist</span><input id="spR" autocomplete="off" autocapitalize="words"></label>
 <label class="spf"><span>A line about it <i>(optional)</i></span><input id="spN" autocomplete="off"></label>
 <p class="spw" id="spW" aria-live="polite"></p>${window.cratePick ? `<button type="button" class="xb spgo" id="spSh">Send it to Nathan</button><a class="wsec" id="spGo" href="#">Text it instead</a>` : `<a class="xb spgo" id="spGo" href="#">Text it to Nathan</a>`}<button type="button" class="wsec" id="spCp">Copy it instead</button>
 <p class="spt">${window.cratePick ? "Goes straight onto Nathan’s list, so you don’t have to text it. Or text it if you’d rather." : "Opens Messages with your pick written out. Choose Nathan (or the group chat) and send."}</p>`
    );
    const iA = o.querySelector("#spA"),
      iR = o.querySelector("#spR"),
      iN = o.querySelector("#spN"),
      W = o.querySelector("#spW"),
      go = o.querySelector("#spGo");
    let bad = false;
    const body = () =>
      `Show & Tell pick for ${when}: ${iA.value.trim()} by ${iR.value.trim()}${iN.value.trim() ? ` — ${iN.value.trim()}` : ""}`;
    const check = async () => {
      bad = false;
      W.textContent = "";
      const a = nz(iA.value),
        r = nz(iR.value);
      go.setAttribute("aria-disabled", !(a && r));
      if (!a) return;
      const heard = [...A_ALL()].find(
        x => nz(x.t) === a && (!r || nz(x.a).includes(r) || r.includes(nz(x.a)))
      );
      if (heard) {
        W.textContent = `The club already heard that one${heard.w ? ` in Week ${heard.w}` : ""}. Pick something new.`;
        bad = true;
        go.setAttribute("aria-disabled", "true");
        return;
      }
      const L = await getList(),
        hit = L.find(x => nz(x[1]) === a && (!r || nz(x[2]).includes(r) || r.includes(nz(x[2]))));
      if (hit) {
        W.textContent = `That’s #${hit[0]} on the list, so it can’t be a Show & Tell pick. Pick something that isn’t on the list.`;
        bad = true;
        go.setAttribute("aria-disabled", "true");
      } else if (a && r) W.textContent = "✓ Not on the list. Good to go.";
    };
    let tm = 0;
    [iA, iR].forEach(i =>
      i.addEventListener("input", () => {
        clearTimeout(tm);
        tm = setTimeout(check, 250);
      })
    );
    go.setAttribute("aria-disabled", "true");
    const sent = () => {
      t && store.set("ac.mysent", +sun(t.d));
      drawTurn();
      setTimeout(close, 400);
    };
    const sh = o.querySelector("#spSh");
    if (sh)
      sh.onclick = () => {
        if (go.getAttribute("aria-disabled") === "true") {
          if (!bad) W.textContent = "Fill in the album and the artist first.";
          return;
        }
        window
          .cratePick({ for: when, album: iA.value.trim(), artist: iR.value.trim(), note: iN.value.trim() })
          .catch(() => {});
        W.textContent = "Sent ✓ It’s on Nathan’s list.";
        sh.disabled = true;
        sent();
      };
    go.onclick = e => {
      if (go.getAttribute("aria-disabled") === "true") {
        e.preventDefault();
        if (!bad) W.textContent = "Fill in the album and the artist first.";
        return;
      }
      go.href = "sms:?&body=" + encodeURIComponent(body());
      sent();
    };
    o.querySelector("#spCp").onclick = () => {
      if (!iA.value.trim() || !iR.value.trim() || bad) {
        if (!bad) W.textContent = "Fill in the album and the artist first.";
        return;
      }
      navigator.clipboard?.writeText(body()).then(
        () => {
          W.textContent = "Copied ✓ Paste it into a text to Nathan.";
          t && store.set("ac.mysent", +sun(t.d));
          drawTurn();
        },
        () => {
          W.textContent = body();
        }
      );
    };
    setTimeout(() => iA.focus({ preventScroll: true }), 80);
  }
  const A_ALL = () => [...A, ...NEXT, ...BONUS];

  // "Send my pick" names the date so it reads as your own turn, not the one shown above it; the organizer (who gets the picks) never sees it
  const short = d => sun(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  // "Add to calendar": an all-day reminder the Sunday a week before your Show & Tell week, with a 9 AM alert,
  // as an .ics file (Apple Calendar, Outlook) or a Google Calendar link. Only the next turn: the order can change.
  const ymd = d =>
    `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  function addCal(t) {
    const wk = sun(t.d),
      due = new Date(wk - 7 * DAY),
      end = new Date(+due + DAY),
      site = location.origin + location.pathname;
    const title = "Pick your Show & Tell album 🎧",
      body = `Your Show & Tell week on the Crate starts ${long(t.d)}, ${wk.getFullYear()}. Send your pick this week: an album that isn't on Rolling Stone's 500 and the club hasn't heard. Open the Crate and tap Send my pick: ${site} (If people join the rotation, the date can move, so check the Crate.)`;
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//The Crate//Album Club//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:crate-st-${ymd(wk)}-${(me || "me").replace(/[^A-Za-z0-9]/g, "")}@theburg51.github.io`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "")}`,
      `DTSTART;VALUE=DATE:${ymd(due)}`,
      `DTEND;VALUE=DATE:${ymd(end)}`,
      `SUMMARY:${title}`,
      `DESCRIPTION:${body.replace(/[,;\\]/g, m => "\\" + m)}`,
      `URL:${site}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:Pick your Show & Tell album",
      "TRIGGER;RELATED=START:PT9H",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR"
    ]
      .map(l => {
        let o = "";
        while ([...l].length > 60) {
          const c = [...l];
          o += c.slice(0, 60).join("") + "\r\n ";
          l = c.slice(60).join("");
        }
        return o + l;
      })
      .join("\r\n"); // long lines folded, as calendars expect
    const g =
      "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" +
      encodeURIComponent(title) +
      "&dates=" +
      ymd(due) +
      "/" +
      ymd(end) +
      "&details=" +
      encodeURIComponent(body);
    const { o, close } = sheet(
      "calH",
      `<h2 id="calH">Add to Your Calendar</h2><p>A reminder on <b>${due.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</b>, a week before your Show & Tell week starts on ${long(t.d)}, to send in your pick.</p>
  <div class="calb"><a class="xb" id="calI" href="#">Apple or Outlook Calendar</a><a class="xb calg" href="${g}" target="_blank" rel="noopener">Google Calendar</a></div>
  <p class="spt">If people join the rotation later, your date can move. The Crate always has the latest one.</p>`
    );
    o.querySelector("#calI").onclick = e => {
      e.preventDefault();
      const u = "data:text/calendar;charset=utf-8," + encodeURIComponent(ics);
      if (/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 0) {
        location.href = u;
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
        a.download = "show-and-tell-pick.ics";
        document.body.append(a);
        a.click();
        a.remove();
      }
      setTimeout(close, 300);
    };
    o.querySelector(".calg").onclick = () => setTimeout(close, 300);
  }
  window.crateDrawTurn = () => drawTurn();
  function drawTurn() {
    const box = $("myt");
    if (!box) return;
    $("mystb")?.remove();
    Q("#rot li.me").forEach(x => x.classList.remove("me"));
    if (!me) {
      box.innerHTML = `<label class="myl">Find my turn <select id="mySel"><option value="">Pick your name</option>${ROT.map(p => `<option>${esc(p)}</option>`).join("")}</select></label>`;
      $("mySel").onchange = e => {
        me = e.target.value || null;
        store.set("ac.me", me);
        drawTurn();
      };
      return;
    }
    const t = turn(me);
    Q("#rot li").forEach(li => {
      if (li.querySelector(".who")?.firstChild?.textContent?.trim() === me) li.classList.add("me");
    });
    if (!t) {
      box.innerHTML = `<span>${esc(me)}: no turn in the next few years yet.</span> <button type="button" class="wlink" id="myChg">Not you?</button>`;
    } else {
      const n = inDays(t.d),
        soon = n <= 21,
        done = store.get("ac.mysent", 0) === +sun(t.d);
      box.innerHTML = `<span>Your next turn, ${esc(me)}: <b>${long(t.d)}${sun(t.d).getFullYear() !== today.getFullYear() ? ", " + sun(t.d).getFullYear() : ""}</b> (${rel(n)})</span>${soon && me !== RD.jan ? (done ? ` <span class="mydone">✓ Pick sent</span>` : ` <button type="button" class="xb mysend" id="mySend">Send my ${short(t.d)} pick</button>`) : ""} <button type="button" class="wlink mycal" id="myCal">📅 Add to calendar</button> <button type="button" class="wlink" id="myChg">Not you?</button>`;
      $("myCal").onclick = () => addCal(t);
      const org = me === RD.jan;
      if (soon && !done && !org) $("mySend").onclick = sendPick;
      // banner near the top, two weeks out, until the pick is sent (Later hides it for three days)
      if (!org && n <= 14 && n > -7 && !done && Date.now() > store.get("ac.mysnz", 0)) {
        const b = el("div");
        b.className = "mystb";
        b.id = "mystb";
        b.setAttribute("role", "status");
        b.innerHTML = `<span class="bki" aria-hidden="true">\u{1F3A4}</span><p><b>${n <= 0 ? "You’re up for Show & Tell this week!" : `Your Show & Tell is ${long(t.d)}!`}</b> Pick an album that isn’t on Rolling Stone’s list, then send it to Nathan.</p><div><button type="button" class="xb" id="mybGo">Send my pick</button><button type="button" class="wlink" id="mybNo">Later</button></div>`;
        $("s-week").before(b);
        $("mybGo").onclick = sendPick;
        $("mybNo").onclick = () => {
          store.set("ac.mysnz", Date.now() + 3 * DAY);
          b.remove();
        };
      }
    }
    $("myChg").onclick = () => {
      me = null;
      store.set("ac.me", null);
      drawTurn();
      setTimeout(() => $("mySel")?.focus(), 30);
    };
  }
  safe("my turn", () => {
    const x = el("div");
    x.className = "myt";
    x.id = "myt";
    document.querySelector(".snt .sntTop").after(x);
    drawTurn();
  });

  // ---------- 3. backup check-up ----------
  const mineNow = () => join != null || caught.size > 0 || Object.keys(VOTE).length > 0;
  function drawBk() {
    const p = $("bks");
    if (!p) return;
    if (!mineNow()) {
      p.hidden = true;
      return;
    }
    p.hidden = false;
    const t = store.get("ac.bk", { t: 0 }).t,
      d = t ? Math.floor((Date.now() - t) / DAY) : -1,
      line =
        d < 0
          ? `<b>No backup yet.</b> <button type="button" class="wlink" data-bk="save">Save one now</button>`
          : d < 1
            ? "Backed up today ✓"
            : d < 14
              ? `Last backup: ${d} day${d === 1 ? "" : "s"} ago ✓`
              : `<b>Last backup: ${Math.round(d / 7)} weeks ago.</b> <button type="button" class="wlink" data-bk="save">Save a new one</button>`;
    p.innerHTML = `<span aria-hidden="true">\u{1F4BE}</span> <span>${line}${iosWeb ? `<br><b>You’re in Safari,</b> which can clear your crate after about a week away. <button type="button" class="wlink" data-bk="home">Add the Crate to your home screen</button> to keep it safe.` : ""}</span>`;
  }
  safe("backup check-up", () => {
    const x = el("p");
    x.className = "bks";
    x.id = "bks";
    x.hidden = true;
    $("xfer").before(x);
    x.onclick = e => {
      const b = e.target.closest("[data-bk]");
      if (!b) return;
      if (b.dataset.bk === "save") return window.crateSave?.();
      const h = $("a2h");
      if (h && !$("a2b").hidden) {
        $("a2t").hidden && h.click();
        $("a2b").scrollIntoView?.({ block: "end" });
      } else faq("home");
    };
    const mk = window.bkMark;
    if (typeof mk === "function")
      window.bkMark = function () {
        mk.apply(this, arguments);
        drawBk();
      };
    drawBk();
    document.addEventListener("change", e => {
      e.target.closest("#catch,#sinceList,#joinSel") && setTimeout(drawBk, 50);
    });
    document.addEventListener(
      "click",
      e => {
        e.target.closest(".vt button,.rb") && setTimeout(drawBk, 50);
      },
      true
    );
  });

  // ---------- 1. Questions? Help & FAQ ----------
  const QA = [
    [
      "gone",
      "My ticks and ratings disappeared",
      "They live on your phone only, so a few things can wipe them: iPhone Safari clears a site’s data after about a week without a visit, the Crate app on your home screen keeps <i>separate</i> progress from Safari, and a new phone starts empty. If you saved a backup, tap <b>Restore my crate</b> and you’re back. If not, pick your join week again in Your Crate and re-tick what you’ve heard, then save a backup.",
      [["Restore my crate", "restore"]]
    ],
    [
      "move",
      "How do I back up, or move to a new phone?",
      "In <b>Your Crate</b>, open <b>Back Up or Move Your Crate</b>. Tap <b>Save a backup</b> and send it to yourself in Messages or Notes. On the new phone (or in the home-screen app), press and hold that link, tap <b>Copy</b>, open the Crate and tap <b>Restore my crate</b>.",
      [["Take me there", "backup"]]
    ],
    [
      "home",
      "How do I put the Crate on my home screen?",
      `<b>iPhone:</b> open the Crate in Safari, tap the Share button, scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.<br><b>Android:</b> open it in Chrome, tap the ⋮ menu, then <b>Add to Home screen</b> or <b>Install app</b>.<br>On iPhone this also keeps your progress safe from Safari’s clean-ups. Already have ticks in Safari? Save a backup there first, then restore it in the app.`
    ],
    [
      "late",
      "I joined late. Do I have to catch up?",
      "Nope! Just start with this week’s two albums. Everything the club heard before you goes in your <b>Back Catalog</b> in Your Crate, there whenever you’re curious. Tick them off as you go, or don’t. Already heard some later ones? Open <b>Missed some since you joined?</b> and untick the ones you missed.",
      [
        ["Start with this week", "now"],
        ["I joined earlier", "join"]
      ]
    ],
    [
      "rate",
      "What do the thumbs and the star do?",
      "They’re your own ratings: thumbs up, thumbs down, and a star for real favorites. Only you see them. They feed Swipe Your Crate, Your taste and your Wrapped at the end of the year."
    ],
    [
      "when",
      "When do new albums come out?",
      "Every Sunday morning: two albums a week, shown at the top under This Week’s Albums. Big holidays sometimes get a bonus album on top."
    ],
    [
      "snt",
      "How does Show & Tell work, and when’s my turn?",
      "Twice a month (the 1st and 3rd weeks), one member picks an album that <i>isn’t</i> on Rolling Stone’s list. Turns go by when you joined, and Nathan takes the first one in January and June. Pick your name under Show & Tell and the Crate shows your next turn, reminds you two weeks out, and helps you send your pick.",
      [["Find my turn", "turn"]]
    ],
    [
      "svc",
      "I don’t use Spotify",
      "Use the <b>Listen on</b> switch above this week’s albums: Spotify, Apple Music, TIDAL, YouTube Music or Amazon Music. Every Listen button follows your choice."
    ],
    [
      "priv",
      "Can anyone see my ratings?",
      () =>
        window.crateShareOn
          ? "Only if you choose to. Your ticks and ratings stay on your phone unless you tap <b>Share with Nathan</b> in Your Crate: then your name, how many albums you\u2019ve heard and your ratings go to the club\u2019s private sheet, which only Nathan sees. Tap <b>Stop sharing</b> any time and they\u2019re removed. Nothing else is sent unless you share a backup link or your Wrapped picture yourself."
          : "No. Your ticks, ratings and Wrapped stay on your phone. Nothing is sent anywhere unless you share a backup link or your Wrapped picture yourself."
    ],

    [
      "broke",
      "Something looks broken",
      "Pull down from the top to refresh (in the home-screen app), or tap <b>Fix a problem → Reset it</b> at the very bottom. Your ticks and ratings stay. Still stuck? Text Nathan a screenshot."
    ]
  ];
  function faq(open) {
    const { o, close } = sheet(
      "faqH",
      `<h2 id="faqH">Questions?</h2><p class="faqs">Quick answers to the usual ones.</p><div class="faq">${QA.map(([id, q, a, acts]) => `<details data-q="${id}"><summary>${q}</summary><div><p>${typeof a === "function" ? a() : a}</p>${(acts || []).map(([t, g]) => `<button type="button" class="wlink" data-go="${g}">${t}</button>`).join(" ")}</div></details>`).join("")}</div>
 <button type="button" class="wsec" id="faqLink">Copy a link to this page</button><p class="spt">Send it to anyone in the group with a question.</p>`
    );
    if (open) {
      const d = o.querySelector(`[data-q="${open}"]`);
      if (d) {
        d.open = true;
        setTimeout(() => d.scrollIntoView({ block: "start" }), 60);
      }
    }
    o.querySelector("#faqLink").onclick = e => {
      const l = location.origin + location.pathname + "?help";
      navigator.clipboard?.writeText(l).then(
        () => {
          e.target.textContent = "Link copied ✓";
        },
        () => {
          e.target.textContent = l;
        }
      );
    };
    o.querySelector(".faq").onclick = e => {
      const b = e.target.closest("[data-go]");
      if (!b) return;
      const g = b.dataset.go;
      close();
      if (g === "restore") return window.crateRestore?.();
      if (g === "backup") {
        const x = $("xfer");
        x.open = true;
        return x.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      if (g === "now") {
        window.crateStartNow && crateStartNow();
        return $("s-week").scrollIntoView({ behavior: "smooth", block: "start" });
      }
      if (g === "join") {
        $("s-crate").scrollIntoView({ behavior: "smooth", block: "start" });
        return setTimeout(() => $("joinSel").focus({ preventScroll: true }), 500);
      }
      if (g === "turn") {
        document.querySelector(".snt").scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => ($("mySel") || $("myChg"))?.focus({ preventScroll: true }), 500);
      }
    };
  }
  window.crateFaq = faq;
  safe("help", () => {
    $("faqBtn").onclick = () => faq();
    $("hlpBtn").onclick = () => faq();
    $("fixBtn").onclick = e => {
      const p = $("fixP"),
        o = p.hidden;
      p.hidden = !o;
      e.currentTarget.setAttribute("aria-expanded", o);
    };
    if (/[?&]help\b/.test(location.search)) {
      const m = location.search.match(/[?&]help=([a-z]+)/);
      setTimeout(() => faq(m && m[1]), 700);
    }
  });
})();
