// River mode is remembered (Marcus, 8 Dec): someone who leaves River mode on and closes Kestrel opens it again straight into River mode
// (not the home dashboard), still sharing, and pings at once. Leaving River mode, or 12 hours without opening it, brings home back.
//   NODE_OPTIONS="--require ./cdn-shim.js" node river-resume.js
const {chromium,devices}=require('playwright');const http=require('http');
const BASE='/v1/projects/wwsc-river-map-7ab35/databases/(default)/documents';
function rq(m,path){return new Promise((ok,no)=>{const r=http.request({host:'127.0.0.1',port:8081,path:encodeURI(path),method:m,headers:{Authorization:'Bearer owner'}},res=>{let s='';res.on('data',c=>s+=c);res.on('end',()=>ok(s))});r.on('error',no);r.end()})}
const at=async uid=>{const j=JSON.parse(await rq('GET',BASE+'/live/'+uid));return j.fields?+(j.fields.at.doubleValue??j.fields.at.integerValue):0};
let fails=0;const ok=(n,c,i)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+n+(i!==undefined?'  '+JSON.stringify(i):''))};
const init=()=>{window.__HOME=1;window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};try{localStorage.setItem('geroh-tour-done-v3','1');localStorage.setItem('geroh-river-tour-done-v3','1')}catch(_){}};
(async()=>{await rq('DELETE','/emulator'+BASE);require('child_process').execSync('node emu/seed-codes.js',{cwd:__dirname});
const b=await chromium.launch();const errs=[];
const ctx=await b.newContext({...devices['iPhone 13'],geolocation:{latitude:4.4352,longitude:101.1810},permissions:['geolocation']});await ctx.addInitScript(init);
let p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/#join');await p.waitForTimeout(3800);
await p.fill('#jFirst','Sam');await p.fill('#jLast','Wong');
await p.evaluate(()=>{let c=document.getElementById('jCode');if(!c){const l=document.querySelector('#jpanel .jhave');if(l)l.click();c=document.getElementById('jCode')}c.value='TEST-LOGISTICS'});
await p.locator('#jpanel .btn.primary').tap();await p.waitForTimeout(2500);
await p.evaluate(()=>{if(!document.getElementById('home').hidden)document.querySelector('#home [data-go="river"]').click();else document.getElementById('bRiver').click()});await p.waitForTimeout(4500);
const uid=await p.evaluate(()=>firebase.auth().currentUser.uid);
ok('River mode on and sharing',await p.evaluate(()=>document.body.classList.contains('rivermode')&&document.getElementById('rvShare').getAttribute('aria-pressed')==='true'));
/* close Kestrel (page gone) and open it again */
await p.close();await new Promise(r=>setTimeout(r,1500));const t0=Date.now();
p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:8765/');await p.waitForTimeout(4000);
const s1=await p.evaluate(()=>({river:document.body.classList.contains('rivermode'),home:!!document.getElementById('home')&&!document.getElementById('home').hidden,share:document.getElementById('rvShare').getAttribute('aria-pressed')}));
ok('reopening goes straight back into River mode, not the dashboard',s1.river&&!s1.home,s1);
ok('still sharing after reopening',s1.share==='true',s1);
ok('reopening sends a fresh position',(await at(uid))>t0);
/* the dashboard is still reachable from River mode: leave River mode, reopen: home comes back */
await p.click('#rvExit');await p.waitForTimeout(800);await p.close();
p=await ctx.newPage();await p.goto('http://localhost:8765/');await p.waitForTimeout(4000);
const s2=await p.evaluate(()=>({river:document.body.classList.contains('rivermode'),home:!!document.getElementById('home')&&!document.getElementById('home').hidden}));
ok('after leaving River mode, the app opens on the dashboard again',!s2.river&&s2.home,s2);
/* River mode left on but not opened for 13 hours: opens on the dashboard */
await p.evaluate(()=>localStorage.setItem('geroh-river',String(Date.now()-13*3600e3)));await p.reload();await p.waitForTimeout(4000);
const s3=await p.evaluate(()=>({river:document.body.classList.contains('rivermode'),home:!!document.getElementById('home')&&!document.getElementById('home').hidden}));
ok('after 12 hours untouched, it opens on the dashboard',!s3.river&&s3.home,s3);
ok('no page errors',!errs.length,errs);
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
