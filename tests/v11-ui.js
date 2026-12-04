// v1.1 layout: viewers see no dock and one Log in button; team tabs filter icons (hazards always show);
// sections fold away; header holds only River mode, account and the menu. Local emulator only.
const {chromium}=require('playwright');const fs=require('fs');const SDK=process.env.FIREBASE_SDK_DIR||'';
(async()=>{const b=await chromium.launch();const errs=[];
const mk=async(n,vp)=>{const ctx=await b.newContext({viewport:vp||{width:1180,height:820}});
  if(SDK)await ctx.route(/gstatic\.com\/firebasejs\/10\.12\.2\/(.*\.js)/,r=>{const f=r.request().url().split('/').pop();r.fulfill({body:fs.readFileSync(SDK+'/'+f),contentType:'application/javascript'})});
  await ctx.route(/^https:\/\/(firestore|identitytoolkit|securetoken)\.googleapis\.com/,r=>{errs.push(n+' tried real Firebase');r.abort()});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(n+': '+e.message));
  await p.addInitScript(()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};try{localStorage.setItem('geroh-tour-done-v3','1')}catch(_){}});
  await p.goto('http://localhost:8765/');await p.waitForTimeout(4000);return p};
const join=async(p,f,l,d)=>{await p.fill('#jFirst',f);await p.fill('#jLast',l);await p.evaluate(d=>{let c=document.getElementById('jCode');if(!c){const l=document.querySelector('#jpanel .jhave');if(l)l.click();c=document.getElementById('jCode')}if(c&&!c.value)c.value='TEST-'+d.toUpperCase().replace(/[^A-Z0-9]+/g,'-')},d);await p.locator('#jpanel .btn.primary').click();await p.waitForTimeout(1800)};
const vis=(p,s)=>p.isVisible(s);
const V=await mk('viewer',{width:390,height:844});
console.log('1 viewer: dock',await vis(V,'#dock'),'| log in button',await vis(V,'#bJoin'),'| header Layers',await vis(V,'#bLayers'),'| bin',await vis(V,'#bClear'));
console.log('2 sections folded:',!(await vis(V,'#rtrack')),'| team tabs:',await V.locator('.tm').allTextContents());
await V.click('#bSecs');await V.waitForTimeout(300);console.log('3 sections open:',await vis(V,'#rtrack'));
await V.click('#bJoin');await V.waitForTimeout(400);console.log('4 log in sheet:',await vis(V,'#jpanel'));
await join(V,'Pat','Lee','Activities');console.log('5 after log in: dock',await vis(V,'#dock'),'| log in button',await vis(V,'#bJoin'),'| tabs',await V.locator('#tabs .tab').allTextContents());
// an editor places a lorry (Logistics) and a strainer (H&S hazard)
const L=await mk('logi');await L.click('#bJoin');await join(L,'Lia','Tan','Logistics');
const H=await mk('hs');await H.click('#bJoin');await join(H,'Hana','Ali','H&S');
async function place(p,tab,id,x,y){await p.locator('#tabs .tab',{hasText:tab}).click();const t=p.locator('#tk-'+id);const bb=await t.boundingBox();
  await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await p.mouse.down();await p.mouse.move(x,y,{steps:8});await p.mouse.up();await p.waitForTimeout(900)}
await place(L,'Logistics','truck',600,420);await place(H,'Hazards','strainer',700,380);await V.waitForTimeout(1500);
const n=p=>p.evaluate(()=>document.querySelectorAll('#gItems .item, #gItems .cluster').length);
console.log('6 viewer sees icons:',await n(V));
await V.locator('.tm',{hasText:'Activities'}).click();await V.waitForTimeout(400);
const types=p=>p.evaluate(()=>[...document.querySelectorAll('#gItems .item')].map(g=>g.getAttribute('class')));
console.log('7 Activities tab shows:',await types(V));
await V.locator('.tm',{hasText:'Logistics'}).click();await V.waitForTimeout(400);console.log('8 Logistics tab shows:',await types(V));
await V.locator('.tm',{hasText:'All'}).click();await V.waitForTimeout(400);console.log('9 All shows:',await n(V));
await V.click('#bMenu');await V.waitForTimeout(300);console.log('10 menu rows:',await V.locator('#mpanel .mrow b').allTextContents());
await V.evaluate(()=>{document.getElementById('mmodal').hidden=true});await V.click('#bFold');await V.waitForTimeout(300);console.log('11 top row folded:',!(await vis(V,'#teams')),'| label',await V.textContent('#bFold span'));
console.log('errs',errs);await b.close()})();
