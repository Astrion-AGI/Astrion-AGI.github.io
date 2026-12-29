const CACHE="astrion-evo-android-v4",ASSETS=["./","./index.html","./app.js?v=4","./manifest.webmanifest","./icon.svg"];
const DB="astrion-evo-evidence",STORE="frames";
function openEvidenceDb(){return new Promise((resolve,reject)=>{const request=indexedDB.open(DB,1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE,{keyPath:"id"})};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)})}
async function saveSharedFrames(form){
 const db=await openEvidenceDb();
 const files=form.getAll("frames").filter(f=>f instanceof File&&/^image\/(jpeg|png)$/.test(f.type)).slice(0,6);
 const accepted=files.filter(f=>f.size>0&&f.size<=400000);
 if(!accepted.length||accepted.reduce((n,f)=>n+f.size,0)>2400000)throw Error("Frames exceed the six-image / 2.4 MB limit.");
 const tx=db.transaction(STORE,"readwrite"),store=tx.objectStore(STORE);store.clear();
 for(let i=0;i<accepted.length;i++){const file=accepted[i];store.put({id:crypto.randomUUID(),name:file.name.slice(0,120),type:file.type,blob:file,createdAt:new Date().toISOString(),timeSeconds:4+i*2.5})}
 await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)});
 db.close();return accepted.length
}
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(u.origin!==location.origin)return;if(e.request.method==="POST"&&u.pathname.endsWith("/share/")){e.respondWith((async()=>{try{const form=await e.request.formData();await saveSharedFrames(form);return Response.redirect(new URL("../?shared=frames",u),303)}catch(error){return new Response("E.V.O. could not receive these frames: "+String(error.message||error),{status:400,headers:{"Content-Type":"text/plain"}})}})());return}if(e.request.method!=="GET")return;e.respondWith(caches.match(e.request).then(cached=>cached||fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r})))});
