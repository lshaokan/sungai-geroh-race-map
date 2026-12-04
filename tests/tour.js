// Guided tour: the same 5 short steps for everyone (log in, drag icons, River mode, live GPS, briefing).
// Run as a viewer, a team member (Logistics), a team that places nothing (Kitchen) and admin. Screenshots of every step land in tests/tour-*.png.
// Local emulator only.   node tour.js "$ADMIN_CODE"
const {chromium}=require('playwright');const fs=require('fs');const SDK=process.env.FIREBASE_SDK_DIR||'';const ADMIN=process.argv[2]||'';
(async()=>{const b=await chromium.launch();const errs=[];
const mk=async(n,vp,hash,touch)=>{const ctx=await b.newContext({viewport:vp,hasTouch:!!touch,isMobile:!!touch});
  if(SDK)await ctx.route(/gstatic\.com\/firebasejs\/10\.12\.2\/(.*\.js)/,r=>{const f=r.request().url().split('/').pop();r.fulfill({body:fs.readFileSync(SDK+'/'+f),contentType:'application/javascript'})});
  await ctx.route(/^https:\/\/(firestore|identitytoolkit|securetoken)\.googleapis\.com/,r=>{errs.push(n+' tried real Firebase');r.abort()});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(n+': '+e.message));
  await p.addInitScript(()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};try{localStorage.setItem('geroh-tour-done-v3','1')}catch(_){}});
  await p.goto('http://localhost:8765/'+(hash||''));await p.waitForTimeout(4000);return p};
const join=async(p,f,l,d)=>{if(!(await p.isVisible('#jpanel')))await p.click('#bJoin');await p.waitForTimeout(300);await p.fill('#jFirst',f);await p.fill('#jLast',l);await p.evaluate(d=>{let c=document.getElementById('jCode');if(!c){const l=document.querySelector('#jpanel .jhave');if(l)l.click();c=document.getElementById('jCode')}if(c&&!c.value)c.value='TEST-'+d.toUpperCase().replace(/[^A-Z0-9]+/g,'-')},d);await p.locator('#jpanel .btn.primary').click();await p.waitForTimeout(1800)};
const run=async(p,tag)=>{await p.evaluate(()=>document.getElementById('bHelp').click());await p.waitForTimeout(300);await p.click('#pHelp .tourbtn');
  const titles=[];for(let i=0;i<12;i++){await p.waitForTimeout(1600);if(!(await p.isVisible('#tour')))break;titles.push(await p.textContent('#tourT'));
    const box=await p.locator('#tourCard').boundingBox(),vp=p.viewportSize();if(box.x<0||box.y<0||box.x+box.width>vp.width+1||box.y+box.height>vp.height+1)errs.push(tag+' card off screen at step '+(i+1));
    await p.screenshot({path:'tour-'+tag+'-'+(i+1)+'.png'});await p.click('#tourCard .btn.primary')}
  console.log(tag+' ('+titles.length+' steps):',titles.join(' | '));return titles};
for(const [dev,vp,touch] of [['phone',{width:390,height:844},1],['laptop',{width:1280,height:800},0]]){
  const V=await mk('viewer',vp,'',touch);await run(V,dev+'-viewer');
  const L=await mk('logi',vp,'',touch);await join(L,'Lia','Tan','Logistics');await run(L,dev+'-logistics');
  const K=await mk('kitchen',vp,'',touch);await join(K,'Kit','Ong','Kitchen');await run(K,dev+'-kitchen');
  if(ADMIN){const A=await mk('admin',vp,'#admin='+encodeURIComponent(ADMIN),touch);await join(A,'Marcus','Lim','River Safety');await run(A,dev+'-admin')}}
// a first visit starts the tour by itself; finishing it doesn't start it again
const F=await (async()=>{const ctx=await b.newContext({viewport:{width:1180,height:820}});if(SDK)await ctx.route(/gstatic\.com\/firebasejs\/10\.12\.2\/(.*\.js)/,r=>{const f=r.request().url().split('/').pop();r.fulfill({body:fs.readFileSync(SDK+'/'+f),contentType:'application/javascript'})});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push('first: '+e.message));await p.addInitScript(()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081}});await p.goto('http://localhost:8765/');await p.waitForTimeout(4500);return p})();
console.log('first visit shows tour:',await F.isVisible('#tour'));await F.click('#tourCard .tskip');await F.reload();await F.waitForTimeout(4500);console.log('second visit, no tour:',!(await F.isVisible('#tour')));
console.log('errs',errs);await b.close()})();
