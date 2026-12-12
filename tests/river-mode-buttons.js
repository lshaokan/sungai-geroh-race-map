// River mode buttons (12 Dec): Hazard, River Safety, Activities, Waypoint only. No Transport / lorry / H&S.
// River Safety opens Stop, Throw rope, Lifeguard, Entry, Exit; Activities opens Game station, Tribe flag, Start, Finish.
// Local emulator only (seed codes first). Run with NODE_OPTIONS="--require ./cdn-shim.js" when gstatic.com is blocked. SHOTS=<folder> saves phone screenshots.
const {chromium,devices}=require('playwright');const http=require('http');
const items=()=>new Promise(res=>http.get({host:'127.0.0.1',port:8081,path:'/v1/projects/wwsc-river-map-7ab35/databases/(default)/documents/items',headers:{'Authorization':'Bearer owner'}},
  x=>{let d='';x.on('data',c=>d+=c);x.on('end',()=>res((JSON.parse(d).documents||[]).map(o=>o.fields.type.stringValue)))}));
(async()=>{let bad=0;const check=(n,ok,v)=>{if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+n+(v!==undefined?'  ('+v+')':''))};const S=process.env.SHOTS;
const b=await chromium.launch();const errs=[];
const mk=async()=>{const ctx=await b.newContext({...devices['iPhone 13'],geolocation:{latitude:4.4352,longitude:101.1810},permissions:['geolocation']});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};window.__noHome=1;localStorage.setItem('geroh-tour-done-v3','1');localStorage.setItem('geroh-river-tour-done-v3','1');
    new MutationObserver(()=>document.querySelectorAll('.firebase-emulator-warning').forEach(e=>e.remove())).observe(document,{childList:true,subtree:true})});
  await p.goto('http://localhost:8765/#map');await p.waitForTimeout(4000);return p};
const login=async(p,f,l,code)=>{await p.locator('#bJoin').tap();await p.waitForTimeout(300);await p.fill('#jFirst',f);await p.fill('#jLast',l);await p.evaluate(()=>{if(!document.getElementById('jCode')){const l=document.querySelector('#jpanel .jhave');if(l)l.click()}});await p.fill('#jCode',code);
  await p.locator('#jpanel .btn.primary').tap();await p.waitForTimeout(3000)};
const labels=p=>p.$$eval('#rvGrid .rv-btn span',x=>x.map(e=>e.textContent));
const sheet=p=>p.$$eval('#rvSheet .rv-btn span',x=>x.map(e=>e.textContent));
let p=await mk();await login(p,'Rae','Tan','TEST-LEAD-RIVER-SAFETY');
await p.locator('#bRiver').tap();await p.waitForTimeout(2500);
const L=await labels(p);check('four buttons: Hazard, River Safety, Activities, Waypoint',JSON.stringify(L)==='["Hazard","River Safety","Activities","Waypoint"]',JSON.stringify(L));
check('no Transport / lorry button',!L.some(x=>/Transport|Lorry|Ambulance/.test(x)));
if(S)await p.screenshot({path:S+'/river-mode-buttons.png'});
await p.locator('#rvGrid .rv-btn',{hasText:'River Safety'}).tap();await p.waitForTimeout(500);
const rs=await sheet(p);check('River Safety picker',JSON.stringify(rs)==='["Stop","Throw rope","Lifeguard","Entry point","Exit point"]',JSON.stringify(rs));
if(S)await p.screenshot({path:S+'/river-safety-picker.png'});
await p.locator('#rvSheet .rv-btn',{hasText:'Throw rope'}).tap();await p.waitForTimeout(1500);
check('River Safety places a throw rope',(await items()).includes('rope'),JSON.stringify(await items()));
await p.locator('#rvGrid .rv-btn',{hasText:'Activities'}).tap();await p.waitForTimeout(500);
const toast=await p.evaluate(()=>{const t=document.getElementById('rvToast');return t&&!t.hidden?t.textContent:''});
check('River Safety code without Activities ticks is told no',(await sheet(p)).length===0||!/Game station/.test((await sheet(p)).join()),toast);
p=await mk();await login(p,'Ana','Lee','TEST-ACTIVITIES');await p.locator('#bRiver').tap();await p.waitForTimeout(2500);
await p.locator('#rvGrid .rv-btn',{hasText:'Activities'}).tap();await p.waitForTimeout(500);
const ac=await sheet(p);check('Activities picker',JSON.stringify(ac)==='["Game station","Tribe flag","Start","Finish"]',JSON.stringify(ac));
if(S)await p.screenshot({path:S+'/activities-picker.png'});
await p.locator('#rvSheet .rv-btn',{hasText:'Game station'}).tap();await p.waitForTimeout(1500);
check('Activities places a game station',(await items()).includes('station'),JSON.stringify(await items()));
check('no page errors',errs.length===0,JSON.stringify(errs));
console.log(bad?'\n'+bad+' FAILED':'\nall passed');await b.close();process.exit(bad?1:0)})();
