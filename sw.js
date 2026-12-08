// The Crate's service worker: keeps a copy of the page and its files on the phone so repeat visits are instant
// and it opens offline. The page always tries the network first, so people get the newest version; the saved
// copy is only used when the network is slow or down. Open the site with ?reset to wipe everything this saves.
const V = 'crate-v8';
const SHELL = ['./', 'manifest.webmanifest', 'fonts/fraunces.woff2', 'fonts/fraunces-italic-sm.woff2', 'fonts/instrument-sans.woff2',
  'img/wood.jpg', 'img/rocco.png',
  'icons/icon-192.png', 'icons/apple-touch-icon-v5.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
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

  // the page's code and styles (app/…?v=<hash>): each version never changes, so the saved copy is used as is.
  // When a new version is saved, older versions of the same file are dropped.
  if (u.origin === location.origin && /\/app\/[\w.-]+\.(js|css)$/.test(u.pathname)) {
    e.respondWith(caches.open(V).then(async c => {
      const hit = await c.match(r);
      if (hit) return hit;
      const res = await fetch(r);
      if (res.ok && u.search) {
        await c.put(r, res.clone());
        (await c.keys()).forEach(k => { const o = new URL(k.url); if (o.pathname === u.pathname && o.search !== u.search) c.delete(k); });
      }
      return res;
    }));
    return;
  }

  // the site's own fonts, pictures and icons: saved copy right away, refreshed in the background
  if (u.origin === location.origin && /\/(fonts|img|icons)\/|manifest\.webmanifest$|list\.json$/.test(u.pathname)) {
    e.respondWith(caches.match(r).then(hit => {
      const net = fetch(r).then(res => { if (res.ok) put(V, r, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }

  // album covers from Apple aren't touched here: the browser's own cache keeps them. (Routing them through
  // this worker left at least one cover blank in the iPhone home-screen app, so the old cover cache is deleted.)
  // everything else (album covers, Apple Music lookups, ahead.json, the update check) goes straight to the network
});
