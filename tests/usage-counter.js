// Usage counter: each logged-in device adds its Firestore reads/writes to ccount/use-<Pacific date> = {r,w,d,at}
// when the app goes to the background (and every 10 min). Viewers (not logged in) write nothing.
const {chromium}=require('playwright');
const init=()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};try{localStorage.setItem('geroh-tour-done-v3','1');localStorage.setItem('geroh-river-tour-done-v3','1')}catch(_){}};
const day=new Date(Date.now()-8*3600e3).toISOString().slice(0,10);
const url='http://127.0.0.1:8081/v1/projects/wwsc-river-map-7ab35/databases/(default)/documents/ccount/use-'+day;
const read=async()=>{const r=await fetch(url,{headers:{Authorization:'Bearer owner'}});if(!r.ok)return null;const f=(await r.json()).fields||{};return {r:+f.r?.integerValue||0,w:+f.w?.integerValue||0,d:+f.d?.integerValue||0}};
const hide=p=>p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))});
(async()=>{const b=await chromium.launch();const errs=[];let ok=true;const chk=(n,c,v)=>{console.log((c?'ok ':'FAIL ')+n,JSON.stringify(v));if(!c)ok=false};
const v=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();v.on('pageerror',e=>errs.push('viewer '+e.message));
await v.addInitScript(init);await v.goto('http://localhost:8765/#map');await v.waitForTimeout(4000);await hide(v);await v.waitForTimeout(1200);
chk('1 viewer writes nothing',(await read())===null,await read());
const g=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();g.on('pageerror',e=>errs.push('guest '+e.message));
await g.addInitScript(init);await g.goto('http://localhost:8765/#join');await g.waitForTimeout(3800);
await g.fill('#jFirst','Uma');await g.fill('#jLast','Tan');const dp=await g.$('#jDept');if(dp){const t=await dp.evaluate(e=>e.tagName);if(t==='SELECT')await dp.selectOption({index:1});else await dp.fill('Kitchen')}
await g.locator('#jpanel .btn.primary').click();await g.waitForTimeout(2500);
await hide(g);await g.waitForTimeout(1500);const a=await read();
chk('2 guest flush: reads and writes counted, 1 device',a&&a.r>0&&a.w>0&&a.d===1,a);
await g.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>false})});await g.reload();await g.waitForTimeout(4000);await hide(g);await g.waitForTimeout(1500);const c=await read();
chk('3 same device again: totals grow, still 1 device',c&&c.r>a.r&&c.w>a.w&&c.d===1,c);
chk('4 no page errors',!errs.length,errs);await b.close();process.exit(ok?0:1)})();
