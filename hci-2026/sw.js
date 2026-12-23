/* 离线缓存：整站存进设备，之后先读本机的，联网时在后台换新版 */
const V = 'hci26-12231638-3decabfc';
const HOME = new URL('./', self.location).href;
const READ = HOME + 'read.html';
const BOOKS = 'hcipdf-1'; // 全文单独放，站点更新时不用重下
const EXTRA = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(V);
  for (const u of [HOME, READ]) {
    const r = await fetch(u + '?v=' + V, { cache: 'reload' });
    if (!r.ok || !(await r.clone().text()).includes(V)) throw new Error('page not ready');
    await c.put(u, new Response(await r.blob(), { headers: { 'content-type': 'text/html; charset=utf-8' } }));
  }
  await Promise.allSettled(EXTRA.map(u => c.add(new Request(u, { cache: 'reload' }))));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k.startsWith('hci26-') && k !== V);
  for (const k of old) await caches.delete(k);
  await self.clients.claim();
  // 第一版页面自己不会换新，由这里带它刷新一次
  if (old.includes('hci26-12231627-afa7db04')) for (const w of await self.clients.matchAll({ type: 'window' })) w.navigate(w.url).catch(() => {});
})()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(HOME) || r.url.includes('?v=')) return;
  e.respondWith((async () => {
    const u = new URL(r.url), p = r.url.slice(HOME.length);
    if (/^(pdf|pdfjs)\//.test(p)) return (await (await caches.open(BOOKS)).match(u.origin + u.pathname)) || fetch(r);
    const c = await caches.open(V);
    if (/^read\.html/.test(p)) return (await c.match(READ)) || fetch(r);
    const page = r.mode === 'navigate' || u.pathname.endsWith('/index.html');
    return (await c.match(page ? HOME : r, { ignoreSearch: true })) || fetch(r);
  })());
});
