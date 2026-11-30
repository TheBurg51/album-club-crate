// The Crate's service worker: keeps a copy of the page and its files on the phone so repeat visits are instant
// and it opens offline. The page always tries the network first, so people get the newest version; the saved
// copy is only used when the network is slow or down. Open the site with ?reset to wipe everything this saves.
const V = 'crate-v2';
const SHELL = ['./', 'manifest.webmanifest', 'fonts/fraunces.woff2', 'fonts/fraunces-italic.woff2', 'fonts/instrument-sans.woff2',
  'img/wood.jpg', 'img/rocco.png', 'img/rocco-sit.webp', 'img/rocco-peek.webp', 'img/rocco-sleep.webp', 'img/rocco-party.webp', 'img/rocco-side.webp',
  'icons/icon-192.png', 'icons/apple-touch-icon-v5.png'];
const ART = 'crate-art2', ART_MAX = 400; // v2: the old cover cache could hold failed images, so it's dropped

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== ART).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const put = (cache, req, res) => caches.open(cache).then(c => c.put(req, res));

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;

  // the page: network first, saved copy if the network takes longer than 1.5 s or fails
  if (r.mode === 'navigate') {
    e.respondWith((async () => {
      const net = fetch(r).then(res => { if (res.ok) put(V, './', res.clone()); return res; });
      const saved = new Promise(ok => setTimeout(() => caches.match('./', { cacheName: V }).then(ok), 1500));
      try {
        const first = await Promise.race([net, saved]);
        return first || await net;
      } catch (err) {
        return (await caches.match('./', { cacheName: V })) || Response.error();
      }
    })());
    return;
  }

  // the site's own fonts, pictures and icons: saved copy right away, refreshed in the background
  if (u.origin === location.origin && /\/(fonts|img|icons)\/|manifest\.webmanifest$/.test(u.pathname)) {
    e.respondWith(caches.match(r).then(hit => {
      const net = fetch(r).then(res => { if (res.ok) put(V, r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }

  // album covers from Apple: saved once, kept (up to 400)
  if (/(^|\.)mzstatic\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(ART).then(async c => {
      const hit = await c.match(r.url);
      if (hit && hit.ok) return hit;
      // fetch in CORS mode so we can tell a good image from a failed one, and only keep the good ones
      let res;
      try { res = await fetch(r.url, { mode: 'cors', credentials: 'omit' }); } catch (err) { res = null; }
      if (res && res.ok) {
        c.put(r.url, res.clone());
        c.keys().then(ks => ks.length > ART_MAX && Promise.all(ks.slice(0, ks.length - ART_MAX).map(k => c.delete(k))));
        return res;
      }
      return fetch(r);
    }));
  }
  // everything else (Apple Music lookups, ahead.json, the update check) goes straight to the network
});
