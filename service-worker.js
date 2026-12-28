// Pixel Goal offline helper. Keeps the page and the small data lists. School packs are kept by the game itself.
const V='pixel-goal-7-1b',SOUNDS='pixel-goal-sounds-2',LOGOS='pixel-goal-logos',SHELL=['./','index.html','data/manifest.json','data/school-index.json','sounds/pack.json'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>0)))).then(()=>caches.open(SOUNDS)).then(c=>c.add('sounds/hits.mp3').catch(()=>0)))});
// The rest of the sound files (about 2 MB) come in quietly afterwards, so a match has sound with no connection.
const fillSounds=()=>fetch('sounds/pack.json').then(r=>r.json()).then(j=>caches.open(SOUNDS).then(async c=>{for(const f of [...(j.loops||[]),...(j.reactions||[])]){const u='sounds/'+f+'.mp3';if(!await c.match(u))await c.add(u).catch(()=>0)}})).catch(()=>0);
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('pixel-goal-')&&n!==V&&n!==SOUNDS&&n!==LOGOS).map(n=>caches.delete(n)))).then(()=>self.clients.claim()).then(()=>{fillSounds()})));
// Newest file first, saved copy when there is no connection.
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  // A sound that has been played once stays on the device.
  if(/\/sounds\/.+\.(mp3|ogg|m4a|aac|wav)$/i.test(u.pathname)){e.respondWith(caches.open(SOUNDS).then(c=>c.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r.status===200)e.waitUntil(c.put(e.request,r.clone()));return r}))));return}
  // Logos show the saved copy at once and refresh it quietly, so a replaced file appears next time.
  if(/\/logos\/.+\.(png|webp|gif)$/i.test(u.pathname)){e.respondWith(caches.open(LOGOS).then(c=>c.match(e.request).then(hit=>{const net=fetch(e.request).then(r=>{if(r.status===200)e.waitUntil(c.put(e.request,r.clone()));return r});if(hit){e.waitUntil(net.catch(()=>0));return hit}return net})));return}
  const page=e.request.mode==='navigate',keep=page||/\/(data\/(manifest|school-index)|(sounds|logos)\/pack)\.json$/.test(u.pathname);if(!keep)return;
  const key=page?'index.html':e.request;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();e.waitUntil(caches.open(V).then(c=>c.put(key,copy)))}return r}).catch(()=>caches.open(V).then(c=>c.match(key)).then(r=>r||Response.error())));
});
