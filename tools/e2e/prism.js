// Run: sh tools/e2e/prepare.sh <dir>, serve <dir> on :8765, then: node tools/e2e/prism.js [en|fr]. Screenshots go to the current folder.
// Movement speed, the skybridge to the Prism Quarter, and every new place there: courier depot, food court, salon,
// boutique colourways, gym, park and lofts. Each step checks game state, not just that a panel opened.
const {chromium}=require('playwright');const L=process.argv[2]||'en';
const ok=(c,msg)=>{console.log((c?'PASS ':'FAIL ')+msg);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:1280,height:760}})).newPage();const errs=[];
p.on('pageerror',e=>errs.push('PAGEERR '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
const W=ms=>p.waitForTimeout(ms);const ev=(f,a)=>p.evaluate(f,a);const shot=n=>p.screenshot({path:`pq_${L}_${n}.png`});
const vis=id=>ev(i=>!document.getElementById(i).classList.contains('hide'),id);
const btns=()=>ev(()=>[...document.querySelectorAll('#pbox .ch .btn')].map(b=>({t:b.textContent.trim(),d:b.disabled})));
const clickBtn=async i=>{await p.click(`#pbox .ch .btn[data-i="${i}"]`);await W(400)};
const gt=()=>ev(()=>__g.T);
const hold=async(keys,gsec)=>{const t0=await gt();for(const k of keys)await p.keyboard.down(k);await p.waitForFunction(([t0,s])=>__g.T-t0>=s,[t0,gsec],{timeout:60000});for(const k of keys)await p.keyboard.up(k)};
const area=()=>ev(()=>__g.AREA.id);
const at=async(a,id,dx=0,dz=0)=>{await ev(([a,id,dx,dz])=>{const s=__g.SPOTS.find(x=>x.a===a&&x.id===id);__g.tp(s.p[0]+dx,s.p[1]+dz)},[a,id,dx,dz]);
 await p.waitForFunction(id=>__g.near&&__g.near.k==='s'+id,id,{timeout:15000}).catch(()=>{})};
const use=async(a,id)=>{await at(a,id);for(let k=0;k<4&&!(await vis('panel'));k++){await p.keyboard.press('KeyE');await W(700)}
 if(!(await vis('panel')))await shot('nouse_'+id);return vis('panel')};
const close=async()=>{for(let k=0;k<4&&await vis('panel');k++){await p.keyboard.press('Escape');await W(250)}};
const enterTo=async id=>{await ev(id=>__g.enterArea(id,id==='crown'?[0,12,0]:undefined),id);await p.waitForFunction(id=>__g.AREA.id===id,id,{timeout:15000});await W(500)};

await p.goto('http://localhost:8765/index.html');await ev(()=>localStorage.clear());await p.reload();
await p.waitForFunction(()=>window.__g&&__g.CHAR.ready,null,{timeout:90000});
await p.click(`#mbox [data-l="${L}"]`);await W(300);await p.click('#bNew');await W(900);
await p.fill('#cName','Ari');await p.click('#cgo');await W(1200);if(await p.$('#cskip'))await p.click('#cskip').catch(()=>{});await W(1500);
await ev(()=>{const S=__g.S;S.tut.done=true;S.flags.welcomed=1;S.qi=2});await W(300);
ok(await ev(()=>__g.S.money)===60,'new game starts with 60 Aur');

// 1 movement: default jog, Shift sprint, both measured in game seconds on open ground
await ev(()=>__g.tp(0,40,0));await ev(()=>__g.setYaw(Math.PI));await W(400);
let p0=await ev(()=>[__g.ppos.x,__g.ppos.z]);await hold(['KeyW'],2.5);let p1=await ev(()=>[__g.ppos.x,__g.ppos.z]);
const jog=Math.hypot(p1[0]-p0[0],p1[1]-p0[1])/2.5;ok(jog>=5.5,`default run speed ${jog.toFixed(1)} m/s (>= 5.5)`);
await ev(()=>__g.tp(0,40,0));await W(400);p0=await ev(()=>[__g.ppos.x,__g.ppos.z]);await hold(['ShiftLeft','KeyW'],2.5);p1=await ev(()=>[__g.ppos.x,__g.ppos.z]);
const spr=Math.hypot(p1[0]-p0[0],p1[1]-p0[1])/2.5;ok(spr>=8.5,`sprint speed ${spr.toFixed(1)} m/s (>= 8.5)`);
ok(errs.length===0,'no page errors while moving');

// 2 skybridge into the Prism Quarter
await at('crown','bridge');ok(await ev(()=>__g.near&&__g.near.k==='sbridge'),'skybridge prompt shows at the sign');await p.keyboard.press('KeyE');
await p.waitForFunction(()=>__g.AREA.id==='prism',null,{timeout:15000}).catch(()=>{});
ok(await area()==='prism','E at the skybridge sign enters the Prism Quarter');
ok(await ev(()=>!!__g.S.visited.prism),'Prism Quarter counted as visited');await W(800);await shot('01_arrive');

// 3 courier: take a parcel, reach the drop, get paid
ok(await use('prism','depot'),'courier depot opens');const db=await btns();ok(db.length>=1&&!db[0].d,'take-a-delivery button enabled');await shot('02_depot');
await clickBtn(0);const job=await ev(()=>__g.S.cour.job);ok(!!job&&job.pay>=10,`delivery taken: ${job&&job.id} in ${job&&job.a}, pays ${job&&job.pay}`);
ok(await ev(()=>!!__g.targetPos()),'tracker has a route marker for the delivery');
if(job){const m0=await ev(()=>__g.S.money);if(await area()!==job.a)await enterTo(job.a);
 await ev(j=>__g.tp(j.p[0]+.5,j.p[1]+.5),job);await p.waitForFunction(()=>!__g.S.cour.job,null,{timeout:10000}).catch(()=>{});
 const m1=await ev(()=>__g.S.money);ok(m1-m0>=job.pay,`delivery paid ${m1-m0} Aur (base ${job.pay})`);ok(await ev(()=>__g.S.cour.runs)===1,'delivery counted');await W(600);await shot('03_paid')}
if(await area()!=='prism')await enterTo('prism');

// 4 food court
await ev(()=>{__g.S.hunger=30});const m2=await ev(()=>__g.S.money);
ok(await use('prism','foodcourt'),'food court opens');await clickBtn(0);
ok(await ev(m=>__g.S.money===m-5,m2),'noodles cost 5 Aur');ok(await ev(()=>__g.S.hunger>=60),'noodles fill hunger');await close();

// 5 salon: new hairstyle and colour
await ev(()=>{__g.S.money=200});const h0=await ev(()=>__g.S.look.hair);
ok(await use('prism','salon'),'salon opens');await shot('04_salon');await clickBtn(0);
const hb=await btns();const free=hb.findIndex(x=>!x.d);await clickBtn(free);
ok(await ev(h=>__g.S.look.hair!==h,h0),'salon changed the hairstyle');ok(await ev(()=>__g.S.money===180),'hairstyle cost 20 Aur');await close();

// 6 boutique: colourways, then buy an outfit
ok(await use('prism','boutique'),'boutique opens');let bb=await btns();await shot('05_boutique');
await clickBtn(bb.length-2);bb=await btns();ok(bb.length===12,'colour panel lists 10 colourways + back + leave');
await clickBtn(3);ok(await ev(()=>__g.S.look.cw===3),'colourway applied to the outfit');await close();
await use('prism','boutique');bb=await btns();const buy=bb.findIndex(x=>!x.d);const m3=await ev(()=>__g.S.money);await clickBtn(buy);
ok(await ev(m=>__g.S.money<m,m3),'bought a boutique outfit');ok(await ev(()=>__g.S.owned.length>=4),'outfit added to wardrobe');await close();await shot('06_outfit');

// 7 gym, park, plaza, lofts
ok(await use('prism','gym'),'gym opens');await clickBtn(0);ok(await ev(()=>__g.S.skills.Physical>0),'gym training gives Physical XP');await close();
ok(await use('prism','park'),'park opens');await close();
ok(await use('prism','prismplaza'),'Prism landmark opens');await close();
await ev(()=>{__g.S.money=400});ok(await use('prism','lofts'),'lofts open');await clickBtn(0);ok(await ev(()=>!!__g.S.flags.loft),'moved into a loft');await close();
ok(await use('prism','lofts'),'lofts reopen');bb=await btns();ok(bb.length===3&&!bb[0].d,'loft offers sleep + wardrobe');await close();

// 8 back over the bridge
await use('prism','p_bridge');await p.waitForFunction(()=>__g.AREA.id==='crown',null,{timeout:15000}).catch(()=>{});
ok(await area()==='crown','skybridge back to The Crown');

// 9 the mission for the district completed
ok(await ev(()=>__g.S.qi)>=3,'"Cross the skybridge" mission complete');
ok(errs.length===0,'no page errors: '+errs.slice(0,3).join(' | '));
await b.close()})();
