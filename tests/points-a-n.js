// Points A to N (16 Dec): Marcus's lettered points from his marked printouts are landmarks in their own layer.
// Checks: 14 red letter markers A..N, shown at every zoom, labelled "Point X", tap opens a card; no page errors.
//   node points-a-n.js        (SHOTS=<folder> saves screenshots)
const {chromium}=require('playwright');
const init=()=>{window.__EMU={auth:'http://127.0.0.1:9099',fs:8081};window.__noHome=true;try{localStorage.setItem('geroh-tour-done-v3','1')}catch(_){}};
(async()=>{const b=await chromium.launch();const errs=[];let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)bad++};
for(const vp of [{width:1280,height:800},{width:390,height:780}]){
  const ctx=await b.newContext({viewport:vp});await ctx.route(/^https:\/\/(firestore|identitytoolkit|securetoken)\.googleapis\.com/,r=>{errs.push('real FB');r.abort()});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(init);await p.goto('http://localhost:8765/#map');await p.waitForTimeout(4000);
  const info=await p.evaluate(()=>{const gs=[...document.querySelectorAll('#gMarks .lay-points .mark')];
    return{n:gs.length,letters:gs.map(g=>(g.querySelector('text:not(.lbl)')||{}).textContent).join(''),labels:gs.map(g=>(g.querySelector('.lbl')||{}).textContent),
      shown:gs.filter(g=>getComputedStyle(g).display!=='none').length}});
  ok(info.n===14,vp.width+': 14 point markers ('+info.n+')');
  ok(info.letters==='ABCDEFGHIJKLMN',vp.width+': letters A to N in order ('+info.letters+')');
  ok(info.labels[0]==='Point A'&&info.labels[13]==='Point N',vp.width+': labelled Point A .. Point N');
  ok(info.shown===14,vp.width+': all shown at the whole-river zoom ('+info.shown+')');
  ok(await p.evaluate(()=>{const g=document.querySelectorAll('#gMarks .lay-points .mark');return g[10].style.opacity==='0.35'&&g[9].style.opacity===''}),vp.width+': Point K is faded, the others are not');
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/points-'+vp.width+'.png'});
  // tap the point nearest the middle of the screen -> its name shows
  const c=await p.evaluate(()=>{const W=innerWidth/2,H=innerHeight*0.6;let best=null;document.querySelectorAll('#gMarks .lay-points .mark').forEach((g,i)=>{const q=g.getBoundingClientRect(),x=q.x+q.width/2,y=q.y+q.height/2,d=Math.hypot(x-W,y-H);if(!best||d<best.d)best={i,x,y,d,n:g.querySelector('.lbl').textContent}});window.__pi=best.i;return best});
  if(vp.width>500)for(let i=0;i<5;i++){await p.mouse.move(c.x,c.y);await p.mouse.wheel(0,-300);await p.waitForTimeout(250)}
  await p.waitForTimeout(600);
  const c2=await p.evaluate(()=>{const g=document.querySelectorAll('#gMarks .lay-points .mark')[window.__pi];const q=g.querySelector('circle:not(.ring)').getBoundingClientRect();return{x:q.x+q.width/2,y:q.y+q.height/2}});
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/points-zoom-'+vp.width+'.png'});
  await p.mouse.click(c2.x,c2.y);await p.waitForTimeout(700);
  const txt=await p.evaluate(()=>{const t=document.querySelector('#card');const tip=document.querySelector('#mtip');return ((t&&t.innerText)||'')+' | '+((tip&&tip.innerText)||'')});
  ok(txt.includes(c.n),vp.width+': tapping '+c.n+' names it');
  await ctx.close()}
console.log('errs',errs);await b.close();process.exit(bad||errs.length?1:0)})();
