// Change: turn a waypoint into a dock icon and back, keeping name, comments and owner; undo works.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};window.__tc=d=>{let c=document.getElementById('jCode');if(!c){const l=document.querySelector('#jpanel .jhave');if(l)l.click();c=document.getElementById('jCode')}if(c&&!c.value)c.value='TEST-'+d.toUpperCase().replace(/[^A-Z0-9]+/g,'-')};try{localStorage.setItem('geroh-tour-done-v3','1')}catch(_){}});await p.goto('http://localhost:8765/#join');await p.waitForTimeout(3800);
await p.fill('#jFirst','Pat');await p.fill('#jLast','Lee');await p.evaluate('window.__tc('+JSON.stringify('H&S')+')');await p.locator('#jpanel .btn.primary').click();await p.waitForTimeout(1800);await p.keyboard.press('Escape');
await p.locator('.tab',{hasText:'Points'}).click();await p.locator('#tk-waypoint').click();await p.mouse.click(700,420);await p.waitForTimeout(800);
await p.fill('#wp-name','Bank post');await p.press('#wp-name','Enter');await p.locator('#card button',{hasText:'Details'}).click().catch(()=>{});await p.waitForTimeout(500);
await p.fill('#cmIn','Two staff here');await p.press('#cmIn','Enter');await p.waitForTimeout(1200);
const card=()=>p.evaluate(()=>{const c=document.getElementById('card');if(c.hidden)return'(closed)';const h=c.querySelector('h3,.namein');return (h.value||h.textContent)+' | comments: '+((document.getElementById('cmHead')||{}).textContent||'-')});
console.log('1 waypoint:',await card());
await p.locator('#card button',{hasText:'Change'}).click();await p.waitForTimeout(300);console.log('2 picker:',await p.textContent('#mpanel h2'),'| options:',await p.locator('#mpanel .ipk').count());
await p.locator('#mpanel .ipk',{hasText:'Ambulance'}).click();await p.waitForTimeout(1500);await p.locator('#card button',{hasText:'Details'}).click().catch(()=>{});await p.waitForTimeout(800);
console.log('3 now:',await card(),'| icon:',await p.evaluate(()=>{const s=document.querySelector('#gItems .item.sel');return s?s.className.baseVal:'none'}),'| waypoints left:',await p.locator('#gWp .wp').count(),'| badge:',await p.evaluate(()=>{const b=document.querySelector('#gItems .item.sel .cmb');return b?b.textContent:'none'}));
await p.locator('#card button',{hasText:'Change'}).click();await p.waitForTimeout(300);await p.locator('#mpanel .ipk',{hasText:'Landmark'}).click();await p.waitForTimeout(1500);await p.locator('#card button',{hasText:'Details'}).click().catch(()=>{});await p.waitForTimeout(800);
console.log('4 back to landmark:',await card(),'| dot:',await p.locator('#gWp .wp.dot').count(),'| items:',await p.locator('#gItems .item').count());
await p.keyboard.press('Escape');await p.locator('#bUndo').click();await p.waitForTimeout(1500);console.log('5 undo -> items:',await p.locator('#gItems .item').count(),'| waypoints:',await p.locator('#gWp .wp').count());
await p.reload();await p.waitForTimeout(4000);console.log('6 after reload -> items:',await p.locator('#gItems .item').count(),'| waypoints:',await p.locator('#gWp .wp').count());
console.log('errs',errs);await b.close()})();
