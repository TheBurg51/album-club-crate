// Pop-up cards (.wel: welcome, Questions?, Send my pick, Restore your crate) act like the album sheet on phones:
// they rise from the bottom, the page behind them can't scroll, and you can drag them down to close them
// (by the grabber at any time, or from the content once it's scrolled to the top). Any new .wel card gets this
// automatically, so future cards behave the same way.
safe("sheets", () => {
  const phone = matchMedia("(max-width:640px)"),
    R = document.documentElement;
  const enhance = o => {
    const c = o.querySelector(".welc");
    if (!c || o.dataset.sheet) return;
    o.dataset.sheet = "1";
    R.classList.add("welopen");
    const g = el("div");
    g.className = "welg";
    // every card gets a close button pinned at its top right (cards that brought their own keep it, moved to the top)
    let x = c.querySelector(".hcl");
    if (!x) {
      x = el("button");
      x.type = "button";
      x.className = "hcl";
      x.setAttribute("aria-label", "Close");
      x.textContent = "\u00d7";
    }
    g.append(x);
    // the header stays put and only the body scrolls, so text never slides under (or through) the header
    const bd = el("div");
    bd.className = "welbd";
    bd.append(...c.childNodes);
    c.append(g, bd);
    x.addEventListener("click", e => {
      e.stopPropagation();
      close();
    });
    // closing goes through the card's own backdrop-tap handler, so each card tidies up after itself
    const close = () => o.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    let y0 = 0,
      ty = 0,
      t0 = 0,
      dy = 0,
      drag = false,
      fromBody = false;
    const snap = () => {
      c.classList.remove("drag");
      c.style.transition = "transform .3s cubic-bezier(.2,.9,.3,1)";
      c.style.transform = "";
      o.style.background = "";
      setTimeout(() => (c.style.transition = ""), 320);
    };
    const dismiss = () => {
      c.classList.remove("drag");
      c.style.transition = "transform .22s cubic-bezier(.4,0,1,1)";
      c.style.transform = "translateY(105%)";
      setTimeout(close, 210);
    };
    o.addEventListener(
      "touchstart",
      e => {
        y0 = ty = e.touches[0].clientY;
        t0 = e.timeStamp;
        dy = 0;
        drag = false;
        fromBody = bd.contains(e.target);
      },
      { passive: true }
    );
    o.addEventListener(
      "touchmove",
      e => {
        const y = e.touches[0].clientY,
          step = y - ty;
        ty = y;
        dy = y - y0;
        if (
          phone.matches &&
          !drag &&
          dy > 6 &&
          (!fromBody || bd.scrollTop <= 0) &&
          e.touches.length === 1 &&
          !e.target.closest("input,textarea,select")
        ) {
          drag = true;
          y0 = y - 1;
          dy = 1;
          c.classList.add("drag");
        }
        if (drag) {
          e.preventDefault();
          c.style.transform = `translateY(${Math.max(0, dy)}px)`;
          o.style.background = `rgba(27,21,17,${0.6 * Math.max(0, 1 - dy / c.offsetHeight)})`;
          return;
        }
        // keep the page behind still: no scrolling from the backdrop, or past either end of the card
        if (!bd.contains(e.target)) return e.preventDefault();
        const top = bd.scrollTop <= 0,
          end = bd.scrollTop + bd.clientHeight >= bd.scrollHeight - 1;
        if ((step > 0 && top) || (step < 0 && end)) e.preventDefault();
      },
      { passive: false }
    );
    o.addEventListener(
      "touchend",
      e => {
        if (!drag) return;
        drag = false;
        const v = dy / Math.max(1, e.timeStamp - t0);
        dy > Math.min(140, c.offsetHeight * 0.25) || (v > 0.55 && dy > 40) ? dismiss() : snap();
      },
      { passive: true }
    );
    o.addEventListener(
      "touchcancel",
      () => {
        if (drag) {
          drag = false;
          snap();
        }
      },
      { passive: true }
    );
  };
  new MutationObserver(ms => {
    ms.forEach(m => m.addedNodes.forEach(n => n.classList?.contains("wel") && enhance(n)));
    if (!document.querySelector(".wel")) R.classList.remove("welopen");
  }).observe(document.body, { childList: true });
  Q(".wel").forEach(enhance);
});
