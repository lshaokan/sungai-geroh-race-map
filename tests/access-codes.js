// Access codes: logging in with a group code, comments-only guests, lead codes, and the admin Codes tab
// (make, pause, turn on, delete a code; remove a person). Needs the emulator with seeded codes (node emu/seed-codes.js).
//   node access-codes.js "$ADMIN_CODE"
const {chromium}=require('playwright');
const ADMIN=process.argv[2]||'';
const init=()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};try{localStorage.setItem('geroh-tour-done-v3','1')}catch(_){}};
const hint=p=>p.evaluate(()=>{const h=document.getElementById('hint');return h.classList.contains('fade')?'':h.innerText});
const res=[];const check=(n,ok,extra)=>{res.push(!!ok);console.log((ok?'PASS ':'FAIL ')+n+(extra!=null?'  ('+extra+')':''))};
(async()=>{const b=await chromium.launch();const errs=[];
const mk=async(n,hash,vp)=>{const p=await (await b.newContext({viewport:vp||{width:1280,height:800}})).newPage();p.on('pageerror',e=>errs.push(n+': '+e.message));p.on('dialog',d=>d.accept());await p.addInitScript(init);await p.goto('http://localhost:8765/'+(hash||''));await p.waitForTimeout(3800);return p};
const login=async(p,f,l,code)=>{await p.fill('#jFirst',f);await p.fill('#jLast',l);if(code!=null){await p.evaluate(()=>{if(!document.getElementById('jCode')){const l=document.querySelector('#jpanel .jhave');if(l)l.click()}});await p.fill('#jCode',code)}await p.locator('#jpanel .btn.primary').click();await p.waitForTimeout(2500)};
const tabs=p=>p.$$eval('.tab',x=>x.filter(e=>e.offsetParent).map(e=>e.textContent.trim()));
// 1. the login sheet asks for a code, not a department
const A=await mk('A');await A.locator('#bMe:visible, #bJoin:visible').first().click();await A.waitForTimeout(300);
check('normal login asks for name and department, no code box',await A.$('#jDept')&&!(await A.$('#jCode')));await A.locator('#jpanel .jhave').click();await A.waitForTimeout(200);check('"I have an access code" shows the code box',await A.$('#jCode')&&!(await A.$('#jDept')));
await login(A,'Ann','Act','WRONG-CODE');check('wrong code is refused',/isn't right/.test(await A.textContent('#jpanel .xmsg')),await A.textContent('#jpanel .xmsg'));
await A.evaluate(()=>{if(!document.getElementById('jCode')){const l=document.querySelector('#jpanel .jhave');if(l)l.click()}});await A.fill('#jCode','test-activities');await A.locator('#jpanel .btn.primary').click();await A.waitForTimeout(2500);
check('Activities code logs in (typed in small letters)',await A.$eval('#jmodal',m=>m.hidden),await hint(A));
check('Activities sees only its tabs',(await tabs(A)).join('|')==='Activities|Waypoints|Draw',(await tabs(A)).join('|'));
await A.keyboard.press('Escape');
await A.locator('.tab',{hasText:'Activities'}).click();await A.locator('#tk-flag').click();await A.mouse.click(700,420);await A.waitForTimeout(800);
const flag=await A.evaluate(()=>{const e=document.querySelector('#gItems .item.sel');return e&&e.getAttribute('data-id')});check('Activities places a flag',!!flag);await A.keyboard.press('Escape');
// 2. no code: comments only
const G=await mk('G');await G.locator('#bMe:visible, #bJoin:visible').first().click();await G.waitForTimeout(300);
check('guest form has a department list and no code box',await G.$('#jDept')&&!(await G.$('#jCode')));
await G.fill('#jFirst','Gus');await G.fill('#jLast','Guest');await G.selectOption('#jDept','Kitchen');await G.locator('#jpanel .btn.primary').click();await G.waitForTimeout(2500);
check('guest is logged in',await G.$eval('#jmodal',m=>m.hidden),await G.textContent('#bMe'));
check('guest button says comments',/comments/.test(await G.textContent('#bMe')),await G.textContent('#bMe'));
check('guest sees no tabs to place things',(await tabs(G)).length===0,(await tabs(G)).join('|'));
// 3. a lead code: changes anything Logistics put down
const C=await mk('C');await C.locator('#bMe:visible, #bJoin:visible').first().click();await login(C,'Cara','Ng','TEST-LOGISTICS');await C.keyboard.press('Escape');
await C.locator('.tab',{hasText:'Logistics'}).click();await C.locator('#tk-truck').click();await C.mouse.click(760,460);await C.waitForTimeout(800);
const lorry=await C.evaluate(()=>document.querySelector('#gItems .item.sel').getAttribute('data-id'));await C.keyboard.press('Escape');
const L=await mk('L');await L.locator('#bMe:visible, #bJoin:visible').first().click();await login(L,'Lee','Lim','TEST-LEAD-LOGISTICS');
check('lead code logs in as lead',/lead/.test(await L.textContent('#bMe')),await L.textContent('#bMe'));await L.keyboard.press('Escape');await L.waitForTimeout(500);
const x0=await L.evaluate(id=>Math.round(document.querySelector('#gItems .item[data-id="'+id+'"]').getBoundingClientRect().x),lorry);
const bb=await L.locator('#gItems .item[data-id="'+lorry+'"]').boundingBox();await L.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await L.mouse.down();await L.mouse.move(bb.x+120,bb.y+40,{steps:8});await L.mouse.up();await L.waitForTimeout(1500);
check('lead moves Cara\'s lorry (seen by Cara too)',await C.evaluate(id=>Math.round(document.querySelector('#gItems .item[data-id="'+id+'"]').getBoundingClientRect().x),lorry)!==x0);
// 4. admin: Codes tab
const D=await mk('D','#admin='+encodeURIComponent(ADMIN));await login(D,'Marcus','Lim');
check('emergency admin code logs in',/admin/.test(await D.textContent('#bMe')),await D.textContent('#bMe'));
await D.evaluate(()=>document.querySelector('#jmodal').hidden=true);await D.locator('#bMe:visible, #bJoin:visible').first().click();await D.waitForTimeout(300);await D.locator('#jpanel .acts .btn.primary').click();await D.waitForTimeout(2500);
await D.locator('.atabs button',{hasText:'Codes'}).click();await D.waitForTimeout(300);
const codes=await D.$$eval('.cdrow .cdcode',x=>x.map(e=>e.textContent));check('Codes tab lists the codes',codes.includes('TEST-ACTIVITIES'),codes.length+' codes');
await D.locator('#apanel .btn.primary',{hasText:'New code'}).click();await D.waitForTimeout(200);
const sel=D.locator('.cdform select').first();await sel.selectOption('River Safety');const rsTicks=await D.$$eval('.cdfams input',x=>x.map(e=>e.checked));check('new River Safety code starts with River safety kit + Hazards + Points ticked',JSON.stringify(rsTicks)==='[false,true,false,true,false,true]',JSON.stringify(rsTicks));
await sel.selectOption('H&S');
const ticks=await D.$$eval('.cdfams input',x=>x.map(e=>e.checked));check('new H&S code starts with Safety + Points ticked',JSON.stringify(ticks)==='[false,false,true,false,false,true]',JSON.stringify(ticks));
await D.fill('.cdform input[type=text]','Health and safety');const newCode=await D.inputValue('.cdform .jcode');
await D.locator('.cdform .btn.primary').click();await D.waitForTimeout(1500);
check('admin makes a code',(await D.$$eval('.cdrow .cdcode',x=>x.map(e=>e.textContent))).includes(newCode),newCode);
const H=await mk('H','#join='+encodeURIComponent(newCode),{width:390,height:844});
check('invite link fills in the code',(await H.inputValue('#jCode'))===newCode);
await login(H,'Hana','Ho');check('new code logs in on a phone',/H&S/.test(await hint(H)),await hint(H));
// pause the Activities code: Ann drops to comments only, then back
const row=D.locator('.cdrow',{has:D.locator('.cdcode',{hasText:/^TEST-ACTIVITIES$/})});
await row.locator('button',{hasText:'Pause'}).click();await D.waitForTimeout(2500);
check('pausing a code drops its people to comments only',/comments/.test(await A.textContent('#bMe'))&&(await tabs(A)).length===0,await hint(A));
await row.locator('button',{hasText:'Turn on'}).click();await D.waitForTimeout(2500);
check('turning it back on lets them edit again',!/comments/.test(await A.textContent('#bMe'))&&(await tabs(A)).length>0,await hint(A));
// a paused code can't be used to log in
await D.locator('.cdrow',{has:D.locator('.cdcode',{hasText:newCode})}).locator('button',{hasText:'Pause'}).click();await D.waitForTimeout(1200);
const P=await mk('P');await P.locator('#bMe:visible, #bJoin:visible').first().click();await login(P,'Pia','Po',newCode);check('paused code is refused at login',/paused/.test(await P.textContent('#jpanel .xmsg')),await P.textContent('#jpanel .xmsg'));
// delete a code
await D.locator('.cdrow',{has:D.locator('.cdcode',{hasText:newCode})}).locator('button',{hasText:'Delete'}).click();await D.waitForTimeout(1500);
check('admin deletes a code',!(await D.$$eval('.cdrow .cdcode',x=>x.map(e=>e.textContent))).includes(newCode));
// remove a person
await D.locator('.atabs button',{hasText:'People'}).click();await D.waitForTimeout(300);
const pr=D.locator('#apanel tr',{hasText:'Cara Ng'});await pr.locator('button',{hasText:'Remove'}).click();await D.waitForTimeout(2500);
check('removed person is gone from People',!(await D.locator('#apanel tr',{hasText:'Cara Ng'}).count()));
await C.reload();await C.waitForTimeout(3800);check('removed person is back to view only',/Log in/.test(await C.textContent('#bMe')),await C.textContent('#bMe'));
// old logins without a code become comments only
console.log('errs',errs);console.log(`\n${res.filter(Boolean).length}/${res.length} passed`);await b.close()})();
