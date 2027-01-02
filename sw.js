/* 離線開機頁存在獨立的 IndexedDB，和同網域上其他遊戲的 Cache 分開。 */
const V='1.10.2';
const F=['./','manifest.webmanifest','icon-192.png','icon-512.png','icon-mask-512.png','icon-180.png','title.webp'];

const db=()=>new Promise((resolve,reject)=>{
 let settled=false;const timer=setTimeout(()=>finish(null),3000);
 function finish(value){
  if(settled){value?.close();return}
  settled=true;clearTimeout(timer);
  if(value)resolve(value);else reject(new Error('離線開機資料無法讀寫'));
 }
 try{
  const q=indexedDB.open('rgstory_sw',1);
  q.onupgradeneeded=()=>q.result.createObjectStore('f');
  q.onsuccess=()=>finish(q.result);
  q.onerror=q.onblocked=()=>finish(null);
 }catch(_){finish(null)}
});
const tx=(mode,run)=>db().then(d=>new Promise((resolve,reject)=>{
 try{
  const t=d.transaction('f',mode),q=run(t.objectStore('f'));
  t.oncomplete=()=>{d.close();resolve(q?.result)};
  t.onabort=()=>{d.close();reject(t.error)};
 }catch(e){d.close();reject(e)}
}));
const cached=key=>tx('readonly',s=>s.get(key)).catch(()=>null);
const keyOf=url=>{
 const path=new URL(url).pathname.slice(new URL(self.registration.scope).pathname.length);
 return path===''||path==='index.html'||path==='play.html'?'./':path;
};
const save=async(key,response)=>{
 const t=response.headers.get('content-type')||'',b=await response.arrayBuffer();
 await tx('readwrite',s=>s.put({t,b,v:V},key));
};
const asResponse=entry=>entry&&new Response(entry.b,{headers:{'content-type':entry.t}});
const wait=ms=>new Promise(resolve=>setTimeout(()=>resolve(null),ms));

self.addEventListener('install',e=>e.waitUntil((async()=>{
 for(const key of F){
  try{
   const response=await fetch(key,{cache:'no-store'});
   if(response.ok)await save(key,response);
  }catch(_){}
 }
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const request=e.request;
 if(request.method!=='GET'||!request.url.startsWith(self.registration.scope))return;
 const key=keyOf(request.url);
 if(!F.includes(key))return;
 const network=fetch(request,{cache:'no-store'}).then(r=>r.ok?r:null).catch(()=>null);
 e.waitUntil(network.then(r=>r&&save(key,r.clone())).catch(()=>{}));
 e.respondWith((async()=>{
  if(key==='./'){
   const fresh=await Promise.race([network,wait(2200)]);
   if(fresh)return fresh;
  }
  return asResponse(await cached(key))||await network||new Response('offline',{status:503});
 })());
});
