// holiday greetings: a themed strip under the masthead and a themed "The Crate" bar, plus Christmas lights and a Hanukkah menorah
(() => {
  const H = window.HOL;
  if (!H) return;
  const r = document.documentElement,
    k = H.k,
    d = H.day,
    Y = H.Y,
    DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const left = t => Math.round((t - d) / 864e5),
    until = (t, name) => {
      const n = left(t);
      return n === 1 ? `${name[0].toUpperCase() + name.slice(1)} is tomorrow.` : `${n} sleeps till ${name}.`;
    };
  if (r.classList.contains("xmas")) {
    const cols = ["#d63a2f", "#2f8a4a", "#eeb03b", "#2f6fd6", "#d63a2f", "#eeb03b", "#2f8a4a", "#c9d4e3"];
    let b = "";
    for (let i = 0; i < 28; i++) {
      const x = i * (100 / 27);
      b += `<i style="left:${x}%;--c:${cols[i % cols.length]};--d:${((i * 0.37) % 2).toFixed(2)}s;top:${(Math.sin(i * 0.9) * 3 + 6).toFixed(1)}px"></i>`;
    }
    $("lights").innerHTML =
      `<svg viewBox="0 0 100 10" preserveAspectRatio="none"><path d="M0 5 ${Array.from({ length: 27 }, (_, i) => `Q${(i * 100) / 27 + 1.85} ${i % 2 ? 2 : 10} ${((i + 1) * 100) / 27} 5`).join(" ")}" fill="none" stroke="#2b211a" stroke-width=".35" vector-effect="non-scaling-stroke"/></svg>${b}`;
  }
  const men = (n, bc = "#2f6fd6") => {
    let c = "";
    const pos = [0, 1, 2, 3, 5, 6, 7, 8],
      litSet = new Set([4]);
    for (let k = 0; k < n; k++) litSet.add(pos[7 - k]);
    for (let i = 0; i < 9; i++) {
      const x = 8 + i * 10.5,
        sh = i === 4,
        top = sh ? 10 : 16,
        on = litSet.has(i);
      c += `<rect x="${x - 1.6}" y="${top}" width="3.2" height="${30 - top}" rx=".8" fill="${on ? "#e9eef7" : "#c9d4e3"}" opacity="${on ? 1 : 0.45}"/>${on ? `<path class="fl" d="M${x} ${top - 8}c2.4 3 2.4 5.6 0 6.8c-2.4-1.2-2.4-3.8 0-6.8Z" fill="#f4b43a" style="animation-delay:${(i * 0.21).toFixed(2)}s"/>` : ""}`;
    }
    return `<svg class="men" viewBox="0 0 100 46" aria-hidden="true"><path d="M8 30H93M50 30V40M36 42H64" stroke="${bc}" stroke-width="3.4" stroke-linecap="round" fill="none"/>${[1, 2, 3, 4].map(k => `<path d="M${50 - k * 10.5} 30Q50 ${30 + k * 3.2} ${50 + k * 10.5} 30" stroke="${bc}" stroke-width="2" fill="none" opacity=".55"/>`).join("")}${c}</svg>`;
  };
  // ornaments scattered evenly over the tiered tree (Lloyd-relaxed), in an order that spreads each day's new one out; vintage Shiny Brite-style colors
  const OR = [
      [32.6, 36.3],
      [16.6, 52.7],
      [44.5, 53.3],
      [30.2, 18.0],
      [31.8, 53.6],
      [20.9, 34.6],
      [40.4, 43.3],
      [24.4, 47.1],
      [33.1, 25.0],
      [37.9, 31.3],
      [36.1, 48.4],
      [24.8, 53.7],
      [22.0, 40.8],
      [28.2, 42.1],
      [17.6, 46.5],
      [23.7, 29.2],
      [30.1, 48.1],
      [38.3, 53.5],
      [27.7, 23.8],
      [26.5, 35.0],
      [35.0, 41.8],
      [31.6, 30.2],
      [41.9, 48.8],
      [39.2, 36.3]
    ],
    OC = [
      "#b8383b",
      "#2f8c8a",
      "#d9a43a",
      "#e38fa2",
      "#c9ccd1",
      "#7b9fc9",
      "#efe2c4",
      "#c4733a",
      "#8b4f7e",
      "#2f8c8a",
      "#b8383b",
      "#d9a43a",
      "#e38fa2",
      "#c9ccd1",
      "#7b9fc9",
      "#efe2c4",
      "#8b4f7e",
      "#c4733a",
      "#b8383b",
      "#2f8c8a",
      "#d9a43a",
      "#e38fa2",
      "#c9ccd1",
      "#7b9fc9"
    ];
  const tree = n => {
    let o = "";
    OR.forEach(([x, y], i) => {
      const on = i < n;
      o += on
        ? `<circle cx="${x}" cy="${y}" r="2.5" fill="${OC[i]}"${i === n - 1 && n < 25 ? ' class="tw"' : ""}/>`
        : `<circle cx="${x}" cy="${y}" r="2.1" fill="none" stroke="#fff8ec" stroke-width=".6" opacity=".35"/>`;
    });
    return `<svg class="tree" viewBox="0 0 60 66" aria-hidden="true"><path d="M30 8 52 58H8Z" fill="#4f9c5c"/><path d="M30 8 46 36H14Z" fill="#62b070"/><path d="M30 8 39 24H21Z" fill="#74c182"/><rect x="26.5" y="58" width="7" height="6" rx="1" fill="#8a5a33"/>${o}<path class="${n >= 25 ? "star on" : "star"}" d="M30 0l2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5-3.7-3.4 5-.6Z" fill="${n >= 25 ? "#f4c84a" : "none"}" stroke="#f4c84a" stroke-width="${n >= 25 ? 0 : 0.9}" opacity="${n >= 25 ? 1 : 0.55}"/></svg>`;
  };
  // Christmas countdown: Dec 1-25, one ornament a day (24 on the tree by Christmas Eve) and the star on Christmas Day
  const XM = () => {
    const dt = d.getDate(),
      t = tree(Math.min(25, dt));
    // Christmas Day: Santa Rocco takes the tree's place
    if (dt === 25)
      return [
        '<img class="santa" src="img/rocco-santa.webp?v=2" alt="" width="165" height="200">',
        H.hk
          ? "<b>Merry Christmas and happy Hanukkah</b> from Santa Rocco and the Crate!"
          : "<b>Merry Christmas</b> from Santa Rocco and the Crate! Something cozy on the turntable today?"
      ];
    if (dt > 25) return [t, "<b>Happy holidays from the Crate!</b> Hope it was a cozy one."];
    if (dt === 24)
      return [t, "<b>Merry Christmas Eve!</b> The last ornament is on. Santa Rocco visits tomorrow."];
    const n = 25 - dt;
    return [
      t,
      `<b>${n} days till Christmas.</b> ${dt === 1 ? "The tree\u2019s up. A new ornament goes on every day." : `Ornament ${dt} of 24 is on the tree.`}`
    ];
  };
  const ord = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"];
  const G = {
    christmas: () => {
      if (H.night && d.getDate() < 24) {
        const dt = d.getDate();
        return [
          men(H.night, "#eeb03b"),
          `<b>Happy Hanukkah!</b> ${H.end ? "Last day of the festival of lights." : `Tonight is the ${ord[H.night - 1]} night.`} ${25 - dt} days till Christmas.`
        ];
      }
      return XM();
    },
    hanukkah: () => [
      men(H.night),
      `<b>Happy Hanukkah!</b> ${H.end ? "Last day of the festival of lights." : `Tonight is the ${ord[H.night - 1]} night.`} Chag sameach from the Crate.`
    ],
    newyear: () => {
      const m = d.getMonth(),
        dt = d.getDate();
      if (m === 11)
        return [
          "\u{1F942}",
          `<b>${dt === 31 ? "Happy New Year\u2019s Eve!" : `Counting Down to ${Y + 1}`}</b><span class="nyc" role="timer" aria-label="Time left until ${Y + 1}"></span>`
        ];
      if (m === 0)
        return ["\u{1F942}", `<b>Happy New Year!</b> Here\u2019s to another year of albums in ${Y}.`];
      return [
        "\u{1F942}",
        `<b>New Year\u2019s week on the Crate.</b> Last spins of ${Y}, ${left(new Date(Y, 11, 31))} days to go.`
      ];
    },
    stpat: () =>
      d.getDate() === 17
        ? ["\u2618\uFE0F", "<b>Happy St. Patrick\u2019s Day!</b> Something green on the turntable?"]
        : [
            "\u2618\uFE0F",
            `<b>St. Paddy\u2019s week on the Crate.</b> ${until(new Date(Y, 2, 17), "St. Patrick\u2019s Day")}`
          ],
    easter: () => {
      const n = left(H.e);
      return n === 0
        ? ["\u{1F423}", "<b>Happy Easter</b> from Rocco and the Crate!"]
        : n < 0
          ? ["\u{1F423}", "<b>Hope you had a sweet Easter!</b>"]
          : [
              "\u{1F423}",
              `<b>Easter is coming.</b> ${n === 1 ? "It\u2019s tomorrow." : `Easter Sunday is ${MON[H.e.getMonth()]} ${H.e.getDate()}.`}`
            ];
    },
    juneteenth: () =>
      d.getDate() === 19
        ? [
            "\u2605",
            "<b>Happy Juneteenth.</b> On June 19, 1865, the news of freedom reached Galveston, Texas."
          ]
        : [
            "\u2605",
            `<b>Juneteenth is ${DAY[new Date(Y, 5, 19).getDay()]}, June 19.</b> Marking the day in 1865 the news of freedom reached Galveston, Texas.`
          ],
    july4: () => {
      const m = d.getMonth(),
        dt = d.getDate();
      return m === 6 && dt === 4
        ? ["\u{1F386}", "<b>Happy Fourth of July!</b> Fireworks optional, turntable mandatory."]
        : m === 6 && dt === 5
          ? ["\u{1F386}", "<b>Hope you had a great Fourth!</b>"]
          : [
              "\u{1F386}",
              `<b>Fourth of July week on the Crate.</b> ${until(new Date(Y, 6, 4), "the Fourth")}`
            ];
    },
    halloween: () =>
      d.getDate() === 31
        ? ["\u{1F383}", "<b>Happy Halloween!</b> Something spooky on the turntable tonight?"]
        : ["\u{1F383}", `<b>Spooky season on the Crate.</b> ${until(new Date(Y, 9, 31), "Halloween")}`],
    thanksgiving: () => {
      const n = left(H.tg);
      return n === 0
        ? ["\u{1F983}", "<b>Happy Thanksgiving</b> from Rocco and the Crate!"]
        : n < 0
          ? ["\u{1F983}", "<b>Hope you had a great Thanksgiving!</b> Leftovers and a record?"]
          : [
              "\u{1F983}",
              `<b>Thanksgiving week on the Crate.</b> ${n === 1 ? "It\u2019s tomorrow." : `Thanksgiving is Thursday, Nov ${H.tg.getDate()}.`}`
            ];
    }
  };
  // December: when Christmas and Hanukkah share the month, people can pick which countdown the strip shows (remembered per phone, ac.holv)
  const both = (k === "christmas" || k === "hanukkah") && d.getMonth() === 11 && !!H.hkNext,
    dt0 = d.getDate(),
    hkS = H.hkNext,
    bc = k === "hanukkah" ? undefined : "#eeb03b";
  const V = {
    hk: () => {
      if (H.night)
        return [
          men(H.night, bc),
          `<b>Happy Hanukkah!</b> ${H.end ? "Last day of the festival of lights." : `Tonight is the ${ord[H.night - 1]} night.`} Chag sameach from the Crate.`
        ];
      if (d < hkS) {
        const n = Math.round((hkS - new Date(Y, d.getMonth(), dt0)) / 864e5);
        return [
          men(0, bc),
          `<b>${n === 1 ? "Hanukkah starts tonight" : `${n} days till Hanukkah`}.</b> ${n === 1 ? "The first candle goes on at sundown." : `The first candle goes on ${DAY[hkS.getDay()]} night, Dec ${hkS.getDate()}.`}`
        ];
      }
      return [men(8, bc), "<b>Hanukkah wrapped up</b> for this year. Chag sameach from the Crate."];
    },
    xm: () => XM()
  };
  let view = both ? store.get("ac.holv", null) : null;
  if (view && !V[view]) view = null;
  // once Hanukkah is over, a Hanukkah pick doesn't hold the strip on "wrapped up" all the way to Christmas
  if (view === "hk" && !H.hk && d > hkS) view = null;
  const draw = () => {
    const [ic, msg] = view ? V[view]() : G[k]();
    const hb = $("holbar"),
      auto = view || (/class="men"/.test(ic) ? "hk" : "xm");
    hb.innerHTML = `<span class="hbi">${ic}</span><p>${msg}</p>${both ? `<span class="hsw" role="group" aria-label="Countdown"><button type="button" data-v="hk" aria-pressed="${auto === "hk"}" aria-label="Show the Hanukkah countdown">\u{1F54E}</button><button type="button" data-v="xm" aria-pressed="${auto === "xm"}" aria-label="Show the Christmas countdown">\u{1F384}</button></span>` : ""}`;
    hb.hidden = false;
    hb.querySelectorAll(".hsw button").forEach(
      b =>
        (b.onclick = () => {
          view = b.dataset.v;
          store.set("ac.holv", view);
          // in Hanukkah's blue days the choice also sets the page's colors, so redraw the whole page in the new look
          if (
            (view === "xm" && k === "hanukkah") ||
            (view === "hk" && k === "christmas" && H.hk && H.night <= 3)
          )
            return location.reload();
          draw();
        })
    );
  };
  draw();
  // New Year's countdown: ticks every second to local midnight on Jan 1, then confetti and a Happy New Year strip.
  // The clock follows the page's date (so ?holiday=YYYY-12-31 previews that day); ?nyt=20 starts it 20 seconds from midnight to test the turn.
  (() => {
    const c = document.querySelector("#holbar .nyc");
    if (!c) return;
    const q = new URLSearchParams(location.search),
      goal = new Date(Y + 1, 0, 1).getTime(),
      off = q.has("nyt") ? goal - (+q.get("nyt") || 10) * 1e3 - Date.now() : H.now.getTime() - Date.now(),
      p = n => String(n).padStart(2, "0");
    let tm = 0;
    const unit = (n, l, s) =>
      `<span class="nycU"><b>${n}</b><small>${l}</small><i class="sr">${s} </i></span>`;
    const tick = () => {
      const ms = goal - (Date.now() + off);
      if (ms <= 0) {
        clearInterval(tm);
        const hb = $("holbar");
        hb.classList.remove("nyLast");
        hb.querySelector(".hbi").textContent = "\u{1F389}";
        hb.querySelector("p").innerHTML =
          `<b>Happy New Year!</b> Welcome to ${Y + 1}. Here\u2019s to another year of albums.`;
        typeof confetti === "function" && confetti(160);
        typeof toast === "function" &&
          toast(`\u{1F389} Happy ${Y + 1}! Thanks for spinning with us.`, "party");
        return;
      }
      const t = Math.ceil(ms / 1e3),
        dd = Math.floor(t / 86400),
        h = Math.floor((t % 86400) / 3600),
        m = Math.floor((t % 3600) / 60),
        sec = t % 60;
      c.innerHTML =
        (dd ? unit(dd, "d", dd === 1 ? "day" : "days") : "") +
        (dd || h ? unit(dd ? p(h) : h, "h", "hours") : "") +
        unit(p(m), "m", "minutes") +
        unit(p(sec), "s", "seconds");
      $("holbar").classList.toggle("nyLast", t <= 10);
    };
    tick();
    const sync = () => {
      tick();
      tm = setInterval(tick, 1e3);
    };
    setTimeout(sync, 1000 - ((Date.now() + off) % 1000));
  })();
  // the slim "The Crate" bar that shows once you scroll gets the same theme
  const IC = {
    christmas: ["\u{1F384}", "\u2744\uFE0F"],
    hanukkah: ["\u{1F54E}", "\u2728"],
    newyear: ["\u{1F942}", "\u2728"],
    stpat: ["\u2618\uFE0F", "\u2618\uFE0F"],
    easter: ["\u{1F423}", "\u{1F337}"],
    juneteenth: ["\u2605", "\u2605"],
    july4: ["\u{1F386}", "\u{1F387}"],
    halloween: ["\u{1F383}", "\u{1F987}"],
    thanksgiving: ["\u{1F983}", "\u{1F342}"]
  }[k];
  const ch = $("chd")?.querySelector(".cht");
  if (ch)
    ch.innerHTML = `<span class="chi" aria-hidden="true">${IC[0]}</span>The Crate<span class="chi" aria-hidden="true">${IC[1]}</span>`;
})();
