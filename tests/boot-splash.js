// Loading screen waits for the first data. Simulates a slow first visit (incognito, nothing cached): the Firebase SDK and the
// schedule sheet are held back. Checks: the splash stays until hazards and Up next are filled in; a fast load still shows it ~2 s;
// if the database never answers the splash still goes at 8 s.   NODE_OPTIONS="--require ./cdn-shim.js" node boot-splash.js
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');
const BASE='/v1/projects/wwsc-river-map-7ab35/databases/(default)/documents';
function rq(m,path,body){return new Promise((ok,no)=>{const d=body?JSON.stringify(body):null;const r=http.request({host:'127.0.0.1',port:8081,path:encodeURI(path),method:m,headers:{'Content-Type':'application/json',Authorization:'Bearer owner'}},res=>{let s='';res.on('data',c=>s+=c);res.on('end',()=>ok(s))});r.on('error',no);if(d)r.write(d);r.end()})}
const val=v=>typeof v==='number'?{doubleValue:v}:{stringValue:String(v)};
const put=(p,d)=>rq('PATCH',BASE+'/'+p,{fields:Object.fromEntries(Object.entries(d).map(([k,x])=>[k,val(x)]))});
const CSV=fs.readFileSync(__dirname+'/fixtures/schedule.csv','utf8');
let fails=0;const ok=(n,c,i)=>{if(!c)fails++;console.log((c?'PASS ':'FAIL ')+n+(i!==undefined?'  '+(typeof i==='string'?i:JSON.stringify(i)):''))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{await rq('DELETE','/emulator'+BASE);
for(const [id,type,x,y] of [['h1','strainer',1100,380],['h2','wires',1010,140],['h3','debris',930,90]])await put('items/'+id,{type,x,y,label:''});
const b=await chromium.launch();
async function run(name,{sdkDelay=0,sheetDelay=0,fsHang=false}){
  const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();p.on('pageerror',e=>console.log('  page error',e.message));
  // the cdn-shim route serves the SDK; add a delay in front of it
  if(sdkDelay)await p.route(/gstatic\.com\/firebasejs/,async r=>{await sleep(sdkDelay);r.fallback()});
  if(fsHang)await p.route(/127\.0\.0\.1:8081/,()=>{});
  await p.route(/docs\.google\.com/,async r=>{if(sheetDelay)await sleep(sheetDelay);r.fulfill({status:200,contentType:'text/csv',body:CSV,headers:{'access-control-allow-origin':'*'}})});
  await p.addInitScript(()=>{window.__HOME=1;window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};window.__schedNow=()=>Date.parse('2026-12-15T09:10:00+08:00');
    try{localStorage.setItem('geroh-tour-done-v3','1')}catch(_){}
    // what the screen shows the moment the splash starts fading
    new MutationObserver(function(){var s=document.getElementById('splash');if(s&&s.classList.contains('out')&&!window.__atOut){
      var q=function(sel){var e=document.querySelector(sel);return e?e.textContent.trim():''};
      window.__atOut={ms:performance.now(),haz:q('.hhaz .hbig'),next:q('.hnext .hbig')+' '+q('.hnext .hsub')}}}).observe(document,{subtree:true,attributes:true,attributeFilter:['class']})});
  await p.goto('http://localhost:8765/');await p.waitForFunction(()=>window.__atOut,null,{timeout:15000});
  const r=await p.evaluate(()=>({at:window.__atOut,why:window.__boot.why,ms:window.__boot.ms,log:window.__boot.log}));await c.close();console.log('  '+name,JSON.stringify(r));return r}
let r=await run('slow first visit',{sdkDelay:2500,sheetDelay:3500});
ok('slow: splash waits past 2 s',r.ms>3000,r.ms);ok('slow: closed because data is in',r.why==='ready',r.why);
ok('slow: hazards filled when splash goes',r.at.haz==='3',r.at.haz);ok('slow: up next filled when splash goes',r.at.next.length>2,r.at.next);
r=await run('fast',{});ok('fast: about 2 s',r.ms>=1950&&r.ms<3000,r.ms);ok('fast: ready',r.why==='ready');ok('fast: hazards filled',r.at.haz==='3',r.at.haz);
r=await run('database never answers',{fsHang:true});ok('hang: gives up at 8 s',r.why==='timeout'&&r.ms>=7900&&r.ms<9000,r);
await b.close();console.log(fails?fails+' FAILED':'ALL PASSED');process.exit(fails?1:0)})();
