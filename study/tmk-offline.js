
// Cache only verified static assets, never licenses, private keys or decrypted pages.
"use strict";
const files=JSON.parse('{"index.html":"94c3df28339bb2a053f344c649cb1365134e14399c06991195d9a532827094eb","icon-192.png":"062f212fddfd2766fbe6a2a0fbb641d96c1f3257e7781e4ccfcca406dd9d9c6e","icon-512.png":"839dd7f0b782422c5fb23325c293aa76aaa01c913f90af969a614f1177efe0c8","touch.png":"989cfbd13a3e0f57857a6869e285afa2dd9b0a98deca9345c36aa154a9ea8154","app.webmanifest":"50dec5879e776087733c2692c436e0cf3b49afc8599808cb2d4ec2f733c73c6f"}');
const prefix="tmk.offline:"+self.registration.scope+":";
const name=prefix+"18d90926280134b432cc",url=p=>new URL(p,self.registration.scope).href;
const allow=new Map(Object.keys(files).map(p=>[url(p),p]));
allow.set(url("./"),"index.html");
async function install(){
 const cache=await caches.open(name);
 await Promise.all(Object.entries(files).map(async([asset,digest])=>{
  const response=await fetch(url(asset),{cache:"no-store",credentials:"omit",redirect:"error"});
  if(!response.ok)throw Error("Offline package incomplete");
  const actual=await crypto.subtle.digest("SHA-256",await response.clone().arrayBuffer());
  if(Array.from(new Uint8Array(actual),x=>x.toString(16).padStart(2,"0")).join("")!==digest)throw Error("Unexpected content");
  await cache.put(url(asset),response)
 }));
 await self.skipWaiting()
}
self.addEventListener("install",event=>event.waitUntil(install()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 await self.clients.claim();
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==name)await caches.delete(k)
})()));
self.addEventListener("fetch",event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=="GET")return;
 u.hash="";u.search="";
 const asset=allow.get(u.href);
 if(!asset)return;
 event.respondWith((async()=>{
  const hit=await (await caches.open(name)).match(url(asset));
  if(hit)return hit;
  return fetch(req)
 })())
});
self.addEventListener("message",event=>{
 if(event.data!=="tmk-status"||!event.ports[0])return;
 event.waitUntil((async()=>{
  const cache=await caches.open(name);
  event.ports[0].postMessage(!!(await cache.match(url("index.html"))))
 })())
});

