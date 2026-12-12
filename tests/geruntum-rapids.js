// Geruntum rapid stars (12 Dec): Isaac's 8 rapid waypoints become "Geruntum Rapid N" stars. Viewers see the stars and the
// old waypoints stay untouched; when an admin opens the app, the photos move onto the stars, the 8 rapid waypoints and the
// 3 blank pins go to Recently deleted, and other waypoints stay.   ADMIN_CODE=... node geruntum-rapids.js  (emulator, seeded with a copy)
const {chromium}=require('playwright'),http=require('http');
const AC=process.env.ADMIN_CODE||process.argv[2];
const FS='/v1/projects/wwsc-river-map-7ab35/databases/(default)/documents/';
const rq=(m,p,b)=>new Promise((res,rej)=>{const r=http.request({host:'127.0.0.1',port:8081,method:m,path:FS+p,headers:{'Content-Type':'application/json','Authorization':'Bearer owner'}},x=>{let d='';x.on('data',c=>d+=c);x.on('end',()=>res(d?JSON.parse(d):{}))});r.on('error',rej);r.end(b?JSON.stringify(b):undefined)});
const pc=(x,y,n,photos)=>({fields:{name:{stringValue:''},color:{stringValue:'#d7263d'},notes:{stringValue:n},x:{doubleValue:x},y:{doubleValue:y},icons:{arrayValue:{}},
  cr:{mapValue:{fields:{by:{stringValue:'Isaac Ret'},dept:{stringValue:'River Safety'},uid:{stringValue:'isaacuid'},pk:{stringValue:'isaac_ret_river-safety'},at:{integerValue:'1797053647744'}}}},
  ...(photos.length?{photo:{stringValue:photos[0]},photos:{arrayValue:{values:photos.map(p=>({stringValue:p}))}}}:{})}});
const WP={wmxjzccxrtnjqu:[1971.7,-193.8,'Rapid #1',['pwmxjzccxrtnjqumxjzctqg','pwmxjzccxrtnjqumxk01b1l']],wmxk053m4z5ujl:[1998.6,-205.1,'Rapid #2',['pwmxk053m4z5ujlmxk06q1z']],
  wmxk0c2mur220c:[2259.4,-227.2,'Rapid 2.2',['pwmxk0c2mur220cmxk0d1cw']],wmxk0ehi5y7rnu:[1971.6,-246.8,'Rapid 3',['pwmxk0ehi5y7rnumxk0ffb6']],wmxk0upp89lwaq:[1954.5,-272.9,'Rapid 4',['pwmxk0upp89lwaqmxk0vaeh']],
  wmxk1657y0blbo:[1961,-291.2,'Rapid 5',['pwmxk1657y0blbomxk16ip8']],wmxk19vynqwjm7:[1948.9,-307.1,'Rapid 6',['pwmxk19vynqwjm7mxk1akj1']],wmxk2yryepu6m4:[1953.8,-323.6,'Rapid 6.2',['pwmxk2yryepu6m4mxk2zok3']],
  wmxjwvowyi2d7q:[32,926,'',[]],wmxk14w4c1c9jy:[1954,-273,'',[]],wmxk15rggs7rmn:[1950,-288,'',[]],wmwq22dvjvrxwz:[903,77,'Stop 3 note',[]],wkeepblank1:[1960,-280,'',[]]};
(async()=>{let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)bad++};
await new Promise(r=>{const q=http.request({host:'127.0.0.1',port:8081,method:'DELETE',path:'/emulator'+FS.replace(/\/$/,'')},x=>{x.resume();x.on('end',r)});q.end()});await require('./emu/seed-codes.js').seed();
for(const [id,[x,y,n,ph]] of Object.entries(WP))await rq('PATCH','waypoints/'+id,pc(x,y,n,ph));
const b=await chromium.launch();const errs=[];
const mk=async()=>{const ctx=await b.newContext({viewport:{width:1100,height:850}});await ctx.route(/^https:\/\/(firestore|identitytoolkit|securetoken)\.googleapis\.com/,r=>{errs.push('real FB');r.abort()});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};window.__noHome=true;try{localStorage.setItem('geroh-tour-done-v3','1');localStorage.setItem('geroh-active-river','geruntum')}catch(_){}});
  await p.goto('http://localhost:8765/#map');await p.waitForTimeout(4000);return p};
const V=await mk();
const stars=await V.evaluate(()=>[16,17,18,19,20,21,22].map(i=>{const g=document.querySelector('[data-mark="upper:'+i+'"]');return g?g.textContent:'-'}).join('|'));
ok(/^R1.*\|R2\|R2\.1\|R2\.2\|R3\|R4\|R5$/.test(stars),'viewer sees the Geruntum rapid stars: '+stars);
await V.screenshot({path:'/tmp/gru-viewer.png'});
let w=await rq('GET','waypoints?pageSize=100');ok((w.documents||[]).length===13,'viewer changes nothing ('+(w.documents||[]).length+' waypoints)');
// admin logs in
const A=await mk();await A.locator('#bJoin').click();await A.waitForTimeout(300);await A.fill('#jFirst','Marcus');await A.fill('#jLast','Lim');
await A.evaluate(()=>{if(!document.getElementById('jCode')){const l=document.querySelector('#jpanel .jhave');if(l)l.click()}});await A.fill('#jCode',AC);await A.locator('#jpanel .btn.primary').click();await A.waitForTimeout(5000);
ok(/admin/.test(await A.evaluate(()=>document.getElementById('bMe').title)),'logged in as admin');
w=await rq('GET','waypoints?pageSize=100');const left=(w.documents||[]).map(d=>d.name.split('/').pop()).sort();
ok(JSON.stringify(left)===JSON.stringify(['wkeepblank1','wmwq22dvjvrxwz','wmxk0c2mur220c']),'only the other waypoints (and Isaac\'s off-river 2.2) are left: '+left);
const mx=await rq('GET','markx?pageSize=100');const M={};(mx.documents||[]).forEach(d=>M[d.name.split('/').pop()]=(d.fields.photos&&d.fields.photos.arrayValue.values||[]).map(v=>v.stringValue));
const ix={R1:'upper:16',R2:'upper:17','R2.1':'upper:18','R2.2':'upper:19',R3:'upper:20',R4:'upper:21',R5:'upper:22'};
ok(M[ix.R1]&&M[ix.R1].length===2,'Rapid 1 star has both photos');ok(M[ix['R2.1']]&&M[ix['R2.1']][0]==='pwmxk0ehi5y7rnumxk0ffb6','Rapid 2.1 star has the photo of Isaac\'s Rapid 3');
ok(['R2','R2.2','R3','R4','R5'].every(k=>M[ix[k]]&&M[ix[k]].length===1),'every other star has its photo');
const bin=await rq('GET','bin?pageSize=100');ok((bin.documents||[]).length===10,'10 waypoints in Recently deleted ('+(bin.documents||[]).length+')');
await A.reload();await A.waitForTimeout(4000);w=await rq('GET','waypoints?pageSize=100');ok((w.documents||[]).length===3,'nothing more happens on reload');
await A.screenshot({path:'/tmp/gru-admin.png'});
ok(!errs.length,'no page errors '+errs.slice(0,3));await b.close();process.exit(bad?1:0)})();
