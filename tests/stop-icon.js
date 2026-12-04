// Stop icon: in the River safety kit (River Safety code), a red bar that turns to lie across the river where it is dropped.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};window.__tc=d=>{let c=document.getElementById('jCode');if(!c){const l=document.querySelector('#jpanel .jhave');if(l)l.click();c=document.getElementById('jCode')}if(c&&!c.value)c.value='TEST-'+d.toUpperCase().replace(/[^A-Z0-9]+/g,'-')};try{localStorage.setItem('geroh-tour-done-v3','1')}catch(_){}});await p.goto('http://localhost:8765/#join');await p.waitForTimeout(3800);
await p.fill('#jFirst','Pat');await p.fill('#jLast','Lee');await p.evaluate('window.__tc('+JSON.stringify('River Safety')+')');await p.locator('#jpanel .btn.primary').click();await p.waitForTimeout(1800);await p.keyboard.press('Escape');
await p.locator('.rseg').nth(3).click();await p.waitForTimeout(900);await p.locator('#card button[aria-label=Close]').click().catch(()=>{});
const pt=await p.evaluate(()=>{const q=document.querySelectorAll('.sbadge')[3].getBoundingClientRect();return{x:q.x+q.width/2,y:q.y+q.height/2}});
await p.locator('.tab',{hasText:'River safety'}).click();console.log('River safety kit:',(await p.$$eval('.tray .tk span',x=>x.map(e=>e.textContent))).join(', '));
await p.locator('#tk-stop').click();await p.mouse.click(pt.x+30,pt.y+30);await p.waitForTimeout(800);
console.log('placed stop, turned:',await p.evaluate(()=>{const g=document.querySelector('#gItems .item.sel g[filter]');return g&&g.getAttribute('transform')}));
await p.keyboard.press('Escape');await p.screenshot({path:'stop-icon.png',clip:{x:pt.x-120,y:pt.y-100,width:280,height:240}});console.log('errs',errs);await b.close()})();
