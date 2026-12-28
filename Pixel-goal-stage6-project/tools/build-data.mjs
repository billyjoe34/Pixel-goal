#!/usr/bin/env node
// Pixel Goal data builder. Development only: the game never loads this file.
//   node tools/build-data.mjs                         build packs from tools/sources/*.csv
//   node tools/build-data.mjs --cde pubschls.txt      add every active California public high school
//   node tools/build-data.mjs --ccd ccd_sch_029.csv [--geo EDGE_GEOCODE_PUBLICSCH.csv]   add US public high schools
//   node tools/build-data.mjs --pss pss.csv           add US private high schools
//   node tools/build-data.mjs --stress 25000 --out data-stress     synthetic packs for speed tests only
// Schools found only in a directory are stored as "listed" (status 1): never used in competitions until verified.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.join(here,'..'),SRC=path.join(here,'sources');
const args=process.argv.slice(2),opt=k=>{const i=args.indexOf('--'+k);return i<0?null:args[i+1]&&!args[i+1].startsWith('--')?args[i+1]:true};
const OUT=path.resolve(root,opt('out')||'data'),VERSION=Number(opt('version'))||Number(new Date().toISOString().slice(0,10).replaceAll('-',''));
export function csv(text,sep=','){
  const rows=[];let row=[],v='',q=false;text=text.replace(/^\uFEFF/,'');
  for(let i=0;i<text.length;i++){const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){v+='"';i++}else q=false}else v+=c}
    else if(c==='"'&&v==='')q=true;else if(c===sep){row.push(v);v=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(v);v='';if(row.length>1||row[0])rows.push(row);row=[]}else v+=c}
  if(v||row.length){row.push(v);rows.push(row)}
  const head=rows.shift().map(h=>h.trim());return rows.map(r=>Object.fromEntries(head.map((h,i)=>[h,(r[i]??'').trim()])));
}
const read=(f,sep)=>csv(fs.readFileSync(f,/\.txt$/i.test(f)?'latin1':'utf8'),sep||(/\.(txt|tsv)$/i.test(f)?'\t':','));
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\b(senior|sr|jr|high|school|hs|academy of the|the|charter)\b/g,' ').replace(/\bst\b\.?/g,'saint').replace(/[^a-z0-9]+/g,' ').trim();
const slug=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const tidy=s=>s.replace(/\s+(Senior |Sr\.? )?(High( School)?|H\.? ?S\.?)$/i,'').replace(/\s+/g,' ').replace(/\b([A-Z])([A-Z]{3,})\b/g,(m,a,b)=>a+b.toLowerCase()).trim();
const hash=t=>{let h=7;for(const c of t)h=Math.imul(h,31)+c.charCodeAt(0)|0;h=Math.imul(h^h>>>13,1274126177);return (h^h>>>16)>>>0};
const report={version:VERSION,built:new Date().toISOString(),excluded:{},warnings:[]},skip=k=>report.excluded[k]=(report.excluded[k]||0)+1;
const HOME={NCS:'Concord',SJS:'Sacramento',NS:'Redding',CS:'Fresno',CCS:'San Jose',SS:'Los Angeles',SDS:'San Diego',LACS:'Los Angeles',OAK:'Oakland',SFS:'San Francisco'};
const SECTIONS={NCS:'North Coast',SJS:'Sac-Joaquin',NS:'Northern',CS:'Central',CCS:'Central Coast',SS:'Southern',SDS:'San Diego',LACS:'Los Angeles City',OAK:'Oakland',SFS:'San Francisco'};
const STATES={AL:['Alabama',32.8,-86.8],AK:['Alaska',61.4,-150],AZ:['Arizona',33.5,-112],AR:['Arkansas',34.9,-92.4],CA:['California',36.5,-119.7],CO:['Colorado',39.3,-105],CT:['Connecticut',41.6,-72.7],DE:['Delaware',39.2,-75.5],DC:['Washington DC',38.9,-77],FL:['Florida',28.1,-81.7],GA:['Georgia',33.4,-83.9],HI:['Hawaii',21.1,-157.5],ID:['Idaho',43.9,-115.5],IL:['Illinois',40.8,-88.9],IN:['Indiana',40,-86.2],IA:['Iowa',42,-93.4],KS:['Kansas',38.5,-97],KY:['Kentucky',37.8,-85.3],LA:['Louisiana',30.7,-91.6],ME:['Maine',44.4,-69.8],MD:['Maryland',39.1,-76.8],MA:['Massachusetts',42.3,-71.6],MI:['Michigan',42.7,-84.6],MN:['Minnesota',45,-93.6],MS:['Mississippi',32.6,-89.7],MO:['Missouri',38.5,-92.4],MT:['Montana',46.6,-111],NE:['Nebraska',41,-97],NV:['Nevada',37.8,-116],NH:['New Hampshire',43.1,-71.5],NJ:['New Jersey',40.4,-74.5],NM:['New Mexico',34.8,-106.4],NY:['New York',41.8,-75],NC:['North Carolina',35.6,-79.8],ND:['North Dakota',47,-98.6],OH:['Ohio',40.2,-82.7],OK:['Oklahoma',35.5,-97],OR:['Oregon',44.7,-122.6],PA:['Pennsylvania',40.5,-76.8],PR:['Puerto Rico',18.2,-66.4],RI:['Rhode Island',41.7,-71.5],SC:['South Carolina',34,-81],SD:['South Dakota',43.9,-98.5],TN:['Tennessee',35.8,-86.6],TX:['Texas',31,-97.3],UT:['Utah',40.5,-111.8],VT:['Vermont',44.2,-72.7],VA:['Virginia',37.6,-78],WA:['Washington',47.4,-121.9],WV:['West Virginia',38.9,-80.6],WI:['Wisconsin',43.6,-88.9],WY:['Wyoming',42.8,-107],BC:['British Columbia',49.2,-122.9]};
const provenance=JSON.parse(fs.readFileSync(path.join(SRC,'provenance.json')));
const srcIdx=new Map(provenance.sources.map((s,i)=>[s.id,i]));for(const [id,title,url] of [['cde','California Department of Education public school file','https://www.cde.ca.gov/SchoolDirectory/'],['ccd','NCES Common Core of Data','https://nces.ed.gov/ccd/files.asp'],['pss','NCES Private School Universe Survey','https://nces.ed.gov/surveys/pss/pssdata.asp']])if(opt(id)){srcIdx.set(id,provenance.sources.length);provenance.sources.push({id,title,url,season:'see file',fields:'name, city, grades, coordinates'})}
// ---------- High schools
const schools=[];// {state,name,city,sec,league,ver,cls,status,rec,seed,src:Set,ext,lat,lon,colors,mascot}
const byKey=new Map(),key=(st,n,extra='')=>st+'|'+norm(n)+'|'+extra;
function curated(){
  const loc=new Map(read(path.join(SRC,'ca-locations.csv')).map(r=>[r.section+'|'+r.name,r.place]));
  for(const r of read(path.join(SRC,'ca-programs.csv'))){
    let place=r.city||loc.get(r.section+'|'+r.name)||(r.league&&loc.get(r.section+'|league:'+r.league))||'';const est=!r.city,k=key(r.state,r.name,r.section+(r.city?'|'+r.city.toLowerCase():''));
    // The same name in the same section is the same school unless a source gives two cities.
    let s=byKey.get(k)||schools.find(q=>q.state===r.state&&q.sec===r.section&&norm(q.name)===norm(r.name)&&(!r.city||!q.city||q.cityEst));
    if(!s){s={state:r.state,name:r.name,city:place,cityEst:est,sec:r.section,src:new Set(),status:0,league:'',ver:0,cls:''};schools.push(s);byKey.set(k,s)}
    s.src.add(r.source);s.status=Math.max(s.status,Number(r.status));if(r.league){s.league=r.league;s.ver=Number(r.league_verified)}if(r.cls)s.cls=r.cls;
    if(r.w)s.rec=[+r.w,+r.l,+r.t||0];if(r.seed)s.seed=+r.seed;if(place&&(!s.city||!est&&s.cityEst)){s.city=place;s.cityEst=est}
  }
  for(const r of read(path.join(SRC,'verified-details.csv'))){const s=schools.find(q=>q.state===r.state&&q.sec===r.section&&norm(q.name)===norm(r.name));if(!s){report.warnings.push('verified-details: no match for '+r.name);continue}if(r.primary)s.colors=[r.primary,r.secondary];if(r.mascot)s.mascot=r.mascot;if(r.city){s.city=r.city;s.cityEst=false}s.src.add(r.source)}
}
// A directory school either enriches a known program or is added as "listed".
function directory(d){
  const base=norm(d.name);let hit=schools.filter(s=>s.state===d.state&&norm(s.name)===base&&!s.ext);
  if(hit.length>1)hit=hit.filter(s=>s.city.toLowerCase()===d.city.toLowerCase());
  if(hit.length===1){const s=hit[0];if(!s.cityEst&&s.city&&s.city.toLowerCase()!==d.city.toLowerCase()&&d.lat){report.warnings.push(`city differs: ${s.name} ${s.city} / ${d.city}`)}Object.assign(s,{ext:d.ext,city:d.city,cityEst:false,lat:d.lat,lon:d.lon});s.src.add(d.src);return}
  const k=key(d.state,d.name,d.city.toLowerCase());if(byKey.has(k)){skip('duplicate');return}
  const s={...d,sec:'',league:'',ver:0,cls:'',status:1,src:new Set([d.src])};schools.push(s);byKey.set(k,s);
}
function cde(f){for(const r of read(f)){
  if(!/active/i.test(r.StatusType)){skip('closed');continue}if(!/12/.test(r.GSserved||r.GSoffered)){skip('no grade 12');continue}
  if(!/high|k-12/i.test(r.SOCType)||/continuation|juvenile|community day|opportunity|special|adult/i.test(r.SOCType+' '+r.EdOpsName)){skip('not a comprehensive high school');continue}
  if(/^(F|V|Exclusively)/i.test(r.Virtual||'')){skip('virtual');continue}
  directory({state:'CA',name:tidy(r.School),city:r.City,ext:'cds:'+r.CDSCode,lat:+r.Latitude||0,lon:+r.Longitude||0,src:'cde'})}}
function ccd(f,geo){const G=new Map();if(geo&&geo!==true)for(const r of read(geo))G.set(r.NCESSCH,[+r.LAT,+r.LON]);
  for(const r of read(f)){if(r.SY_STATUS&&!['1','3','4','5','8'].includes(r.SY_STATUS)){skip('closed');continue}if(r.SCH_TYPE&&r.SCH_TYPE!=='1'){skip('not a regular school');continue}
    if(r.GSHI!=='12'){skip('no grade 12');continue}if(/^(FULLVIRTUAL|Exclusively)/i.test(r.VIRTUAL||'')){skip('virtual');continue}
    const st=r.ST||r.LSTATE;if(!STATES[st]||opt('cde')&&st==='CA')continue;const g=G.get(r.NCESSCH)||[0,0];
    directory({state:st,name:tidy(r.SCH_NAME),city:tidy(r.LCITY||r.MCITY||''),ext:'nces:'+r.NCESSCH,lat:g[0],lon:g[1],src:'ccd'})}}
function pss(f){for(const r of read(f)){const g=p=>r[Object.keys(r).find(k=>k.toUpperCase().startsWith(p))||'']||'';
  if(!['2','3'].includes(g('LEVEL'))){skip('elementary');continue}if(Number(g('HIGR'))<16){skip('no grade 12');continue}const st=g('PSTABB');if(!STATES[st])continue;
  directory({state:st,name:tidy(g('PINST')),city:tidy(g('PCITY')),ext:'pss:'+g('PPIN'),lat:+g('LATITUDE')||0,lon:+g('LONGITUDE')||0,src:'pss'})}}
// Starting strength on the game's 30-70 high school scale. Estimates, not official rankings.
const CLASS={D1:60,D2:57.5,D3:55,D4:52.5,D5:50.5,D6:48.5,D7:45.5},A_LEAGUES={'WCAL':62,'SCVAL-DA':59,'BVAL-MH':57,'PAL-Bay':56,'PAL-Ocean':55,'WBAL':55,'SCCAL':54,'PCAL-Gabilan':57,'East Bay':58,'NBL Oak':55,'NBL Redwood':52.5,'Vine Valley':55,'Marin County':55,'PCAL-Mission':53,'SCVAL-EC':54,'BVAL-ST West':52,'BVAL-ST East':52,'BVAL-WV':51,'PAL-Lake':50,'PCAL-Cypress':50,'PCAL-Santa Lucia':47,'PSAL-North':46,'PSAL-South':46,'North Central I':49};
function strength(s){
  let v=s.league&&A_LEAGUES[s.league]?(s.cls?(A_LEAGUES[s.league]+CLASS[s.cls])/2:A_LEAGUES[s.league]):CLASS[s.cls]||47,est=true;
  if(s.rec){const g=s.rec[0]+s.rec[1]+s.rec[2];v+=((s.rec[0]+s.rec[2]*.5)/g-.5)*11*Math.min(1,g/12);est=false}
  if(s.seed)v+=(8.5-s.seed)*.28;if(!s.rec&&!s.seed)v+=(hash(s.state+s.name+s.city)%100/100-.5)*5;
  return [Math.round(Math.max(36,Math.min(70,v))*10)/10,est];
}
const dist=(a,b)=>Math.hypot((a[2]-b[2])*69,(a[3]-b[3])*69*Math.cos(a[2]*Math.PI/180));
function hsPack(st,list){
  const P=[],pi=new Map(),place=(c,s2)=>{const k=c+'|'+s2;if(!pi.has(k)){let q=places.get(st+'|'+c.toLowerCase());if(!q){if(st==='CA')missing.add(c);q=places.get(st+'|'+(HOME[s2]||'').toLowerCase())||[STATES[st][1],STATES[st][2]]}pi.set(k,P.length);P.push([c,st,+q[0].toFixed(3),+q[1].toFixed(3)])}return pi.get(k)};
  const secs=[...new Set(list.map(s=>s.sec).filter(Boolean))].map(c=>[c,SECTIONS[c]||c]),si=c=>secs.findIndex(q=>q[0]===c),lgs=[],li=new Map(),used=new Set(),lg=(n,s,v)=>{const k=s+'|'+n;if(!li.has(k)){li.set(k,lgs.length);lgs.push([n,s,v])}return li.get(k)};
  const rows=list.map(s=>{let id=st.toLowerCase()+'-'+slug(s.name);if(used.has(id))id+='-'+slug(s.city||s.sec);let n=2;const b=id;while(used.has(id))id=b+'-'+n++;used.add(id);s.id=id;
    const [r,est]=strength(s),extra={};if(s.colors)extra.c=s.colors;if(s.mascot)extra.m=s.mascot;if(s.ext)extra.x=s.ext;if(est)extra.e=1;if(s.cityEst)extra.g=1;if(s.lat)extra.l=[+s.lat.toFixed(3),+s.lon.toFixed(3)];
    return [id,s.name,place(s.city||HOME[s.sec]||STATES[st][0],s.sec),si(s.sec),s.status===2&&s.ver?lg(s.league,si(s.sec),1):-1,s.cls,s.status,r,[...s.src].map(q=>srcIdx.get(q)),extra]});
  // Leagues too thin to play in, and verified programs without a known league, form simulated regional groups.
  const size=i=>rows.filter(r=>r[4]===i).length;rows.forEach(r=>{if(r[4]>=0&&size(r[4])<4)r[4]=-1});
  const loose=rows.filter(r=>r[6]===2&&r[4]<0),at=r=>r[9].l?[0,0,...r[9].l]:P[r[2]];
  const groups=new Map();for(const r of loose){const k=r[3];if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
  for(const [sec,all] of groups){let left=[...all].sort((a,b)=>at(b)[2]-at(a)[2]);const num=new Map();
    while(left.length){const seedR=left[0];left.sort((a,b)=>dist(at(a),at(seedR))+Math.abs(a[7]-seedR[7])*3-dist(at(b),at(seedR))-Math.abs(b[7]-seedR[7])*3);
      const take=left.length<12?(left.length>8?Math.ceil(left.length/2):left.length):7,g=left.splice(0,take),nm=P[seedR[2]][0]+' Region',c=(num.get(nm)||0)+1;num.set(nm,c);
      if(g.length<4&&lgs.length){const j=lgs.map((q,i)=>i).filter(i=>lgs[i][1]===sec&&!lgs[i][2])[0];if(j!=null){g.forEach(r=>r[4]=j);continue}}
      const i=lg(nm+(c>1?' '+c:''),sec,0);g.forEach(r=>r[4]=i)}}
  const keep=[...new Set(rows.map(r=>r[4]).filter(i=>i>=0))].sort((a,b)=>a-b),map=new Map(keep.map((q,i)=>[q,i]));rows.forEach(r=>{r[4]=map.has(r[4])?map.get(r[4]):-1});
  return {v:1,dv:VERSION,id:'hs-'+st.toLowerCase(),kind:'hs',name:STATES[st][0],places:P,sections:secs,leagues:keep.map(i=>lgs[i]),rows};
}
// ---------- Colleges
const ASSOC={D1:['NCAA Division I',74.5],D2:['NCAA Division II',68],D3:['NCAA Division III',65.5],NAIA:['NAIA',65.5],CCC:['California Community Colleges',61.5]};
const CONF={ACC:81.5,'Big Ten':79.5,'Big East':78,'West Coast':77.5,'Sun Belt':77.5,American:76,'Missouri Valley':74.5,'Atlantic 10':75.5,Ivy:75.5,'Big West':75.5,'Coastal Athletic Association':75.5,Patriot:73.5,'America East':74.5,'Pac-12':75.5,'Mountain West':74,Southern:73,Summit:74.5,Horizon:73.5,ASUN:73.5,'Big South':72.5,Metro:72,NEC:71.5,'Ohio Valley':71.5};
function colPack(as,list){
  const P=[],pi=new Map(),lgs=[],li=new Map(),used=new Set(),rows=[];
  for(const r of list){if(r.status==='0'){skip('college closed or renamed');continue}const st=r.state||'',k=r.city+'|'+st;if(!pi.has(k)){const q=places.get(st+'|'+r.city.toLowerCase())||(STATES[st]||['',39.5,-98]).slice(1);pi.set(k,P.length);P.push([r.city,st,q[0],q[1]])}
    let nm=r.name.replace(/^University of (?!the )(.+)$/,'$1').replace(/ (University|College)$/,''),id='col-'+slug(r.name);if(as!=='D1'&&as!=='D2'&&/^(Trinity|Union|Wheaton|Concordia|Bethel|Columbia|Georgetown|Emmanuel|Washington|Rochester)/.test(nm))nm=r.name;
    if(used.has(id))id+='-'+(slug(r.city)||as.toLowerCase());if(used.has(id))continue;used.add(id);
    const cf=r.conference||'',v=Math.max(56,Math.min(85,(as==='D1'?CONF[cf]||73:ASSOC[as][1])+((hash(r.name+st)%1000)/1000+(hash(st+r.name+'b')%1000)/1000-1)*6));
    if(cf&&!li.has(cf)){li.set(cf,lgs.length);lgs.push([cf,0,1])}rows.push([id,nm,pi.get(k),0,cf?li.get(cf):-1,as,Number(r.status),Math.round(v*10)/10,[srcIdx.get(r.source)],{e:1}])}
  const size=i=>rows.filter(r=>r[4]===i).length;rows.forEach(r=>{if(r[4]>=0&&size(r[4])<4)r[4]=-1});
  // Partial or missing conferences become simulated regional groups of seven.
  let left=rows.filter(r=>r[4]<0).sort((a,b)=>P[a[2]][3]-P[b[2]][3]),n=1;while(left.length){const s0=left[0];left.sort((a,b)=>dist(P[a[2]],P[s0[2]])-dist(P[b[2]],P[s0[2]]));const g=left.splice(0,left.length<12?(left.length>8?Math.ceil(left.length/2):left.length):7);if(g.length<4&&lgs.length>1){g.forEach(r=>r[4]=lgs.length-1);break}lgs.push([(STATES[P[s0[2]][1]]||['National'])[0]+' Regional '+n++,0,0]);g.forEach(r=>r[4]=lgs.length-1)}
  const keep=[...new Set(rows.map(r=>r[4]))].sort((a,b)=>a-b),map=new Map(keep.map((q,i)=>[q,i]));rows.forEach(r=>r[4]=map.get(r[4]));
  return {v:1,dv:VERSION,id:'col-'+as.toLowerCase(),kind:'col',name:ASSOC[as][0],places:P,sections:[[as,ASSOC[as][0]]],leagues:keep.map(i=>lgs[i]),rows};
}
// ---------- Checks, output, report
export function validate(p){const E=[],ids=new Set(),names=new Set();for(const r of p.rows){if(ids.has(r[0]))E.push('duplicate id '+r[0]);ids.add(r[0]);const k=norm(r[1])+'|'+p.places[r[2]]?.[0]+'|'+r[3];if(names.has(k))E.push('duplicate school '+r[1]+' '+(p.places[r[2]]?.[0]||''));names.add(k);
  if(!r[1])E.push('no name '+r[0]);if(!p.places[r[2]])E.push('bad place '+r[0]);if(r[4]>=p.leagues.length)E.push('bad league '+r[0]);if(r[4]>=0&&r[6]!==2&&p.kind==='hs')E.push('unverified school in a league '+r[0]);if(r[4]>=0&&p.kind==='hs'&&p.leagues[r[4]][1]!==r[3])E.push('league in another section '+r[0]);if(!(r[7]>=30&&r[7]<=99))E.push('rating '+r[0]);if(r[6]===2&&!r[8].length)E.push('no source '+r[0])}
  p.leagues.forEach((l,i)=>{const n=p.rows.filter(r=>r[4]===i).length;if(n<4)E.push(`league too small ${l[0]} ${n}`)});return E}
const places=new Map(read(path.join(SRC,'ca-places.csv')).map(r=>['CA|'+r.place.toLowerCase(),[+r.lat,+r.lon]]));
const packs=[],missing=new Set();
if(opt('stress')){
  const N=Number(opt('stress'))||25000,sts=Object.keys(STATES).filter(s=>s!=='BC'&&s!=='PR');
  for(const st of sts){const n=Math.round(N/sts.length),L=[];for(let i=0;i<n;i++)L.push({state:st,name:'Synthetic '+st+' '+i,city:'Town '+i%60,sec:'S'+i%8,league:'League '+Math.floor(i/8)+' S'+i%8,ver:0,cls:'D'+(1+i%7),status:2,src:new Set(['cde'])});
    for(let i=0;i<60;i++)places.set(st+'|town '+i,[STATES[st][1]+(i%8-4)*.25,STATES[st][2]+((i>>3)-4)*.25]);srcIdx.set('cde',0);packs.push(hsPack(st,L))}
}else{
  curated();if(opt('cde'))cde(opt('cde'));if(opt('ccd'))ccd(opt('ccd'),opt('geo'));if(opt('pss'))pss(opt('pss'));
  const by={};for(const s of schools)(by[s.state]??=[]).push(s);for(const st of Object.keys(by).sort())packs.push(hsPack(st,by[st].sort((a,b)=>a.name.localeCompare(b.name)||a.city.localeCompare(b.city))));
  const C={};for(const r of read(path.join(SRC,'college-programs.csv')))(C[r.assoc]??=[]).push(r);
  const taken=new Set([...C.D1,...C.D2].map(r=>norm(r.name)));C.NAIA=C.NAIA.filter(r=>{const n=norm(r.name).replace(/\b(university|college|of)\b/g,' ').replace(/\s+/g,' ').trim(),dup=[...taken].some(t=>t.replace(/\b(university|college|of)\b/g,' ').replace(/\s+/g,' ').trim()===n)||/^(William Jessup|University of California|University of Jamestown|Texas A&M University-Texarkana)/.test(r.name);if(dup)skip('NAIA program now in NCAA');return !dup});
  const seen=new Set();C.CCC=C.CCC.reverse().filter(r=>!seen.has(r.name)&&seen.add(r.name));
  for(const a of Object.keys(ASSOC))packs.push(colPack(a,C[a]));
}
const names={};let bad=0;fs.mkdirSync(path.join(OUT,'high-school'),{recursive:true});fs.mkdirSync(path.join(OUT,'college'),{recursive:true});
const manifest={schema:1,dataVersion:VERSION,built:report.built,synthetic:!!opt('stress'),packs:[]},index={v:1,dv:VERSION,packs:[],rows:[]};
for(const p of packs){const E=validate(p);bad+=E.length;if(E.length)report.warnings.push(p.id+': '+E.slice(0,8).join('; ')+(E.length>8?` +${E.length-8}`:''));
  const file=(p.kind==='hs'?'high-school/':'college/')+slug(p.name)+'.json',txt=JSON.stringify(p);fs.writeFileSync(path.join(OUT,file),txt);
  const v=p.rows.filter(r=>r[6]===2).length;manifest.packs.push({id:p.id,kind:p.kind,name:p.name,file,rows:p.rows.length,verified:v,leagues:p.leagues.length,verifiedLeagues:p.leagues.filter(l=>l[2]).length,bytes:Buffer.byteLength(txt),sha:createHash('sha256').update(txt).digest('hex').slice(0,12)});
  const k=index.packs.push(p.id)-1;for(const r of p.rows)index.rows.push([r[0],r[1],p.places[r[2]][0],p.places[r[2]][1],k,r[6],r[7]])}
fs.writeFileSync(path.join(OUT,'manifest.json'),JSON.stringify(manifest));fs.writeFileSync(path.join(OUT,'school-index.json'),JSON.stringify(index));
if(!opt('stress')){report.coverage=manifest.packs.map(({id,rows,verified,leagues,verifiedLeagues})=>({id,rows,verified,leagues,verifiedLeagues}));report.sources=provenance;fs.writeFileSync(path.join(OUT,'report.json'),JSON.stringify(report,null,1))}
console.log(manifest.packs.length+' packs, '+index.rows.length+' schools, problems '+bad);if(!opt('stress'))console.table(report.coverage);if(missing.size)console.log('no coordinates:',[...missing].join(', '));console.log(report.excluded,report.warnings.slice(0,12));if(bad)process.exitCode=1;
