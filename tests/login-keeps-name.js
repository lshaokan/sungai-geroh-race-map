// Switching between the code login and the comment login keeps the name and department; the emergency admin code keeps the department picked.
// Local emulator only (emulator rules made with ADMIN_CODE=ADMINTEST1). Run with NODE_OPTIONS="--require ./cdn-shim.js" when gstatic.com is blocked.
const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];let bad=0;const check=(n,ok,v)=>{if(!ok)bad++;console.log((ok?'PASS ':'FAIL ')+n+(v!==undefined?'  ('+v+')':''))};
for(const [nm,vp] of [['laptop',{viewport:{width:1280,height:800}}],['phone',devices['iPhone 13']]]){const p=await (await b.newContext(vp)).newPage();p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};localStorage.setItem('geroh-tour-done-v3','1');new MutationObserver(()=>document.querySelectorAll('.firebase-emulator-warning').forEach(e=>e.remove())).observe(document,{childList:true,subtree:true})});await p.goto('http://localhost:8765/');await p.waitForTimeout(4000);
await p.locator('#bJoin').click();await p.waitForTimeout(300);
await p.fill('#jFirst','Marcus');await p.fill('#jLast','Lim');await p.selectOption('#jDept','River Safety');
await p.locator('#jpanel .jhave').click();await p.waitForTimeout(300);
{const v=[await p.inputValue('#jFirst'),await p.inputValue('#jLast')].join(' ');check(nm+': code sheet keeps the name',v==='Marcus Lim',v)}
await p.getByText('No code? Log in with your name and department').click();await p.waitForTimeout(300);
{const v=[await p.inputValue('#jFirst'),await p.inputValue('#jLast'),await p.inputValue('#jDept')].join(' ');check(nm+': back on the normal login, name and department are still there',v==='Marcus Lim River Safety',v)}
await p.locator('#jpanel .jhave').click();await p.waitForTimeout(300);
await p.evaluate(()=>{if(!document.getElementById('jCode')){const l=document.querySelector('#jpanel .jhave');if(l)l.click()}});await p.fill('#jCode','ADMINTEST1');await p.locator('#jpanel .btn.primary').click();await p.waitForTimeout(3000);
{const v=await p.evaluate(()=>document.getElementById('bMe').title||'');check(nm+': admin code keeps name and department',/Marcus Lim \(River Safety\), admin/.test(v),v)}}
check('no page errors',!errs.length,JSON.stringify(errs));console.log(bad?'\n'+bad+' failed':'\nall passed');await b.close();process.exit(bad?1:0)})()
