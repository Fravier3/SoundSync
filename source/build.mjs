import {build} from 'vite'
import fs from 'node:fs'
await build({base:'./',build:{target:'es2020'}})
let files=['./','index.html','app.webmanifest','icon.svg','icon.png',...fs.readdirSync('dist/assets').map(x=>'assets/'+x)]
fs.writeFileSync('dist/sw.js',`const nameKey='soundsync-${Date.now()}',files=${JSON.stringify(files)}
self.oninstall=e=>e.waitUntil(caches.open(nameKey).then(c=>c.addAll(files)))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('soundsync-')&&k!==nameKey).slice(0,-1).map(k=>caches.delete(k)))))
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(nameKey).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))}
`)
