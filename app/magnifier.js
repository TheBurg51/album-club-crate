// "Every slot on the list" on phones: touch and slide across the grid and a magnifier shows the album under your finger
// (the square grows, a bubble above the finger shows the cover and title, and the readout below updates as usual)
(() => {
  const g = $("crate");
  if (!g) return;
  const mg = el("div");
  mg.className = "cmag";
  mg.setAttribute("aria-hidden", "true");
  mg.hidden = true;
  document.body.append(mg);
  let cur = null,
    on = false;
  const at = (x, y) => {
    const c = document.elementFromPoint(x, y);
    return c && c.classList.contains("cell") && g.contains(c) ? c : null;
  };
  const show = (c, x, y) => {
    if (c !== cur) {
      cur && cur.classList.remove("zoom");
      cur = c;
      if (c) {
        c.classList.add("zoom");
        const l = c.getAttribute("aria-label");
        if (l) {
          c.onclick && c.onclick();
          const k = c.dataset.k,
            u = k && ART[k],
            m = l.match(/^#(\d+) · (.*?) — (.*?) \((\d+)\)/);
          mg.innerHTML = `${u ? `<img src="${u}" alt="">` : `<i>#${m ? m[1] : ""}</i>`}<span><b>${esc(m ? m[2] : l)}</b><small>${m ? `#${m[1]} · ${esc(m[3])}` : ""}</small></span>`;
        } else
          mg.innerHTML = `<span><b>#${[...g.children].indexOf(c) + 1}</b><small>Not played yet</small></span>`;
      }
    }
    mg.hidden = !c;
    if (c) {
      const r = mg.getBoundingClientRect(),
        w = r.width || 220;
      mg.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + "px";
      mg.style.top = Math.max(8, y - (r.height || 64) - 44) + "px";
    }
  };
  const end = () => {
    on = false;
    cur && cur.classList.remove("zoom");
    cur = null;
    mg.hidden = true;
  };
  g.addEventListener(
    "pointerdown",
    e => {
      if (e.pointerType !== "touch") return;
      on = true;
      show(at(e.clientX, e.clientY), e.clientX, e.clientY);
    },
    { passive: true }
  );
  g.addEventListener(
    "pointermove",
    e => {
      if (on) show(at(e.clientX, e.clientY), e.clientX, e.clientY);
    },
    { passive: true }
  );
  ["pointerup", "pointercancel", "pointerleave"].forEach(t => g.addEventListener(t, end));
  g.addEventListener("contextmenu", e => {
    if (on) e.preventDefault();
  });
  addEventListener("scroll", () => on && end(), { passive: true });
})();
