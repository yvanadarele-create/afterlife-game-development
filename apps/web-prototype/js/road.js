/* AFTERLIFE — the Golden Road: a journey through five worlds, one level at a time.
   This file holds the rules: clues, doors, opponents, combat, checkpoints and the story of the road.
   Scenery is in worlds.js. game.js calls the road* functions below at a few marked points.

   Difficulty is meant to be hard but fair: every enemy attack is announced before it lands, only two
   Hollow attack at once, falling costs time and nothing else, and after repeated falls in one place
   Lumi quietly shields the player (see roadShield). All numbers to tune are in RT. */
const WORLDS5=[{id:'forest',c:'#6fbf86',live:1},{id:'stone',c:'#b9ab97'},{id:'future',c:'#7fd0ff'},{id:'alpine',c:'#a9d8ff'},{id:'canaan',c:'#ffd257'}];
const RT={hp:100,hpUp:20,heal:40,atk:[12,12,22],range:2.7,arc:1.35,roll:.46,rollSp:10.5,inv:[.03,.36],rollCd:.18,burst:34,burstR:5.5,burstNeed:100,perHit:9,perDodge:14,
 shade:{hp:76,dmg:19,sp:4.6,wind:.6,rec:.8,reach:2.1,see:13},weeper:{hp:40,dmg:16,sp:2.8,wind:.75,rec:1.4,reach:15,see:19},
 keeper:{hp:780,see:15,sweep:24,slam:28,charge:28,root:18,sp:3.1},lamp:20,tokens:2};
const RSTEPS=['first','stones','key','lamps','boss','door'];
const rd={en:[],pool:[],shots:[],fx:[],hp:100,li:0,atk:null,queue:0,roll:null,cd:0,inv:0,hurt:0,dead:0,shake:0,slow:0,face:null,near:0,msgs:[],msgT:0,t:0,built:false,music:0,combo:0,comboT:0,fight:0};
const roadOn=()=>!!(S&&AREA.level);
const roadRun=()=>S.road.run;
const roadStep=()=>RSTEPS[roadRun().step];
function roadFix(s){if(!s)return s;s.road=Object.assign({lv:0,best:{},run:null,follow:1},s.road||{});return s}
const roadMax=()=>RT.hp+S.road.lv*RT.hpUp;
// quiet help after falling again and again at the same checkpoint
const roadShield=()=>{const f=roadRun()?roadRun().cpFalls:0;return f>=6?.55:f>=3?.75:1};

/* ================= SCREEN PARTS ================= */
document.head.insertAdjacentHTML('beforeend',`<style>
.rh{display:none}body.road .rh{display:block}body.road #stat .en,body.road #stat .hu,body.road #stat .st,body.road #amb,body.road #wallet{display:none}
.hb.hp i{background:linear-gradient(90deg,#d8344f,#ff8a7a)}.hb.li i{background:linear-gradient(90deg,#d99a2a,#ffe9a0)}.hb.li.full{box-shadow:0 0 12px rgba(255,214,110,.8)}
#rSkills{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);gap:8px}body.road #rSkills{display:flex}body.touch.road #rSkills{display:none}
#rSkills div{width:58px;height:58px;border-radius:12px;border:1px solid var(--line);background:rgba(20,12,50,.72);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;position:relative;overflow:hidden}
#rSkills svg,#rtb svg{width:26px;height:26px;fill:none;stroke:var(--gold);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}#rSkills kbd{font-size:11px;padding:0 5px}
#rSkills .off{opacity:.5}#rSkills .rdy{border-color:#ffe9a0;box-shadow:0 0 16px rgba(255,214,110,.7)}
#rBoss{position:absolute;top:18px;left:50%;transform:translateX(-50%);width:min(520px,44vw);text-align:center;font-family:Unbounded;font-size:14px;text-shadow:0 2px 6px #000}#rBoss .hb{height:12px;margin-top:6px}#rBoss.off{display:none!important}
#rSub{position:absolute;left:50%;top:66px;transform:translateX(-50%);max-width:min(550px,92vw);text-align:center;font-size:17px;padding:9px 18px;border-radius:12px;background:rgba(8,6,20,.66);opacity:0;transition:opacity .35s}#rSub b{color:var(--gold);font-weight:600}
body.road:not(.touch) #prompt{bottom:96px}body.road:not(.touch) #hint{bottom:160px}
#rHurt{position:fixed;inset:0;pointer-events:none;z-index:9;opacity:0;background:radial-gradient(ellipse at center,rgba(120,0,10,0) 45%,rgba(150,10,20,.75))}
#rtb{position:absolute;right:92px;bottom:76px;gap:10px;flex-direction:column;pointer-events:auto}body.road:not(.touch) #rtb{display:none}body.touch.road #rtb{display:flex}#rtb .btn{width:64px;height:64px;border-radius:50%;padding:0;background:var(--glass);display:flex;align-items:center;justify-content:center}#rtb #rtA{width:78px;height:78px;margin-left:-14px;border-color:var(--gold)}
.rroad{display:flex;flex-direction:column;gap:8px;margin:12px 0}.rroad>div{display:grid;grid-template-columns:44px 1fr auto;gap:12px;align-items:center;border:1px solid var(--line);border-radius:12px;padding:10px 12px}.rroad i{width:44px;height:44px;border-radius:50%;display:block}.rroad span{display:block;font-size:13.5px;opacity:.85}.rroad em{font-style:normal;font-size:13px;color:var(--gold);text-align:right}.rroad .later{opacity:.55;margin:0;font-size:inherit;white-space:normal}
#trk .rc{border-top:1px solid var(--line);margin-top:9px;padding-top:7px}#trk .rc button{border:1px solid var(--line);background:none;border-radius:8px;padding:4px 10px;font-size:12.5px;min-height:32px;margin-top:5px}
#trk .cl{white-space:pre-line;font-style:italic;font-size:13px;color:#ffe9b8;border-left:2px solid var(--gold);padding-left:9px;margin:6px 0}
@media(max-width:1150px){#rBoss{width:26vw}}
@media(max-height:520px){#rtb{flex-direction:row;bottom:130px;right:74px}#rtb .btn,#rtb #rtA{width:54px;height:54px;margin:0}#rSub{font-size:15px;top:auto;bottom:70px;max-width:46vw}#rBoss{top:10px;width:34vw}}
@media(max-width:600px) and (orientation:portrait){#rtb{right:86px;bottom:70px}body.touch.road #prompt{bottom:348px}#rSub{top:auto;bottom:290px;font-size:15px;width:calc(100% - 24px)}#rBoss{top:178px;width:calc(100% - 40px)}}
</style>`);
{const I={a:'<svg viewBox="0 0 24 24"><path d="M19 3l2 2L9 17l-3 1 1-3zM5 16l3 3M3 21l3-3"/></svg>',d:'<svg viewBox="0 0 24 24"><path d="M3 12h11M10 7l5 5-5 5M19 5v14"/></svg>',b:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>'};
 $('stat').querySelector('.info').insertAdjacentHTML('beforeend',`<div class="hb hp rh"><i id="rHp"></i><span><b data-i18n="road.hp">Health</b> <em id="rHpN"></em></span></div><div class="hb li rh" id="rLiB"><i id="rLi"></i><span><b data-i18n="road.li">Light</b> <em id="rLiN"></em></span></div>`);
 $('hud').insertAdjacentHTML('beforeend',`<div id="rSkills" class="rh"><div id="rsA">${I.a}<kbd></kbd></div><div id="rsD">${I.d}<kbd></kbd></div><div id="rsB">${I.b}<kbd></kbd></div></div><div id="rBoss" class="rh off"><span id="rBossN"></span><div class="hb hp"><i id="rBossH"></i></div></div><div id="rSub" class="rh" aria-live="polite"></div>
 <div id="rtb" class="rh"><button class="btn" id="rtB">${I.b}</button><button class="btn" id="rtD">${I.d}</button><button class="btn" id="rtA">${I.a}</button></div>`);
 document.body.insertAdjacentHTML('beforeend','<div id="rHurt"></div>');
 for(const [id,k,f] of [['rtA','act.attack',()=>roadAttack()],['rtD','act.dodge',()=>roadDodge()],['rtB','act.burst',()=>roadBurst()]]){$(id).dataset.i18nAria=k;$(id).onpointerdown=e=>{e.preventDefault();f()}}
 $('pQuit').insertAdjacentHTML('beforebegin','<button class="btn hide" id="pRoad" data-i18n="road.leave">Leave this world</button>');$('pRoad').onclick=()=>{closePause();roadHome()};I18N.apply()}
function roadSay(k,v){rd.msgs.push([k,v])}
function roadLines(dt){const el=$('rSub');if(rd.msgT>0){rd.msgT-=dt;if(rd.msgT<=.35)el.style.opacity=0;return}const m=rd.msgs.shift();if(!m)return;const s=t(m[0],m[1]);el.innerHTML=`<b>${esc(t(m[0].startsWith('road.k.')?'road.keeper':'road.lumi'))}</b> ${esc(s)}`;el.style.opacity=1;rd.msgT=2.2+s.length*.052}

/* ================= SOUND ================= */
let rNoise=null;
function rWhoosh(f0,f1,dur,vol,q=1){if(!AC)return;if(!rNoise){rNoise=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=rNoise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const t0=AC.currentTime,s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();s.buffer=rNoise;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f0,t0);b.frequency.exponentialRampToValueAtTime(f1,t0+dur);g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(vol,t0+dur*.25);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);s.connect(b);b.connect(g);g.connect(sfxBus);s.start(t0,Math.random()*.5);s.stop(t0+dur)}
function rThud(f0,vol,dur=.3){if(!AC)return;const t0=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.frequency.setValueAtTime(f0,t0);o.frequency.exponentialRampToValueAtTime(f0*.35,t0+dur);g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);o.connect(g);g.connect(sfxBus);o.start(t0);o.stop(t0+dur)}
const RS={swing:()=>rWhoosh(500,2200,.2,.35),hit:()=>{rThud(170,.5,.16);rWhoosh(2600,700,.14,.4,2)},hurt:()=>{rThud(95,.8,.35);rWhoosh(700,160,.25,.35)},roll:()=>rWhoosh(300,900,.34,.25),slam:()=>{rThud(62,1,.7);rWhoosh(220,60,.6,.6,.7)},wind:()=>rWhoosh(160,420,.5,.2,3),burst:()=>{rThud(120,.7,.5);[72,79,84,91].forEach((n,i)=>tone(f(n),AC?AC.currentTime+i*.03:0,.9,'sine',.1,sfxBus))},open:()=>{rThud(48,.7,1.4);rWhoosh(90,240,1.4,.4,2)},heal:()=>[76,81,88].forEach((n,i)=>tone(f(n),AC?AC.currentTime+i*.07:0,.7,'sine',.09,sfxBus))};
// the forest has its own music: a low drone that gains a pulse while something is hunting you
const RCH=[[38,45,53],[36,43,51],[41,48,56],[33,45,52]];
function roadMusic(){if(!AC||SET.music<=0||AC.state!=='running')return;const now=AC.currentTime;if(now<rd.music-.2)return;const t0=Math.max(now,rd.music),c=RCH[chordI++%4],hot_=rd.fight>0;
 c.forEach((n,i)=>{tone(f(n),t0,4.6,'sine',.075,musicBus);tone(f(n+12)*1.003,t0,4.4,'triangle',.018,musicBus)});
 if(hot_){for(let i=0;i<8;i++){const u=t0+i*.5;tone(f(c[0]-(i%4===3?5:0)),u,.28,'triangle',i%2?.07:.13,musicBus);if(i%2)tone(f(c[i%3]+24),u,.2,'triangle',.03,musicBus,true)}}
 else [0,2,1].forEach((k,i)=>tone(f(c[k]+24),t0+.6+i*1.2,1.3,'sine',.03,musicBus,true));rd.music=t0+4}

/* ================= PARTICLES AND MARKS ================= */
const RP_N=520,rpP=new Float32Array(RP_N*3),rpC=new Float32Array(RP_N*3),rpS=new Float32Array(RP_N),rpV=[];let rpI=0,rPts=null;
function rParts(){if(rPts)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(rpP,3));g.setAttribute('color',new THREE.BufferAttribute(rpC,3));g.setAttribute('sz',new THREE.BufferAttribute(rpS,1));for(let i=0;i<RP_N;i++)rpV.push({x:0,y:0,z:0,l:0,m:1,g:0,s:0});
 rPts=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute vec3 color;attribute float sz;varying vec3 vC;void main(){vC=color;vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=sz*320./max(1.,-v.z);gl_Position=projectionMatrix*v;}',fragmentShader:`varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);gl_FragColor=vec4(vC*a*a*1.5,1.);${OUT_CHUNKS}}`}));rPts.frustumCulled=false;scene.add(rPts)}
const rCol=new THREE.Color();
function puff(x,y,z,n,col,sp,life,size,grav=3,up=1){rCol.set(col);for(let i=0;i<n;i++){const k=rpI=(rpI+1)%RP_N,v=rpV[k],a=Math.random()*6.28,b=Math.random()*2-1,s=sp*(.35+Math.random()*.65),r=Math.sqrt(1-b*b);v.x=Math.cos(a)*r*s;v.y=b*s+up;v.z=Math.sin(a)*r*s;v.l=v.m=life*(.6+Math.random()*.6);v.g=grav;v.s=size*(.6+Math.random()*.8);rpP.set([x,y,z],k*3);rpC.set([rCol.r,rCol.g,rCol.b],k*3)}}
function tickParts(dt){for(let i=0;i<RP_N;i++){const v=rpV[i];if(v.l<=0){rpS[i]=0;continue}v.l-=dt;v.y-=v.g*dt;rpP[i*3]+=v.x*dt;rpP[i*3+1]=Math.max(.03,rpP[i*3+1]+v.y*dt);rpP[i*3+2]+=v.z*dt;const q=1-dt*1.6;v.x*=q;v.z*=q;rpS[i]=v.s*clamp(v.l/v.m*1.6,0,1)}const a=rPts.geometry.attributes;a.position.needsUpdate=a.color.needsUpdate=a.sz.needsUpdate=true}
// a mark on the ground that fills while an attack is coming: get out before it is full
const markGeo=new THREE.CircleGeometry(1,48).rotateX(-Math.PI/2),barGeo=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0,0,.5);
function groundMark(x,z,o){const mk=(op)=>new THREE.MeshBasicMaterial({color:o.c||'#ff5a3a',transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});const g=new THREE.Group();const a=new THREE.Mesh(o.len?barGeo:markGeo,mk(.16)),b=new THREE.Mesh(a.geometry,mk(.3));g.add(a,b);b.position.y=.01;g.position.set(x,.06,z);g.rotation.y=o.ry||0;scene.add(g);
 if(o.len)a.scale.set(o.r*2,1,o.len);else a.scale.set(o.r,1,o.r);const F={g,a,b,o,t:0,d:o.d,done:o.done,own:o.own};rd.fx.push(F);return F}
function shockwave(x,z,R,dmg){const m=new THREE.Mesh(new THREE.RingGeometry(.86,1,64).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffc27a',transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false}));m.position.set(x,.12,z);scene.add(m);rd.fx.push({g:m,wave:1,r:1.4,R,dmg,x,z,t:0,hit:0})}
function killFx(F){scene.remove(F.g);F.g.traverse(o=>{if(o.material)o.material.dispose();if(F.wave&&o.geometry)o.geometry.dispose()})}
function tickFx(dt){for(let i=rd.fx.length-1;i>=0;i--){const F=rd.fx[i];F.t+=dt;let end=false;
  if(F.wave){F.r+=dt*9.5;F.g.scale.set(F.r,1,F.r);F.g.material.opacity=.9*(1-F.r/F.R);const d=Math.hypot(ppos.x-F.x,ppos.z-F.z);if(!F.hit&&Math.abs(d-F.r)<.55&&ppos.y<.32){F.hit=1;roadHurt(F.dmg,F.x,F.z)}if(Math.random()<.8){const a=Math.random()*6.28;puff(F.x+Math.cos(a)*F.r,.1,F.z+Math.sin(a)*F.r,1,'#ffb066',1,.5,.16,2,1.6)}end=F.r>=F.R}
  else{const k=clamp(F.t/F.d,0,1);if(F.own&&(F.own.st==='dead'||F.own.st==='stun')){end=true}else{F.a.material.opacity=.13+.07*Math.sin(F.t*18);if(F.o.len)F.b.scale.set(F.o.r*2,1,F.o.len*k);else F.b.scale.set(F.o.r*k,1,F.o.r*k);if(k>=1){end=true;F.done&&F.done()}}}
  if(end){killFx(F);rd.fx.splice(i,1)}}}

/* ================= BODY POSES FOR FIGHTING =================
   Directions are in the character's own space: x to its left, y up, z forward. Arms are aimed bone by bone
   on top of the running animation, so a character can strike while moving. When the character files have
   clips with the same names (Attack1, Hit, Fall…) those are used for the body instead. */
const V3=(a)=>new THREE.Vector3(a[0],a[1],a[2]).normalize();
const PK=(t,uR,lR,bl,uL,lL,tw,ln)=>({t,v:[uR,lR,bl,uL,lL].map(V3),tw,ln});
const POSES={
 A1:{d:.4,hit:[.1,.22],k:[PK(0,[-.8,.05,-.35],[-.55,.55,-.5],[-.5,.75,-.7],[.4,-.75,.3],[.1,-.1,.9],-.55,.05),PK(.09,[-.85,.1,-.45],[-.6,.5,-.6],[-.5,.6,-.9],[.4,-.7,.4],[0,0,.95],-.75,.08),PK(.17,[-.25,-.12,.95],[.05,-.05,1],[.05,.05,1],[.5,-.7,-.1],[.4,-.2,.6],.1,.18),PK(.25,[.45,-.2,.75],[.9,-.05,.3],[.95,0,-.25],[.5,-.75,-.3],[.4,-.5,.3],.65,.15),PK(.4,[.35,-.45,.6],[.8,-.2,.5],[.8,-.1,.3],[.4,-.8,-.1],[.3,-.6,.4],.4,.08)]},
 A2:{d:.4,hit:[.1,.22],k:[PK(0,[.45,-.15,.7],[.9,.15,.2],[.8,.3,-.6],[.5,-.7,-.2],[.4,-.4,.4],.6,.08),PK(.08,[.5,-.05,.65],[.9,.2,.05],[.6,.4,-.8],[.5,-.7,-.2],[.4,-.4,.4],.75,.08),PK(.17,[-.2,-.05,.95],[-.1,.05,1],[-.1,.05,1],[.4,-.8,.1],[.2,-.3,.7],0,.16),PK(.25,[-.8,-.1,.35],[-.95,0,-.05],[-.9,.05,-.6],[.3,-.8,.4],[0,-.2,.9],-.65,.12),PK(.4,[-.65,-.4,.3],[-.7,-.2,.5],[-.7,.2,.3],[.35,-.8,.3],[.1,-.3,.8],-.35,.05)]},
 A3:{d:.56,hit:[.2,.33],k:[PK(0,[-.35,.7,.2],[-.1,.9,-.3],[0,.6,-.9],[.3,.6,.4],[-.1,.9,0],-.1,-.08),PK(.16,[-.3,.95,-.15],[0,.7,-.7],[0,.05,-1],[.3,.85,.1],[-.2,.8,-.5],-.05,-.22),PK(.27,[-.2,.05,1],[.02,-.2,1],[0,-.15,1],[.25,0,1],[-.1,-.2,1],.05,.32),PK(.36,[-.15,-.5,.85],[.05,-.6,.8],[0,-.55,.85],[.2,-.5,.85],[-.1,-.6,.8],.05,.42),PK(.56,[-.2,-.6,.6],[0,-.4,.8],[0,-.1,.9],[.25,-.7,.4],[0,-.4,.8],0,.12)]},
 BURST:{d:.6,k:[PK(0,[-.3,-.6,.6],[.2,.3,.8],[0,1,.2],[.3,-.6,.6],[-.2,.3,.8],0,.25),PK(.18,[-.2,-.5,.7],[.3,.4,.6],[0,1,.1],[.2,-.5,.7],[-.3,.4,.6],0,.4),PK(.27,[-.85,.45,.1],[-.8,.6,.1],[0,1,0],[.85,.45,.1],[.8,.6,.1],0,-.22),PK(.6,[-.6,-.6,.2],[-.5,-.4,.5],[-.2,.6,.5],[.6,-.6,.2],[.5,-.4,.5],0,0)]},
 TUCK:{d:1,k:[PK(0,[-.3,-.5,.8],[.3,-.2,.8],[.9,0,.2],[.3,-.5,.8],[-.3,-.2,.8],0,.7)]},
 HURT:{d:.34,k:[PK(0,[-.6,-.5,.5],[-.2,.3,.8],[-.5,.6,.3],[.6,-.5,.5],[.2,.3,.8],.25,-.3),PK(.34,[-.35,-.85,.2],[-.2,-.6,.6],[-.3,-.3,.8],[.35,-.85,.2],[.2,-.6,.6],0,0)]},
 EW:{d:1,k:[PK(0,[-.5,-.6,.3],[-.4,-.1,.7],[-.3,.3,.9],[.5,-.6,.3],[.4,-.2,.7],0,.12),PK(1,[-.45,.9,-.25],[-.15,.75,-.65],[.1,.35,-.95],[.55,-.1,.8],[.1,.2,1],-.45,-.18)]},
 ES:{d:.45,k:[PK(0,[-.45,.9,-.25],[-.15,.75,-.65],[.1,.35,-.95],[.55,-.1,.8],[.1,.2,1],-.45,-.18),PK(.13,[-.1,-.1,1],[.15,-.25,.95],[.2,-.3,1],[.6,-.5,-.3],[.5,-.5,.1],.4,.38),PK(.45,[.15,-.6,.7],[.4,-.6,.6],[.5,-.6,.5],[.6,-.6,-.2],[.5,-.6,.2],.45,.3)]},
 EC:{d:1,k:[PK(0,[-.5,-.4,.6],[.2,.4,.8],[0,1,0],[.5,-.4,.6],[-.2,.4,.8],0,.1),PK(1,[-.55,.75,.2],[-.1,.9,.35],[0,1,0],[.55,.75,.2],[.1,.9,.35],0,-.25)]},
 EV:{d:.4,k:[PK(0,[-.55,.75,.2],[-.1,.9,.35],[0,1,0],[.55,.75,.2],[.1,.9,.35],0,-.25),PK(.12,[-.25,.1,1],[0,0,1],[0,0,1],[.25,.1,1],[0,0,1],0,.35),PK(.4,[-.3,-.5,.8],[-.1,-.3,.9],[0,0,1],[.3,-.5,.8],[.1,-.3,.9],0,.2)]},
 SW:{d:.5,k:[PK(0,[-.85,.1,-.45],[-.7,.2,-.7],[-.5,.1,-.9],[.5,-.6,.4],[.1,-.1,1],-.95,.12),PK(.16,[-.2,-.15,.95],[0,-.15,1],[0,-.15,1],[.6,-.6,0],[.5,-.4,.4],.1,.25),PK(.28,[.55,-.15,.7],[.95,-.1,.2],[.95,-.1,-.4],[.6,-.6,-.3],[.5,-.5,.2],.95,.2),PK(.5,[.4,-.4,.6],[.8,-.2,.5],[.8,-.2,.2],[.5,-.7,0],[.4,-.5,.4],.6,.12)]},
 SWW:{d:1,k:[PK(0,[-.5,-.6,.3],[-.5,-.2,.7],[-.5,.3,.7],[.5,-.6,.3],[.4,-.2,.7],-.1,.1),PK(1,[-.85,.1,-.45],[-.7,.2,-.7],[-.5,.1,-.9],[.5,-.6,.4],[.1,-.1,1],-.95,.12)]},
 SMW:{d:1,k:[PK(0,[-.4,-.4,.6],[-.1,.3,.8],[0,.8,.5],[.4,-.4,.6],[-.1,.3,.8],0,.1),PK(1,[-.3,.95,-.2],[0,.75,-.65],[0,.2,-1],[.3,.95,-.2],[-.1,.75,-.65],0,-.3)]},
 SM:{d:.55,k:[PK(0,[-.3,.95,-.2],[0,.75,-.65],[0,.2,-1],[.3,.95,-.2],[-.1,.75,-.65],0,-.3),PK(.13,[-.15,-.45,.9],[.05,-.6,.8],[0,-.6,.8],[.2,-.45,.9],[-.1,-.6,.8],0,.55),PK(.55,[-.2,-.6,.75],[.05,-.6,.75],[0,-.5,.85],[.2,-.6,.75],[-.1,-.6,.75],0,.5)]},
 CH:{d:1,k:[PK(0,[-.6,-.5,-.5],[-.5,-.6,-.4],[-.4,-.2,-.9],[.6,-.5,-.5],[.5,-.6,-.4],0,.75)]},
 STUN:{d:1,k:[PK(0,[-.3,-.9,.3],[-.1,-.8,.5],[-.3,-.7,.6],[.3,-.9,.3],[.1,-.8,.5],0,.6)]}};
const qA=new THREE.Quaternion(),qB=new THREE.Quaternion(),qC=new THREE.Quaternion(),qM=new THREE.Quaternion(),vA=new THREE.Vector3(),vB=new THREE.Vector3(),vC=new THREE.Vector3(),Q0=new THREE.Quaternion(),AX=new THREE.Vector3();
const RBN={uR:'upperarm01R',lR:'lowerarm01R',uL:'upperarm01L',lL:'lowerarm01L',s1:'spine05',s2:'spine03',hR:'wristR',tR:'upperleg01R',tL:'upperleg01L',kR:'lowerleg01R',kL:'lowerleg01L',hd:'head'};
function rBones(ch){const u=ch.userData;if(u.rb)return u.rb;const b=u.rb={};for(const k in RBN)b[k]=ch.getObjectByName(RBN[k]);u.rs=[];return b}
function worldTurn(ch,b){// apply qA (a turn in world space) to a bone
 b.parent.getWorldQuaternion(qC);ch.userData.rs.push([b,b.quaternion.clone()]);qB.copy(qC).invert().multiply(qA).multiply(qC).multiply(b.quaternion);b.quaternion.copy(qB)}
function aim(ch,b,d,w){if(!b)return;b.getWorldQuaternion(qB);vA.set(0,1,0).applyQuaternion(qB).normalize();vB.copy(d).applyQuaternion(qM).normalize();qA.setFromUnitVectors(vA,vB);if(w<1)qA.slerpQuaternions(Q0,qA.clone(),w);worldTurn(ch,b)}
function turn(ch,b,axis,ang){if(!b||!ang)return;AX.set(...axis).applyQuaternion(qM);qA.setFromAxisAngle(AX,ang);worldTurn(ch,b)}
const pose0={v:[0,0,0,0,0].map(()=>new THREE.Vector3()),tw:0,ln:0};
function poseAt(P,t){const k=P.k;let i=0;while(i<k.length-1&&t>=k[i+1].t)i++;const a=k[i],b=k[Math.min(i+1,k.length-1)],r=b===a?0:clamp((t-a.t)/(b.t-a.t),0,1),e=r*r*(3-2*r);for(let j=0;j<5;j++)pose0.v[j].copy(a.v[j]).lerp(b.v[j],e).normalize();pose0.tw=lerp(a.tw,b.tw,e);pose0.ln=lerp(a.ln,b.ln,e);return pose0}
/* called instead of animChar for characters inside a level */
function roadAnim(ch,spd,dt,air){const u=ch.userData;if(u.rs)while(u.rs.length){const r=u.rs.pop();r[0].quaternion.copy(r[1])}
 const model=ch.children[0],p=u.rp;animChar(ch,spd,dt,air);if(!u.skinned)return;const B=rBones(ch);
 model.rotation.x=0;model.position.set(0,0,0);
 if(p&&p.roll!=null){const a=p.roll*Math.PI*2,h=.62;model.rotation.x=a;model.position.set(0,h-h*Math.cos(a)-Math.sin(Math.min(1,p.roll)*Math.PI)*.16,-h*Math.sin(a))}
 if(p&&p.lie){model.rotation.x=-p.lie*1.5;model.position.y=p.lie*.12}
 u.pw=lerp(u.pw||0,p&&p.P?1:0,clamp(dt*(p&&p.P?30:11),0,1));if(p&&p.P){u.lp=p.P;u.lt=p.t}
 const bd=u.bd||(u.bd=new THREE.Vector3(-.15,-.4,.9));let want=vC.set(spd>1?-.35:-.12,spd>1?-.35:-.5,spd>1?-.85:.85);
 if(u.pw>.02&&u.lp){model.getWorldQuaternion(qM);const q=poseAt(POSES[u.lp],u.lt),w=u.pw;turn(ch,B.s1,[1,0,0],q.ln*w*.6);turn(ch,B.s2,[1,0,0],q.ln*w*.4);turn(ch,B.s1,[0,1,0],q.tw*w*.45);turn(ch,B.s2,[0,1,0],q.tw*w*.55);
  aim(ch,B.uR,q.v[0],w);aim(ch,B.lR,q.v[1],w);aim(ch,B.uL,q.v[3],w);aim(ch,B.lL,q.v[4],w);if(p&&p.P)want=q.v[2];
  if(p&&p.roll!=null){const s=Math.sin(Math.min(1,p.roll)*Math.PI);for(const k of['tR','tL'])aim(ch,B[k],vC.clone().set(0,-.35,.95),s);for(const k of['kR','kL'])aim(ch,B[k],vC.clone().set(0,-.9,-.5),s)}}
 bd.lerp(want,clamp(dt*(p&&p.P?60:9),0,1));if(bd.lengthSq()<.01)bd.set(0,1,0);bd.normalize();
 if(u.blade)holdBlade(ch,B)}
function holdBlade(ch,B){const u=ch.userData,b=u.blade;b.visible=ch.visible&&!(u.rp&&u.rp.lie);if(!B.hR)return;ch.children[0].getWorldQuaternion(qM);B.hR.updateWorldMatrix(true,false);vA.setFromMatrixPosition(B.hR.matrixWorld);B.hR.getWorldQuaternion(qB);vB.set(0,1,0).applyQuaternion(qB);const s=ch.scale.x;b.position.copy(vA).addScaledVector(vB,.075*s);
 vB.copy(u.bd).applyQuaternion(qM);b.quaternion.setFromUnitVectors(vA.set(0,1,0),vB);b.scale.setScalar(s)}

/* ================= WEAPONS ================= */
function lightBlade(){const g=new THREE.Group();const m=new THREE.MeshStandardMaterial({color:'#fff3cf',emissive:'#ffc24a',emissiveIntensity:1.25,roughness:.25,metalness:.3});
 const s=new THREE.Shape();s.moveTo(-.034,.1);s.lineTo(-.04,.72);s.lineTo(0,1);s.lineTo(.04,.72);s.lineTo(.034,.1);const b=mesh(new THREE.ExtrudeGeometry(s,{depth:.008,bevelEnabled:true,bevelSize:.006,bevelThickness:.012,bevelSegments:1}),m,true);b.position.z=-.004;g.add(b);
 const h=mesh(new THREE.CylinderGeometry(.017,.02,.2,10),SM('#3a2a20',{roughness:.7}),true);g.add(h);const c=mesh(new THREE.TorusGeometry(.075,.014,8,20,Math.PI),GOLD,true);c.position.y=.1;c.rotation.z=Math.PI;g.add(c);const e=mesh(new THREE.SphereGeometry(.028,12,8),GOLD,true);e.position.y=-.11;g.add(e);
 const gl=glowSprite('#ffcf70',.9,.28);gl.position.y=.55;gl.scale.set(.7,1.5,1);g.add(gl);g.userData.m=m;return g}
function hollowBlade(){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:'#1a1620',emissive:'#ff3a2a',emissiveIntensity:.15,roughness:.5});const s=new THREE.Shape();[[-.03,0],[-.06,.3],[-.02,.42],[-.055,.62],[.02,.95],[.03,.6],[.05,.5],[.02,.3],[.035,0]].forEach((p,i)=>s[i?'lineTo':'moveTo'](p[0],p[1]));const b=mesh(new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false}),m,true);g.add(b);g.userData.m=m;return g}
function keeperClub(){const g=new THREE.Group(),lv=AREAS.forest.lv;const b=mesh(trunkGeo(1.35,.05,.05,9,8),lv.barkM,true);b.scale.set(1.2,-1,1.2);b.position.y=1.25;g.add(b);const m=new THREE.MeshStandardMaterial({color:'#6a5a3a',emissive:'#ff9a3a',emissiveIntensity:.2,map:wTex('rock',1,1)});const r=mesh(rockGeo(2,4),m,true);r.scale.set(.2,.27,.2);r.position.y=1.24;g.add(r);g.userData.m=m;return g}
const TRN=16;let trail=null;
function makeTrail(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(TRN*6),3));const c=new Float32Array(TRN*6),ix=[];for(let i=0;i<TRN;i++){const a=Math.pow(1-i/(TRN-1),1.6);c.set([a*.5,a*.3,a*.1,a,a*.75,a*.35],i*6);if(i)ix.push(i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2)}g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setIndex(ix);
 trail=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false}));trail.frustumCulled=false;scene.add(trail);trail.userData.h=[]}
const tqA=new THREE.Quaternion(),tpA=new THREE.Vector3(),tqL=new THREE.Quaternion(),tpL=new THREE.Vector3();
function tickTrail(dt){const b=player.userData.blade,h=trail.userData.h,n=clamp(Math.ceil(dt/.014),1,10);// several samples per frame keep the arc round on slow computers
 for(let i=1;i<=n;i++){tqA.copy(tqL).slerp(b.quaternion,i/n);tpA.copy(tpL).lerp(b.position,i/n);vA.set(0,.25,0).applyQuaternion(tqA).add(tpA);vB.set(0,1.02,0).applyQuaternion(tqA).add(tpA);h.unshift([vA.x,vA.y,vA.z,vB.x,vB.y,vB.z]);if(h.length>TRN)h.pop()}tqL.copy(b.quaternion);tpL.copy(b.position);const p=trail.geometry.attributes.position;for(let i=0;i<TRN;i++)p.array.set(h[Math.min(i,h.length-1)],i*6);p.needsUpdate=true;
 const on=rd.atk&&rd.atk.t>.06&&rd.atk.t<rd.atk.P.d*.75;trail.material.opacity=lerp(trail.material.opacity,on?.85:0,clamp(dt*(on?40:12),0,1))}

/* ================= OPPONENTS ================= */
/* the Hollow: people who got what they wanted and stopped. Dark bodies with embers under the skin */
GAR.hollow={F:['top_long','outer_jacket','bottom_pants','shoes_sneakers'],M:['top_long','outer_jacket','bottom_pants','shoes_sneakers'],c:['#6a5a5a','#3a3034','#4a3438','#2a2020']};
function hollowSkin(ch,col,boss){ch.traverse(o=>{if(!o.isMesh||!o.visible)return;const nm=o.material.name||'',eye=/Iris|Sclera|^Eye/.test(nm);if(/Lash|Brow/.test(nm)){o.visible=false;return}
  const c=o.material.color?o.material.color.clone():new THREE.Color('#444');const m=new THREE.MeshStandardMaterial({color:eye?'#000':c.lerp(new THREE.Color('#0d0c12'),nm==='Skin'?.93:.86),roughness:nm==='Skin'?.6:.9,metalness:0,side:o.material.side,map:eye?null:o.material.map||null,normalMap:eye?null:o.material.normalMap||null,alphaMap:o.material.alphaMap||null,alphaTest:o.material.alphaTest||0});m.name=nm;
  if(eye){m.emissive=new THREE.Color(col);m.emissiveIntensity=2.4}
  const U=ch.userData.hu||(ch.userData.hu={d:{value:0},f:{value:0},c:{value:new THREE.Color(col)}});o.material=hollowMat(m,nm,U)})}
function hollowMat(m,nm,U){const cloth=nm==='cloth';
  m.onBeforeCompile=s=>{s.uniforms.uD=U.d;s.uniforms.uF=U.f;s.uniforms.uC=U.c;s.vertexShader='varying vec3 vL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;'+(cloth?'float sw=clamp(-position.y,0.,1.);transformed.x+=sin(uT*2.1+position.z*6.)*.045*sw;transformed.z+=sin(uT*1.7+position.x*5.)*.05*sw;':''));if(cloth){s.uniforms.uT=windU;s.vertexShader='uniform float uT;\n'+s.vertexShader}
   s.fragmentShader=`uniform float uD,uF;uniform vec3 uC;varying vec3 vL;float hh(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float hn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}\n`+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float nz=hn(vL*17.)*.65+hn(vL*39.)*.35;if(uD>0.&&nz<uD)discard;float rim=pow(1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),2.6);
    ${nm==='Skin'?'float cr=smoothstep(.035,.0,abs(hn(vL*11.)-.5))*.9;totalEmissiveRadiance+=uC*cr;':''}
    totalEmissiveRadiance+=uC*rim*.42+vec3(1.,.85,.6)*uF*.9;if(uD>0.)totalEmissiveRadiance+=uC*3.*smoothstep(.09,0.,nz-uD);`)};
  m.customProgramCacheKey=()=>'hollow'+(nm==='Skin')+cloth;return m}
/* torn robes: a ragged skirt from the waist, a cape from the shoulders and a hood, so the Hollow read as shapes in the mist */
let robeGeo=null;
function robes(ch,type){const boss=type==='keeper',weep=type==='weeper',model=ch.children[0],E=CHAR.info[boss?'M':ch.userData.fr],top=E.top,hu=ch.userData.hu;
 if(!robeGeo){robeGeo={};const rag=(g,f)=>{const P=g.attributes.position;for(let i=0;i<P.count;i++)f(P,i);g.computeVertexNormals();return g};
  robeGeo.skirt=rag(new THREE.CylinderGeometry(1,1,1,44,9,true),(P,i)=>{const v=.5-P.getY(i),a=Math.atan2(P.getZ(i),P.getX(i)),fold=1+.09*v*Math.sin(a*9)+.05*v*Math.sin(a*17+1);const rx=(.172+.15*Math.pow(v,.8))*fold,rz=(.135+.17*Math.pow(v,.85))*fold;const cut=v>.99?-.1+.17*Math.abs(Math.sin(a*6.5+Math.sin(a*3)*2)):0;P.setXYZ(i,Math.cos(a)*rx,-v*.68+cut*1.1,Math.sin(a)*rz)});
  robeGeo.cape=rag(new THREE.PlaneGeometry(1,1,18,12),(P,i)=>{const u=P.getX(i)*2,v=.5-P.getY(i);const w=.2+.13*v;const cut=v>.99?.16*Math.abs(Math.sin(u*7+1)):0;P.setXYZ(i,u*w,.02-v*1.02+cut-(1-v)*.05*u*u,-.115-.12*v-.03*v*Math.cos(u*11)+.1*u*u*(1-v*.6))});
  robeGeo.hood=rag(new THREE.SphereGeometry(1,26,20,0,Math.PI*2,0,2.25),(P,i)=>{const x=P.getX(i),y=P.getY(i),z=P.getZ(i);let k=1;P.setXYZ(i,x*.112*k,y*.142+(z<0?.012:0),z*.125-.012-(y>.4?.05*(y-.4):0))});
  // open the hood at the face
  {const g=robeGeo.hood,P=g.attributes.position,ix=[],o=g.index.array;for(let i=0;i<o.length;i+=3){let z=0,y=0,x=0;for(let j=0;j<3;j++){x+=Math.abs(P.getX(o[i+j]))/3;y+=P.getY(o[i+j])/3;z+=P.getZ(o[i+j])/3}if(z>.035&&y<.085&&x<.085)continue;ix.push(o[i],o[i+1],o[i+2])}g.setIndex(ix)}}
 const col=new THREE.Color(boss?'#2b2a1c':weep?'#2a2438':'#241c22');const m=hollowMat(new THREE.MeshStandardMaterial({color:col,roughness:.95,side:THREE.DoubleSide}),'cloth',hu);
 const put=(g,y,z,bone,k=1)=>{const o=mesh(g,m,true);o.frustumCulled=false;o.position.set(0,y,z);o.scale.setScalar(k);model.add(o);o.updateMatrixWorld(true);const b=ch.getObjectByName(bone);if(b)b.attach(o);return o};
 model.updateMatrixWorld(true);const w=top*.6;put(robeGeo.skirt,w,0,'spine05',boss?1.18:ch.userData.fr==='M'?1.06:1);put(robeGeo.cape,top*.845,0,'spine02',boss?1.15:1);if(!boss)put(robeGeo.hood,E.eye.y+.008,E.eye.z-.085,'head',1.06)}
function antlers(ch){const E=CHAR.info.M,head=ch.getObjectByName('head'),model=ch.children[0],lv=AREAS.forest.lv;const g=new THREE.Group();const m=lv.barkM;
 for(const s of[-1,1]){const add_=(pts,r)=>g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0]*s,p[1],p[2]))),14,r,6),m,true));add_([[.05,0,0],[.17,.09,-.03],[.27,.25,-.05],[.25,.46,.02]],.018);add_([[.17,.09,-.03],[.2,.2,.08],[.17,.3,.13]],.012);add_([[.25,.22,-.05],[.38,.3,-.03],[.42,.44,.04]],.012);add_([[.26,.34,-.03],[.33,.45,-.08],[.31,.56,-.07]],.009)}
 g.position.set(0,E.top-.035,E.eye.z-.09);model.add(g);model.updateMatrixWorld(true);head.attach(g)}
function makeFoe(type){const old=rd.pool.findIndex(e=>e.type===type);let e;if(old>=0)e=rd.pool.splice(old,1)[0];
 else{const boss=type==='keeper',masc=boss||Math.random()<.5;const ch=makeChar({frame:masc?'Masculine':'Feminine',species:'Human',body:boss?'Broad':type==='weeper'?'Slim':'Athletic',skin:'#3a3540',hair:masc?(boss?'Shoulder length':'Buzz cut'):(type==='weeper'?'Long flow':'Pixie'),hairColor:'#1b1420',eyes:'#ff5a3a',outfit:'hollow',acc:'None',makeup:'None',anim:'Relaxed',face:'Sharp',features:'Natural',height:'Tall'});
  const col=boss?'#ff9a3a':type==='weeper'?'#9a7aff':'#ff4a34';hollowSkin(ch,col,boss);ch.userData.fr=masc?'M':'F';robes(ch,type);scene.add(ch);if(boss){ch.scale.setScalar(1.8);antlers(ch)}if(type!=='weeper'){ch.userData.blade=boss?keeperClub():hollowBlade();scene.add(ch.userData.blade)}
  const bar=new THREE.Group();const sp=(c,o)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({color:c,transparent:true,opacity:o,depthTest:false,fog:false}));s.center.set(0,.5);return s};const a=sp('#120a18',.75),b=sp('#ff6a55',1);a.scale.set(.9,.09,1);b.scale.set(.86,.055,1);a.renderOrder=8;b.renderOrder=9;bar.add(a,b);bar.visible=false;scene.add(bar);e={type,ch,bar,fill:b,col}}
 const R=RT[type];Object.assign(e,{hp:R.hp,max:R.hp,st:'idle',t:0,vx:0,vz:0,kx:0,kz:0,spd:0,hitBy:null,token:false,mark:null,phase:1,cool:0});e.ch.userData.hu.d.value=0;e.ch.userData.hu.f.value=0;e.ch.userData.rp=null;e.ch.visible=true;return e}
function spawnFoe(type,x,z,awake){const e=makeFoe(type);e.ch.position.set(x,0,z);e.hx=x;e.hz=z;e.ch.rotation.y=Math.atan2(ppos.x-x,ppos.z-z);rd.en.push(e);puff(x,1,z,26,e.col,2.4,.9,.2,-.6,.6);e.st=awake?'rise':'idle';e.ch.userData.hu.d.value=awake?.75:0;return e}
function dropFoe(e){e.ch.visible=false;e.bar.visible=false;if(e.ch.userData.blade)e.ch.userData.blade.visible=false;rd.pool.push(e)}
function clearFoes(){rd.en.forEach(dropFoe);rd.en.length=0;rd.shots.forEach(s=>scene.remove(s.g));rd.shots.length=0;rd.fx.forEach(killFx);rd.fx.length=0;$('rBoss').classList.add('off')}
const foePose=(e,P,t)=>{const r=e.ch.userData.rp||(e.ch.userData.rp={});r.P=P;r.t=t};
function hitFoe(e,dmg,kx,kz,strong){if(e.st==='dead'||e.st==='rise'||e.st==='roar')return false;e.hitK=[kx,kz];e.hp-=dmg;e.ch.userData.hu.f.value=1;e.shown=4;const p=e.ch.position,h=e.type==='keeper'?1.7:1.2;puff(p.x-kx*.3,h,p.z-kz*.3,strong?24:14,'#ffd27a',5,.45,.16,8,1.5);puff(p.x,h,p.z,8,e.col,3,.6,.2,2,1);RS.hit();rd.slow=Math.max(rd.slow,strong?.1:.055);rd.shake=Math.max(rd.shake,strong?.16:.07);
 if(e.hp<=0){foeDown(e);return true}
 if(e.type==='keeper'){if(e.phase===1&&e.hp<e.max*.5){e.phase=2;roadRun().half=1;e.st='roar';e.t=0;e.token=false;RS.slam();rd.shake=.3;roadSay('road.k.stay');spawnFoe('shade',p.x-5,p.z+3,1);spawnFoe('shade',p.x+5,p.z+3,1)}return true}
 const k=strong?7:4;e.kx=kx*k;e.kz=kz*k;// a Hollow can be staggered twice in a row; then it stands its ground, so striking without watching is punished
 e.poise=T-(e.lastHit||-9)<1.6?(e.poise||0)+1:1;e.lastHit=T;const firm=e.st==='act'||(e.type==='shade'&&(e.poise>2||(e.st==='wind'&&e.t>e.wd*.45)));if(!firm||strong&&e.st!=='wind'){e.st='flinch';e.t=0;e.fl=strong?.6:.34;e.token=false}return true}
function foeDown(e){e.brk=0;e.st='dead';e.t=0;e.token=false;e.bar.visible=false;const p=e.ch.position;puff(p.x,1,p.z,40,e.col,3,1.3,.22,-1.2,1.2);rThud(80,.5,.6);gain('Physical',2);
 if(e.type==='keeper'){$('rBoss').classList.add('off');rd.slow=.5;rd.en.forEach(o=>{if(o!==e&&o.st!=='dead')foeDown(o)});rd.fx.forEach(killFx);rd.fx.length=0;puff(p.x,2,p.z,160,'#ffd27a',7,2.2,.3,-.6,2);roadAdvance()}
 roadKill(e)}
function shoot(e){const p=e.ch.position,g=new THREE.Group();g.add(glowSprite('#a88aff',1.5,.9),glowSprite('#ffffff',.5,1));const a=Math.atan2(ppos.x-p.x,ppos.z-p.z);g.position.set(p.x+Math.sin(a)*.7,1.35,p.z+Math.cos(a)*.7);scene.add(g);rd.shots.push({g,vx:Math.sin(a)*8.5,vz:Math.cos(a)*8.5,t:0,own:e});rWhoosh(900,400,.4,.25,3)}
function tickShots(dt){for(let i=rd.shots.length-1;i>=0;i--){const s=rd.shots[i],p=s.g.position;s.t+=dt;if(!s.back&&s.t<.9){const a=Math.atan2(ppos.x-p.x,ppos.z-p.z),c=Math.atan2(s.vx,s.vz),n=c+clamp(wrapA(a-c),-1,1)*dt*1.5;s.vx=Math.sin(n)*8.5;s.vz=Math.cos(n)*8.5}
  p.x+=s.vx*dt;p.z+=s.vz*dt;p.y=lerp(p.y,1.05,dt);if(Math.random()<.6)puff(p.x,p.y,p.z,1,s.back?'#ffd27a':'#8a6aff',.6,.5,.18,0,0);let end=s.t>3||FOREST.sd(p.x,p.z)>1;
  if(s.back){for(const e of rd.en)if(e.st!=='dead'&&Math.hypot(e.ch.position.x-p.x,e.ch.position.z-p.z)<1){hitFoe(e,30,s.vx/17,s.vz/17,true);end=true;break}}
  else if(Math.hypot(ppos.x-p.x,ppos.z-p.z)<.65&&ppos.y<1.1)end=roadHurt(RT.weeper.dmg,p.x-s.vx,p.z-s.vz)!==false||end;
  if(end){puff(p.x,p.y,p.z,14,s.back?'#ffd27a':'#a88aff',3,.5,.18,2,.5);scene.remove(s.g);rd.shots.splice(i,1)}}}
function foeMove(e,tx,tz,sp,dt){const p=e.ch.position,k=1-Math.exp(-dt*8);e.vx=lerp(e.vx,tx*sp,k);e.vz=lerp(e.vz,tz*sp,k)}
function tickFoes(dt){let tok=0,fight=0,boss=null;for(const e of rd.en){if(e.token)tok++}
 for(let i=rd.en.length-1;i>=0;i--){const e=rd.en[i],ch=e.ch,p=ch.position,R=RT[e.type],u=ch.userData;e.t+=dt;const dx=ppos.x-p.x,dz=ppos.z-p.z,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d,to=Math.atan2(dx,dz);
  u.hu.f.value=Math.max(0,u.hu.f.value-dt*6);
  if(e.st==='dead'){e.vx=e.vz=0;foePose(e,'STUN',0);const big=e.type==='keeper';u.hu.d.value=clamp((e.t-.25)/(big?1.1:.45),0,1);
   // the body breaks into shards of dark glass, thrown the way the last blow went
   if(!e.brk&&e.t>.25){e.brk=1;const p=ch.position,q=e.hitK||[0,0];shatter(p.x,p.y+(big?1.5:.82),p.z,big?2.9:1.55,e.col,q[0]*1.6,q[1]*1.6,big?3.2:2.3);rWhoosh(3800,900,.35,.3,3)}u.rp.lie=0;roadAnim(ch,0,dt);if(u.blade)u.blade.visible=e.t<.4;if(u.hu.d.value>=1){dropFoe(e);rd.en.splice(i,1)}continue}
  let face_=null;const free=!rd.dead;if(e.st!=='idle')fight=1;
  if(e.st==='rise'){u.hu.d.value=Math.max(0,.75-e.t*1.1);foePose(e,null,0);if(e.t>.75){e.st='chase';e.t=0}face_=to}
  else if(e.st==='idle'){foePose(e,null,0);foeMove(e,0,0,0,dt);if(free&&d<R.see){e.st=e.type==='keeper'?'roar':'chase';e.t=0;RS.wind()}}
  else if(e.st==='flinch'){foePose(e,'HURT',Math.min(.33,e.t));foeMove(e,0,0,0,dt);if(e.t>e.fl){e.st='chase';e.t=0;e.cool=Math.max(e.cool,.25)}}
  else if(e.type==='keeper'){face_=tickKeeper(e,dt,d,ux,uz,to,free);boss=e}
  else if(e.type==='weeper'){
   if(e.st==='chase'){foePose(e,null,0);face_=to;e.cool-=dt;const w=d<6.5?-1:d>11?1:0;const sx=w?ux*w:-uz*(i%2?1:-1)*.5,sz=w?uz*w:ux*(i%2?1:-1)*.5;foeMove(e,free?sx:0,free?sz:0,R.sp,dt);if(free&&d<R.reach&&e.cool<=0&&e.t>.5){e.st='wind';e.t=0;RS.wind()}}
   else if(e.st==='wind'){face_=to;foeMove(e,0,0,0,dt);foePose(e,'EC',clamp(e.t/R.wind,0,1));puff(p.x,2.1,p.z,1,'#a88aff',1,.4,.2,0,0);if(e.t>=R.wind){e.st='act';e.t=0;shoot(e)}}
   else if(e.st==='act'){foePose(e,'EV',Math.min(e.t,.4));if(e.t>.45){e.st='chase';e.t=0;e.cool=R.rec+Math.random()*.8}}}
  else{// shade
   if(e.st==='chase'){foePose(e,null,0);face_=to;e.cool-=dt;const wait=!e.token&&tok>=RT.tokens;if(!wait&&!e.token&&d<6){e.token=true;tok++}
    const hold_=wait?4.6:1.55,w=d>hold_+.3?1:d<hold_-.5?-.6:0;const side=(i%2?1:-1)*(wait?.7:0);foeMove(e,free?ux*w-uz*side:0,free?uz*w+ux*side:0,wait?2:R.sp*(d>7?1.1:.9),dt);
    if(free&&!wait&&d<R.reach&&e.cool<=0){e.st='wind';e.t=0;e.wd=R.wind*(.9+Math.random()*.35);RS.wind()}}
   else if(e.st==='wind'){const k=clamp(e.t/e.wd,0,1);if(k<.7)face_=to;foeMove(e,ux,uz,k<.5?.8:0,dt);foePose(e,'EW',k);u.blade.userData.m.emissiveIntensity=.15+k*2.4;if(k>=1){e.st='act';e.t=0;e.hitDone=0;const a=ch.rotation.y;e.kx=Math.sin(a)*6.5;e.kz=Math.cos(a)*6.5;RS.swing()}}
   else if(e.st==='act'){foePose(e,'ES',Math.min(e.t,.45));u.blade.userData.m.emissiveIntensity=lerp(u.blade.userData.m.emissiveIntensity,.15,dt*6);if(!e.hitDone&&e.t>.05&&e.t<.2&&d<2.15&&Math.abs(wrapA(to-ch.rotation.y))<1){if(roadHurt(R.dmg,p.x,p.z)!==false||1)e.hitDone=1}if(e.t>.45){e.st='rec';e.t=0}}
   else if(e.st==='rec'){foePose(e,'STUN',0);foeMove(e,0,0,0,dt);if(e.t>R.rec){e.st='chase';e.t=0;e.cool=.35+Math.random()*.7;e.token=false}}}
  if(face_!=null)ch.rotation.y+=wrapA(face_-ch.rotation.y)*clamp(dt*(e.type==='keeper'?5:9),0,1);
  // keep bodies apart and inside the world
  for(const o of rd.en)if(o!==e&&o.st!=='dead'){const ax=p.x-o.ch.position.x,az=p.z-o.ch.position.z,l=Math.hypot(ax,az),m=e.type==='keeper'||o.type==='keeper'?1.6:1;if(l<m&&l>.01){p.x+=ax/l*(m-l)*.3;p.z+=az/l*(m-l)*.3}}
  p.x+=(e.vx+e.kx)*dt;p.z+=(e.vz+e.kz)*dt;const q=Math.exp(-dt*9);e.kx*=q;e.kz*=q;const bx=p.x,bz=p.z;collideNPC(p);FOREST.clamp(p);e.wall=Math.hypot(p.x-bx,p.z-bz)>.02;
  const pr=e.type==='keeper'?1.15:.75,pd=Math.hypot(ppos.x-p.x,ppos.z-p.z);if(pd<pr&&pd>.01&&!rd.roll){ppos.x+=(ppos.x-p.x)/pd*(pr-pd);ppos.z+=(ppos.z-p.z)/pd*(pr-pd)}
  roadAnim(ch,Math.hypot(e.vx,e.vz)/ch.scale.x,dt);
  e.shown=Math.max(0,(e.shown||0)-dt);e.bar.visible=e.type!=='keeper'&&e.shown>0;if(e.bar.visible){e.bar.position.set(p.x,2.12,p.z);e.bar.children[0].center.x=.5;const w=e.fill.scale.x=.86*Math.max(.01,e.hp/e.max);e.fill.center.x=.43/w}}
 rd.fight=fight?2.5:Math.max(0,rd.fight-dt);
 $('rBoss').classList.toggle('off',!boss||boss.st==='idle');if(boss){$('rBossN').textContent=t('road.keeper');$('rBossH').style.width=Math.max(0,boss.hp/boss.max*100)+'%'}}
/* the Keeper of Enough: sweep when close, slam (jump over the wave), charge (dodge aside; it is stunned if it hits the ring) */
function tickKeeper(e,dt,d,ux,uz,to,free){const p=e.ch.position,K=RT.keeper,u=e.ch.userData,m=u.blade.userData.m,f2=e.phase===2;let face_=null;const wind=(P,k)=>{foePose(e,P,k);m.emissiveIntensity=.2+k*2.2};
 if(e.st==='roar'){foePose(e,'EC',clamp(e.t*2,0,1));foeMove(e,0,0,0,dt);if(e.t<.1)rd.shake=.22;face_=to;if(e.t>1.3){e.st='chase';e.t=0;e.cool=.3}}
 else if(e.st==='chase'){foePose(e,null,0);face_=to;e.cool-=dt;foeMove(e,free&&d>2.6?ux:0,free&&d>2.6?uz:0,K.sp*(f2?1.25:1),dt);
  if(free&&e.cool<=0){let k=d<4?(Math.random()<.68?'sweep':'slam'):d<8.5?(Math.random()<.6?'slam':'charge'):'charge';if(f2&&Math.random()<.3)k='roots';if(k===e.last&&Math.random()<.6)k=k==='sweep'?'slam':k==='slam'&&d<4?'sweep':k==='slam'?'charge':'slam';e.last=k;e.t=0;e.st=k;e.sub=0;e.n=0;RS.wind();
   if(k==='slam')groundMark(p.x+ux*1.8,p.z+uz*1.8,{r:2.6,d:f2?.8:.95,own:e});
   if(k==='charge'){e.cf=to;groundMark(p.x,p.z,{r:1.15,len:17,ry:to,d:f2?.8:1,own:e})}}}
 else if(e.st==='sweep'){const W=e.n?.42:f2?.6:.72;if(!e.sub){if(e.t<W*.7)face_=to;foeMove(e,ux,uz,d>2.6?2.4:0,dt);wind('SWW',clamp(e.t/W,0,1));if(e.t>=W){e.sub=1;e.t=0;e.hitDone=0;RS.swing();const a=e.ch.rotation.y;e.kx=Math.sin(a)*6;e.kz=Math.cos(a)*6}}
  else{foePose(e,'SW',Math.min(e.t,.5));foeMove(e,0,0,0,dt);if(!e.hitDone&&e.t>.07&&e.t<.26&&d<3.7&&Math.abs(wrapA(to-e.ch.rotation.y))<1.45){roadHurt(K.sweep,p.x,p.z);e.hitDone=1}if(e.t>.5){if(f2&&!e.n){e.n=1;e.sub=0;e.t=0}else{e.st='rec';e.t=0}}}}
 else if(e.st==='slam'){const W=f2?.8:.95;foeMove(e,0,0,0,dt);if(!e.sub){wind('SMW',clamp(e.t/W,0,1));if(e.t>=W){e.sub=1;e.t=0;e.hitDone=0}}else{foePose(e,'SM',Math.min(e.t,.55));if(!e.hitDone&&e.t>.1){e.hitDone=1;RS.slam();rd.shake=.34;const a=e.ch.rotation.y,x=p.x+Math.sin(a)*1.8,z=p.z+Math.cos(a)*1.8;puff(x,.2,z,50,'#c9a070',5,.9,.24,6,3);if(Math.hypot(ppos.x-x,ppos.z-z)<2.6&&ppos.y<.5)roadHurt(K.slam,x,z);shockwave(x,z,f2?15:12,K.root)}if(e.t>.7){e.st='rec';e.t=0}}}
 else if(e.st==='charge'){const W=f2?.8:1;if(!e.sub){e.ch.rotation.y+=wrapA(e.cf-e.ch.rotation.y)*clamp(dt*12,0,1);foeMove(e,0,0,0,dt);foePose(e,'CH',0);if(Math.random()<.5)puff(p.x,.1,p.z,2,'#c9a070',2,.6,.2,3,1);if(e.t>=W){e.sub=1;e.t=0;e.hitDone=0;rWhoosh(200,500,.9,.5)}}
  else{foePose(e,'CH',0);const c=Math.sin(e.cf),s=Math.cos(e.cf);e.vx=c*16;e.vz=s*16;if(!e.hitDone&&d<1.7){if(roadHurt(K.charge,p.x-c,p.z-s)!==false)e.hitDone=1}if(e.wall&&e.t>.12){e.st='stun';e.t=0;e.vx=e.vz=0;e.kx=-c*4;e.kz=-s*4;RS.slam();rd.shake=.4;puff(p.x+c,1.4,p.z+s,50,'#c9a070',5,.9,.24,6,2);if(!S.road.run.seen.stun){S.road.run.seen.stun=1;roadSay('road.s.stun')}}else if(e.t>1.05){e.st='rec';e.t=0}}}
 else if(e.st==='roots'){foeMove(e,0,0,0,dt);foePose(e,'EC',clamp(e.t*2,0,1));if(e.t>.45*e.n&&e.n<4){e.n++;const x=ppos.x+vel.x*.35,z=ppos.z+vel.z*.35;groundMark(x,z,{r:1.7,d:.85,c:'#c86aff',done:()=>{rThud(90,.6,.3);puff(x,.2,z,24,'#b06aff',3.5,.7,.2,3,4);if(Math.hypot(ppos.x-x,ppos.z-z)<1.7&&ppos.y<.6)roadHurt(K.root,x,z)}})}if(e.t>2.4){e.st='rec';e.t=0}}
 else if(e.st==='stun'){foePose(e,'STUN',0);foeMove(e,0,0,0,dt);if(Math.random()<.2)puff(p.x,3.4,p.z,1,'#ffe9a0',1,.7,.2,0,.3);if(e.t>(f2?2.1:2.6)){e.st='chase';e.t=0;e.cool=.4}}
 else if(e.st==='rec'){foePose(e,'STUN',0);foeMove(e,0,0,0,dt);if(e.t>(f2?.8:1.15)){e.st='chase';e.t=0;e.cool=f2?.25:.55}}
 if(e.st==='rec'||e.st==='chase'||e.st==='stun')m.emissiveIntensity=lerp(m.emissiveIntensity,.2,clamp(dt*5,0,1));return face_}

/* ================= THE PLAYER IN A FIGHT ================= */
const roadBusy=()=>!roadOn()||mode!=='play'||overlayOpen()||rd.dead>0;
function nearestFoe(max,dir,arc){let b=null,bd=max;for(const e of rd.en){if(e.st==='dead')continue;const x=e.ch.position.x-ppos.x,z=e.ch.position.z-ppos.z,d=Math.hypot(x,z);if(d<bd&&(dir==null||Math.abs(wrapA(Math.atan2(x,z)-dir))<arc)){bd=d;b=e}}return b}
function wantDir(){const I=moveInput();if(I.m<.12)return null;const fx=Math.sin(yaw),fz=Math.cos(yaw);return Math.atan2(fx*-I.z-fz*I.x,fz*-I.z+fx*I.x)}
function roadAttack(){if(roadBusy()||rd.hurt>0)return;audioInit();if(rd.roll||rd.atk){rd.queue=.3;return}startAttack()}
function startAttack(){const n=rd.comboT>0?rd.combo%3:0;rd.combo=n+1;rd.queue=0;const w=wantDir(),e=nearestFoe(4.6,w==null?face:w,w==null?2.2:1.3);const a=e?Math.atan2(e.ch.position.x-ppos.x,e.ch.position.z-ppos.z):w==null?face:w;const d=e?Math.hypot(e.ch.position.x-ppos.x,e.ch.position.z-ppos.z):3;
 rd.atk={n,P:POSES['A'+(n+1)],t:0,a,hit:new Set(),lunge:clamp(d-1.5,0,3)/.16};rd.comboT=1.1;RS.swing();roadTut('attack')}
function roadDodge(){if(roadBusy()||rd.roll||rd.cd>0||!onGround)return;if(rd.atk&&rd.atk.t<.06)return;const w=wantDir();const a=w==null?face:w;rd.atk=null;rd.roll={t:0,a,saved:0};rd.hurt=0;RS.roll();puff(ppos.x,.2,ppos.z,8,'#d8c8a0',2,.5,.14,3,.6);roadTut('dodge')}
function roadBurst(){if(roadBusy()||rd.roll)return;if(rd.li<RT.burstNeed){if(!isTouch||rd.li<RT.burstNeed)toast(t('road.noLight'));return}rd.li=0;rd.atk={n:3,P:POSES.BURST,t:0,a:face,hit:new Set(),lunge:0,burst:1};rd.inv=.7;roadTut('burst')}
function roadTut(k){const s=roadRun().seen;if(!s['t_'+k])s['t_'+k]=1}
/* returns false when the blow missed because the player was dodging */
function roadHurt(dmg,x,z){if(rd.dead)return false;const r=rd.roll;if(r&&r.t>=RT.inv[0]&&r.t<=RT.inv[1]){if(!r.saved){r.saved=1;rd.li=Math.min(100,rd.li+RT.perDodge);rd.slow=.12;puff(ppos.x,1,ppos.z,16,'#9fe6ff',3,.5,.14,0,.5);if(AC)tone(f(88),AC.currentTime,.5,'sine',.08,sfxBus)}return false}
 if(rd.inv>0)return false;rd.hp-=dmg*roadShield();rd.inv=.65;rd.hurt=.34;rd.atk=null;rd.queue=0;const a=Math.atan2(ppos.x-x,ppos.z-z);vel.x=Math.sin(a)*7;vel.z=Math.cos(a)*7;RS.hurt();rd.shake=.26;rd.slow=.07;$('rHurt').style.opacity=1;puff(ppos.x,1.1,ppos.z,16,'#ff6a5a',4,.5,.14,6,1);gesture(player,'Hit');
 if(rd.hp<=0){rd.hp=0;rd.dead=.001;const R=roadRun();R.falls++;R.cpFalls++;roadHud()}return true}
/* called by updatePlayer with the speed the player asked for; returns the speed the fight allows */
function roadSteer(tx,tz){if(rd.dead||rd.hurt>.1)return[vel.x*.86,vel.z*.86];const r=rd.roll;if(r){const k=r.t/RT.roll,s=RT.rollSp*(k<.75?1:1-(k-.75)*2.6);face=r.a;vel.x=Math.sin(r.a)*s;vel.z=Math.cos(r.a)*s;return[vel.x,vel.z]}
 const a=rd.atk;if(a){face=wrapA(face+wrapA(a.a-face)*.35);if(a.burst)return[0,0];const s=a.t<.16?a.lunge:0;const k=a.t>a.P.d*.7?.45:.12;return[tx*k+Math.sin(a.a)*s,tz*k+Math.cos(a.a)*s]}return[tx,tz]}
function tickFighter(dt){const u=player.userData,rp=u.rp||(u.rp={});rp.P=null;rp.roll=null;rd.inv=Math.max(0,rd.inv-dt);rd.cd=Math.max(0,rd.cd-dt);rd.hurt=Math.max(0,rd.hurt-dt);rd.queue=Math.max(0,rd.queue-dt);rd.comboT=Math.max(0,rd.comboT-dt);
 if(rd.dead){rd.dead+=dt;rp.lie=clamp(rd.dead*2,0,1);if(rd.dead>1.7&&!rd.back){rd.back=1;$('fade').classList.add('on');setTimeout(()=>{if(roadOn())roadRespawn();$('fade').classList.remove('on')},420)}return}rp.lie=0;
 if(rd.roll){const r=rd.roll;r.t+=dt;rp.roll=clamp(r.t/RT.roll,0,1);rp.P='TUCK';rp.t=0;if(Math.random()<.5)puff(ppos.x,.5,ppos.z,1,'#ffe0a0',.6,.4,.16,0,.2);if(r.t>=RT.roll){rd.roll=null;rd.cd=RT.rollCd;if(rd.queue>0)startAttack()}return}
 if(rd.hurt>0){rp.P='HURT';rp.t=.34-rd.hurt;return}
 const a=rd.atk;if(a){a.t+=dt;rp.P=a.burst?'BURST':'A'+(a.n+1);rp.t=Math.min(a.t,a.P.d);
  if(a.burst){if(!a.done&&a.t>.24){a.done=1;RS.burst();rd.shake=.3;puff(ppos.x,1,ppos.z,110,'#ffd87a',11,.8,.26,1,1);for(const e of rd.en.slice()){const x=e.ch.position.x-ppos.x,z=e.ch.position.z-ppos.z,d=Math.hypot(x,z);if(d<RT.burstR)hitFoe(e,RT.burst,x/d,z/d,true)}for(const s of rd.shots)s.t=9}}
  else if(a.t>=a.P.hit[0]&&a.t<=a.P.hit[1]+dt){for(const e of rd.en.slice()){if(a.hit.has(e)||e.st==='dead')continue;const x=e.ch.position.x-ppos.x,z=e.ch.position.z-ppos.z,d=Math.hypot(x,z);if(d<RT.range+(e.type==='keeper'?.7:0)&&Math.abs(wrapA(Math.atan2(x,z)-a.a))<RT.arc){a.hit.add(e);if(hitFoe(e,RT.atk[a.n],x/(d||1),z/(d||1),a.n===2))rd.li=Math.min(100,rd.li+RT.perHit)}}
   for(const s of rd.shots)if(!s.back&&Math.hypot(s.g.position.x-ppos.x,s.g.position.z-ppos.z)<2.4){s.back=1;s.t=0;const o=s.own.st!=='dead'?s.own.ch.position:null,q=o?Math.atan2(o.x-s.g.position.x,o.z-s.g.position.z):a.a;s.vx=Math.sin(q)*17;s.vz=Math.cos(q)*17;RS.hit();rd.slow=.08;rd.li=Math.min(100,rd.li+RT.perDodge)}}
  const end=a.P.d*(rd.queue>0&&a.n<3?.72:1);if(a.t>=end){rd.atk=null;if(rd.queue>0)startAttack()}}}

/* ================= LUMI, WHO WALKS ONE STEP AHEAD ================= */
function makeLumi(){const g=new THREE.Group(),body=new THREE.Group();g.add(body);const m=new THREE.ShaderMaterial({uniforms:{uT:windU},transparent:true,depthWrite:true,vertexShader:'varying vec3 vN,vV,vP;void main(){vN=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);vV=normalize(-p.xyz);vP=position;gl_Position=projectionMatrix*p;}',
  fragmentShader:`uniform float uT;varying vec3 vN,vV,vP;void main(){float r=pow(1.-max(0.,dot(normalize(vN),vV)),1.6);vec3 c=mix(vec3(.62,.68,.98),vec3(.86,.95,1.),r);c=mix(c*.72,c*1.25,smoothstep(-.4,.9,vN.y));c+=vec3(.35,.55,1.)*r*.8;gl_FragColor=vec4(c,.93);${OUT_CHUNKS}}`});
 const add_=(geo,x,y,z,p=body,mt=m)=>{const o=new THREE.Mesh(geo,mt);o.position.set(x,y,z);p.add(o);return o};const el=(a,b,c)=>new THREE.SphereGeometry(1,20,14).scale(a,b,c);
 add_(el(.115,.12,.25),0,.36,-.04);add_(el(.12,.15,.14),0,.4,.13);add_(el(.075,.13,.08),0,.52,.21).rotation.x=.5;const hd=new THREE.Group();hd.position.set(0,.64,.26);body.add(hd);add_(el(.1,.09,.1),0,0,0,hd);const sn=add_(new THREE.ConeGeometry(.052,.17,12),0,-.025,.13,hd);sn.rotation.x=Math.PI/2+.12;
 const ink=new THREE.MeshBasicMaterial({color:'#1c2050'}),ey=new THREE.MeshBasicMaterial({color:'#7ff5ff'});add_(new THREE.SphereGeometry(.013,8,6),0,-.02,.215,hd,ink);for(const s of[-1,1]){const e=add_(new THREE.ConeGeometry(.042,.15,8),s*.062,.115,-.02,hd);e.rotation.z=-s*.22;e.scale.z=.55;const i=add_(new THREE.SphereGeometry(.019,10,8),s*.056,.016,.076,hd,ey);i.scale.set(.7,1.1,.6)}
 const legs=[[.06,.17],[-.06,.17],[.065,-.19],[-.065,-.19]].map(([x,z])=>{const l=new THREE.Group();l.position.set(x,.33,z);body.add(l);const q=add_(new THREE.CylinderGeometry(.036,.02,.32,8),0,-.16,0,l);add_(el(.026,.018,.04),0,-.315,.015,l);return l});
 const tails=[];for(let i=0;i<4;i++){const c=new THREE.CatmullRomCurve3([[0,0,0],[0,.1,-.16],[0,.32,-.27],[0,.6,-.22]].map(p=>new THREE.Vector3(...p)));const tg=new THREE.TubeGeometry(c,18,.075,10);const P=tg.attributes.position,N=19;for(let k=0;k<P.count;k++){const u=Math.floor(k/11)/18,pt=c.getPoint(u),s=.35+Math.sin(Math.min(1,u*1.06)*Math.PI*.86+.18)*1.05;P.setXYZ(k,pt.x+(P.getX(k)-pt.x)*s*(1-u*u*u*.9),pt.y+(P.getY(k)-pt.y)*s*(1-u*u*u*.9),pt.z+(P.getZ(k)-pt.z)*s*(1-u*u*u*.9))}tg.computeVertexNormals();const o=add_(tg,0,.4,-.24);o.rotation.set(0,0,(i-1.5)*.38,'ZYX');tails.push(o)}
 const gl=glowSprite('#8fb4ff',2.6,.4);gl.position.y=.45;g.add(gl);g.userData={body,hd,legs,tails,ph:0,v:0};g.visible=false;scene.add(g);return g}
const ROUTE=['start','g1','g2','g3','g4','end'].map(k=>FOREST.G[k]);const RLEN=[0];for(let i=1;i<ROUTE.length;i++)RLEN[i]=RLEN[i-1]+Math.hypot(ROUTE[i][0]-ROUTE[i-1][0],ROUTE[i][1]-ROUTE[i-1][1]);
function alongRoute(x,z){let b=0,bd=1e9;for(let i=1;i<ROUTE.length;i++){const A=ROUTE[i-1],B=ROUTE[i],dx=B[0]-A[0],dz=B[1]-A[1],l=dx*dx+dz*dz,t=clamp(((x-A[0])*dx+(z-A[1])*dz)/l,0,1),d=Math.hypot(x-A[0]-dx*t,z-A[1]-dz*t);if(d<bd){bd=d;b=RLEN[i-1]+t*Math.sqrt(l)}}return b}
function routePoint(s){let i=1;while(i<ROUTE.length-1&&s>RLEN[i])i++;const t=clamp((s-RLEN[i-1])/(RLEN[i]-RLEN[i-1]),0,1);return[lerp(ROUTE[i-1][0],ROUTE[i][0],t),lerp(ROUTE[i-1][1],ROUTE[i][1],t)]}
function tickLumi(dt){const L=rd.lumi,u=L.userData,p=L.position,g=roadGoal();let tx,tz;
 if(rd.fight>0&&roadStep()!=='door'){const a=Math.atan2(p.x-ppos.x,p.z-ppos.z);tx=ppos.x+Math.sin(a)*8;tz=ppos.z+Math.cos(a)*8;const q={x:tx,z:tz};FOREST.clamp(q);tx=q.x;tz=q.z}
 else{const gs=g?alongRoute(g[0],g[1]):0,ps=alongRoute(ppos.x,ppos.z);if(g&&(Math.abs(gs-ps)<8||Math.hypot(g[0]-ppos.x,g[1]-ppos.z)<11)){const a=Math.atan2(ppos.x-g[0],ppos.z-g[1])+.9;tx=g[0]+Math.sin(a)*1.7;tz=g[1]+Math.cos(a)*1.7}else if(g){const q=routePoint(ps+(gs>ps?7:-7));tx=q[0];tz=q[1]}else{const a=Math.atan2(p.x-ppos.x,p.z-ppos.z);const d=Math.hypot(p.x-ppos.x,p.z-ppos.z);tx=d>5?ppos.x+Math.sin(a)*3.5:p.x;tz=d>5?ppos.z+Math.cos(a)*3.5:p.z}}
 const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);const want=d>.35?clamp(d*2.2,1.2,9.5):0;u.v=lerp(u.v,want,clamp(dt*7,0,1));if(d>.05){p.x+=dx/d*Math.min(d,u.v*dt);p.z+=dz/d*Math.min(d,u.v*dt)}const f_=u.v>.6&&d>.2?Math.atan2(dx,dz):Math.atan2(ppos.x-p.x,ppos.z-p.z);L.rotation.y+=wrapA(f_-L.rotation.y)*clamp(dt*8,0,1);
 u.ph+=dt*(2+u.v*2.3);const run=clamp(u.v/4,0,1);u.legs.forEach((l,i)=>{l.rotation.x=Math.sin(u.ph*1.6+(i%3?Math.PI:0)+(i>1?.6:0))*.75*run});u.body.position.y=Math.abs(Math.sin(u.ph*1.6))*.07*run;u.body.rotation.x=Math.sin(u.ph*1.6)*.07*run;u.hd.rotation.z=(1-run)*Math.sin(rd.t*.6)*.12;u.hd.rotation.x=(1-run)*Math.sin(rd.t*.9)*.06;u.tails.forEach((o,i)=>{o.rotation.z=(i-1.5)*(.38-.12*run)+Math.sin(rd.t*1.5+i*.8)*.09;o.rotation.x=-run*.75+Math.sin(rd.t*1.1+i)*.07});if(Math.random()<.12)puff(p.x,.5,p.z,1,'#9fc0ff',.5,1,.1,-.3,.2)}

/* ================= THE LEVEL ================= */
function roadBuild(){const lv=buildForest();if(rd.built)return lv;rd.built=true;rParts();makeTrail();rd.blade=lightBlade();rd.blade.visible=false;scene.add(rd.blade);rd.lamp=new THREE.PointLight('#ffcf80',.9,9,1.8);rd.lamp.position.y=1.6;AREAS.forest.g.add(rd.lamp);rd.lumi=makeLumi();lv.gates.forEach((g,i)=>{g.i=i});const d=stoneDoor(3,3.8);d.position.set(0,0,90.2);d.rotation.y=Math.PI;AREAS.forest.g.add(d);
 // make the opponents before they are needed, so the first fight does not stutter
 const ready=['shade','shade','shade','weeper','weeper','keeper'].map(k=>{const p=rd.pool;rd.pool=[];const e=makeFoe(k);rd.pool=p;return e});ready.forEach(dropFoe);return lv}
function roadNew(){const s=['drop','flame','moon'].sort(()=>Math.random()-.5);S.road.run={w:'forest',step:0,order:s,got:0,tree:Math.floor(Math.random()*6),read:{},key:0,cp:[0,84,Math.PI],falls:0,cpFalls:0,time:0,clear:{},seen:{},dug:{}}}
function roadEnter(){if(!S.road.run)roadNew();roadBuild();const c=S.road.run.cp;enterArea('forest',c)}
function roadHome(){enterArea('crown',[8.6,14.6,.6]);toast(t('road.left'))}
/* setArea (areas.js) is wrapped so that entering or leaving a level by any route also starts or stops it */
setArea=(prev=>function(id){const was=!!AREA.level;prev(id);if(AREA.level){if(!S.road.run)roadNew();roadBuild();roadBegin()}else if(was||document.body.classList.contains('road'))roadStop()})(setArea);
function roadBegin(){rd.done=0;document.body.classList.add('road');$('pRoad').classList.remove('hide');clearFoes();const R=roadRun(),lv=AREAS.forest.lv;rd.hp=roadMax();rd.li=0;rd.dead=0;rd.back=0;rd.atk=rd.roll=null;rd.hurt=rd.inv=0;rd.msgs=[];rd.msgT=0;$('rSub').style.opacity=0;rd.fight=0;rd.swept=0;rd.lumi.visible=true;rd.lumi.position.set(R.cp[0]-1.5,0,R.cp[1]-5);wonK=R.step>4?1:0;
 lv.gates.forEach((g,i)=>setGate(g,R.step>i+1,true));lv.stones.forEach(s=>s.on=R.step>1||R.order.indexOf(s.k)<R.got?1:0);lv.lamps.forEach(l=>l.t=R.step>3?1e9:0);lv.blooms.forEach(b=>{b.t=0;b.g.visible=true});
 const h=lv.hollows[R.tree];lv.swarm.position.set(h.x,0,h.z);lv.swarm.visible=R.step<3&&!R.key;lv.door.userData.light.visible=lv.door.userData.glow.visible=R.step>4;for(const k in R.clear)if(R.clear[k]!==1)delete R.clear[k];
 if(!R.seen.arrive){R.seen.arrive=1;roadSay('road.s.arrive');roadSay('road.s.arrive2')}}
function roadStop(){if(rd.done){rd.done=0;S.road.run=null}document.body.classList.remove('road');$('pRoad').classList.add('hide');clearFoes();if(rd.lumi)rd.lumi.visible=false;if(rd.blade)rd.blade.visible=false;if(trail)trail.material.opacity=0;$('rHurt').style.opacity=0;rd.msgs=[];if(player){const m=player.children[0];m.rotation.x=0;m.position.set(0,0,0);if(player.userData.rs)while(player.userData.rs.length){const r=player.userData.rs.pop();r[0].quaternion.copy(r[1])}player.userData.rp=null;player.userData.blade=null}}
function roadRespawn(){const c=roadRun().cp;ppos.set(c[0],0,c[1]);vel.set(0,0,0);onGround=true;face=yaw=yawS=c[2];pitch=.3;player.position.copy(ppos);const f=roadRun().cpFalls;roadBegin();updateCamera(0,true);if(f===1)roadSay('road.s.fell');if(f===3)roadSay('road.s.shield');save()}
function setGate(g,open_,now){g.want=open_?1:0;if(now){g.open=g.want;g.g.scale.y=g.open?.001:1;g.g.visible=!g.open;g.co.forEach(c=>{const i=CIRC.indexOf(c);if(g.open&&i>=0)CIRC.splice(i,1);else if(!g.open&&i<0)CIRC.push(c)})}}
function roadCheck(x,z,a){const R=roadRun();R.cp=[x,z,a];R.cpFalls=0;rd.hp=Math.max(rd.hp,roadMax()*.6);save();toast(t('road.checkpoint'))}
/* the current clue is solved: open its gate, save the place, say what comes next */
function roadAdvance(){const R=roadRun(),lv=AREAS.forest.lv;R.step++;const g=lv.gates[R.step-2];if(R.step>=2&&g){setGate(g,true);RS.open();rd.shake=.2;puff(g.x,1,g.z,60,'#c9a070',4,1.4,.22,2,1)}
 const k=roadStep();if(k==='stones')roadSay('road.s.rest');if(k==='key'){roadSay('road.s.gate');gain('Magic',4)}if(k==='lamps'){roadSay('road.s.key2')}if(k==='boss'){roadSay('road.s.boss')}
 if(k==='door'){lv.door.userData.light.visible=lv.door.userData.glow.visible=true;roadSay('road.s.won');roadSay('road.s.won2')}
 if(k!=='stones'){banner(t(k==='door'?'road.b.won':'road.b.open'),t('road.o.'+k),'')}roadCheck(ppos.x,ppos.z,face);updateTracker(true)}
function roadKill(e){const R=roadRun(),alive=rd.en.some(o=>o.st!=='dead');if(!alive&&rd.group){R.clear[rd.group]=1;rd.group=null}if(roadStep()==='first'&&!alive&&R.clear.a)roadAdvance()}
// groups of opponents appear when the player comes near, once, unless the player falls before beating them
const GROUPS=[{id:'a',step:0,at:[-6.5,64],r:15,foes:[['shade',-7.5,62]],say:'road.s.hollow'},{id:'b',step:2,at:[10,20],r:15,foes:[['shade',12,10],['shade',19,16],['shade',9,17],['weeper',22,8]],say:'road.s.weeper'},{id:'c',step:3,at:[0,-22],r:12,foes:[['shade',-3,-32],['shade',4,-31],['shade',0,-36],['weeper',-8,-28],['weeper',8,-30]]},{id:'k',step:4,at:[0,-66],r:19,foes:[['keeper',0,-77]]}];
function roadGroups(){const R=roadRun();if(rd.dead)return;for(const g of GROUPS){if(g.step!==R.step||R.clear[g.id]||Math.hypot(ppos.x-g.at[0],ppos.z-g.at[1])>g.r)continue;R.clear[g.id]=2;rd.group=g.id;for(const [k,x,z] of g.foes){const e=spawnFoe(k,x,z,k!=='keeper');if(k==='keeper'){e.st='idle';/* half of this fight, once won, stays won */if(R.half){e.phase=2;e.hp=e.max*.5}}}if(g.say&&!R.seen[g.say]){R.seen[g.say]=1;roadSay(g.say)}if(g.id==='k'){const m=FOREST.mouth('g3','g4',9);roadRun().cp=[m[0],m[1],m[2]]}}}
/* where Lumi and the marker lead; nothing while the player has to think for themselves */
function roadGoal(){const R=roadRun(),lv=AREAS.forest.lv,k=roadStep(),c=i=>[lv.clues[i].x,lv.clues[i].z];if(k==='first')return[-8,62];if(k==='stones')return R.read[0]?null:c(0);if(k==='key')return R.key?[lv.gates[1].x,lv.gates[1].z]:R.read[1]?null:c(1);if(k==='lamps')return R.read[2]?null:c(2);if(k==='boss')return[0,-68];return[0,-98]}
function roadTarget(){// for the marker: undefined = not on the road, null = no marker
 if(!roadOn())return undefined;const g=roadGoal();return g&&!rd.fight?[g[0],roadStep()==='door'?4.6:3,g[1]]:null}
function readClue(i){const R=roadRun(),first_=!R.read[i];R.read[i]=1;chime('quest');panel({title:t('road.clue.t'),text:clueText(i),closeT:t('road.clue.ok')});updateTracker(true);if(first_){save();if(i===0)roadSay('road.s.stones')}}
function clueText(i){const R=roadRun();return i?t('road.clue.'+i):t('road.clue.0',{a:t('road.r.'+R.order[0]),b:t('road.r.'+R.order[1]),c:t('road.r.'+R.order[2])})}
function touchStone(s){const R=roadRun();if(s.on)return;if(R.order[R.got]===s.k){R.got++;s.on=1;puff(s.x,1.7,s.z,30,'#'+s.m.material.color.getHexString(),2.5,.9,.2,-1,.6);if(AC)tone(f(67+R.got*5),AC.currentTime,1.4,'sine',.14,sfxBus,true);if(R.got>=3)setTimeout(()=>{if(roadOn()&&roadStep()==='stones')roadAdvance()},500)}
 else{R.got=0;AREAS.forest.lv.stones.forEach(q=>q.on=0);chime('bad');rd.shake=.15;toast(t('road.wrong'));if(rd.en.filter(e=>e.st!=='dead').length<2){const a=Math.atan2(FOREST.G.g1[0]-s.x,FOREST.G.g1[1]-s.z);spawnFoe('shade',s.x+Math.sin(a)*6,s.z+Math.cos(a)*6,1)}}}
function searchTree(i){const R=roadRun(),h=AREAS.forest.lv.hollows[i];R.dug[i]=1;if(i===R.tree){R.key=1;AREAS.forest.lv.swarm.visible=false;puff(h.fx,1.4,h.fz,50,'#ffd24a',3,1.2,.2,-1,1);chime('quest');toast(t('road.gotKey'));roadSay('road.s.key');save();updateTracker(true)}else{toast(t('road.empty'));if(rd.en.filter(e=>e.st!=='dead').length<3)spawnFoe('shade',h.fx,h.fz,1)}}
function lightLamp(l){l.t=RT.lamp;puff(l.x,1.8,l.z,22,'#ffb04a',2,.8,.2,-1,1);rWhoosh(300,1200,.4,.3);const lv=AREAS.forest.lv;if(lv.lamps.every(q=>q.t>0)){lv.lamps.forEach(q=>q.t=1e9);roadAdvance()}else if(!rd.swept){rd.swept=1;spawnFoe('shade',0,-39,1);spawnFoe('shade',-10,-26,1);spawnFoe('weeper',9,-29,1)}}
// interaction points: they appear and disappear with the state of the level
{const sp=(id,x,z,r,l,on,fn)=>SPOTS.push({id:'rf_'+id,a:'forest',p:[x,z],r,l,lm:false,on,f:fn});const st=k=>roadStep()===k;
 sp('back',0,87.6,2.4,'road.p.back',()=>true,()=>roadHome());
 [[-20.5,54],[24,3.5],[8.8,-33]].forEach(([x,z],i)=>sp('clue'+i,x,z,2.7,'road.p.clue',()=>roadRun().step>=i+1&&!rd.fight,()=>readClue(i)));
 [['moon',-19,42.5],['drop',-6,58.5],['flame',-3.5,45]].forEach(([k,x,z],i)=>sp('st'+k,x,z,2.6,'road.p.stone',()=>st('stones')&&!AREAS.forest.lv.stones[i].on,()=>touchStone(AREAS.forest.lv.stones[i])));
 [[2,22],[9,29],[26,22],[29,9],[4,3],[-25,3]].forEach(([x,z],i)=>sp('tr'+i,x,z,3,'road.p.tree',()=>st('key')&&!roadRun().key&&!roadRun().dug[i],()=>searchTree(i)));
 {const g=FOREST.mouth('g2','g3',4);sp('gate',g[0],g[1],3.6,'road.p.gate',()=>st('key')&&!!roadRun().key,()=>roadAdvance())}
 [[-7.5,-20],[7.5,-20],[-7,-36],[6,-36.5]].forEach(([x,z],i)=>sp('lp'+i,x,z,2.3,'road.p.lamp',()=>st('lamps')&&AREAS.forest.lv.lamps[i].t<=0,()=>lightLamp(AREAS.forest.lv.lamps[i])));
 sp('door',0,-99.5,3,'road.p.door',()=>st('door'),()=>roadEnd());
 SPOTS.push({id:'road',a:'crown',p:[8,12],r:3.1,l:'road.p.enter',lm:false,f:()=>roadMap(true)})}
/* the door in The Crown, visible from where every new player starts */
{const d=stoneDoor(2.6,3.4);d.position.set(9.4,0,10.4);d.rotation.y=Math.atan2(-1.4,1.6)+.25;AREAS.crown.g.add(d);aCirc(AREAS.crown,9.4,10.4,1.1,4);CROWN_CIRC.length&&CIRC.push(CROWN_CIRC[CROWN_CIRC.length-1]);const s=labelSprite(t('loc.road'),t('loc.road.sub'));s.position.set(9.4,5.6,10.4);s.scale.set(5,1.25,1);s.userData.k='road';AREAS.crown.g.add(s);SIGNS.push(s)}

/* ---------- the end of a world ---------- */
function roadEnd(){if(rd.done)return;const P=(text,ch)=>panel({title:t('road.end.t'),text,ch,noClose:1});
 P(t('road.end.1'),[{t:t('ui.continue'),gold:1,f:()=>P(t('road.end.2'),[0,1,2].map(i=>({t:t('road.end.c.'+i),f:()=>{S.road.why=i;P(t('road.end.r.'+i),[{t:t('road.end.go'),gold:1,f:roadFinish}])}})))}])}
function roadFinish(){const R=roadRun(),first_=S.road.lv<1,m=Math.max(1,Math.round(R.time/60));closePanel();const b=S.road.best.forest;S.road.best.forest={time:b?Math.min(b.time,Math.round(R.time)):Math.round(R.time),falls:b?Math.min(b.falls,R.falls):R.falls};if(first_){S.road.lv=1;money(80);gain('Survival',12);gain('Magic',10)}rd.done=1;/* the run is closed in roadStop, once the screen has faded and the forest is really left */memo('memo.road.forest');roadHome();
 setTimeout(()=>modal(`<h3>${esc(t('road.res.t'))}</h3><p>${esc(t('road.res.p',{m,f:R.falls}))}</p>${first_?`<p>${esc(t('road.res.r'))}</p>`:''}<p>${esc(t('road.res.n'))}</p><button class="btn gold" data-close>${esc(t('ui.close'))}</button>`),900)}
function roadMap(enter){if(mode!=='play'||overlayOpen())return;const n=S.road.lv,R=S.road.run;modal(`<h3>${esc(t('road.map.t'))}</h3><p>${esc(t('road.map.p'))}</p><div class="opts" style="gap:10px">${enter?`<button class="btn gold" id="rGo">${esc(t(R?'road.resume':n?'road.again':'road.start'))}</button>`:''}<button class="btn" data-close>${esc(t('ui.close'))}</button></div><div class="rroad">${WORLDS5.map((w,i)=>{const b=S.road.best[w.id];return`<div class="${w.live?'':'later'}"><i style="background:radial-gradient(circle at 35% 30%,#fff8,transparent 60%),${w.c}"></i><div><b>${i+1}. ${esc(t('road.w.'+w.id))}</b><span>${esc(t('road.w.'+w.id+'.d'))}</span></div><em>${esc(!w.live?t('road.building'):b?t('road.done',{m:Math.max(1,Math.round(b.time/60)),f:b.falls}):R?t('road.going'):t('road.ready'))}</em></div>`}).join('')}</div>`);
 if(enter)$('rGo').onclick=()=>{closeModal();roadEnter()}}

/* ================= CALLED FROM game.js ================= */
function roadTime(raw){if(!roadOn()||rd.slow<=0)return 1;rd.slow-=raw;return .12}
function roadTick(dt){const R=roadRun(),lv=AREAS.forest.lv;rd.t+=dt;R.time+=dt;windU.value+=dt;if(player.userData.blade!==rd.blade){player.userData.blade=rd.blade;rd.blade.visible=true}
 tickFoes(dt);tickShots(dt);tickFx(dt);tickParts(dt);tickTrail(dt);tickLumi(dt);roadLines(dt);rd.lamp.position.set(ppos.x,1.7,ppos.z);
 lv.gates.forEach(g=>{if(g.open!==g.want){g.open=clamp(g.open+dt*.55,0,1);g.g.scale.y=Math.max(.001,1-g.open*g.open);if(Math.random()<.6)puff(g.x+(Math.random()-.5)*6,.2,g.z,1,'#c9a070',1.5,.8,.2,2,1);if(g.open>=1)setGate(g,true,true)}g.s.forEach(s=>s.material.opacity=.55+.25*Math.sin(rd.t*2))});
 lv.stones.forEach(s=>{s.gl.material.opacity=lerp(s.gl.material.opacity,s.on?.75:0,dt*4);s.m.material.opacity=lerp(s.m.material.opacity,s.on?1:.4+.12*Math.sin(rd.t*1.6+s.x),dt*4)});
 lv.lamps.forEach(l=>{const was=l.t>0;if(l.t>0&&l.t<1e8&&roadStep()==='lamps'){l.t-=dt;if(l.t<=0&&was)rWhoosh(900,200,.4,.2)}const k=l.t>0?(l.t<5?.55+.45*Math.sin(rd.t*14):1):0;l.f.material.opacity=lerp(l.f.material.opacity,k*.95,dt*9);l.f2.material.opacity=l.f.material.opacity;const s=2.2+Math.sin(rd.t*11+l.x)*.18;l.f.scale.set(s,s*1.35,1)});
 lv.clues.forEach((c,i)=>{const on=R.step>=i+1;c.m.material.opacity=on?.75+.25*Math.sin(rd.t*2.4):.12;c.gl.material.opacity=on&&!R.read[i]?.4+.15*Math.sin(rd.t*2.4):.08});
 lv.blooms.forEach((b,i)=>{b.g.rotation.y=Math.sin(rd.t*.6+i)*.3;if(!b.t&&rd.hp<roadMax()-1&&!rd.dead&&Math.hypot(b.x-ppos.x,b.z-ppos.z)<1.25){b.t=1;b.g.visible=false;rd.hp=Math.min(roadMax(),rd.hp+RT.heal);RS.heal();puff(b.x,.8,b.z,34,'#ff9ad8',2.6,1,.18,-1,1)}});
 const lampStep=roadStep()==='lamps'&&R.read[2];roadGroups();if(rd.li>=100&&!R.seen.full){R.seen.full=1;roadSay('road.s.full')}if(lampStep&&!R.seen.lamps){R.seen.lamps=1}
 roadHud()}
function roadHud(){const M=roadMax();$('rHp').style.width=rd.hp/M*100+'%';$('rHpN').textContent=Math.ceil(rd.hp);$('rLi').style.width=rd.li+'%';$('rLiN').textContent=Math.round(rd.li);$('rLiB').classList.toggle('full',rd.li>=100);$('rsB').className=rd.li>=100?'rdy':'off';$('rtB').style.opacity=rd.li>=100?1:.5;const h=$('rHurt');h.style.opacity=rd.dead?1:Math.max(rd.hp<M*.3?.32+.1*Math.sin(rd.t*5):0,(+h.style.opacity||0)-.035);
 const key=I18N.lang+JSON.stringify(SET.binds);if(rd.kk!==key){rd.kk=key;$('rsA').lastElementChild.textContent=keyLabel(bindsOf('attack')[0]);$('rsD').lastElementChild.textContent=keyLabel(bindsOf('dodge')[0]);$('rsB').lastElementChild.textContent=keyLabel(bindsOf('burst')[0])}}
// the trees beside the path are not solid, so the camera is kept over the path instead of inside a trunk
function roadCam(dt){let k=1;const cx=camera.position.x-camTgt.x,cz=camera.position.z-camTgt.z;for(let i=1;i<=12;i++){const u=i/12;if(FOREST.sd(camTgt.x+cx*u,camTgt.z+cz*u)>1.5){k=Math.max(.4,(i-1)/12);break}}
 rd.ck=lerp(rd.ck||1,k,1-Math.exp(-dt*(k<(rd.ck||1)?14:3)));if(rd.ck<.995)camera.position.lerpVectors(camTgt,camera.position,rd.ck);
 if(rd.shake>0){rd.shake=Math.max(0,rd.shake-dt*.9);const s=rd.shake*.55;camera.position.x+=(Math.random()-.5)*s;camera.position.y+=(Math.random()-.5)*s;camera.position.z+=(Math.random()-.5)*s}}
function roadLight(dt){if(!AREA.level)return;forestAir(ppos.z,S&&roadRun()&&roadRun().step>4,dt)}
function roadTracker(el,force){const R=roadRun(),k=roadStep(),i=R.step;let clue='';if(k==='stones'&&R.read[0])clue=clueText(0);if(k==='key'&&R.read[1]&&!R.key)clue=clueText(1);if(k==='lamps'&&R.read[2])clue=clueText(2);
 const ctl=!R.seen.t_attack||!R.seen.t_dodge?`<div class="ob"><span class="m">◆</span><span>${isTouch?esc(t('road.how.touch')):t('road.how').replace('{a}',kbd('attack')).replace('{d}',kbd('dodge'))}</span></div>`:'';
 const lit=k==='lamps'?AREAS.forest.lv.lamps.filter(l=>l.t>0).length:0;const pr=k==='stones'?` (${R.got}/3)`:k==='lamps'?` (${lit}/4)`:'';
 const h=`<div class="hd"><span class="k">${esc(t('road.lv',{n:1}))} · ${i+1}/${RSTEPS.length}</span>${minBtn()}</div><h4>${esc(t('road.w.forest'))}</h4><div class="body"><div class="ob"><span class="m">◆</span><span>${esc(t(k==='key'&&R.key?'road.o.key2':'road.o.'+k)+pr)}</span></div>${clue?`<div class="cl">${esc(clue)}</div>`:''}${ctl}<div class="nav"><span class="arr" id="trkArr">↑</span><span id="trkDist"></span></div></div>`;
 el.classList.toggle('mini',!!SET.trackerMin);const key=h+I18N.lang+'road';if(key===trkKey&&!force)return;trkKey=key;el.innerHTML=h;el.querySelector('.min').onclick=()=>{SET.trackerMin=!SET.trackerMin;saveSettings();updateTracker(true)}}
// the road's own line under the current mission while in Aurelia
function roadCard(){if(!S.flags.welcomed||S.road.lv)return'';return`<div class="rc body"><span class="k">${esc(t('loc.road'))}</span><div class="d">${esc(t(S.road.run?'road.card.go':'road.card'))}</div><button data-road="1">${esc(t(S.road.follow?'road.unfollow':'road.follow'))}</button></div>`}
$('trk').addEventListener('click',e=>{if(e.target.dataset&&e.target.dataset.road){S.road.follow=S.road.follow?0:1;updateTracker(true)}});
const roadFollow=()=>S&&!AREA.level&&S.flags.welcomed&&S.road.follow&&!S.road.lv;
