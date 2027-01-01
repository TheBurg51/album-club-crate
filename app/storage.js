// progress that can't be saved (private browsing, a full phone): say so once per visit and point to the crate link backup
(() => {
  let said = 0;
  window.crateNoSave = () => {
    if (said++) return;
    setTimeout(
      () =>
        toast(
          "<b>Your progress can\u2019t be saved on this device</b> (private browsing or a full phone). Tap <b>Copy my crate link</b> under Your Crate to keep a copy.",
          "peek"
        ),
      1800
    );
  };
  try {
    localStorage.setItem("ac.t", "1");
    localStorage.removeItem("ac.t");
  } catch (e) {
    crateNoSave();
  }
})();
// home-screen tip: hide it once the page is opened from the home screen
// home-screen bar: always shown at the bottom unless the page was opened from the home screen
(() => {
  const sa = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (sa()) return;
  const bar = $("a2b"),
    t = $("a2t"),
    ua = navigator.userAgent,
    ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
    and = /Android/.test(ua);
  if (!ios && !and && !matchMedia("(pointer:coarse)").matches) return;
  if (Date.now() < store.get("ac.a2x", 0)) return;
  const share =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="Share"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  $("a2h").onclick = () => {
    const o = t.hidden;
    t.hidden = !o;
    $("a2h").setAttribute("aria-expanded", o);
    $("a2h").querySelector("span").textContent = o ? "Hide" : "How";
  };
  const steps = a => `<ol class="a2s">${a.map(x => `<li><span>${x}</span></li>`).join("")}</ol>`;
  t.innerHTML = ios
    ? steps([
        `Tap ${share} <b>Share</b> in Safari\u2019s toolbar`,
        "Scroll down, tap <b>Add to Home Screen</b>",
        "Tap <b>Add</b>"
      ]) +
      '<p class="a2p">Worth it: Safari clears a site\u2019s saved data after about a week without a visit. The home-screen app keeps your ticks and ratings.</p>'
    : and
      ? steps([
          "Tap the <b>\u22ee</b> menu in Chrome",
          "Tap <b>Add to Home screen</b> (or <b>Install app</b>)",
          "Tap <b>Add</b>"
        ])
      : '<p class="a2p">Open <b>theburg51.github.io/album-club-crate</b> on your phone and add it to your home screen from there.</p>';
  if (ios)
    $("a2h").querySelector("b").textContent =
      innerWidth < 380 ? "Add to home screen to save ticks" : "Add to home screen to keep your ticks";
  bar.hidden = false;
  document.body.classList.add("a2on");
  let dp = null;
  addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    dp = e;
    $("a2i").hidden = false;
    $("a2h").querySelector("span").hidden = true;
  });
  $("a2i").onclick = async () => {
    if (!dp) return;
    dp.prompt();
    await dp.userChoice.catch(() => {});
    dp = null;
    $("a2i").hidden = true;
  };
  $("a2c").onclick = () => {
    store.set("ac.a2x", Date.now() + 14 * 864e5);
    bar.hidden = true;
    document.body.classList.remove("a2on");
  };
  addEventListener("appinstalled", () => {
    bar.hidden = true;
    document.body.classList.remove("a2on");
  });
})();
paintArt();
