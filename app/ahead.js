// no address bar in the home-screen app: tap the big "The Crate So Far" title 5 times quickly to open (or leave) ?ahead. The passphrase is still required.
(() => {
  const h = document.querySelector(".mast h1");
  if (!h) return;
  h.style.touchAction = "manipulation";
  let n = 0,
    t = 0;
  h.addEventListener("click", () => {
    const now = Date.now();
    n = now - t < 800 ? n + 1 : 1;
    t = now;
    if (n < 5) return;
    n = 0;
    const u = new URL(location.href);
    if (u.searchParams.has("ahead")) u.searchParams.delete("ahead");
    else u.searchParams.set("ahead", "");
    location.replace(u.pathname + u.search.replace(/ahead=(?=&|$)/, "ahead") + u.hash);
  });
})();
// secret "Coming up" section: open the site with ?ahead. Upcoming weeks live encrypted in ahead.json; only the passphrase unlocks them.
(() => {
  if (!/[?&]ahead\b/.test(location.search)) return;
  const sec = $("ahead"),
    b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  sec.hidden = false;
  async function unlock(pass, quiet) {
    try {
      const r = await fetch("ahead.json", { cache: "no-store" });
      if (!r.ok) throw "none";
      const d = await r.json(),
        te = new TextEncoder(),
        base = await crypto.subtle.importKey("raw", te.encode(pass), "PBKDF2", false, ["deriveKey"]),
        k = await crypto.subtle.deriveKey(
          { name: "PBKDF2", salt: b64(d.salt), iterations: d.iter, hash: "SHA-256" },
          base,
          { name: "AES-GCM", length: 256 },
          false,
          ["decrypt"]
        ),
        pt = JSON.parse(
          new TextDecoder().decode(
            await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(d.iv) }, k, b64(d.ct))
          )
        );
      store.set("ac.ahead", pass);
      show(pt);
    } catch (e) {
      $("ahF").hidden = false;
      $("ahLock").hidden = true;
      H("ahL", "");
      if (!quiet)
        $("ahM").textContent = e === "none" ? "Nothing locked up here yet." : "That passphrase didn’t work.";
    }
  }
  async function show(pt) {
    $("ahF").hidden = true;
    $("ahLock").hidden = false;
    const wk = pt.weeks.filter(w => w.w > NEXT[0].w).sort((a, b) => a.w - b.w);
    $("ahM").textContent = wk.length
      ? "Only on this device, and only with the passphrase. Don’t spoil it for the group."
      : "Nothing logged past this week yet.";
    H(
      "ahL",
      wk
        .map(
          w =>
            `<div class="ahw"><div class="eyebrow">Week ${w.w} · from ${wkStart(w.w).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div><div class="tw">${w.albums.map(a => twCard(row(a))).join("")}</div>${w.note ? `<p class="sub">${esc(w.note)}</p>` : ""}</div>`
        )
        .join("")
    );
    setSvc(store.get("ac.svc", "spotify")); // covers set by hand in the locked file (pt.art: title -> image URL) win over any lookup
    wk.flatMap(w => w.albums.map(row)).forEach(x => {
      const u = pt.art && pt.art[x.t];
      if (u) ART[key(x)] = u;
    });
    const all = wk.flatMap(w => w.albums.map(row)).filter(x => !ART[key(x)]),
      xs = all.filter(x => x.am);
    paintArt();
    if (xs.length)
      try {
        const d = await jsonp("https://itunes.apple.com/lookup?id=" + xs.map(x => x.am).join(","));
        const m = {};
        d.results.forEach(r => r.artworkUrl100 && (m[r.collectionId] = r.artworkUrl100));
        xs.forEach(x => {
          if (m[x.am]) ART[key(x)] = big(m[x.am]);
        });
        paintArt();
      } catch (e) {}
    // anything still without a cover (no Apple ID, or the ID didn't come back): search Apple by title and artist
    for (const x of all.filter(x => !ART[key(x)]))
      try {
        const d = await jsonp(
            "https://itunes.apple.com/search?media=music&entity=album&limit=5&term=" +
              encodeURIComponent(x.t + " " + x.a.replace(/["“”]/g, ""))
          ),
          n = s => s.toLowerCase().replace(/[^a-z0-9]/g, ""),
          r =
            d.results.find(r => n(r.collectionName).startsWith(n(x.t)) && r.artworkUrl100) ||
            d.results.find(r => r.artworkUrl100);
        if (r) {
          ART[key(x)] = big(r.artworkUrl100);
          paintArt();
        }
      } catch (e) {}
  }
  $("ahF").onsubmit = e => {
    e.preventDefault();
    $("ahP").blur();
    $("ahM").textContent = "Unlocking…";
    unlock($("ahP").value);
  };
  $("ahLock").onclick = () => {
    try {
      localStorage.removeItem("ac.ahead");
    } catch (e) {}
    $("ahP").value = "";
    $("ahF").hidden = false;
    $("ahLock").hidden = true;
    H("ahL", "");
    $("ahM").textContent = "Locked.";
  };
  const saved = store.get("ac.ahead", "");
  saved ? unlock(saved, true) : ($("ahM").textContent = "Enter the passphrase to see what’s coming up.");
  setTimeout(() => sec.scrollIntoView(), 60);
})();
