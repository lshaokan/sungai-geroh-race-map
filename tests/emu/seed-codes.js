// Puts test access codes into the LOCAL test database (never the real one), skipping the rules as the emulator's owner.
// Each test department gets the code TEST-<DEPARTMENT>, e.g. TEST-ACTIVITIES, TEST-H-S, with what that department may place
// (rs = River safety kit: stop bar, throw rope, lifeguard, river entry and exit).
//   node emu/seed-codes.js        (run after clearing the local database)
const http=require('http');
const tc=d=>'TEST-'+d.toUpperCase().replace(/[^A-Z0-9]+/g,'-');
const CODES=[['Activities',['race','point']],['Logistics',['logistics','point']],['H&S',['safety','hazard','point']],
  ['River Safety',['rs','hazard','point']],['QM',[]],['Kitchen',[]]].map(([d,f])=>({id:tc(d),dept:d,role:'editor',fams:f}))
  .concat([{id:'TEST-LEAD-LOGISTICS',dept:'Logistics',role:'lead',fams:['logistics','point']},
    {id:'TEST-LEAD-RIVER-SAFETY',dept:'River Safety',role:'lead',fams:['rs','hazard','point']}]);
const val=v=>Array.isArray(v)?{arrayValue:{values:v.map(val)}}:typeof v==='boolean'?{booleanValue:v}:typeof v==='number'?{doubleValue:v}:{stringValue:String(v)};
const put=c=>new Promise((res,rej)=>{const body=JSON.stringify({fields:{name:{stringValue:'Test '+c.dept},dept:val(c.dept),role:val(c.role),fams:val(c.fams),off:val(false),until:val(0)}});
  const r=http.request({host:'127.0.0.1',port:8081,method:'PATCH',path:'/v1/projects/wwsc-river-map-7ab35/databases/(default)/documents/codes/'+c.id,
    headers:{'Content-Type':'application/json','Authorization':'Bearer owner'}},x=>{x.resume();x.on('end',()=>x.statusCode===200?res():rej(new Error(c.id+' '+x.statusCode)))});r.on('error',rej);r.end(body)});
module.exports={tc,seed:()=>Promise.all(CODES.map(put))};
if(require.main===module)module.exports.seed().then(()=>console.log('seeded',CODES.length,'test codes'),e=>{console.error(e.message);process.exit(1)});
