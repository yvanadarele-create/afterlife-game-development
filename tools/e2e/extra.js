// Run: sh tools/e2e/prepare.sh <dir>, serve <dir> on :8765, then: node tools/e2e/<this file> [en|fr]. Screenshots go to the current folder.
// Settings, remapping, text size, tracker, v1 save migration, touch layout.
const {chromium}=require('playwright');const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:1280,height:760}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const W=ms=>p.waitForTimeout(ms);const ev=(f,a)=>p.evaluate(f,a);const vis=id=>ev(i=>!document.getElementById(i).classList.contains('hide'),id);
const gt=()=>ev(()=>__g.T);const waitG=async s=>{const t0=await gt();await p.waitForFunction(([t0,s])=>__g.T-t0>=s,[t0,s],{timeout:60000})};
// --- v1 save migration: a stage-1 save that had met Seren and reached main step 3
await p.goto('http://localhost:8765/index.html');
await ev(()=>{localStorage.clear();localStorage.setItem('afterlife.settings.v1',JSON.stringify({lang:'fr'}));
 const S=JSON.parse(JSON.stringify(__g.S||{}));});
const v1=await ev(()=>{const look={species:'Human',frame:'Masculine',body:'Classic',face:'Classic',features:'Natural',skin:2,eyes:0,hair:'Swept',hairC:0,makeup:'None',acc:'None',outfit:'street',anim:'Relaxed'};
 const npc=k=>({v:k==='lio'?-5:4,met:k==='seren'||k==='kai',last:0,mem:[]});
 const d={v:1,name:'Vétéran',look,day:3,min:600,money:88,energy:70,hunger:60,rep:2,stage:1,main:3,skills:{Intelligence:0,Creativity:0,Physical:0,Social:30,Business:40,Survival:0,Magic:0},owned:['street'],
  job:{hired:true,shifts:2,rank:0},edu:{enrolled:false,lessons:0,passed:false,failDay:0},rel:Object.fromEntries(['seren','kai','lio','mira','vasko','nova'].map(k=>[k,npc(k)])),
  food:0,foodOut:null,flags:{rented:1},log:[{d:1,t:'Old text memory'}],pos:[0,22],debt:0,run:0};
 localStorage.setItem('afterlife.save.v1',JSON.stringify(d));return true});
await p.reload();await p.waitForFunction(()=>window.__g&&__g.CHAR.ready,null,{timeout:90000});await W(500);
ok(await ev(()=>document.documentElement.lang)==='fr','saved language (fr) applied on boot, no picker');
ok(await ev(()=>{const e=document.getElementById('bCont');return !!e.offsetParent&&!e.disabled}),'Continue visible for an existing save');
await p.click('#bCont');await W(1500);
const m=await ev(()=>({v:__g.S.v,qi:__g.S.qi,q:__g.curQ()&&__g.curQ().id,w:!!__g.S.flags.welcomed,tut:__g.S.tut.done,name:__g.S.name,mode:__g.mode}));
ok(m.mode==='play'&&m.v===3&&m.qi===3&&m.w&&m.tut&&m.name==='Vétéran','v1 save migrates and loads: '+JSON.stringify(m));
await p.keyboard.press('KeyJ');await W(300);await p.click('#jtabs [data-t="memories"]');await W(300);
ok((await ev(()=>document.getElementById('jbody').innerText)).includes('Old text memory'),'legacy text memories still shown');await p.keyboard.press('Escape');await W(300);
// --- remap jump from Space to KeyF
await p.keyboard.press('Escape');await W(300);await p.click('#pSet');await W(300);await p.click('#stabs [data-t="controls"]');await W(300);
await p.click('#sbody [data-bind="jump"]');await W(200);await p.keyboard.press('KeyW');await W(300);
const msg=await ev(()=>document.getElementById('bindMsg').textContent);console.log('  swap message:',msg);
ok(await ev(()=>__g.SET.binds.jump==='KeyW'&&__g.SET.binds.forward==='Space'),'choosing a taken key swaps the two actions');
ok(/Space|Espace/.test(msg)&&msg.length>10,'swap is announced to the player');
await p.click('#sbody #sReset');await W(300);ok(await ev(()=>Object.keys(__g.SET.binds).length===0),'reset restores default keys');
await p.click('#sbody [data-bind="jump"]');await W(200);await p.keyboard.press('KeyF');await W(300);
ok(await ev(()=>__g.SET.binds.jump==='KeyF'),'jump remapped to F');
await p.click('#sbody [data-bind="jump"]');await W(200);await p.keyboard.press('Escape');await W(300);
ok(await vis('settings'),'Esc while waiting for a key cancels the remap (does not close settings)');
await p.screenshot({path:'ex_controls.png'});
await p.click('#sDone');await W(200);await p.click('#pRes');await W(400);
await p.keyboard.press('KeyF');await waitG(.12);ok(!(await ev(()=>__g.onGround)),'F now jumps');await p.waitForFunction(()=>__g.onGround,null,{timeout:30000});
await waitG(.3);await p.keyboard.press('Space');await waitG(.12);ok(await ev(()=>__g.onGround),'Space no longer jumps after remap');
// --- text size
await p.keyboard.press('Escape');await W(300);await p.click('#pSet');await W(300);
const z0=await ev(()=>getComputedStyle(document.documentElement).getPropertyValue('--ui').trim());
await p.click('#sbody [data-set="textSize"][data-v="xl"]');await W(300);
const z1=await ev(()=>getComputedStyle(document.documentElement).getPropertyValue('--ui').trim());ok(z0!==z1,`text size changes UI scale (${z0} -> ${z1})`);
await p.screenshot({path:'ex_textxl.png'});
await p.click('#sbody [data-set="textSize"][data-v="m"]');await p.click('#sDone');await W(200);await p.click('#pRes');await W(400);
// --- tracker minimise persists
await p.click('#trk .min, #trk [aria-label]').catch(()=>{});await W(400);
const tm=await ev(()=>__g.SET.trackerMin);ok(tm===true,'tracker minimises');
await p.reload();await p.waitForFunction(()=>window.__g&&__g.CHAR.ready,null,{timeout:90000});await p.click('#bCont');await W(1200);
ok(await ev(()=>__g.SET.trackerMin&&JSON.stringify(__g.SET.binds.jump).includes('KeyF')),'tracker state and remap persist after reload');
// --- touch layout
const tctx=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true});const tp=await tctx.newPage();tp.on('pageerror',e=>errs.push('touch: '+e.message));
await tp.goto('http://localhost:8765/index.html');await tp.waitForFunction(()=>window.__g&&__g.CHAR.ready,null,{timeout:90000});
await tp.tap('#mbox [data-l="en"]');await tp.tap('#bNew');await tp.waitForTimeout(800);await tp.tap('#cgo');await tp.waitForTimeout(800);await tp.tap('#cskip');await tp.waitForTimeout(1500);
ok(await tp.evaluate(()=>document.body.classList.contains('touch')&&!!document.getElementById('joy').offsetParent&&!!document.getElementById('tbE').offsetParent),'touch layout shows joystick and buttons');
ok(/joystick/i.test(await tp.evaluate(()=>document.getElementById('hint').innerText)),'touch hint uses touch wording');
await tp.screenshot({path:'ex_touch.png'});
ok(errs.length===0,'no page errors '+errs.join(' | '));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,300));process.exitCode=2});
