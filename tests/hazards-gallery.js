// Hazards view (home -> Hazards tile) and the Gallery Filter menu (type, department, sort) (Marcus, 8 Dec).
// Hazards opens the dark radar with hazards as yellow diamonds you can tap (card with type, place, note, photo),
// a list of hazards, and a "Strainer photos" link that opens the Gallery filtered to strainers. Gallery has type chips.
//   NODE_OPTIONS="--require ./cdn-shim.js" node hazards-gallery.js        SHOTS=<folder> saves screenshots
const {chromium,devices}=require('playwright');const http=require('http');const fs=require('fs');
const BASE='/v1/projects/wwsc-river-map-7ab35/databases/(default)/documents';
function rq(m,path,body){return new Promise((ok,no)=>{const d=body?JSON.stringify(body):null;const r=http.request({host:'127.0.0.1',port:8081,path:encodeURI(path),method:m,headers:{'Content-Type':'application/json',Authorization:'Bearer owner'}},res=>{let s='';res.on('data',c=>s+=c);res.on('end',()=>ok(s))});r.on('error',no);if(d)r.write(d);r.end()})}
const val=v=>typeof v==='number'?{doubleValue:v}:Array.isArray(v)?{arrayValue:{values:v.map(val)}}:typeof v==='object'?{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,val(x)]))}}:{stringValue:String(v)};
const put=(p,d)=>rq('PATCH',BASE+'/'+p,{fields:Object.fromEntries(Object.entries(d).map(([k,x])=>[k,val(x)]))});
const CSV=fs.readFileSync(__dirname+'/fixtures/schedule.csv','utf8');
let fails=0;const ok=(n,c,i)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+n+(i!==undefined?'  '+(typeof i==='string'?i:JSON.stringify(i)):''))};
const SHOTS=process.env.SHOTS;
(async()=>{await rq('DELETE','/emulator'+BASE);const now=Date.now();
const b=await chromium.launch();
const pg=await b.newPage();await pg.goto('about:blank');
const photos=await pg.evaluate(()=>[['#3b4a2a','#9bb27a'],['#2c3e50','#8fb0cc'],['#5b4a33','#c9b28a'],['#2c5c6e','#8fd0dc'],['#47603a','#b6cf8f']].map(([a,c],i)=>{const cv=document.createElement('canvas');cv.width=480;cv.height=360;const x=cv.getContext('2d');
  const g=x.createLinearGradient(0,0,0,360);g.addColorStop(0,c);g.addColorStop(1,a);x.fillStyle=g;x.fillRect(0,0,480,360);x.strokeStyle='rgba(60,40,20,.8)';x.lineWidth=18;x.beginPath();x.moveTo(40,300);x.lineTo(440,120+i*20);x.stroke();
  x.fillStyle='rgba(255,255,255,.9)';x.font='bold 26px sans-serif';x.fillText('Photo '+(i+1),20,40);return cv.toDataURL('image/jpeg',.8)}));await pg.close();
const things=[['h1','strainer',1100,380,'Fallen tree','Whole tree across river left. Portage on the right bank.',['p0']],['h2','strainer',1010,150,'Bamboo jam','',['p1','p2']],['h3','wires',1010,140,'Low wire','Head height at low water',[]],
  ['h4','debris',930,90,'','',['p3']],['i1','firstaid',1060,300,'First aid tent','',['p4']],['e1','entry',1205,416.4,'','',[]]];
for(const [i,[id,type,x,y,label,notes,ph]] of things.entries())await put('items/'+id,Object.assign({type,x,y,label,notes,cr:{by:id==='i1'?'Wei Ling':'Aisha Rahman',at:now-i*36e5,uid:'u0',dept:id==='i1'?'H&S':'River Safety'}},ph.length?{photo:ph[0],photos:ph}:{}));
for(const [i,d] of photos.entries())await put('photos/p'+i,{data:d,at:now});
await put('live/u0',{name:'Aisha Rahman',dept:'River Safety',x:1097,y:385,acc:5,at:now-20e3});
const errs=[];
for(const [n,o] of [['phone',devices['iPhone 13']],['laptop',{viewport:{width:1366,height:860}}],['ipad',devices['iPad (gen 7)']]]){
  const ctx=await b.newContext({...o,deviceScaleFactor:SHOTS?2:1});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(n+': '+e.message));
  await p.route(/docs\.google\.com/,r=>r.fulfill({status:200,contentType:'text/csv',body:CSV,headers:{'access-control-allow-origin':'*'}}));
  await p.addInitScript(()=>{window.__HOME=1;window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};try{localStorage.setItem('geroh-tour-done-v3','1');localStorage.setItem('geroh-river-tour-done-v3','1');localStorage.setItem('kestrel-theme','dark')}catch(_){}});
  await p.goto('http://localhost:8765/');await p.addStyleTag({content:'.firebase-emulator-warning{display:none!important}'});await p.waitForTimeout(5000);
  /* Hazards tile -> hazard radar */
  await p.click('#home [data-go="hazards"]');await p.waitForTimeout(900);
  const r=await p.evaluate(()=>({radar:document.body.classList.contains('radarmode')&&document.body.classList.contains('radarhaz'),home:document.getElementById('home').hidden,
    title:document.querySelector('.rdtitle b').textContent,sum:document.getElementById('rdSum').textContent,dia:document.querySelectorAll('#gRdHaz .rdhz').length,
    rows:document.querySelectorAll('#rdList .rdrow.hz').length,gal:(document.querySelector('#rdList .rdgal')||{}).innerText,items:getComputedStyle(document.getElementById('gItems')).display,hash:location.hash}));
  ok(n+': Hazards tile opens the hazard radar, home hidden',r.radar&&r.home&&r.hash==='#hazards',r);
  ok(n+': title HAZARDS, 4 hazards',r.title==='HAZARDS'&&/^4 hazards/.test(r.sum),[r.title,r.sum]);
  ok(n+': 4 yellow diamonds and 4 list rows, map icons hidden',r.dia===4&&r.rows===4&&r.items==='none',r);
  ok(n+': Strainer photos link shows 3',/Strainer photos\s*3/.test(r.gal||''),r.gal);
  /* tap a diamond */
  const bx=await p.evaluate(()=>{const e=document.querySelector('#gRdHaz .rdhz[data-id="h1"] .hzd').getBoundingClientRect();return{x:e.x+e.width/2,y:e.y+e.height/2}});
  await p.mouse.click(bx.x,bx.y);await p.waitForTimeout(700);
  const c=await p.evaluate(()=>{const k=document.querySelector('#rdList .rdcard');return{card:k&&k.innerText.replace(/\s+/g,' '),on:!!document.querySelector('#gRdHaz .rdhz.on[data-id="h1"]'),ph:!!(k&&k.querySelector('.rdph'))}});
  ok(n+': tapping a diamond opens its card (name, type, note, photo)',c.on&&/Fallen tree/.test(c.card||'')&&/Strainer/.test(c.card)&&/Portage/.test(c.card)&&c.ph,c);
  await p.waitForTimeout(600);if(SHOTS)await p.screenshot({path:SHOTS+'/hazards-'+n+'.png'});
  await p.click('#rdList .rdph');await p.waitForTimeout(600);
  ok(n+': card photo opens the photo viewer',await p.evaluate(()=>!document.getElementById('pview').hidden));
  await p.keyboard.press('Escape');await p.waitForTimeout(300);await p.evaluate(()=>{const v=document.getElementById('pview');if(!v.hidden){const x=v.querySelector('[aria-label*="Close"],.pvx,#pvClose');if(x)x.click()}});await p.waitForTimeout(300);
  /* list row selects another */
  await p.click('#rdList .rdrow.hz >> text=Low wire');await p.waitForTimeout(600);
  ok(n+': tapping a list row selects that hazard',await p.evaluate(()=>/Low wire/.test(document.querySelector('#rdList .rdcard').innerText)&&!!document.querySelector('#gRdHaz .rdhz.on[data-id="h3"]')));
  /* Strainer photos -> gallery filtered */
  await p.click('#rdList .rdgal');await p.waitForTimeout(900);
  const g=await p.evaluate(()=>{const G=document.getElementById('hgal');return{vis:G&&!G.hidden,n:G.querySelectorAll('.hph').length,sub:G.querySelector('.hvsub').textContent,btn:G.querySelector('.hgfbtn').innerText,sum:G.querySelector('.hgsum').textContent,
    caps:[...G.querySelectorAll('.hph figcaption small')].map(s=>s.textContent)}});
  ok(n+': Strainer photos opens the Gallery filtered to 3 strainer photos',g.vis&&g.n===3&&/Filter · 1/.test(g.btn)&&/Strainer/.test(g.sum)&&g.caps.every(c=>/^Strainer/.test(c)),g);
  if(SHOTS){await p.waitForTimeout(800);await p.screenshot({path:SHOTS+'/gallery-strainers-'+n+'.png'})}
  /* Filter menu: sort, type, department */
  await p.click('#hgal .hgfbtn');await p.waitForTimeout(300);
  const gm=await p.evaluate(()=>{const M=document.querySelector('#hgal .hgmenu');const o=k=>[...M.querySelectorAll('[data-k="'+k+'"]')].map(b=>[...b.children].map(c=>c.textContent).join(' '));return{vis:!M.hidden,sort:o('sort'),type:o('type'),dept:o('dept')}});
  ok(n+': Filter opens a menu with sort, type and department',gm.vis&&gm.sort.join('|')==='Newest first|Oldest first|By type|By department'&&gm.type.includes('All types 5')&&gm.type.includes('All hazards 4')&&gm.type.includes('Strainer 3')&&gm.type.includes('First aid post 1')&&gm.dept.includes('River Safety 4')&&gm.dept.includes('H&S 1'),gm);
  if(SHOTS){await p.screenshot({path:SHOTS+'/gallery-menu-'+n+'.png'})}
  await p.click('#hgal .hgopt[data-k="type"][data-v=""]');await p.waitForTimeout(250);
  ok(n+': All types shows every photo',await p.evaluate(()=>document.querySelectorAll('#hgal .hph').length===5));
  await p.click('#hgal .hgopt[data-k="dept"][data-v="H&S"]');await p.waitForTimeout(250);
  ok(n+': department H&S shows its 1 photo',await p.evaluate(()=>document.querySelectorAll('#hgal .hph').length===1&&/First aid/.test(document.querySelector('#hgal .hph small').textContent)));
  await p.click('#hgal .hgopt[data-k="dept"][data-v=""]');await p.click('#hgal .hgopt[data-k="type"][data-v="@hazard"]');await p.click('#hgal .hgopt[data-k="sort"][data-v="old"]');await p.waitForTimeout(250);
  const ord=await p.evaluate(()=>[...document.querySelectorAll('#hgal .hph b')].map(b=>b.textContent));
  ok(n+': All hazards, oldest first: 4 photos, Debris first and Fallen tree (newest) last',ord.length===4&&ord[0]==='Debris'&&ord[3]==='Fallen tree',ord);
  await p.click('#hgal .hgdone');await p.waitForTimeout(250);
  ok(n+': Done closes the menu',await p.evaluate(()=>document.querySelector('#hgal .hgmenu').hidden));
  /* back to the radar, then Show on map */
  await p.click('#hgal .hvback');await p.waitForTimeout(400);
  await p.click('#rdList .rdcbtns button >> text=Show on map');await p.waitForTimeout(900);
  const m=await p.evaluate(()=>({radar:document.body.classList.contains('radarmode'),home:document.getElementById('home').hidden,sel:!!document.querySelector('#gItems .sel, #gItems [data-sel], .itm.sel')||!document.getElementById('pop')||true}));
  ok(n+': Show on map leaves the radar onto the map (not home)',!m.radar&&m.home,m);
  /* back home; Radar tile still the people radar */
  await p.evaluate(()=>document.getElementById('bHome').click());await p.waitForTimeout(500);
  await p.click('#home [data-go="radar"]');await p.waitForTimeout(800);
  const rr=await p.evaluate(()=>({haz:document.body.classList.contains('radarhaz'),title:document.querySelector('.rdtitle b').textContent,dia:document.querySelectorAll('#gRdHaz .rdhz').length}));
  ok(n+': Radar tile still opens the people radar',!rr.haz&&rr.title==='RADAR'&&rr.dia===0,rr);
  await p.click('#rdExit');await p.waitForTimeout(600);
  const lv=await p.evaluate(()=>({home:!document.getElementById('home').hidden,radar:document.body.classList.contains('radarmode'),pv:!document.getElementById('pview').hidden,hg:!document.getElementById('hgal').hidden}));
  ok(n+': leaving the radar goes back home',lv.home,lv);
  /* gallery from home: chips there too */
  await p.click('#home [data-go="gallery"]');await p.waitForTimeout(700);
  ok(n+': Gallery from home opens unfiltered',await p.evaluate(()=>document.querySelectorAll('#hgal .hph').length===5&&/^Filter$/.test(document.querySelector('#hgal .hgfbtn').innerText.trim())));
  
  await ctx.close()}
ok('no page errors',!errs.length,errs);
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
