// Department placing: each department sees and places only its own categories; admins everything.
const {chromium}=require('playwright');
const ADMIN=process.argv[2]||'';
const init=()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};window.__tc=d=>{let c=document.getElementById('jCode');if(!c){const l=document.querySelector('#jpanel .jhave');if(l)l.click();c=document.getElementById('jCode')}if(c&&!c.value)c.value='TEST-'+d.toUpperCase().replace(/[^A-Z0-9]+/g,'-')};try{localStorage.setItem('geroh-tour-done-v3','1')}catch(_){}};
(async()=>{const b=await chromium.launch();const errs=[];
const mk=async(dept,code)=>{const p=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();p.on('pageerror',e=>errs.push(dept+': '+e.message));await p.addInitScript(init);await p.goto('http://localhost:8765/'+(code?'#admin='+encodeURIComponent(code):'#join'));await p.waitForTimeout(3800);
  await p.fill('#jFirst','Test');await p.fill('#jLast',dept.replace(/\W/g,'')||'X');await p.evaluate('window.__tc('+JSON.stringify(dept)+')');await p.locator('#jpanel .btn.primary').click();await p.waitForTimeout(2000);await p.keyboard.press('Escape');return p};
for(const d of ['Activities','Logistics','H&S','Kitchen','River Safety']){const p=await mk(d);
  const tabs=await p.evaluate(()=>document.getElementById('dock').hidden?'(no dock)':[...document.querySelectorAll('.tab span')].map(e=>e.textContent).join(', '));
  console.log(d.padEnd(12),'tabs:',tabs)}
const A=await mk('Activities');await A.locator('.tab',{hasText:'Activities'}).click();await A.locator('#tk-flag').click();await A.mouse.click(700,420);await A.waitForTimeout(800);
await A.locator('#card button',{hasText:'Details'}).click().catch(()=>{});await A.waitForTimeout(300);await A.locator('#card button',{hasText:'Change'}).click();await A.waitForTimeout(300);
console.log('Activities Change picker offers:',(await A.$$eval('#mpanel .lbl-s',x=>x.map(e=>e.textContent))).join(', '));await A.locator('#mpanel button',{hasText:'Cancel'}).click();
const D=await mk('River Safety',ADMIN);console.log('Admin tabs:',await D.evaluate(()=>[...document.querySelectorAll('.tab span')].map(e=>e.textContent).join(', ')));
console.log('errs',errs);await b.close()})();
