/* Schedule board + Up next strip. No database needed: the Google Sheet is replaced by tests/fixtures/schedule.csv
   and the clock is set with window.__schedNow (Malaysia time). Run from tests/ with the web server on :8765. */
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const CSV=fs.readFileSync(path.join(__dirname,'fixtures/schedule.csv'),'utf8');
let pass=0,fail=0;function ok(c,m){if(c){pass++;console.log('ok   '+m)}else{fail++;console.log('FAIL '+m)}}
async function page(b,when,opt={}){const p=await b.newPage({viewport:opt.vp||{width:390,height:844},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(/docs\.google\.com/,r=>opt.offline?r.abort():r.fulfill({status:200,contentType:'text/csv',body:CSV,headers:{'access-control-allow-origin':'*'}}));
  await p.addInitScript(([w,c])=>{window.__schedNow=()=>Date.parse(w);try{localStorage.setItem('geroh-tour-done-v3','1');if(c)localStorage.setItem('kestrel-sched',c)}catch(_){}},[when,opt.cache||null]);
  await p.goto('http://127.0.0.1:8765/'+(opt.hash||''));await p.waitForTimeout(2800);
  if(!opt.hash)await p.evaluate(()=>{const g=document.querySelector('#home [data-go=map]');if(g&&!document.getElementById('home').hidden)g.click()});await p.waitForTimeout(400);p.errs=errs;return p}
(async()=>{const b=await chromium.launch();
  /* before camp: the next thing is the first lorry */
  let p=await page(b,'2026-12-07T22:40:00+08:00');
  let t=await p.textContent('#upnext');ok(/Loading · X3 lorry/.test(t)&&/2 days 20 h/.test(t),'7 Dec: Up next = Thu 10 Dec loading, in 2 days 20 h ('+t.trim()+')');
  await p.click('#upnext');ok(await p.isVisible('#sch'),'tapping Up next opens the Schedule');
  ok(/Clear debris/.test(await p.textContent('.sccard.river')),'next on the river = Sat 12 Clear debris (staff prep)');
  ok((await p.$$eval('.scday i',x=>x.length))===0,'no day marked Today before the trip');
  ok(/Live from/.test(await p.textContent('.scst')),'status says live');
  const cache=await p.evaluate(()=>localStorage.getItem('kestrel-sched'));ok(cache&&JSON.parse(cache).days.length===6,'sheet parsed into 6 camp days and saved on the device');
  ok((await p.$$('[data-tab=load]')).length===0,'no Lorries tab any more');
  /* Camp schedule / River Safety switch */
  await p.click('.scday[data-d="0"]');
  await p.click('[data-face=rs]');await p.waitForTimeout(80);
  ok(await p.evaluate(()=>document.querySelector('#sch .scstage').classList.contains('moving')),'River Safety slides in over the camp schedule (animating)');
  await p.waitForTimeout(900);
  ok(await p.isVisible('.scpane.rs')&&await p.isHidden('.scpane.camp'),'after the slide only the River Safety plan shows');
  t=await p.textContent('.scpane.rs');ok(/13 pax/.test(t)&&/Source for tubes/.test(t)&&/Brittany, Janice, Isaac/.test(t),'Sat 12: River Safety plan with the tube-sourcing side group');
  ok((await p.$$('.rspg.O i')).length===13,'Sat 12: 13 River Safety overnight');
  await p.click('.scday[data-d="3"]');await p.click('[data-camp=jy]');
  t=await p.textContent('.scpane.rs');ok(/JuYo Lower River Race/.test(t)&&!/Edge Geruntum River Race/.test(t),'Tue 15 JuYo: River Safety at Murni only, no Edge rows');
  const slots=await p.$$eval('.scpane.rs .rsr .sct b',x=>x.map(e=>e.textContent));
  await p.click('[data-camp=ed]');t=await p.textContent('.scpane.rs');ok(/Edge Geruntum River Race/.test(t)&&!/JuYo Lower River Race/.test(t),'Tue 15 Edge: River Safety at Nomad only');
  ok(/Free/.test(t),'slots with nothing for River Safety say Free');
  await p.evaluate(()=>{});
  const sd=await p.$$eval('.scpane.rs .rsr',r=>({same:r.filter(x=>x.classList.contains('same')).map(x=>x.querySelector('.rsi b').textContent),diff:r.filter(x=>x.classList.contains('diff')).length}));
  const nf=await p.$$eval('.scpane.rs .rsr:not(.free)',x=>x.length);ok(sd.diff>0&&sd.same.length+sd.diff===nf,'same as campers = blue with the camp wording, different = yellow ('+sd.same.length+' blue, '+sd.diff+' yellow)');
  const cs=await p.$$eval('.scpane.rs .rscamp',x=>x.map(e=>e.textContent));ok(cs.length>5&&cs.every(c=>c.split(' ').length<=3),'each slot shows the camp activity faintly, at most 3 words ('+cs.slice(0,6).join(' / ')+')');
  await p.click('[data-face=camp]');await p.waitForTimeout(800);const campT=await p.$$eval('.scpane.camp .scrow .sct b',x=>x.map(e=>e.textContent));
  await p.click('[data-face=rs]');await p.waitForTimeout(900);const rsT=await p.$$eval('.scpane.rs .rsr .sct b',x=>x.map(e=>e.textContent));
  ok(campT.length>5&&campT.join()===rsT.join(),'River Safety slots line up exactly with the camp schedule ('+rsT.length+' slots)');
  await p.click('[data-camp=jy]');
  const heads=[];for(let i=0;i<8;i++){await p.click('.scday[data-d="'+i+'"]');heads.push(await p.$eval('.rsppl',e=>e.querySelectorAll('.rspg i').length))}
  ok(heads.join(',')==='13,18,18,20,19,16,15,16','headcount per day matches the roster ('+heads.join(',')+')');
  ok(/Sun 20 Dec/.test(await p.textContent('.scpane.rs'))&&(await p.$$eval('.rsppl:last-child .rspg i',x=>x.length))===17,'Sat 19 also lists the 17 loading / unloading on Sun 20');
  ok(await p.evaluate(()=>localStorage.getItem('kestrel-sched-face'))==='rs','remembers the River Safety side');
  await p.click('[data-face=camp]');await p.waitForTimeout(800);
  ok(await p.isVisible('.scpane.camp')&&await p.isHidden('.scpane.rs')&&(await p.$$('[data-camp]')).length===2,'back to the camp schedule (JuYo / Edge)');
  await p.click('.scclose');ok(!(await p.isVisible('#sch')),'back button closes');
  ok(p.errs.length===0,'no page errors '+p.errs.join('|'));await p.close();
  /* during a race: Now, highlighted row, both camps */
  p=await page(b,'2026-12-16T14:10:00+08:00',{hash:'#schedule'});
  ok(await p.isVisible('#sch'),'#schedule in the link opens the board');
  t=await p.textContent('#upnext');ok(/Now/.test(t)&&/Middle Geroh Race/.test(t)&&/4:30 PM/.test(t),'Wed 16, 2:10 PM: strip shows Now, Middle Geroh Race until 4:30 PM');
  ok(/Wed 16/.test(await p.textContent('.scday[aria-pressed=true]'))&&/Today/.test(await p.textContent('.scday[aria-pressed=true]')),'opens on today (Day 3, Wed 16)');
  let now=await p.textContent('.scrow.now');ok(/Middle Geroh Race/.test(now)&&/River/.test(now),'JuYo: the race row is marked Now and River');
  const merged=await p.$$eval('.scpane.camp .scrow',r=>r.filter(x=>/Middle Geroh Race/.test(x.textContent)).length);ok(merged===1,'half-hour rows of the same activity are joined into one block');
  await p.click('.scrow.now');const more=await p.textContent('.scrow.now .scx');ok(/game to eat snack/.test(more)&&!/@/.test(more),'tap a row for details; email addresses are stripped');
  await p.click('[data-camp=ed]');ok(/Geruntum River Race/.test(await p.textContent('.scrow.now')),'Edge tab shows the Edge plan (Geruntum race now)');
  ok(await p.evaluate(()=>localStorage.getItem('kestrel-sched-camp'))==='ed','remembers JuYo / Edge');
  ok(p.errs.length===0,'no page errors '+p.errs.join('|'));await p.close();
  /* no signal: falls back to the saved copy */
  p=await page(b,'2026-12-16T09:00:00+08:00',{offline:true,cache:cache});
  t=await p.textContent('#upnext');ok(/Middle Geroh Race/.test(t)&&/4 h 30 min/.test(t),'offline: Up next still works from the saved copy ('+t.trim()+')');
  await p.click('#upnext');ok(/No connection/.test(await p.textContent('.scst')),'offline: status says it is the saved copy');
  await p.close();
  /* laptop: strip sits inside the header plate */
  p=await page(b,'2026-12-16T14:10:00+08:00',{vp:{width:1440,height:900}});
  const r=await p.evaluate(()=>{const a=document.querySelector('.tl').getBoundingClientRect(),u=document.getElementById('upnext').getBoundingClientRect();return u.top>=a.top&&u.bottom<=a.bottom+1&&u.left>=a.left-1&&u.right<=a.right+1});
  ok(r,'laptop: Up next sits inside the header plate');await p.close();
  /* after the trip: no strip */
  p=await page(b,'2026-12-21T09:00:00+08:00');ok(await p.isHidden('#upnext'),'after Sun 20 Dec the strip hides');await p.close();
  console.log(pass+'/'+(pass+fail)+' passed');await b.close();process.exit(fail?1:0)})();
