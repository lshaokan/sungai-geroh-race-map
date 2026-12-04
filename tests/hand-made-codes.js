// Codes typed into the Firebase console by hand (no ticks list, role "Admin" in capitals) still work, and the emergency
// admin code works however it is typed (small letters too). River Safety places a hazard in River mode on a phone.
// Local emulator only (rules made with ADMIN_CODE=ADMINTEST1). Run with NODE_OPTIONS="--require ./cdn-shim.js" when gstatic.com is blocked.
const {chromium,devices}=require('playwright');const http=require('http');
const put=(id,f)=>new Promise((res,rej)=>{const fields={};for(const k in f)fields[k]={stringValue:f[k]};const r=http.request({host:'127.0.0.1',port:8081,method:'PATCH',
  path:'/v1/projects/wwsc-river-map-7ab35/databases/(default)/documents/codes/'+id,headers:{'Content-Type':'application/json','Authorization':'Bearer owner'}},
  x=>{x.resume();x.on('end',()=>x.statusCode===200?res():rej(new Error(id+' '+x.statusCode)))});r.on('error',rej);r.end(JSON.stringify({fields}))});
const items=()=>new Promise(res=>http.get({host:'127.0.0.1',port:8081,path:'/v1/projects/wwsc-river-map-7ab35/databases/(default)/documents/items',headers:{'Authorization':'Bearer owner'}},
  x=>{let d='';x.on('data',c=>d+=c);x.on('end',()=>res((JSON.parse(d).documents||[]).map(o=>o.fields.type.stringValue)))}));
(async()=>{let bad=0;const check=(n,ok,v)=>{if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+n+(v!==undefined?'  ('+v+')':''))};
await put('HAND-RS1',{name:'River Safety (by hand)',dept:'River Safety',role:'Editor'});
await put('HAND-ADM1',{name:'Marcus (by hand)',dept:'River Safety',role:'Admin'});
const b=await chromium.launch();const errs=[];
const mk=async()=>{const ctx=await b.newContext({...devices['iPhone 13'],geolocation:{latitude:3.05,longitude:101.6},permissions:['geolocation']});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};localStorage.setItem('geroh-tour-done-v3','1');localStorage.setItem('geroh-river-tour-done-v3','1');
    new MutationObserver(()=>document.querySelectorAll('.firebase-emulator-warning').forEach(e=>e.remove())).observe(document,{childList:true,subtree:true})});
  await p.goto('http://localhost:8765/');await p.waitForTimeout(4000);return p};
const login=async(p,f,l,code)=>{await p.locator('#bJoin').tap();await p.waitForTimeout(300);await p.fill('#jFirst',f);await p.fill('#jLast',l);await p.evaluate(()=>{if(!document.getElementById('jCode')){const l=document.querySelector('#jpanel .jhave');if(l)l.click()}});await p.fill('#jCode',code);
  await p.locator('#jpanel .btn.primary').tap();await p.waitForTimeout(3000);return p.evaluate(()=>{const m=document.querySelector('#jpanel .xmsg');return (document.getElementById('jmodal').hidden?'':'still open: '+(m&&m.textContent))+document.getElementById('bMe').title})};
// 1. hand-made River Safety code with no ticks list, role "Editor"
let p=await mk();let who=await login(p,'Rae','Tan','hand-rs1');check('hand-made River Safety code logs in',/Rae Tan \(River Safety\)/.test(who),who);
await p.locator('#bRiver').tap();await p.waitForTimeout(2500);
await p.locator('#river button:visible',{hasText:'Hazard'}).first().tap();await p.waitForTimeout(500);
await p.locator('#rvSheet button:visible',{hasText:'Strainer'}).first().tap();await p.waitForTimeout(1500);
const toast=await p.evaluate(()=>{const t=document.getElementById('rvToast');return t&&!t.hidden?t.textContent:''});
check('River Safety places a hazard in River mode',/added/.test(toast),toast);
check('...and it is saved in the shared plan',(await items()).includes('strainer'),JSON.stringify(await items()));
// 2. hand-made code with role "Admin" in capitals
p=await mk();who=await login(p,'Marcus','Lim','HAND-ADM1');check('hand-made code with role "Admin" logs in as admin',/admin/.test(who),who);
// 3. emergency admin code typed in small letters
p=await mk();await p.locator('#bJoin').tap();await p.waitForTimeout(300);await p.fill('#jFirst','Marcus');await p.fill('#jLast','Lim');await p.selectOption('#jDept','River Safety');await p.locator('#jpanel .jhave').tap();await p.waitForTimeout(300);
await p.evaluate(()=>{if(!document.getElementById('jCode')){const l=document.querySelector('#jpanel .jhave');if(l)l.click()}});await p.fill('#jCode','admintest1');await p.locator('#jpanel .btn.primary').tap();await p.waitForTimeout(3000);
who=await p.evaluate(()=>document.getElementById('bMe').title);check('emergency admin code in small letters logs in as admin',/Marcus Lim \(River Safety\), admin/.test(who),who);
await p.reload();await p.waitForTimeout(4500);who=await p.evaluate(()=>document.getElementById('bMe').title);check('...and is still admin after a reload',/admin/.test(who),who);
await p.locator('#bRiver').tap();await p.waitForTimeout(2500);await p.locator('#river button:visible',{hasText:'Hazard'}).first().tap();await p.waitForTimeout(500);
await p.locator('#rvSheet button:visible',{hasText:'Debris'}).first().tap();await p.waitForTimeout(1500);
check('admin places a hazard in River mode',(await items()).includes('debris'),JSON.stringify(await items()));
check('no page errors',!errs.length,JSON.stringify(errs));console.log(bad?'\n'+bad+' failed':'\nall passed');await b.close();process.exit(bad?1:0)})();
