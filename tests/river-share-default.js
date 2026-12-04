// River mode shares your location by default; turning it off sticks through a reload; leaving and coming back turns it on again; viewers are not asked to log in.
// Local emulator only. Needs FIREBASE_SDK_DIR when gstatic.com is blocked.
const {chromium,devices}=require('playwright');const fs=require('fs');const SDK=process.env.FIREBASE_SDK_DIR;
(async()=>{const b=await chromium.launch();const errs=[];
const mk=async(vp)=>{const ctx=await b.newContext(vp||{...devices['iPhone 13'],geolocation:{latitude:4.4352,longitude:101.1810},permissions:['geolocation']});
await ctx.route(/gstatic\.com\/firebasejs\/10\.12\.2\/(.*\.js)/,r=>{const f=r.request().url().split('/').pop();r.fulfill({body:fs.readFileSync(SDK+'/'+f),contentType:'application/javascript'})});
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};window.__tc=d=>{let c=document.getElementById('jCode');if(!c){const l=document.querySelector('#jpanel .jhave');if(l)l.click();c=document.getElementById('jCode')}if(c&&!c.value)c.value='TEST-'+d.toUpperCase().replace(/[^A-Z0-9]+/g,'-')};localStorage.setItem('geroh-tour-done-v3','1');localStorage.setItem('geroh-river-tour-done-v3','1')});return p};
const ph=await mk();await ph.goto('http://localhost:8765/#join');await ph.waitForTimeout(3800);
await ph.fill('#jFirst','Sam');await ph.fill('#jLast','Wong');await ph.evaluate('window.__tc("Logistics")');await ph.locator('#jpanel .btn.primary').tap();await ph.waitForTimeout(2000);
await ph.locator('#bRiver').tap();await ph.waitForTimeout(3000);
console.log('1 entering River mode shares:',await ph.getAttribute('#rvShare','aria-pressed'));
const v=await mk({viewport:{width:1280,height:800}});await v.goto('http://localhost:8765/');await v.waitForTimeout(4500);
console.log('2 viewer sees:',await v.$$eval('#gLive .livedot text',x=>x.map(e=>e.textContent)));
await ph.locator('#rvShare').tap();await ph.waitForTimeout(1500);console.log('3 turned off:',await ph.getAttribute('#rvShare','aria-pressed'));
await ph.reload();await ph.waitForTimeout(4500);console.log('4 after reload still off:',await ph.getAttribute('#rvShare','aria-pressed'));
await ph.locator('#rvExit').tap();await ph.waitForTimeout(1500);await ph.locator('#bRiver').tap();await ph.waitForTimeout(3000);console.log('5 re-enter shares again:',await ph.getAttribute('#rvShare','aria-pressed'));
const vw=await mk();await vw.goto('http://localhost:8765/');await vw.waitForTimeout(4000);await vw.locator('#bRiver').tap();await vw.waitForTimeout(2500);
console.log('6 viewer in River mode: log-in sheet',await vw.isVisible('#jpanel'),'| sharing',await vw.getAttribute('#rvShare','aria-pressed').catch(()=>null));
console.log('errs',errs);await b.close()})();
