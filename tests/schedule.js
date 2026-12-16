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
  {const c=await p.$$eval('.scup .sccard',x=>x.map(e=>e.textContent));ok(c.length===2&&/Next for River Safety/.test(c[0])&&/Clear Strainers/i.test(c[0])&&/Next for the campers/.test(c[1])&&!/lorry/i.test(c.join('')),'top boxes: next for River Safety (Sat 12 Team 2: Clear Strainers) + next for the campers, no lorry box ('+c.join(' / ')+')')}
  ok((await p.$$eval('.scday i',x=>x.length))===0,'no day marked Today before the trip');
  ok(/Live from/.test(await p.textContent('.scst')),'status says live');
  const cache=await p.evaluate(()=>localStorage.getItem('kestrel-sched'));ok(cache&&JSON.parse(cache).days.length===6,'sheet parsed into 6 camp days and saved on the device');
  ok((await p.$$('[data-tab=load]')).length===0,'no Lorries tab any more');
  /* Camp schedule / River Safety switch: a flip card, River Safety on the back, slot for slot */
  await p.click('.scday[data-d="0"]');
  const legSeen=()=>p.evaluate(()=>{const l=document.querySelector('#sch .rsleg');if(!l)return null;const r=l.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {seen:!!(e&&l.contains(e)),h:r.height,t:l.textContent,fs:parseFloat(getComputedStyle(l).fontSize),out:r.right>innerWidth+1}});
  {const g=await legSeen();ok(g&&!g.seen,'colour key is hidden on the camp side')}
  await p.click('[data-face=rs]');await p.waitForTimeout(150);
  await p.waitForTimeout(900);{const g=await legSeen();ok(g&&g.seen&&/Same as campers/.test(g.t)&&/Different/.test(g.t)&&/Free/.test(g.t)&&g.fs<=11&&g.h<18&&!g.out,'River Safety side: small colour key (blue same, yellow different, grey Free; '+g.fs+' px, one line)')}
  const casc=await p.evaluate(()=>{const c=[...document.querySelectorAll('#sch .scfc')];return {n:c.length,fl:c.every(x=>x.classList.contains('fl')),d:c.map(x=>parseInt(x.style.getPropertyValue('--d'))),mid:getComputedStyle(c[c.length-1].lastElementChild).transform}});
  ok(casc.n>3&&casc.fl&&casc.d.every((v,i)=>i===0||v>casc.d[i-1])&&casc.d[casc.d.length-1]<=600,'cascade flip: every slot flips on its own, one after another top to bottom (last starts at '+casc.d[casc.d.length-1]+' ms)');
  await p.waitForTimeout(800);
  t=await p.$$eval('.scfc>:last-child',x=>x.map(e=>e.textContent).join('|'));ok(!/Source for tubes/i.test(t)&&/Geruntum \+ Training \(13\)/.test(t)&&/Team 1/.test(t)&&/Team 2/.test(t)&&/Team 3/.test(t)&&/Clear Strainers/.test(t),'Sat 12: Luke\'s arrival plan (Teams 1 to 3), then everyone to Geruntum (13)');
  ok((await p.$$('#sch .rsx')).length===0,'Sat 12 (prep day): no river stripes');
  ok(!/overnight|Who’s here|Meals \(RSVP\)/.test(t)&&(await p.$$('.rsppl,.rshd')).length===0,'no attendance strip at the top or bottom');
  await p.click('.scday[data-d="3"]');await p.click('[data-camp=jy]');
  t=await p.$$eval('.scfc>:last-child',x=>x.map(e=>e.textContent).join('|'));ok(/Lower River Race/.test(t)&&!/Edge Geruntum River Race/.test(t),'Tue 15 JuYo: River Safety at Murni only, no Edge rows');
  await p.click('[data-camp=ed]');t=await p.$$eval('.scfc>:last-child',x=>x.map(e=>e.textContent).join('|'));ok(/Geruntum River Race/.test(t)&&!/JuYo Lower River Race/.test(t),'Tue 15 Edge: River Safety at Nomad only');
  ok(/Free/.test(t),'slots with nothing for River Safety say Free');
  const sd=await p.$$eval('.scfc>.rsr',r=>({same:r.filter(x=>x.classList.contains('same')).length,diff:r.filter(x=>x.classList.contains('diff')).length}));
  const nf=await p.$$eval('.scfc>.rsr:not(.free)',x=>x.length);ok(sd.diff>0&&sd.same+sd.diff===nf,'same as campers = blue, different = yellow ('+sd.same+' blue, '+sd.diff+' yellow)');
  {const mv=await p.evaluate(()=>{const S=window.__sched;if(!S)return null;return [S.sameAs([570,630,'n','Travel to Razila (10)'],[570,600,'🚚 Lorry leaves 9:45 AM','']),S.sameAs([1320,1350,'b','Travel to Nomad (19)'],[1320,1350,'Bus back to Nomad','']),!S.sameAs([570,630,'n','Travel to Razila (10)'],[570,600,'Sports with a twist','']),S.sameAs([840,990,'n','Egg Race / Geruntum River Race (10)'],[840,870,'Egg Race 🥚','']),S.sameAs([840,990,'n','Egg Race / Geruntum River Race (10)'],[840,870,'Geruntum River Race🛟','']),S.isRiver([840,870,'Egg Race 🥚'])]});
   ok(mv&&mv.every(Boolean),'same thing under another name is blue: travel = lorry / bus, Egg Race = Geruntum River Race (and counts as river)')}
  const cs=await p.$$eval('.scfc>.rsr .rscamp',x=>x.map(e=>e.textContent));ok(cs.length>3&&cs.every(c=>c.split(' ').length<=3),'yellow slots show the camp activity faintly, at most 3 words ('+cs.slice(0,5).join(' / ')+')');
  ok(/Egg Race \/ Geruntum River Race \(10\)/.test(t)&&/Kuala Razila to Geruntum/.test(t),"Tue 15 Edge: the race shows both names (Egg Race / Geruntum River Race)");
  {let ft=[];for(const [d,k] of [[3,'ed'],[3,'jy'],[4,'jy'],[4,'ed'],[5,'jy'],[5,'ed'],[6,'jy'],[6,'ed'],[7,'jy'],[7,'ed']]){await p.click('.scday[data-d="'+d+'"]');await p.click('[data-camp='+k+']');ft=ft.concat(await p.$$eval('.scfc>.rsr.free',r=>r.map(x=>x.textContent)))}
   await p.click('.scday[data-d="3"]');await p.click('[data-camp=ed]');ok(ft.some(x=>/Free Time/.test(x)&&/Receive tasking from Luke \/ other departments/.test(x)),'free while campers are busy: Free time, receive tasking from Luke / other departments')}
  {const st=await p.$$eval('#sch .scfc:not(.hd)',c=>c.map(x=>[!!x.firstElementChild.classList.contains('riv'),!!x.lastElementChild.classList.contains('cr'),!!x.lastElementChild.querySelector('.rsx'),!!x.firstElementChild.querySelector('.rsx')]));
   ok(st.some(x=>x[1])&&st.every(x=>x[0]===x[1]&&x[1]===x[2]&&x[2]===x[3])&&await p.evaluate(()=>{const r=document.querySelector('#sch .rsr .rsx');if(!r)return false;const b=r.getBoundingClientRect(),q=r.closest('.scrow').getBoundingClientRect();return Math.abs(b.top-q.top)<1&&Math.abs(b.right-q.right)<1&&b.height<=47}),'two diagonal stripes across the top-right corner, on both sides, exactly on the slots where campers are in the river ('+st.filter(x=>x[1]).length+')')}
  await p.click('.scday[data-d="5"]');await p.click('[data-camp=jy]');
  {const tg=await p.$$eval('.scfc>.rsr .rsi',r=>r.filter(x=>{const g=x.querySelector('.rsp.n');return g&&g.textContent==='Edge'}).map(x=>x.querySelector('b').textContent));
   ok(tg.length>0&&tg.every(x=>!/^Edge /.test(x)),'Thu 17 JuYo: River Safety busy at the Edge camp shows the item with an Edge tag ('+tg.join(' / ')+')')}
  await p.click('.scday[data-d="4"]');await p.click('[data-camp=ed]');  const nn0=await p.evaluate(()=>document.querySelectorAll('#sch .rsi.nest').length);{const nn=await p.evaluate(()=>({arrow:/↳/.test(document.querySelector('#sch .sccards').textContent),nest:document.querySelectorAll('#sch .rsi.nest').length}));ok(!nn.arrow&&nn0>0,'no ↳ repeat rows; items during a longer one are indented ('+nn0+' on Wed 16 Edge)')}
  await p.click('.scday[data-d="5"]');await p.click('[data-camp=jy]');
  t=await p.$$eval('.scfc>:last-child',x=>x.map(e=>e.textContent).join('|'));ok(/River Safety Team (Breakfast|Lunch|Dinner) \(\d+\)/.test(t)&&!/pax @/.test(t)&&!/Briefing/.test(t),'meals read River Safety team … (headcount), no 7:15 briefing on Thu 17');
  await p.click('.scday[data-d="3"]');await p.click('[data-camp=ed]');
  for(const [d,k] of [[3,'ed'],[4,'jy'],[5,'ed'],[0,'jy']]){await p.click('.scday[data-d="'+d+'"]');await p.click('[data-camp='+k+']');
    const g=await p.evaluate(()=>{const tb=x=>{const b=x.querySelector('.sct b');return b?b.textContent:''};const cells=[...document.querySelectorAll('#sch .scfc')];
      return {n:cells.length,same:cells.every(x=>{const f=x.firstElementChild,b=x.lastElementChild;return f.offsetTop===b.offsetTop&&f.offsetHeight===b.offsetHeight&&tb(f)===tb(b)})}});
    ok(g.n>3&&g.same,'day '+d+' '+k+': every River Safety slot sits exactly behind its camp slot (same time, place, height; '+g.n+' rows)')}
  ok(await p.evaluate(()=>localStorage.getItem('kestrel-sched-face'))==='rs','remembers the River Safety side');
  await p.click('[data-face=camp]');await p.waitForTimeout(800);
  {const g=await legSeen();ok(g&&!g.seen,'colour key hides again on the camp side')}
  ok(!(await p.evaluate(()=>[...document.querySelectorAll('#sch .scfc')].some(x=>x.classList.contains('fl'))))&&(await p.$$('[data-camp]')).length===2,'flips back to the camp schedule (JuYo / Edge)');
  await p.click('.scclose');ok(!(await p.isVisible('#sch')),'back button closes');
  ok(p.errs.length===0,'no page errors '+p.errs.join('|'));await p.close();
  /* during a race: Now, highlighted row, both camps */
  p=await page(b,'2026-12-16T14:10:00+08:00',{hash:'#schedule'});
  ok(await p.isVisible('#sch'),'#schedule in the link opens the board');
  t=await p.textContent('#upnext');ok(/Now/.test(t)&&/Middle Geroh Race/.test(t)&&/4:30 PM/.test(t),'Wed 16, 2:10 PM: strip shows Now, Middle Geroh Race until 4:30 PM');
  ok(/Wed 16/.test(await p.textContent('.scday[aria-pressed=true]'))&&/Today/.test(await p.textContent('.scday[aria-pressed=true]')),'opens on today (Day 3, Wed 16)');
  let now=await p.textContent('.scrow.now');ok(/Middle Geroh Race/.test(now)&&/River/.test(now),'JuYo: the race row is marked Now and River');
  {const j=await p.evaluate(()=>{const u=document.querySelector('#sch .scup');return{join:u.classList.contains('join'),t:u.textContent}});ok(j.join&&/(Next|Now) for River Safety/.test(j.t)&&/Middle Geroh Race/.test(j.t),'same thing for River Safety and the campers: the two top boxes join into one')}
  const merged=await p.$$eval('.scfc>.scrow:not(.rsr)',r=>r.filter(x=>/Middle Geroh Race/.test(x.textContent)).length);ok(merged===1,'half-hour rows of the same activity are joined into one block');
  await p.click('.scrow.now');const more=await p.textContent('.scrow.now .scx');ok(/game to eat snack/.test(more)&&!/@/.test(more),'tap a row for details; email addresses are stripped');
  await p.click('[data-camp=ed]');ok(/Geruntum River Race/.test(await p.textContent('.scrow.now')),'Edge tab shows the Edge plan (Geruntum race now)');
  ok(await p.evaluate(()=>localStorage.getItem('kestrel-sched-camp'))==='ed','remembers JuYo / Edge');
  ok(p.errs.length===0,'no page errors '+p.errs.join('|'));await p.close();
  /* no signal: falls back to the saved copy */
  p=await page(b,'2026-12-16T09:00:00+08:00',{offline:true,cache:cache});
  t=await p.textContent('#upnext');ok(/Sports with a twist/i.test(t)&&/until 11:30 AM/.test(t),'offline: Up next still works from the saved copy (Sports with a Twist now counts as river; '+t.trim()+')');
  await p.click('#upnext');ok(/No connection/.test(await p.textContent('.scst')),'offline: status says it is the saved copy');
  await p.close();
  /* laptop: strip sits inside the header plate */
  p=await page(b,'2026-12-16T14:10:00+08:00',{vp:{width:1440,height:900}});
  const r=await p.evaluate(()=>{const a=document.querySelector('.tl').getBoundingClientRect(),u=document.getElementById('upnext').getBoundingClientRect();return u.top>=a.top&&u.bottom<=a.bottom+1&&u.left>=a.left-1&&u.right<=a.right+1});
  ok(r,'laptop: Up next sits inside the header plate');await p.close();
  /* hourly sheet check: River Safety side shows when the sheet was last checked */
  {const pg=await b.newPage({viewport:{width:390,height:844}});const W={checked:'2026-12-16T05:07:00Z',changedAt:'2026-12-16T04:07:00Z',rsChangedAt:'2026-12-01T00:00:00Z'};
   await pg.route(/docs\.google\.com/,r=>r.fulfill({status:200,contentType:'text/csv',body:CSV,headers:{'access-control-allow-origin':'*'}}));
   const CH=[{at:'2026-12-16T03:00:00Z',what:['camp schedule'],diff:['[camp schedule] -3 | 1:30 PM | JuYo: Middle Geroh Race (old) || Edge: x','[camp schedule] +3 | 1:30 PM | JuYo: Middle Geroh Race || Edge: x']},
     {at:'2026-12-14T03:00:00Z',what:['camp schedule'],diff:['[camp schedule] +3 | 7:30 AM | JuYo: Breakfast || Edge: Breakfast']}];
   await pg.route(/raw\.githubusercontent\.com/,r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(/changes/.test(r.request().url())?CH:W),headers:{'access-control-allow-origin':'*'}}));
   await pg.addInitScript(()=>{window.__schedNow=()=>Date.parse('2026-12-16T14:10:00+08:00');localStorage.setItem('geroh-tour-done-v3','1');localStorage.setItem('kestrel-sched-face','rs')});
   await pg.goto('http://127.0.0.1:8765/#schedule');await pg.waitForTimeout(3000);
   const st=await pg.textContent('#sch .scst');ok(/updated \d+ Dec/.test(st)&&/sheet checked 1:07 PM/.test(st)&&/no changes/.test(st),'River Safety side: updated date + sheet checked time ('+st+')');
   W.checked='2026-12-15T23:07:00Z';W.rsChangedAt='2026-12-15T22:07:00Z';await pg.reload();await pg.waitForTimeout(3000);
   const s2=await pg.textContent('#sch .scst');ok(/checked 7:07 AM/.test(s2)&&/changes found/.test(s2),'changes found shows ('+s2+')');
   W.checked='2026-12-15T13:07:00Z';W.rsChangedAt=null;await pg.reload();await pg.waitForTimeout(3000);
   ok(/checked Tue 9:07 PM/.test(await pg.textContent('#sch .scst')),'a check from another day shows the weekday');
   await pg.click('[data-face=camp]');await pg.waitForTimeout(800);
   {const tags=await pg.$$eval('#sch .scfc>.scrow:not(.rsr)',r=>r.filter(x=>x.querySelector('.scc')).map(x=>x.textContent));
    ok(tags.length===1&&/Changed recently/i.test(tags[0])&&/Middle Geroh Race/.test(tags[0]),'camp row changed in the last 24 h says Changed recently; a 2-day-old change does not ('+tags.join('|')+')');}
   await pg.evaluate(()=>{const b=document.querySelector('[data-camp=ed]');b&&b.click()});await pg.waitForTimeout(500);
   ok(await pg.$$eval('#sch .scfc>.scrow:not(.rsr) .scc',x=>x.length)===0,'the other camp is not tagged');
   await pg.evaluate(()=>{const b=document.querySelector('[data-camp=jy]');b&&b.click()});await pg.waitForTimeout(500);
   ok(/Live from the WWSC schedule sheet/.test(await pg.textContent('#sch .scst')),'camp side keeps its own live status');
   await pg.close()}
  /* after the trip: no strip */
  /* Sun 13 orientation rehearsal: Nomad + Murni groups listed, slot stays blue (groups are a split of the whole-team item) */
  p=await page(b,'2026-12-13T19:10:00+08:00',{hash:'#schedule'});await p.click('[data-face=rs]');await p.waitForTimeout(1200);
  {const r=await p.evaluate(()=>{const c=[...document.querySelectorAll('#sch .scfc')].find(x=>/Orientation Rehearsal/i.test(x.textContent));const k=c.lastElementChild;return {t:k.innerText,cls:k.className+' '+(k.firstElementChild||{}).className}});
   ok(/Nomad Department Orientation \(7\)/.test(r.t)&&/Luke, Brittany, Emil, Glenn, Janice, Joo Xian, Kok Khai/.test(r.t)&&/Murni Department Orientation \(7\)/.test(r.t)&&/Isaac, Julius, Katya, Kianna, Marcus, Muna, Yennie/.test(r.t),'Sun 13 orientation rehearsal lists the Nomad + Murni groups');
   ok(/\bsame\b/.test(r.cls),'and the slot stays blue (same as campers)')}
  await p.close();
  p=await page(b,'2026-12-21T09:00:00+08:00');ok(await p.isHidden('#upnext'),'after Sun 20 Dec the strip hides');await p.close();
  console.log(pass+'/'+(pass+fail)+' passed');await b.close();process.exit(fail?1:0)})();
