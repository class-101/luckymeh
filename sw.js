// 한 번 연 화면과 캡은 인터넷이 없어도 열린다. 새로 올리면 publish.sh가 V를 바꾸고, 옛 보관함은 지워진다
const V='261222155343';
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==V).map(n=>caches.delete(n)))).then(()=>clients.claim())));
const keep=async r=>{const res=await fetch(r); if(res.ok) (await caches.open(V)).put(r,res.clone()); return res};
addEventListener('message',e=>e.waitUntil(caches.open(V).then(c=>Promise.allSettled(e.data.map(async u=>await c.match(u)||c.add(u))))));
addEventListener('fetch',e=>{ const r=e.request; if(r.method!=='GET'||!r.url.startsWith('http')) return;
  if(r.mode==='navigate') return e.respondWith(fetch(r).then(async res=>{if(res.ok)(await caches.open(V)).put('./',res.clone()); return res}).catch(()=>caches.match('./'))); // 화면은 늘 새것 먼저
  e.respondWith(caches.match(r).then(h=>h||keep(r))) });
