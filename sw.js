// 公開版を、電波がなくても開けるようにする。通信できれば新しい版を出し、できないときと、4秒待っても届かないときは、前に開いた版を出す
//   同じ住所（github.io）に置いた、ほかのアプリの控えには触れない
'use strict';
const HEAD = 'sosei-no-itte-', NAME = HEAD + 'ver02.00-f02388a1', TOP = new URL(self.registration.scope);
const FILES = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => e.waitUntil(
  caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(new URL(f, TOP), { cache: 'reload' })))).then(() => self.skipWaiting())));

self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(HEAD) && k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== TOP.origin || !u.pathname.startsWith(TOP.pathname)) return;
  const page = u.pathname === TOP.pathname || u.pathname === TOP.pathname + 'index.html';
  if (e.request.mode === 'navigate' && !page) return;
  const key = page ? TOP.href : u.origin + u.pathname;
  const kept = () => caches.open(NAME).then((c) => c.match(key));
  const net = fetch(key, { cache: 'no-cache' }).then(async (r) => {
    if (r.ok && !r.redirected) { const copy = r.clone(); try { await (await caches.open(NAME)).put(key, copy); } catch (x) { /* 控えを残せなくても、表示はできる */ } }
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  const late = new Promise((ok) => setTimeout(ok, 4000)).then(kept).then((hit) => hit || net);
  e.respondWith(Promise.race([net.then((r) => (r.status >= 500 ? kept().then((hit) => hit || r) : r)), late]).catch(() => kept().then((hit) => hit || Response.error())));
});
