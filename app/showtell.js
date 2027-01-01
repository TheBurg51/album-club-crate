// Show & Tell gallery
H(
  "stg",
  snt
    .slice()
    .reverse()
    .map(
      x =>
        `<a class="tt" data-q="${esc(x.t + " " + x.a)}" data-am="${x.am || ""}" target="_blank" rel="noopener"><i class="cv" data-k="${esc(key(x))}"></i><b>${esc(x.t)}</b><span class="ar">${esc(x.a)} · ${x.y}</span>${tag(x)}<span class="ar stD">${new Date(2026, 4, 7 * x.w + 3).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</span></a>`
    )
    .join("")
);
// Show & Tell row: arrow buttons on wider screens, hidden when everything fits
(() => {
  const r = $("stg"),
    bs = [...Q("#stgArw button")],
    up = () => {
      const over = r.scrollWidth > r.clientWidth + 4;
      $("stgArw").hidden = !over;
      bs[0].disabled = r.scrollLeft < 4;
      bs[1].disabled = r.scrollLeft + r.clientWidth >= r.scrollWidth - 4;
    };
  bs.forEach(b => (b.onclick = () => r.scrollBy({ left: +b.dataset.d * r.clientWidth * 0.8 })));
  r.addEventListener("scroll", up, { passive: true });
  addEventListener("resize", up);
  up();
})();
