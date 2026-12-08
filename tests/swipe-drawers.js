// Bottom drawers on phones follow the finger (Marcus, 8 Dec): swiping the item card down closes it; a short drag springs back;
// the Radar list folds when swiped down and opens when swiped up.   NODE_OPTIONS="--require ./cdn-shim.js" node swipe-drawers.js
const {chromium,devices}=require('playwright');const http=require('http');
const BASE='/v1/projects/wwsc-river-map-7ab35/databases/(default)/documents';
function rq(m,path,body){return new Promise((ok,no)=>{const d=body?JSON.stringify(body):null;const r=http.request({host:'127.0.0.1',port:8081,path:encodeURI(path),method:m,headers:{'Content-Type':'application/json',Authorization:'Bearer owner'}},res=>{let s='';res.on('data',c=>s+=c);res.on('end',()=>ok(s))});r.on('error',no);if(d)r.write(d);r.end()})}
const val=v=>typeof v==='number'?{doubleValue:v}:{stringValue:String(v)};
const put=(p,d)=>rq('PATCH',BASE+'/'+p,{fields:Object.fromEntries(Object.entries(d).map(([k,x])=>[k,val(x)]))});
let fails=0;const ok=(n,c,i)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+n+(i!==undefined?'  '+JSON.stringify(i):''))};
/* a one-finger vertical swipe made of real touch events */
const swipe=(p,sel,dy,ms)=>p.evaluate(([sel,dy,ms])=>new Promise(res=>{const el=document.querySelector(sel),r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+30;
  const T=yy=>new Touch({identifier:1,target:el,clientX:x,clientY:yy});const ev=(t,yy)=>el.dispatchEvent(new TouchEvent(t,{touches:t==='touchend'?[]:[T(yy)],changedTouches:[T(yy)],bubbles:true,cancelable:true}));
  ev('touchstart',y);let i=0;const n=8;const iv=setInterval(()=>{i++;ev('touchmove',y+dy*i/n);if(i>=n){clearInterval(iv);ev('touchend',y+dy);setTimeout(res,400)}},ms/n)}),[sel,dy,ms]);
(async()=>{await rq('DELETE','/emulator'+BASE);const now=Date.now();
await put('items/h1',{type:'strainer',x:1100,y:380,label:'Strainer',notes:'Tree across the river',cr:{}});
await put('live/u0',{name:'Aisha Rahman',dept:'River Safety',x:1097,y:385,acc:5,at:now});await put('live/u1',{name:'Ben Tan',dept:'River Safety',x:1064,y:320,acc:5,at:now});
const b=await chromium.launch();const errs=[];
const p=await (await b.newContext({...devices['iPhone 13']})).newPage();p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};try{localStorage.setItem('geroh-tour-done-v3','1');localStorage.setItem('geroh-river-tour-done-v3','1')}catch(_){}});
await p.goto('http://localhost:8765/#hazards');await p.waitForTimeout(4500);
const open=async()=>{await p.click('#rdList .rdrow.hz');await p.waitForTimeout(500);await p.click('#rdList .rdcbtns button >> text=Show on map');await p.waitForTimeout(1200);return p.evaluate(()=>!document.getElementById('card').hidden)};
ok('the strainer card is open (from Hazards, Show on map)',await open());
await swipe(p,'#card',40,300);
ok('a short drag springs back (card stays open)',await p.evaluate(()=>!document.getElementById('card').hidden&&!document.getElementById('card').style.transform));
await swipe(p,'#card',220,300);
ok('swiping the card down closes it',await p.evaluate(()=>document.getElementById('card').hidden));
/* radar list */
await p.goto('about:blank');await p.goto('http://localhost:8765/#radar');await p.waitForTimeout(4500);
await swipe(p,'#rdList',200,300);
ok('swiping the Radar list down folds it',await p.evaluate(()=>document.getElementById('rdList').classList.contains('col')));
await swipe(p,'#rdList',-150,300);
ok('swiping it up opens it again',await p.evaluate(()=>!document.getElementById('rdList').classList.contains('col')));
ok('no page errors',!errs.length,errs);
await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
