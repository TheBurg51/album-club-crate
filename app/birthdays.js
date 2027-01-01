// album birthdays: Apple Music release dates, used only when the year matches the album's original year
function bday() {
  const now = new Date(),
    t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()),
    mon = new Date(t0);
  mon.setDate(t0.getDate() - t0.getDay());
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  const seen = new Set(),
    list = A.filter(
      x => x.am && REL[x.am] && +REL[x.am].slice(0, 4) === x.y && !seen.has(x.am) && seen.add(x.am)
    )
      .map(x => {
        const [, m, d] = REL[x.am].split("-").map(Number);
        let at = new Date(t0.getFullYear(), m - 1, d);
        if (at < mon) at = new Date(t0.getFullYear() + 1, m - 1, d);
        return { x, at, age: at.getFullYear() - x.y };
      })
      .sort((a, b) => a.at - b.at);
  if (!list.length) return;
  const wk = list.filter(o => o.at <= sun),
    f = o => o.at.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
  const card = wk.length
    ? [
        "Album birthdays this week",
        wk
          .slice(0, 2)
          .map(o => `${o.x.t} turns ${o.age}`)
          .join(" · "),
        wk
          .slice(0, 2)
          .map(o => `${o.x.a}, ${f(o)}`)
          .join(" · ")
      ]
    : ["Next album birthday", `${list[0].x.t} turns ${list[0].age}`, `${list[0].x.a} · ${f(list[0])}`];
  let e = $("bday");
  if (!e) {
    e = el("div");
    e.className = "sup";
    e.id = "bday";
    $("supers").prepend(e);
  }
  e.innerHTML = `<span class="k">${card[0]}</span><span class="t">${esc(card[1])}</span><span class="d">${esc(card[2])}</span>`;
}
safe("birthdays", bday);
