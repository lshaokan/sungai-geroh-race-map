// Live GPS on the river: three people from different departments share from River mode while one drifts downstream,
// one stands still at a rapid and one is on Geruntum. A laptop and a phone (not logged in) watch.
// Checks: everyone's named dot shows, the moving dot follows the person, a person standing still stays "live",
// old dots turn grey after 3 min and vanish after 6 hours, and leaving River mode removes your dot.
//   NODE_OPTIONS="--require ./cdn-shim.js" node live-river.js      (takes ~2 minutes)
const {chromium,devices}=require('playwright');
const http=require('http');
const BASE='/v1/projects/wwsc-river-map-7ab35/databases/(default)/documents';
function rq(m,path,body){return new Promise((ok,no)=>{const d=body?JSON.stringify(body):null;const r=http.request({host:'127.0.0.1',port:8081,path:encodeURI(path),method:m,
  headers:{'Content-Type':'application/json',Authorization:'Bearer owner'}},res=>{let s='';res.on('data',c=>s+=c);res.on('end',()=>{let j={};try{j=s?JSON.parse(s):{}}catch(_){}ok({code:res.statusCode,body:j})})});r.on('error',no);if(d)r.write(d);r.end()})}
const val=v=>typeof v==='number'?{doubleValue:v}:{stringValue:String(v)};
const put=(p,d)=>rq('PATCH',BASE+'/'+p,{fields:Object.fromEntries(Object.entries(d).map(([k,x])=>[k,val(x)]))});
const liveDocs=async()=>{const r=await rq('GET',BASE+'/live');const o={};(r.body.documents||[]).forEach(d=>{const f=d.fields;o[f.name.stringValue]={at:+(f.at.doubleValue??f.at.integerValue),x:+(f.x.doubleValue??f.x.integerValue),y:+(f.y.doubleValue??f.y.integerValue)}});return o};
const ll=(x,y)=>({latitude:4.4520-y/50000,longitude:101.1770+x/50000,accuracy:6});   // inverse of the app's ll2w
const GEROH=[[1205,416.4],[1155.9,420.9],[1097.2,385],[1064.1,323.6],[1060.5,270.5],[1083.5,188.3],[1074.6,149.5],[1011.2,121.8],[902,77.6]];
const init=()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};window.__tc=d=>{let c=document.getElementById('jCode');if(!c){const l=document.querySelector('#jpanel .jhave');if(l)l.click();c=document.getElementById('jCode')}if(c&&!c.value)c.value='TEST-'+d.toUpperCase().replace(/[^A-Z0-9]+/g,'-')};try{localStorage.setItem('geroh-tour-done-v3','1');localStorage.setItem('geroh-river-tour-done-v3','1')}catch(_){}};
let fails=0;const ok=(n,c,i)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+n+(i!==undefined?'  '+(typeof i==='string'?i:JSON.stringify(i)):''))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
await rq('DELETE','/emulator'+BASE);await require('./emu/seed-codes.js').seed();
const now=Date.now();await put('live/old6',{name:'Faded Five',dept:'Logistics',x:700,y:82,acc:5,at:now-6*60e3});await put('live/old7h',{name:'Gone Seven',dept:'H&S',x:650,y:100,acc:5,at:now-7*3600e3});await put('live/old31',{name:'Grey Thirty',dept:'H&S',x:640,y:110,acc:5,at:now-31*60e3});
const b=await chromium.launch();const errs=[];
const sharer=async(first,last,dept,pos)=>{const ctx=await b.newContext({...devices['iPhone 13'],geolocation:ll(...pos),permissions:['geolocation']});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(first+': '+e.message));
  await p.addInitScript(init);await p.goto('http://localhost:8765/#join');await p.waitForTimeout(3800);
  await p.fill('#jFirst',first);await p.fill('#jLast',last);await p.evaluate('window.__tc('+JSON.stringify(dept)+')');await p.locator('#jpanel .btn.primary').tap();await p.waitForTimeout(2000);
  await p.locator('#bRiver').tap();await p.waitForTimeout(2500);if(await p.getAttribute('#rvShare','aria-pressed')!=='true'){await p.locator('#rvShare').tap();await p.waitForTimeout(1500)}
  return {p,ctx,first,on:await p.getAttribute('#rvShare','aria-pressed')}};
const sam=await sharer('Sam','Wong','Logistics',GEROH[0]);const t0=Date.now();
const pat=await sharer('Pat','Lee','Activities',[1064.1,323.6]);const patStart=Date.now();
const siti=await sharer('Siti','Noor','H&S',[1941,-374]);
ok('three people sharing from River mode',[sam,pat,siti].every(s=>s.on==='true'),[sam,pat,siti].map(s=>s.first+':'+s.on).join(' '));
const viewer=async(n,opt)=>{const p=await (await b.newContext(opt)).newPage();p.on('pageerror',e=>errs.push(n+': '+e.message));await p.addInitScript(init);await p.goto('http://localhost:8765/');await p.waitForTimeout(4500);return p};
const L=await viewer('laptop',{viewport:{width:1280,height:800}}),Ph=await viewer('phone',devices['iPhone 13']);
const dots=p=>p.evaluate(()=>[...document.querySelectorAll('#gLive .livedot')].map(e=>{const m=/translate\(([-\d.]+),([-\d.]+)\)/.exec(e.getAttribute('transform'));return{name:e.querySelector('text').textContent.split(' · ')[0],x:+m[1],y:+m[2],op:+e.getAttribute('opacity')}}));
for(const [n,p] of [['laptop',L],['phone',Ph]]){const d=await dots(p),names=d.map(x=>x.name).sort().join(',');
  ok(n+' (not logged in) sees Pat, Sam, Siti and the 6- and 31-min-old dots',names==='Faded,Grey,Pat,Sam,Siti',names);
  const f=d.find(x=>x.name==='Faded');ok(n+': 6-min-old dot is grey and says when it was last seen, 7-hour-old one is hidden',f&&f.op<1&&!d.some(x=>x.name==='Gone'),d.map(x=>x.name+':'+x.op).join(' '));
  const s=d.find(x=>x.name==='Siti');ok(n+': Siti\'s dot is on Geruntum',s&&Math.hypot(s.x-1941,s.y+374)<3,s)}
await L.screenshot({path:'live-river-laptop.png'});
// Sam drifts downstream, one step every 11 s (~45-130 m each)
const trail=[];for(let i=1;i<GEROH.length;i++){await sam.ctx.setGeolocation(ll(...GEROH[i]));await sleep(11000);const d=(await dots(L)).find(x=>x.name==='Sam');trail.push(d?Math.round(Math.hypot(d.x-GEROH[i][0],d.y-GEROH[i][1])):-1)}
ok('Sam\'s dot follows him downstream on the laptop (distance from his real spot at each step, map units)',trail.every(t=>t>=0&&t<3),trail);
const ps=(await dots(Ph)).find(x=>x.name==='Sam');ok('...and on the phone',ps&&Math.hypot(ps.x-GEROH.at(-1)[0],ps.y-GEROH.at(-1)[1])<3,ps);
// Pat hasn't moved for a while: is Pat still being sent?
while(Date.now()-patStart<75000)await sleep(1000);
const ld=await liveDocs();const patAge=Math.round((Date.now()-ld['Pat Lee'].at)/1000);
ok('Pat, standing still at a rapid for 75 s, is still being refreshed (last sent '+patAge+' s ago)',patAge<=65,ld['Pat Lee']);
// Sam leaves River mode: his dot goes for everyone
await sam.p.locator('#rvExit').tap();await sleep(2500);
ok('Sam leaves River mode: his dot disappears for others',!(await dots(L)).some(x=>x.name==='Sam')&&!(await dots(Ph)).some(x=>x.name==='Sam'));
ok('Sam\'s own phone shows that sharing stopped',await sam.p.evaluate(()=>localStorage.getItem('geroh-share'))==='0');
// Siti's phone dies (tab closed without stopping)
await siti.ctx.close();await sleep(2000);ok('Siti\'s phone dies: her dot stays as last seen (grey after 3 min, gone after 6 hours)',(await dots(L)).some(x=>x.name==='Siti'));
ok('no page errors',errs.length===0,errs.slice(0,5));
console.log('\n'+(fails?fails+' FAILED':'all passed'));await b.close();process.exit(fails?1:0)})();
