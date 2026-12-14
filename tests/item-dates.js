// Dates and times on every map icon (Marcus, 14 Dec): H&S, race kit, logistics, hazards, River Safety kit and waypoints
// (camp days Sat 12 to Sat 19 Dec). Picking a time fills in today's date when today is a camp day; the map pill shows
// "Mon 14 · 09:30"; others see it; it stays after a reload; Clear removes both.
//   node item-dates.js   (needs the emulator with seeded codes: node emu/seed-codes.js)
const {chromium}=require('playwright');
const init=()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};window.__noHome=true;window.__tc=d=>{let c=document.getElementById('jCode');if(!c){const l=document.querySelector('#jpanel .jhave');if(l)l.click();c=document.getElementById('jCode')}if(c&&!c.value)c.value='TEST-'+d.toUpperCase().replace(/[^A-Z0-9]+/g,'-')};try{localStorage.setItem('geroh-tour-done-v3','1')}catch(_){}};
(async()=>{const b=await chromium.launch();const errs=[];let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)bad++};
const mk=async(dept,vp)=>{const ctx=await b.newContext({viewport:vp||{width:1280,height:800}});await ctx.route(/^https:\/\/(firestore|identitytoolkit|securetoken)\.googleapis\.com/,r=>{errs.push('real FB');r.abort()});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(dept+': '+e.message));await p.addInitScript(init);await p.clock.install({time:new Date('2026-12-14T10:00:00+08:00')});await p.clock.resume();
  await p.goto('http://localhost:8765/'+(dept?'#join':'#map'));await p.waitForTimeout(3800);
  if(dept){await p.fill('#jFirst','Test');await p.fill('#jLast',dept.replace(/\W/g,''));await p.evaluate('window.__tc('+JSON.stringify(dept)+')');await p.locator('#jpanel .btn.primary').click();await p.waitForTimeout(2000);await p.keyboard.press('Escape')}return p};
const openItem=async p=>{const pt=await p.evaluate(()=>{const g=document.querySelector('#gItems .item');if(!g)return null;const q=g.getBoundingClientRect();return{x:q.x+q.width/2,y:q.y+q.height/2}});
  if(!pt)return false;await p.mouse.click(pt.x,pt.y);await p.waitForTimeout(500);await p.locator('#card button',{hasText:'Details'}).click({timeout:800}).catch(()=>{});await p.waitForTimeout(300);return true};
const pill=p=>p.evaluate(()=>{const t=document.querySelector('#gItems .item .tmp text');return t?t.textContent:''});
const H=await mk('H&S');await H.locator('.tab',{hasText:'H&S'}).click();await H.locator('#tk-ambulance').click();await H.mouse.click(700,420);await H.waitForTimeout(900);
await H.locator('#card button',{hasText:'Details'}).click({timeout:800}).catch(()=>{});await H.waitForTimeout(300);
ok(await H.isVisible('#card select.tmdate'),'H&S ambulance card has a date picker');
ok(await H.$eval('#card select.tmdate',s=>s.classList.contains('need')),'date picker is highlighted while empty');
await H.fill('#card input[type=time]','09:30');await H.locator('#card input[type=time]').dispatchEvent('change');await H.waitForTimeout(1200);
ok(await H.$eval('#card select.tmdate',s=>s.value)==='2026-12-14','picking a time fills in today (Mon 14)');
ok(await pill(H)==='Mon 14 · 09:30','map pill shows date and time: '+await pill(H));
await H.selectOption('#card select.tmdate','2026-12-16');await H.waitForTimeout(1500);
ok(await pill(H)==='Wed 16 · 09:30','changing the date updates the pill: '+await pill(H));
const V=await mk('');ok(await pill(V)==='Wed 16 · 09:30','a viewer sees the date and time: '+await pill(V));
ok(await openItem(V)&&await V.$eval('#card select.tmdate',s=>s.disabled&&s.value==='2026-12-16'),'viewer sees the date read-only');
await H.reload();await H.waitForTimeout(4000);await H.keyboard.press('Escape');ok(await pill(H)==='Wed 16 · 09:30','date stays after a reload');
await openItem(H);await H.locator('#card .tmrow .btn',{hasText:'Clear'}).click();await H.waitForTimeout(1200);
ok(await pill(H)==='','Clear removes date and time');
const P=await mk('H&S',{width:390,height:780});ok(await openItem(P),'phone opens the ambulance');
await P.selectOption('#card select.tmdate','2026-12-15');await P.waitForTimeout(1200);
const rowOk=await P.evaluate(()=>{const r=document.querySelector('#card .tmrow');if(!r)return false;const q=r.getBoundingClientRect();return [...r.children].every(c=>{const z=c.getBoundingClientRect();return z.right<=q.right+1&&z.left>=q.left-1})});
ok(rowOk,'date + time row fits on a phone');ok(await pill(P)==='Tue 15','date alone shows in the pill: '+await pill(P));
const R=await mk('River Safety');await R.locator('.tab',{hasText:'Hazards'}).click();await R.locator('#tk-strainer').click();await R.mouse.click(560,380);await R.waitForTimeout(900);
await R.locator('#card button',{hasText:'Details'}).click({timeout:800}).catch(()=>{});await R.waitForTimeout(300);
ok(await R.isVisible('#card select.tmdate')&&await R.isVisible('#card input[type=time]'),'a hazard has date and time too');
await R.selectOption('#card select.tmdate','2026-12-17');await R.fill('#card input[type=time]','14:00');await R.locator('#card input[type=time]').dispatchEvent('change');await R.waitForTimeout(1200);
ok(await R.evaluate(()=>[...document.querySelectorAll('#gItems .item .tmp text')].some(t=>t.textContent==='Thu 17 · 14:00')),'hazard pill shows Thu 17 · 14:00');
ok(!errs.length,'no page errors '+errs.join(' | '));await b.close();console.log(bad?bad+' failed':'all passed');process.exit(bad?1:0)})();
