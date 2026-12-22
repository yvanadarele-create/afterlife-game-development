// Run: sh tools/e2e/prepare.sh <dir>, serve <dir> on :8765, then: node tools/e2e/app.js. Screenshots go to the current folder.
// Installable app (PWA): manifest and icons load, the service worker takes control, the game reopens offline,
// the install button shows only where installing is possible, and the phone layout keeps HUD pieces apart.
const {chromium,devices}=require('playwright');const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const URL0='http://localhost:8765/index.html';
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
// 1 desktop: manifest, icons, service worker, offline start
{const c=await b.newContext({viewport:{width:1280,height:760}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(URL0);await p.waitForFunction(()=>window.__g&&__g.CHAR.ready,null,{timeout:120000});
 const man=await p.evaluate(async()=>{const l=document.querySelector('link[rel=manifest]');const m=await (await fetch(l.href)).json();
  const icons=await Promise.all(m.icons.map(async i=>{const r=await fetch(new URL(i.src,l.href));const bm=await createImageBitmap(await r.blob());return r.ok&&bm.width===+i.sizes.split('x')[0]}));return {m,icons}});
 ok(man.m.display==='fullscreen'&&man.m.start_url==='/'&&man.m.short_name==='Afterlife','manifest: full screen app named Afterlife');
 ok(man.icons.length===4&&man.icons.every(Boolean),'all 4 manifest icons load at their stated size');
 ok(await p.evaluate(()=>!!document.querySelector('link[rel=apple-touch-icon]')&&!!document.querySelector('meta[name=apple-mobile-web-app-capable]')),'iPhone home-screen tags present');
 await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload();await p.waitForFunction(()=>window.__g&&__g.CHAR.ready,null,{timeout:120000});
 ok(await p.evaluate(()=>!!navigator.serviceWorker.controller),'service worker controls the page after reload');
 ok(await p.evaluate(()=>document.getElementById('bInstall').classList.contains('hide')),'desktop without an install offer: install button hidden');
 await c.setOffline(true);await p.reload();await p.waitForFunction(()=>window.__g&&__g.CHAR.ready,null,{timeout:120000}).catch(()=>{});
 ok(await p.evaluate(()=>!!(window.__g&&__g.CHAR.ready)),'game reopens offline with characters loaded');await p.screenshot({path:'app_offline.png'});
 await c.setOffline(false);
 await p.evaluate(()=>{const e=new Event('beforeinstallprompt');e.prompt=()=>{window.__prompted=1};e.userChoice=Promise.resolve({outcome:'accepted'});dispatchEvent(e)});
 ok(await p.evaluate(()=>!document.getElementById('bInstall').classList.contains('hide')),'install offer from the browser shows the install button');
 await p.click('#mbox [data-l="en"]').catch(()=>{});await p.click('#bInstall');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>window.__prompted===1),'install button opens the browser install prompt');
 ok(errs.length===0,'no page errors (desktop) '+errs.join(' | '));await c.close()}
// 2 iPhone portrait: install instructions and layout
{const c=await b.newContext({...devices['iPhone 13']});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(URL0);await p.waitForFunction(()=>window.__g&&__g.CHAR.ready,null,{timeout:120000});await p.tap('#mbox [data-l="fr"]');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>!document.getElementById('bInstall').classList.contains('hide')),'iPhone Safari: install button shown');
 await p.tap('#bInstall');await p.waitForTimeout(400);const txt=await p.evaluate(()=>document.getElementById('mbox').textContent);
 ok(/Partager/.test(txt)&&/écran d'accueil/.test(txt),'iPhone: Add to Home Screen steps shown in French');await p.screenshot({path:'app_ios_steps.png'});
 await p.evaluate(()=>document.querySelector('#mbox [data-close]').click());await p.tap('#bNew');await p.waitForTimeout(900);
 await p.evaluate(()=>document.getElementById('cgo').click());await p.waitForTimeout(800);await p.evaluate(()=>{const s=document.getElementById('cskip');s&&s.click()});await p.waitForTimeout(2500);
 const r=id=>p.evaluate(i=>{const e=document.getElementById(i);if(!e||!e.offsetParent)return null;const b=e.getBoundingClientRect();return[b.left|0,b.top|0,b.right|0,b.bottom|0]},id);
 const R={};for(const i of ['stat','trk','tools','hint','tbtns','joy','wallet','side'])R[i]=await r(i);
 const W=await p.evaluate(()=>innerWidth);const ov=(a,b)=>a&&b&&a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];const bad=[];
 const ks=Object.keys(R);for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++)if(ks[i]!=='side'&&ks[j]!=='side'&&ov(R[ks[i]],R[ks[j]]))bad.push(ks[i]+'/'+ks[j]);
 ok(bad.length===0,'portrait HUD pieces do not overlap '+bad.join(' '));
 ok(Object.values(R).every(v=>!v||(v[0]>=0&&v[2]<=W)),'nothing sticks out past the screen edge');
 ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scrolling');
 await p.screenshot({path:'app_portrait.png'});ok(errs.length===0,'no page errors (iPhone) '+errs.join(' | '));await c.close()}
await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,300));process.exitCode=2});
