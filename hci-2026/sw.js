/* 离线缓存：整站存进设备，之后先读本机的，联网时在后台换新版 */
const V = 'hci26-12231627-afa7db04';
const HOME = new URL('./', self.location).href;
const EXTRA = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const r = await fetch(HOME + '?v=' + V, { cache: 'reload' });
  if (!r.ok || !(await r.clone().text()).includes(V)) throw new Error('page not ready');
  const c = await caches.open(V);
  await c.put(HOME, new Response(await r.blob(), { headers: { 'content-type': 'text/html; charset=utf-8' } }));
  await Promise.allSettled(EXTRA.map(u => c.add(new Request(u, { cache: 'reload' }))));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('hci26-') && k !== V) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(HOME) || r.url.includes('?v=')) return;
  e.respondWith((async () => {
    const c = await caches.open(V);
    const u = new URL(r.url), page = r.mode === 'navigate' || u.pathname.endsWith('/index.html');
    return (await c.match(page ? HOME : r, { ignoreSearch: true })) || fetch(r);
  })());
});
