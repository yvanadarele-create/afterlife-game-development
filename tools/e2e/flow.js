// Run: sh tools/e2e/prepare.sh <dir>, serve <dir> on :8765, then: node tools/e2e/<this file> [en|fr]. Screenshots go to the current folder.
// Full new-player flow in a real browser. Usage: node flow.js en|fr
const {chromium}=require('playwright');const L=process.argv[2]||'en';
const log=(...a)=>console.log(...a);
const ok=(c,msg)=>{log((c?'PASS ':'FAIL ')+msg);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:1280,height:760}});const p=await ctx.newPage();const errs=[];
p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
const W=ms=>p.waitForTimeout(ms);const ev=(f,a)=>p.evaluate(f,a);const shot=n=>p.screenshot({path:`fl_${L}_${n}.png`});
const vis=id=>ev(i=>!document.getElementById(i).classList.contains('hide'),id);
const btns=()=>ev(()=>[...document.querySelectorAll('#pbox .ch .btn')].map(b=>({t:b.textContent.trim(),d:b.disabled})));
const clickBtn=async i=>{await p.click(`#pbox .ch .btn[data-i="${i}"]`);await W(300)};
const goto=async(x,z,f,k)=>{await ev(([x,z,f])=>__g.tp(x,z,f),[x,z,f]);if(k)await p.waitForFunction(k=>__g.near&&__g.near.k===k,k,{timeout:20000}).catch(()=>{});else await W(1200)};
const gt=()=>ev(()=>__g.T);const hold=async(keys,gsec)=>{const t0=await gt();for(const k of keys)await p.keyboard.down(k);await p.waitForFunction(([t0,s])=>__g.T-t0>=s,[t0,gsec],{timeout:60000});for(const k of keys)await p.keyboard.up(k)};
const ptxt=()=>ev(()=>document.getElementById('pTxt').getAttribute('aria-label')||'');
await p.goto('http://localhost:8765/index.html');await ev(()=>localStorage.clear());await p.reload();
await p.waitForFunction(()=>window.__g&&__g.CHAR.ready,null,{timeout:90000});await W(500);
// 1 language picker
ok((await p.$$('#mbox [data-l]')).length===2,'first-run language picker shows 2 languages');await shot('01_lang');
await p.click(`#mbox [data-l="${L}"]`);await W(300);
ok(await ev(()=>document.documentElement.lang)===L,'html lang = '+L);
log('  title buttons:',(await ev(()=>['bCont','bNew','bSet','bLang','bCred'].map(i=>{const e=document.getElementById(i);return e.textContent.trim()+(e.offsetParent?'':'(hidden)')+(e.disabled?'(disabled)':'')}))).join(' | '));
await shot('02_title');
await p.click('#bCred');await W(300);ok(await vis('modal'),'credits open');await p.keyboard.press('Escape');await W(200);ok(!(await vis('modal')),'Esc closes credits');
await p.click('#bLang');await W(300);ok((await p.$$('#mbox [data-l]')).length===2,'Language button opens picker');await p.click(`#mbox [data-l="${L}"]`);await W(200);
// 2 creator
await p.click('#bNew');await W(900);await shot('03_creator');
log('  creator labels:',(await ev(()=>[...document.querySelectorAll('#cfields label, #cfields h4, #cfields .lab')].slice(0,6).map(e=>e.textContent.trim()).join(', '))));
await p.fill('#cName',L==='fr'?'Élodie':'Ari');await p.click('#cgo');await W(1200);
ok(await vis('cine'),'intro cinematic plays');const c0=await ev(()=>document.getElementById('cineT').textContent);await shot('04_intro');
await p.keyboard.press('Space');await W(900);const c1=await ev(()=>document.getElementById('cineT').textContent);ok(c0!==c1,`Space advances intro ("${c0}" -> "${c1}")`);
await p.click('#cskip');await W(1400);ok(await ev(()=>__g.mode)==='play','skip intro -> play mode');
ok(await ev(()=>__g.curQ()&&__g.curQ().id)==='welcome','first mission = welcome');
log('  tracker:',(await ev(()=>document.getElementById('trk').innerText)).replace(/\n+/g,' / '));
log('  hint:',(await ev(()=>document.getElementById('hint').innerText)).replace(/\n+/g,' '));
await shot('05_play');
// 3 movement
const z0=await ev(()=>__g.ppos.z);const t0=await gt();await hold(['KeyW'],1.2);const z1=await ev(()=>__g.ppos.z);const dtg=await gt()-t0;
ok(Math.abs(z1-z0)>1.2,`W moves the player (${Math.abs(z0-z1).toFixed(2)} m in ${dtg.toFixed(2)} s game time)`);
await p.keyboard.down('ShiftLeft');await p.keyboard.down('KeyW');{const t1=await gt();await p.waitForFunction(t1=>__g.T-t1>=1,t1,{timeout:60000})}const sp=await ev(()=>Math.hypot(__g.vel.x,__g.vel.z));await p.keyboard.up('KeyW');await p.keyboard.up('ShiftLeft');
ok(sp>4,`Shift runs (speed ${sp.toFixed(2)} m/s)`);await p.waitForFunction(()=>Math.hypot(__g.vel.x,__g.vel.z)<.05,null,{timeout:30000});
await p.keyboard.press('Space');await W(160);const air=await ev(()=>({g:__g.onGround,y:__g.ppos.y}));ok(!air.g&&air.y>.2,`Space jumps (height ${air.y.toFixed(2)} m)`);
await W(300);log('  Jump clip weight mid-air:',(await ev(()=>__g.player.userData.w&&__g.player.userData.w.Jump||0)).toFixed(2));
ok(await p.waitForFunction(()=>__g.onGround,null,{timeout:30000}).then(()=>true,()=>false),'player lands');
const y0=await ev(()=>__g.yaw);await p.mouse.move(640,380);await p.mouse.down();await p.mouse.move(780,380,{steps:8});await p.mouse.up();await W(200);
ok(Math.abs(await ev(()=>__g.yaw)-y0)>.1,'mouse drag rotates camera');
log('  hint now:',(await ev(()=>document.getElementById('hint').innerText)).replace(/\n+/g,' '));
// 4 Seren
const sv=await ev(()=>{const o=__g.npcObj.seren.ch.position;return [o.x,o.z]});await goto(sv[0],sv[1]+1.8,Math.PI,'nseren');
ok(await ev(()=>__g.near&&__g.near.npc)==='seren','Seren is the nearest interactable');
log('  prompt:',(await ev(()=>document.getElementById('prompt').innerText)).replace(/\n+/g,' '));await shot('06_prompt');
await p.keyboard.press('KeyE');await W(600);ok(await vis('panel'),'E opens dialogue');
log('  Seren:',(await ptxt()).slice(0,120));log('  choices:',(await btns()).map(x=>x.t).join(' | '));await shot('07_seren');
for(let k=0;k<8&&!(await ev(()=>__g.S.flags.welcomed));k++){await p.keyboard.press('Digit1');await W(450)}
ok(await ev(()=>__g.S.flags.welcomed),'welcome dialogue completes');ok(!!(await ev(()=>__g.S.ambition)),'ambition chosen: '+await ev(()=>__g.S.ambition));
for(let k=0;k<3&&await vis('panel');k++){await p.keyboard.press('Escape');await W(300)}
await W(400);ok(await ev(()=>__g.curQ().id)==='first','next mission "first" active');
log('  banner:',(await ev(()=>document.getElementById('qbanner').innerText)).replace(/\n+/g,' / '));
log('  tracker:',(await ev(()=>document.getElementById('trk').innerText)).replace(/\n+/g,' / '));await shot('08_mission');
// J / I menus
await W(600);await p.keyboard.press('KeyJ');await W(400);ok(await vis('journal'),'J opens missions');await shot('09_journal');
await p.keyboard.press('KeyI');await W(400);log('  journal now:',(await ev(()=>document.getElementById('jbody').innerText)).slice(0,140).replace(/\n+/g,' / '));await shot('10_character');
await p.keyboard.press('Escape');await W(300);ok(!(await vis('journal')),'Esc closes journal');
// 5 home check-in
await goto(-34,25.6,Math.PI,'shome');ok(await ev(()=>__g.near&&__g.near.k)==='shome','at Halcyon entrance');await p.keyboard.press('KeyE');await W(500);
log('  home choices:',(await btns()).map(x=>x.t).join(' | '));
await clickBtn(0);ok(await ev(()=>__g.S.freeNights)===3,'checked in with 3 free nights');
for(let k=0;k<3&&await vis('panel');k++){await p.keyboard.press('Escape');await W(300)}
// checking in takes you into your room; walk back out through its door
await p.waitForFunction(()=>__g.AREA.id==='home',null,{timeout:20000}).catch(()=>{});ok(await ev(()=>__g.AREA.id)==='home','check-in opens your room');await shot('08b_room');
await goto(0,4.6,0,'shome_exit');await p.keyboard.press('KeyE');await p.waitForFunction(()=>__g.AREA.id==='crown',null,{timeout:20000});ok(true,'left the room');
// 6 Kai hire + shift: walk into the café, then talk to Kai behind the counter
await goto(34.6,0,Math.PI/2,'scafe');ok(await ev(()=>__g.near&&__g.near.k)==='scafe','at café entrance');await p.keyboard.press('KeyE');
await p.waitForFunction(()=>__g.AREA.id==='cafe',null,{timeout:20000});ok(true,'entered the café');await W(1200);
await goto(0,-1.4,Math.PI,'scafe_counter');ok(await ev(()=>__g.near&&__g.near.k)==='scafe_counter','at the café counter');await p.keyboard.press('KeyE');await W(500);
log('  café choices:',(await btns()).map(x=>x.t+(x.d?'(off)':'')).join(' | '));
await clickBtn(0);ok(await ev(()=>__g.S.job.hired),'hired by Kai');log('  Kai:',(await ptxt()).slice(0,100));
await clickBtn(0);await clickBtn(0);
for(let k=0;k<6;k++){const want=await ev(()=>document.querySelector('#pbox .order b')?.textContent);if(!want)break;
 const bs=await btns();const i=bs.findIndex(x=>x.t.endsWith(want));await clickBtn(i<0?0:i)}
await W(300);ok(await ev(()=>__g.S.job.shifts)===1,'shift completed');log('  shift result:',(await ptxt()).replace(/\n+/g,' '));
await shot('11_shift');await p.keyboard.press('Digit1');await W(500);
ok(await ev(()=>__g.S.qi)>=2,'mission "first" complete (qi='+await ev(()=>__g.S.qi)+')');
log('  money',await ev(()=>__g.S.money),'stage',await ev(()=>__g.S.stage),'banner:',(await ev(()=>document.getElementById('qbanner').innerText)).replace(/\n+/g,' / '));
// 7 pause, settings, live language switch
await W(300);await p.keyboard.press('Escape');await W(300);ok(await vis('pause'),'Esc opens pause');await shot('12_pause');
await p.click('#pSet');await W(400);ok(await vis('settings'),'settings open');const other=L==='en'?'fr':'en';
const lb=await p.$(`#sbody [data-lang="${other}"]`);if(lb){await lb.click();await W(400)}else log('  (no language button in settings)');
ok(await ev(()=>document.documentElement.lang)===other,'language switches live to '+other);
log('  tracker after switch:',(await ev(()=>document.getElementById('trk').innerText)).replace(/\n+/g,' / ').slice(0,140));await shot('13_switched');
if(lb){await p.click(`#sbody [data-lang="${L}"]`);await W(300)}
await p.click('#sDone');await W(300);await p.click('#pSave');await W(300);
const before=await ev(()=>JSON.stringify({q:__g.S.qi,m:__g.S.money,a:__g.S.ambition,n:__g.S.name,f:__g.S.freeNights}));
await p.reload();await p.waitForFunction(()=>window.__g&&__g.CHAR.ready,null,{timeout:90000});await W(600);
ok(!(await vis('modal')),'no language prompt after reload (preference saved)');ok(await ev(()=>document.documentElement.lang)===L,'language persisted');
await p.click('#bCont');await W(1600);const after=await ev(()=>JSON.stringify({q:__g.S.qi,m:__g.S.money,a:__g.S.ambition,n:__g.S.name,f:__g.S.freeNights}));
ok(before===after,'Continue restores save '+after);ok(await ev(()=>__g.mode)==='play','back in play');await shot('14_continue');
const miss=await ev(()=>__g.miss.filter(x=>/i18n|missing|translation/i.test(x)));ok(miss.length===0,'no missing-translation warnings '+miss.slice(0,5).join(';'));
ok(errs.length===0,'no page/console errors '+errs.slice(0,5).join(' || '));
await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,400));process.exitCode=2});
