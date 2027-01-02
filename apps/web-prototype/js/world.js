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
 // paid outfits (js/shop.js): no Aur price, owned through the shop or premium
 hero:{paid:1,top:'#4a2f8a',acc:'#c2183c',bot:'#1c1538',legs:'pants',shoe:'#d9a53a',long:1},
 canaan:{paid:1,top:'#e9c05a',acc:'#ffe6a0',bot:'#f6ecd2',legs:'skirt',shoe:'#d9a53a',long:1,glow:1},
 nebula:{paid:1,top:'#141028',acc:'#39e6ff',bot:'#2a1660',legs:'pants',shoe:'#39e6ff',jacket:1,glow:1},
 noir:{paid:1,top:'#121216',acc:'#e8c46a',bot:'#121216',legs:'skirt',shoe:'#c99a3a',long:1},
 barista:{top:'#f4efe6',acc:'#b8651b',bot:'#2a2a35',legs:'pants',shoe:'#222',npc:1},
 scholar:{top:'#23234a',acc:'#e8c46a',bot:'#1a1a30',legs:'pants',shoe:'#111',jacket:1,long:1,npc:1},
 kitchen:{top:'#ffd08a',acc:'#3aa86b',bot:'#3a5a40',legs:'skirt',shoe:'#5a3a22',npc:1},
 merchant:{top:'#6a1f3a',acc:'#e8c46a',bot:'#2a1a20',legs:'pants',shoe:'#2a1a10',long:1,npc:1}
};
const outName=k=>t('outfit.'+k+'.n'),outCat=k=>t('outfit.'+k+'.cat');
/* Garment sets per outfit for the skinned characters (chars/*.glb). Colours: top, bottom, outer, shoes, dress.
   cape: colour of a cape; metal: how metallic the dress, jacket and shoes are (cloth of gold). */
const GAR={
 street:{F:['top_crop','outer_jacket','bottom_pants','shoes_sneakers'],M:['top_tee','outer_jacket','bottom_pants','shoes_sneakers'],c:['#262a46','#191a28','#5a46c8','#f1f1f5']},
 casual:{F:['top_tee','bottom_shorts','shoes_sneakers'],M:['top_tee','bottom_shorts','shoes_sneakers'],c:['#f2efe9','#3d5a80','#e4a84e','#f4efe6']},
 sport:{F:['top_crop','bottom_shorts','shoes_sneakers'],M:['top_tee','bottom_shorts','shoes_sneakers'],c:['#ffffff','#22314f','#3ec6e0','#3ec6e0']},
 beach:{F:['top_crop','bottom_skirt','shoes_sneakers'],M:['top_tee','bottom_shorts','shoes_sneakers'],c:['#40c9d6','#fbf7ee','#ffd1dc','#f2d9b0']},
 formal:{F:['outer_blazer','bottom_skirt','shoes_boots'],M:['outer_blazer','bottom_slacks','shoes_boots'],c:['#ece8f6','#15152b','#15152b','#0c0c14']},
 ranger:{F:['top_long','outer_jacket','bottom_pants','shoes_boots'],M:['top_long','outer_jacket','bottom_pants','shoes_boots'],c:['#d9c9a8','#3a3030','#6b3a2a','#3a2418']},
 luxe:{F:['dress_mini','shoes_boots'],M:['outer_blazer','bottom_slacks','shoes_boots'],c:['#f6f1ff','#2a2440','#e8c46a','#e8c46a','#f1e6ff']},
 royal:{F:['dress_ruffle','shoes_boots'],M:['outer_blazer','bottom_slacks','shoes_boots'],c:['#f4f1ff','#1b2a6a','#1f3fa8','#e8c46a','#2a4fc8']},
 celest:{F:['dress_ruffle','shoes_boots'],M:['top_long','bottom_slacks','shoes_boots'],c:['#d4dcff','#8f9bff','#9fe6ff','#ffffff','#c9d2ff']},
 winter:{F:['top_long','outer_jacket','bottom_pants','shoes_boots'],M:['top_long','outer_jacket','bottom_pants','shoes_boots'],c:['#ffffff','#2a3a6a','#bfe3ff','#ffffff']},
 city:{F:['top_tee','bottom_capri','shoes_sneakers'],M:['top_tee','outer_vest','bottom_pants','shoes_sneakers'],c:['#fbf7ee','#3a4a6a','#e07a5f','#ffffff']},
 summer:{F:['top_tank','bottom_shorts','shoes_sneakers'],M:['top_tank','bottom_shorts','shoes_sneakers'],c:['#3ec6e0','#f5ecdc','#ff8a7a','#ffffff']},
 layered:{F:['top_long','outer_vest','bottom_pants','shoes_boots'],M:['top_long','outer_vest','bottom_pants','shoes_boots'],c:['#f2efe9','#2a2a35','#8a6a4a','#3a2418']},
 boho:{F:['top_tank','outer_vest','bottom_skirt','shoes_boots'],M:['top_tank','outer_vest','bottom_pants','shoes_boots'],c:['#fff1e0','#7a3a4a','#c9844a','#5a3a22']},
 studio:{F:['top_tank','outer_jacket','bottom_capri','shoes_sneakers'],M:['top_tank','outer_jacket','bottom_pants','shoes_sneakers'],c:['#1b1b22','#1b1b22','#ff70b0','#ffffff']},
 hero:{F:['top_long','bottom_slacks','shoes_boots'],M:['top_long','bottom_slacks','shoes_boots'],c:['#4a2f8a','#1c1538','#e0ab3c','#d9a53a'],metal:.4,cape:'#c2183c'},
 canaan:{F:['dress_ruffle','shoes_boots'],M:['outer_blazer','bottom_slacks','shoes_boots'],c:['#fff6dc','#f6ecd2','#e0ab3c','#d9a53a','#eebb4a'],metal:.6,cape:'#fff4d8'},
 nebula:{F:['top_crop','outer_jacket','bottom_pants','shoes_sneakers'],M:['top_tank','outer_jacket','bottom_pants','shoes_sneakers'],c:['#39e6ff','#1a1238','#7a2cff','#39e6ff'],metal:.35},
 noir:{F:['dress_mini','shoes_boots'],M:['outer_blazer','bottom_slacks','shoes_boots'],c:['#e8c46a','#101014','#17171d','#d9a53a','#17171d'],metal:.3},
 barista:{F:['top_tee','bottom_pants','shoes_sneakers'],M:['top_tee','bottom_pants','shoes_sneakers'],c:['#f4efe6','#2a2a35','#b8651b','#222222']},
 scholar:{F:['outer_blazer','bottom_skirt','shoes_boots'],M:['outer_blazer','bottom_slacks','shoes_boots'],c:['#ece8f6','#1a1a30','#23234a','#111111']},
 kitchen:{F:['top_tee','bottom_skirt','shoes_sneakers'],M:['top_tee','bottom_pants','shoes_sneakers'],c:['#ffd08a','#3a5a40','#3aa86b','#5a3a22']},
 merchant:{F:['outer_blazer','bottom_slacks','shoes_boots'],M:['outer_blazer','bottom_slacks','shoes_boots'],c:['#e8d9b8','#2a1a20','#6a1f3a','#2a1a10']}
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
const renderer=setupRenderer(new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'}));
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(58,1,.2,1500);
scene.fog=new THREE.Fog('#c9b8ff',120,520);
const hemi=new THREE.HemisphereLight('#e4e9ff','#8f7f96',.8);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff',1.2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
{const s=sun.shadow.camera;s.left=s.bottom=-48;s.right=s.top=48;s.near=1;s.far=360;sun.shadow.bias=-.0006;sun.shadow.normalBias=.02}
scene.add(sun,sun.target);
let composer=null,bloom=null,glow=true;
try{({composer,bloom}=makeComposer(renderer,scene,camera))}catch(e){composer=null;glow=false}
/* Graphics quality. 'auto' starts high (medium on phones and tablets) and steps down while the frame
   rate stays under 42 fps, so movement stays smooth on slower computers. It never steps back up by
   itself, which avoids flickering between levels; the player can pick a level in Settings. */
const QUAL={high:{pr:1.75,sh:2048,bloom:1,shadow:1},medium:{pr:1,sh:1024,bloom:0,shadow:1},low:{pr:.75,sh:512,bloom:0,shadow:0}};
let qualNow='high',qualAcc=0,qualN=0,qualWait=3;
const qualStart=()=>'medium';// Auto starts at Medium everywhere and steps down if frames drop; pick High in Settings on a strong computer
function applyQuality(q){if(!QUAL[q])q='high';qualNow=q;const Q=QUAL[q];lookQuality(q);if(LOOK.want)setEnv(renderer,scene,LOOK.want);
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

const mesh=(g,m,cast=true,rec=false)=>{const x=new THREE.Mesh(g,m);x.castShadow=cast;x.receiveShadow=rec;return x};
const GOLD=SM('#e2b04a',{metalness:.92,roughness:.24,emissive:'#6a4210',emissiveIntensity:.16});LOOK.gold.push(brushed(GOLD));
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

/* ================= TEXTURES ================= */
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;t.encoding=THREE.sRGBEncoding;return t}
const winTex=()=>canvasTex(256,512,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);x.scale(2,2);for(let i=0;i<8;i++)for(let j=0;j<16;j++){const lit=rnd()<.3;if(lit){const g=x.createLinearGradient(0,j*16,0,j*16+16),k=pick(['#ffdf9a','#ffe9c4','#ffd08a','#fff4dc','#cfe0ff']);g.addColorStop(0,k);g.addColorStop(1,'#5a3a18');x.fillStyle=g}else x.fillStyle='#07080f';x.fillRect(i*16+2,j*16+2,12,11);if(lit){x.fillStyle='rgba(20,10,30,.55)';if(rnd()<.5)x.fillRect(i*16+2,j*16+2,3+rnd()*4,11);x.fillRect(i*16+3+rnd()*8,j*16+8,2,5)}}});
const paneTex=canvasTex(128,256,(x,w,h)=>{x.fillStyle='#8f93a8';x.fillRect(0,0,w,h);for(let i=0;i<8;i++)for(let j=0;j<16;j++){const v=205+Math.floor(((i*37+j*91)%17)*3);x.fillStyle=`rgb(${v},${v},${v+4>255?255:v+4})`;x.fillRect(i*16+1,j*16+1,14,14)}});
paneTex.wrapS=paneTex.wrapT=THREE.RepeatWrapping;
const PLAZA=marbleSlabs(1024,4,['#e9e2ec','#d9cfe3','#efe8ec','#c6b8da','#e3d8e4'],'#8a6fb0','#c79a4a'),plazaTex=PLAZA.map;
for(const t of [PLAZA.map,PLAZA.rough])t.repeat.set(12,12);
const cloudTex=canvasTex(512,512,(x,w,h)=>{x.clearRect(0,0,w,h);for(let i=0;i<110;i++){const px=rnd()*w,py=rnd()*h,r=24+rnd()*70,al=.2+rnd()*.35;for(const a of [-w,0,w])for(const b of [-h,0,h]){const u=px+a,v=py+b;if(u<-r||u>w+r||v<-r||v>h+r)continue;const g=x.createRadialGradient(u,v,0,u,v,r);g.addColorStop(0,`rgba(255,255,255,${al})`);g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(u-r,v-r,r*2,r*2)}}});// tiles
cloudTex.wrapS=cloudTex.wrapT=THREE.RepeatWrapping;cloudTex.repeat.set(4,4);
function labelSprite(text,sub,col){const t=canvasTex(512,128,(x,w,h)=>{x.fillStyle='rgba(20,12,50,.72)';const r=28;x.beginPath();x.roundRect?x.roundRect(8,14,w-16,h-28,r):x.rect(8,14,w-16,h-28);x.fill();x.strokeStyle=col||'#e8c46a';x.lineWidth=3;x.stroke();x.fillStyle=col||'#f3d78a';x.font='600 40px Unbounded, Outfit, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text,w/2,sub?54:h/2);if(sub){x.fillStyle='#e9e4ff';x.font='26px Outfit, sans-serif';x.fillText(sub,w/2,90)}});
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false}));s.scale.set(4,1,1);return s}

/* ================= WORLD ================= */
const world=new THREE.Group();scene.add(world);
const skyNoise=cloudTex.clone();skyNoise.anisotropy=1;skyNoise.generateMipmaps=false;skyNoise.minFilter=THREE.LinearFilter;skyNoise.needsUpdate=true;
const skyU={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},bot:{value:new THREE.Color()},sunC:{value:new THREE.Color()},sunD:{value:new THREE.Vector3(0,1,0)},cl:{value:skyNoise},ph:{value:null},az:{value:0},cA:{value:1},uT:LOOK.time,day:{value:1}};
new THREE.TextureLoader().load('assets/light/clouds.webp',t=>{t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;skyU.ph.value=t});
const sky=new THREE.Mesh(new THREE.SphereGeometry(700,32,16),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 /* Light scattering. The longer the way through the air, the more of the horizon's colour it takes on, blue first
    and red last (Rayleigh); haze throws light forward around the sun (Mie). The clouds are photographed (HDRI) and
    turn with the sun, so their bright edges are on the right side; fine noise keeps their outline sharp. */
 fragmentShader:`uniform vec3 top,hor,bot,sunC,sunD;uniform sampler2D cl,ph;uniform float uT,day,az,cA;varying vec3 vP;${MIE}
 void main(){vec3 v=normalize(vP);float h=v.y,s=dot(v,sunD);vec3 c;
  if(h>0.){vec3 way=(1.-exp(-vec3(.1,.17,.32)/(h+.09)))/(1.-exp(-vec3(.1,.17,.32)/.09));c=mix(top,hor,way);c*=1.+.16*(s*s-.35)*smoothstep(0.,.3,h);}else c=mix(hor,bot,clamp(-h*2.5,0.,1.));
  vec3 glow=sunC*mie(s);c+=glow+sunC*smoothstep(.9988,.9994,s)*5.*day;
  if(h>.004&&cA>0.){vec2 q=vec2(atan(v.z,v.x)*.1591549-az+uT*.00012,1.-sqrt(1.-h)*(1.-.135*h+.0472*h*h));float n=texture2D(cl,q*vec2(9.,2.6)+uT*.0009).a,n2=1.2-n;
   vec3 p=texture2D(ph,q+vec2(n2-.6,n-.6)*.006).rgb;float a=smoothstep(.12,.92,p.r+(n-.62)*.4*smoothstep(.04,.3,p.r)*(1.15-p.r))*smoothstep(.004,.09,h);
   vec3 dark=mix(top,hor,.62)*.92,lit=mix(hor,vec3(1.),.62)*(.1+.98*day)+sunC*.3*day;c=mix(c,mix(dark,lit,smoothstep(.12,.8,p.g))+glow*(1.6-a),a*(.5+.42*day));}
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
  }`}));
sky.renderOrder=900;scene.add(sky);// drawn last, so only the pixels nothing else covers are computed
const starG=new THREE.BufferGeometry();{const a=[];for(let i=0;i<1400;i++){const t=rnd()*Math.PI*2,p=Math.acos(rnd()*.95);a.push(Math.cos(t)*Math.sin(p)*650,Math.cos(p)*650,Math.sin(t)*Math.sin(p)*650)}starG.setAttribute('position',new THREE.Float32BufferAttribute(a,3))}
const stars=new THREE.Points(starG,new THREE.PointsMaterial({color:'#ffffff',size:2.2,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));scene.add(stars);
const moon=mesh(new THREE.SphereGeometry(14,24,16),new THREE.MeshBasicMaterial({color:'#f2eeff',fog:false,transparent:true}),false);moon.position.set(-220,260,-420);scene.add(moon);
const auroraT=canvasTex(512,128,(x,w,h)=>{for(let i=0;i<w;i++){const a=(.35+.65*Math.abs(Math.sin(i*.021)*Math.sin(i*.007+1)))*(.75+rnd()*.25)*Math.sin(i/w*3.1416),g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.7,`rgba(255,255,255,${a*.8})`);g.addColorStop(.86,`rgba(190,255,240,${a})`);g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(i,0,1,h)}});
const auroraM=new THREE.MeshBasicMaterial({map:auroraT,color:'#b48cff',transparent:true,opacity:0,side:THREE.DoubleSide,fog:false,depthWrite:false,blending:THREE.AdditiveBlending});
for(let i=0;i<3;i++){const a=mesh(new THREE.PlaneGeometry(600,60),auroraM,false);a.position.set(-100+i*90,200+i*20,-480);a.rotation.z=.12*i-.1;scene.add(a)}

/* Displacement: rock faces are pushed in and out along ridges, so an island hangs in the sky as real stone.
   This happens once when the world is built and costs nothing while playing. The upper rim stays where it is. */
function crag(g,amp,s=1){const p=g.attributes.position,n=g.attributes.normal,h=g.parameters.height,o=s*7.3,R=g.parameters.radius;for(let i=0;i<p.count;i++){const x=p.getX(i)/R*4,y=p.getY(i)/R*4,z=p.getZ(i)/R*4;
  const e=1-Math.abs(Math.sin(x*1.7+y*.9+o)*Math.cos(z*1.6-y*.7+o)),f=Math.sin(x*4.1+y*5.3+o)*Math.sin(z*4.7-y*3.1),k=(e*e*1.1-.45+f*.28)*amp*clamp((p.getY(i)/h+.5)*6,0,1);
  p.setXYZ(i,p.getX(i)+n.getX(i)*k,p.getY(i)+f*amp*.3*clamp((p.getY(i)/h+.5)*6,0,1),p.getZ(i)+n.getZ(i)*k)}
 // the seam where the cone closes must meet again
 const w=g.parameters.radialSegments+1;for(let i=0;i<p.count;i+=w)if(i+w-1<p.count&&g.type!=='x')p.setXYZ(i+w-1,p.getX(i),p.getY(i),p.getZ(i));g.computeVertexNormals();return g}
// Floating platform
const plat=mesh(new THREE.CylinderGeometry(72,64,4,96),SM('#d9d2ee',{roughness:.5}),false,true);plat.position.y=-2;world.add(plat);
const plazaTop=shinyFloor(mesh(new THREE.CircleGeometry(72,96),new THREE.MeshLambertMaterial({color:'#cfc6dc',map:plazaTex}),false,true),{roughness:.3,roughnessMap:PLAZA.rough});plazaTop.rotation.x=-Math.PI/2;plazaTop.position.y=.01;world.add(plazaTop);
reliefFloor(plazaTop,reliefTex(PLAZA.height,2.2,12,12),12/144,.035,{shine:{roughness:.3,roughnessMap:PLAZA.rough,envMapIntensity:.8}});
const under=mesh(crag(new THREE.ConeGeometry(64,46,96,22,true),5,3),SM('#6b5aa8',{emissive:'#3a2a80',emissiveIntensity:.4,side:THREE.DoubleSide}),false);under.rotation.x=Math.PI;under.position.y=-27;world.add(under);
const coreGlow=mesh(new THREE.OctahedronGeometry(8,0),TM('#c9b0ff','#a07aff',2),false);coreGlow.position.y=-52;world.add(coreGlow);
const rim=mesh(new THREE.TorusGeometry(72,.35,8,160),GOLD,false);rim.rotation.x=Math.PI/2;rim.position.y=.1;world.add(rim);
const rail=mesh(new THREE.CylinderGeometry(71.5,71.5,1.1,120,1,true),new THREE.MeshStandardMaterial({color:'#bfe6ff',transparent:true,opacity:.18,emissive:'#7fc8ff',emissiveIntensity:.3,side:THREE.DoubleSide,depthWrite:false}),false);rail.position.y=.6;world.add(rail);
const railTop=mesh(new THREE.TorusGeometry(71.5,.08,6,160),GOLD,false);railTop.rotation.x=Math.PI/2;railTop.position.y=1.15;world.add(railTop);
for(const r of [12,24]){const ring=mesh(new THREE.RingGeometry(r-.15,r+.15,96),GOLD,false,true);ring.rotation.x=-Math.PI/2;ring.position.y=.02;world.add(ring)}
// paths (radial): darker polished stone with a gold edge
const pathTex=canvasTex(128,1024,(x,w,h)=>{x.fillStyle='#8f7fb4';x.fillRect(0,0,w,h);for(let i=0;i<160;i++){x.strokeStyle=i%3?'rgba(255,255,255,.05)':'rgba(40,20,80,.08)';x.lineWidth=1+Math.random()*2;let a=Math.random()*w,b=Math.random()*h;x.beginPath();x.moveTo(a,b);for(let k=0;k<6;k++){a+=(Math.random()-.5)*26;b+=Math.random()*22;x.lineTo(a,b)}x.stroke()}x.fillStyle='rgba(30,16,60,.5)';for(let j=0;j<16;j++)x.fillRect(0,j*64,w,2);x.fillStyle='#d9ab52';x.fillRect(5,0,5,h);x.fillRect(w-10,0,5,h)}),pathLo=new THREE.MeshLambertMaterial({map:pathTex});
for(let i=0;i<4;i++){const p=shinyFloor(mesh(new THREE.PlaneGeometry(5,46),pathLo,false,true),{roughness:.22});p.rotation.x=-Math.PI/2;p.rotation.z=i*Math.PI/2;p.position.set(Math.sin(i*Math.PI/2)*35,.015,Math.cos(i*Math.PI/2)*35);world.add(p)}
// clouds below
const cloudM=new THREE.MeshBasicMaterial({map:cloudTex,transparent:true,opacity:.85,depthWrite:false,color:'#ffe9f6'});
const clouds=mesh(new THREE.PlaneGeometry(1400,1400),cloudM,false);clouds.rotation.x=-Math.PI/2;clouds.position.y=-70;scene.add(clouds);
const clouds2=clouds.clone();clouds2.material=cloudM.clone();clouds2.material.opacity=.5;clouds2.position.y=-40;scene.add(clouds2);

const COLL=[];// boxes {x0,x1,z0,z1}
const CIRC=[];// {x,z,r}
const box=(x0,x1,z0,z1,h=40)=>COLL.push({x0,x1,z0,z1,h});// h: height, used by camera collision
const WINM=[];
/* Towers are instances of one box and one cylinder. Four numbers per tower say how often the windows repeat and
   which part of the picture it starts at, so no two look the same although they share one material. */
const towerM=(()=>{const t=winTex();t.wrapS=t.wrapT=THREE.RepeatWrapping;const m=new THREE.MeshStandardMaterial({color:'#ffffff',map:paneTex,metalness:.45,roughness:.16,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:.3});
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aEx;').replace('#include <uv_vertex>','vUv=uv*aEx.xy+aEx.zw;')};m.customProgramCacheKey=()=>'tower';LOOK.glass.push(m);WINM.push(m);return m})();
/* Greebles: ledges, fins, pipes, vents, masts and lit strips that give a building its scale. */
const gbM=SM('#ffffff',{metalness:.35,roughness:.5}),stripM=TM('#ffe9b8','#ffcf7a',.5),beaconM=TM('#ffb4a0','#ff6a4a',1);NIGHT_MATS.push({m:stripM,d:.35,n:2},{m:beaconM,d:.5,n:3});
const PANEL=['#77739c','#9d97c2','#5f5c85','#b9b0d2','#8a7fae'];let gSeed=5;const gr=()=>(gSeed=(gSeed*16807)%2147483647)/2147483647;const gp=a=>a[Math.floor(gr()*a.length)];
function greeble(K,x,z,w,d,h,y0,cyl,far){const top=y0+h,B=UNIT.box,C=UNIT.cyl,c1=gp(PANEL),c2=gp(PANEL),n=Math.max(2,Math.round(h/(far?26:7)));
 if(cyl){for(let i=1;i<n;i++)K.put(UNIT.tower,i%3?gbM:GOLD,x,y0+h*i/n,z,w*1.05,far?.9:.28,w*1.05,i%3?c1:null);const f=far?6:8;for(let i=0;i<f;i++){const a=i/f*6.283;K.put(B,gbM,x+Math.cos(a)*w*.52,y0+h*.5,z+Math.sin(a)*w*.52,far?.7:.24,h*.98,far?.7:.24,c2,-a)}
  K.put(UNIT.tower,gbM,x,top+h*.02,z,w*.7,h*.04,w*.7,c2);K.put(UNIT.tower,stripM,x,top+h*.042,z,w*.72,.3,w*.72)}
 else{for(let i=1;i<n;i++)K.put(B,i%3?gbM:GOLD,x,y0+h*(i+(far?gr()*.5-.25:0))/n,z,w+(far?.7:.35),far?.9:.24,d+(far?.7:.35),i%3?c1:null);
  for(const sx of[-1,1])for(const sz of[-1,1])K.put(B,gbM,x+sx*w*.5,y0+h*.5,z+sz*d*.5,far?1.1:.42,h,far?1.1:.42,c2);
  const side=gr()<.5;for(const s of[-1,1])side?K.put(B,gbM,x+s*(w*.5+.1),y0+h*.52,z+d*(gr()*.5-.25),.5,h*.9,far?1.4:.7,c1):K.put(B,gbM,x+w*(gr()*.5-.25),y0+h*.52,z+s*(d*.5+.1),far?1.4:.7,h*.9,.5,c1);
  if(far&&gr()<.6)K.put(B,stripM,x,y0+h*(.55+gr()*.35),z,w+.9,.35,d+.9);
  // set-back top with machine rooms
  const k=.45+gr()*.25,hh=h*(far?.05+gr()*.07:.08);K.put(B,towerM,x,top+hh/2,z,w*k,hh,d*k,'#cfc8f2',0,[1,1,gr(),gr()]);K.put(B,GOLD,x,top+hh,z,w*k+.4,.3,d*k+.4)}
 for(let i=0;i<(far?4:7);i++){const px=(gr()-.5)*w*.78,pz=(gr()-.5)*d*.78,s=(far?1:.6)*(.5+gr());gr()<.55?K.put(B,gbM,x+px,top+s*.4,z+pz,s*1.5,s*.8,s,gp(PANEL),gr()*.2):K.put(C,gbM,x+px,top+s*.55,z+pz,s*.8,s*1.1,s*.8,gp(PANEL))}
 if(gr()<.7){const mh=h*(far?.1+gr()*.12:.25),mx=x+(gr()-.5)*w*.3,mz=z+(gr()-.5)*d*.3,b=cyl?0:h*.05;K.put(C,gbM,mx,top+b+mh/2,mz,far?.35:.12,mh,far?.35:.12,'#cfc9e6');K.put(B,gbM,mx,top+b+mh*.7,mz,far?2:.7,far?.15:.06,far?.15:.06,'#cfc9e6',gr()*3);K.put(C,beaconM,mx,top+b+mh,mz,far?.8:.26,far?.8:.26,far?.8:.26)}}
const cityFar=new Kit(world),cityNear=new Kit(world);
function glassTower(x,z,w,d,h,y0,col,shape){const K=y0>-5?cityNear:cityFar,cyl=shape==='cyl',e=[Math.max(1,Math.round(w/7)),Math.max(1,h/12),Math.floor(gr()*8)/8,Math.floor(gr()*16)/16];
 K.put(cyl?UNIT.tower:UNIT.box,towerM,x,y0+h/2,z,w,h,cyl?w:d,col,0,e);K.put(cyl?UNIT.tower:UNIT.box,GOLD,x,y0+h,z,cyl?w*1.06:w+.6,.6,cyl?w*1.06:d+.6);
 if(rnd()<.6)K.put(UNIT.cone,stripM,x,y0+h*1.13,z,Math.min(w,d)*.3,h*.22,Math.min(w,d)*.3);greeble(K,x,z,w,cyl?w:d,h,y0,cyl,y0<-5)}
// skyline rising from below the clouds
seed=42;
for(let i=0;i<46;i++){const a=i/46*Math.PI*2+rnd()*.08,r=105+rnd()*120,h=60+rnd()*170;glassTower(Math.cos(a)*r,Math.sin(a)*r,8+rnd()*14,8+rnd()*14,h,-90,pick(['#9fb4ff','#c2a8ff','#8fd3ff','#e9dcff','#7a8cff']),rnd()<.35?'cyl':'box')}
// luminous bridges between far towers
const bridgeM=TM('#fff1c4','#e8c46a',1.3);
for(let i=0;i<5;i++){const a=i*1.3+.4,b=a+.55,r1=125,r2=140,y=40+i*12;const c=new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(a)*r1,y,Math.sin(a)*r1),new THREE.Vector3(Math.cos((a+b)/2)*(r1+r2)/2*.97,y-8,Math.sin((a+b)/2)*(r1+r2)/2*.97),new THREE.Vector3(Math.cos(b)*r2,y,Math.sin(b)*r2)]);world.add(mesh(new THREE.TubeGeometry(c,30,.5,6),bridgeM,false))}
// floating islands with gardens
const ISL=[];
const islLeaf=['#6fc48a','#8fd89a','#ffb0dc','#c4a4f4'].map(c=>LEAF(c));
for(let i=0;i<9;i++){const g=new THREE.Group();const a=i/9*Math.PI*2+.35,r=84+rnd()*14;g.position.set(Math.cos(a)*r,10+rnd()*18,Math.sin(a)*r);
 const rock=mesh(crag(new THREE.ConeGeometry(5+rnd()*3,9,26,10),1.5,i),TM('#a493ac','#4a3a5c',.5),false);rock.rotation.x=Math.PI;rock.position.y=-4.5;g.add(rock);
 const gr=mesh(new THREE.CylinderGeometry(5.6,5.2,1,10),TM('#6fb86a'),false);g.add(gr);
 for(let k=0;k<3;k++){const tr=mesh(new THREE.CylinderGeometry(.25,.35,2.5,6),TM('#7a5a8a'),false);const px=(rnd()-.5)*6,pz=(rnd()-.5)*6;tr.position.set(px,1.7,pz);g.add(tr);const cn=mesh(leafGeo(1.9,16),islLeaf[Math.floor(rnd()*islLeaf.length)],false);cn.scale.setScalar(.85+rnd()*.6);cn.position.set(px,3.6,pz);g.add(cn)}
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
// the crystal is cut into cells (Voronoi) that drift apart and close again; the cuts glow
const crystalU=shardU('#c9a4ff');crystalU.g.value.multiplyScalar(2.6);
const crystal=mesh(fracture(solidFaces(new THREE.OctahedronGeometry(1.15,0),1,1.8,1),20,3),shardMat(new THREE.MeshStandardMaterial({color:'#d9c2ff',emissive:'#8a58f0',emissiveIntensity:1.1,roughness:.1,metalness:.2}),crystalU),false);crystal.position.y=5;fount.add(crystal);
const shards=[];for(let i=0;i<4;i++){const s=mesh(new THREE.OctahedronGeometry(.3,0),new THREE.MeshStandardMaterial({color:'#bfeaff',emissive:'#5fd0ff',emissiveIntensity:1.8}),false);fount.add(s);shards.push(s)}
CIRC.push({x:0,z:0,r:6.6,h:7.5});
const PN=260,pPos=new Float32Array(PN*3),pVel=[];
for(let i=0;i<PN;i++){pPos[i*3]=(rnd()-.5)*3;pPos[i*3+1]=rnd()*10;pPos[i*3+2]=(rnd()-.5)*3;pVel.push(.5+rnd()*1.2)}
const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pPos,3));
const sparks=new THREE.Points(pg,new THREE.PointsMaterial({color:'#e9dcff',size:.18,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));fount.add(sparks);

// lamps & planters
const lampM=TM('#fff7dd','#ffe3a0',.3);NIGHT_MATS.push({m:lampM,d:.3,n:2.4});
const lampK=[new Kit(world),new Kit(world)],lampG=[new THREE.CylinderGeometry(.07,.1,3.2,8),new THREE.CylinderGeometry(.16,.26,.5,10),new THREE.SphereGeometry(.3,14,10),new THREE.TorusGeometry(.42,.035,6,20)],HALO=[];
function lamp(x,z){const [a,b]=lampK;a.put(lampG[0],GOLD,x,2.05,z,1,1,1);a.put(lampG[1],GOLD,x,.25,z,1,1,1);b.put(UNIT.cyl,GOLD,x,.62,z,.32,.07,.32);b.put(UNIT.cyl,GOLD,x,3.42,z,.34,.08,.34);b.put(UNIT.cyl,GOLD,x,4.14,z,.3,.06,.3);b.put(UNIT.cone,GOLD,x,4.3,z,.14,.28,.14);
 b.put(lampG[2],lampM,x,3.8,z,1,1,1);b.put(lampG[3],GOLD,x,3.8,z,1,1,1,null,0,null,Math.PI/2);b.put(lampG[3],GOLD,x,3.8,z,1,1,1,null,x);HALO.push(x,3.8,z)}
for(let i=0;i<16;i++){const a=i/16*Math.PI*2+Math.PI/16;lamp(Math.cos(a)*18,Math.sin(a)*18)}
for(let i=0;i<12;i++){const a=i/12*Math.PI*2+.26;lamp(Math.cos(a)*30,Math.sin(a)*30)}
lampK[0].flush(true);lampK[1].flush();
// at night every lamp has a soft ring of light around it (one draw call, on every quality level)
const haloM=new THREE.PointsMaterial({map:canvasTex(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.2,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}),color:'#ffc978',size:3.6,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(HALO,3));const h=new THREE.Points(g,haloM);world.add(h)}
const blossomM=LEAF('#ffc2e4','#ff8ccc',.2);NIGHT_MATS.push({m:blossomM,d:.06,n:.3});
for(let i=0;i<8;i++){const a=i/8*Math.PI*2+Math.PI/8,x=Math.cos(a)*25,z=Math.sin(a)*25;const pl=mesh(new THREE.CylinderGeometry(1.3,1.1,.8,16),MARBLE,true,true);pl.position.set(x,.4,z);world.add(pl);
 const tr=mesh(new THREE.CylinderGeometry(.15,.22,2.6,7),BARK('#8a6a6a'),true);tr.position.set(x,2,z);world.add(tr);
 const cn=mesh(leafGeo(1.75,34),i%2?blossomM:LEAF('#6fbf7a'),true);cn.position.set(x,3.7,z);cn.scale.set(1,.85,1);world.add(cn);CIRC.push({x,z,r:1.5,h:4.8})}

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

// ---- small parts on the buildings you walk past ----
// a wall with pilasters, a base, a cornice, framed windows, vents and pipes. ax: 1 = the wall runs along x
const W1='#d9d0ec',W2='#b3a6d4',DK='#6a6290';
function facade(K,cx,cz,len,h,ax,out,o={}){const B=UNIT.box;const at=(t,y,e,sl,sy,se,m,c)=>ax?K.put(B,m,cx+t,y,cz+out*e,sl,sy,se,c):K.put(B,m,cx+out*e,y,cz+t,se,sy,sl,c),n=Math.round(len/(o.step||2.6)),skip=t=>o.gap&&Math.abs(t)<o.gap;
  for(const [t0,l] of o.gap?[[-(len/2+o.gap)/2,len/2-o.gap],[(len/2+o.gap)/2,len/2-o.gap]]:[[0,len]])at(t0,.35,.12,l,.7,.34,gbM,W2);at(0,h-.35,.16,len+.3,.34,.42,gbM,W1);at(0,h-.62,.1,len+.1,.1,.26,GOLD);
  for(let i=0;i<=n;i++){const t=-len/2+i*len/n;if(!skip(t)){at(t,h/2,.1,.34,h-.7,.26,gbM,W1);at(t,h-.95,.14,.5,.22,.34,gbM,W2)}
   const u=t+len/n/2;if(i<n&&!skip(u)&&o.win){for(let f=0;f<o.win.length;f++){const y=o.win[f],ww=len/n*.5;at(u,y,.03,ww,1.5,.08,stripM);at(u,y+.84,.1,ww+.3,.14,.24,gbM,W1);at(u,y-.82,.12,ww+.3,.12,.3,GOLD);at(u,y,.08,.05,1.5,.1,gbM,DK);at(u,y+.1,.08,ww,.05,.1,gbM,DK)}}}}
{const K=new Kit(world),B=UNIT.box,C=UNIT.cyl;
 // Academy
 for(const s of[-1,1]){facade(K,s*13,-46,14,12,0,s,{win:[3.4,7.6]});facade(K,s*8.2,-39,8.6,12,1,1,{step:2.9,win:[4,8.4]})}
 for(let i=-5;i<=5;i++){K.put(C,GOLD,i*2.3,.22,-38.6,1.15,.14,1.15);K.put(C,MARBLE,i*2.3,.1,-38.6,1.3,.2,1.3);K.put(B,GOLD,i*2.3,10.75,-38.6,1,.16,1);K.put(B,MARBLE,i*2.3,10.93,-38.6,1.2,.2,1.2)}
 K.put(B,MARBLE,0,11.3,-38.7,25.4,.6,1.5);for(let i=0;i<40;i++)K.put(B,gbM,-12.3+i*.63,11.72,-38,.3,.22,.3,W1);
 for(let i=0;i<16;i++){const a=i/16*6.283;K.put(C,GOLD,Math.cos(a)*6.6,12.9,-46+Math.sin(a)*6.6,.3,.9,.3)}
 // Café, Market, Atelier, Residences
 facade(K,38,0,18,8,0,-1,{gap:7.6,step:3});facade(K,44,9,12,8,1,1,{win:[4.4]});facade(K,44,-9,12,8,1,-1,{win:[4.4]});for(let i=0;i<9;i++)K.put(B,gbM,35.2,6.42,-8+i*2,.12,.34,1.6,i%2?'#fff3e6':'#ff8a7a');
 facade(K,34,36,18,6,1,-1,{step:3,win:[3.6]});facade(K,25,40,8,6,0,-1,{win:[3.4]});facade(K,43,40,8,6,0,1,{win:[3.4]});
 for(let i=0;i<=6;i++){K.put(B,GOLD,-37.9,5,-9+i*3,.16,9.6,.16);K.put(B,GOLD,-50.1,5,-9+i*3,.16,9.6,.16)}for(const y of[3.3,6.6])for(const x of[-37.9,-50.1])K.put(B,GOLD,x,y,0,.12,.12,18);
 // roof machinery and wall pipes
 for(const [x,z,y,w,d] of [[44,0,8,3,14],[34,40,6,14,5],[-44,0,10.3,3,14]])for(let i=0;i<9;i++){const px=x+(gr()-.5)*w,pz=z+(gr()-.5)*d,s=.5+gr()*.9;if(Math.abs(x)>40&&Math.abs(pz)<6.5)continue;K.put(B,gbM,px,y+s*.35,pz,s*1.4,s*.7,s,gp(PANEL));K.put(C,gbM,px,y+s*.75,pz,s*.6,.12,s*.6,DK)}
 for(let i=1;i<6;i++)for(const s of[-1,1])for(let k=0;k<5;k++){K.put(B,gbM,-34+(k-2)*2.7,i*5+.55,36+s*7.42,.07,1,.07,W1);K.put(B,GOLD,-34,i*5+1.06,36+s*7.42,14.4,.07,.09)}
 K.flush(true,false)}
for(const m of cityFar.flush())if(m.material!==towerM)LOOK.extra.push(m);cityNear.flush(true);
// light falling through the academy colonnade and past the fountain in the low sun
const beamM=shaftMat('#ffd9a0',.0);for(const [x,z,r] of [[-7,-33,1.5],[6,-31,1.9],[24,-9,1.6],[-25,8,1.7],[13,25,1.4],[-15,24,1.8]])shaft(world,x,0,17,z,r*1.5,r*.8,beamM,3.2,2.4);
batch(world,[crystal,water,gateBar,sparks,...shards,...SPIN,...ISL.map(o=>o.g)]);

/* ================= DAY / NIGHT ================= */
const KEYS=[[0,'#070a26','#2a1c5a','#0b0820','#7d86ff',.28,.38],[5,'#0d1338','#3a2a6a','#120c2a','#8a8cff',.3,.42],[6.5,'#3c50ac','#e89a7a','#4a3070','#ffc69a',.7,.48],[9,'#3a64d8','#cfc0f0','#7a68b8','#fff4e0',.9,.58],[16,'#3d68d8','#d6c4f2','#7a68b8','#fff0d8',.88,.58],[18.5,'#3a2f86','#e88a68','#5a3070','#ffb070',.7,.48],[20.2,'#141a4a','#7a4aa0','#1a1236','#9a8cff',.38,.45],[24,'#070a26','#2a1c5a','#0b0820','#7d86ff',.28,.38]];
const cA=new THREE.Color(),cB=new THREE.Color();
let nightF=0;
function applyTime(h){let i=0;while(i<KEYS.length-2&&h>=KEYS[i+1][0])i++;const k0=KEYS[i],k1=KEYS[i+1],t=(h-k0[0])/(k1[0]-k0[0]);
 const mix=(j,out)=>out.set(k0[j]).lerp(cB.set(k1[j]),t);
 mix(1,skyU.top.value);mix(2,skyU.hor.value);mix(3,skyU.bot.value);mix(4,sun.color);
 sun.intensity=lerp(k0[5],k1[5],t);hemi.intensity=lerp(k0[6],k1[6],t);
 scene.fog.color.copy(skyU.hor.value).lerp(cA.set('#c4b4ee'),.25);if(AREA.kind!=='in')setEnv(renderer,scene,AREA.level?'forest':nightF>.6?'night':h<8||h>17?'dusk':'day');
 const day=h>=6&&h<19.5;const a=day?(h-6)/13.5*Math.PI:((h<6?h+24:h)-19.5)/10.5*Math.PI;
 sun.position.set(Math.cos(a)*90,Math.max(25,Math.sin(a)*120),45);skyU.sunD.value.set(Math.cos(a)*90,Math.max(9,Math.sin(a)*70),75).normalize();skyU.sunC.value.copy(sun.color);skyU.cA.value=1;
 {const d=skyU.sunD.value;HAZE.dir=d;skyU.az.value=Math.atan2(d.z,d.x)*.1591549-.596;const w=1-nightF*.75;HAZE.col.x=sun.color.r*w;HAZE.col.y=sun.color.g*w;HAZE.col.z=sun.color.b*w;HAZE.k.y=AREA.kind==='out'?-14:-1e4;HAZE.k.z=70;HAZE.rays=AREA.kind==='out'?w*.55:0}
 nightF=clamp(h<6?1-(h-4.5)/1.5:h>18.5?(h-18.5)/1.5:0,0,1);if(h<4.5)nightF=1;
 skyU.day.value=1-nightF;stars.material.opacity=nightF*.95;moon.material.opacity=.15+nightF*.85;auroraM.opacity=nightF*.55;
 for(const m of WINM)m.emissiveIntensity=.1+nightF*.8;haloM.opacity=nightF*.55;beamM.uniforms.uK.value=(1-nightF)*(.025+.1*clamp((Math.abs(h-13)-2.5)/3,0,1));beamM.uniforms.uC.value.copy(sun.color);haloM.visible=haloM.opacity>.01;beamM.visible=qualNow!=='low'&&beamM.uniforms.uK.value>.001;
 for(const o of NIGHT_MATS)o.m.emissiveIntensity=lerp(o.d,o.n,nightF);
 cloudM.color.set(nightF>.5?'#6a5aa8':'#ffe9f6').lerp(cA.set(skyU.hor.value),.35);
 if(bloom)bloom.strength=.16+nightF*.34}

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

