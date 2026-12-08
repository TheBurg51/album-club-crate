// The Crate's service worker: keeps a copy of the page and its files on the phone so repeat visits are instant
// and it opens offline. The page always tries the network first, so people get the newest version; the saved
// copy is only used when the network is slow or down. Open the site with ?reset to wipe everything this saves.
const V = 'crate-v6';
const SHELL = ['./', 'manifest.webmanifest', 'fonts/fraunces.woff2', 'fonts/fraunces-italic.woff2', 'fonts/instrument-sans.woff2', 'fonts/permanent-marker.woff2', 'fonts/stardos-stencil-bold.woff2',
  'img/wood.jpg', 'img/rocco.png', 'img/rocco-sit.webp?v=2', 'img/rocco-peek.webp?v=2', 'img/rocco-sleep.webp?v=2', 'img/rocco-party.webp?v=2', 'img/rocco-side.webp?v=2',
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
