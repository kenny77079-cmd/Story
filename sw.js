/* 安裝版的離線程式。同一個網域上還有別的遊戲，它們更新時會清掉所有 Cache，所以這裡改存在 IndexedDB */
const V='1.3.2',F=['./','manifest.webmanifest','icon-192.png','icon-512.png','icon-mask-512.png','icon-180.png','title.webp'];
const db=()=>new Promise((r,j)=>{const q=indexedDB.open('rgstory_sw',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)});
const tx=(m,f)=>db().then(d=>new Promise((r,j)=>{const t=d.transaction('f',m),q=f(t.objectStore('f'));t.oncomplete=()=>{d.close();r(q&&q.result)};t.onerror=t.onabort=()=>{d.close();j(t.error)}}));
const get=k=>tx('readonly',s=>s.get(k)).catch(()=>null),key=u=>{const p=new URL(u,self.registration.scope).pathname.slice(new URL(self.registration.scope).pathname.length);return p===''||p==='index.html'?'./':p};
const save=async(k,r)=>{const t=r.headers.get('content-type')||'',b=await r.arrayBuffer();await tx('readwrite',s=>s.put({t,b,v:V},k))};
self.addEventListener('install',e=>e.waitUntil(Promise.all(F.map(async f=>{const r=await fetch(f,{cache:'no-store'});if(!r.ok)throw new Error(f);await save(f,r)})).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||!q.url.startsWith(self.registration.scope))return;const k=key(q.url);if(!F.includes(k))return;
 e.respondWith((async()=>{const h=await get(k),net=fetch(k==='./'?new URL('./',self.registration.scope).href:q.url,{cache:'no-store'}).then(async r=>{if(r.ok)await save(k,r.clone());return r}).catch(()=>null);if(h){e.waitUntil(net);return new Response(h.b,{headers:{'content-type':h.t}})}return(await net)||new Response('offline',{status:503})})())});
