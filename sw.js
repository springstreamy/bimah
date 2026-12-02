// Lets Bimah open as an installed app, and open even with no connection.
// App files: network first, so updates show up right away; the saved copy is used only when offline.
// Torah texts (texts/*.json) are cached as they are opened. Recordings are cached by the app itself (IndexedDB).
const CACHE = 'bimah-v4';
const FILES = ['./', 'index.html', 'styles.css', 'config.js', 'parashot.js', 'taamim.js', 'audio.js', 'app.js',
  'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = e.request.url;
  const mine = url.startsWith(self.location.origin);
  const lib = url.startsWith('https://cdn.jsdelivr.net/npm/@supabase/');
  if (e.request.method !== 'GET' || !(mine || lib)) return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })
        .then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : undefined)))
  );
});
