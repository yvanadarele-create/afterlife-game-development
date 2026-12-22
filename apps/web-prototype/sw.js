/* AFTERLIFE service worker.
   Game code and pages: network first, so an update shows on the next launch; the cached copy is used offline.
   Character models, art and three.js: cache first (they are large and change rarely; their URLs change with versions).
   The API (/api/) is never cached: cloud saves and feedback always go to the server. */
const CACHE='afterlife-v1';
const SHELL=['./','index.html','manifest.webmanifest','js/i18n.js','locales/en.js','locales/fr.js','js/settings.js','js/world.js','js/areas.js','js/game.js','js/cloud.js','js/app.js','assets/icons/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.origin===location.origin&&u.pathname.startsWith('/api/'))return;
 const heavy=/\/chars\/|\/assets\/|cdn\.jsdelivr\.net|fonts\.(gstatic|googleapis)\.com/.test(u.href);
 if(heavy){e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res})));return}
 if(u.origin!==location.origin)return;
 e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r).then(hit=>hit||caches.match('index.html'))))});
