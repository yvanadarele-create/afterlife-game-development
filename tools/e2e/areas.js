// Run: sh tools/e2e/prepare.sh <dir>, serve <dir> on :8765, then: node tools/e2e/areas.js [en|fr]. Screenshots go to the current folder.
// Visit every area, screenshot it, check routing and travel.
const {chromium}=require('playwright');const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1280,height:760}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
const W=ms=>p.waitForTimeout(ms);const ev=(f,a)=>p.evaluate(f,a);const L=process.argv[2]||'en';
await p.goto('http://localhost:8765/index.html');await ev(()=>localStorage.clear());await p.reload();await p.waitForFunction(()=>window.__g&&__g.CHAR.ready,null,{timeout:90000});
await p.click(`#mbox [data-l="${L}"]`);await p.click('#bNew');await W(800);await p.click('#cgo');await W(800);await p.click('#cskip');await W(1500);
await ev(()=>{__g.S.flags.welcomed=1;__g.S.qi=1;__g.S.money=200;__g.S.min=11*60});await W(400);
const go=async(id,pos)=>{await ev(([id,pos])=>__g.enterArea(id,pos),[id,pos]);await p.waitForFunction(id=>__g.AREA.id===id&&!document.getElementById('fade').classList.contains('on'),id,{timeout:20000});await W(1800)};
// walk into the café through its door spot
await ev(()=>__g.tp(34.6,0,Math.PI/2));await p.waitForFunction(()=>__g.near&&__g.near.k==='scafe',null,{timeout:20000});await p.keyboard.press('KeyE');
await p.waitForFunction(()=>__g.AREA.id==='cafe',null,{timeout:20000});await W(1800);ok(true,'E at the café door enters the café interior');
ok(await ev(()=>__g.npcObj.kai.ch.visible),'Kai is inside the café');await p.screenshot({path:`ar_${L}_cafe.png`});
const tp=await ev(()=>__g.targetPos());ok(!!tp,'objective marker inside the café: '+JSON.stringify(tp));
await ev(()=>{const s=__g.SPOTS.find(x=>x.id==='cafe_exit');__g.tp(s.p[0],s.p[1]-.5,0)});await p.waitForFunction(()=>__g.near&&__g.near.k==='scafe_exit',null,{timeout:20000});
await p.keyboard.press('KeyE');await p.waitForFunction(()=>__g.AREA.id==='crown',null,{timeout:20000});await W(800);ok(Math.abs(await ev(()=>__g.ppos.x)-34.6)<1,'exit puts you back at the café door');
for(const id of ['academy','atelier','home']){await go(id);await p.screenshot({path:`ar_${L}_${id}.png`});ok(await ev(id=>__g.AREA.id===id,id),'interior '+id)}
await go('crown',[0,57,Math.PI]);
await ev(()=>__g.tp(0,59,0));await p.waitForFunction(()=>__g.near&&__g.near.k==='sgate',null,{timeout:20000});await p.keyboard.press('KeyE');await W(600);
const gb=await ev(()=>[...document.querySelectorAll('#pbox .ch .btn')].map(b=>b.textContent.trim()+(b.disabled?'(off)':'')));console.log('  gate:',gb.join(' | '));
await p.click('#pbox .ch .btn[data-i="0"]');await p.waitForFunction(()=>__g.AREA.id==='verdant',null,{timeout:20000});await W(2500);ok(true,'ferry to the Verdant Reaches');
await p.screenshot({path:`ar_${L}_verdant1.png`});
const mt=await ev(()=>__g.targetPos());const dock=await ev(()=>__g.SPOTS.find(x=>x.id==='v_dock').p);ok(mt&&Math.hypot(mt[0]-dock[0],mt[2]-dock[1])<.1,'marker routes back via the ferry dock');
await ev(()=>{__g.tp(10,30,Math.PI*1.25)});await W(2500);await p.screenshot({path:`ar_${L}_verdant2.png`});
await ev(()=>{__g.tp(-26,-16,Math.PI*1.2)});await W(2500);await p.screenshot({path:`ar_${L}_verdant3.png`});
await ev(()=>{const o=__g.npcObj.tamsin.ch.position;__g.tp(o.x,o.z+1.8,Math.PI)});await W(1500);ok(await ev(()=>__g.near&&__g.near.npc)==='tamsin','Tamsin is in the fields');
await go('azure');await p.screenshot({path:`ar_${L}_azure1.png`});
await ev(()=>{__g.tp(-20,-14,Math.PI*.8)});await W(2500);await p.screenshot({path:`ar_${L}_azure2.png`});
await ev(()=>{__g.tp(50,4,Math.PI*.7)});await W(2500);await p.screenshot({path:`ar_${L}_azure3.png`});
await p.keyboard.press('KeyM');await W(500);ok(await ev(()=>!document.getElementById('modal').classList.contains('hide')),'M opens the world map');await p.screenshot({path:`ar_${L}_map.png`});await p.keyboard.press('Escape');
// speed
await ev(()=>__g.tp(0,-10,0));await W(500);await p.keyboard.down('KeyW');{const t1=await ev(()=>__g.T);await p.waitForFunction(t1=>__g.T-t1>=1,t1,{timeout:60000})}
const js=await ev(()=>Math.hypot(__g.vel.x,__g.vel.z));await p.keyboard.down('ShiftLeft');{const t1=await ev(()=>__g.T);await p.waitForFunction(t1=>__g.T-t1>=1,t1,{timeout:60000})}
const ss=await ev(()=>Math.hypot(__g.vel.x,__g.vel.z));await p.keyboard.up('ShiftLeft');await p.keyboard.up('KeyW');ok(js>5&&ss>7.5,`default jog ${js.toFixed(2)} m/s, sprint ${ss.toFixed(2)} m/s`);
// reload keeps the area
await ev(()=>__g.save());await p.reload();await p.waitForFunction(()=>window.__g&&__g.CHAR.ready,null,{timeout:90000});await p.click('#bCont');await W(1500);
ok(await ev(()=>__g.AREA.id)==='azure','save/reload keeps you on the Azure Coast');
ok(errs.length===0,'no errors '+errs.slice(0,4).join(' | '));await b.close()})().catch(e=>{console.log('CRASH',e.message.slice(0,300));process.exitCode=2});
