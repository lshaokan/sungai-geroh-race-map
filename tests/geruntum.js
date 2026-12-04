// Geruntum: second blue river with a Geroh | Geruntum switch; sections/strip/fit/snapping follow the active river.
const {chromium,devices}=require('playwright');
const init=()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};window.__tc=d=>{let c=document.getElementById('jCode');if(!c){const l=document.querySelector('#jpanel .jhave');if(l)l.click();c=document.getElementById('jCode')}if(c&&!c.value)c.value='TEST-'+d.toUpperCase().replace(/[^A-Z0-9]+/g,'-')};try{localStorage.setItem('geroh-tour-done-v3','1');localStorage.setItem('geroh-river-tour-done-v3','1')}catch(_){}};
(async()=>{const b=await chromium.launch();const errs=[];const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(init);await p.goto('http://localhost:8765/#join');await p.waitForTimeout(3800);
await p.fill('#jFirst','Pat');await p.fill('#jLast','Lee');await p.evaluate('window.__tc('+JSON.stringify('Activities')+')');await p.locator('#jpanel .btn.primary').click();await p.waitForTimeout(1800);await p.keyboard.press('Escape');
const st=()=>p.evaluate(()=>({strip:[...document.querySelectorAll('.rseg')].map(e=>e.textContent).join(''),ends:[...document.querySelectorAll('.rends span')].map(e=>e.textContent).join(' / '),pressed:[...document.querySelectorAll('.rivsw button[aria-pressed=true]')].map(e=>e.textContent).join(),rivers:document.querySelectorAll('#gRiver .rv-water').length}));
console.log('1 start:',JSON.stringify(await st()));
await p.locator('.rivsw button',{hasText:'Geruntum'}).click();await p.waitForTimeout(1200);console.log('2 Geruntum:',JSON.stringify(await st()),'| hint:',await p.evaluate(()=>document.getElementById('hint').innerText));
await p.screenshot({path:'geruntum.png'});
const c=await p.evaluate(()=>{const g=document.querySelector('.sbadge[data-sec="g1"]').getBoundingClientRect();return{x:g.x+g.width/2,y:g.y+g.height/2}});
await p.locator('.tab',{hasText:'Activities'}).click();await p.locator('#tk-flag').click();await p.mouse.click(c.x+6,c.y+40);await p.waitForTimeout(800);
console.log('3 flag dropped near Geruntum:',await p.textContent('#card .sub'));await p.keyboard.press('Escape');
if(!(await p.locator('.rseg').first().isVisible()))await p.locator('#bSecs').click();await p.waitForTimeout(400);await p.locator('.rseg').first().click();await p.waitForTimeout(800);console.log('4 section card:',await p.evaluate(()=>[...document.querySelectorAll('#card h3,#card .sub')].map(e=>e.textContent).join(' | ')));
await p.locator('#card button[aria-label=Close]').click();await p.reload();await p.waitForTimeout(4000);console.log('5 after reload remembers:',JSON.stringify(await st()));
await p.locator('.rivsw button',{hasText:'Geroh'}).click();await p.waitForTimeout(800);console.log('6 back to Geroh:',JSON.stringify(await st()));
// river mode on Geroh while standing on Geruntum switches by itself
const m=await (await b.newContext({...devices['iPhone 13'],geolocation:{latitude:4.4566,longitude:101.2167},permissions:['geolocation']})).newPage();m.on('pageerror',e=>errs.push('phone '+e.message));
await m.addInitScript(init);await m.addInitScript(()=>{try{localStorage.setItem('geroh-name','Sam');localStorage.setItem('geroh-active-river','geroh')}catch(_){}});await m.goto('http://localhost:8765/');await m.waitForTimeout(3500);await m.locator('#bRiver').tap();await m.waitForTimeout(3000);
console.log('7 river mode near Geruntum:',await m.evaluate(()=>[...document.querySelectorAll('.rivsw button[aria-pressed=true]')].map(e=>e.textContent).join()),'|',await m.textContent('#rvGps'));
console.log('errs',errs);await b.close()})();
