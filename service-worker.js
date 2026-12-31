I'll start with why you never see any camera shake, then look at how the crowd currently decides how excited to be.

Settings and the block hook next, then I'll write it.

Now I'll write it: one match-intensity model, one reaction system for attack and defence, a real camera shake, and crowd animations driven by both.

The shake renders and the camera holds together. Zooming in on the stands to check the people:

Nobody is reacting there. I need to see whether that's the away crowd or a bug.

The reaction works, but it spreads through the stand too slowly, so my frames were too early. I'll speed it up and look at later frames, with the pitch-side view.

The logic works, but the artwork is the weak spot: raised arms are 1-pixel lines hidden beside each head. I'll redraw them properly above the heads and make the "hands on head" pose readable.

Now the stands come alive: arms up and block-by-block jumping for goals, hands on heads for the miss. Next, how often this fires in full matches, the sound checks, the settings row and performance.

The build-up swell came out quieter than before during attacks, which is backwards. I'm raising it, and measuring the steady crowd properly this time.

The video shows clear differences. Now docs, the package, the update test and the older tests.

Build 14.6 is ready to upload. Your 80th-minute semifinal goal now gets the big celebration, a clear camera shake and the stands jumping. I tested it in a desktop browser at iPhone size, not on a real iPhone.

## Why it felt flat
- **Stakes mostly counted only in the World Cup.** In other matches, a "late" goal started at the 85th minute, so yours was treated as ordinary.
- **The shake was tiny.** World Cup shakes were 1–3 pixels and gone in a moment.
- **iPhone's Reduce Motion setting switched it off completely.** If yours is on, you would never have seen it.

## What triggers each level
I compared the finished picture with and without the shake, so these are real on-screen movements:

| Moment | Shake | Movement |
|---|---|---|
| Midfield tackle, counterattack, routine league goal, 4th goal in a rout | None | 0 |
| Missed one-on-one in a semifinal, 80th-minute league winner | Subtle | about 5 pt |
| **80th-minute semifinal goal**, late equalizer, 89th-minute saving tackle in a final | Moderate | about 9 pt |
| Stoppage-time title winner, decisive World Cup penalty save | Strong | 10–14 pt, about 4 s with the celebration |

- A late goal against you shakes one level less.
- In simulated matches, that's about one shake every two ordinary games and two or three in a final.
- The scoreboard, radar and controls don't move, and the shake stops within 0.13 seconds when you touch to aim.
- **Settings > Camera shake** now has Off, Low and Normal. With Reduce Motion on, it starts on Low.

## The crowd
- **Tension** follows the score, minute, stakes, rivalry, attendance and recent chances.
- **Attacks:** the steady crowd rises about 3–4 dB as danger builds, then settles.
- **Defending:** saving tackles, blocks and saves get a reaction based on how close it was to a goal.
- **Fans:** I redrew them. They raise their arms, jump in blocks, or put their hands on their heads after a miss. Each side reacts separately.
- **Volume:** goal sounds are no louder at their peak, and midfield ambience is within about 1.5 dB of 14.5.

`Pixel-goal-14.6-atmosphere-clips.mp4` shows seven of these moments before and after, without sound.

**Less certain:** high school crowds react only quietly to stopped attacks. I didn't separately test hat-tricks, promotion deciders or college rivalries.

Gameplay code wasn't changed, and simulated match results stayed in the normal range. Updating from 14.1 and 14.5 kept a test career, and the older tests showed no new problems.

## Upload
Unzip `Pixel-goal-build14.6-project.zip` and upload `index.html`, `service-worker.js`, `README.md` and `ROADMAP.md`. Settings should say Build 14.6.

## Check on your iPhone
1. Set Camera shake to Normal and score late in a knockout match.
2. Score an early league goal. The camera should stay still.
3. Stop a clear chance late in a close match, and listen to the crowd.

If `service-worker.js` won't upload, paste this over the whole file on GitHub:

```js
// Pixel Goal offline helper. Belongs to one build of index.html: change BUILD here and the "build" line at the top of index.html together.
// It only ever touches its own file caches. Careers, settings and custom teams are kept somewhere else and are never read or removed here.
const BUILD='14.6',V='pixel-goal-'+BUILD.replace(/\./g,'-'),SOUNDS='pixel-goal-sounds-2',LOGOS='pixel-goal-logos',SMALL=['data/manifest.json','data/school-index.json','sounds/pack.json'];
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
  const saved=()=>caches.open(V).then(c=>c.match(key)),slow=new Promise(q=>setTimeout(q,3000)).then(saved).then(r=>r||net);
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
```
