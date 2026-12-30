/* AFTERLIFE motion: everything that moves a person. Loaded after world.js, before characters.js is used.

   Three layers are added together every frame:
   1. Recorded clips (idle, walk, run, talk, wave, jump, land), blended by speed. Walk and run are kept
      in step with each other, and their rate follows the ground speed so feet do not slide.
   2. Fight moves (Guard, Attack1-3, Dodge, Hit, Fall). They are not recorded: MOVES below lists a few
      poses by where the hips, chest, hands and feet are, and `bakeClip` solves the arms and legs (two-bone
      IK) at 30 frames a second, so planted feet stay planted. They bake once, for both body shapes.
   3. Small live movements: leaning into speed and turns, breathing, looking at people, blinking,
      talking lips, hair and skirts that lag behind.

   Use: animChar(ch,speed,dt,air) every frame; gesture(ch,'Attack1') plays a move once, gesture(ch,null)
   lets go; ch.userData.guard=true is a fighting stance; FIGHT[name] = {secs,hit} in seconds. */

const UP=new THREE.Vector3(0,1,0),X1=new THREE.Vector3(1,0,0),Z1=new THREE.Vector3(0,0,1);
/* ---------- fight moves as poses ----------
   Units are metres in a 1.7 m body facing +z, x>0 is the character's left. t: seconds.
   hip [x,y,z] moves the hips from standing, hr [pitch,yaw,roll] turns them; ch the chest on top of them; hd the head (kept level by itself).
   L/R: hands measured from the middle of the shoulders, turning with the chest. fl/fr: feet [x,lift,z,yaw,pitch]. */
const GUARD={hip:[0,-.07,0],hr:[.06,-.5,0],ch:[.12,-.12,0],hd:[.06,.55,0],L:[.20,.05,.28],R:[.02,.0,.22],fl:[.12,0,.24,-.12,0],fr:[-.14,0,-.22,-.75,0],fist:1};
const G=o=>Object.assign({},GUARD,o);
const REST={hip:[0,-.012,0],hr:[0,0,0],ch:[.02,0,0],hd:[0,0,0],L:[.235,-.535,.045],R:[-.235,-.535,.045],fl:[.105,0,.02,.2,0],fr:[-.105,0,-.02,-.26,0],fist:.06,rest:1};
const I=o=>Object.assign({},REST,o);
const MOVES={
 // standing: the weight goes from one leg to the other and the shoulders answer
 Idle:{loop:1,k:[[0,I()],[1.5,I({hip:[.034,-.018,.004],hr:[0,.05,-.045],ch:[.03,-.05,.06],hd:[.02,.05,-.02],L:[.25,-.53,.03],R:[-.232,-.54,.06]})],[3.4,I({hip:[.03,-.016,0],hr:[0,.03,-.04],ch:[.0,-.02,.05],hd:[-.02,-.08,0],L:[.248,-.528,.04],R:[-.235,-.532,.055]})],
  [4.9,I({hip:[-.03,-.018,.002],hr:[0,-.05,.042],ch:[.03,.05,-.055],hd:[.0,-.04,.02],L:[.232,-.54,.055],R:[-.25,-.53,.03]})],[6.6,I({hip:[-.026,-.015,0],hr:[0,-.03,.035],ch:[.005,.02,-.045],hd:[-.02,.06,0],L:[.235,-.532,.05],R:[-.246,-.528,.04]})],[8,I()]]},
 Guard:{loop:1,k:[[0,G()],[.35,G({hip:[.012,-.092,.012],L:[.20,.035,.275],R:[.02,-.01,.22]})],[.7,G({hip:[0,-.066,0]})],[1.05,G({hip:[-.012,-.092,.008],L:[.205,.055,.28],R:[.02,.01,.225]})],[1.4,G()]]},
 // straight left, straight right
 Attack1:{hit:.17,k:[[0,G()],[.08,G({hip:[0,-.09,-.03],hr:[.04,-.62,0],ch:[.08,-.25,0],L:[.12,.02,.24]})],[.17,G({hip:[.02,-.10,.13],hr:[.10,-.42,0],ch:[.14,-.36,0],L:[.37,-.01,.47],R:[.02,.0,.2],fl:[.12,0,.38,-.05,0]})],
  [.24,G({hip:[.02,-.10,.13],hr:[.10,-.42,0],ch:[.14,-.34,0],L:[.36,-.02,.455],R:[.02,.0,.2],fl:[.12,0,.38,-.05,0]})],[.48,G()]]},
 Attack2:{hit:.22,k:[[0,G()],[.1,G({hip:[-.02,-.1,-.05],hr:[.05,-.72,0],ch:[.08,-.3,0],R:[-.17,-.06,.14]})],[.22,G({hip:[.03,-.11,.17],hr:[.12,.22,0],ch:[.18,.42,.04],hd:[.04,-.5,0],R:[-.34,.0,.52],L:[.11,.04,.22],fl:[.13,0,.36,-.05,0],fr:[-.13,.0,-.16,-.2,.62]})],
  [.31,G({hip:[.03,-.11,.17],hr:[.12,.22,0],ch:[.18,.40,.04],hd:[.04,-.48,0],R:[-.335,-.01,.505],L:[.11,.04,.22],fl:[.13,0,.36,-.05,0],fr:[-.13,.0,-.16,-.2,.6]})],[.6,G()]]},
 // high kick with the back leg
 Attack3:{hit:.33,k:[[0,G()],[.13,G({hip:[.03,-.13,.03],hr:[.05,-.62,0],ch:[.12,-.2,0],L:[.12,.05,.28]})],[.24,G({hip:[.08,-.02,.14],hr:[-.12,.25,-.12],ch:[.1,-.05,0],hd:[.05,-.1,0],fl:[.11,0,.22,.55,0],fr:[-.10,.62,.30,.1,.25]})],
  [.33,G({hip:[.10,.0,.16],hr:[-.38,.75,-.22],ch:[.12,-.25,.1],hd:[.25,-.45,.1],L:[.17,.03,.26],R:[-.3,-.16,.05],fl:[.11,0,.22,1.1,0],fr:[-.03,1.02,.93,.2,-.1]})],
  [.42,G({hip:[.10,.0,.16],hr:[-.36,.72,-.2],ch:[.12,-.22,.1],hd:[.25,-.45,.1],L:[.17,.03,.26],R:[-.3,-.16,.05],fl:[.11,0,.22,1.1,0],fr:[-.03,.99,.9,.2,-.05]})],[.56,G({hip:[.05,-.06,.12],hr:[0,.1,-.05],ch:[.1,-.1,0],hd:[.05,0,0],fl:[.11,0,.22,.5,0],fr:[-.12,.45,.32,-.1,.2]})],[.82,G()]]},
 // slip back and to the side
 Dodge:{k:[[0,G()],[.12,G({hip:[.13,-.24,-.16],hr:[-.05,-.62,-.16],ch:[-.12,-.2,-.3],hd:[.15,.7,.2],L:[.1,-.03,.27],R:[-.1,-.05,.24],fl:[.14,0,.14,-.12,.2],fr:[-.02,0,-.4,-.75,0]})],[.3,G({hip:[.16,-.27,-.2],hr:[0,-.62,-.18],ch:[.05,-.2,-.32],hd:[.05,.7,.22],L:[.1,-.03,.27],R:[-.1,-.05,.24],fl:[.14,0,.14,-.12,.1],fr:[-.02,0,-.4,-.75,0]})],[.55,G()]]},
 Hit:{k:[[0,G()],[.07,G({hip:[-.02,-.08,-.10],hr:[-.12,-.3,.06],ch:[-.32,.35,.12],hd:[-.4,-.3,.15],L:[.2,-.2,.3],R:[-.24,-.22,.2]})],[.2,G({hip:[-.02,-.13,-.17],hr:[.02,-.35,.05],ch:[.18,.2,.1],hd:[.15,-.05,.1],L:[.17,-.16,.27],R:[-.2,-.2,.2],fr:[-.14,0,-.38,-.75,0]})],[.48,G()]]},
 // knees give way, the body turns to its side and rests on the ground
 Fall:{hold:1,k:[[0,G()],[.14,G({hip:[0,-.08,-.13],hr:[-.25,-.35,0],ch:[-.38,.2,.1],hd:[-.35,-.1,.1],L:[.3,-.05,.26],R:[-.32,-.05,.2],fist:.4})],
  [.42,G({hip:[0,-.40,-.27],hr:[-.45,-.25,0],ch:[-.05,.1,.05],hd:[.3,0,0],L:[.36,-.25,.12],R:[-.36,-.25,.05],fl:[.15,0,.2,.05,0],fr:[-.15,0,.12,-.2,.2],fist:.25})],
  [.66,G({hip:[0,-.79,-.44],hr:[-.95,-.15,0],ch:[.1,.05,0],hd:[.45,0,0],L:[.44,-.26,.0],R:[-.44,-.26,-.02],fl:[.16,0,.18,.15,0],fr:[-.16,0,.12,-.2,0],fist:.2})],
  [.86,G({hip:[0,-.835,-.50],hr:[-1.5,-.05,0],ch:[-.03,.02,0],hd:[-.02,.15,0],L:[.46,-.18,.0],R:[-.44,-.3,.02],fl:[.17,.02,.28,.4,-.5],fr:[-.15,.0,.1,-.25,0],fist:.2})],
  [1.0,G({hip:[0,-.82,-.50],hr:[-1.5,-.05,0],ch:[.02,.02,0],hd:[.06,.3,0],L:[.46,-.2,.03],R:[-.44,-.3,.05],fl:[.18,.04,.32,.55,-1.0],fr:[-.15,.0,.1,-.25,0],fist:.2})],
  [1.25,G({hip:[0,-.835,-.50],hr:[-1.52,-.05,0],ch:[-.02,.02,0],hd:[.0,.45,0],L:[.46,-.22,.0],R:[-.44,-.32,.02],fl:[.2,.04,.33,.6,-1.15],fr:[-.16,.0,.1,-.3,0],fist:.2})]]}
};
const FIGHT={};for(const n in MOVES)if(!MOVES[n].loop)FIGHT[n]={secs:MOVES[n].k[MOVES[n].k.length-1][0],hit:MOVES[n].hit||0};
const ONESHOT=n=>n in FIGHT;

/* ---------- pose solver ---------- */
const SPINE=['spine05','spine04','spine03','spine02','spine01'],NECK=['neck01','neck02','neck03','head'];
function rigOf(model){const b={};model.traverse(o=>{if(o.isBone)b[o.name]=o});return b}
// bones that turn as one stiff segment in a solved pose, and the two joints of each limb
const LIMB=s=>({arm:['upperarm01'+s,'lowerarm01'+s,'wrist'+s],leg:['upperleg01'+s,'lowerleg01'+s,'foot'+s]});
function bakeMoves(tpl){// → AnimationClips made from MOVES
 const model=THREE.SkeletonUtils.clone(tpl.scene),b=rigOf(model),names=Object.keys(b);
 
 const bind={};names.forEach(n=>bind[n]=b[n].quaternion.clone());const rootP=b.root.position.clone();model.updateMatrixWorld(true);
 const W=n=>b[n].getWorldPosition(new THREE.Vector3()),WQ=n=>b[n].getWorldQuaternion(new THREE.Quaternion());
 const base={foot:{L:W('footL'),R:W('footR')},fq:{L:WQ('footL'),R:WQ('footR')},rq:WQ('root'),sq:WQ('spine01'),hq:WQ('head')};
 const sh0=W('upperarm01L').add(W('upperarm01R')).multiplyScalar(.5),scale=sh0.y/1.36;
 const chest=b.spine01,shLocal=chest.worldToLocal(sh0.clone());
 // finger curl axis: across the knuckles
 const fing={};for(const s of 'LR'){const ax=W('finger2-1'+s).sub(W('finger5-1'+s)).normalize();fing[s]={ax,q:WQ('wrist'+s)};
  fing[s].names=names.filter(n=>/^finger[2-5]/.test(n)&&n.endsWith(s));fing[s].thumb=names.filter(n=>/^finger1/.test(n)&&n.endsWith(s))}
 const q=new THREE.Quaternion(),pq=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3();
 const setW=(n,wq)=>{b[n].parent.getWorldQuaternion(pq);b[n].quaternion.copy(pq.invert().multiply(wq));b[n].updateMatrixWorld(true)};
 const turnW=(n,dq)=>setW(n,dq.clone().multiply(WQ(n)));
 const aim=(n,child,to)=>{const p=W(n),d=W(child).sub(p).normalize(),g=to.clone().sub(p).normalize();turnW(n,new THREE.Quaternion().setFromUnitVectors(d,g))};
 function ik([a,m,c],tgt,pole){const A=W(a),M=W(m),C=W(c),l1=A.distanceTo(M),l2=M.distanceTo(C);const dir=tgt.clone().sub(A);let d=dir.length();d=Math.min(d,(l1+l2)*.995);dir.normalize();
  const x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x));const p=pole.clone().addScaledVector(dir,-pole.dot(dir)).normalize();
  const knee=A.clone().addScaledVector(dir,x).addScaledVector(p,h);aim(a,m,knee);aim(m,c,A.clone().addScaledVector(dir,d))}
 function pose(P){for(const n of names)b[n].quaternion.copy(bind[n]);
  b.root.position.copy(rootP);model.updateMatrixWorld(true);
  const rw=W('root').add(v.set(P.hip[0],P.hip[1],P.hip[2]).multiplyScalar(scale));b.root.position.copy(b.root.parent.worldToLocal(rw));
  const hq=new THREE.Quaternion().setFromEuler(e.set(P.hr[0],P.hr[1],P.hr[2],'YXZ'));setW('root',hq.clone().multiply(base.rq));
  const cq=new THREE.Quaternion().setFromEuler(e.set(P.ch[0],P.ch[1],P.ch[2],'YXZ'));const full=hq.clone().multiply(cq);
  SPINE.forEach((n,i)=>{const part=new THREE.Quaternion().slerp(cq,1/SPINE.length);const w=hq.clone().multiply(part).multiply(hq.clone().invert());turnW(n,w)});
  const nq=new THREE.Quaternion().setFromEuler(e.set(P.hd[0],P.hd[1],P.hd[2],'YXZ'));NECK.forEach(n=>{const part=new THREE.Quaternion().slerp(nq,.25);turnW(n,full.clone().multiply(part).multiply(full.clone().invert()))});
  const S=chest.localToWorld(shLocal.clone());
  for(const s of 'LR'){const sg=s==='L'?1:-1,{arm,leg}=LIMB(s),f=P['f'+s.toLowerCase()];
   const hand=S.clone().add(v.set(P[s][0],P[s][1],P[s][2]).multiplyScalar(scale).applyQuaternion(full));
   const reach=hand.clone().sub(S).normalize();turnW('clavicle'+s,new THREE.Quaternion().setFromAxisAngle(v.set(0,1,0).applyQuaternion(full),-sg*.22*Math.max(0,reach.dot(new THREE.Vector3(0,0,1).applyQuaternion(full)))));
   ik(arm,hand,new THREE.Vector3(sg*.55,-1,-.35).applyQuaternion(full));
   // the hand follows the forearm, knuckles up, fingers closed by P.fist
   const fore=W(arm[2]).sub(W(arm[1])).normalize(),palm=P.rest?new THREE.Vector3(-sg*.35,0,1):new THREE.Vector3(-sg*.9,.45,0);
   const hd=W('finger3-1'+s).sub(W(arm[2])).normalize();turnW(arm[2],new THREE.Quaternion().setFromUnitVectors(hd,fore).slerp(new THREE.Quaternion(),.15));
   const kn=W('finger2-1'+s).sub(W('finger5-1'+s)).normalize(),want=palm.applyQuaternion(full);want.addScaledVector(fore,-want.dot(fore)).normalize();
   const flat=kn.clone().addScaledVector(fore,-kn.dot(fore)).normalize();let an=Math.acos(clamp(flat.dot(want),-1,1));if(flat.clone().cross(want).dot(fore)<0)an=-an;
   const tw=(P.rest||P.fist)*an;turnW('lowerarm02'+s,new THREE.Quaternion().setFromAxisAngle(fore,tw*.5));turnW(arm[2],new THREE.Quaternion().setFromAxisAngle(fore,tw*.5));
   const ax=W('finger2-1'+s).sub(W('finger5-1'+s)).normalize().multiplyScalar(-sg);for(const n of fing[s].names)turnLocalChain(n,ax,(.22+1.35*P.fist)*(n.includes('-1')?1:1.05));
   for(const n of fing[s].thumb)turnLocalChain(n,ax,.45*P.fist);
   const ft=base.foot[s].clone();ft.x=f[0]*scale;ft.z=base.foot[s].z+f[2]*scale;ft.y+=f[1]*scale+Math.max(0,Math.sin(f[4]))*.13*scale;
   const fy=new THREE.Quaternion().setFromAxisAngle(UP,f[3]),out=new THREE.Vector3(sg*.22,.15,1).applyQuaternion(fy).lerp(new THREE.Vector3(sg*.3,.4,1).applyQuaternion(hq),.35);
   ik(leg,ft,out);setW(leg[2],fy.multiply(new THREE.Quaternion().setFromAxisAngle(X1,f[4])).multiply(base.fq[s]))}}
 const cum=new THREE.Quaternion();function turnLocalChain(n,ax,a){turnW(n,cum.setFromAxisAngle(ax,a))}
 const mixP=(A,B,t)=>{const o={};for(const k in A)o[k]=Array.isArray(A[k])?A[k].map((x,i)=>x+(B[k][i]-x)*t):A[k]+(B[k]-A[k])*t;return o};
 const clips=[],fps=30;
 for(const nm in MOVES){const K=MOVES[nm].k,end=K[K.length-1][0],N=Math.round(end*fps),times=[],Q={},R=[];names.forEach(n=>Q[n]=[]);const last={};
  for(let i=0;i<=N;i++){const t=i/N*end;let j=0;while(j<K.length-2&&t>K[j+1][0])j++;const u=clamp((t-K[j][0])/(K[j+1][0]-K[j][0]),0,1);
   // strikes speed up into the hit; everything else eases both ways
   const strike=MOVES[nm].hit&&Math.abs(K[j+1][0]-MOVES[nm].hit)<.001,s=strike?u*u*(1.6-.6*u):u*u*(3-2*u);pose(mixP(K[j][1],K[j+1][1],s));times.push(t);
   for(const n of names){const z=b[n].quaternion;if(last[n]&&last[n].dot(z)<0)z.set(-z.x,-z.y,-z.z,-z.w);(last[n]=last[n]||new THREE.Quaternion()).copy(z);Q[n].push(z.x,z.y,z.z,z.w)}R.push(b.root.position.x,b.root.position.y,b.root.position.z)}
  const tr=names.map(n=>new THREE.QuaternionKeyframeTrack(n+'.quaternion',times,Q[n]));tr.push(new THREE.VectorKeyframeTrack('root.position',times,R));clips.push(new THREE.AnimationClip(nm,end,tr).optimize())}
 return clips}
function gaitPhase(tpl,name){// where in the clip the left foot is furthest forward (0..1), so walk and run can be kept in step
 const m=THREE.SkeletonUtils.clone(tpl.scene),b=rigOf(m),mx=new THREE.AnimationMixer(m),c=tpl.animations.find(x=>x.name===name),a=mx.clipAction(c);a.play();let re=0,im=0;const p=new THREE.Vector3(),q=new THREE.Vector3();
 for(let i=0;i<24;i++){mx.setTime(i/24*c.duration);m.updateMatrixWorld(true);const d=b.footL.getWorldPosition(p).z-b.footR.getWorldPosition(q).z,t=i/24*6.28318;re+=d*Math.cos(t);im+=d*Math.sin(t)}return ((Math.atan2(im,re)/6.28318)+1)%1}
function prepareMotion(){for(const k in CHAR.tpl){const t=CHAR.tpl[k];CHAR.phase[k]={Walk:gaitPhase(t,'Walk'),Run:gaitPhase(t,'Run')};t.animations=t.animations.filter(c=>!MOVES[c.name]).concat(bakeMoves(t))}}

/* ---------- one person ---------- */
const LIVE=['spine05','spine03','spine01','neck01','head','upperleg01L','upperleg01R','upperarm01L','upperarm01R','eyeL','eyeR'];
function setupMotion(root,model,fr,L){const u=root.userData,tpl=CHAR.tpl[fr],mixer=new THREE.AnimationMixer(model),act={},w={};
 for(const c of tpl.animations){const a=mixer.clipAction(c);a.play();a.setEffectiveWeight(c.name==='Idle'?1:0);act[c.name]=a;w[c.name]=c.name==='Idle'?1:0;if(ONESHOT(c.name)){a.setLoop(THREE.LoopOnce);a.clampWhenFinished=true;a.enabled=true}
  else if(!/^(Walk|Run)$/.test(c.name))a.time=Math.random()*c.duration}
 const cl=(CHAR.man&&CHAR.man[fr==='M'?'male':'female']||{}).clips||{},b=rigOf(model),P={};model.updateMatrixWorld(true);
 // the turn from body space to each bone's own space, taken in the bind pose
 for(const n of LIVE)if(b[n]){const q=b[n].parent.getWorldQuaternion(new THREE.Quaternion());P[n]={b:b[n],q,i:q.clone().invert(),keep:b[n].quaternion.clone()}}
 Object.assign(u,{mixer,act,w,model,live:P,air:false,gest:null,gestT:0,style:{Relaxed:.92,Confident:1,Energetic:1.1}[L.anim]||1,ref:{w:(cl.Walk&&cl.Walk.speed)||1.45,r:(cl.Run&&cl.Run.speed)||3.4},
  ph:Math.random(),phase:CHAR.phase[fr],blink:1+Math.random()*3,t:Math.random()*60,lean:0,bank:0,vs:0,yaw0:null,acc:0,lk:{y:0,p:0},tw:0,sv:new THREE.Vector3(),wv:new THREE.Vector3(),pp:null,skip:0,dt:0,sac:[0,0,0]})}
function gesture(ch,name){const u=ch.userData;if(!u.skinned)return;if(!name){u.gest=null;return}if(!u.act[name])return;
 u.gest=name;u.gestT=u.act[name].getClip().duration;const a=u.act[name];a.reset();a.play();a.setEffectiveWeight(u.w[name]||0);if(ONESHOT(name)){a.setLoop(THREE.LoopOnce);a.clampWhenFinished=true}}
const _e=new THREE.Euler(),_q=new THREE.Quaternion(),_v=new THREE.Vector3(),_o=new THREE.Vector3();
function bend(u,n,x,y,z){const L=u.live[n];if(!L)return;_q.setFromEuler(_e.set(x,y,z,'YXZ'));L.b.quaternion.premultiply(L.q).premultiply(_q).premultiply(L.i)}
const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const show=(p,on)=>{if(p)on?p[0].layers.enable(0):p[0].layers.disable(0)};// not `visible`: a level may hide these for its own reasons
function animChar(ch,spd,dt,air){const u=ch.userData;if(!u.skinned)return animCharLegacy(ch,spd,dt);
 // people far away move at a lower rate; nobody sees the difference and slow computers do
 const far=camera.position.distanceTo(ch.position),nth=mode==='creator'||u.gest?1:far>45?4:far>20?2:1;u.dt+=dt;if(++u.skip<nth)return;u.skip=0;dt=u.dt;u.dt=0;if(dt<=0)return;
 if(mode!=='creator'){const low=LOOK.tier==='low',d0=low?8:14,fr=far>(u.far==='far'?d0-1:d0+1)?'far':low?'mid':'near',sh=far<24;if(fr!==u.far||sh!==u.sh){u.far=fr;u.sh=sh;for(const a of u.all){a.o.geometry=fr==='near'?a.near:lod(a.near,fr);a.o.castShadow=a.shadow&&sh}}}
 u.t+=dt;const W=u.w,A=u.act,fight=u.gest&&ONESHOT(u.gest),tg={};
 if(air&&!u.air&&A.Jump)A.Jump.time=0;u.air=!!air;
 if(fight)tg[u.gest]=1;else if(air&&A.Jump)tg.Jump=1;else if(u.gest==='Land'&&spd<3)tg.Land=1;
 else if(spd>.15){const r=clamp((spd-2.3)/2.1,0,1),m=clamp(spd/.9,0,1),s=r*r*(3-2*r);tg.Walk=(1-s)*m;tg.Run=s*m;tg[u.guard?'Guard':'Idle']=1-m}
 else if(u.gest)tg[u.gest]=1;else if(u.guard)tg.Guard=1;else if(u.talk)tg.Talk=1;else tg.Idle=1;
 if(u.gest){u.gestT-=dt;if(u.gestT<=0&&u.gest!=='Fall')u.gest=null}
 const k=1-Math.exp(-dt*(fight?26:air||u.gest==='Land'?15:u.guard?12:8.5));let sum=0;for(const n in W){W[n]+=((tg[n]||0)-W[n])*k;if(W[n]<.002&&!tg[n])W[n]=0;sum+=W[n]}
 for(const n in W)A[n].setEffectiveWeight(W[n]/(sum||1));
 // one step clock for walking and running. Fast running takes longer strides instead of only quicker ones.
 const runK=W.Run/(W.Walk+W.Run+1e-4),reach=clamp((spd-u.ref.r)/6,0,1),dW=A.Walk.getClip().duration,dR=A.Run.getClip().duration;
 const rate=lerp(clamp(spd/u.ref.w,.7,1.9)/dW,clamp(spd/(u.ref.r*(1+reach*.42)),.72,1.62)/dR,runK);u.ph=(u.ph+dt*rate)%1;
 A.Walk.time=((u.ph+u.phase.Walk)%1)*dW;A.Run.time=((u.ph+u.phase.Run)%1)*dR;A.Walk.timeScale=A.Run.timeScale=0;
 for(const n in u.live)u.live[n].b.quaternion.copy(u.live[n].keep);// undo last frame's live movement
 u.mixer.update(dt);
 for(const n in u.live)u.live[n].keep.copy(u.live[n].b.quaternion);
 // how the body really moved, in its own directions
 const yaw=ch.rotation.y;if(u.yaw0===null)u.yaw0=yaw;let dy=yaw-u.yaw0;dy-=Math.round(dy/6.28318)*6.28318;u.yaw0=yaw;const turn=clamp(dy/dt,-7,7);
 if(!u.pp)u.pp=ch.position.clone();_v.copy(ch.position).sub(u.pp).divideScalar(dt);u.pp.copy(ch.position);if(_v.length()>20)_v.set(0,0,0);
 const c=Math.cos(yaw),s=Math.sin(yaw),fx=_v.x*c-_v.z*s,fz=_v.x*s+_v.z*c;const near=far<20||mode==='creator';
 u.vs=damp(u.vs,spd,6,dt);u.acc=damp(u.acc,clamp((spd-u.vs)*.05,-.16,.16),9,dt);
 const run=W.Run,still=clamp(1-spd,0,1)*(fight?0:1);
 u.lean=damp(u.lean,air?.04:u.acc+run*(.03+reach*.12),8,dt);u.bank=damp(u.bank,fight?0:clamp(-turn*spd*.0075,-.24,.24),7,dt);
 u.model.rotation.x=u.lean;u.model.rotation.z=u.bank;
 if(near){const br=Math.sin(u.t*1.55*u.style),q=run*reach;
  if(q>.01)for(const n of ['upperleg01L','upperleg01R'])amplify(u,n,1+q*.3);
  bend(u,'spine05',0,-turn*.012*(1-still),0);bend(u,'spine03',br*.010*(1+still),0,Math.sin(u.t*.42)*.012*still);bend(u,'spine01',-br*.014+run*.03,turn*.018,-u.bank*.5);
  // look at someone nearby, otherwise look into the turn or slowly around
  let ty=clamp(turn*.09,-.45,.45)*(1-still)+Math.sin(u.t*.31)*Math.sin(u.t*.17)*.28*still*(u.guard?0:1),tp=Math.sin(u.t*.23)*.05*still;
  if(u.look&&!fight){_o.copy(u.look).sub(ch.position);const d=Math.hypot(_o.x,_o.z);let a=Math.atan2(_o.x,_o.z)-yaw;a-=Math.round(a/6.28318)*6.28318;if(d<7&&Math.abs(a)<1.9){ty=clamp(a,-1.05,1.05);tp=clamp(-(_o.y||0)/Math.max(d,.6),-.35,.35)}}
  if(fight||u.act.Fall&&W.Fall>.1)ty=tp=0;
  u.lk.y=damp(u.lk.y,ty,4.5,dt);u.lk.p=damp(u.lk.p,tp,4.5,dt);bend(u,'neck01',u.lk.p*.4,u.lk.y*.4,0);bend(u,'head',u.lk.p*.6-u.lean*.7+br*.006,u.lk.y*.6,-u.bank*.55);
  // eyes jump a little ahead of the head
  u.sac[2]-=dt;if(u.sac[2]<0){u.sac[2]=.5+Math.random()*2.2;u.sac[0]=(Math.random()-.5)*(u.look?.07:.22);u.sac[1]=(Math.random()-.5)*.08}
  const ex=clamp((ty-u.lk.y)*.5+u.sac[0],-.4,.4);bend(u,'eyeL',u.sac[1],ex,0);bend(u,'eyeR',u.sac[1],ex,0);
  // hair and skirts lag behind (a damped spring in body space)
  _o.set(-fx*.028+turn*.022,-(_v.y)*.02,-fz*.026);const h=Math.min(dt,.033);for(let i=0;i<2;i++){u.wv.addScaledVector(_v.copy(_o).sub(u.sv),95*h/2).multiplyScalar(Math.exp(-7*h/2));u.sv.addScaledVector(u.wv,h/2)}
  if(u.sv.length()>.3)u.sv.setLength(.3);u.sway.copy(u.sv)
 }
 // face
 u.blink-=dt;let bl=0;if(u.blink<0){bl=clamp(1-Math.abs(u.blink+.065)/.065,0,1);if(u.blink<-.13)u.blink=Math.random()<.18?.12:2+Math.random()*3.5}if(u.gest==='Fall')bl=1;
 const strain=fight?.7:u.guard?.35:0,tk=u.talk?Math.max(0,Math.sin(u.t*9.3)*.5+Math.sin(u.t*14.7+1)*.35+.1):0;
 const F={Blink:Math.max(bl,strain*.12),Smile:u.talk?.38:u.guard||fight?0:u.keys.Smile,MouthOpen:tk*.55+(fight?.25:0),BrowUp:u.talk?clamp(Math.sin(u.t*1.9),0,1)*.5:0,BrowDown:strain};
 if(near)for(const m of u.meshes){const d=m.morphTargetDictionary,f=m.morphTargetInfluences;for(const n in F)if(d[n]!==undefined)f[d[n]]=n==='Blink'?F[n]:damp(f[d[n]],F[n],n==='MouthOpen'?22:7,dt)}
 // tiny parts are not drawn from far away
 const tiny=far<14||mode==='creator';for(const n of ['Lashes','Brows'])show(u.parts[n],tiny);const eye=far<32||mode==='creator';for(const n of ['Eye_L','Eye_R'])show(u.parts[n],eye);
 u.blob.visible=LOOK.tier==='low'&&far<40&&mode!=='creator'}
const _i=new THREE.Quaternion();
function amplify(u,n,k){const L=u.live[n];if(!L)return;// widen a swing around the leg's straight-down pose
 if(!L.mid)L.mid=L.keep.clone();const q=L.b.quaternion;if(L.mid.dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);L.mid.slerp(q,.02);
 _i.copy(L.mid).invert().premultiply(q);const a=2*Math.acos(clamp(_i.w,-1,1));if(a<1e-3)return;const s=Math.sqrt(1-_i.w*_i.w)||1;_v.set(_i.x/s,_i.y/s,_i.z/s);_i.setFromAxisAngle(_v,a*k);q.copy(_i).multiply(L.mid)}
