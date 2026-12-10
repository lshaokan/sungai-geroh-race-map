// Where admins find Access codes (name button and the home Admin tile), and an emergency-admin login whose code was changed in the rules
// goes back to view only and asks for the new code. Local emulator only. Optional: SHOTS=<folder> saves phone screenshots.
// Needs emulator rules made with ADMIN_CODE=ADMINTEST1; the test rewrites tests/emu/firestore.rules to ADMINNEW22 and back.
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');const SHOTS=process.env.SHOTS;
const RULES=path.join(__dirname,'emu','firestore.rules'),TPL=fs.readFileSync(path.join(__dirname,'..','firebase','firestore.rules'),'utf8');
const setCode=c=>{fs.writeFileSync(RULES,TPL.replace('__ADMIN_CODE__',c))};
(async()=>{let bad=0;const check=(n,ok,v)=>{if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+n+(v!==undefined?'  ('+v+')':''))};
setCode('ADMINTEST1');await new Promise(r=>setTimeout(r,2500));
const b=await chromium.launch();const errs=[];const ctx=await b.newContext({...devices['iPhone 13']});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};localStorage.setItem('geroh-tour-done-v3','1');localStorage.setItem('geroh-river-tour-done-v3','1');
  new MutationObserver(()=>document.querySelectorAll('.firebase-emulator-warning').forEach(e=>e.remove())).observe(document,{childList:true,subtree:true})});
const ring=async(sel,txt)=>{await p.evaluate(([s,t])=>{document.querySelectorAll('.__ring').forEach(e=>e.remove());const e=[...document.querySelectorAll(s)].find(x=>x.offsetParent&&(!t||x.textContent.includes(t)));if(!e)return;const r=e.getBoundingClientRect();
  const d=document.createElement('div');d.className='__ring';d.style.cssText=`position:fixed;left:${r.left-6}px;top:${r.top-6}px;width:${r.width+12}px;height:${r.height+12}px;border:4px solid #e5202e;border-radius:14px;z-index:99999;pointer-events:none;box-shadow:0 0 0 3px #fff`;document.body.appendChild(d)},[sel,txt])};
const shot=async n=>{if(SHOTS)await p.screenshot({path:path.join(SHOTS,n)});await p.evaluate(()=>document.querySelectorAll('.__ring').forEach(e=>e.remove()))};
await p.goto('http://localhost:8765/');await p.waitForTimeout(4000);
await p.locator('#bJoin').tap();await p.waitForTimeout(300);await p.fill('#jFirst','Marcus');await p.fill('#jLast','Lim');await p.evaluate(()=>{if(!document.getElementById('jCode')){const l=document.querySelector('#jpanel .jhave');if(l)l.click()}});await p.fill('#jCode','ADMINTEST1');
await p.locator('#jpanel .btn.primary').tap();await p.waitForTimeout(3500);
check('logged in as admin',/admin/.test(await p.evaluate(()=>document.getElementById('bMe').title)));
await ring('#bMe');await shot('1-tap-your-name.png');
await p.locator('#bMe').tap();await p.waitForTimeout(400);
const ac=p.locator('#jpanel button',{hasText:'Access codes'});check('name button sheet has Access codes',await ac.count()>0);
await ring('#jpanel button','Access codes');await shot('2-tap-access-codes.png');
await ac.first().tap();await p.waitForTimeout(2500);
const pressed=await p.$$eval('#apanel .atabs button[aria-pressed=true]',x=>x.map(e=>e.textContent));check('opens straight on the Codes tab',pressed[0]==='Codes',pressed.join());
await shot('3-codes-page.png');
const nb=p.locator('#apanel button',{hasText:/new code/i});if(await nb.count()){await ring('#apanel button','New code');await shot('3b-new-code.png')}
await p.locator('#apanel .ib[aria-label=Close]').tap();await p.waitForTimeout(300);
await p.locator('#bMenu').tap();await p.waitForTimeout(400);check('☰ menu keeps to map tools (no Access codes)',await p.locator('#mpanel .mrow',{hasText:'Access codes'}).count()===0);
await p.locator('#mpanel .btn.big').tap();await p.waitForTimeout(300);
await p.locator('#bHome').tap();await p.waitForTimeout(600);check('home Admin tile is open for admins',await p.locator('#home [data-go="admin"]').count()>0);
await ring('#home [data-go="admin"]');await shot('4-or-from-home-admin.png');
await p.locator('#home [data-go="admin"]').tap();await p.waitForTimeout(2500);
await p.locator('#apanel .atabs button',{hasText:'Codes'}).tap();await p.waitForTimeout(800);check('Admin page from home has the Codes tab',(await p.$$eval('#apanel .atabs button[aria-pressed=true]',x=>x.map(e=>e.textContent)))[0]==='Codes');
await p.locator('#apanel .ib[aria-label=Close]').tap();
// the emergency code is changed in the rules: this phone's old admin login stops working
setCode('ADMINNEW22');await new Promise(r=>setTimeout(r,3000));
await p.reload();await p.waitForTimeout(5500);
const st=await p.evaluate(()=>({sheet:!document.getElementById('jmodal').hidden,me:document.getElementById('bMe').title,hint:(document.getElementById('hint')||{}).textContent||''}));
check('old admin login goes back to view only and asks for the new code',st.sheet&&!/admin/.test(st.me),JSON.stringify(st));
await shot('5-after-code-change.png');
await p.fill('#jFirst','Marcus');await p.fill('#jLast','Lim');await p.evaluate(()=>{if(!document.getElementById('jCode')){const l=document.querySelector('#jpanel .jhave');if(l)l.click()}});await p.fill('#jCode','adminnew22');await p.locator('#jpanel .btn.primary').tap();await p.waitForTimeout(3500);
check('new code logs in as admin',/admin/.test(await p.evaluate(()=>document.getElementById('bMe').title)));
await p.locator('#bMe').tap();await p.waitForTimeout(400);await p.locator('#jpanel button',{hasText:'Access codes'}).first().tap();await p.waitForTimeout(2500);
check('Codes tab loads after logging in again',(await p.$$eval('#apanel .cdrow, #apanel button',x=>x.length))>2);
setCode('ADMINTEST1');
check('no page errors',!errs.length,JSON.stringify(errs));console.log(bad?'\n'+bad+' failed':'\nall passed');await b.close();process.exit(bad?1:0)})();
