// v1.1 hides some 1.0 buttons (Layers, Help, Export in the header; zoom levels; the bin; the dock for viewers).
// The older tests click those buttons, so preload this to show them again while the same app logic runs:
//   node -r ./v10-compat.js permissions.js "$ADMIN_CODE"
// It also serves the Firebase SDK from tests/emu/node_modules when gstatic can't be reached (set FIREBASE_SDK_DIR).
const pw=require('playwright');const fs=require('fs');
const SDK=process.env.FIREBASE_SDK_DIR||'';
const CSS=['html .tl #bLayers','html .tl #bHelp','html .tl #bFeed:not([hidden])'].join(',')+'{display:grid!important}'+
 'html .tl #bExport{display:inline-flex!important}html .vstack,html .clrstack{display:flex!important}'+
 'html body.viewer #bMe:not([hidden]){display:inline-flex!important}html body.viewer #dock{display:grid!important}html #bJoin{display:none!important}html .tc .rib{display:block!important}';
const launch=pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch=async(...a)=>{const b=await launch(...a);const nc=b.newContext.bind(b);
 b.newContext=async(...o)=>{const c=await nc(...o);
  if(SDK)await c.route(/gstatic\.com\/firebasejs\/10\.12\.2\/(.*\.js)/,r=>{const f=r.request().url().split('/').pop();r.fulfill({body:fs.readFileSync(SDK+'/'+f),contentType:'application/javascript'})});
  await c.addInitScript(css=>{document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=css;document.head.appendChild(s)})},CSS);return c};
 b.newPage=async(...o)=>{const c=await b.newContext(...o);return c.newPage()};return b};
