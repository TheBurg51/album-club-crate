// first visit on this device (nothing saved yet): a short welcome with what to do first. "How it works" in the footer brings it back.
(() => {
  const iosWeb =
    (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) &&
    !(matchMedia("(display-mode: standalone)").matches || navigator.standalone);
  const welcome = () => {
    if (document.querySelector(".wel")) return;
    const o = el("div");
    o.className = "wel";
    o.setAttribute("role", "dialog");
    o.setAttribute("aria-modal", "true");
    o.setAttribute("aria-labelledby", "welH");
    o.innerHTML = `<div class="welc"><img src="img/rocco-sit.webp?v=4" alt="Rocco sitting pretty"><h2 id="welH">Welcome to the Crate!</h2><p>We’re listening our way through Rolling Stone’s 500 Greatest Albums, two a week. <b>Jump in with this week’s albums. No catching up needed.</b></p><p class="welr"><b>Been here before?</b> If your ticks are gone, <button type="button" class="wlink" data-go="move">restore them from your backup</button>.</p>
<ol><li><b>Two albums every Sunday.</b> They’re up top under This Week’s Albums, with links to listen. Most run under an hour. Twice a month it’s Show &amp; Tell: one member picks an album that’s not on the list.</li>
<li><b>Start this week.</b> The albums the club heard before you go in your Back Catalog, there whenever you’re curious. No pressure to catch up.</li>
<li><b>Tick, rate, swipe.</b> Tick off albums as you hear them and rate them 👎 😐 👍 or ⭐, or swipe through them in Swipe Your Crate. Didn’t hear one? Tap 🎧 and it goes in your Back Catalog. Only you see your ratings.</li>
${iosWeb ? "<li><b>Add it to your home screen.</b> On iPhone this keeps your progress safe: Safari clears a site’s saved ticks and ratings after about a week away, and the home-screen app doesn’t.</li>" : "<li><b>Add it to your home screen</b> so it’s one tap away, like an app.</li>"}</ol>
<div class="welb"><button type="button" class="xb" data-go="now">Start with this week</button><button type="button" class="wsec" data-go="join">I joined earlier</button><button type="button" class="wsec" data-go="x">Just looking around</button><button type="button" class="wlink" data-go="move">I’ve already got a crate on another device</button></div></div>`;
    const close = () => {
        o.remove();
        store.set("ac.welcomed", 1);
        document.removeEventListener("keydown", esc_);
      },
      esc_ = e => {
        e.key === "Escape" && close();
      };
    o.onclick = e => {
      const b = e.target.closest("[data-go]");
      if (e.target === o) return close();
      if (!b) return;
      close();
      const g = b.dataset.go;
      if (g === "now") {
        window.crateStartNow && crateStartNow();
        $("s-week").scrollIntoView({ behavior: "smooth", block: "start" });
      }
      if (g === "join") {
        $("s-crate").scrollIntoView({ behavior: "smooth", block: "start" });
        setTimeout(() => {
          $("joinSel").focus();
          try {
            $("joinSel").showPicker();
          } catch (e) {}
        }, 500);
      }
      if (g === "move") window.crateRestore ? crateRestore() : ($("xfer").open = true);
    };
    document.addEventListener("keydown", esc_);
    document.body.append(o);
    setTimeout(() => o.querySelector(".xb").focus({ preventScroll: true }), 50);
  };
  $("howBtn").onclick = welcome;
  let fresh = true;
  try {
    fresh = !["ac.join", "ac.caught", "ac.vote", "ac.welcomed", "ac.skip"].some(
      k => localStorage.getItem(k) !== null
    );
  } catch (e) {
    fresh = false;
  }
  if (
    fresh &&
    !/[?&](code|ahead|covers|wrapped|help)\b/.test(location.search) &&
    location.hash !== "#wrapped"
  )
    setTimeout(welcome, 900);
})();
