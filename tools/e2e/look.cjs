// Visual check of characters, light and movement. Run like the other e2e scripts (see prepare.sh):
//   node tools/e2e/look.cjs <output folder> [quality: high|medium|low]
// Writes the same set of screenshots every time, so two versions of the game can be compared side by side.
const {chromium}=require('playwright');const fs=require('fs');const OUT=process.argv[2]||'look',Q=process.argv[3]||'medium';fs.mkdirSync(OUT,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1280,height:760}})).newPage();const errs=[];
p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
const W=ms=>p.waitForTimeout(ms),ev=(f,a)=>p.evaluate(f,a),shot=n=>p.screenshot({path:`${OUT}/${n}.png`,timeout:90000});
await p.goto('http://localhost:8765/index.html');await ev(q=>{localStorage.clear();localStorage.setItem('afterlife.settings.v1',JSON.stringify({lang:'en',quality:q,hints:false}))},Q);await p.reload();
await p.waitForFunction(()=>window.__g&&__g.CHAR.ready,null,{timeout:90000});await W(1500);await shot('00_title');
await p.click('#bNew');await W(1500);
const pick=o=>ev(o=>{Object.assign(CL,o);cFields();cBuild();cRot=0},o);
await shot('01_creator_body');await p.click('#cFace');await W(2500);await shot('02_face_f');
await pick({skin:'#64402a',hair:'Curly volume',hairColor:'#1b1420',eyes:'#5a3a22',makeup:'Bold lip'});await W(1500);await shot('03_face_f_deep');
await pick({frame:'Masculine',body:'Athletic',skin:'#c08259',hair:'Textured',hairColor:'#1b1420',eyes:'#5a3a22',makeup:'None'});await W(1500);await shot('04_face_m');
await p.click('#cFull');await W(2500);await shot('05_body_m');
await pick({frame:'Feminine',body:'Athletic',skin:'#93603d',hair:'High pony',hairColor:'#1b1420',makeup:'Soft glow',outfit:'luxe'});await W(1200);await shot('06_body_f_luxe');
await p.fill('#cName','Ari');await p.click('#cgo');await W(800);await p.click('#cskip');await W(1500);
await ev(()=>{S.min=10*60;S.tut.done=true;document.getElementById('hud').style.visibility='hidden'});await W(1500);await shot('07_play_day');
// run cycle seen from the side: drive the character straight from the page so frames are comparable
await ev(()=>{camD=3.2;yaw=yaw+Math.PI/2;pitch=.12});await p.keyboard.down('KeyD');
for(let i=0;i<4;i++){await W(500);await shot('08_run_'+i)}await p.keyboard.up('KeyD');await W(900);
await ev(()=>{const c=npcObj.seren.ch.position;ppos.set(c.x+.2,0,c.z+1.6);face=Math.PI;yaw=Math.PI;pitch=.05;camD=2});await W(1500);await shot('09_npc');
await ev(()=>{S.min=20.5*60;camD=4.6;pitch=.2;ppos.set(0,0,22)});await W(1500);await shot('10_night');
await ev(()=>{S.min=10*60;ppos.set(4,0,-28);yaw=Math.PI;pitch=.1});await W(1500);await shot('11_academy');
await ev(()=>{enterArea('cafe')});await W(2500);await shot('12_cafe');
await ev(()=>{enterArea('verdant')});await W(2500);await shot('13_verdant');
// cost of one frame: draw calls and triangles do not depend on this machine, unlike the time
console.log(JSON.stringify(await ev(()=>({calls:renderer.info.render.calls,tris:renderer.info.render.triangles,programs:renderer.info.programs.length,textures:renderer.info.memory.textures}))));
console.log(errs.length?'ERRORS '+errs.slice(0,6).join('\n'):'no errors');await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.log('CRASH',e.message.slice(0,500));process.exit(2)});
