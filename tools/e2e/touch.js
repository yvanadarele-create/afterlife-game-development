// Run: sh tools/e2e/prepare.sh <dir>, serve <dir> on :8765, then: node tools/e2e/<this file> [en|fr]. Screenshots go to the current folder.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForFunction(()=>window.__g&&__g.CHAR.ready,null,{timeout:90000});
await p.tap('#mbox [data-l="fr"]');await p.tap('#bNew');await p.waitForTimeout(800);await p.tap('#cgo');await p.waitForTimeout(800);await p.tap('#cskip');await p.waitForTimeout(1200);
const r=id=>p.evaluate(i=>{const e=document.getElementById(i);if(!e||!e.offsetParent)return null;const b=e.getBoundingClientRect();return[b.left|0,b.top|0,b.right|0,b.bottom|0]},id);
const R={};for(const i of ['qbanner','hint','trk','tbtns','tools','joy','stat'])R[i]=await r(i);console.log(JSON.stringify(R));
const ov=(a,b)=>a&&b&&a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];const ks=Object.keys(R);for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++)if(ov(R[ks[i]],R[ks[j]]))console.log('OVERLAP',ks[i],ks[j]);
await p.screenshot({path:'ex_touch2.png'});console.log('errs',errs.length);await b.close()})();
