// turntable: drag or flick the record, tap the arm to play a random album from the crate
const rec = $("rec"),
  lab = $("lab"),
  arm = $("arm");
let ang = 0,
  vel = 0,
  drg = null,
  play = false,
  spinN = 0,
  live = false,
  rt = 0,
  raf = 0,
  lt = 0;
const tick = t => {
  const dt = Math.min(0.05, lt ? (t - lt) / 1000 : 0);
  lt = t;
  if (drg && t - drg.t > 45) vel *= 0.5;
  if (fadeAt && live) {
    const k = Math.min(1, (t - fadeAt) / FADE);
    try {
      au.volume = fadeV * (1 - k) * (1 - k);
    } catch (e) {}
  } else if (live) {
    const r = Math.abs(vel) / 200,
      q = Math.abs(r - 1) < 0.15 ? 1 : Math.round(Math.min(2.5, Math.max(0.5, r)) * 4) / 4;
    if (r < 0.08) {
      au.paused || au.pause();
    } else {
      if (q !== au.playbackRate && t - rt > 150) {
        au.playbackRate = q;
        rt = t;
      }
      au.paused && au.play().catch(() => {});
    }
  }
  if (!drg) {
    vel = play ? vel + (200 - vel) * Math.min(1, dt * 2.5) : vel * Math.pow(0.35, dt);
    ang += vel * dt;
  }
  if (!window.deckOff) {
    rec.style.transform = `rotate(${ang}deg)`;
    const rp = Math.abs(vel) > 5 ? `<b>${(Math.abs(vel) / 6).toFixed(0)}</b> RPM` : "33⅓ RPM";
    rp !== tick.rp && ($("rpm").innerHTML = tick.rp = rp);
  }
  raf = play || drg || Math.abs(vel) > 1 ? requestAnimationFrame(tick) : ((lt = 0), 0);
};
const go = () => raf || (raf = requestAnimationFrame(tick)),
  aAt = e => {
    const r = rec.getBoundingClientRect();
    return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI;
  };
rec.onpointerdown = e => {
  play || (wake(), unlock());
  rec.setPointerCapture(e.pointerId);
  drg = { a: aAt(e), t: e.timeStamp, tot: 0 };
  vel = 0;
  go();
};
rec.onpointermove = e => {
  if (!drg) return;
  const a = aAt(e),
    d = ((a - drg.a + 540) % 360) - 180,
    dt = Math.max(8, e.timeStamp - drg.t) / 1000;
  ang += d;
  drg.tot += Math.abs(d);
  vel = Math.max(-2400, Math.min(2400, vel * 0.4 + (d / dt) * 0.6));
  drg = { a, t: e.timeStamp };
  play ? scratch(Math.abs(d)) : idleScr(Math.abs(d), d);
};
rec.onpointerup = rec.onpointercancel = e => {
  play || release();
  if (drg && e.timeStamp - drg.t > 90) vel = 0;
  const g = drg;
  drg = null;
  if (e.type !== "pointerup") return;
  if (waitTap) return waitTap();
  if (g && !play && (Math.abs(vel) > 650 || g.tot > 900)) drop(true);
};
rec.addEventListener("touchstart", () => wake(), { passive: true });
rec.addEventListener("touchend", () => {
  play || !ac || ac.state === "running" || wake();
  if (waitTap) waitTap();
  else if (play && !live && au.src === SIL) unlock(true);
});
// colored vinyl pressed from the album cover: splatter, swirl or split, chosen per album so it's always the same
const seeded = n => () => {
  n |= 0;
  n = (n + 0x6d2b79f5) | 0;
  let t = Math.imul(n ^ (n >>> 15), 1 | n);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
function palette(u) {
  return new Promise(ok => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => {
      try {
        const c = el("canvas");
        c.width = c.height = 32;
        const g = c.getContext("2d");
        g.drawImage(im, 0, 0, 32, 32);
        const d = g.getImageData(0, 0, 32, 32).data,
          b = {};
        for (let i = 0; i < d.length; i += 4) {
          const k = (d[i] >> 5) + "," + (d[i + 1] >> 5) + "," + (d[i + 2] >> 5),
            o = b[k] || (b[k] = { n: 0, r: 0, g: 0, b: 0 });
          o.n++;
          o.r += d[i];
          o.g += d[i + 1];
          o.b += d[i + 2];
        }
        const cs = Object.values(b)
            .map(o => [o.r / o.n, o.g / o.n, o.b / o.n, o.n])
            .sort((a, b) => b[3] - a[3]),
          pick = [];
        for (const x of cs) {
          if (pick.every(p => Math.hypot(p[0] - x[0], p[1] - x[1], p[2] - x[2]) > 80)) pick.push(x);
          if (pick.length === 3) break;
        }
        while (pick.length < 3) {
          const [r, g, b2] = pick[0] || [40, 40, 40],
            f = pick.length === 1 ? 1.45 : 0.55;
          pick.push([Math.min(255, r * f + 20), Math.min(255, g * f + 20), Math.min(255, b2 * f + 20)]);
        }
        ok(pick.map(([r, g, b]) => `rgb(${r | 0},${g | 0},${b | 0})`));
      } catch (e) {
        ok(null);
      }
    };
    im.onerror = () => ok(null);
    im.src = u;
  });
}
async function pressVinyl(x) {
  const v = $("vc"),
    u = ART[key(x)];
  v.classList.remove("on");
  if (!u) return;
  const c = await palette(u);
  if (!c || lab.dataset.k !== key(x)) return;
  const rnd = seeded(+x.am || x.t.length * 7919),
    style = Math.floor(rnd() * 3);
  let bg;
  if (style === 0) {
    const spots = [];
    for (let i = 0; i < 70; i++) {
      const r = i < 8 ? 2 + rnd() * 2.2 : 0.4 + rnd() * 1.4,
        cc = c[1 + (i % 2)];
      spots.push(
        `radial-gradient(circle at ${8 + rnd() * 84}% ${8 + rnd() * 84}%,${cc} ${r}%,transparent ${r + 0.6}%)`
      );
    }
    bg = spots.join(",") + `,${c[0]}`;
  } else if (style === 1) {
    const a = rnd() * 360;
    bg = `conic-gradient(from ${a}deg,${c[0]},${c[1]} 18%,${c[0]} 33%,${c[2]} 52%,${c[1]} 70%,${c[0]} 86%,${c[2]})`;
  } else {
    const a = rnd() * 180,
      mx = `color-mix(in srgb,${c[0]} 50%,${c[1]})`;
    bg = `radial-gradient(circle at ${20 + rnd() * 60}% ${20 + rnd() * 60}%,color-mix(in srgb,${c[2]} 30%,transparent),transparent 55%),linear-gradient(${a}deg,${c[0]} 0%,${c[0]} 30%,${mx} 50%,${c[1]} 70%,${c[1]} 100%)`;
  }
  v.style.background = bg;
  requestAnimationFrame(() => v.classList.add("on"));
}
const setLab = x => {
  x ? (lab.dataset.k = key(x)) : delete lab.dataset.k;
  x ? setTimeout(() => pressVinyl(x)) : $("vc").classList.remove("on");
  lab.classList.remove("art");
  lab.style.backgroundImage = "";
  paintArt();
};
// sound: needle thump + vinyl crackle (made in the browser) and a 30-second Apple Music preview of a random track
const au = new Audio();
au.preload = "none";
let ac = null,
  crk = null,
  cg = null;
// soft ending: over the last ~2 seconds the preview fades out while the needle crackle swells a little, so the song melts into the run-out groove (iPhones ignore volume, so the crackle softens the cut there)
const FADE = 2000;
let fadeAt = 0,
  fadeV = 0.85;
au.ontimeupdate = () => {
  if (
    live &&
    !fadeAt &&
    au.duration &&
    isFinite(au.duration) &&
    au.duration - au.currentTime <= FADE / 1000 + 0.15
  ) {
    fadeAt = performance.now();
    fadeV = au.volume;
    cg && ac && cg.gain.setTargetAtTime(0.34, ac.currentTime, 0.5);
  }
};
function vinyl(on) {
  if (!on && !ac) return;
  held = true;
  try {
    if (on && navigator.audioSession) navigator.audioSession.type = "playback";
    ac = ac && ac.state !== "closed" ? ac : new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    const t = ac.currentTime;
    if (on) {
      const n = ac.sampleRate * 3,
        b = ac.createBuffer(1, n, ac.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.0035;
      for (let k = 0, c = Math.round((n / ac.sampleRate) * 4.5); k < c; k++) {
        const at = (Math.random() * (n - 60)) | 0,
          amp = (0.08 + Math.random() * 0.22) * (Math.random() < 0.15 ? 2 : 1),
          len = 8 + ((Math.random() * 30) | 0),
          sg = Math.random() < 0.5 ? -1 : 1;
        for (let j = 0; j < len; j++) d[at + j] += sg * amp * Math.exp(-j / (len / 3)) * (j % 2 ? -0.6 : 1);
      }
      crk = ac.createBufferSource();
      crk.buffer = b;
      crk.loop = true;
      const f = ac.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 3200;
      f.Q.value = 0.5;
      cg = ac.createGain();
      cg.gain.setValueAtTime(0, t);
      cg.gain.linearRampToValueAtTime(0.22, t + 0.3);
      crk.connect(f).connect(cg).connect(ac.destination);
      crk.start();
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.frequency.setValueAtTime(90, t);
      o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
      g.gain.setValueAtTime(0.35, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + 0.25);
    } else if (crk) {
      cg.gain.setTargetAtTime(0, t, 0.15);
      crk.stop(t + 0.6);
      crk = null;
    }
  } catch (e) {}
}
// needle up: spinning the record by hand still scratches. "ambient" mixes with other apps, so it won't stop Spotify.
// wake() runs on the touch itself (iPhones only let audio start inside a touch, not a drag), so scratching works again after a song closed the old context
function wake() {
  if (play) return;
  try {
    if (navigator.audioSession) navigator.audioSession.type = "ambient";
    ac = ac && ac.state !== "closed" ? ac : new (window.AudioContext || window.webkitAudioContext)();
    held = true;
    clearTimeout(relT);
    ac.state !== "running" && ac.resume();
  } catch (e) {}
}
function idleScr(m, d) {
  if (m < 0.5) return;
  wake();
  scratch(m, d);
}
function scratch(m, d) {
  if (!ac || m < 0.5) return;
  try {
    const t = ac.currentTime,
      n = Math.floor(ac.sampleRate * 0.05),
      b = ac.createBuffer(1, n, ac.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / n);
    const sN = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain();
    sN.buffer = b;
    f.type = "bandpass";
    f.frequency.setValueAtTime(500 + Math.min(m, 40) * 90, t);
    d &&
      f.frequency.exponentialRampToValueAtTime(
        Math.max(200, (500 + Math.min(m, 40) * 90) * (d > 0 ? 1.6 : 0.55)),
        t + 0.05
      );
    f.Q.value = 2.5;
    g.gain.value = Math.min(0.6, m / 25);
    sN.connect(f).connect(g).connect(ac.destination);
    sN.start(t);
  } catch (e) {}
}
let armT = [];
const lift = () => {
  armT.forEach(clearTimeout);
  armT = [];
  live = false;
  fadeAt = 0;
  play = false;
  setLab();
  arm.classList.add("up");
  arm.classList.remove("on");
  const f = arm.classList.contains("fast");
  armT.push(
    setTimeout(() => arm.classList.remove("up"), f ? 750 : 2300),
    setTimeout(() => arm.classList.remove("fast"), f ? 1500 : 0)
  );
  arm.setAttribute("aria-pressed", false);
  arm.setAttribute("aria-label", "Drop the needle");
  au.pause();
  vinyl(false);
  release();
  window.npc && ((npc.hidden = true), document.body.classList.remove("npon"));
  H("nowp", "Drop the needle to spin something from the crate.");
  go();
};
au.onended = () => {
  live && lift();
};
const SIL =
  "data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";
let waitTap = null;
// iPhones only allow sound that starts inside a tap, so prime the player on every touch of the deck
// Idle touches prime quietly: the "ambient" session mixes with other apps, so Spotify keeps playing. Only dropping the needle claims "playback".
const IOS =
  /iP(hone|ad|od)/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const unlock = f => {
  const hard = f || play;
  held = true;
  try {
    if (navigator.audioSession) navigator.audioSession.type = hard ? "playback" : "ambient";
    if (hard) {
      ac = ac && ac.state !== "closed" ? ac : new (window.AudioContext || window.webkitAudioContext)();
      ac.resume();
    }
  } catch (e) {}
  if (hard ? f || (!live && !au.src.startsWith("http")) : IOS && !au.src.startsWith("http")) {
    au.src = SIL;
    au.play().catch(() => {});
  }
};
// Let go of the audio once the record stops, and whenever the page is put away while idle, so coming back to the Crate never cuts off other music.
// held: the page has touched the phone's audio. release() closes the AudioContext outright (a suspended one can still wake iOS's audio on return)
// and empties the player, once. Nothing audio-related runs when the page comes back, so returning never interrupts Spotify.
let relT = 0,
  held = false;
const release = now => {
  clearTimeout(relT);
  relT = setTimeout(
    () => {
      if (play || !held) return;
      held = false;
      try {
        au.pause();
        au.removeAttribute("src");
        au.load();
      } catch (e) {}
      try {
        crk && crk.stop();
      } catch (e) {}
      crk = cg = null;
      try {
        ac && ac.state !== "closed" && ac.close();
      } catch (e) {}
      ac = null;
      try {
        if (navigator.audioSession) navigator.audioSession.type = "auto";
      } catch (e) {}
    },
    now ? 0 : 900
  );
};
document.addEventListener("visibilitychange", () => {
  document.hidden && !play && release(true);
});
addEventListener("pagehide", () => {
  play || release(true);
});
arm.onclick = () => {
  if (play) return lift();
  drop();
};
// rick: spin the record with the needle up and you get Rick Astley
const drop = rick => {
  play = true;
  armT.forEach(clearTimeout);
  armT = [];
  arm.classList.toggle("fast", !!rick);
  arm.classList.add("up");
  armT.push(
    setTimeout(() => arm.classList.add("on"), rick ? 150 : 450),
    setTimeout(() => arm.classList.remove("up"), rick ? 850 : 2650)
  );
  clearTimeout(relT);
  held = true;
  try {
    if (navigator.audioSession) navigator.audioSession.type = "playback";
    ac = ac && ac.state !== "closed" ? ac : new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
  } catch (e) {}
  arm.setAttribute("aria-pressed", true);
  arm.setAttribute("aria-label", "Lift the needle");
  unlock(true);
  go();
  const pool = A.filter(x => x.am && ART[key(x)]),
    src = pool.length > 1 ? pool : A.filter(x => x.am),
    x = rick
      ? { t: "Never Gonna Give You Up", a: "Rick Astley", y: 1987, am: "" }
      : src[(Math.random() * src.length) | 0],
    spin = (play = ++spinN);
  rick || setLab(x);
  const landed = new Promise(r =>
    armT.push(
      setTimeout(
        () => {
          if (play === spin) {
            vinyl(true);
            r();
          }
        },
        rick ? 1000 : 3100
      )
    )
  );
  const line = tr =>
    H(
      "nowp",
      `Now spinning: ${tr && !rick ? `\u201c${esc(tr)}\u201d from ` : ""}<a class="tt" data-q="${esc(x.t + " " + x.a)}" data-am="${x.am || ""}" target="_blank" rel="noopener">${esc(x.t)}</a> · ${esc(x.a)} · ${rick ? "you just got Rickrolled" : x.w ? "week " + x.w : "April warm-up"}${tr ? "" : "<br><small>Cueing up\u2026</small>"}`
    ) && setSvc(store.get("ac.svc", "spotify"));
  rick || line();
  Promise.all([
    rick
      ? jsonp("https://itunes.apple.com/lookup?id=669771&entity=song&limit=200")
          .then(d =>
            d.results.some(r => /^never gonna give you up/i.test(r.trackName || "") && r.previewUrl)
              ? d
              : Promise.reject()
          )
          .catch(() =>
            jsonp(
              "https://itunes.apple.com/search?media=music&entity=song&country=US&limit=25&term=" +
                encodeURIComponent("Rick Astley Never Gonna Give You Up")
            )
          )
          .then(d => {
            const r = d.results.filter(
                r =>
                  r.previewUrl &&
                  /rick astley/i.test(r.artistName || "") &&
                  /^never gonna give you up/i.test(r.trackName || "")
              ),
              t =
                r.find(r => !/remix|mix\)|live|version/i.test(r.trackName + " " + r.collectionName)) || r[0];
            if (!t) throw 0;
            x.am = String(t.collectionId);
            if (t.artworkUrl100) ART[key(x)] = big(t.artworkUrl100);
            play === spin && setLab(x);
            return { results: [t] };
          })
      : jsonp("https://itunes.apple.com/lookup?entity=song&limit=60&id=" + x.am),
    landed
  ])
    .then(([d]) => {
      if (play !== spin) return;
      const ts = d.results.filter(r => r.previewUrl);
      if (!ts.length) throw 0;
      const tr = ts[(Math.random() * ts.length) | 0];
      au.src = tr.previewUrl;
      fadeAt = 0;
      au.volume = 0.85;
      au.preservesPitch = au.webkitPreservesPitch = au.mozPreservesPitch = false;
      au.playbackRate = 1;
      drg || (vel = Math.max(vel, 200));
      const ok = () => {
        live = play === spin;
        try {
          live && cg && cg.gain.setTargetAtTime(0.09, ac.currentTime, 0.4);
        } catch (e) {}
        line(tr.trackName);
        live && npSet(x, tr.trackName);
      };
      return au.play().then(ok, e => {
        if (!e || e.name !== "NotAllowedError") throw e;
        waitTap = () => {
          waitTap = null;
          play === spin &&
            au
              .play()
              .then(ok)
              .catch(() => {});
        };
        line();
        $("nowp").querySelector("small").textContent = "Tap the record to hear it.";
      });
    })
    .catch(() =>
      landed.then(() => {
        if (play === spin) {
          line();
          $("nowp").querySelector("small").textContent = "No preview for this one, just the crackle.";
        }
      })
    );
};
// now playing: once a preview is spinning and you scroll away from the turntable, a small chip (above the tab bar on phones)
// shows what's on, jumps back to the turntable, and can lift the needle from anywhere
const npc = el("div");
npc.className = "npc";
npc.id = "npc";
npc.hidden = true;
npc.innerHTML =
  '<button type="button" class="npgo" aria-label="Back to the turntable"><span class="npv" aria-hidden="true"></span><span class="npt"><b></b><small></small></span></button><button type="button" class="npx" aria-label="Lift the needle"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5" width="3.6" height="14" rx="1.2"/><rect x="13.9" y="5" width="3.6" height="14" rx="1.2"/></svg></button>';
document.body.append(npc);
let npOn = false,
  spinVis = true;
const npShow = () => {
  const on = npOn && live && !spinVis;
  npc.hidden = !on;
  document.body.classList.toggle("npon", on);
};
function npSet(x, tr) {
  npOn = true;
  npc.querySelector("b").textContent = tr || x.t;
  npc.querySelector("small").textContent = tr ? `${x.t} · ${x.a}` : x.a;
  const u = ART[key(x)];
  npc.querySelector(".npv").style.backgroundImage = u ? `url("${u}")` : "";
  npShow();
}
npc.querySelector(".npgo").onclick = () =>
  $("s-spin").scrollIntoView({
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    block: "center"
  });
npc.querySelector(".npx").onclick = () => {
  npOn = false;
  play && lift();
  npShow();
};
au.addEventListener("pause", npShow);
au.addEventListener("ended", () => {
  npOn = false;
  npShow();
});
if ("IntersectionObserver" in window)
  new IntersectionObserver(
    es => {
      spinVis = es[0].isIntersecting;
      npShow();
    },
    { threshold: 0.15 }
  ).observe($("s-spin"));
