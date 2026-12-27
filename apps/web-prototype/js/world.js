/* AFTERLIFE prototype: engine, data and the 3D world of The Crown. Text lives in locales/*.js. */
/* ================= UTIL ================= */
const $=i=>document.getElementById(i);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
let seed=11;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pick=a=>a[Math.floor(rnd()*a.length)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SAVE='afterlife.save.v1';

const hot=window.claude&&window.claude.hot;

if(!window.THREE){document.querySelector('#title .ver').textContent=t('err.engine');throw new Error('no three')}

/* ================= DATA ================= */
const SK=['Intelligence','Creativity','Physical','Social','Business','Survival','Magic'];
const SKC={Intelligence:'#7ad7ff',Creativity:'#ff8fc8',Physical:'#ff9a5a',Social:'#ffd36b',Business:'#e8c46a',Survival:'#7be0a0',Magic:'#b48cff'};
const STAGES=[0,1,2,3,4,5,6];const stageName=i=>t('stage.'+i);
const SKINS=['#ffe3d3','#f6c9a8','#e0a982','#c08259','#93603d','#64402a','#3f281b'];
const HAIRC=['#1b1420','#4a2c1d','#a8652f','#f2d27a','#eef0ff','#e0679a','#6a7cff','#3ad1c0'];
const EYES=['#5a3a22','#2f6fd6','#2f9e63','#8a4fd8','#d9a53a','#c93a5a'];
const HAIRS_F=['Long flow','Soft bob','High pony','Twin buns','Curly volume','Pixie','Wavy','Twin braids'],HAIRS_M=['Short crop','Textured','Buzz cut','Swept','Afro','Curly top','Man bun','Shoulder length'];
const HAIRS=HAIRS_F.concat(HAIRS_M);
const HAIR_MESH={'Long flow':'hair_long','Soft bob':'hair_bob','High pony':'hair_pony','Twin buns':'hair_buns','Short crop':'hair_short','Textured':'hair_textured','Spiked':'hair_textured','Buzz cut':'hair_buzz','Swept':'hair_medium',
 'Curly volume':'hair_curly','Pixie':'hair_pixie','Wavy':'hair_wavy','Twin braids':'hair_braids','Afro':'hair_afro','Curly top':'hair_curly','Man bun':'hair_bun','Shoulder length':'hair_shoulder'};
const FRAMES=['Feminine','Masculine'];
const BODIES_F=['Classic','Slim','Athletic','Curvy','Plus'],BODIES_M=['Classic','Slim','Athletic','Broad','Plus'];
const HEIGHTS=['Petite','Average','Tall'],HEIGHT_K={Petite:.95,Average:1,Tall:1.05};
/* Colourways: any outfit can be worn in these colours (top, bottom, outer layer). 0 = the outfit's own colours. */
const CWAYS=[null,['#f7c6d9','#3b2b4f','#d4608a'],['#c8f2e0','#24424a','#3aa889'],['#ff7a45','#5a2e2e','#ffc36a'],['#2a2a30','#16161a','#8a8a96'],['#d6ecff','#2a3f6a','#5a8ae0'],['#e8dcff','#4a3a7a','#9b7ae8'],['#c9b48a','#4a3a2c','#8a6a4a'],['#fff4b8','#2f4a3a','#e8b53a'],['#ff9a8a','#22263a','#ffffff']];
const cwSwatch=i=>i?`linear-gradient(135deg,${CWAYS[i][0]} 50%,${CWAYS[i][1]} 50%)`:'conic-gradient(#e8c46a,#8b6cff,#3ec6e0,#e8c46a)';
const FACES=['Classic','Soft','Sharp'],FEATURES=['Natural','Petite nose','Full lips'];
const frameOf=L=>L.frame||(['Short crop','Spiked','Textured','Buzz cut','Swept','Afro','Curly top','Man bun','Shoulder length'].includes(L.hair)?'Masculine':'Feminine');
const BODIES=['Slim','Athletic','Curvy','Broad'];
const ACCS=['None','Visor glasses','Gold earrings','Halo circlet'];
const MAKEUP=['None','Soft glow','Bold lip'];
const VOICES=['Warm','Bright','Low'];
const ANIMS=['Relaxed','Confident','Energetic'];
const OUTFITS={
 street:{p:0,top:'#262a46',acc:'#8b6cff',bot:'#191a28',legs:'pants',shoe:'#f1f1f5',jacket:1,glow:1},
 casual:{p:0,top:'#f2efe9',acc:'#e4a84e',bot:'#3d5a80',legs:'shorts',shoe:'#c9a97a'},
 sport:{p:55,top:'#ffffff',acc:'#3ec6e0',bot:'#22314f',legs:'shorts',shoe:'#3ec6e0'},
 beach:{p:80,top:'#40c9d6',acc:'#ffd1dc',bot:'#fbf7ee',legs:'shorts',shoe:'#f2d9b0'},
 formal:{p:140,top:'#15152b',acc:'#e8c46a',bot:'#15152b',legs:'pants',shoe:'#0c0c14',jacket:1,long:1},
 ranger:{p:170,top:'#6b3a2a',acc:'#e0a040',bot:'#3a3030',legs:'pants',shoe:'#3a2418',jacket:1,long:1},
 luxe:{p:260,top:'#f6f1ff',acc:'#e8c46a',bot:'#e4d6ff',legs:'skirt',shoe:'#e8c46a',glow:1},
 royal:{p:300,top:'#1f3fa8',acc:'#e8c46a',bot:'#f4f1ff',legs:'skirt',shoe:'#e8c46a',long:1,glow:1},
 celest:{p:340,top:'#d4dcff',acc:'#9fe6ff',bot:'#8f9bff',legs:'skirt',shoe:'#ffffff',glow:1,long:1},
 winter:{p:120,top:'#bfe3ff',acc:'#ffffff',bot:'#2a3a6a',legs:'pants',shoe:'#ffffff',long:1,jacket:1},
 city:{p:0,top:'#fbf7ee',acc:'#e07a5f',bot:'#3a4a6a',legs:'pants',shoe:'#ffffff'},
 summer:{shop:'prism',p:45,top:'#3ec6e0',acc:'#ff8a7a',bot:'#f5ecdc',legs:'shorts',shoe:'#ffffff'},
 layered:{shop:'prism',p:95,top:'#f2efe9',acc:'#8a6a4a',bot:'#2a2a35',legs:'pants',shoe:'#3a2418',jacket:1,long:1},
 boho:{shop:'prism',p:120,top:'#fff1e0',acc:'#c9844a',bot:'#7a3a4a',legs:'skirt',shoe:'#5a3a22'},
 studio:{shop:'prism',p:180,top:'#1b1b22',acc:'#ff70b0',bot:'#1b1b22',legs:'pants',shoe:'#ffffff',glow:1},
 barista:{top:'#f4efe6',acc:'#b8651b',bot:'#2a2a35',legs:'pants',shoe:'#222',npc:1},
 scholar:{top:'#23234a',acc:'#e8c46a',bot:'#1a1a30',legs:'pants',shoe:'#111',jacket:1,long:1,npc:1},
 kitchen:{top:'#ffd08a',acc:'#3aa86b',bot:'#3a5a40',legs:'skirt',shoe:'#5a3a22',npc:1},
 merchant:{top:'#6a1f3a',acc:'#e8c46a',bot:'#2a1a20',legs:'pants',shoe:'#2a1a10',long:1,npc:1}
};
const outName=k=>t('outfit.'+k+'.n'),outCat=k=>t('outfit.'+k+'.cat');
/* Garment sets per outfit for the skinned characters (chars/*.glb). Colours: top, bottom, outer, shoes, dress. */
const GAR={
 street:{F:['top_crop','outer_jacket','bottom_pants','shoes_sneakers'],M:['top_tee','outer_jacket','bottom_pants','shoes_sneakers'],c:['#262a46','#191a28','#5a46c8','#f1f1f5']},
 casual:{F:['top_tee','bottom_shorts','shoes_sneakers'],M:['top_tee','bottom_shorts','shoes_sneakers'],c:['#f2efe9','#3d5a80','#e4a84e','#f4efe6']},
 sport:{F:['top_crop','bottom_shorts','shoes_sneakers'],M:['top_tee','bottom_shorts','shoes_sneakers'],c:['#ffffff','#22314f','#3ec6e0','#3ec6e0']},
 beach:{F:['top_crop','bottom_skirt','shoes_sneakers'],M:['top_tee','bottom_shorts','shoes_sneakers'],c:['#40c9d6','#fbf7ee','#ffd1dc','#f2d9b0']},
 formal:{F:['top_long','bottom_skirt','shoes_boots'],M:['top_long','outer_jacket','bottom_pants','shoes_boots'],c:['#ece8f6','#15152b','#15152b','#0c0c14']},
 ranger:{F:['top_long','outer_jacket','bottom_pants','shoes_boots'],M:['top_long','outer_jacket','bottom_pants','shoes_boots'],c:['#d9c9a8','#3a3030','#6b3a2a','#3a2418']},
 luxe:{F:['dress_mini','shoes_boots'],M:['top_long','outer_jacket','bottom_pants','shoes_boots'],c:['#f6f1ff','#2a2440','#e8c46a','#e8c46a','#f1e6ff']},
 royal:{F:['dress_mini','outer_jacket','shoes_boots'],M:['top_long','outer_jacket','bottom_pants','shoes_boots'],c:['#f4f1ff','#1b2a6a','#1f3fa8','#e8c46a','#2a4fc8']},
 celest:{F:['dress_mini','shoes_boots'],M:['top_long','bottom_pants','shoes_boots'],c:['#d4dcff','#8f9bff','#9fe6ff','#ffffff','#c9d2ff']},
 winter:{F:['top_long','outer_jacket','bottom_pants','shoes_boots'],M:['top_long','outer_jacket','bottom_pants','shoes_boots'],c:['#ffffff','#2a3a6a','#bfe3ff','#ffffff']},
 city:{F:['top_tee','bottom_capri','shoes_sneakers'],M:['top_tee','outer_vest','bottom_pants','shoes_sneakers'],c:['#fbf7ee','#3a4a6a','#e07a5f','#ffffff']},
 summer:{F:['top_tank','bottom_shorts','shoes_sneakers'],M:['top_tank','bottom_shorts','shoes_sneakers'],c:['#3ec6e0','#f5ecdc','#ff8a7a','#ffffff']},
 layered:{F:['top_long','outer_vest','bottom_pants','shoes_boots'],M:['top_long','outer_vest','bottom_pants','shoes_boots'],c:['#f2efe9','#2a2a35','#8a6a4a','#3a2418']},
 boho:{F:['top_tank','outer_vest','bottom_skirt','shoes_boots'],M:['top_tank','outer_vest','bottom_pants','shoes_boots'],c:['#fff1e0','#7a3a4a','#c9844a','#5a3a22']},
 studio:{F:['top_tank','outer_jacket','bottom_capri','shoes_sneakers'],M:['top_tank','outer_jacket','bottom_pants','shoes_sneakers'],c:['#1b1b22','#1b1b22','#ff70b0','#ffffff']},
 barista:{F:['top_tee','bottom_pants','shoes_sneakers'],M:['top_tee','bottom_pants','shoes_sneakers'],c:['#f4efe6','#2a2a35','#b8651b','#222222']},
 scholar:{F:['top_long','outer_jacket','bottom_skirt','shoes_boots'],M:['top_long','outer_jacket','bottom_pants','shoes_boots'],c:['#ece8f6','#1a1a30','#23234a','#111111']},
 kitchen:{F:['top_tee','bottom_skirt','shoes_sneakers'],M:['top_tee','bottom_pants','shoes_sneakers'],c:['#ffd08a','#3a5a40','#3aa86b','#5a3a22']},
 merchant:{F:['top_long','outer_jacket','bottom_pants','shoes_boots'],M:['top_long','outer_jacket','bottom_pants','shoes_boots'],c:['#e8d9b8','#2a1a20','#6a1f3a','#2a1a10']}
};
const LESSONS=[0,1,2,3];// text: lesson.N.t / lesson.N.x
const EXAM=[{c:1},{c:0},{c:1}];// text: exam.N.q / exam.N.a0..a2
const PATHS=[
 {id:'designer',req:{Creativity:3,Business:2},live:1},
 {id:'inventor',req:{Intelligence:3,Creativity:2}},
 {id:'leader',req:{Social:3,Business:1}},
 {id:'explorer',req:{Physical:3,Survival:2}},
 {id:'weaver',req:{Magic:2,Intelligence:2}}
];
const RANKS=[0,1,2];const rankName=i=>t('rank.'+i);

/* ================= THREE SETUP ================= */
const cv=$('c');
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(58,1,.2,1500);
scene.fog=new THREE.Fog('#c9b8ff',120,520);
const hemi=new THREE.HemisphereLight('#e6e8ff','#5a3f8a',.8);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff',1.2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
{const s=sun.shadow.camera;s.left=s.bottom=-48;s.right=s.top=48;s.near=1;s.far=360;sun.shadow.bias=-.0006;sun.shadow.normalBias=.02}
scene.add(sun,sun.target);
let composer=null,bloom=null,glow=true;
try{composer=new THREE.EffectComposer(renderer);composer.addPass(new THREE.RenderPass(scene,camera));bloom=new THREE.UnrealBloomPass(new THREE.Vector2(512,512),.45,.5,.94);composer.addPass(bloom)}catch(e){composer=null;glow=false}
/* Graphics quality. 'auto' starts high (medium on phones and tablets) and steps down while the frame
   rate stays under 42 fps, so movement stays smooth on slower computers. It never steps back up by
   itself, which avoids flickering between levels; the player can pick a level in Settings. */
const QUAL={high:{pr:1.75,sh:2048,bloom:1,shadow:1},medium:{pr:1,sh:1024,bloom:0,shadow:1},low:{pr:.75,sh:512,bloom:0,shadow:0}};
let qualNow='high',qualAcc=0,qualN=0,qualWait=3;
const qualStart=()=>'medium';// Auto starts at Medium everywhere and steps down if frames drop; pick High in Settings on a strong computer
function applyQuality(q){if(!QUAL[q])q='high';qualNow=q;const Q=QUAL[q];
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,Q.pr));sun.castShadow=!!Q.shadow;
 if(sun.shadow.mapSize.x!==Q.sh){sun.shadow.mapSize.set(Q.sh,Q.sh);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
 if(composer&&composer.setPixelRatio)composer.setPixelRatio(Math.min(devicePixelRatio||1,Q.pr));
 qualAcc=0;qualN=0;qualWait=3;if(typeof resize==='function')resize()}
const qualBloom=()=>QUAL[qualNow].bloom===1;
function qualTick(raw){if(SET.quality!=='auto'||qualNow==='low')return;if(qualWait>0){qualWait-=raw;return}
 qualAcc+=raw;qualN++;if(qualAcc<2)return;const fps=qualN/qualAcc;qualAcc=0;qualN=0;
 if(fps<45){applyQuality(qualNow==='high'?'medium':'low');if(typeof toast==='function')toast(t('set.q.lowered',{q:t('set.q.'+qualNow)}))}}
// the shadow box follows the player (snapped to a grid so shadow edges do not shimmer)
function followSun(p){const gx=Math.round(p.x/4)*4,gz=Math.round(p.z/4)*4;sun.position.x+=gx;sun.position.z+=gz;sun.target.position.set(gx,0,gz);sun.target.updateMatrixWorld()}

const GRAD=(()=>{const t=new THREE.DataTexture(new Uint8Array([95,165,225,255]),4,1,THREE.RedFormat);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t})();
const TM=(c,e,ei)=>{const m=new THREE.MeshToonMaterial({color:c,gradientMap:GRAD});if(e){m.emissive=new THREE.Color(e);m.emissiveIntensity=ei||1}return m};
const SM=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.6,metalness:.05},o||{}));
const mesh=(g,m,cast=true,rec=false)=>{const x=new THREE.Mesh(g,m);x.castShadow=cast;x.receiveShadow=rec;return x};
const GOLD=SM('#e8c46a',{metalness:.85,roughness:.25,emissive:'#6a4a10',emissiveIntensity:.35});
const MARBLE=SM('#dcd5ee',{roughness:.35});
const NIGHT_MATS=[];// {m,day,night}

/* ================= CHARACTER BUILDER ================= */
function makeCharLegacy(L){
 const o=OUTFITS[L.outfit]||OUTFITS.street;
 const B={Slim:[.92,1,.95],Athletic:[1.04,1.02,1],Curvy:[1.06,.99,1.05],Broad:[1.16,1.03,1.08]}[L.body]||[1,1,1];
 const aeth=L.species==='Aetherian';
 const skin=TM(L.skin,aeth?'#a58cff':null,aeth?.3:0);
 const top=TM(o.top,o.glow?o.acc:null,.18),bot=TM(o.bot),acc=TM(o.acc,o.glow?o.acc:null,.5),shoe=TM(o.shoe),hair=TM(L.hairColor,L.hairColor,.12);
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);body.scale.set(B[0],B[1],B[0]);
 const cap=(r,l,m)=>mesh(new THREE.CapsuleGeometry(r,l,5,12),m);
 const sph=(r,m)=>mesh(new THREE.SphereGeometry(r,18,14),m);
 const legs=[-1,1].map(s=>{const p=new THREE.Group();p.position.set(.1*s,.9,0);body.add(p);
  const lg=cap(.07,.66,o.legs==='pants'?bot:skin);lg.position.y=-.42;p.add(lg);
  if(o.legs==='shorts'){const sh=cap(.088,.15,bot);sh.position.y=-.13;p.add(sh)}
  const sh=mesh(new THREE.BoxGeometry(.13,.1,.25),shoe);sh.position.set(0,-.85,.04);p.add(sh);return p});
 if(o.legs==='skirt'){const sk=mesh(new THREE.CylinderGeometry(.17,.3*B[2],.38,18,1,true),bot);sk.material.side=THREE.DoubleSide;sk.position.y=.83;body.add(sk)}
 const hip=cap(.15,.05,bot);hip.position.y=.95;hip.scale.set(1*B[2],1,.8);body.add(hip);
 const torso=cap(.165,.3,top);torso.position.y=1.2;torso.scale.set(1,1,.74);body.add(torso);
 if(L.body==='Curvy'){const ch=cap(.12,.12,top);ch.rotation.z=Math.PI/2;ch.position.set(0,1.27,.06);ch.scale.set(1,1,.8);body.add(ch)}
 const belt=mesh(new THREE.TorusGeometry(.158,.02,6,24),acc);belt.rotation.x=Math.PI/2;belt.scale.set(1,.76,1);belt.position.y=1.01;body.add(belt);
 if(o.jacket){const col=mesh(new THREE.TorusGeometry(.11,.035,8,20),acc);col.rotation.x=Math.PI/2;col.position.y=1.43;body.add(col);
  const z=mesh(new THREE.BoxGeometry(.02,.42,.02),acc);z.position.set(0,1.2,.125);body.add(z)}
 const neck=mesh(new THREE.CylinderGeometry(.05,.055,.12,10),skin);neck.position.y=1.5;body.add(neck);
 const arms=[-1,1].map(s=>{const p=new THREE.Group();p.position.set(.23*s,1.41,0);body.add(p);
  const a=cap(.048,.48,skin);a.position.y=-.29;p.add(a);
  const sl=cap(.062,o.long?.42:.13,top);sl.position.y=o.long?-.24:-.08;p.add(sl);
  const h=sph(.052,skin);h.position.y=-.57;p.add(h);p.rotation.z=.07*s;return p});
 const head=new THREE.Group();head.position.y=1.68;body.add(head);
 const hd=sph(.15,skin);hd.scale.set(.93,1.04,.97);head.add(hd);
 const eyeM=TM(L.eyes,L.eyes,.35),whiteM=new THREE.MeshBasicMaterial({color:'#ffffff'});
 [-1,1].forEach(s=>{
  const w=mesh(new THREE.SphereGeometry(.034,14,10),whiteM,false);w.scale.set(1,1.15,.45);w.position.set(.054*s,.0,.128);head.add(w);
  const e=mesh(new THREE.SphereGeometry(.026,14,10),eyeM,false);e.scale.set(1,1.2,.5);e.position.set(.054*s,-.002,.139);head.add(e);
  const hl=mesh(new THREE.SphereGeometry(.008,8,6),whiteM,false);hl.position.set(.054*s+.008,.012,.152);head.add(hl);
  const br=mesh(new THREE.BoxGeometry(.055,.011,.012),hair,false);br.position.set(.056*s,.052,.138);br.rotation.z=-.12*s;head.add(br);
  if(aeth){const ear=mesh(new THREE.ConeGeometry(.025,.1,8),skin,false);ear.rotation.z=-1.25*s;ear.position.set(.15*s,.01,-.01);head.add(ear)}
 });
 const nose=mesh(new THREE.SphereGeometry(.015,8,6),skin,false);nose.position.set(0,-.025,.147);head.add(nose);
 const lipC=L.makeup==='Bold lip'?'#c2185b':L.makeup==='Soft glow'?'#e88a9a':new THREE.Color(L.skin).multiplyScalar(.78).getStyle();
 const lip=mesh(new THREE.CapsuleGeometry(.011,.03,3,6),TM(lipC),false);lip.rotation.z=Math.PI/2;lip.position.set(0,-.072,.133);head.add(lip);
 if(L.makeup==='Soft glow'){[-1,1].forEach(s=>{const b=mesh(new THREE.CircleGeometry(.014,12),new THREE.MeshBasicMaterial({color:'#ff8fa8',transparent:true,opacity:.3}),false);b.position.set(.088*s,-.05,.126);b.rotation.y=.55*s;head.add(b)})}
 if(aeth){const mk=TM('#9fe6ff','#9fe6ff',1.6);[[0,.09,.135],[-.03,.075,.135],[.03,.075,.135]].forEach(p=>{const d=mesh(new THREE.SphereGeometry(.008,6,6),mk,false);d.position.set(...p);head.add(d)})}
 // hair
 const hc=mesh(new THREE.SphereGeometry(.162,22,16,0,Math.PI*2,0,1.62),hair);hc.rotation.x=-.42;hc.position.set(0,.012,-.008);head.add(hc);
 const add=(m,p,s,r)=>{m.position.set(...p);if(s)m.scale.set(...s);if(r)m.rotation.set(...r);head.add(m);return m};
 const st=L.hair;
 if(st==='Soft bob'){add(mesh(new THREE.SphereGeometry(.178,20,14,Math.PI/2+.75,Math.PI*2-1.5,.9,1.25),hair),[0,-.02,-.005]);add(mesh(new THREE.SphereGeometry(.17,16,10,Math.PI*.15,Math.PI*.7,0,.9),hair),[0,.02,.01],null,[.25,0,0])}
 if(st==='Long flow'){add(cap(.14,.3,hair),[0,-.24,-.075],[1.05,1,.55]);[-1,1].forEach(s=>add(cap(.045,.3,hair),[.12*s,-.2,.02]))}
 if(st==='High pony'){add(sph(.06,hair),[0,.12,-.14]);add(cap(.05,.32,hair),[0,-.08,-.22],null,[.35,0,0])}
 if(st==='Spiked'){for(let i=0;i<9;i++){const a=i/9*Math.PI*2;add(mesh(new THREE.ConeGeometry(.05,.16,6),hair),[Math.cos(a)*.08,.14,Math.sin(a)*.07-.03],null,[Math.sin(a)*.6-.3,0,-Math.cos(a)*.6])}}
 if(st==='Twin buns'){[-1,1].forEach(s=>add(sph(.068,hair),[.11*s,.13,-.03]))}
 if(st==='Short crop'){add(mesh(new THREE.SphereGeometry(.166,16,10,Math.PI*.2,Math.PI*.6,.2,.75),hair),[0,.0,.0],null,[.1,0,0])}
 if(L.acc==='Visor glasses'){add(mesh(new THREE.BoxGeometry(.2,.04,.02),new THREE.MeshStandardMaterial({color:'#9fe6ff',emissive:'#5fd0ff',emissiveIntensity:.8,transparent:true,opacity:.75})),[0,.002,.158])}
 if(L.acc==='Gold earrings'){[-1,1].forEach(s=>add(mesh(new THREE.SphereGeometry(.017,10,8),GOLD,false),[.142*s,-.06,0]))}
 if(L.acc==='Halo circlet'){add(mesh(new THREE.TorusGeometry(.13,.01,8,32),TM('#fff2b0','#ffd76a',1.8),false),[0,.27,-.02],null,[Math.PI/2-.25,0,0])}
 const an={Relaxed:[.55,7.5,0],Confident:[.75,8.5,.02],Energetic:[.95,10.5,.045]}[L.anim]||[.7,8.5,.02];
 root.userData={legs,arms,head,body,an,ph:Math.random()*6};
 return root;
}
function animCharLegacy(ch,spd,dt){const u=ch.userData;const mv=clamp(spd/4,0,1.6);u.ph+=dt*u.an[1]*(.35+mv*.65);
 const sw=Math.sin(u.ph)*u.an[0]*mv;u.legs[0].rotation.x=sw;u.legs[1].rotation.x=-sw;u.arms[0].rotation.x=-sw*.8;u.arms[1].rotation.x=sw*.8;
 u.body.position.y=Math.abs(Math.sin(u.ph))*(.03+u.an[2])*mv+(mv<.05?Math.sin(u.ph*.25)*.006:0);
 u.head.rotation.y=mv<.05?Math.sin(u.ph*.15)*.15:0}
function disposeTree(o){o.traverse(x=>{if(x.geometry&&!x.geometry.userData.shared)x.geometry.dispose();if(x.material&&x.material!==GOLD&&x.material!==MARBLE&&!x.material.userData.shared)x.material.dispose()});if(o.userData.mixer)o.userData.mixer.stopAllAction()}

/* Skinned human characters built in Blender from CC0 MakeHuman data (tools/blender/build_characters.py).
   One GLB per frame holds the body, eyes, brows, lashes, every hairstyle and garment, morph targets and
   five original animation clips. Each character is a SkeletonUtils clone with its own materials. */
const CHAR={ready:false,failed:false,tpl:{},info:{}};
function loadCharacters(){
 if(!THREE.GLTFLoader||!THREE.SkeletonUtils){CHAR.failed=true;return Promise.resolve()}
 const ld=new THREE.GLTFLoader();
 const one=(k,f)=>ld.loadAsync(f).then(g=>{g.scene.traverse(o=>{if(o.geometry)o.geometry.userData.shared=true});CHAR.tpl[k]=g;CHAR.info[k]=measure(g)});
 return Promise.all([one('F','chars/female.gltf.json'),one('M','chars/male.gltf.json'),fetch('chars/characters.json').then(r=>r.json()).then(j=>{CHAR.man=j})]).then(()=>{CHAR.ready=true}).catch(e=>{console.warn('Character models unavailable, using simple figures.',e);CHAR.failed=true})}
function measure(g){// head landmarks in bind pose, for accessories
 g.scene.updateMatrixWorld(true);const box=new THREE.Box3(),v=new THREE.Vector3(),eyes=[];
 g.scene.traverse(o=>{if(o.isMesh&&/^Eye_/.test(o.parent.name+o.name)){o.geometry.computeBoundingBox();eyes.push(o.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld))}});
 const eL=eyes.reduce((a,b)=>a.x>b.x?a:b),eR=eyes.reduce((a,b)=>a.x<b.x?a:b);
 const body=g.scene.getObjectByName('Body');const pos=body.geometry.attributes.position;let top=0,half=0;
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(body.matrixWorld);if(v.y>top)top=v.y;if(Math.abs(v.y-eL.y)<.03&&v.z<eL.z-.03)half=Math.max(half,Math.abs(v.x))}
 return {eL,eR,top,half,eye:eL.clone().add(eR).multiplyScalar(.5)}}
const STD_KEEP=['Body','Eye_L','Eye_R','Brows','Lashes'];
function makeChar(L){if(!CHAR.ready)return makeCharLegacy(L);
 const fr=frameOf(L)==='Masculine'?'M':'F',tpl=CHAR.tpl[fr],info=CHAR.info[fr];
 const root=new THREE.Group(),model=THREE.SkeletonUtils.clone(tpl.scene);root.add(model);model.scale.setScalar(HEIGHT_K[L.height]||1);
 const gar=(GAR[L.outfit]||GAR.street),gl=gar[fr],cw=CWAYS[L.cw|0],gc=cw?[cw[0],cw[1],cw[2],gar.c[3],cw[0]]:gar.c;
 let hairKey=HAIR_MESH[L.hair]||(fr==='F'?'hair_long':'hair_short');if((fr==='F')!==HAIRS_F.includes(L.hair)&&!(fr==='M'&&L.hair==='Spiked'))hairKey=fr==='F'?'hair_long':'hair_short';
 const aeth=L.species==='Aetherian',glow=(OUTFITS[L.outfit]||{}).glow;
 const body=L.body==='Classic'?null:(fr==='F'?({Broad:'Athletic'}[L.body]||L.body):({Curvy:'Broad'}[L.body]||L.body));
 const keys={Slim:0,Athletic:0,Curvy:0,Broad:0,Plus:0,FaceSoft:L.face==='Soft'?.8:0,FaceSharp:L.face==='Sharp'?.8:0,NoseSmall:L.features==='Petite nose'?1:0,LipsFull:L.features==='Full lips'?1:0,EarsPointed:aeth?1:0,Smile:.18,Blink:0};
 if(body)keys[body]=.85;
 const meshes=[],mats={};
 model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=false;
  const nm=o.name.replace(/_\d+$/,''),grp=o.parent&&o.parent.name;const key=/^Eye_/.test(grp)?grp:nm;
  let vis=STD_KEEP.includes(key)||key.startsWith(hairKey+'_')||key===hairKey||gl.includes(key)||(gl.includes('dress_mini')&&key==='dress_mini');
  if(key.startsWith('hair_')&&!(key.startsWith(hairKey+'_')))vis=false;
  o.visible=vis;if(!vis)return;
  const m=o.material.clone();const mn=o.material.name;m.userData={};
  if(mn==='Skin'){m.color.set(L.skin);m.roughness=.55;if(aeth){m.emissive=new THREE.Color('#6d55ff');m.emissiveIntensity=.12}}
  else if(mn==='Iris'){m.color.set(L.eyes);m.emissive=new THREE.Color(L.eyes);m.emissiveIntensity=.18;m.roughness=.1}
  else if(mn==='Sclera'){m.roughness=.18}
  else if(mn==='Hair'){m.color.set(L.hairColor);m.roughness=.48}
  else if(mn==='Brows'){m.color.set(L.hairColor).multiplyScalar(.6)}
  else{const c=key.startsWith('top_')?gc[0]:key.startsWith('bottom_')?gc[1]:key.startsWith('outer_')?gc[2]:key.startsWith('shoes_')?gc[3]:key.startsWith('dress_')?(gc[4]||gc[0]):null;
   if(c)m.color.set(c);m.side=THREE.DoubleSide;if(glow&&(key.startsWith('dress_')||key.startsWith('outer_'))){m.emissive=new THREE.Color(gc[2]);m.emissiveIntensity=.12}}
  o.material=m;mats[mn]=m;
  if(o.morphTargetDictionary){for(const k in keys){const i=o.morphTargetDictionary[k];if(i!==undefined)o.morphTargetInfluences[i]=keys[k]}meshes.push(o)}
  if(mn==='Skin'){o.geometry=coveredBody(fr,o.geometry,gl);if(L.makeup&&L.makeup!=='None')o.geometry=makeupGeo(o.geometry,L.makeup)}});
 // accessories ride on the head bone
 const head=model.getObjectByName('head');model.updateMatrixWorld(true);
 const atH=(obj,x,y,z)=>{obj.position.set(x,y,z);model.add(obj);obj.updateMatrixWorld(true);head.attach(obj)};
 const E=info.eye,sep=info.eL.x-info.eR.x;
 if(L.acc==='Visor glasses'){const g=new THREE.Mesh(new THREE.BoxGeometry(sep*2.5,sep*.55,.01),new THREE.MeshStandardMaterial({color:'#9fe6ff',emissive:'#5fd0ff',emissiveIntensity:.8,transparent:true,opacity:.7}));atH(g,0,E.y,E.z+.03)}
 if(L.acc==='Gold earrings'){[-1,1].forEach(s=>{const e=new THREE.Mesh(new THREE.SphereGeometry(.007,10,8),GOLD);atH(e,s*(info.half+.002),E.y-.055,E.z-.085)})}
 if(L.acc==='Halo circlet'){const h=new THREE.Mesh(new THREE.TorusGeometry(.11,.006,8,40),TM('#fff2b0','#ffd76a',1.8));h.rotation.x=Math.PI/2-.25;atH(h,0,info.top+.06,E.z-.07)}
 if(aeth){const mk=TM('#9fe6ff','#9fe6ff',1.6);[[0,.052],[-.016,.044],[.016,.044]].forEach(p=>{const d=new THREE.Mesh(new THREE.SphereGeometry(.0035,6,6),mk);atH(d,p[0],E.y+p[1],E.z+.005)})}
 const mixer=new THREE.AnimationMixer(model),act={};
 for(const c of tpl.animations){const a=mixer.clipAction(c);a.play();a.setEffectiveWeight(c.name==='Idle'?1:0);act[c.name]=a}
 const style={Relaxed:.92,Confident:1,Energetic:1.1}[L.anim]||1;
 for(const k in act)act[k].time=Math.random()*act[k].getClip().duration;
 const cl=(CHAR.man&&CHAR.man[fr==='M'?'male':'female']||{}).clips||{};
 const ref={w:(cl.Walk&&cl.Walk.speed)||1.45,r:(cl.Run&&cl.Run.speed)||3.4};
 root.userData={mixer,act,w:{Idle:1,Walk:0,Run:0,Talk:0,Wave:0,Jump:0,Land:0},air:false,meshes,mats,style,ref,blink:1+Math.random()*3,keys,gest:null,gestT:0,talk:false,skinned:true};
 return root}
const BODYGEO={};
function coveredBody(fr,base,worn){// skin hidden under worn garments is not drawn (no z-fighting, less overdraw)
 const man=CHAR.man&&CHAR.man[fr==='M'?'male':'female'],mask=base.attributes._mask;if(!man||!mask)return base;
 let bits=0;worn.forEach(n=>{const k=man.maskBits.indexOf(n);if(k>=0)bits|=1<<k});const key=fr+bits;if(BODYGEO[key])return BODYGEO[key];
 const g=new THREE.BufferGeometry();for(const n in base.attributes)g.setAttribute(n,base.attributes[n]);g.morphAttributes=base.morphAttributes;g.morphTargetsRelative=base.morphTargetsRelative;
 const src=base.index.array,out=[];for(let i=0;i<src.length;i+=3){const a=src[i],b=src[i+1],c=src[i+2];if((mask.getX(a)&bits)&&(mask.getX(b)&bits)&&(mask.getX(c)&bits))continue;out.push(a,b,c)}
 g.setIndex(out);g.boundingSphere=base.boundingSphere;g.boundingBox=base.boundingBox;g.userData.shared=true;return BODYGEO[key]=g}
function makeupGeo(g,mk){if(!g.attributes.color)return g;const ng=new THREE.BufferGeometry();for(const n in g.attributes)ng.setAttribute(n,g.attributes[n]);ng.morphAttributes=g.morphAttributes;ng.morphTargetsRelative=g.morphTargetsRelative;ng.setIndex(g.index);ng.boundingSphere=g.boundingSphere;ng.setAttribute('color',g.attributes.color.clone());ng.userData.shared=true;const c=ng.attributes.color;const a=c.array,n=c.itemSize;
 const lip=mk==='Bold lip'?[.6,.16,.3]:[.86,.42,.48];
 for(let i=0;i<c.count;i++){const k=i*n,gg=a[k+1];const w=clamp((1-gg-.2)/.28,0,1);if(w>0){a[k]=lerp(a[k],lip[0],w);a[k+1]=lerp(a[k+1],lip[1],w);a[k+2]=lerp(a[k+2],lip[2],w)}
  else if(mk==='Soft glow'&&gg<.95&&a[k]>.95){a[k+1]-=.03;a[k+2]-=.02}}
 c.needsUpdate=true;return ng}
function gesture(ch,name){const u=ch.userData;if(!u.skinned||!u.act[name])return;u.gest=name;u.gestT=u.act[name].getClip().duration;u.act[name].time=0}
function animChar(ch,spd,dt,air){const u=ch.userData;if(!u.skinned)return animCharLegacy(ch,spd,dt);
 const tg={Idle:0,Walk:0,Run:0,Talk:0,Wave:0,Jump:0,Land:0};
 if(air&&!u.air&&u.act.Jump)u.act.Jump.time=0; // restart the airborne loop on each take-off
 u.air=!!air;
 if(air&&u.act.Jump)tg.Jump=1;
 else if(u.gest==='Land')tg.Land=1; // landing recovery wins over locomotion
 else if(spd>.15){const r=clamp((spd-2.4)/1.6,0,1);tg.Walk=1-r;tg.Run=r} // smooth walk→run by speed
 else if(u.gest)tg[u.gest]=1;else if(u.talk)tg.Talk=1;else tg.Idle=1;
 if(u.gest){u.gestT-=dt;if(u.gestT<=0)u.gest=null}
 const k=clamp(dt*(air||u.gest==='Land'?14:7),0,1);for(const n in tg){u.w[n]=lerp(u.w[n]||0,tg[n],k);if(u.act[n])u.act[n].setEffectiveWeight(u.w[n])}
 // clip rates follow ground speed so feet don't slide; each clip's natural speed comes from characters.json
 if(u.act.Walk)u.act.Walk.timeScale=clamp(spd/u.ref.w,.7,1.8);
 if(u.act.Run)u.act.Run.timeScale=clamp(spd/u.ref.r,.75,2.1);
 u.mixer.update(dt);
 // blinking + a softer smile while talking
 u.blink-=dt;let b=0;if(u.blink<0){b=clamp(1-Math.abs(u.blink+.07)/.07,0,1);if(u.blink<-.14)u.blink=2+Math.random()*3.5}
 const sm=u.talk?.45:u.keys.Smile;
 for(const m of u.meshes){const d=m.morphTargetDictionary,f=m.morphTargetInfluences;if(d.Blink!==undefined)f[d.Blink]=b;if(d.Smile!==undefined)f[d.Smile]=lerp(f[d.Smile],sm,k)}}

/* ================= TEXTURES ================= */
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t}
const winTex=()=>canvasTex(64,128,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);for(let i=0;i<8;i++)for(let j=0;j<16;j++)if(rnd()<.5){x.fillStyle=pick(['#ffe7a8','#cfe0ff','#d9c2ff','#ffffff','#ffd0f0']);x.fillRect(i*8+2,j*8+2,4,5)}});
const plazaTex=canvasTex(512,512,(x,w,h)=>{x.fillStyle='#c4bbdc';x.fillRect(0,0,w,h);for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.fillStyle=(i+j)%2?'#bdb3d8':'#cbc3e2';x.fillRect(i*64+1,j*64+1,62,62)}x.strokeStyle='rgba(200,160,80,.5)';x.lineWidth=2;for(let i=0;i<=8;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,h);x.stroke();x.beginPath();x.moveTo(0,i*64);x.lineTo(w,i*64);x.stroke()}});
plazaTex.wrapS=plazaTex.wrapT=THREE.RepeatWrapping;plazaTex.repeat.set(14,14);
const cloudTex=canvasTex(512,512,(x,w,h)=>{x.clearRect(0,0,w,h);for(let i=0;i<90;i++){const px=rnd()*w,py=rnd()*h,r=30+rnd()*70;const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2)}});
cloudTex.wrapS=cloudTex.wrapT=THREE.RepeatWrapping;cloudTex.repeat.set(4,4);
function labelSprite(text,sub,col){const t=canvasTex(512,128,(x,w,h)=>{x.fillStyle='rgba(20,12,50,.72)';const r=28;x.beginPath();x.roundRect?x.roundRect(8,14,w-16,h-28,r):x.rect(8,14,w-16,h-28);x.fill();x.strokeStyle=col||'#e8c46a';x.lineWidth=3;x.stroke();x.fillStyle=col||'#f3d78a';x.font='600 40px Unbounded, Outfit, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text,w/2,sub?54:h/2);if(sub){x.fillStyle='#e9e4ff';x.font='26px Outfit, sans-serif';x.fillText(sub,w/2,90)}});
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(4,1,1);return s}

/* ================= WORLD ================= */
const world=new THREE.Group();scene.add(world);
const skyU={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},bot:{value:new THREE.Color()}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(700,32,16),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 top,hor,bot;varying vec3 vP;void main(){float h=vP.y;vec3 c=h>0.?mix(hor,top,pow(clamp(h*1.4,0.,1.),.55)):mix(hor,bot,clamp(-h*2.5,0.,1.));gl_FragColor=vec4(c,1.);}'}));
scene.add(sky);
const starG=new THREE.BufferGeometry();{const a=[];for(let i=0;i<1400;i++){const t=rnd()*Math.PI*2,p=Math.acos(rnd()*.95);a.push(Math.cos(t)*Math.sin(p)*650,Math.cos(p)*650,Math.sin(t)*Math.sin(p)*650)}starG.setAttribute('position',new THREE.Float32BufferAttribute(a,3))}
const stars=new THREE.Points(starG,new THREE.PointsMaterial({color:'#ffffff',size:2.2,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));scene.add(stars);
const moon=mesh(new THREE.SphereGeometry(14,24,16),new THREE.MeshBasicMaterial({color:'#f2eeff',fog:false,transparent:true}),false);moon.position.set(-220,260,-420);scene.add(moon);
const auroraM=new THREE.MeshBasicMaterial({color:'#b48cff',transparent:true,opacity:0,side:THREE.DoubleSide,fog:false,depthWrite:false,blending:THREE.AdditiveBlending});
for(let i=0;i<3;i++){const a=mesh(new THREE.PlaneGeometry(600,60),auroraM,false);a.position.set(-100+i*90,200+i*20,-480);a.rotation.z=.12*i-.1;scene.add(a)}

// Floating platform
const plat=mesh(new THREE.CylinderGeometry(72,64,4,96),SM('#d9d2ee',{roughness:.5}),false,true);plat.position.y=-2;world.add(plat);
const plazaTop=mesh(new THREE.CircleGeometry(72,96),new THREE.MeshLambertMaterial({color:'#b4aad0',map:plazaTex}),false,true);plazaTop.rotation.x=-Math.PI/2;plazaTop.position.y=.01;world.add(plazaTop);
const under=mesh(new THREE.ConeGeometry(64,46,48,1,true),SM('#6b5aa8',{emissive:'#3a2a80',emissiveIntensity:.4,side:THREE.DoubleSide}),false);under.rotation.x=Math.PI;under.position.y=-27;world.add(under);
const coreGlow=mesh(new THREE.OctahedronGeometry(8,0),TM('#c9b0ff','#a07aff',2),false);coreGlow.position.y=-52;world.add(coreGlow);
const rim=mesh(new THREE.TorusGeometry(72,.35,8,160),GOLD,false);rim.rotation.x=Math.PI/2;rim.position.y=.1;world.add(rim);
const rail=mesh(new THREE.CylinderGeometry(71.5,71.5,1.1,120,1,true),new THREE.MeshStandardMaterial({color:'#bfe6ff',transparent:true,opacity:.18,emissive:'#7fc8ff',emissiveIntensity:.3,side:THREE.DoubleSide,depthWrite:false}),false);rail.position.y=.6;world.add(rail);
const railTop=mesh(new THREE.TorusGeometry(71.5,.08,6,160),GOLD,false);railTop.rotation.x=Math.PI/2;railTop.position.y=1.15;world.add(railTop);
for(const r of [12,24]){const ring=mesh(new THREE.RingGeometry(r-.15,r+.15,96),new THREE.MeshBasicMaterial({color:'#e8c46a'}),false);ring.rotation.x=-Math.PI/2;ring.position.y=.02;world.add(ring)}
// paths (radial)
for(let i=0;i<4;i++){const p=mesh(new THREE.PlaneGeometry(5,46),new THREE.MeshLambertMaterial({color:'#a99fca'}),false,true);p.rotation.x=-Math.PI/2;p.rotation.z=i*Math.PI/2;p.position.set(Math.sin(i*Math.PI/2)*35,.015,Math.cos(i*Math.PI/2)*35);world.add(p)}
// clouds below
const cloudM=new THREE.MeshBasicMaterial({map:cloudTex,transparent:true,opacity:.85,depthWrite:false,color:'#ffe9f6'});
const clouds=mesh(new THREE.PlaneGeometry(1400,1400),cloudM,false);clouds.rotation.x=-Math.PI/2;clouds.position.y=-70;scene.add(clouds);
const clouds2=clouds.clone();clouds2.material=cloudM.clone();clouds2.material.opacity=.5;clouds2.position.y=-40;scene.add(clouds2);

const COLL=[];// boxes {x0,x1,z0,z1}
const CIRC=[];// {x,z,r}
const box=(x0,x1,z0,z1,h=40)=>COLL.push({x0,x1,z0,z1,h});// h: height, used by camera collision
const WINM=[];
function glassTower(x,z,w,d,h,y0,col,shape){
 const t=winTex();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(Math.max(1,w/7),Math.max(1,h/12));
 const m=new THREE.MeshStandardMaterial({color:col,metalness:.55,roughness:.18,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:.3});WINM.push(m);
 const g=shape==='cyl'?new THREE.CylinderGeometry(w/2,w/2*1.08,h,24):new THREE.BoxGeometry(w,h,d);
 const b=mesh(g,m,y0>-5,false);b.position.set(x,y0+h/2,z);world.add(b);
 const cr=shape==='cyl'?mesh(new THREE.CylinderGeometry(w/2*1.05,w/2*1.05,.6,24),GOLD,false):mesh(new THREE.BoxGeometry(w+.6,.6,d+.6),GOLD,false);cr.position.set(x,y0+h,z);world.add(cr);
 if(rnd()<.6){const sp=mesh(new THREE.ConeGeometry(Math.min(w,d)*.18,h*.22,8),TM('#fff2c0','#e8c46a',.9),false);sp.position.set(x,y0+h+h*.11,z);world.add(sp)}
 return b}
// skyline rising from below the clouds
seed=42;
for(let i=0;i<46;i++){const a=i/46*Math.PI*2+rnd()*.08,r=105+rnd()*120,h=60+rnd()*170;glassTower(Math.cos(a)*r,Math.sin(a)*r,8+rnd()*14,8+rnd()*14,h,-90,pick(['#9fb4ff','#c2a8ff','#8fd3ff','#e9dcff','#7a8cff']),rnd()<.35?'cyl':'box')}
// luminous bridges between far towers
const bridgeM=TM('#fff1c4','#e8c46a',1.3);
for(let i=0;i<5;i++){const a=i*1.3+.4,b=a+.55,r1=125,r2=140,y=40+i*12;const c=new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(a)*r1,y,Math.sin(a)*r1),new THREE.Vector3(Math.cos((a+b)/2)*(r1+r2)/2*.97,y-8,Math.sin((a+b)/2)*(r1+r2)/2*.97),new THREE.Vector3(Math.cos(b)*r2,y,Math.sin(b)*r2)]);world.add(mesh(new THREE.TubeGeometry(c,30,.5,6),bridgeM,false))}
// floating islands with gardens
const ISL=[];
const leafC=['#7be0b0','#a8f0c8','#ffb6e1','#c9b0ff','#9fe6ff'];
for(let i=0;i<9;i++){const g=new THREE.Group();const a=i/9*Math.PI*2+.35,r=84+rnd()*14;g.position.set(Math.cos(a)*r,10+rnd()*18,Math.sin(a)*r);
 const rock=mesh(new THREE.ConeGeometry(5+rnd()*3,9,7),TM('#8d7cc0'),false);rock.rotation.x=Math.PI;rock.position.y=-4.5;g.add(rock);
 const gr=mesh(new THREE.CylinderGeometry(5.6,5.2,1,10),TM('#86e0a8'),false);g.add(gr);
 for(let k=0;k<3;k++){const tr=mesh(new THREE.CylinderGeometry(.25,.35,2.5,6),TM('#7a5a8a'),false);const px=(rnd()-.5)*6,pz=(rnd()-.5)*6;tr.position.set(px,1.7,pz);g.add(tr);const cn=mesh(new THREE.IcosahedronGeometry(1.6+rnd(),0),TM(pick(leafC),null),false);cn.position.set(px,3.6,pz);g.add(cn)}
 const fall=mesh(new THREE.CylinderGeometry(.5,.9,22,8,1,true),new THREE.MeshBasicMaterial({color:'#bfeaff',transparent:true,opacity:.35,depthWrite:false}),false);fall.position.set(3,-11,0);g.add(fall);
 world.add(g);ISL.push({g,y:g.position.y,p:rnd()*6})}
// sky pods (floating transport)
const PODS=[];const podM=TM('#ffffff','#9fe6ff',1.2),podB=TM('#2a2a55');
for(let i=0;i<10;i++){const g=new THREE.Group();const b=mesh(new THREE.CapsuleGeometry(.9,2.6,4,10),podB,false);b.rotation.z=Math.PI/2;g.add(b);const s=mesh(new THREE.BoxGeometry(3.2,.25,1.95),podM,false);g.add(s);scene.add(g);PODS.push({g,r:90+rnd()*70,y:22+rnd()*40,sp:(.04+rnd()*.05)*(rnd()<.5?-1:1),a:rnd()*6})}

// ---- Crystal fountain ----
const fount=new THREE.Group();world.add(fount);
fount.add(mesh(new THREE.CylinderGeometry(6,6.4,.9,48),MARBLE,true,true).translateY(.45));
const water=mesh(new THREE.CircleGeometry(5.6,48),new THREE.MeshStandardMaterial({color:'#6fe0ff',emissive:'#3ab8ff',emissiveIntensity:.5,transparent:true,opacity:.8,roughness:.1}),false);water.rotation.x=-Math.PI/2;water.position.y=.86;fount.add(water);
fount.add(mesh(new THREE.CylinderGeometry(1.8,2.3,2.2,24),MARBLE,true).translateY(1.6));
fount.add(mesh(new THREE.TorusGeometry(6.2,.14,8,64),GOLD,false).rotateX(Math.PI/2).translateZ(-.92));
const crystal=mesh(new THREE.OctahedronGeometry(1.15,0),new THREE.MeshStandardMaterial({color:'#d9c2ff',emissive:'#9b6cff',emissiveIntensity:1.6,roughness:.1,metalness:.2,flatShading:true}),true);crystal.scale.y=1.8;crystal.position.y=5;fount.add(crystal);
const shards=[];for(let i=0;i<4;i++){const s=mesh(new THREE.OctahedronGeometry(.3,0),new THREE.MeshStandardMaterial({color:'#bfeaff',emissive:'#5fd0ff',emissiveIntensity:1.8}),false);fount.add(s);shards.push(s)}
CIRC.push({x:0,z:0,r:6.6,h:7.5});
const PN=260,pPos=new Float32Array(PN*3),pVel=[];
for(let i=0;i<PN;i++){pPos[i*3]=(rnd()-.5)*3;pPos[i*3+1]=rnd()*10;pPos[i*3+2]=(rnd()-.5)*3;pVel.push(.5+rnd()*1.2)}
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pPos,3));
const sparks=new THREE.Points(pg,new THREE.PointsMaterial({color:'#e9dcff',size:.18,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));fount.add(sparks);

// lamps & planters
const lampM=TM('#fff7dd','#ffe3a0',.3);NIGHT_MATS.push({m:lampM,d:.3,n:2.4});
function lamp(x,z){const p=mesh(new THREE.CylinderGeometry(.08,.12,3.6,8),GOLD,true);p.position.set(x,1.8,z);world.add(p);const b=mesh(new THREE.SphereGeometry(.32,14,10),lampM,false);b.position.set(x,3.8,z);world.add(b);const r=mesh(new THREE.TorusGeometry(.42,.04,6,20),GOLD,false);r.position.set(x,3.8,z);r.rotation.x=Math.PI/2;world.add(r)}
for(let i=0;i<16;i++){const a=i/16*Math.PI*2+Math.PI/16;lamp(Math.cos(a)*18,Math.sin(a)*18)}
for(let i=0;i<12;i++){const a=i/12*Math.PI*2+.26;lamp(Math.cos(a)*30,Math.sin(a)*30)}
const blossomM=TM('#ffd1ec','#ff9ad5',.35);NIGHT_MATS.push({m:blossomM,d:.35,n:1.2});
for(let i=0;i<8;i++){const a=i/8*Math.PI*2+Math.PI/8,x=Math.cos(a)*25,z=Math.sin(a)*25;const pl=mesh(new THREE.CylinderGeometry(1.3,1.1,.8,16),MARBLE,true,true);pl.position.set(x,.4,z);world.add(pl);
 const tr=mesh(new THREE.CylinderGeometry(.15,.22,2.6,7),TM('#6d4c7d'),true);tr.position.set(x,2,z);world.add(tr);
 const cn=mesh(new THREE.IcosahedronGeometry(1.5,1),i%2?blossomM:TM('#9ff0c4'),true);cn.position.set(x,3.7,z);cn.scale.set(1,.85,1);world.add(cn);CIRC.push({x,z,r:1.5,h:4.8})}

// ---- Named locations ----
const SIGNS=[],SPIN=[];
function door(x,z,ry,w=3.2,h=4.4){const d=mesh(new THREE.PlaneGeometry(w,h),TM('#fff4cf','#ffd98a',1.1),false);d.position.set(x,h/2,z);d.rotation.y=ry;world.add(d);const f=mesh(new THREE.TorusGeometry(w/2+.2,.12,6,24,Math.PI),GOLD,false);f.position.set(x,h-w/2+.1,z);f.rotation.y=ry;world.add(f)}
function sign(k,x,y,z){const s=labelSprite(t('loc.'+k),t('loc.'+k+'.sub'));s.position.set(x,y,z);s.scale.set(6,1.5,1);s.userData.k=k;world.add(s);SIGNS.push(s)}
function refreshSigns(){for(const s of SIGNS){s.material.map.dispose();const n=labelSprite(t('loc.'+s.userData.k),t('loc.'+s.userData.k+'.sub'));s.material.dispose();s.material=n.material}}
const hallM=SM('#f3efff',{roughness:.35}),violetGlass=new THREE.MeshStandardMaterial({color:'#b9a2ff',metalness:.3,roughness:.08,emissive:'#7a5cff',emissiveIntensity:.35,transparent:true,opacity:.82});
NIGHT_MATS.push({m:violetGlass,d:.35,n:.9});
// Academy (north)
{const h=mesh(new THREE.BoxGeometry(26,12,14),hallM,true,true);h.position.set(0,6,-46);world.add(h);
 for(let i=-5;i<=5;i++){const c=mesh(new THREE.CylinderGeometry(.35,.4,11,10),MARBLE,true);c.position.set(i*2.3,5.5,-38.6);world.add(c)}
 const roof=mesh(new THREE.BoxGeometry(27,.8,15),GOLD,true);roof.position.set(0,12.2,-46);world.add(roof);
 const dome=mesh(new THREE.SphereGeometry(6.5,32,16,0,Math.PI*2,0,Math.PI/2),violetGlass,true);dome.position.set(0,12.6,-46);world.add(dome);
 const ring=mesh(new THREE.TorusGeometry(8.5,.18,8,64),GOLD,false);ring.position.set(0,17,-46);ring.rotation.x=Math.PI/2-.2;world.add(ring);ring.userData.spin=1;SPIN.push(ring);
 for(const s of[-1,1]){glassTower(16.5*s,-46,5,5,22,0,'#c9b8ff','cyl');CIRC.push({x:16.5*s,z:-46,r:3,h:24})}
 door(0,-38.95,0);sign('academy',0,14.6,-38);box(-13,13,-53,-39)}
// Café Aurora (east)
{const h=mesh(new THREE.BoxGeometry(12,8,18),SM('#fff3e6',{roughness:.4}),true,true);h.position.set(44,4,0);world.add(h);
 const gl=mesh(new THREE.BoxGeometry(.3,5,14),new THREE.MeshStandardMaterial({color:'#ffd9a0',emissive:'#ffb870',emissiveIntensity:.6,transparent:true,opacity:.7}),false);gl.position.set(37.9,3.2,0);world.add(gl);NIGHT_MATS.push({m:gl.material,d:.5,n:1.6});
 const aw=mesh(new THREE.BoxGeometry(3,.2,18),TM('#ff8a7a'),true);aw.position.set(36.6,7,0);aw.rotation.z=-.3;world.add(aw);
 glassTower(46,0,9,12,14,8,'#ffd0b0');
 door(37.8,0,-Math.PI/2,3,4);sign('cafe',36.5,9.6,0);box(38,50,-9,9);
 for(const z of[-6,6,-11,11]){const t=mesh(new THREE.CylinderGeometry(.8,.8,.1,16),MARBLE,true);t.position.set(33,1,z);world.add(t);const l=mesh(new THREE.CylinderGeometry(.08,.08,1,6),GOLD,true);l.position.set(33,.5,z);world.add(l);CIRC.push({x:33,z,r:.9,h:1.1})}}
// Atelier Vesper (west)
{const h=mesh(new THREE.BoxGeometry(12,10,18),violetGlass,true);h.position.set(-44,5,0);world.add(h);
 const fr=mesh(new THREE.BoxGeometry(12.4,.6,18.4),GOLD,false);fr.position.set(-44,10,0);world.add(fr);
 glassTower(-46,0,8,10,20,10,'#ffc2e6');
 door(-37.85,0,Math.PI/2,3,4.4);sign('atelier',-36.5,11.6,0);box(-50,-38,-9,9)}
// Halcyon Residences (south-west)
{glassTower(-34,36,14,14,30,0,'#a9c4ff');for(let i=1;i<6;i++){const b=mesh(new THREE.BoxGeometry(15,.3,15),GOLD,false);b.position.set(-34,i*5,36);world.add(b)}
 door(-34,28.95,Math.PI);sign('home',-34,7.2,28.2);box(-41,-27,29,43)}
// Market Row (south-east)
{const h=mesh(new THREE.BoxGeometry(18,6,8),SM('#fbe9d2'),true,true);h.position.set(34,3,40);world.add(h);box(25,43,36,44);
 [['#ff8a7a',28.5],['#7be0a0',40]].forEach(([c,x])=>{const st=mesh(new THREE.BoxGeometry(5,1.1,2.4),SM('#c9a07a'),true,true);st.position.set(x,.55,33.5);world.add(st);
  const cn=mesh(new THREE.BoxGeometry(5.6,.2,3.4),TM(c),true);cn.position.set(x,3.4,33.4);cn.rotation.x=.12;world.add(cn);
  for(const s of[-1,1]){const p=mesh(new THREE.CylinderGeometry(.07,.07,3.2,6),GOLD,true);p.position.set(x+2.6*s,1.7,32.4);world.add(p)}
  for(let k=0;k<4;k++){const cr=mesh(new THREE.BoxGeometry(.8,.6,.8),SM(pick(['#e0b070','#c88a50','#f2d27a'])),true);cr.position.set(x-1.6+k*1.05,1.4,33.6);world.add(cr)}
  box(x-2.8,x+2.8,32.2,35,3.6)});
 const bd=mesh(new THREE.BoxGeometry(2.6,1.8,.2),SM('#3a2a6a',{emissive:'#5a3fd0',emissiveIntensity:.4}),true);bd.position.set(34.2,1.6,31.6);world.add(bd);
 for(const s of[-1,1]){const p=mesh(new THREE.CylinderGeometry(.08,.08,2.5,6),GOLD,true);p.position.set(34.2+1.35*s,1.25,31.6);world.add(p)}
 sign('market',34,7.6,36);CIRC.push({x:34.2,z:31.6,r:1.4,h:2.6})}
// Skyway Gate (south)
const gateBar=mesh(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({color:'#9fe6ff',transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}),false);
{const arch=mesh(new THREE.TorusGeometry(6,.6,10,40,Math.PI),GOLD,true);arch.position.set(0,0,66);world.add(arch);
 gateBar.position.set(0,4.5,66);world.add(gateBar);
 const br=mesh(new THREE.BoxGeometry(5,.4,160),TM('#fff1c4','#e8c46a',.9),false);br.position.set(0,-.2,148);world.add(br);
 sign('gate',0,9.5,64)}

/* ================= DAY / NIGHT ================= */
const KEYS=[[0,'#070a26','#2a1c5a','#0b0820','#7d86ff',.28,.38],[5,'#0d1338','#3a2a6a','#120c2a','#8a8cff',.3,.42],[6.5,'#3c50ac','#e89a7a','#4a3070','#ffc69a',.7,.48],[9,'#3a64d8','#cfc0f0','#7a68b8','#fff4e0',.9,.58],[16,'#3d68d8','#d6c4f2','#7a68b8','#fff0d8',.88,.58],[18.5,'#3a2f86','#e88a68','#5a3070','#ffb070',.7,.48],[20.2,'#141a4a','#7a4aa0','#1a1236','#9a8cff',.38,.45],[24,'#070a26','#2a1c5a','#0b0820','#7d86ff',.28,.38]];
const cA=new THREE.Color(),cB=new THREE.Color();
let nightF=0;
function applyTime(h){let i=0;while(i<KEYS.length-2&&h>=KEYS[i+1][0])i++;const k0=KEYS[i],k1=KEYS[i+1],t=(h-k0[0])/(k1[0]-k0[0]);
 const mix=(j,out)=>out.set(k0[j]).lerp(cB.set(k1[j]),t);
 mix(1,skyU.top.value);mix(2,skyU.hor.value);mix(3,skyU.bot.value);mix(4,sun.color);
 sun.intensity=lerp(k0[5],k1[5],t);hemi.intensity=lerp(k0[6],k1[6],t);
 scene.fog.color.copy(skyU.hor.value).lerp(cA.set('#b9a8ef'),.35);
 const day=h>=6&&h<19.5;const a=day?(h-6)/13.5*Math.PI:((h<6?h+24:h)-19.5)/10.5*Math.PI;
 sun.position.set(Math.cos(a)*90,Math.max(25,Math.sin(a)*120),45);
 nightF=clamp(h<6?1-(h-4.5)/1.5:h>18.5?(h-18.5)/1.5:0,0,1);if(h<4.5)nightF=1;
 stars.material.opacity=nightF*.95;moon.material.opacity=.15+nightF*.85;auroraM.opacity=nightF*.13;
 for(const m of WINM)m.emissiveIntensity=.25+nightF*1.1;
 for(const o of NIGHT_MATS)o.m.emissiveIntensity=lerp(o.d,o.n,nightF);
 cloudM.color.set(nightF>.5?'#6a5aa8':'#ffe9f6').lerp(cA.set(skyU.hor.value),.35);
 if(bloom)bloom.strength=.4+nightF*.5}

/* ================= NPCS ================= */
const NPCS={
 seren:{name:'Seren Ashveil',look:{frame:'Feminine',species:'Aetherian',body:'Slim',skin:'#e4dcff',hair:'Long flow',hairColor:'#eef0ff',eyes:'#8a4fd8',outfit:'celest',acc:'Halo circlet',makeup:'Soft glow',anim:'Relaxed'},
  sched:h=>!S.flags.welcomed?[0,9.5]:(h>=9&&h<12)?[3.5,-35.5]:(h>=6&&h<23)?[1.5,9.4]:null},
 kai:{name:'Kai Moreno',look:{frame:'Masculine',species:'Human',body:'Athletic',skin:'#b97a56',hair:'Curly top',hairColor:'#1b1420',eyes:'#5a3a22',outfit:'barista',acc:'None',makeup:'None',anim:'Energetic'},
  sched:h=>h>=6&&h<21?[0,-6.2,'cafe']:null},
 lio:{name:'Lio Vance',look:{frame:'Masculine',species:'Human',body:'Athletic',skin:'#f6c9a8',hair:'Textured',hairColor:'#f2d27a',eyes:'#2f6fd6',outfit:'scholar',acc:'None',makeup:'None',anim:'Confident'},
  sched:h=>h>=8&&h<13?[6,3,'academy']:h>=13&&h<18?[33.5,-6.5]:h>=18&&h<22?[-9.5,-1]:null},
 mira:{name:'Mira Okoye',look:{frame:'Feminine',species:'Human',body:'Plus',skin:'#64402a',hair:'Curly volume',hairColor:'#1b1420',eyes:'#d9a53a',outfit:'kitchen',acc:'Gold earrings',makeup:'Soft glow',anim:'Energetic'},
  sched:h=>h>=8&&h<19?[40,30.2]:null},
 vasko:{name:'Vasko Drel',look:{frame:'Masculine',species:'Human',body:'Plus',skin:'#e0a982',hair:'Man bun',hairColor:'#4a2c1d',eyes:'#2f9e63',outfit:'merchant',acc:'Gold earrings',makeup:'None',anim:'Confident'},
  sched:h=>h>=9&&h<20?[28.5,30.2]:null},
 nova:{name:'Nova Sinclair',look:{frame:'Feminine',species:'Human',body:'Slim',skin:'#93603d',hair:'Soft bob',hairColor:'#e0679a',eyes:'#8a4fd8',outfit:'luxe',acc:'Gold earrings',makeup:'Bold lip',anim:'Confident'},
  sched:h=>h>=10&&h<20?[0,-7.5,'atelier']:null},
 tamsin:{name:'Tamsin Reed',look:{frame:'Feminine',species:'Human',body:'Athletic',skin:'#c08259',hair:'Wavy',hairColor:'#a8652f',eyes:'#2f9e63',outfit:'ranger',acc:'None',makeup:'None',anim:'Energetic'},
  sched:h=>h>=6&&h<20?[24,-19,'verdant']:h>=20&&h<23?[24,11,'verdant']:null},
 marisol:{name:'Marisol Vey',look:{frame:'Feminine',species:'Human',body:'Athletic',skin:'#93603d',hair:'Twin braids',hairColor:'#1b1420',eyes:'#5a3a22',outfit:'sport',acc:'Gold earrings',makeup:'Soft glow',anim:'Relaxed'},
  sched:h=>h>=8&&h<21?[6,-21.5,'azure']:null}
};
const npcF=(id,f)=>t('npc.'+id+'.'+f);
const npcObj={};
const markerM=TM('#fff1b0','#e8c46a',1.8);
const marker=mesh(new THREE.OctahedronGeometry(.32,0),markerM,false);marker.scale.y=1.5;scene.add(marker);
function buildNPCs(){for(const id in NPCS){const n=NPCS[id];const ch=makeChar(n.look);scene.add(ch);const lab=labelSprite('?',null);lab.position.y=2.15;lab.scale.set(2.6,.65,1);ch.add(lab);npcObj[id]={ch,lab,shown:null,spd:0}}}
function refreshLabels(){for(const id in npcObj){const met=S.rel[id].met;if(npcObj[id].shown===met)continue;npcObj[id].shown=met;const o=npcObj[id];o.ch.remove(o.lab);o.lab.material.map.dispose();o.lab=labelSprite(met?NPCS[id].name.split(' ')[0]:'?',null);o.lab.position.y=2.15;o.lab.scale.set(2.6,.65,1);o.ch.add(o.lab)}}
// citizens
const CIT=[];const CITLINES=[0,1,2,3,4,5,6,7];// text: cit.N
function buildCitizens(){seed=99;for(let i=0;i<14;i++){const fr=rnd()<.5?'Feminine':'Masculine';const look={frame:fr,face:pick(FACES),features:pick(FEATURES),species:rnd()<.2?'Aetherian':'Human',body:pick(fr==='Masculine'?BODIES_M:BODIES_F),skin:rnd()<.2?'#e4dcff':pick(SKINS),hair:pick(fr==='Masculine'?HAIRS_M:HAIRS_F),hairColor:pick(HAIRC),eyes:pick(EYES),outfit:pick(['street','casual','sport','formal','luxe','beach','winter','royal','ranger','city','summer','layered','boho','studio']),acc:pick(ACCS),makeup:pick(MAKEUP),anim:pick(ANIMS),height:pick(HEIGHTS),cw:Math.floor(rnd()*CWAYS.length)};
 const ch=makeChar(look);const a=rnd()*Math.PI*2,r=10+rnd()*26;ch.position.set(Math.cos(a)*r,0,Math.sin(a)*r);scene.add(ch);CIT.push({ch,t:null,wait:rnd()*4,line:CITLINES[i%CITLINES.length],night:i%2===0})}}

