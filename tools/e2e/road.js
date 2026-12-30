// Run: sh tools/e2e/prepare.sh <dir>, serve <dir> on :8765, then: node tools/e2e/road.js [runs per skill]
// Plays the whole first world of the Golden Road, from its first step to the door, with automated players
// of three skill levels. The rules run without drawing, so a ten-minute run takes seconds. Automated players only
// estimate difficulty: they react late and miss warnings on purpose, but they are not people.
import {createRequire} from 'node:module';const {chromium}=createRequire(import.meta.url)('playwright');
const N=+process.argv[2]||4;const ONLY=process.argv[3];const SK={new:{p:.4,j:.2,gap:.6,greed:.55},average:{p:.66,j:.13,gap:.42,greed:.35},good:{p:.88,j:.07,gap:.32,greed:.15}};
const run=async(b,name,k)=>{const p=await (await b.newContext({viewport:{width:320,height:200}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));
 await p.addInitScript(()=>localStorage.setItem('afterlife.settings.v1',JSON.stringify({lang:'en',quality:'low',textSpeed:'instant',hints:false,music:0,sfx:0})));
 await p.goto('http://localhost:8765/');await p.waitForFunction(()=>window.__g&&__g.CHAR.ready,null,{timeout:120000});
 await p.click('#bNew');await p.waitForTimeout(300);await p.click('#cgo');await p.waitForTimeout(500);await p.click('#cskip');await p.waitForTimeout(400);
 const r=await p.evaluate(({sk,seed0})=>{let sd=seed0;Math.random=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  window.requestAnimationFrame=()=>0;const later=[];let clk=0;window.setTimeout=(f,ms)=>{later.push([clk+(ms||0)/1000,f]);return later.length};
  roadEnter();window.roadAnim=()=>{};window.roadHud=()=>{};const lv=AREAS.forest.lv,log=[],plan=new Map();let atkT=0,stuck=0,lx=0,lz=0,hits=0,strafe=1;const dt=1/30,G=(a=0,s=1)=>(Math.sqrt(-2*Math.log(Math.random()+1e-9))*Math.cos(6.283*Math.random()))*s+a;
  const oh=roadHurt;window.roadHurt=(d,x,z)=>{const r=oh(d,x,z);if(r!==false)hits++;return r};
  const go=(x,z,run_)=>{const d=Math.hypot(x-ppos.x,z-ppos.z);down.clear();if(d<.5)return true;yaw=yawS=Math.atan2(x-ppos.x,z-ppos.z)+(stuck>.4?strafe*1.2:0);down.add(bindsOf('forward')[0]);if(run_)down.add(bindsOf('run')[0]);return false};
  const travel=(x,z)=>{// follow the path between glades, then walk straight
   if(Math.hypot(x-ppos.x,z-ppos.z)<9)return go(x,z);const nook=Math.hypot(x+21,z-6)<9,inNook=Math.hypot(ppos.x+21,ppos.z-6)<10;if(inNook&&!nook)return go(2,11.5);if(nook)return ppos.x>-1&&Math.hypot(ppos.x-14,ppos.z-14)<18&&!(ppos.x<2&&ppos.z>8&&ppos.z<13)?go(0,10.6):Math.hypot(ppos.x-14,ppos.z-14)<18?go(-14,7.6):ppos.x<4&&ppos.z<14?go(-21,6):travel(14,14);const a=alongRoute(ppos.x,ppos.z),b=alongRoute(x,z);if(Math.abs(a-b)<9)return go(x,z);const q=routePoint(a+Math.sign(b-a)*5);return go(q[0],q[1],1)};
  let stepWas='',t0=0;const stepT={};let end=false,fallsAt={};
  while(!end&&clk<1500){const R=S.road.run,st=roadStep();if(st!==stepWas){stepT[stepWas]=clk-t0;t0=clk;stepWas=st}
   for(let i=later.length-1;i>=0;i--)if(later[i][0]<=clk){const f=later.splice(i,1)[0][1];f()}
   if(panelOpen)closePanel();if(modalOpen)closeModal();
   const foes=rd.en.filter(e=>e.st!=='dead'&&e.st!=='idle');let act=false;
   if(!rd.dead){
    // warnings: each one is noticed or missed once, then answered at the right moment plus some error
    for(const e of foes){const p=e.ch.position,d=Math.hypot(p.x-ppos.x,p.z-ppos.z);let imp=null,key=null;if(e.type==='shade'&&e.st==='wind'&&d<4){key='w'+clk.toFixed(1);imp=e.wd-e.t+.08}
     if(e.type==='keeper'&&!e.sub){const f2=e.phase===2;if(e.st==='sweep'&&d<5.5)imp=(e.n?.42:f2?.6:.72)-e.t+.1;if(e.st==='slam'&&d<6)imp=(f2?.8:.95)-e.t+.12;if(e.st==='charge')imp=(f2?.8:1)-e.t+Math.max(0,d-1.7)/16}
     const id=imp==null?null:e.st+(e.n||0);if(id==null){if(plan.has(e)&&plan.get(e).id)plan.set(e,{})}else{let P=plan.get(e);if(!P||P.id!==id){P={id,see:Math.random()<sk.p,at:clk+imp-.16+G(0,sk.j)};plan.set(e,P)}if(P.see){act=act||P.at-clk<.45;if(clk>=P.at&&!P.done){P.done=1;const a=Math.atan2(ppos.x-p.x,ppos.z-p.z)+(e.st==='charge'?1.5:e.st==='slam'?.6:1.2)*(Math.random()<.5?1:-1);yaw=yawS=a;down.clear();down.add(bindsOf('forward')[0]);roadDodge();if(e.st==='slam')P.jump=1}}}}
    for(const F of rd.fx)if(F.wave&&!F.bot){const d=Math.hypot(ppos.x-F.x,ppos.z-F.z)-F.r;if(d>0&&d<9.5*.2+G(0,sk.j*4)){F.bot=1;if(Math.random()<sk.p)jumpBuf=.15}}else if(!F.wave&&!F.o.own&&!F.o.len){if(F.bot==null)F.bot=Math.random()<sk.p?.25+sk.j:9;const d=Math.hypot(ppos.x-F.g.position.x,ppos.z-F.g.position.z);if(d<F.o.r+.3&&F.t>F.bot){act=true;const a=Math.atan2(ppos.x-F.g.position.x,ppos.z-F.g.position.z);yaw=yawS=a;down.clear();down.add(bindsOf('forward')[0]);down.add(bindsOf('run')[0])}}
    for(const s of rd.shots)if(!s.back){const d=Math.hypot(s.g.position.x-ppos.x,s.g.position.z-ppos.z);if(s.bot==null)s.bot=Math.random()<sk.p?1+Math.random()*.6+sk.j*G():-1;if(s.bot>0&&d<8.5*(.12+sk.j*.5)+1.2){s.bot=-1;Math.random()<.5?roadAttack():roadDodge()}}
    atkT-=dt;const hurtBloom=rd.hp<roadMax()*.4&&lv.blooms.map(b=>[b,Math.hypot(b.x-ppos.x,b.z-ppos.z)]).filter(b=>!b[0].t&&b[1]<(foes.length?12:30)).sort((a,b)=>a[1]-b[1])[0];
    if(!act&&hurtBloom)go(hurtBloom[0].x,hurtBloom[0].z,1);
    else if(!act&&foes.length){foes.sort((a,b)=>Math.hypot(a.ch.position.x-ppos.x,a.ch.position.z-ppos.z)-Math.hypot(b.ch.position.x-ppos.x,b.ch.position.z-ppos.z));const e=foes[0],p=e.ch.position,d=Math.hypot(p.x-ppos.x,p.z-ppos.z);
      if(rd.li>=100&&d<5)roadBurst();const danger=(e.st==='wind'||['sweep','slam','charge'].includes(e.st))&&Math.random()>sk.greed;
      if(d>2.2)go(p.x,p.z,d>5);else{down.clear();if(atkT<=0&&!danger){roadAttack();atkT=sk.gap*(.7+Math.random()*.6)}}}
    else if(!act){// solve the clues the way a player who has read them does; newer players also guess
     const use=(x,z,r,f)=>{if(Math.hypot(x-ppos.x,z-ppos.z)<r){down.clear();f()}else travel(x,z)};
     if(st==='first')travel(-7,62);else if(st==='stones'){if(!R.read[0])use(lv.clues[0].x,lv.clues[0].z,2.6,()=>readClue(0));else if(R.got<3){const k=R.order[R.got],s=lv.stones.find(q=>q.k===k)||lv.stones[0];use(s.x,s.z,2.5,()=>{const w=lv.stones.filter(q=>!q.on);touchStone(Math.random()<.12*(1-sk.p)*3?w[0]:s)})}}
     else if(st==='key'){if(R.key)use(lv.gates[1].x,lv.gates[1].z,3.4,()=>roadAdvance());else if(!R.read[1])use(lv.clues[1].x,lv.clues[1].z,2.6,()=>readClue(1));else{const left=[0,1,2,3,4,5].filter(i=>!R.dug[i]);if(R.aim==null||R.dug[R.aim])R.aim=Math.random()<sk.p?R.tree:left[Math.floor(Math.random()*left.length)];const h=lv.hollows[R.aim];use(h.x,h.z,2.9,()=>searchTree(R.aim))}}
     else if(st==='lamps'){if(!R.read[2])use(lv.clues[2].x,lv.clues[2].z,2.6,()=>readClue(2));else{const l=lv.lamps.filter(l=>l.t<=0).sort((a,b)=>Math.hypot(a.x-ppos.x,a.z-ppos.z)-Math.hypot(b.x-ppos.x,b.z-ppos.z))[0];if(l)use(l.x,l.z,2.2,()=>lightLamp(l))}}
     else if(st==='boss')travel(0,-68);else{travel(0,-98);if(Math.hypot(ppos.x,ppos.z+98)<2)end=true}}}
   if(Math.hypot(ppos.x-lx,ppos.z-lz)<.02&&down.size)stuck+=dt;else stuck=Math.max(0,stuck-dt*.5);if(stuck>2){strafe*=-1;stuck=.5}lx=ppos.x;lz=ppos.z;
   const f0=R.falls,d=dt*roadTime(dt);T+=d;updatePlayer(d);roadTick(d);clk+=dt;if(R.falls>f0){fallsAt[st]=(fallsAt[st]||0)+1}}
  stepT[stepWas]=clk-t0;delete stepT[''];const R=S.road.run;for(const k in stepT)stepT[k]=Math.round(stepT[k]);return{end,min:+(clk/60).toFixed(1),falls:R.falls,fallsAt,hits,stepT,at:end?'':JSON.stringify({key:R.key,tree:R.tree,aim:R.aim,dug:R.dug,rd:R.read,yaw:yaw.toFixed(2),stuck})+stepWas+' '+ppos.x.toFixed(1)+','+ppos.z.toFixed(1)+' foes '+rd.en.map(e=>e.type+e.st)}},{sk:SK[name],seed0:1000+k*7919+name.length*31});
 await p.context().close();return Object.assign({name,k,errs},r)};
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const jobs=[];for(const n in SK)if(!ONLY||n===ONLY)for(let k=0;k<N;k++)jobs.push([n,k]);const out=[];await Promise.all([0,1,2,3].map(async()=>{while(jobs.length){const j=jobs.shift();out.push(await run(b,...j))}}));await b.close();
let bad=0;for(const n in SK){if(ONLY&&n!==ONLY)continue;const r=out.filter(o=>o.name===n).sort((a,b)=>a.k-b.k);r.forEach(o=>{if(!o.end||o.errs.length)bad++;console.log(o.end&&!o.errs.length?'PASS':'FAIL',n,JSON.stringify(o))});const m=k=>(r.reduce((s,o)=>s+o[k],0)/r.length).toFixed(1);console.log(`  ${n}: finished ${r.filter(o=>o.end).length}/${r.length}, ${m('min')} min of play, ${m('falls')} falls, ${m('hits')} hits taken on average`)}
process.exitCode=bad?1:0;
