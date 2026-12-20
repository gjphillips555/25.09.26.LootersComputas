self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",event=>event.waitUntil((async()=>{await caches.delete("siftah-messenger-v1");await self.registration.unregister();})()));
