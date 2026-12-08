// Serves the Firebase SDK from tests/emu/node_modules when the test machine can't reach www.gstatic.com
// (cloud sessions block it). Load it in front of any test:  NODE_OPTIONS="--require ./cdn-shim.js" node permissions.js ...
// Needs:  cd tests/emu && npm install   (firebase@10.12.2 is in its package.json)
const fs=require('fs'),path=require('path');
const DIR=path.join(__dirname,'emu','node_modules','firebase');
const pw=require('playwright');
async function addRoute(ctx){await ctx.addInitScript(()=>{window.__noHome=1});/* old tests start on the map, not the home page */
  await ctx.route(/^https:\/\/www\.gstatic\.com\/firebasejs\/10\.12\.2\/(.+\.js)$/,r=>{
  const f=path.join(DIR,path.basename(new URL(r.request().url()).pathname));
  if(!fs.existsSync(f))return r.abort();r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(f)})});
  await ctx.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//,r=>r.fulfill({status:200,contentType:'text/css',body:''}))}
const launch=pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch=async(...a)=>{const b=await launch(...a);
  const nc=b.newContext.bind(b);b.newContext=async(...o)=>{const c=await nc(...o);await addRoute(c);return c};
  b.newPage=async(...o)=>{const c=await b.newContext(...o);const p=await c.newPage();return p};return b};
