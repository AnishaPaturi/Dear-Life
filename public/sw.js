const V = 'dear-life-icon-v2';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dear') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
 const u = new URL(e.request.url);
 if(e.request.method !== 'GET' || u.origin !== location.origin || !/^\/(art|cover|icons)\//.test(u.pathname)) return;
 e.respondWith(fetch(e.request).then(r => { if(r.ok){const copy=r.clone(); caches.open(V).then(c=>c.put(e.request,copy));} return r; }).catch(()=>caches.match(e.request).then(r=>r||Response.error())));
});
