// Club Top Albums: the club's favorites from the ratings members share with Nathan (Summary-tab formula, totals only).
// Shows in January and February, or any time with ?top. Albums need 3+ ratings to be ranked at all.
safe("club top albums", () => {
  const S = $("s-top");
  if (!S) return;
  const now = new Date(),
    q = new URLSearchParams(location.search).has("top");
  const on = q || (now.getFullYear() === 2027 && now.getMonth() < 2);
  if (!on || !window.clubData) return;
  const lb = ["⭐", "👍", "😐", "👎"],
    nm = ["favorite", "liked", "fine", "not for me"];
  const byK = new Map([...A, ...NEXT, ...BONUS].map(x => [x.t + "|" + x.a, x]));
  clubData()
    .then(d => {
      if (!d || !d.top || !d.top.length) return;
      const rows = d.top
        .map(k => [k, d.albums[k], byK.get(k)])
        .filter(r => r[1])
        .slice(0, 20);
      if (!rows.length) return;

      $("topL").innerHTML = rows
        .map(([k, c, x], i) => {
          const [t, a] = k.split("|");
          return `<li class="tpr" data-n="${esc(k)}"><span class="tpn">${i + 1}</span>${x ? `<i class="cv sm" data-k="${esc(key(x))}"></i>` : '<i class="cv sm"></i>'}<span class="tpa"><a class="tt ttl" href="#">${esc(t)}</a><span class="ar">${esc(a)}</span><span class="tpc">${c.c
            .map((v, j) => (v ? `<span title="${nm[j]}">${lb[j]} ${v}</span>` : ""))
            .filter(Boolean)
            .join(
              " "
            )}</span></span><span class="tps"><b>${c.s10.toFixed(1)}</b><small>/10</small><i style="width:${c.s10 * 10}%"></i></span></li>`;
        })
        .join("");
      $("topF").textContent =
        `Club score is out of 10: each rating counts ⭐ 10, 👍 8, 😐 5, 👎 1, and an album’s average is evened out until it has a few ratings. Albums need ${d.min || 3} ratings to make the list.`;
      S.hidden = false;
      typeof paintArt === "function" && paintArt();
    })
    .catch(() => {});
  S.addEventListener("click", e => {
    const li = e.target.closest(".tpr");
    if (!li || e.target.closest("button")) return;
    e.preventDefault();
    window.openNotes && openNotes(li.dataset.n, li.querySelector("a.ttl"), null);
  });
});
