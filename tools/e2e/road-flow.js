// Run: sh tools/e2e/prepare.sh <dir>, serve <dir> on :8765, then: node tools/e2e/road-flow.js [en|fr]
// The parts of the Golden Road that road.js skips, on the real screen: the door in The Crown, saving and resuming
// inside a world, falling, the story at the last door, the reward, and starting the world again.
import {createRequire} from 'node:module';const {chromium}=createRequire(import.meta.url)('playwright');const L=process.argv[2]||'en';
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+L+' '+m);if(!c)process.exitCode=1};
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:960,height:540}})).newPage();const errs=new Set();p.on('pageerror',e=>errs.add(e.message));
await p.addInitScript(l=>{if(!localStorage.getItem('afterlife.settings.v1'))localStorage.setItem('afterlife.settings.v1',JSON.stringify({lang:l,quality:'low',textSpeed:'instant',hints:false}))},L);
const ev=(f,a)=>p.evaluate(f,a),until=(f,m)=>p.waitForFunction(f,null,{timeout:25000}).then(()=>ok(true,m),async()=>ok(false,m+' '+await ev(()=>JSON.stringify([AREA.id,rd.hp,rd.dead,ppos.x,ppos.z,S.road]))));
const ready=()=>p.waitForFunction(()=>window.__g&&__g.CHAR.ready,null,{timeout:90000});
await p.goto('http://localhost:8765/');await ready();await p.waitForTimeout(500);await p.click('#bNew');await p.waitForTimeout(300);await p.click('#cgo');await p.waitForTimeout(500);await p.click('#cskip');await p.waitForTimeout(400);
await ev(()=>{S.tut.done=true;__g.tp(7.6,12.6,0)});await until(()=>near&&/road/.test(near.k),'the door in The Crown offers a way in');
await p.keyboard.press('e');await until(()=>document.getElementById('rGo'),'the door opens the map of five worlds');await p.click('#rGo');await until(()=>AREA.id==='forest','the forest opens');
await ev(()=>{S.road.run.step=3;S.road.run.cp=[6,-6,3.14];save()});await p.reload();await ready();await p.waitForTimeout(500);await p.click('#bCont');
await until(()=>AREA.id==='forest'&&S.road.run.step===3&&document.body.classList.contains('road'),'a reload resumes in the forest');
await ev(()=>{rd.hp=1;rd.inv=0;rd.roll=null;roadHurt(50,ppos.x,ppos.z+1)});await until(()=>!rd.dead&&rd.hp===100&&S.road.run.falls===1&&Math.hypot(ppos.x-6,ppos.z+6)<4,'a fall leads back to the checkpoint with full health');
await ev(()=>{S.road.run.step=5;roadBegin();__g.tp(0,-98.3,3.14)});await until(()=>near&&/rf_door/.test(near.k),'the last door can be used');await p.keyboard.press('e');
for(const n of [1,3,1]){await p.waitForFunction(n=>panelOpen&&document.querySelectorAll('#pbox .ch .btn').length===n,n,{timeout:15000});await p.click('#pbox .ch .btn')}
await until(()=>AREA.id==='crown'&&S.road.lv===1&&S.road.run===null&&!document.body.classList.contains('road')&&modalOpen,'the end: back home, first world done');ok(await ev(()=>S.money===140),'reward of 80 Aur paid');
await ev(()=>{closeModal();roadEnter()});await until(()=>AREA.id==='forest'&&S.road.run.step===0&&rd.hp===120,'the world can be played again, with more health');
await ev(()=>roadHome());await until(()=>AREA.id==='crown'&&S.road.run,'leaving early keeps the journey');
ok(!errs.size,'no errors '+[...errs].join(' | '));const miss=await ev(()=>__g.miss.filter(m=>/missing/.test(m)));ok(!miss.length,'no missing text '+miss);await b.close();
