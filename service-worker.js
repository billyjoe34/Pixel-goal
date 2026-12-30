// Pixel Goal offline helper. Belongs to one build of index.html: change BUILD here and the "build" line at the top of index.html together.
// It only ever touches its own file caches. Careers, settings and custom teams are kept somewhere else and are never read or removed here.
const BUILD='14.0',V='pixel-goal-'+BUILD.replace(/\./g,'-'),SOUNDS='pixel-goal-sounds-2',LOGOS='pixel-goal-logos',SMALL=['data/manifest.json','data/school-index.json','sounds/pack.json'];
const buildOf=t=>t.slice(0,6000).match(/name="build" content="([\d.]+)"/)?.[1]||'0';
const older=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if((x[i]||0)!==(y[i]||0))return (x[i]||0)<(y[i]||0);return false};
// Fresh from the website, not from the phone's own page cache. If index.html there is still an older build, wait: the old helper stays until both files are up.
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const r=await fetch('index.html',{cache:'reload'});if(!r.ok)throw Error('no page');
  if(older(buildOf(await r.clone().text()),BUILD))throw Error('index.html is from an older build');
  const c=await caches.open(V);await c.put('index.html',r);
  await Promise.all(SMALL.map(async u=>{const q=await fetch(u,{cache:'reload'});if(q.ok)await c.put(u,q)}).map(p=>p.catch(()=>0)));
  await caches.open(SOUNDS).then(async s=>{if(!await s.match('sounds/hits.mp3'))await s.add('sounds/hits.mp3')}).catch(()=>0);
  await self.skipWaiting();
})()));
// The rest of the sound files (about 2 MB) come in quietly afterwards, so a match has sound with no connection.
const fillSounds=()=>fetch('sounds/pack.json').then(r=>r.json()).then(j=>caches.open(SOUNDS).then(async c=>{for(const f of [...(j.loops||[]),...(j.reactions||[])]){const u='sounds/'+f+'.mp3';if(!await c.match(u))await c.add(u).catch(()=>0)}})).catch(()=>0);
// Taking over never reloads a page that is open, so a match goes on undisturbed.
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>/^pixel-goal-\d/.test(n)&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim()).then(()=>{fillSounds()})));
// Always asks the website whether the file has changed. The saved copy is for when there is no connection, or a very slow one.
const newest=(e,key)=>{
  const net=(async()=>{const c=await caches.open(V);const r=await fetch(new Request(e.request.url,{cache:'no-cache',credentials:'same-origin'}));if(r.ok&&!r.redirected)await c.put(key,r.clone());return r.redirected?fetch(e.request):r})();
  const saved=()=>caches.open(V).then(c=>c.match(key)),slow=new Promise(q=>setTimeout(q,6000)).then(saved).then(r=>r||net);
  e.waitUntil(net.catch(()=>0));return Promise.race([net,slow]).catch(()=>saved().then(r=>r||Response.error()));
};
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  // A sound that has been played once stays on the device.
  if(/\/sounds\/.+\.(mp3|ogg|m4a|aac|wav)$/i.test(u.pathname)){e.respondWith(caches.open(SOUNDS).then(c=>c.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r.status===200)e.waitUntil(c.put(e.request,r.clone()));return r}))));return}
  // Logos show the saved copy at once and refresh it quietly, so a replaced file appears next time.
  if(/\/logos\/.+\.(png|webp|gif)$/i.test(u.pathname)){e.respondWith(caches.open(LOGOS).then(c=>c.match(e.request).then(hit=>{const net=fetch(e.request).then(r=>{if(r.status===200)e.waitUntil(c.put(e.request,r.clone()));return r});if(hit){e.waitUntil(net.catch(()=>0));return hit}return net})));return}
  if(e.request.mode==='navigate')return e.respondWith(newest(e,'index.html'));
  if(/\/(data\/(manifest|school-index)|(sounds|logos)\/pack)\.json$/.test(u.pathname))e.respondWith(newest(e,u.pathname));
});
