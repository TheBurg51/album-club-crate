// milestones
const MS = [
  [N, [10, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 600], n => n + " albums heard"],
  [L.length, [50, 125, 250, 375, 500], n => (n === 500 ? "The whole list" : n / 5 + "% of the list")],
  [top10, [5, 10], n => n + " of the top 10"]
];
const lastAdds = A.filter(x => x.w === lastWeek),
  prevOf = (v, arr) => v - arr.length;
const done = [],
  fresh = [];
let nxt = null;
MS.forEach(([v, steps, lab], i) => {
  const before =
    i === 0
      ? N - lastAdds.length
      : i === 1
        ? L.length - lastAdds.filter(x => !x.off).length
        : top10 - lastAdds.filter(x => x.r && x.r <= 10).length;
  steps.forEach(m => {
    if (v >= m) {
      done.push(lab(m));
      if (before < m) fresh.push(lab(m));
    } else if (i === 0 && !nxt) nxt = [m, lab(m)];
  });
});
H(
  "ms",
  done.map(t => `<span class="on">${esc(t)}</span>`).join("") +
    (nxt ? `<span class="nx">Next: ${esc(nxt[1])}</span>` : "")
);
if (nxt) {
  const lo = [0, ...MS[0][1]].filter(m => m < nxt[0]).pop();
  $("msBar").style.width = ((N - lo) / (nxt[0] - lo)) * 100 + "%";
  $("msNext").textContent = `${nxt[0] - N} album${nxt[0] - N === 1 ? "" : "s"} to ${nxt[0]}`;
}
function confetti(n = 90) {
  if (LITE || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = el("div");
  c.className = "cf";
  const cols = window.HOL ? HOL.cols : ["#eeb03b", "#c4552a", "#ee8a55", "#f2e7d8", "#e07a3e"];
  for (let i = 0; i < n; i++) {
    const p = el("i");
    p.style.left = Math.random() * 100 + "%";
    p.style.background = cols[i % 5];
    p.style.setProperty("--dx", Math.random() * 160 - 80 + "px");
    p.style.setProperty("--r", Math.random() * 900 - 450 + "deg");
    p.style.animationDuration = 2.2 + Math.random() * 2 + "s";
    p.style.animationDelay = Math.random() * 0.6 + "s";
    c.append(p);
  }
  document.body.append(c);
  setTimeout(() => c.remove(), 5200);
}
if (fresh.length) {
  const m = fresh[fresh.length - 1];
  $("mscel").hidden = false;
  H(
    "mscel",
    `<div class="bd" aria-hidden="true"><div>${m.match(/^[\d.]+%?/)?.[0] || "★"}<small>${/album/.test(m) ? "ALBUMS" : "CLUB"}</small></div></div><div><b>Milestone: ${esc(m)}!</b><p>Week ${lastWeek} got us there. Nice work, everybody.</p></div><img class="msrk" id="msRk" src="img/rocco-party.webp?v=4" alt="Rocco in a party hat"><button type="button" id="msAgain">Confetti!</button>`
  );
  $("msAgain").onclick = () => {
    confetti();
    const r = $("msRk");
    r.classList.remove("wig");
    void r.offsetWidth;
    r.classList.add("wig");
  };
  if (store.get("ac.ms", "") !== m) {
    // celebrate when the milestone card is actually on screen, so people see what the confetti is for
    const card = $("msAgain").closest("section,.card,div");
    const go = () => {
      store.set("ac.ms", m);
      setTimeout(confetti, 300);
    };
    if (!window.IntersectionObserver) go();
    else {
      const io = new IntersectionObserver(
        es => {
          if (es.some(e => e.isIntersecting)) {
            io.disconnect();
            go();
          }
        },
        { threshold: 0.5 }
      );
      io.observe(card);
    }
  }
}
