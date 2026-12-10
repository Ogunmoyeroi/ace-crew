/* ACE Crew (next, build be2fbf5778): keeps the app on the phone so it opens instantly, even with no signal.
   Opening the app shows the saved copy at once and quietly fetches the newest one for next time.
   Data never goes through here: the app talks to Google's data API directly. */
const CACHE = 'ace-app-next-be2fbf5778';
const FONTS = 'ace-fonts-v1';
const SHELL = ["./","./index.html","./manifest.webmanifest","../icon-192.png","../icon-512.png","../apple-touch-icon.png","../favicon-32.png"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.indexOf('ace-app-next-') === 0 && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
function refresh(req, key) {
  return fetch(req, { cache: 'no-cache' }).then((r) => {
    if (r && r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(key || req, copy)); }
    return r;
  });
}
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then((c) => c.match(req).then((hit) => hit || fetch(req).then((r) => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }))));
    return;
  }
  if (url.origin !== self.location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  const key = req.mode === 'navigate' ? './index.html' : req;
  e.respondWith(caches.open(CACHE).then((c) => c.match(key, { ignoreSearch: true }).then((hit) => {
    const fresh = refresh(req, key).catch(() => null);
    if (hit) { e.waitUntil(fresh); return hit; }
    return fresh.then((r) => r || caches.match('./index.html'));
  })));
});
