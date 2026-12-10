// Radar: rivers and people only. Four people are live, two were last seen a while ago, one is 7 hours old.
// Checks, on a phone and a laptop (not logged in) and an iPad: the Radar button opens it, landmarks and icons are hidden,
// live dots are orange, last-seen dots are grey and say when, the list shows everyone with their river and section,
// a faint slow sweep behind the rivers pings people, a new person appears live, Esc and the Map button go back, #radar opens it, ☰ → Radar opens it.
//   NODE_OPTIONS="--require ./cdn-shim.js" node radar.js        SHOTS=<folder> saves screenshots
const {chromium,devices}=require('playwright');const http=require('http');
const BASE='/v1/projects/wwsc-river-map-7ab35/databases/(default)/documents';
function rq(m,path,body){return new Promise((ok,no)=>{const d=body?JSON.stringify(body):null;const r=http.request({host:'127.0.0.1',port:8081,path:encodeURI(path),method:m,headers:{'Content-Type':'application/json',Authorization:'Bearer owner'}},res=>{let s='';res.on('data',c=>s+=c);res.on('end',()=>ok(s))});r.on('error',no);if(d)r.write(d);r.end()})}
const val=v=>typeof v==='number'?{doubleValue:v}:{stringValue:String(v)};
const put=(p,d)=>rq('PATCH',BASE+'/'+p,{fields:Object.fromEntries(Object.entries(d).map(([k,x])=>[k,val(x)]))});
const init=()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};try{localStorage.setItem('geroh-tour-done-v3','1')}catch(_){}};
let fails=0;const ok=(n,c,i)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+n+(i!==undefined?'  '+(typeof i==='string'?i:JSON.stringify(i)):''))};
const SHOTS=process.env.SHOTS;
(async()=>{await rq('DELETE','/emulator'+BASE);const now=Date.now();
const ppl=[['Aisha Rahman','River Safety',1097,385,0.2],['Ben Tan','River Safety',1064,320,0.5],['Wei Ling','H&S',1011,122,1],['Daniel Ong','Activities',902,78,7],['Siti Noor','River Safety',1941,-374,0.3],['Hafiz Ali','Logistics',1074,150,24],['Kai Lee','H&S',1090,200,12],['Mei Tan','Activities',1050,250,35],['Old Seven','Logistics',1000,100,420]];
for(const [i,p] of ppl.entries())await put('live/u'+i,{name:p[0],dept:p[1],x:p[2],y:p[3],acc:5,at:now-p[4]*60e3});
const b=await chromium.launch();const errs=[];
for(const [n,o] of [['phone',devices['iPhone 13']],['laptop',{viewport:{width:1280,height:800}}],['ipad',devices['iPad (gen 7)']]]){
  const p=await (await b.newContext({...o,deviceScaleFactor:SHOTS?2:1})).newPage();p.on('pageerror',e=>errs.push(n+': '+e.message));await p.addInitScript(init);
  await p.goto('http://localhost:8765/');await p.waitForTimeout(4500);
  ok(n+': Home button in the header (Radar lives on the home page)',await p.isVisible('#bHome')&&!(await p.$('#bRadar')));
  await p.click('#bHome');await p.waitForTimeout(400);await p.click('#home [data-go="radar"]');await p.waitForTimeout(2200);
  const st=await p.evaluate(()=>({on:document.body.classList.contains('radarmode'),hud:getComputedStyle(document.getElementById('hud')).display,
    marks:getComputedStyle(document.getElementById('gMarks')).display,items:getComputedStyle(document.getElementById('gItems')).display,river:getComputedStyle(document.getElementById('gRiver')).display,
    dots:[...document.querySelectorAll('#gLive .livedot')].map(e=>({t:e.querySelector('text').textContent,stale:e.classList.contains('stale'),fill:getComputedStyle(e.querySelector('.ldc')).fill})),
    rows:[...document.querySelectorAll('#rdList .rdrow')].map(e=>e.innerText.replace(/\s+/g,' ')),sum:document.getElementById('rdSum').textContent,hash:location.hash}));
  ok(n+': radar on, map buttons, landmarks and icons hidden, rivers shown',st.on&&st.hud==='none'&&st.marks==='none'&&st.items==='none'&&st.river!=='none',st);
  ok(n+': 8 people on the radar (7-hour-old one left out)',st.dots.length===8&&!st.dots.some(d=>/Old/.test(d.t)),st.dots.map(d=>d.t));
  const dn=st.dots.find(d=>d.t.startsWith('Daniel')),ai=st.dots.find(d=>d.t.startsWith('Aisha'));
  const lvl=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#gLive .livedot')].map(e=>[e.querySelector('text').textContent.split(' ')[0],{a:(e.getAttribute('class').match(/\ba(\d)\b/)||[])[1],fill:getComputedStyle(e.querySelector('.ldc')).fill,op:e.getAttribute('opacity'),t:e.querySelector('text').textContent}])));
  ok(n+': dots fade in steps: Aisha live, Daniel 7 min, Kai 12 min, Hafiz 24 min, Mei 35 min grey',lvl.Aisha&&lvl.Aisha.a==='0'&&lvl.Aisha.fill==='rgb(255, 122, 0)'&&lvl.Daniel.a==='1'&&/last seen [78] min ago/.test(lvl.Daniel.t)&&lvl.Kai.a==='2'&&lvl.Hafiz.a==='3'&&lvl.Mei.a==='4'&&lvl.Mei.fill==='rgb(138, 146, 156)'&&+lvl.Daniel.op>+lvl.Kai.op&&+lvl.Kai.op>+lvl.Hafiz.op&&+lvl.Hafiz.op>+lvl.Mei.op,lvl);
  /* the rings are pinned to the middle of the rivers: dragging the map moves them by the same amount; a phone's GPS never moves them */
  const c0=await p.evaluate(()=>{const c=document.querySelector('#rdRings circle');return[+c.getAttribute('cx'),+c.getAttribute('cy')]});
  const vw=await p.evaluate(()=>[innerWidth,innerHeight]);await p.mouse.move(vw[0]*0.3,vw[1]*0.45);await p.mouse.down();await p.mouse.move(vw[0]*0.3+60,vw[1]*0.45+40,{steps:6});await p.mouse.up();await p.waitForTimeout(300);
  const c1=await p.evaluate(()=>{const c=document.querySelector('#rdRings circle');return[+c.getAttribute('cx'),+c.getAttribute('cy')]});
  ok(n+': radar rings stay pinned to the map (move with it when dragged)',Math.abs(c1[0]-c0[0]-60)<3&&Math.abs(c1[1]-c0[1]-40)<3,[c0,c1]);
  await p.click('#rdFit');await p.waitForTimeout(500);
  /* the list folds away and comes back */
  await p.click('#rdList .rdhd');await p.waitForTimeout(300);
  const col=await p.evaluate(()=>({col:document.getElementById('rdList').classList.contains('col'),rows:[...document.querySelectorAll('#rdList .rdrow')].filter(e=>e.offsetParent).length,h:document.getElementById('rdList').getBoundingClientRect().height}));
  ok(n+': tapping the list header folds it into a small bar',col.col&&col.rows===0&&col.h<70,col);
  await p.click('#rdList .rdhd');await p.waitForTimeout(300);
  ok(n+': tapping again opens it',await p.evaluate(()=>!document.getElementById('rdList').classList.contains('col')&&[...document.querySelectorAll('#rdList .rdrow')].filter(e=>e.offsetParent).length>0));
  ok(n+': summary counts live and last seen',st.sum==='4 live · 4 last seen',st.sum);
  ok(n+': list shows everyone with river and section',st.rows.length===8&&st.rows.some(r=>/Siti Noor.*Geruntum/.test(r))&&st.rows.some(r=>/Daniel Ong.*[78] min ago/.test(r)),st.rows);
  ok(n+': address bar shows #radar',st.hash==='#radar');
  const rg=await p.evaluate(()=>{const g=document.getElementById('rdRings'),m=document.getElementById('map'),w=document.getElementById('world');return{inMap:g&&g.parentNode===m&&!!(g.compareDocumentPosition(w)&Node.DOCUMENT_POSITION_FOLLOWING),rings:g?g.querySelectorAll('circle').length:0,sweep:!!g.querySelector('#rdSweep .rdsw')}});
  ok(n+': range rings and the sweep sit behind the rivers',rg.inMap&&rg.rings>0&&rg.sweep,rg);
  const a1=await p.evaluate(()=>document.querySelector('#rdSweep .rdsw').getAttribute('transform'));await p.waitForTimeout(700);const a2=await p.evaluate(()=>document.querySelector('#rdSweep .rdsw').getAttribute('transform'));
  ok(n+': the sweep turns (slowly)',a1&&a2&&a1!==a2,[a1,a2]);
  const pinged=await p.evaluate(()=>new Promise(r=>{const seen=new Set();const t=setInterval(()=>{document.querySelectorAll('#gLive .livedot').forEach(e=>{if(e.querySelector('.lping').getAnimations().length)seen.add(e.getAttribute('data-id'))})},50);setTimeout(()=>{clearInterval(t);r([...seen])},8400)}));
  ok(n+': one full turn pings people on screen',pinged.length>=4,pinged);
  const vis=await p.evaluate(()=>{const W=innerWidth,H=innerHeight;return [...document.querySelectorAll('#gLive .livedot .ldc')].filter(c=>{const q=c.getBoundingClientRect();return q.left>=0&&q.right<=W&&q.top>=0&&q.bottom<=H}).length});
  ok(n+': Fit shows everyone on screen',vis===8,vis);
  if(SHOTS)await p.screenshot({path:SHOTS+'/radar-'+n+'.png'});
  if(n==='phone'){await put('live/new1',{name:'Nora New',dept:'H&S',x:1150,y:420,acc:5,at:Date.now()});await p.waitForTimeout(1500);
    ok('phone: someone new turns on River mode and shows up live',await p.evaluate(()=>[...document.querySelectorAll('#rdList .rdrow')].some(e=>/Nora New/.test(e.innerText)&&/live/.test(e.innerText))));
    await rq('DELETE',BASE+'/live/new1');await p.click('#rdList .rdrow');await p.waitForTimeout(600);
    await p.click('#rdExit');await p.waitForTimeout(800);ok('phone: Map button goes back to the normal map',await p.evaluate(()=>!document.body.classList.contains('radarmode')&&getComputedStyle(document.getElementById('hud')).display!=='none'&&location.hash===''));
    await p.evaluate(()=>{if(document.getElementById('home').hidden)document.getElementById('bHome').click()});await p.waitForTimeout(400);await p.click('#home [data-go="radar"]');await p.waitForTimeout(800);ok('phone: Home → Radar opens it',await p.evaluate(()=>document.body.classList.contains('radarmode')))}
  if(n==='laptop'){await p.keyboard.press('Escape');await p.waitForTimeout(600);ok('laptop: Esc goes back to the map',await p.evaluate(()=>!document.body.classList.contains('radarmode')));
    const dd=await p.evaluate(()=>[...document.querySelectorAll('#gLive .livedot text')].map(e=>e.textContent));ok('laptop: normal map keeps the dots, grey ones say how long ago',dd.length===8&&dd.some(t=>/^Daniel · [78] min$/.test(t)),dd)}
}
const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();p.on('pageerror',e=>errs.push('hash: '+e.message));await p.addInitScript(init);await p.goto('http://localhost:8765/#radar');await p.waitForTimeout(5000);
ok('a link ending in #radar opens the Radar',await p.evaluate(()=>document.body.classList.contains('radarmode')&&document.querySelectorAll('#rdList .rdrow').length===8));
await rq('DELETE','/emulator'+BASE);await p.waitForTimeout(1500);
ok('nobody sharing: radar says so',await p.evaluate(()=>/Nobody on the radar yet/.test(document.getElementById('rdList').innerText)&&document.getElementById('rdSum').textContent==='Nobody sharing right now'));
if(SHOTS)await p.screenshot({path:SHOTS+'/radar-empty-laptop.png'});
ok('no page errors',errs.length===0,errs.slice(0,5));
console.log('\n'+(fails?fails+' FAILED':'all passed'));await b.close();process.exit(fails?1:0)})();
