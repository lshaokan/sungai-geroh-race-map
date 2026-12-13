// Lifesavers board: who may change it, live sharing, drag with mouse and finger, tap-to-place, equipment, phone layout.
//   node lifesavers.js "$ADMIN_CODE"     (emulator + http.server running, codes seeded with emu/seed-codes.js, see README)
const {chromium}=require('playwright');
const ADMIN=process.argv[2]||'',LEAD='TEST-LEAD-RIVER-SAFETY';
(async()=>{const b=await chromium.launch();const errs=[];let pass=0,fail=0;
const ok=(name,cond,extra)=>{cond?pass++:fail++;console.log((cond?'PASS ':'FAIL ')+name+(extra!=null?' | '+extra:''))};
const mk=async(n,vp,touch)=>{const ctx=await b.newContext({viewport:vp||{width:1180,height:820},hasTouch:!!touch,isMobile:!!touch});
  await ctx.route(/^https:\/\/(firestore|identitytoolkit|securetoken)\.googleapis\.com/,r=>{errs.push(n+' tried real Firebase');r.abort()});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(n+': '+e.message));
  await p.addInitScript(()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};try{localStorage.setItem('geroh-tour-done-v3','1')}catch(_){};document.addEventListener('DOMContentLoaded',()=>{const st=document.createElement('style');st.textContent='.firebase-emulator-warning{display:none!important}';document.head.appendChild(st)})});
  await p.goto('http://localhost:8765/');await p.waitForTimeout(3500);return p};
const login=async(p,f,l,code)=>{await p.locator('#bMe:visible, #bJoin:visible').first().click();await p.waitForTimeout(300);await p.fill('#jFirst',f);await p.fill('#jLast',l);await p.evaluate(()=>{if(!document.getElementById('jCode')){const l=document.querySelector('#jpanel .jhave');if(l)l.click()}});await p.fill('#jCode',code);await p.locator('#jpanel .btn.primary').click();await p.waitForTimeout(2500);await p.keyboard.press('Escape')};
const openB=async p=>{await p.locator('#bLife').click();await p.waitForTimeout(1200)};
const where=(p,n)=>p.evaluate(n=>{const c=[...document.querySelectorAll('#lsv .lchip')].find(x=>x.dataset.id===n&&!x.dataset.off);if(!c)return null;const d=c.closest('[data-drop]');return d?d.dataset.drop:null},n);
const dragTo=async(p,sel,target)=>{const a=await p.locator(sel).first().boundingBox(),t=await p.locator(target).first().boundingBox();
  await p.mouse.move(a.x+12,a.y+a.height/2);await p.mouse.down();await p.mouse.move(a.x+40,a.y+30,{steps:4});await p.mouse.move(t.x+t.width/2,t.y+t.height/2,{steps:10});await p.mouse.up();await p.waitForTimeout(900)};

// 1 viewer: board opens read-only
const V=await mk('viewer');
ok('button in header',await V.locator('#bLife').isVisible(),await V.textContent('#bLife'));
await openB(V);
ok('viewer sees board',await V.locator('#lsv').isVisible());
ok('viewer sees view-only note',(await V.locator('#lsv .lro').count())===1,await V.locator('#lsv .lro').textContent().catch(()=>''));
ok('23 tribe boxes',(await V.locator('#lsv .tribe').count())===23);
ok('3 positions',(await V.locator('#lsv .pos').count())===3);

// 2 River Safety editor (not a lead): view only, and the database refuses a direct write
const E=await mk('editor');await login(E,'Edd','Woo','TEST-RIVER-SAFETY');await openB(E);
ok('RS editor can edit (14 Dec)',(await E.locator('#lsv .lro').count())===0);
const denied=await E.evaluate(()=>firebase.firestore().collection('lifesavers').doc('d2').set({a:{"Emil Kong":"Athens"}},{merge:true}).then(()=>'saved',e=>e.code));
ok('rules let RS editor save',denied==='saved',denied);
await E.evaluate(()=>firebase.firestore().collection('lifesavers').doc('d2').set({a:{"Emil Kong":firebase.firestore.FieldValue.delete()}},{merge:true}));
// a guest who typed River Safety as their department stays view only
const Gu=await mk('guest');await Gu.locator('#bMe:visible, #bJoin:visible').first().click();await Gu.waitForTimeout(300);await Gu.fill('#jFirst','Gus');await Gu.fill('#jLast','Tee');
await Gu.selectOption('#jDept','River Safety');await Gu.locator('#jpanel .btn.primary').click();await Gu.waitForTimeout(2500);await openB(Gu);
ok('RS guest is view only',(await Gu.locator('#lsv .lro').count())===1);
const denied3=await Gu.evaluate(()=>firebase.firestore().collection('lifesavers').doc('d2').set({a:{"Emil Kong":"Athens"}},{merge:true}).then(()=>'saved',e=>e.code));
ok('rules refuse RS guest',denied3==='permission-denied',denied3);
// someone from another department, same
const K=await mk('kitchen');await login(K,'Kim','Lo','TEST-KITCHEN');
const denied2=await K.evaluate(()=>firebase.firestore().collection('lifesavers').doc('d2').set({a:{"Emil Kong":"Athens"}},{merge:true}).then(()=>'saved',e=>e.code));
ok('rules refuse Kitchen editor',denied2==='permission-denied',denied2);

// 3 River Safety lead edits; admin sees it live
const L=await mk('lead');await login(L,'Luke','Chiang',LEAD);await openB(L);
ok('lead can edit',(await L.locator('#lsv .lro').count())===0);
await L.locator('#lsv [data-day="1"]').click();await L.waitForTimeout(300);
await dragTo(L,'#lsv .lpool .lchip[data-id="Emil Kong"]','#lsv .tribe[data-drop="staff:Athens"]');
ok('mouse drag to Athens',(await where(L,'Emil Kong'))==='staff:Athens');
const A=await mk('admin');await login(A,'Ada','Min',ADMIN);await openB(A);await A.locator('#lsv [data-day="1"]').click();await A.waitForTimeout(1200);
ok('admin sees it live',(await where(A,'Emil Kong'))==='staff:Athens');
// tap to place: tap name, tap Upstream
await A.locator('#lsv .lpool .lchip[data-id="Barnabas Liew"]').click();await A.waitForTimeout(200);
ok('tap shows hint',await A.locator('#lsv .lhint').isVisible(),await A.textContent('#lsv .lhint'));
await A.locator('#lsv .pos[data-drop="staff:pos:up"]').click();await A.waitForTimeout(1200);
ok('tap-to-place on Upstream',(await where(A,'Barnabas Liew'))==='staff:pos:up');
ok('lead sees Upstream live',(await where(L,'Barnabas Liew'))==='staff:pos:up');
// move between tribes, then take off
await dragTo(L,'#lsv .tribe[data-drop="staff:Athens"] .lchip','#lsv .tribe[data-drop="staff:Sparta"]');
ok('move Athens -> Sparta',(await where(L,'Emil Kong'))==='staff:Sparta');
await L.locator('#lsv .tribe[data-drop="staff:Sparta"] .lchip .x').click();await L.waitForTimeout(900);
ok('take off back to free',(await where(L,'Emil Kong'))==='staff:pool');
// camp-level bucket (13 Dec): camp first, tribe later
ok('3 camp buckets',(await L.locator('#lsv .lcamp').count())===3);
await dragTo(L,'#lsv .lpool .lchip[data-id="Emil Kong"]','#lsv .lcamp[data-drop="staff:camp:jr"]');
ok('drag to Juniors camp',(await where(L,'Emil Kong'))==='staff:camp:jr');
ok('admin sees camp live',(await where(A,'Emil Kong'))==='staff:camp:jr');
ok('waiting pill',/1 waiting for a tribe/.test(await L.textContent('#lsv .lsum')));
await dragTo(L,'#lsv .lcamp[data-drop="staff:camp:jr"] .lchip','#lsv .tribe[data-drop="staff:Celts"]');
ok('camp -> Celts',(await where(L,'Emil Kong'))==='staff:Celts');
ok('log says camp',/Juniors camp/.test(await L.textContent('#lsv .llog')));
await L.locator('#lsv .tribe[data-drop="staff:Celts"] .lchip .x').click();await L.waitForTimeout(900);
// away people are greyed and not draggable (Tory Yew is away on Day 2)
ok('away person disabled',await L.locator('#lsv .laway .lchip[data-id="Tory Yew"]').getAttribute("aria-disabled")==="true");
// equipment
await L.locator('#lsv [data-tab="gear"]').click();await L.waitForTimeout(300);
await dragTo(L,'#lsv .ltray .gitem[data-id="TB1"]','#lsv .slot[data-drop="gear:Barnabas Liew"]');
await L.locator('#lsv .ltray .gitem[data-id="K1"]').click();await L.locator('#lsv .slot[data-drop="gear:Barnabas Liew"]').click();await L.waitForTimeout(1200);
const held=await L.$$eval('#lsv .slot[data-drop="gear:Barnabas Liew"] .gitem',x=>x.map(e=>e.dataset.id).join(','));
ok('bag + Klymit given',held==='TB1,K1',held);
ok('9 bags + 2 Klymits exist',(await L.locator('#lsv .gitem').count())===11);
await A.locator('#lsv [data-tab="people"]').click();await A.waitForTimeout(800);
ok('gear icons next to name for admin',(await A.locator('#lsv .lchip[data-id="Barnabas Liew"] .gear > *').count())===2);
// copy yesterday onto Day 3 (Yennie Lee away on Day 3)
await L.locator('#lsv [data-tab="people"]').click();await dragTo(L,'#lsv .lpool .lchip[data-id="Yennie Lee"]','#lsv .tribe[data-drop="staff:Guardian"]');
await L.locator('#lsv [data-day="2"]').click();await L.waitForTimeout(300);await L.locator('#lsv [data-act="copy"]').click();await L.waitForTimeout(1200);
ok('copy yesterday keeps Barnabas',(await where(L,'Barnabas Liew'))==='staff:pos:up');
ok('copy yesterday drops away Yennie',(await where(L,'Yennie Lee'))===null);
const log=await L.$$eval('#lsv .llog li',x=>x.map(e=>e.textContent));ok('change log shows copy',log.some(t=>/copied people from Day 2/.test(t)),log[0]);
// admin log has entries
const al=await A.evaluate(()=>firebase.firestore().collection('log').where('act','==','lifesavers').get().then(s=>s.size,e=>e.code));
ok('admin log has entries',al>=5,al);
// hand-added name appears for others
await L.fill('#lsv [data-el="nn"]','Test Person');await L.locator('#lsv [data-act="add"]').click();await A.waitForTimeout(1500);
ok('added name shared',(await A.locator('#lsv .lchip[data-id="Test Person"]').count())===1);
ok('Escape closes',await (async()=>{await A.keyboard.press('Escape');await A.waitForTimeout(200);return await A.locator('#lsv').isHidden()})());

// 4 phone: finger drag (hold, then drag) and no sideways scroll
const P=await mk('phone',{width:390,height:844},true);await login(P,'Luke','Chiang',LEAD);await openB(P);
await P.locator('#lsv [data-day="1"]').click();await P.waitForTimeout(600);
ok('phone no sideways scroll',await P.evaluate(()=>document.getElementById('lsv').scrollWidth<=innerWidth+1));
await P.evaluate(()=>{const lv=document.getElementById('lsv');lv.scrollTop+=document.querySelector('#lsv .pos[data-drop="staff:pos:down"]').getBoundingClientRect().top-120});await P.waitForTimeout(300);
const fc=P.locator('#lsv .lpool .lchip').first();const fname=await fc.getAttribute('data-id');const c=await fc.boundingBox();const t=await P.locator('#lsv .pos[data-drop="staff:pos:down"]').boundingBox();
const cdp=await P.context().newCDPSession(P);const tp=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
await tp('touchStart',c.x+14,c.y+c.height/2);await P.waitForTimeout(350);
for(let i=1;i<=10;i++){await tp('touchMove',c.x+14+(t.x+60-c.x-14)*i/10,c.y+c.height/2+(t.y+40-c.y-c.height/2)*i/10);await P.waitForTimeout(25)}
await tp('touchEnd');await P.waitForTimeout(1200);
ok('nothing left lifted',(await P.locator('#lsv .lifted').count())===0);
ok('finger drag to Downstream',(await where(P,fname))==='staff:pos:down',fname+' '+await where(P,fname));
// phone drawer: pull up, tap to close
const dh=()=>P.evaluate(()=>Math.round(document.querySelector('#lsv .ltray').getBoundingClientRect().height));
const h0=await dh();const gb0=await P.locator('#lsv .lgrip').boundingBox();
const pc=await P.context().newCDPSession(P);const ptp=(type,x,y)=>pc.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
await ptp('touchStart',195,gb0.y+20);for(let i=1;i<=8;i++){await ptp('touchMove',195,gb0.y+20-40*i);await P.waitForTimeout(16)}await ptp('touchEnd');await P.waitForTimeout(500);
const h1=await dh();ok('drawer pulls up and settles tall',h1>h0+150,h0+' -> '+h1);
await P.locator('#lsv .lgrip').tap();await P.waitForTimeout(500);const h2=await dh();ok('tap handle closes drawer',h2<70,String(h2));
await P.locator('#lsv .lgrip').tap();await P.waitForTimeout(500);ok('tap handle opens to half',Math.abs((await dh())-Math.round(844*0.42))<4,String(await dh()));
// phone taps (real touch taps): viewer gets a message, lead places by tap-tap
const PV=await mk('phone-viewer',{width:390,height:844},true);await openB(PV);
await PV.locator('#lsv .lpool .lchip').first().tap();await PV.waitForTimeout(300);
ok('phone viewer tap says why',await PV.locator('#lsv .lhint').isVisible(),await PV.locator('#lsv .lhint').textContent());
const tn=await P.locator('#lsv .lpool .lchip').first().getAttribute('data-id');
await P.locator('#lsv .lpool .lchip').first().tap();await P.waitForTimeout(300);
await P.evaluate(()=>{const lv=document.getElementById('lsv');lv.scrollTop+=document.querySelector('#lsv .tribe[data-drop="staff:Aizu"]').getBoundingClientRect().top-150});await P.waitForTimeout(300);
await P.locator('#lsv .tribe[data-drop="staff:Aizu"]').tap();await P.waitForTimeout(1200);
ok('phone tap-tap places on Aizu',(await where(P,tn))==='staff:Aizu',tn+' '+await where(P,tn));
// 5 iPad portrait: finger drags straight away, no hold
const I=await mk('ipad',{width:820,height:1180},true);await login(I,'Luke','Chiang',LEAD);await openB(I);
await I.locator('#lsv [data-day="2"]').click();await I.waitForTimeout(600);
const ic=I.locator('#lsv .lpool .lchip').first();const iname=await ic.getAttribute('data-id');const ib=await ic.boundingBox();const it=await I.locator('#lsv .tribe[data-drop="staff:Celts"]').boundingBox();
const icdp=await I.context().newCDPSession(I);const itp=(type,x,y)=>icdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
await itp('touchStart',ib.x+14,ib.y+ib.height/2);
for(let i=1;i<=12;i++){await itp('touchMove',ib.x+14+(it.x+60-ib.x-14)*i/12,ib.y+ib.height/2+(it.y+50-ib.y-ib.height/2)*i/12);await I.waitForTimeout(16)}
await itp('touchEnd');await I.waitForTimeout(1200);
ok('iPad finger drag, no hold',(await where(I,iname))==='staff:Celts',iname+' '+await where(I,iname));
await I.locator('#lsv [data-tab="gear"]').click();await I.waitForTimeout(400);
const gb=await I.locator('#lsv .ltray .gitem').first().boundingBox();const gid=await I.locator('#lsv .ltray .gitem').first().getAttribute('data-id');const sb=await I.locator('#lsv .slot').first().boundingBox();const sname=(await I.locator('#lsv .slot').first().getAttribute('data-drop')).slice(5);
await itp('touchStart',gb.x+20,gb.y+20);for(let i=1;i<=12;i++){await itp('touchMove',gb.x+20+(sb.x+40-gb.x-20)*i/12,gb.y+20+(sb.y+25-gb.y-20)*i/12);await I.waitForTimeout(16)}await itp('touchEnd');await I.waitForTimeout(1200);
ok('iPad finger drag of a throw bag',(await I.$$eval('#lsv .slot .gitem',x=>x.map(e=>e.dataset.id))).includes(gid),gid+' -> '+sname);
await P.screenshot({path:'lsv-phone.png'});await L.screenshot({path:'lsv-ipad.png'});
console.log(errs.length?'ERRORS '+errs.join(' | '):'no page errors');
console.log(pass+'/'+(pass+fail)+' passed');await b.close();process.exit(fail||errs.length?1:0)})();
