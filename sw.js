/* Keeps the app working offline. It asks the network first for the page, so updates arrive
   whenever the phone is online, and falls back to the saved copy. Saved data is not touched. */
const C = 'little-stamps-1';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const FONT = 'https://fonts.googleapis.com/css2?family=DynaPuff:wght@500;600&family=Figtree:wght@400;500;600;700&display=swap';

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(C);
  await c.addAll(FILES);
  try { // fonts are optional: without them the app uses the phone's own
    const css = await fetch(FONT);
    await c.put(FONT, css.clone());
    const urls = [...(await css.text()).matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
    await Promise.allSettled([...new Set(urls)].map(u => c.add(u)));
  } catch {}
  self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('little-stamps-') && k !== C) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  const r = e.request, page = r.mode === 'navigate';
  if (r.method !== 'GET') return;
  e.respondWith((async () => {
    const c = await caches.open(C), saved = await c.match(page ? './' : r, { ignoreVary: true });
    if (saved && !page) return saved;
    try {
      const n = await fetch(r, page ? { cache: 'no-cache', signal: AbortSignal.timeout(saved ? 3000 : 30000) } : undefined);
      if (page && n.ok) await c.put('./', n.clone());
      return page && !n.ok && saved ? saved : n;
    } catch (err) { if (saved) return saved; throw err; }
  })());
});
