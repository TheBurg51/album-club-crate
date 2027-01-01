// New Here? Start With These: the club's five highest-rated albums so far, for people who just joined (or haven't picked a week yet).
// A taste of the best of the list, not homework. Hidden once they've picked an earlier join week, rated 5 albums, or tapped Hide.
safe("starter pack", () => {
  if (!window.clubData) return;
  const S = el("section");
  S.className = "panel starter";
  S.id = "s-new";
  S.setAttribute("aria-labelledby", "newH");
  S.hidden = true;
  $("s-week").after(S);
  const byK = new Map(A.map(x => [x.t + "|" + x.a, x])),
    now = new Set([...NEXT, ...BONUS].map(x => x.t + "|" + x.a));
  const want = () =>
    !store.get("ac.stx", false) && (join === null || freshStart) && Object.keys(VOTE).length < 5;
  let rows = null;
  const load = () =>
    clubData()
      .then(d => {
        if (!d || !d.top) return;
        const min = d.min || 3;
        rows = d.top
          .map(k => [k, d.albums[k], byK.get(k)])
          .filter(([k, c, x]) => c && x && c.n >= min && !now.has(k))
          .slice(0, 5);
        draw();
      })
      .catch(() => {});
  const draw = () => {
    if (rows === null && want()) {
      rows = [];
      load();
      return;
    }
    if (!rows || !rows.length || !want()) {
      S.hidden = true;
      return;
    }
    S.innerHTML = `<div class="stTop"><div><p class="eyebrow">Just joined?</p><h2 id="newH">New Here? Start With These</h2></div><button type="button" class="wsec stX">Hide</button></div><p class="stS">The club’s ${["", "one", "two", "three", "four", "five"][rows.length]} favorites so far. A taste of the best of the list, not homework. Tap one for its notes.</p>
  <ol class="topL stL">${rows
    .map(([k, c, x]) => {
      const m = x.am && (LEN[x.am] || store.get("ac.dur", {})[x.am]);
      return `<li class="tpr" data-n="${esc(k)}"><i class="cv sm" data-k="${esc(key(x))}"></i><span class="tpa"><a class="tt ttl" href="#">${esc(x.t)}</a><span class="ar">${esc(x.a)}</span><span class="tpc">${x.y}${m ? ` · ${m} min` : ""}</span></span><span class="tps"><b>${c.s10.toFixed(1)}</b><small>/10</small><i style="width:${c.s10 * 10}%"></i></span></li>`;
    })
    .join("")}</ol>`;
    S.hidden = false;
    typeof paintArt === "function" && paintArt();
  };
  S.addEventListener("click", e => {
    if (e.target.closest(".stX")) {
      store.set("ac.stx", true);
      S.hidden = true;
      toast("Hidden. The club’s favorites will show up in Club Top Albums too.");
      return;
    }
    const li = e.target.closest(".tpr");
    if (!li) return;
    e.preventDefault();
    window.openNotes && openNotes(li.dataset.n, li.querySelector("a.ttl"), null);
  });
  const later = () => setTimeout(draw, 80);
  document.addEventListener("change", e => {
    e.target.closest("#joinSel") && later();
  });
  document.addEventListener(
    "click",
    e => {
      e.target.closest("[data-start],.vt button,[data-go]") && later();
    },
    true
  );
  draw();
  window.crateStarter = draw;
});
