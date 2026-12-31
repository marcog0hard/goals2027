const CACHE='g27-v1';
const SDK=['app','auth','firestore'].map(n=>`https://www.gstatic.com/firebasejs/13.5.1/firebase-${n}.js`);
const FONTS='https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;800&family=Barlow:wght@400;600&display=swap';
const LOCAL=['./','index.html','manifest.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await c.addAll([...LOCAL,...SDK,FONTS]);
  const css=await (await c.match(FONTS)).text();
  await c.addAll([...css.matchAll(/url\((https:[^)]+)\)/g)].map(m=>m[1]));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k.startsWith('g27-')&&k!==CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  const local=url.origin===location.origin;
  const cdn=url.href.startsWith('https://www.gstatic.com/firebasejs/')||url.hostname.startsWith('fonts.');
  if(req.method!=='GET'||!(local||cdn)) return; // le chiamate a Firebase non passano di qui
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    const hit=await c.match(req,{ignoreVary:true,ignoreSearch:local});
    const net=()=>fetch(req,local?{cache:'no-cache'}:{}).then(async r=>{if(r.ok)await c.put(req,r.clone());return r});
    if(!hit) return net();
    if(local) e.waitUntil(net().catch(()=>{})); // aggiorna per la prossima apertura
    return hit;
  })());
});
