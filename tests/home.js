// Home page (the Kestrel dashboard): opens first, map is the big tile, other tiles open their views.
// Checks, on a phone, an iPad and a laptop: home shows after the loading screen; stats (up next, live on the river, hazards);
// People is locked until you log in; logging in from the profile button unlocks it and lists you; Gallery shows every photo
// and a photo opens; Open map hides home and the logo brings it back; Radar from home comes back home; #map skips home.
//   NODE_OPTIONS="--require ./cdn-shim.js" node home.js        SHOTS=<folder> saves screenshots
const {chromium,devices}=require('playwright');const http=require('http');const fs=require('fs');
const BASE='/v1/projects/wwsc-river-map-7ab35/databases/(default)/documents';
function rq(m,path,body){return new Promise((ok,no)=>{const d=body?JSON.stringify(body):null;const r=http.request({host:'127.0.0.1',port:8081,path:encodeURI(path),method:m,headers:{'Content-Type':'application/json',Authorization:'Bearer owner'}},res=>{let s='';res.on('data',c=>s+=c);res.on('end',()=>ok(s))});r.on('error',no);if(d)r.write(d);r.end()})}
const val=v=>typeof v==='number'?{doubleValue:v}:Array.isArray(v)?{arrayValue:{values:v.map(val)}}:typeof v==='object'?{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,val(x)]))}}:{stringValue:String(v)};
const put=(p,d)=>rq('PATCH',BASE+'/'+p,{fields:Object.fromEntries(Object.entries(d).map(([k,x])=>[k,val(x)]))});
const CSV=fs.readFileSync(__dirname+'/fixtures/schedule.csv','utf8');
const WHEN='2026-12-15T09:10:00+08:00';
let fails=0;const ok=(n,c,i)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+n+(i!==undefined?'  '+(typeof i==='string'?i:JSON.stringify(i)):''))};
const SHOTS=process.env.SHOTS;
(async()=>{await rq('DELETE','/emulator'+BASE);const now=Date.now();
const b=await chromium.launch();
/* a few photos, drawn in the browser */
const pg=await b.newPage();await pg.goto('about:blank');
const photos=await pg.evaluate(()=>[['#2f6d4f','#9bc7a8'],['#38506b','#a4c3dc'],['#5b4a33','#c9b28a'],['#2c5c6e','#8fd0dc'],['#47603a','#b6cf8f'],['#3a3f58','#9aa3d6']].map(([a,c],i)=>{const cv=document.createElement('canvas');cv.width=480;cv.height=360;const x=cv.getContext('2d');
  const g=x.createLinearGradient(0,0,0,360);g.addColorStop(0,c);g.addColorStop(1,a);x.fillStyle=g;x.fillRect(0,0,480,360);x.fillStyle='rgba(120,170,220,.75)';x.beginPath();x.moveTo(0,250+i*6);x.bezierCurveTo(160,190,300,320,480,230);x.lineTo(480,360);x.lineTo(0,360);x.fill();
  x.fillStyle='rgba(255,255,255,.85)';x.font='bold 26px sans-serif';x.fillText('Photo '+(i+1),20,40);return cv.toDataURL('image/jpeg',.8)}));await pg.close();
const things=[['e1','entry',1205,416.4,''],['e2','exit',448.2,669,''],['h1','strainer',1100,380,'Fallen tree'],['h2','wires',1010,140,'Low wire'],['h3','debris',930,90,''],['i1','firstaid',1060,300,'First aid tent'],['i2','stop',1150,410,''],['i3','tube',1000,110,'Tube drop']];
for(const [i,[id,type,x,y,label]] of things.entries())await put('items/'+id,id[0]==='e'?{type,x,y,label}:{type,x,y,label,photo:'p'+(i-2),photos:['p'+(i-2)],cr:{by:'Aisha Rahman',at:now-i*36e5,uid:'u0',dept:'River Safety'}});
for(const [i,d] of photos.entries())await put('photos/p'+i,{data:d,at:now});
const ppl=[['Aisha Rahman','River Safety',1097,385,0.2],['Ben Tan','River Safety',1064,320,0.5],['Wei Ling','H&S',1011,122,1],['Daniel Ong','Activities',902,78,7],['Siti Noor','River Safety',1941,-374,0.3]];
for(const [i,p] of ppl.entries())await put('live/u'+i,{name:p[0],dept:p[1],x:p[2],y:p[3],acc:5,at:now-p[4]*60e3});
const reg=[['Marcus Lim','River Safety','admin'],['Luke Chiang','River Safety','lead'],['Aisha Rahman','River Safety','editor'],['Ben Tan','River Safety','editor'],['Wei Ling','H&S','editor'],['Daniel Ong','Activities','editor'],['Hafiz Ali','Logistics','guest'],['Brittany Goh','River Safety','editor'],['Janice Tay','Logistics','editor']];
for(const [i,p] of reg.entries())await put('people/m'+i,{name:p[0],dept:p[1],role:p[2],at:now-i*3*36e5,pk:''});
await put('reports/r1',{at:now-5*36e5,by:'Marcus Lim',brief:{river:'med',weather:'Light rain',hazards:'avg',flood:'low',note:''},counts:{race:0,safety:1,hazard:3,wps:0,ink:0,photos:6}});
const errs=[];
for(const [n,o] of [['phone',devices['iPhone 13']],['laptop',{viewport:{width:1366,height:860}}],['ipad',devices['iPad (gen 7)']]]){
  const ctx=await b.newContext({...o,deviceScaleFactor:SHOTS?2:1});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(n+': '+e.message));
  await p.route(/docs\.google\.com/,r=>r.fulfill({status:200,contentType:'text/csv',body:CSV,headers:{'access-control-allow-origin':'*'}}));
  await p.addInitScript(w=>{window.__HOME=1;window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};window.__schedNow=()=>Date.parse(w);try{localStorage.setItem('geroh-tour-done-v3','1');localStorage.setItem('geroh-river-tour-done-v3','1')}catch(_){}},WHEN);
  await p.goto('http://localhost:8765/');await p.addStyleTag({content:'.firebase-emulator-warning{display:none!important}'});await p.waitForTimeout(5000);
  const st=await p.evaluate(()=>{const H=document.getElementById('home');const q=s=>H.querySelector(s);return{vis:!!H&&!H.hidden,day:q('.hday').textContent,next:q('.hnext').innerText.replace(/\s+/g,' '),
    live:q('.hlive .hbig').textContent,haz:q('.hhaz .hbig').textContent,riv:H.querySelectorAll('.hmm .hmr').length,dots:H.querySelectorAll('.hmm .hmlv').length,ex:[...H.querySelectorAll('.hmm .hmx')].map(e=>e.getAttribute('class')),
    tiles:[...H.querySelectorAll('.htile')].map(t=>t.dataset.go+(t.classList.contains('locked')?':locked':'')),me:q('.hme').innerText.replace(/\s+/g,' '),
    brief:q('[data-go="brief"]').innerText.replace(/\s+/g,' '),over:document.documentElement.scrollWidth>innerWidth||H.scrollWidth>H.clientWidth}});
  ok(n+': home opens first',st.vis);
  ok(n+': day line says camp day 2',/Camp day 2 of 6/.test(st.day),st.day);
  ok(n+': up next shows a countdown',/Up next|Happening now/i.test(st.next)&&!/Waiting/.test(st.next),st.next);
  const chipsVis=await p.evaluate(()=>{const c=document.querySelector('#home [data-go="brief"] .hchips');return !!c&&getComputedStyle(c).display!=='none'});
  ok(n+': briefing chips '+(n==='phone'?'hidden on phones':'shown'),n==='phone'?!chipsVis:chipsVis,chipsVis);
  ok(n+': 4 live on the river, 3 hazards',st.live==='4'&&st.haz==='3',[st.live,st.haz]);
  ok(n+': mini map shows one entry and one exit arrow',JSON.stringify(st.ex)==='["hmx entry","hmx exit"]',st.ex);
  if(n==='phone'){const t0=await p.evaluate(()=>document.querySelector('#home .hmx.exit').getAttribute('transform'));
    await put('items/e2',{type:'exit',x:470,y:690,label:''});await p.waitForTimeout(1500);
    const t1=await p.evaluate(()=>document.querySelector('#home .hmx.exit').getAttribute('transform'));
    ok(n+': moving the exit on the map moves it on the home map too',t0!==t1&&/translate\(470,690\)/.test(t1),[t0,t1]);
    await put('items/e2',{type:'exit',x:448.2,y:669,label:''});await p.waitForTimeout(800)}
  ok(n+': no "Main feature" tag',!(await p.evaluate(()=>/main feature/i.test(document.querySelector('#home .hmap').textContent))));
  const nhz=await p.evaluate(()=>document.querySelectorAll('#home .hmm .hmhz').length),sub=await p.evaluate(()=>document.querySelector('#home .hmapx small').textContent);
  ok(n+': mini map draws both rivers, 3 hazards and the live people',st.riv===2&&st.dots>=4&&nhz===3,[st.riv,st.dots,nhz]);
  ok(n+': no "things placed" words on the tile',!/placed/i.test(sub),sub);
  ok(n+': 8 tiles; People and Admin locked before login',st.tiles.length===8&&st.tiles.includes('people:locked')&&st.tiles.includes('admin:locked')&&st.tiles.includes('gallery')&&st.tiles.includes('radar'),st.tiles);
  ok(n+': briefing tile shows the latest conditions',/Marcus Lim/.test(st.brief)&&(n==='phone'||/River Medium/.test(st.brief)),st.brief);
  ok(n+': nothing sticks out sideways',!st.over);
  ok(n+': 9 AM is daytime, so home is light (Auto)',await p.evaluate(()=>document.getElementById('home').classList.contains('light')&&/Auto/.test(document.querySelector('#home .hthm').textContent)));
  if(SHOTS){await p.screenshot({path:SHOTS+'/home-'+n+'-viewer.png'});if(n==='phone')await p.screenshot({path:SHOTS+'/home-phone-viewer-full.png',fullPage:false})}
  /* locked tile asks to log in */
  await p.click('#home [data-go="people"]');await p.waitForTimeout(400);
  ok(n+': tapping locked People opens the login',await p.isVisible('#jFirst'));
  await p.fill('#jFirst','Test');await p.fill('#jLast','Person');await p.selectOption('#jDept','QM');await p.click('#jpanel .btn.primary');await p.waitForTimeout(2500);
  const s2=await p.evaluate(()=>({me:document.querySelector('#home .hme').innerText.replace(/\s+/g,' '),ppl:document.querySelector('#home [data-go="people"]').className,cnt:(document.querySelector('#home [data-go="people"] .htv')||{}).textContent}));
  ok(n+': after login the profile shows the name and People unlocks',/Test Person|Comments only/.test(s2.me)||n==='phone',s2);
  ok(n+': People shows 10 people',!/locked/.test(s2.ppl)&&s2.cnt==='10',s2);
  if(SHOTS){await p.evaluate(()=>{document.getElementById('home').scrollTop=0});await p.screenshot({path:SHOTS+'/home-'+n+'.png'});
    await p.evaluate(()=>{const H=document.getElementById('home');H.scrollTop=H.scrollHeight});await p.waitForTimeout(200);await p.screenshot({path:SHOTS+'/home-'+n+'-bottom.png'});await p.evaluate(()=>{document.getElementById('home').scrollTop=0})}
  await p.click('#home [data-go="people"]');await p.waitForTimeout(500);
  const pv=await p.evaluate(()=>({vis:!document.getElementById('hppl').hidden,rows:document.querySelectorAll('#hppl .hprow').length,depts:[...document.querySelectorAll('#hppl .hdept h4')].map(e=>e.firstChild.textContent),me:!!document.querySelector('#hppl .hprow.me')}));
  ok(n+': People view lists everyone by department, you included',pv.vis&&pv.rows===10&&pv.depts[0]==='River Safety'&&pv.me,pv);
  await p.fill('#hppl .hsearch','logis');await p.waitForTimeout(150);
  ok(n+': search filters',await p.evaluate(()=>document.querySelectorAll('#hppl .hprow').length)===2);
  if(SHOTS){await p.fill('#hppl .hsearch','');await p.waitForTimeout(150);await p.screenshot({path:SHOTS+'/people-'+n+'.png'})}
  await p.click('#hppl .hvback');await p.waitForTimeout(200);
  /* gallery */
  await p.click('#home [data-go="gallery"]');await p.waitForTimeout(1800);
  const gv=await p.evaluate(()=>({n:document.querySelectorAll('#hgal .hph').length,ok:document.querySelectorAll('#hgal .hphimg.ok').length,sub:document.querySelector('#hgal .hvsub').textContent}));
  ok(n+': gallery shows 6 photos and loads them',gv.n===6&&gv.ok>=4,gv);
  if(SHOTS)await p.screenshot({path:SHOTS+'/gallery-'+n+'.png'});
  await p.click('#hgal .hphimg[data-i="1"]');await p.waitForTimeout(500);
  const ph=await p.evaluate(()=>({vis:!document.getElementById('pview').hidden,n:document.querySelector('#pview .pv-n').textContent,cap:document.querySelector('#pview .pv-cap').textContent}));
  ok(n+': tapping a photo opens it with "2 of 6"',ph.vis&&ph.n==='2 of 6'&&ph.cap.length>0,ph);
  await p.keyboard.press('Escape');await p.waitForTimeout(200);await p.evaluate(()=>{if(!document.getElementById('pview').hidden)document.querySelector('#pview .pv-close, #pview [aria-label="Close"]')?.click()});await p.waitForTimeout(200);
  await p.click('#hgal .hphmap[data-m="0"]');await p.waitForTimeout(800);
  ok(n+': Show on map closes home and the gallery',await p.evaluate(()=>document.getElementById('home').hidden&&document.getElementById('hgal').hidden));
  /* back home with the logo, then the map tile */
  await p.click('#brand');await p.waitForTimeout(300);
  ok(n+': the header logo brings home back',await p.evaluate(()=>!document.getElementById('home').hidden));
  await p.click('#home .hmap');await p.waitForTimeout(300);
  ok(n+': Open map hides home',await p.evaluate(()=>document.getElementById('home').hidden));
  ok(n+': the map header has Home instead of Radar',await p.isVisible('#bHome')&&!(await p.$('#bRadar')));
  await p.click('#bHome');await p.waitForTimeout(300);
  ok(n+': Home button brings home back',await p.evaluate(()=>!document.getElementById('home').hidden));
  /* theme button: Auto -> Light -> Dark -> Auto */
  await p.click('#home .hthm');await p.waitForTimeout(150);const t1=await p.evaluate(()=>document.getElementById('home').classList.contains('light'));
  await p.click('#home .hthm');await p.waitForTimeout(150);const t2=await p.evaluate(()=>document.getElementById('home').classList.contains('light'));
  await p.click('#home .hthm');await p.waitForTimeout(150);const t3=await p.evaluate(()=>document.querySelector('#home .hthm').textContent);
  ok(n+': theme button goes Light, Dark, then back to Auto',t1===true&&t2===false&&/Auto/.test(t3),[t1,t2,t3]);
  /* River mode straight from the map tile */
  ok(n+': River mode button on the map tile',await p.isVisible('#home .hrvgo'));
  await p.click('#home .hrvgo');await p.waitForTimeout(800);
  ok(n+': River mode button opens the map in River mode',await p.evaluate(()=>document.getElementById('home').hidden&&document.body.classList.contains('rivermode')));
  if(SHOTS)await p.screenshot({path:SHOTS+'/river-from-home-'+n+'.png'});
  await p.evaluate(()=>{const s=document.getElementById('rvSheet');if(s&&!s.hidden)s.hidden=true});await p.click('#rvExit');await p.waitForTimeout(600);
  ok(n+': River mode closes again',await p.evaluate(()=>!document.body.classList.contains('rivermode')));
  await p.click('#bHome');await p.waitForTimeout(300);
  /* radar from home comes back home */
  await p.click('#home [data-go="radar"]');await p.waitForTimeout(800);
  ok(n+': Radar opens from home',await p.evaluate(()=>document.body.classList.contains('radarmode')&&document.getElementById('home').hidden));
  await p.click('#rdExit');await p.waitForTimeout(500);
  ok(n+': leaving Radar comes back home',await p.evaluate(()=>!document.getElementById('home').hidden));
  /* lifesavers and schedule lie on top of home */
  await p.click('#home [data-go="schedule"]');await p.waitForTimeout(500);
  ok(n+': Schedule opens over home',await p.evaluate(()=>!document.getElementById('sch').hidden));
  await p.click('#sch .scclose');await p.waitForTimeout(200);
  ok(n+': closing Schedule shows home again',await p.evaluate(()=>!document.getElementById('home').hidden));
  await ctx.close();
  /* #map skips home */
  const c2=await b.newContext(o);const p2=await c2.newPage();await p2.addInitScript(()=>{window.__HOME=1;window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};try{localStorage.setItem('geroh-tour-done-v3','1')}catch(_){}});
  await p2.goto('http://localhost:8765/#map');await p2.waitForTimeout(3500);
  ok(n+': #map opens straight to the map',await p2.evaluate(()=>{const H=document.getElementById('home');return !H||H.hidden}));await c2.close();
}
/* after sunset the home page is dark */
for(const [n,o] of [['phone',devices['iPhone 13']],['laptop',{viewport:{width:1366,height:860}}],['ipad',devices['iPad (gen 7)']]]){
  const c3=await b.newContext({...o,deviceScaleFactor:SHOTS?2:1});const p3=await c3.newPage();p3.on('pageerror',e=>errs.push(n+' night: '+e.message));
  await p3.route(/docs\.google\.com/,r=>r.fulfill({status:200,contentType:'text/csv',body:CSV,headers:{'access-control-allow-origin':'*'}}));
  await p3.addInitScript(()=>{window.__HOME=1;window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};window.__schedNow=()=>Date.parse('2026-12-15T19:40:00+08:00');try{localStorage.setItem('geroh-tour-done-v3','1')}catch(_){}});
  await p3.goto('http://localhost:8765/');await p3.addStyleTag({content:'.firebase-emulator-warning{display:none!important}'});await p3.waitForTimeout(4500);
  ok(n+': 7:40 PM is after sunset, so home is dark',await p3.evaluate(()=>!document.getElementById('home').classList.contains('light')));
  if(SHOTS)await p3.screenshot({path:SHOTS+'/home-'+n+'-night.png'});await c3.close()}
ok('no page errors',!errs.length,errs);
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
