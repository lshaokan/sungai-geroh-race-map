// Live GPS: a phone in River mode shares its position (on by default); a viewer (not logged in) sees the named dot; stopping removes it.
const {chromium,devices}=require('playwright');
const init=()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};window.__tc=d=>{let c=document.getElementById('jCode');if(!c){const l=document.querySelector('#jpanel .jhave');if(l)l.click();c=document.getElementById('jCode')}if(c&&!c.value)c.value='TEST-'+d.toUpperCase().replace(/[^A-Z0-9]+/g,'-')};try{localStorage.setItem('geroh-tour-done-v3','1');localStorage.setItem('geroh-river-tour-done-v3','1')}catch(_){}};
(async()=>{const b=await chromium.launch();const errs=[];
const ph=await (await b.newContext({...devices['iPhone 13'],geolocation:{latitude:4.4352,longitude:101.1810},permissions:['geolocation']})).newPage();ph.on('pageerror',e=>errs.push('phone '+e.message));
await ph.addInitScript(init);await ph.goto('http://localhost:8765/#join');await ph.waitForTimeout(3800);
await ph.fill('#jFirst','Sam');await ph.fill('#jLast','Wong');await ph.evaluate('window.__tc('+JSON.stringify('Logistics')+')');await ph.locator('#jpanel .btn.primary').tap();await ph.waitForTimeout(2000);
await ph.locator('#bRiver').tap();await ph.waitForTimeout(4000);/* River mode shares by default */
console.log('1 phone sharing:',await ph.getAttribute('#rvShare','aria-pressed'),'|',await ph.evaluate(()=>{const t=document.getElementById('rvToast');return t&&!t.hidden?t.innerText.split('\n')[0]:''}));
const v=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();v.on('pageerror',e=>errs.push('viewer '+e.message));await v.addInitScript(init);await v.goto('http://localhost:8765/');await v.waitForTimeout(4500);
console.log('2 viewer sees:',await v.$$eval('#gLive .livedot text',x=>x.map(e=>e.textContent)));
await v.locator('#bLayers').click();await v.waitForTimeout(300);console.log('3 layers row:',await v.evaluate(()=>{const r=[...document.querySelectorAll('#pLayers .lrow')].find(e=>/Live/.test(e.innerText));return r?r.innerText.replace(/\n/g,' | '):'none'}));
await v.locator('#pLayers .lrow',{hasText:'Live'}).locator('.loc').click();await v.waitForTimeout(900);console.log('4 find:',await v.evaluate(()=>{const h=document.getElementById('hint');return h.classList.contains('fade')?'':h.innerText}));
await ph.locator('#rvShare').tap();await ph.waitForTimeout(2000);console.log('5 stopped, viewer dots:',await v.locator('#gLive .livedot').count());
await ph.locator('#rvShare').tap();await ph.waitForTimeout(1500);await ph.locator('#rvExit').tap();await ph.waitForTimeout(2000);console.log('6 left River mode, viewer dots:',await v.locator('#gLive .livedot').count());
console.log('errs',errs);await b.close()})();
