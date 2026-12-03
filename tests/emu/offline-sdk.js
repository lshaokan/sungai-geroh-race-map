// Optional: for machines that can't reach www.gstatic.com (e.g. sandboxes), serve the Firebase SDK from
// tests/emu/node_modules instead.  One-time: (cd tests/emu && npm install --no-save firebase@10.12.2)
// Then run any browser test with:  NODE_OPTIONS="--require ./emu/offline-sdk.js" node permissions.js ...
const path=require('path'),fs=require('fs');const pw=require('playwright');
const dir=path.join(__dirname,'node_modules','firebase');
const hook=async ctx=>{await ctx.route(/^https:\/\/www\.gstatic\.com\/firebasejs\/[^/]+\/(firebase-[a-z-]+\.js)$/,r=>{
  const f=path.join(dir,r.request().url().split('/').pop());fs.existsSync(f)?r.fulfill({path:f,contentType:'application/javascript'}):r.continue()});return ctx};
const launch=pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch=async(...a)=>{const b=await launch(...a);const nc=b.newContext.bind(b),np=b.newPage.bind(b);
  b.newContext=async(...x)=>hook(await nc(...x));b.newPage=async(...x)=>{const c=await b.newContext(...x);return c.newPage()};return b};
