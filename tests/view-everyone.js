// View everyone mode: what someone sees who only opened the link (not logged in), on phone, iPad and laptop.
// They should see everything every department put down, on both rivers, plus comments, notes, recent changes and
// live dots; they can look around (switch river, layers, River mode, sections) but nothing they do changes the plan.
//   NODE_OPTIONS="--require ./cdn-shim.js" node view-everyone.js     (shim only where www.gstatic.com is blocked)
const {chromium,devices}=require('playwright');
const http=require('http');
const BASE='/v1/projects/wwsc-river-map-7ab35/databases/(default)/documents';
function rq(m,path,body){return new Promise((ok,no)=>{const d=body?JSON.stringify(body):null;const r=http.request({host:'127.0.0.1',port:8081,path:encodeURI(path),method:m,
  headers:{'Content-Type':'application/json',Authorization:'Bearer owner'}},res=>{let s='';res.on('data',c=>s+=c);res.on('end',()=>{let j={};try{j=s?JSON.parse(s):{}}catch(_){}ok({code:res.statusCode,body:j})})});r.on('error',no);if(d)r.write(d);r.end()})}
const val=v=>typeof v==='boolean'?{booleanValue:v}:typeof v==='number'?{doubleValue:v}:Array.isArray(v)?{arrayValue:{values:v.map(val)}}:v&&typeof v==='object'?{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,val(x)]))}}:{stringValue:String(v)};
const put=(p,d)=>rq('PATCH',BASE+'/'+p,{fields:Object.fromEntries(Object.entries(d).map(([k,x])=>[k,val(x)]))});
const PLAN=['items','waypoints','ink','markx','notes','brief','reports','photos','comments','ccount','feed','bin','live','members','leads','log'];
async function snapshot(){const o={};for(const c of PLAN){const r=await rq('GET',BASE+'/'+c+'?pageSize=300');o[c]=(r.body.documents||[]).map(d=>d.name.split('/').pop()+':'+d.updateTime).sort()}return o}
const now=Date.now();
const cr=(by,dept)=>({by,at:now-3600e3,uid:'u-'+by.split(' ')[0].toLowerCase(),dept,pk:(by+' '+dept).toLowerCase().replace(/[^a-z0-9]+/g,'_')});
const SEED={
  'items/act1':{type:'flag',x:1063,y:311,label:'Tribe A',color:'#d7263d',side:'',cr:cr('Pat Lee','Activities')},
  'items/act2':{type:'station',x:1990,y:-250,label:'Geruntum game',color:'',side:'',cr:cr('Pat Lee','Activities')},
  'items/log1':{type:'tube',x:755,y:87,label:'Tubes',color:'',side:'',cr:cr('Aisha Rahman','Logistics')},
  'items/log2':{type:'truck',x:2000,y:-160,label:'Lorry',color:'',side:'',cr:cr('Aisha Rahman','Logistics')},
  'items/hs1':{type:'ambulance',x:490,y:330,label:'',color:'',side:'',cr:cr('Siti Noor','H&S')},
  'items/hs2':{type:'strainer',x:1960,y:-320,label:'Log jam',color:'',side:'',cr:cr('Siti Noor','H&S')},
  'items/adm1':{type:'rope',x:470,y:729,label:'Throw rope',color:'',side:'',cr:cr('Marcus Lim','River Safety')},
  'waypoints/w1':{name:'Rapid 2 eddy',color:'#d7263d',notes:'Wait here',icons:[],x:230,y:912,cr:cr('Siti Noor','H&S')},
  'ink/t1':{kind:'text',color:'#111418',text:'Kit drop',x:131,y:1054,cr:cr('Pat Lee','Activities')},
  'comments/c1':{on:'item:log1',t:'Bring 40 tubes',text:'Bring 40 tubes',at:now-1800e3,cr:cr('Aisha Rahman','Logistics')},
  'ccount/all':{n:{'item:log1':1}},
  'notes/s1':{text:'Water was high last week'},
  'feed/f1':{uid:'u-aisha',name:'Aisha Rahman',dept:'Logistics',at:now-1800e3,act:'added',what:'River tube “Tubes”',where:'Section 1',ref:'item:log1',ic:'t:tube'},
  'live/u-siti':{name:'Siti Noor',dept:'H&S',x:569,y:214,acc:8,at:now},
};
const init=()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};try{localStorage.setItem('geroh-tour-done-v1','1');localStorage.setItem('geroh-river-tour-done-v1','1')}catch(_){}};
const denyTxt=p=>p.evaluate(()=>{const d=document.getElementById('deny');return d&&!d.classList.contains('fade')?d.innerText.split('\n')[0]:'(none)'});
const hideDeny=p=>p.evaluate(()=>{const d=document.getElementById('deny');if(d)d.classList.add('fade');document.getElementById('bMe').classList.remove('ping');const j=document.getElementById('jmodal');if(j)j.hidden=true});
const seen=p=>p.evaluate(()=>({items:[...document.querySelectorAll('#gItems .item,#gItems .cluster')].flatMap(e=>(e.getAttribute('data-ids')||e.getAttribute('data-id')).split(',')).sort().join(','),clusters:document.querySelectorAll('#gItems .cluster').length,
  wps:document.querySelectorAll('#gWp .wp').length,notes:[...document.querySelectorAll('#gNotes text,#gInk text')].map(e=>e.textContent).join('|'),
  live:document.querySelectorAll('#gLive .livedot').length,status:document.getElementById('status').innerText.trim(),me:document.getElementById('bMe').innerText.trim(),
  dockTabs:[...document.querySelectorAll('#tabs .tab')].map(e=>e.innerText.trim()).filter(Boolean).join('/')}));
let fails=0;const ok=(name,cond,info)=>{if(!cond)fails++;console.log((cond?'PASS ':'FAIL ')+name+(info!==undefined?'  '+(typeof info==='string'?info:JSON.stringify(info)):''))};
const WANT='act1,act2,adm1,hs1,hs2,log1,log2';
(async()=>{
await rq('DELETE','/emulator'+BASE);for(const [p,d] of Object.entries(SEED)){const r=await put(p,d);if(r.code!==200)throw new Error('seed '+p+' '+r.code)}
const before=await snapshot();
const b=await chromium.launch();const errs=[];
const mk=async(n,opt)=>{const ctx=await b.newContext(opt);await ctx.route(/^https:\/\/(firestore|identitytoolkit|securetoken)\.googleapis\.com/,r=>{errs.push(n+' tried real Firebase');r.abort()});
  await ctx.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/jspdf/,r=>r.fulfill({path:'emu/node_modules/jspdf/dist/jspdf.umd.min.js',contentType:'application/javascript'}));
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(n+': '+e.message));p.on('dialog',d=>{console.log('  ['+n+' dialog] '+d.message().split('\n')[0]);d.dismiss()});
  await p.addInitScript(init);await p.goto('http://localhost:8765/');await p.waitForTimeout(4500);return p};
const devs=[['phone',devices['iPhone 13']],['ipad',{viewport:{width:820,height:1180},hasTouch:true,isMobile:true,deviceScaleFactor:1}],['laptop',{viewport:{width:1280,height:800}}]];
const pages={};
for(const [n,opt] of devs){const p=pages[n]=await mk(n,opt);const s=await seen(p);
  ok(n+': sees every department\'s icons on both rivers',s.items===WANT,s.items+' ('+s.clusters+' grouped)');
  ok(n+': sees the waypoint, text note and live dot',s.wps===1&&/Kit drop/.test(s.notes)&&s.live===1,{wps:s.wps,notes:s.notes,live:s.live});
  ok(n+': header says View only + Log in',/View only/.test(s.status)&&/Log in/.test(s.me),{status:s.status,me:s.me});
  console.log('  '+n+' dock tabs shown to a viewer: '+(s.dockTabs||'(none)'));
  await p.screenshot({path:'view-everyone-'+n+'.png'})}
// ---- laptop: look around ----
const L=pages.laptop;
const tapItem=async(p,id,touch)=>{const bb=await p.locator('#gItems .item[data-id="'+id+'"]').boundingBox();if(touch)await p.touchscreen.tap(bb.x+bb.width/2,bb.y+bb.height/2);else await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2);await p.waitForTimeout(500);return bb};
await tapItem(L,'log1');
ok('laptop: tapping an icon opens its card with who placed it',await L.evaluate(()=>/Aisha/.test(document.getElementById('card').innerText)),await L.evaluate(()=>document.getElementById('card').innerText.split('\n').slice(0,3).join(' | ')));
ok('laptop: card shows the comment',await L.evaluate(()=>/40 tubes/.test((document.getElementById('cmList')||{}).innerText||'')));
await L.locator('#cmIn').click().catch(()=>{});await L.waitForTimeout(250);ok('laptop: tapping the comment box asks to log in',/Log in/.test(await denyTxt(L)),await denyTxt(L));await hideDeny(L);
const lbl=L.locator('#item-label');if(await lbl.count()){ok('laptop: label box is read-only',await lbl.evaluate(e=>e.readOnly))}
for(const t of ['Remove','Lock','Duplicate','Change']){const B=L.locator('#card button',{hasText:t});if(await B.count()&&await B.first().isVisible()){await B.first().click();await L.waitForTimeout(400);ok('laptop: card "'+t+'" asks to log in',/Log in/.test(await denyTxt(L)),await denyTxt(L));await hideDeny(L)}else console.log('  card has no visible "'+t+'" button for a viewer')}
await L.keyboard.press('Delete');await L.waitForTimeout(400);ok('laptop: Delete key does nothing',await L.locator('#gItems .item[data-id="log1"]').count()===1);await hideDeny(L);
await L.keyboard.press('Escape');
const gap=async()=>{const a=await L.locator('#gItems .item[data-id="hs1"]').boundingBox();const w=await L.evaluate(()=>{const e=document.querySelector('#gItems .item[data-id="hs1"]');const m=/translate\(([-\d.]+),([-\d.]+)\)/.exec(e.getAttribute('transform'));return [+m[1],+m[2]]});return {a,dx:w[0],dy:w[1]}};
let g0=await gap(),bb=g0.a;await L.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await L.mouse.down();await L.mouse.move(bb.x+150,bb.y+80,{steps:10});await L.mouse.up();await L.waitForTimeout(600);
let g1=await gap();ok('laptop: dragging someone\'s icon doesn\'t move it on the map',Math.abs(g1.dx-g0.dx)<3&&Math.abs(g1.dy-g0.dy)<3,{moved:[Math.round(g1.dx-g0.dx),Math.round(g1.dy-g0.dy)],deny:await denyTxt(L)});await hideDeny(L);
const tab=L.locator('#tabs .tab').first();if(await tab.count()){await tab.click();await L.waitForTimeout(200);const tk=L.locator('#tray [id^=tk-]').first();if(await tk.count()){await tk.click();await L.waitForTimeout(300);ok('laptop: tapping a dock icon asks to log in',/Log in/.test(await denyTxt(L)),await denyTxt(L));await hideDeny(L)}}
const dt=L.locator('#tabs .tab',{hasText:'Draw'});if(await dt.count()){await dt.click();await L.waitForTimeout(200);await L.locator('.tool').first().click().catch(()=>{});await L.waitForTimeout(250);ok('laptop: Draw pen asks to log in',/Log in/.test(await denyTxt(L)),await denyTxt(L));await hideDeny(L)}
ok('laptop: Undo is off',await L.evaluate(()=>{const u=document.getElementById('bUndo');return !u||u.disabled||u.hidden||u.classList.contains('off')}));
// section note
await L.locator('.rseg').first().click();await L.waitForTimeout(600);
const ta=await L.evaluate(()=>{const t=document.querySelector('#card textarea');return t?{v:t.value,ro:t.readOnly}:null});ok('laptop: section note readable and read-only',ta&&/high/.test(ta.v)&&ta.ro,ta);
await L.keyboard.press('Escape');await L.locator('#card button[aria-label=Close]').click().catch(()=>{});
// recent changes
ok('laptop: Recent changes button shown',await L.locator('#bFeed').isVisible());await L.locator('#bFeed').click();await L.waitForTimeout(600);
ok('laptop: Recent changes lists the change',/Aisha/.test(await L.locator('#fpanel').innerText()),await L.locator('#fpanel').innerText().then(t=>t.split('\n').slice(0,4).join(' | ')));await L.keyboard.press('Escape');await L.evaluate(()=>{document.getElementById('fmodal').hidden=true});
// switch river
await L.locator('.rivsw button',{hasText:'Geruntum'}).click();await L.waitForTimeout(900);
ok('laptop: viewer can switch to Geruntum',await L.evaluate(()=>/Geruntum/.test([...document.querySelectorAll('.rivsw button[aria-pressed=true]')].map(e=>e.textContent).join())));
ok('laptop: still sees everything after switching',(await seen(L)).items===WANT);
await L.locator('.rivsw button',{hasText:'Geroh'}).click();await L.waitForTimeout(500);
// layers
await L.locator('#bLayers').click();await L.waitForTimeout(400);const rows=L.locator('#pLayers .lrow');ok('laptop: Layers panel opens',await rows.count()>0,await rows.count());
const vis=()=>L.evaluate(()=>[...document.querySelectorAll('#gItems .item')].filter(e=>getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0).length);
const v0=await vis();let changed=false;for(let i=0;i<await rows.count()&&!changed;i++){await rows.nth(i).click();await L.waitForTimeout(250);if(await vis()!==v0){changed=true;await rows.nth(i).click();await L.waitForTimeout(250)}}
ok('laptop: a layer switch hides and shows icons',changed&&await vis()===v0);await L.keyboard.press('Escape');await L.locator('#bLayers').click().catch(()=>{});
// River mode
await L.locator('#bRiver').click();await L.waitForTimeout(900);ok('laptop: River mode opens for a viewer',await L.evaluate(()=>document.body.classList.contains('river')||!!document.querySelector('.rv, #rvExit:not([hidden])')));
await L.locator('#rvExit').click().catch(()=>{});await L.waitForTimeout(500);
// briefing PDF
await L.locator('#bExport').click();await L.waitForTimeout(600);ok('laptop: Export briefing opens',await L.evaluate(()=>!document.getElementById('xmodal').hidden));
const opt=L.locator('#xpanel .opt').first();if(await opt.count()){await opt.click();await L.waitForTimeout(400);ok('laptop: changing briefing conditions asks to log in',/Log in/.test(await denyTxt(L)),await denyTxt(L));await hideDeny(L)}
if(await L.locator('#rep-by').count())await L.fill('#rep-by','Visitor').catch(()=>{});
let pdf=false;try{const dl=L.waitForEvent('download',{timeout:120000});await L.locator('#xgo').click();await dl;pdf=true}catch(e){console.log('  pdf: '+e.message.split('\n')[0])}
ok('laptop: viewer can download the PDF',pdf);await L.waitForTimeout(1500);
const lat=await L.evaluate(()=>{const e=document.getElementById('bLatest');return e&&!e.hidden?e.innerText.replace(/\s+/g,' ').trim():''});
ok('laptop: a viewer\'s PDF isn\'t shown as the team\'s latest briefing',!/Visitor/.test(lat),lat||'(no latest bar)');
// ---- phone: finger taps ----
const Pn=pages.phone;
await tapItem(Pn,'act1',true);ok('phone: tapping an icon opens its card',await Pn.evaluate(()=>!document.getElementById('card').hidden&&/Pat/.test(document.getElementById('card').innerText)));
await Pn.locator('#cmIn').tap().catch(()=>{});await Pn.waitForTimeout(300);ok('phone: comment box asks to log in',/Log in/.test(await denyTxt(Pn))||await Pn.evaluate(()=>!document.getElementById('jmodal').hidden),await denyTxt(Pn));await hideDeny(Pn);
await Pn.screenshot({path:'view-everyone-phone-card.png'});
// ---- nothing changed in the database ----
const after=await snapshot();const diff=PLAN.filter(c=>JSON.stringify(before[c])!==JSON.stringify(after[c]));
ok('database unchanged after everything the viewers did',diff.length===0,diff.map(c=>c+': '+JSON.stringify(after[c].filter(x=>!before[c].includes(x)))).join(' ; '));
ok('no page errors',errs.length===0,errs.slice(0,5));
console.log('\n'+(fails?fails+' FAILED':'all passed'));await b.close();process.exit(fails?1:0)})();
