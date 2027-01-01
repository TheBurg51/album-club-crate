// holidays: the page dresses up when one is close. Preview any day with ?holiday=YYYY-MM-DD (plain ?holiday shows mid-December).
// Windows: Christmas Dec 1-26 (12-day tree countdown from Dec 13) · Hanukkah blue for its first 3 days, then the menorah carries on in the season's colors · New Year Dec 27-Jan 2 · St. Patrick's Mar 10-17 · Easter the week before through Easter Monday
// · Juneteenth Jun 13-19 · Fourth of July Jun 28-Jul 5 · Halloween Oct 18-31 · Thanksgiving the week before through Friday
window.HOL = (() => {
  const q = new URLSearchParams(location.search),
    qd = q.get("holiday"),
    T = new Date(),
    now =
      qd && /^\d{4}-\d\d-\d\d$/.test(qd)
        ? new Date(qd + "T12:00")
        : q.has("holiday")
          ? new Date(T.getFullYear(), 11, 15, 12)
          : T;
  const Y = now.getFullYear(),
    day = new Date(Y, now.getMonth(), now.getDate()),
    D = (y, m, d) => new Date(y, m, d),
    dd = (a, b) => Math.round((b - a) / 864e5),
    inR = (a, b) => day >= a && day <= b;
  const easter = y => {
    const a = y % 19,
      b = (y / 100) | 0,
      c = y % 100,
      d = (b / 4) | 0,
      e = b % 4,
      f = ((b + 8) / 25) | 0,
      g = ((b - f + 1) / 3) | 0,
      h = (19 * a + b - d - g + 15) % 30,
      i = (c / 4) | 0,
      k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7,
      m = ((a + 11 * h + 22 * l) / 451) | 0,
      mo = ((h + l - 7 * m + 114) / 31) | 0,
      da = ((h + l - 7 * m + 114) % 31) + 1;
    return D(y, mo - 1, da);
  };
  const thanks = y => {
    const f = D(y, 10, 1);
    return D(y, 10, 1 + ((4 - f.getDay() + 7) % 7) + 21);
  };
  // Hanukkah: the evening it begins (hebcal.com); the eighth night is 7 days later and the festival ends the next day
  const HK = {
    2026: [11, 4],
    2027: [11, 24],
    2028: [11, 12],
    2029: [11, 1],
    2030: [11, 20],
    2031: [11, 9],
    2032: [10, 27]
  };
  const hk = [Y, Y - 1]
    .map(y => HK[y] && D(y, HK[y][0], HK[y][1]))
    .find(s => s && inR(s, new Date(s.getFullYear(), s.getMonth(), s.getDate() + 8)));
  const e = easter(Y),
    tg = thanks(Y),
    nyY = now.getMonth() === 0 ? Y : Y + 1;
  let k = null,
    x = {};
  if (inR(D(Y, 11, 31), D(Y, 11, 31)) || inR(D(Y, 0, 1), D(Y, 0, 2))) k = "newyear";
  if (hk) {
    x.night = Math.min(8, dd(hk, day) + 1);
    x.end = dd(hk, day) === 8;
  }
  // The first three days of Hanukkah get the blue look, unless this phone picked the Christmas countdown on the
  // December switch (ac.holv): that choice sticks every day, so the page stays in Christmas colors.
  let holv = null;
  try {
    holv = JSON.parse(localStorage.getItem("ac.holv"));
  } catch (e) {}
  if (k);
  else if (
    hk &&
    dd(hk, day) < 3 &&
    !inR(D(Y, 11, 24), D(Y, 11, 25)) &&
    !(holv === "xm" && inR(D(Y, 11, 1), D(Y, 11, 26)))
  )
    k = "hanukkah";
  else if (inR(D(Y, 11, 1), D(Y, 11, 26))) k = "christmas";
  else if (inR(D(Y, 11, 27), D(Y, 11, 30))) k = "newyear";
  else if (inR(new Date(tg - 7 * 864e5), new Date(+tg + 864e5))) k = "thanksgiving";
  else if (inR(D(Y, 9, 18), D(Y, 9, 31))) k = "halloween";
  else if (inR(D(Y, 5, 28), D(Y, 6, 5))) k = "july4";
  else if (inR(D(Y, 5, 13), D(Y, 5, 19))) k = "juneteenth";
  else if (inR(D(Y, 2, 10), D(Y, 2, 17))) k = "stpat";
  else if (inR(new Date(e - 7 * 864e5), new Date(+e + 864e5))) k = "easter";
  if (!k && hk) k = "hanukkah";
  if (!k) return null;
  x.hkNext =
    (k === "christmas" || k === "hanukkah") && now.getMonth() === 11 && HK[Y] && HK[Y][0] === 11
      ? D(Y, 11, HK[Y][1])
      : null;
  const COLS = {
    christmas: ["#c62f26", "#2f8a4a", "#eeb03b", "#fff8ec", "#9e1f18"],
    hanukkah: ["#2f6fd6", "#c9d4e3", "#eeb03b", "#fff8ec", "#173a7a"],
    newyear: ["#eeb03b", "#f4d27a", "#c9d4e3", "#fff8ec", "#8a6bd6"],
    stpat: ["#2f8a4a", "#5fb86a", "#eeb03b", "#fff8ec", "#1f5d33"],
    easter: ["#f2a7c3", "#a8d8f0", "#f7e08a", "#b9e3a8", "#cdb6f0"],
    juneteenth: ["#c62f26", "#1f6b3a", "#eeb03b", "#111111", "#fff8ec"],
    july4: ["#c62f26", "#2f5fb8", "#fff8ec", "#9e1f18", "#1b3f86"],
    halloween: ["#f07f1d", "#7b3fb8", "#1a1410", "#9ccb4a", "#f4b43a"],
    thanksgiving: ["#c4552a", "#e09a2b", "#8a4b1f", "#c9a227", "#6b3a1a"]
  };
  return { k, now, day, Y, e, tg, hk, nyY, cols: COLS[k], ...x };
})();
// Christmas season decorations: snow on the turntable, a Santa hat on Rocco, holly and lights (also through Hanukkah in December)
(() => {
  const HL = window.HOL;
  if (!HL) return;
  const R = document.documentElement;
  R.classList.add("hol", "hol-" + HL.k);
  if (HL.k === "hanukkah") R.classList.add("hnk");
  if (!(HL.k === "christmas" || (HL.k === "hanukkah" && HL.now.getMonth() === 11))) return;
  R.classList.add("xmas");
  if (LITE || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const deck = document.querySelector(".deck"),
    c = el("canvas");
  c.className = "snow";
  c.setAttribute("aria-hidden", "true");
  deck.append(c);
  const g = c.getContext("2d");
  let W = 0,
    H = 0,
    on = false,
    fl = [];
  const size = () => {
    const r = deck.getBoundingClientRect(),
      d = Math.min(2, devicePixelRatio || 1);
    W = r.width;
    H = r.height;
    c.width = W * d;
    c.height = H * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    fl = Array.from({ length: Math.round(W / 9) }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 0.8 + Math.random() * 2.2,
      s: 0.25 + Math.random() * 0.6,
      w: Math.random() * 6
    }));
  };
  const f = t => {
    if (!on) return;
    g.clearRect(0, 0, W, H);
    fl.forEach((p, i) => {
      g.fillStyle =
        document.documentElement.classList.contains("hnk") && i % 4 === 0
          ? "rgba(170,200,255,.9)"
          : "rgba(255,250,243,.85)";
      p.y += p.s;
      p.x += Math.sin(t / 1400 + p.w) * 0.3;
      if (p.y > H + 3) {
        p.y = -3;
        p.x = Math.random() * W;
      }
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, 7);
      g.fill();
    });
    requestAnimationFrame(f);
  };
  size();
  addEventListener("resize", size);
  new IntersectionObserver(e => {
    const v = e[0].isIntersecting;
    if (v && !on) {
      on = true;
      requestAnimationFrame(f);
    }
    on = v;
  }).observe(deck);
})();
