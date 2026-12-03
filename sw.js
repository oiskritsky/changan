const CACHE='changan-v1';
const FILES=['./','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
async function save(c,f){
  for(let i=1;;i++){
    try{
      const r=await fetch(f,{cache:'no-cache'});
      if(!r.ok)throw new Error(f+' '+r.status);
      return await c.put(f,r);
    }catch(e){
      if(i===3)throw e;
      await new Promise(ok=>setTimeout(ok,500*i));
    }
  }
}
// Страница обязательна, остальное по возможности
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await save(c,'./');
  await Promise.allSettled(FILES.slice(1).map(f=>save(c,f)));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('changan-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  const key=r.mode==='navigate'?'./':r;
  // Сначала сеть (до 3 секунд), иначе сохранённая копия
  const net=fetch(r,{cache:'no-cache'}).then(async res=>{if(res.ok)await (await caches.open(CACHE)).put(key,res.clone());return res});
  e.waitUntil(net.catch(()=>{}));
  e.respondWith((async()=>{
    const slow=new Promise(ok=>setTimeout(ok,3000));
    const res=await Promise.race([net.catch(()=>null),slow]);
    return res||await caches.match(key)||net;
  })());
});
