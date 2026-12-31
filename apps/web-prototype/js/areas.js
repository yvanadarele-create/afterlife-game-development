/* AFTERLIFE areas: The Crown (outdoor plaza), building interiors and other regions of Aurelia.
   Each area is a THREE.Group built around the origin; only the current area is visible, and only
   its colliders are active (COLL / CIRC are refilled on every switch). The player's position is
   always relative to the current area. NPC schedules name the area they are in.

   kind 'in'  : enclosed room, ceiling height `ceil`, rectangular bounds
   kind 'out' : open island, circular bounds of radius R
   Spots (interaction points) for each area are declared in game.js (they call game logic). */

const CROWN_COLL=COLL.slice(),CROWN_CIRC=CIRC.slice();
const AREAS={crown:{id:'crown',kind:'out',g:world,coll:CROWN_COLL,circ:CROWN_CIRC,mapR:74,
 clamp:p=>{const R=Math.hypot(p.x,p.z),lim=p.z>58&&Math.abs(p.x)<5?66.5:70;if(R>lim){p.x*=lim/R;p.z*=lim/R}}}};
let AREA=AREAS.crown;

function newArea(id,o){const g=new THREE.Group();g.visible=false;scene.add(g);const A=Object.assign({id,g,coll:[],circ:[],lights:[]},o);AREAS[id]=A;return A}
const aBox=(A,x0,x1,z0,z1,h=40)=>A.coll.push({x0,x1,z0,z1,h});
const aCirc=(A,x,z,r,h=4)=>A.circ.push({x,z,r,h});
const add=(A,m,x,y,z)=>{m.position.set(x,y,z);A.g.add(m);return m};
function plank(c1,c2,n,vertical){return canvasTex(512,512,(x,w,h)=>{const k=w/n,R=Math.random;for(let i=0;i<n;i++){const of=R()*w,cut=.4+R()*.2;/* two boards a row, drawn twice so the picture tiles */
 for(const [a0,l] of [[of,cut*w],[of+cut*w,w-cut*w]]){const c=R()<.5?c1:c2,tint=R()<.5?'#000':'#fff',ta=R()*.1,gr=Array.from({length:16},()=>[.05+R()*.12,R()<.7?'#2a1408':'#ffe8c8',.6+R()*1.4,(i+R())*k,(R()-.5)*k*.3]);
  for(const at of [a0-w,a0,a0-2*w]){if(at>=w||at+l<=0)continue;x.save();if(vertical)x.setTransform(0,1,1,0,0,0);x.beginPath();x.rect(at,i*k,l,k);x.clip();x.fillStyle=c;x.fillRect(at,i*k,l,k);x.globalAlpha=ta;x.fillStyle=tint;x.fillRect(at,i*k,l,k);
   for(const [ga,gc,gw,y,b] of gr){x.globalAlpha=ga;x.strokeStyle=gc;x.lineWidth=gw;x.beginPath();x.moveTo(at,y);x.quadraticCurveTo(at+l/2,y+b,at+l,y);x.stroke()}
   x.globalAlpha=.55;x.fillStyle='#1c0e0a';x.fillRect(at,i*k,1.6,k);x.fillRect(at,i*k,l,1.6);x.restore()}}}})}
function checker(c1,c2,n){const t=marbleSlabs(512,n,[c1,c2],'#ffffff','#d0a24e').map;return t}
function noiseTex(base,spots,n){return canvasTex(256,256,(x,w,h)=>{x.fillStyle=base;x.fillRect(0,0,w,h);for(let i=0;i<n;i++){x.fillStyle=spots[i%spots.length];x.globalAlpha=.25+Math.random()*.35;const r=1+Math.random()*4;x.beginPath();x.arc(Math.random()*w,Math.random()*h,r,0,7);x.fill()}x.globalAlpha=1})}
const rep=(t,a,b)=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(a,b);return t};

/* ---------- a generic room: floor, four walls with a door gap, ceiling, lights, colliders ---------- */
function room(A,W,D,H,o){A.W=W;A.D=D;A.ceil=H;A.kind='in';A.mapR=Math.max(W,D)/2+2;
 A.clamp=p=>{p.x=clamp(p.x,-W/2+.5,W/2-.5);p.z=clamp(p.z,-D/2+.5,D/2-.5)};
 const fl=add(A,shinyFloor(mesh(new THREE.PlaneGeometry(W,D),new THREE.MeshLambertMaterial({map:o.floor}),false,true),{roughness:.36}),0,0,0);fl.rotation.x=-Math.PI/2;
 const ce=add(A,mesh(new THREE.PlaneGeometry(W,D),new THREE.MeshLambertMaterial({color:o.ceil||'#f4efff',side:THREE.DoubleSide}),false),0,H,0);ce.rotation.x=Math.PI/2;
 const wm=new THREE.MeshLambertMaterial({color:o.wall,map:o.wallMap||wallShade()});
 const wall=(w,x,z,ry)=>{const m=add(A,mesh(new THREE.PlaneGeometry(w,H),wm,false,true),x,H/2,z);m.rotation.y=ry;return m};
 wall(W,0,-D/2,0);wall(D,-W/2,0,Math.PI/2);wall(D,W/2,0,-Math.PI/2);
 const dw=3.2;wall((W-dw)/2,-(W+dw)/4,D/2,Math.PI);wall((W-dw)/2,(W+dw)/4,D/2,Math.PI);
 const lintel=add(A,mesh(new THREE.PlaneGeometry(dw,H-3.4),wm,false),0,3.4+(H-3.4)/2,D/2);lintel.rotation.y=Math.PI;
 // the doorway glows like the doors outside, so the exit is always easy to find
 const dg=add(A,mesh(new THREE.PlaneGeometry(dw,3.4),TM('#fff4cf','#ffd98a',1.1),false),0,1.7,D/2-.02);dg.rotation.y=Math.PI;
 const fr=add(A,mesh(new THREE.TorusGeometry(dw/2+.15,.1,6,24,Math.PI),GOLD,false),0,3.4-dw/2+.05,D/2-.05);fr.rotation.y=Math.PI;
 // skirting in gold
 for(const [w,x,z,ry] of [[W,0,-D/2+.02,0],[D,-W/2+.02,0,Math.PI/2],[D,W/2-.02,0,-Math.PI/2]]){const s=add(A,mesh(new THREE.BoxGeometry(w,.14,.04),GOLD,false),x,.07,z);s.rotation.y=ry}
 const T=.6;aBox(A,-W/2-T,W/2+T,-D/2-T,-D/2,H);aBox(A,-W/2-T,-W/2,-D/2,D/2,H);aBox(A,W/2,W/2+T,-D/2,D/2,H);aBox(A,-W/2,-dw/2,D/2,D/2+T,H);aBox(A,dw/2,W/2,D/2,D/2+T,H);
 for(const [x,z,c,i] of o.lights||[]){const L=new THREE.PointLight(new THREE.Color(c).lerp(new THREE.Color('#fff'),.45),i*.8,Math.max(W,D)*1.3,1.6);L.position.set(x,H-.6,z);A.g.add(L);
  const bulb=add(A,mesh(new THREE.SphereGeometry(.28,12,8),TM('#fffbe8',c,1.6),false),x,H-.7,z);add(A,mesh(new THREE.CylinderGeometry(.015,.015,.6,4),GOLD,false),x,H-.3,z)}
 A.inPos=[0,D/2-1.8,Math.PI];return A}
function windowPanel(A,w,h,x,y,z,ry,night){const t=canvasTex(256,192,(c,W,H)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,night?'#2a2a7a':'#8fb0ff');g.addColorStop(1,night?'#a070d0':'#ffd6ef');c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<14;i++){const tw=10+Math.random()*24,th=40+Math.random()*120,tx=Math.random()*W;c.fillStyle=`rgba(90,80,170,${.5+Math.random()*.4})`;c.fillRect(tx,H-th,tw,th);c.fillStyle='rgba(255,240,190,.8)';for(let k=0;k<8;k++)c.fillRect(tx+2+Math.random()*(tw-4),H-th+Math.random()*th,2,3)}});
 const m=add(A,mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}),false),x,y,z);m.rotation.y=ry;
 const f=add(A,mesh(new THREE.BoxGeometry(w+.2,h+.2,.06),GOLD,false),x,y,z);f.rotation.y=ry;f.translateZ(-.04);return m}
function chair(A,x,z,ry,col){const g=new THREE.Group();g.add(mesh(new THREE.BoxGeometry(.5,.08,.5),SM(col),true).translateY(.48));g.add(mesh(new THREE.BoxGeometry(.5,.55,.07),SM(col),true).translateY(.78).translateZ(-.22));
 for(const [a,b] of [[-.2,-.2],[.2,-.2],[-.2,.2],[.2,.2]])g.add(mesh(new THREE.CylinderGeometry(.025,.025,.46,5),GOLD,false).translateX(a).translateZ(b).translateY(.23));g.position.set(x,0,z);g.rotation.y=ry;A.g.add(g)}
const plantM=LEAF('#5fae6c'),farLeaf=LEAF('#5da866'),farBloom=LEAF('#f7a8d2');
function plant(A,x,z,s=1){add(A,mesh(new THREE.CylinderGeometry(.35*s,.28*s,.6*s,12),SM('#efe6ff'),true),x,.3*s,z);const c=add(A,mesh(leafGeo(.62*s,18),plantM,true),x,1.05*s,z);c.scale.y=1.3;aCirc(A,x,z,.45*s,1.4*s)}

/* ================= CAFÉ AURORA ================= */
{const A=newArea('cafe',{});
 room(A,20,16,5.2,{floor:rep(plank('#a8734f','#b98460',8),4,4),wall:'#c99a7c',ceil:'#8a5d4a',lights:[[-5,0,'#ffcf8a',1.1],[5,0,'#ffcf8a',1.1],[0,-4,'#ffd9a8',.9]]});
 // counter and back bar
 const ctr=add(A,mesh(new THREE.BoxGeometry(9,1.1,1.1),SM('#5a3a2a',{roughness:.5}),true,true),0,.55,-4.6);add(A,mesh(new THREE.BoxGeometry(9.3,.1,1.3),MARBLE,true),0,1.15,-4.6);
 aBox(A,-4.65,4.65,-5.2,-4,1.2);
 add(A,mesh(new THREE.BoxGeometry(10,2.4,.5),SM('#6b4630'),true),0,1.2,-7.7);aBox(A,-5,5,-8,-7.4,2.6);
 for(let i=0;i<14;i++){const b=add(A,mesh(new THREE.CylinderGeometry(.09,.09,.32,8),SM(pick(['#e8c46a','#9b5de5','#3ec6e0','#e76f51','#7be0a8'])),false),-4.4+i*.68,2.6,-7.6)}
 add(A,mesh(new THREE.BoxGeometry(10,.06,.45),GOLD,false),0,2.42,-7.6);
 // espresso machine and pastry case
 const em=add(A,mesh(new THREE.BoxGeometry(1.4,.8,.6),SM('#c9ccd8',{metalness:.8,roughness:.25}),true),-2.4,1.6,-4.8);add(A,mesh(new THREE.CylinderGeometry(.18,.18,.3,10),GOLD,false),-2.4,2.15,-4.8);
 const pc=add(A,mesh(new THREE.BoxGeometry(2.2,.7,.8),new THREE.MeshStandardMaterial({color:'#fff4e0',emissive:'#ffcf8a',emissiveIntensity:.5,transparent:true,opacity:.55,roughness:.1}),false),2.2,1.55,-4.6);
 for(let i=0;i<6;i++)add(A,mesh(new THREE.SphereGeometry(.13,8,6),TM(pick(['#f2c27a','#ff9ad5','#c08259'])),false),1.4+i*.32,1.35,-4.6);
 // menu board with the brand name
 const mb=canvasTex(512,256,(x,w,h)=>{x.fillStyle='#2a1a3a';x.fillRect(0,0,w,h);x.strokeStyle='#e8c46a';x.lineWidth=8;x.strokeRect(8,8,w-16,h-16);x.fillStyle='#ffe3a0';x.font='700 54px Unbounded, sans-serif';x.textAlign='center';x.fillText('CAFÉ AURORA',w/2,92);
  ['#e9c46a','#9b5de5','#3ec6e0','#e76f51'].forEach((c,i)=>{x.fillStyle=c;x.beginPath();x.arc(90+i*110,170,30,0,7);x.fill()})});
 add(A,mesh(new THREE.PlaneGeometry(5,2.5),new THREE.MeshBasicMaterial({map:mb}),false),0,3.9,-7.97);
 // tables and chairs
 for(const [x,z] of [[-6,-.5],[-6,4.2],[6,-.5],[6,4.2],[-1.9,2.2],[2.6,4.6]]){add(A,mesh(new THREE.CylinderGeometry(.75,.75,.07,20),MARBLE,true,true),x,.95,z);add(A,mesh(new THREE.CylinderGeometry(.06,.1,.92,8),GOLD,true),x,.46,z);
  chair(A,x-1.1,z,Math.PI/2,'#ff9a8a');chair(A,x+1.1,z,-Math.PI/2,'#ff9a8a');add(A,mesh(new THREE.CylinderGeometry(.08,.06,.14,10),SM('#fff'),false),x+.2,1.05,z);aCirc(A,x,z,1.5,1.1)}
 windowPanel(A,5,2.6,-9.97,2.4,0,Math.PI/2);windowPanel(A,5,2.6,9.97,2.4,0,-Math.PI/2);
 for(const [x,z] of [[-9,-7],[9,-7],[-9,7],[9,7]])plant(A,x,z,1.1);
 // pendant lamps over the counter
 for(let i=-1;i<=1;i++){add(A,mesh(new THREE.ConeGeometry(.35,.4,16,1,true),GOLD,false),i*3,3.9,-4.6);add(A,mesh(new THREE.SphereGeometry(.14,10,8),TM('#fff','#ffd98a',1.8),false),i*3,3.75,-4.6)}
 A.spots={counter:[0,-3.4],menu:[-3.6,-3.4]};A.door={x:37.8,z:0,out:[34.6,0,-Math.PI/2]}}

/* ================= LUMEN ACADEMY ================= */
{const A=newArea('academy',{});
 room(A,30,24,9,{floor:rep(checker('#a99ed2','#7e71b4',8),3,3),wall:'#a597d6',ceil:'#6f5fae',lights:[[-8,-4,'#cdb8ff',1],[8,-4,'#cdb8ff',1],[0,5,'#fff1d6',.8]]});
 // skylight dome glow
 const sk=add(A,mesh(new THREE.CircleGeometry(4.5,40),TM('#9fc0ff','#5a72d0',.55),false),0,8.98,-2);sk.rotation.x=Math.PI/2;
 const skr=add(A,mesh(new THREE.TorusGeometry(4.6,.14,8,48),GOLD,false),0,8.9,-2);skr.rotation.x=Math.PI/2;
 for(const x of [-10,-5,5,10])for(const z of [-8,0,7]){add(A,mesh(new THREE.CylinderGeometry(.42,.48,9,14),MARBLE,true,true),x,4.5,z);aCirc(A,x,z,.55,9)}
 // reception desk (curved)
 const desk=add(A,mesh(new THREE.CylinderGeometry(3,3,1.1,30,1,true,-Math.PI*.75,Math.PI*1.5),SM('#7a5cff',{emissive:'#3a2a90',emissiveIntensity:.4,side:THREE.DoubleSide}),true),0,.55,-8.5);desk.rotation.y=Math.PI;
 add(A,mesh(new THREE.TorusGeometry(3,.08,6,40,Math.PI*1.5),GOLD,false).rotateX(Math.PI/2).rotateZ(Math.PI*.25),0,1.12,-8.5);aCirc(A,0,-8.5,3.1,1.2);
 // library: tall shelves with books along the west wall
 const bookC=['#e76f51','#3ec6e0','#9b5de5','#e8c46a','#7be0a8','#ff9ad5','#5a6cff'];
 for(let s=0;s<4;s++){const z=-9+s*5.4;add(A,mesh(new THREE.BoxGeometry(1,6,4.2),SM('#5a3a6a'),true),-14.4,3,z);aBox(A,-15,-13.8,z-2.1,z+2.1,6);
  for(let r=0;r<5;r++)for(let k=0;k<12;k++){const h=.5+Math.random()*.3;add(A,mesh(new THREE.BoxGeometry(.3,h,.16+Math.random()*.08),SM(pick(bookC)),false),-13.85,.5+r*1.15+h/2,z-1.85+k*.33)}}
 // lecture corner: benches facing a glowing board
 const bd=canvasTex(512,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'#1a1450');g.addColorStop(1,'#3a2a90');x.fillStyle=g;x.fillRect(0,0,w,h);x.strokeStyle='#9fe6ff';x.lineWidth=3;
  for(let i=0;i<5;i++){x.beginPath();x.arc(256,128,30+i*18,0,7);x.stroke()}x.fillStyle='#e8c46a';for(let i=0;i<5;i++){const a=i/5*6.28;x.beginPath();x.arc(256+Math.cos(a)*100,128+Math.sin(a)*100,12,0,7);x.fill()}});
 add(A,mesh(new THREE.PlaneGeometry(7,3.5),new THREE.MeshBasicMaterial({map:bd}),false),9,3.4,-11.97);
 for(let r=0;r<3;r++){add(A,mesh(new THREE.BoxGeometry(6,.45,.8),SM('#a77a5a'),true,true),9,.45,-7+r*2.2);aBox(A,6,12,-7.4+r*2.2,-6.6+r*2.2,.9)}
 // floating books (animated in the loop)
 A.float=[];for(let i=0;i<9;i++){const b=add(A,mesh(new THREE.BoxGeometry(.5,.08,.36),TM(pick(bookC),'#ffffff',.25),false),(Math.random()-.5)*14,3.5+Math.random()*3,-4+Math.random()*8);A.float.push({m:b,y:b.position.y,p:Math.random()*6})}
 windowPanel(A,6,4,14.97,4.5,0,-Math.PI/2);
 for(const [x,z] of [[-12,10],[12,10]])plant(A,x,z,1.3);
 A.spots={desk:[0,-5.2],library:[-12,-1],lecture:[9,-1.2]};A.door={x:0,z:-38.95,out:[0,-35.4,0]}}

/* ================= ATELIER VESPER ================= */
{const A=newArea('atelier',{});
 room(A,20,16,6,{floor:rep(checker('#c99bb8','#a77a99',6),3,3),wall:'#d6a2c4',ceil:'#9b6a8e',lights:[[-5,-2,'#ffc8ee',1.1],[5,-2,'#ffc8ee',1.1],[0,4,'#fff1d6',.8]]});
 // runway with light strips
 add(A,mesh(new THREE.BoxGeometry(3,.12,9),SM('#ffffff',{roughness:.2}),false,true),0,.06,-1.5);
 for(const s of[-1,1])add(A,mesh(new THREE.BoxGeometry(.08,.05,9),TM('#fff','#ff9ad5',2),false),1.5*s,.14,-1.5);
 // clothing racks with garments
 for(const [x,z] of [[-7.5,-5],[-7.5,1],[7.5,-5],[7.5,1]]){add(A,mesh(new THREE.CylinderGeometry(.04,.04,3.4,6),GOLD,false).rotateX(Math.PI/2),x,2,z);
  for(const s of[-1,1])add(A,mesh(new THREE.CylinderGeometry(.04,.04,2,6),GOLD,false),x,1,z+1.7*s);
  for(let k=0;k<8;k++)add(A,mesh(new THREE.BoxGeometry(.5,1.1,.12),SM(pick(['#9b5de5','#ff9ad5','#3ec6e0','#e8c46a','#1b1420','#fff','#e76f51'])),true),x,1.35,z-1.4+k*.4);aBox(A,x-.4,x+.4,z-1.8,z+1.8,2.2)}
 // mirrors
 for(const x of[-9.95,9.95]){const m=add(A,mesh(new THREE.PlaneGeometry(2.4,3.6),new THREE.MeshStandardMaterial({color:'#dfe8ff',metalness:.9,roughness:.05,emissive:'#6a7cff',emissiveIntensity:.15}),false),x,2,5);m.rotation.y=x<0?Math.PI/2:-Math.PI/2}
 // counter
 add(A,mesh(new THREE.BoxGeometry(5,1.1,1),SM('#ffffff',{roughness:.25}),true),0,.55,-6.6);add(A,mesh(new THREE.BoxGeometry(5.2,.08,1.15),GOLD,false),0,1.13,-6.6);aBox(A,-2.6,2.6,-7.2,-6,1.2);
 // display models wearing collection outfits (built once characters are loaded, see buildAtelierModels)
 A.models=[[-3.5,-3.5,'royal','Feminine'],[3.5,-3.5,'formal','Masculine'],[-3.5,3,'luxe','Feminine'],[3.5,3,'celest','Feminine']];
 for(const [x,z] of A.models){add(A,mesh(new THREE.CylinderGeometry(.6,.7,.25,20),GOLD,true,true),x,.12,z);aCirc(A,x,z,.75,2)}
 windowPanel(A,5,3,0,3.2,-7.97,0);
 for(const [x,z] of [[-9,-7],[9,-7]])plant(A,x,z,1.2);
 A.spots={counter:[0,-5.2],mirror:[-8.6,5]};A.door={x:-37.85,z:0,out:[-34.6,0,Math.PI/2]}}
function buildAtelierModels(){const A=AREAS.atelier;for(const [x,z,o,fr] of A.models){
 const ch=makeChar({frame:fr,species:'Human',body:fr==='Masculine'?'Athletic':'Slim',skin:'#efe9f6',hair:fr==='Masculine'?'Buzz cut':'Soft bob',hairColor:'#f4f0ff',eyes:'#8a8aa8',outfit:o,acc:'None',makeup:'None',anim:'Confident',face:'Classic',features:'Natural'});
 ch.position.set(x,.25,z);ch.rotation.y=z<0?0:Math.PI;animChar(ch,0,.4);A.g.add(ch)}}

/* ================= YOUR ROOM, HALCYON RESIDENCES ================= */
{const A=newArea('home',{});
 room(A,12,10,3.6,{floor:rep(plank('#a88fc4','#9780b6',6),2,2),wall:'#a9a3d8',ceil:'#7d77b4',lights:[[-2,0,'#ffe6c4',.9],[3,1,'#d9cfff',.6]]});
 A.win=windowPanel(A,6,2.2,0,1.9,-4.97,0);
 // bed
 add(A,mesh(new THREE.BoxGeometry(2.2,.5,3),SM('#6a5aa8'),true,true),-3.6,.25,-2.8);add(A,mesh(new THREE.BoxGeometry(2.1,.22,2.9),SM('#f4f0ff'),true),-3.6,.6,-2.8);
 add(A,mesh(new THREE.BoxGeometry(2.1,.12,1.6),SM('#9b5de5'),true),-3.6,.75,-2.1);add(A,mesh(new THREE.BoxGeometry(1.4,.2,.5),SM('#fff'),true),-3.6,.8,-3.95);
 add(A,mesh(new THREE.BoxGeometry(2.4,1.2,.12),SM('#4a3a7a'),true),-3.6,.9,-4.3);aBox(A,-4.8,-2.4,-4.4,-1.2,.9);
 // desk with lamp
 add(A,mesh(new THREE.BoxGeometry(1.8,.08,.8),SM('#e8dcff'),true),2,1,-4.4);for(const s of[-1,1])add(A,mesh(new THREE.BoxGeometry(.06,1,.7),SM('#e8dcff'),true),2+.85*s,.5,-4.4);
 add(A,mesh(new THREE.SphereGeometry(.16,10,8),TM('#fff','#ffd98a',1.6),false),2.6,1.35,-4.5);chair(A,2,-3.4,Math.PI,'#9b8cff');aBox(A,1.1,2.9,-4.9,-3.9,1.1);
 // wardrobe
 add(A,mesh(new THREE.BoxGeometry(1.8,3,.9),SM('#ffffff',{roughness:.3}),true,true),5.4,1.5,-1.5);add(A,mesh(new THREE.BoxGeometry(.04,2.6,.02),GOLD,false),5.4,1.5,-1.04);aBox(A,4.5,6,-1.95,-1.05,3);
 // kitchenette
 add(A,mesh(new THREE.BoxGeometry(.9,1,3),SM('#c9b8ff'),true,true),5.5,.5,2.4);add(A,mesh(new THREE.BoxGeometry(.95,.06,3.05),MARBLE,false),5.5,1.03,2.4);aBox(A,5.05,6,.9,3.9,1.1);
 // rug and plant
 const rug=add(A,mesh(new THREE.CircleGeometry(1.6,32),new THREE.MeshLambertMaterial({color:'#ffb6e1'}),false,true),-.5,.01,.6);rug.rotation.x=-Math.PI/2;plant(A,-5.3,3.8,.9);
 A.spots={bed:[-2,-2.2],wardrobe:[4.1,-1.4],kitchen:[4.2,2.4]};A.door={x:-34,z:28.95,out:[-34,25.6,Math.PI]}}

/* ================= OUTDOOR REGION HELPERS ================= */
function island(A,R,top,side,under,tex){A.kind='out';A.R=R;A.mapR=R+4;
 A.clamp=p=>{const r=Math.hypot(p.x,p.z);if(r>R-2){p.x*=(R-2)/r;p.z*=(R-2)/r}};
 add(A,mesh(new THREE.CylinderGeometry(R,R*.9,4,72),SM(side,{roughness:.8}),false,true),0,-2.01,0);
 const tp=add(A,mesh(new THREE.CircleGeometry(R,72),new THREE.MeshLambertMaterial({color:tex?'#e6e6e6':top,map:tex}),false,true),0,0,0);tp.rotation.x=-Math.PI/2;
 if(tex&&tex.userData.height){const s=tex.userData.kind==='sand',n=tex.repeat.x;reliefFloor(tp,reliefTex(tex.userData.height,s?5:3.2,n,n),n/(2*R),s?.07:.1)}
 const u=add(A,mesh(crag(new THREE.ConeGeometry(R*.9,R*.7,90,20,true),6,R),SM(under,{side:THREE.DoubleSide,roughness:.9}),false),0,-4-R*.35,0);u.rotation.x=Math.PI;
 const rail=add(A,mesh(new THREE.TorusGeometry(R-.5,.06,6,140),GOLD,false),0,1.1,0);rail.rotation.x=Math.PI/2;
 for(let i=0;i<48;i++){const a=i/48*Math.PI*2;add(A,mesh(new THREE.CylinderGeometry(.05,.05,1.1,5),GOLD,false),Math.cos(a)*(R-.5),.55,Math.sin(a)*(R-.5))}}
function instanced(A,geo,mat,list,cast=true){const im=new THREE.InstancedMesh(geo,mat,list.length);const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),p=new THREE.Vector3();
 list.forEach((o,i)=>{p.set(o[0],o[1],o[2]);e.set(o[4]||0,o[5]||0,o[6]||0,'YXZ');q.setFromEuler(e);const k=o[3]||1;s.set(k*(o[7]||1),k*(o[8]||1),k*(o[9]||1));m.compose(p,q,s);im.setMatrixAt(i,m)});
 im.castShadow=cast;im.receiveShadow=false;A.g.add(im);if(cast&&mat.map===leafMap&&leafMap){im.castShadow=false;instanced(A,new THREE.IcosahedronGeometry(geo.boundingSphere?geo.boundingSphere.radius*.8:1.5,0),SHADE(),list)}return im}
function dock(A,x,z,ry){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;A.g.add(g);
 g.add(mesh(new THREE.BoxGeometry(5,.3,9),SM('#b98a5a'),true,true).translateY(-.1).translateZ(4));
 for(const s of[-1,1])for(let k=0;k<4;k++)g.add(mesh(new THREE.CylinderGeometry(.12,.12,1.6,6),GOLD,false).translateX(2.4*s).translateZ(1+k*2.6).translateY(.4));
 const ferry=new THREE.Group();ferry.add(mesh(new THREE.CapsuleGeometry(1.4,5,6,14),SM('#2a2a66',{metalness:.5,roughness:.3}),true).rotateZ(Math.PI/2).rotateY(Math.PI/2));
 ferry.add(mesh(new THREE.BoxGeometry(2.6,.3,6),TM('#ffffff','#9fe6ff',1.2),false).translateY(.9));ferry.add(mesh(new THREE.BoxGeometry(2,1.2,2.4),new THREE.MeshStandardMaterial({color:'#bfeaff',transparent:true,opacity:.6,emissive:'#5fd0ff',emissiveIntensity:.4}),false).translateY(1.6));
 ferry.position.set(0,-.6,11);g.add(ferry);A.ferry=ferry;
 const s=labelSprite(t('loc.dock'),t('loc.dock.sub'));s.position.set(0,5.5,2);s.scale.set(6,1.5,1);s.userData.k='dock';g.add(s);SIGNS.push(s)}
function regionSign(A,k,x,y,z){const s=labelSprite(t('loc.'+k),t('loc.'+k+'.sub'));s.position.set(x,y,z);s.scale.set(6,1.5,1);s.userData.k=k;A.g.add(s);SIGNS.push(s)}
function cottage(A,x,z,ry,wall,roof,w=5,d=4.4){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;A.g.add(g);
 g.add(mesh(new THREE.BoxGeometry(w,3,d),SM(wall),true,true).translateY(1.5));const r=mesh(new THREE.ConeGeometry(Math.hypot(w,d)/2+.3,2.4,4),TM(roof),true);r.rotation.y=Math.PI/4;r.position.y=4.2;g.add(r);
 g.add(mesh(new THREE.PlaneGeometry(1.1,2),TM('#fff4cf','#ffd98a',.9),false).translateZ(d/2+.01).translateY(1));
 for(const s of[-1,1])g.add(mesh(new THREE.PlaneGeometry(.9,.8),TM('#fff1b0','#ffd98a',.7),false).translateZ(d/2+.01).translateY(1.8).translateX(s*w*.3));
 const c=Math.cos(ry),sn=Math.sin(ry),hw=Math.abs(c)*w/2+Math.abs(sn)*d/2,hd=Math.abs(sn)*w/2+Math.abs(c)*d/2;aBox(A,x-hw,x+hw,z-hd,z+hd,5.5)}

/* ================= THE VERDANT REACHES ================= */
{const A=newArea('verdant',{});
 island(A,90,'#7fd88f','#8a6a4a','#5a7a4a',rep(groundTex('#5c9a4e',['#4c8a42','#83b85e','#e8c86a','#e07ab8'],2600),34,34));
 seed=301;
 // river with a bridge, and a waterfall off the edge
 const riv=new THREE.CatmullRomCurve3([[-20,-88],[-14,-50],[-24,-20],[-8,5],[-14,35],[-4,60],[-6,89]].map(([x,z])=>new THREE.Vector3(x,.03,z)));
 const pts=riv.getSpacedPoints(80),rv=[],ri=[];pts.forEach((p,i)=>{const n=pts[Math.min(i+1,pts.length-1)].clone().sub(pts[Math.max(i-1,0)]).normalize();const sx=-n.z*3.2,sz=n.x*3.2;rv.push(p.x+sx,.04,p.z+sz,p.x-sx,.04,p.z-sz);if(i)ri.push((i-1)*2,(i-1)*2+1,i*2,(i-1)*2+1,i*2+1,i*2)});
 const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(rv,3));rg.setIndex(ri);rg.computeVertexNormals();
 const waterM=new THREE.MeshStandardMaterial({color:'#3a9ed8',emissive:'#1a5a8c',emissiveIntensity:.15,roughness:.15,metalness:.1,transparent:true,opacity:.88,side:THREE.DoubleSide});A.water=waterM;
 A.g.add(mesh(rg,waterM,false,true));
 const fall=add(A,mesh(new THREE.CylinderGeometry(2.6,4,40,12,1,true),new THREE.MeshBasicMaterial({color:'#cdefff',transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide}),false),-6,-20,90.5);
 // keep walkers out of the river except on the bridge (z≈0)
 pts.forEach((p,i)=>{if(i%2)return;if(Math.abs(p.z-4)<5)return;aCirc(A,p.x,p.z,2.6,.3)});
 const br=add(A,mesh(new THREE.BoxGeometry(9,.35,4),SM('#b98a5a'),true,true),-9,.35,4);br.rotation.y=.35;
 for(const s of[-1,1])for(let k=-2;k<=2;k++)add(A,mesh(new THREE.CylinderGeometry(.08,.08,1.2,5),GOLD,false),-9+k*2*Math.cos(.35)+s*1.8*Math.sin(.35),.9,4-k*2*Math.sin(.35)+s*1.8*Math.cos(.35));
 // village of cottages
 const VC=[[20,14,.2,'#fff4e0','#e76f51'],[30,24,-.4,'#fbe9d2','#7a5cff'],[16,30,.9,'#fff','#3ea87a'],[34,6,-1.2,'#ffeede','#e8a04a'],[42,18,-.9,'#f4f0ff','#e76f51']];
 for(const [x,z,r,w,ro] of VC)cottage(A,x,z,r,w,ro);
 // well in the village square
 add(A,mesh(new THREE.CylinderGeometry(1.2,1.3,1,16),MARBLE,true,true),26,.5,15);add(A,mesh(new THREE.TorusGeometry(1.2,.1,6,24),GOLD,false).rotateX(Math.PI/2),26,1,15);aCirc(A,26,15,1.4,1.2);
 // fields with crop rows
 const crops=[];for(let f=0;f<3;f++){const fx=18+f*13,fz=-28;for(let r=0;r<7;r++)for(let k=0;k<10;k++)crops.push([fx-5+k*1.1,.35,fz-4+r*1.3,1])}
 const soil=add(A,mesh(new THREE.PlaneGeometry(40,10),new THREE.MeshLambertMaterial({color:'#8a6a4a'}),false,true),31,.02,-27.5);soil.rotation.x=-Math.PI/2;
 instanced(A,new THREE.ConeGeometry(.28,.8,5),TM('#9fe07a'),crops,false);
 const wheat=[];for(let r=0;r<8;r++)for(let k=0;k<22;k++)wheat.push([12+k*1,.5,-44+r*.9,1]);instanced(A,new THREE.CylinderGeometry(.06,.04,1,4),TM('#f2d27a','#a07a20',.15),wheat,false);
 // windmill
 add(A,mesh(new THREE.CylinderGeometry(1.6,2.4,10,10),SM('#fff4e0'),true,true),48,5,-40);add(A,mesh(new THREE.ConeGeometry(2.1,2.4,10),TM('#e76f51'),true),48,11.2,-40);aCirc(A,48,-40,2.5,11);
 const blades=new THREE.Group();blades.position.set(48,8.5,-37.4);for(let i=0;i<4;i++){const b=mesh(new THREE.BoxGeometry(.6,7,.12),SM('#f4f0ff'),true);b.position.y=3.5;const h=new THREE.Group();h.rotation.z=i*Math.PI/2;h.add(b);blades.add(h)}A.g.add(blades);A.blades=blades;
 // the Elder Bloom: a giant glowing tree, the region's landmark
 const eb=new THREE.Group();eb.position.set(-40,0,-30);A.g.add(eb);
 eb.add(mesh(new THREE.CylinderGeometry(1.6,2.8,14,12),BARK('#7a5a62'),true).translateY(7));
 const bloomM=LEAF('#ffb8e2','#ff7ac8',.3);NIGHT_MATS.push({m:bloomM,d:.1,n:.45});
 for(let i=0;i<9;i++){const a=i/9*6.28;const c=mesh(leafGeo(4.6,30),bloomM,true);c.scale.setScalar(.85+rnd()*.4);c.position.set(Math.cos(a)*4.5,14+rnd()*3,Math.sin(a)*4.5);eb.add(c)}
 eb.add(mesh(leafGeo(5.6,40),bloomM,true).translateY(18));aCirc(A,-40,-30,3,14);
 const pp=[];for(let i=0;i<120;i++)pp.push((rnd()-.5)*20,1+rnd()*16,(rnd()-.5)*20);const pgeo=new THREE.BufferGeometry();pgeo.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));
 A.petals=new THREE.Points(pgeo,new THREE.PointsMaterial({color:'#ffd1ec',size:.28,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending}));eb.add(A.petals);
 // greenhouse
 add(A,mesh(new THREE.SphereGeometry(7,24,12,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:'#dff8ff',transparent:true,opacity:.35,roughness:.05,metalness:.2,emissive:'#7fe0c0',emissiveIntensity:.15,side:THREE.DoubleSide}),false),-30,0,30);
 add(A,mesh(new THREE.TorusGeometry(7,.12,6,48),GOLD,false).rotateX(Math.PI/2),-30,.1,30);for(let i=0;i<8;i++)plant(A,-30+Math.cos(i)*4,30+Math.sin(i)*4,1.1);aCirc(A,-30,30,7.2,7);
 // forest: instanced trunks and canopies, kept clear of paths and buildings
 const tr=[],cn=[],clear=(x,z)=>Math.hypot(x+40,z+30)<10||Math.hypot(x-28,z-17)<20||Math.hypot(x-30,z+30)<20||Math.hypot(x+30,z-30)<10||Math.hypot(x,z-78)<10||Math.abs(x-48)<5&&Math.abs(z+40)<5||Math.abs(x+9)<10&&Math.abs(z-4)<8;
 for(let i=0;i<150;i++){const a=rnd()*6.28,r=14+rnd()*72,x=Math.cos(a)*r,z=Math.sin(a)*r;if(clear(x,z)||pts.some(p=>Math.hypot(p.x-x,p.z-z)<4.5))continue;const s=.8+rnd()*.9;
  tr.push([x,1.6*s,z,s]);cn.push([x,(3.8+rnd()*.8)*s,z,s*(1.6+rnd()*.6)]);aCirc(A,x,z,.5*s,6*s)}
 instanced(A,new THREE.CylinderGeometry(.24,.42,3.2,8),BARK('#8a6c60'),tr);instanced(A,leafGeo(1.6),LEAF('#4f9f58'),cn.filter((_,i)=>i%3===0));
 instanced(A,leafGeo(1.6),LEAF('#7fbf62'),cn.filter((_,i)=>i%3===1));instanced(A,leafGeo(1.6),LEAF('#f7a8d2','#ff8ccc',.08),cn.filter((_,i)=>i%3===2));
 // flowers
 const fl=[];for(let i=0;i<400;i++){const a=rnd()*6.28,r=8+rnd()*80,x=Math.cos(a)*r,z=Math.sin(a)*r;if(!clear(x,z))fl.push([x,.12,z,.7+rnd()*.6])}
 instanced(A,new THREE.SphereGeometry(.14,6,4),TM('#ffe08a','#ffd040',.4),fl.filter((_,i)=>i%2),false);instanced(A,new THREE.SphereGeometry(.14,6,4),TM('#ff9ad5','#ff70c0',.4),fl.filter((_,i)=>!(i%2)),false);
 // path from the dock to the village
 for(let i=0;i<14;i++){const p=add(A,mesh(new THREE.CircleGeometry(1.1,10),new THREE.MeshLambertMaterial({color:'#d9c9a8'}),false,true),Math.sin(i*.5)*3+i*1.4,.025,74-i*4.4);p.rotation.x=-Math.PI/2}
 dock(A,0,80,0);
 regionSign(A,'elder',-40,23,-30);regionSign(A,'village',26,7.5,10);regionSign(A,'windmill',48,15.5,-40);regionSign(A,'greenhouse',-30,9,30);
 A.spots={dock:[0,76.5],elder:[-36,-26],village:[26,11.5],windmill:[48,-36.5],greenhouse:[-30,22.4],fields:[30,-21.5]};A.arrive=[0,74,Math.PI];
 A.citizens={n:6,area:()=>{const a=Math.random()*6.28,r=8+Math.random()*30;return [26+Math.cos(a)*r*.6,10+Math.sin(a)*r*.6]},outfits:['ranger','casual','sport','winter']}}

/* ================= THE AZURE COAST ================= */
{const A=newArea('azure',{});
 island(A,90,'#f4e2b8','#c9a77a','#7a8ab8',rep(groundTex('#dcc496',['#cdb283','#ead7ad','#c4a877'],2200,'sand'),30,30));
 seed=402;
 // lagoon: shimmering water you cannot walk into
 const lag=add(A,mesh(new THREE.CircleGeometry(36,64),new THREE.MeshStandardMaterial({color:'#25a9c2',emissive:'#0f6a80',emissiveIntensity:.15,roughness:.08,metalness:.2,transparent:true,opacity:.9}),false,true),0,.05,22);lag.rotation.x=-Math.PI/2;A.water=lag.material;
 const shore=add(A,mesh(new THREE.RingGeometry(36,39,64),new THREE.MeshBasicMaterial({color:'#e9fbff',transparent:true,opacity:.6}),false),0,.06,22);shore.rotation.x=-Math.PI/2;A.foam=shore;
 aCirc(A,0,22,35.2,.4);
 // boardwalk with beach huts and the beach bar
 const bw=add(A,mesh(new THREE.BoxGeometry(70,.25,6),SM('#c9955a'),false,true),0,.12,-20);
 const hutC=['#ff8a7a','#3ec6e0','#ffd76a','#9b5de5','#7be0a8'];
 for(let i=0;i<5;i++){const x=-28+i*11;if(i===2)continue;const g=new THREE.Group();g.position.set(x,0,-27);A.g.add(g);g.add(mesh(new THREE.BoxGeometry(5,3,4),SM('#fff'),true,true).translateY(1.5));
  const aw=mesh(new THREE.BoxGeometry(5.4,.15,1.6),TM(hutC[i]),true);aw.position.set(0,2.9,2.6);aw.rotation.x=.25;g.add(aw);g.add(mesh(new THREE.ConeGeometry(3.8,1.6,4),TM(hutC[i]),true).rotateY(Math.PI/4).translateY(3.8));aBox(A,x-2.6,x+2.6,-29.2,-24.8,4)}
 // beach bar (centre)
 {const g=new THREE.Group();g.position.set(0,0,-28);A.g.add(g);g.add(mesh(new THREE.BoxGeometry(9,1.2,2),SM('#8a5a3a'),true,true).translateY(.6).translateZ(2));
  for(const s of[-1,1])g.add(mesh(new THREE.CylinderGeometry(.15,.15,4,6),SM('#c9955a'),true).translateX(4.2*s).translateY(2).translateZ(2.6));
  const roof=mesh(new THREE.ConeGeometry(6.5,2.4,6),TM('#f2d27a'),true);roof.position.y=4.8;roof.position.z=1;g.add(roof);
  g.add(mesh(new THREE.BoxGeometry(8,2.6,.4),SM('#fff3e0'),true).translateY(1.3).translateZ(-.6));
  for(let i=0;i<6;i++)g.add(mesh(new THREE.CylinderGeometry(.08,.08,.3,8),SM(pick(hutC)),false).translateX(-3+i*1.2).translateY(1.35).translateZ(2.2));
  aBox(A,-4.6,4.6,-29,-25,1.3)}
 regionSign(A,'beachbar',0,7.4,-25);
 // palms
 const trunks=[],leaves=[];for(let i=0;i<38;i++){const a=rnd()*6.28,r=40+rnd()*44,x=Math.cos(a)*r,z=22+Math.sin(a)*r*.9;if(Math.hypot(x,z)>84||z<-16&&z>-34||Math.hypot(x-70,z+10)<9||Math.hypot(x+82,z)<10)continue;
  const lean=(rnd()-.5)*.4;trunks.push([x,2.6,z,1,lean,0,lean*.6]);for(let k=0;k<9;k++)leaves.push([x+lean*3*.3,5.15,z+lean*2.6,.85+(k%3)*.1,.72+(k%3)*.22,k*.698,0]);aCirc(A,x,z,.45,6)}
 instanced(A,new THREE.CylinderGeometry(.17,.34,5.4,9),BARK('#b08e6c'),trunks);
 instanced(A,frondGeo(),Object.assign(LEAF('#6fae4c',null,0,frondTex()),{alphaTest:.22}),leaves);
 // umbrellas and loungers on the sand
 for(let i=0;i<9;i++){const a=-2.2+i*.55,x=Math.sin(a)*41,z=22+Math.cos(a)*41;if(z<8)continue;
  add(A,mesh(new THREE.CylinderGeometry(.05,.05,2.6,5),SM('#fff'),false),x,1.3,z);add(A,mesh(new THREE.ConeGeometry(1.6,.6,10),TM(hutC[i%5]),true),x,2.6,z);
  const l=add(A,mesh(new THREE.BoxGeometry(.8,.2,2),SM('#ffffff'),true),x+1.4,.3,z);l.rotation.y=a}
 // lighthouse on the east point
 const lh=new THREE.Group();lh.position.set(70,0,-10);A.g.add(lh);
 for(let i=0;i<6;i++)lh.add(mesh(new THREE.CylinderGeometry(2.4-i*.18,2.5-i*.18,3,16),SM(i%2?'#e76f51':'#ffffff'),true,true).translateY(1.5+i*3));
 lh.add(mesh(new THREE.CylinderGeometry(1.4,1.4,1.8,12),new THREE.MeshStandardMaterial({color:'#fff8d0',emissive:'#ffd76a',emissiveIntensity:1.4}),false).translateY(19));
 lh.add(mesh(new THREE.ConeGeometry(1.7,1.6,12),TM('#e76f51'),true).translateY(20.7));
 const beam=mesh(new THREE.ConeGeometry(3,26,16,1,true),new THREE.MeshBasicMaterial({color:'#fff3b0',transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}),false);beam.rotation.z=Math.PI/2;beam.position.set(13,0,0);
 const bh=new THREE.Group();bh.position.y=19;bh.add(beam);lh.add(bh);A.beam=bh;aCirc(A,70,-10,2.8,21);
 regionSign(A,'lighthouse',70,25,-10);
 // coral cove: glowing coral by the water
 for(let i=0;i<14;i++){const a=Math.PI*.15+i*.07,x=Math.cos(a)*38,z=22+Math.sin(a)*38;const c=add(A,mesh(new THREE.IcosahedronGeometry(.5+rnd()*.5,0),TM(pick(['#ff8ac0','#ffb070','#9fe6ff']),'#ff70b0',.6),true),x,.4,z);c.scale.y=1.6}
 regionSign(A,'cove',30,5,48);
 dock(A,-82,0,-Math.PI/2);
 A.spots={dock:[-78.5,0],beachbar:[0,-23],lighthouse:[66.5,-8],lagoon:[0,-15.5],cove:[33,44]};A.arrive=[-76,0,Math.PI/2];
 A.citizens={n:7,area:()=>{const a=Math.random()*6.28,r=40+Math.random()*12;return [Math.cos(a)*r,22+Math.sin(a)*r*.9]},outfits:['beach','sport','casual','street']}}

/* ---------- The Crown's Skybridge to the Prism Quarter (east edge, behind Café Aurora) ---------- */
{const A=AREAS.crown;const bm=new THREE.MeshStandardMaterial({color:'#e8e2ff',metalness:.4,roughness:.25,emissive:'#b48cff',emissiveIntensity:.25});
 add(A,mesh(new THREE.BoxGeometry(180,.6,7),bm,false,true),158,-.3,0);
 for(const z of[-3.4,3.4])add(A,mesh(new THREE.BoxGeometry(180,.12,.12),GOLD,false),158,1.1,z);
 const arch=add(A,mesh(new THREE.TorusGeometry(4.2,.3,8,32,Math.PI),GOLD,false),68,0,0);arch.rotation.y=Math.PI/2;
 const sg=labelSprite(t('loc.bridge'),t('loc.bridge.sub'));sg.position.set(67,6.5,0);sg.scale.set(6,1.5,1);sg.userData.k='bridge';A.g.add(sg);SIGNS.push(sg);
 const far=new THREE.Group();far.position.set(300,-6,0);for(let i=0;i<9;i++)far.add(mesh(new THREE.BoxGeometry(8,30+Math.random()*50,8),TM('#b9c6ff','#7a8cff',.3),false).translateX((Math.random()-.5)*60).translateZ((Math.random()-.5)*60).translateY(20));A.g.add(far)}

/* ================= THE PRISM QUARTER ================= */
/* A second city district, east of The Crown across the Skybridge: shops, a salon, a gym, a food
   court, lofts to move into and a courier depot whose deliveries send you running across both
   districts. Everything here is reached on foot, so the city feels like one place. */
{const A=newArea('prism',{});
 island(A,100,'#5a4f86','#6a5aa8','#3a2f6a',rep(checker('#4c4278','#544a84',2),40,40));
 seed=517;
 const road=new THREE.MeshLambertMaterial({color:'#575068'}),walk=new THREE.MeshLambertMaterial({color:'#b3a8c0'});
 const flat=(w,d,m,x,z,y=.02)=>{const f=add(A,mesh(new THREE.PlaneGeometry(w,d),m,false,true),x,y,z);f.rotation.x=-Math.PI/2;return f};
 flat(190,12,road,0,0);flat(12,150,road,0,0,.021);
 for(const z of[-7.5,7.5])flat(190,3,walk,0,z,.03);for(const x of[-7.5,7.5])flat(3,150,walk,x,0,.031);
 // lane markings glow at night
 const laneM=TM('#ffe9a8','#ffd76a',.6);NIGHT_MATS.push({m:laneM,d:.3,n:1.4});
 for(let x=-90;x<=90;x+=8)if(Math.abs(x)>9)flat(3,.25,laneM,x,0,.035);
 // a tower: glass with lit windows, gold crown; blocks movement
 const TK=new Kit(A.g),FK=new Kit(A.g);
 function tower(x,z,w,d,h,col){TK.put(UNIT.box,towerM,x,h/2,z,w,h,d,col,0,[Math.max(1,Math.round(w/7)),Math.max(1,h/12),gr(),Math.floor(gr()*16)/16]);TK.put(UNIT.box,GOLD,x,h,z,w+.6,.6,d+.6);greeble(TK,x,z,w,d,h,0,false,false);aBox(A,x-w/2,x+w/2,z-d/2,z+d/2,h)}
 // a shop front: box, glowing door, awning and a sign; returns the spot in front of the door
 function shop(k,x,z,w,d,h,col,aw,face){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=face;A.g.add(g);
  g.add(mesh(new THREE.BoxGeometry(w,h,d),SM(col),true,true).translateY(h/2));
  g.add(mesh(new THREE.BoxGeometry(w*.8,2.2,.1),new THREE.MeshStandardMaterial({color:'#bfeaff',transparent:true,opacity:.55,emissive:'#7fd0ff',emissiveIntensity:.35}),false).translateY(2.2).translateZ(d/2+.02));
  g.add(mesh(new THREE.PlaneGeometry(2.2,3),TM('#fff4cf','#ffd98a',1.1),false).translateY(1.5).translateZ(d/2+.06));
  const a=mesh(new THREE.BoxGeometry(w*.9,.15,2),TM(aw),true);a.position.set(0,3.6,d/2+1);a.rotation.x=.18;g.add(a);
  const sg=labelSprite(t('loc.'+k),t('loc.'+k+'.sub'));sg.position.set(0,h+1.6,d/2);sg.scale.set(6,1.5,1);sg.userData.k=k;g.add(sg);SIGNS.push(sg);
  const c=Math.cos(face),sn=Math.sin(face),hw=Math.abs(c)*w/2+Math.abs(sn)*d/2,hd=Math.abs(sn)*w/2+Math.abs(c)*d/2;aBox(A,x-hw,x+hw,z-hd,z+hd,h);
  facade(FK,x,z+c*d/2,w,h,1,Math.sign(c),{gap:w*.41,step:3});for(const s of[-1,1])facade(FK,x+s*w/2,z,d,h,0,s,{win:[3]});
  for(let i=0;i<6;i++){const q=.6+gr()*.8;FK.put(UNIT.box,gbM,x+(gr()-.5)*w*.75,h+q*.35,z+(gr()-.5)*d*.6,q*1.5,q*.7,q,gp(PANEL))}
  return [x+sn*(d/2+2.2),z+c*(d/2+2.2)]}
 const sp={};
 // north side of the boulevard (doors face south, toward the road)
 sp.boutique=shop('boutique',-58,-17,14,9,7,'#f6e9ff','#ff8ac0',0);
 sp.salon=shop('salon',-30,-17,11,9,6,'#ffe9f4','#c98aff',0);
 sp.gym=shop('gym',30,-17,14,10,7,'#e6f4ff','#3ec6e0',0);
 // south side (doors face north)
 sp.depot=shop('depot',-58,17,14,9,6,'#fff3dc','#e8a04a',Math.PI);
 sp.lofts=shop('lofts',58,-17,12,10,9,'#ece8ff','#e8c46a',0);
 tower(58,-30,14,12,46,'#b9c6ff');// the lofts rise behind their lobby
 // food court: an open market roof with stalls and tables
 {const x=-24,z=22;add(A,mesh(new THREE.BoxGeometry(18,.3,12),TM('#e8c46a','#ffd76a',.2),true),x,5.2,z);
  for(const [dx,dz] of [[-8.6,-5.6],[8.6,-5.6],[-8.6,5.6],[8.6,5.6]]){add(A,mesh(new THREE.CylinderGeometry(.2,.2,5.2,8),GOLD,true),x+dx,2.6,z+dz);aCirc(A,x+dx,z+dz,.3,5)}
  const stallC=['#ff8a7a','#3ec6e0','#ffd76a','#9b5de5'];
  for(let i=0;i<4;i++){add(A,mesh(new THREE.BoxGeometry(3.4,1.1,1.4),SM(stallC[i]),true,true),x-6+i*4,.55,z+4.4);}aBox(A,x-8,x+8,z+3.6,z+5.2,1.2);
  for(let i=0;i<3;i++){add(A,mesh(new THREE.CylinderGeometry(.9,.9,.08,16),MARBLE,true),x-5+i*5,.95,z-1);add(A,mesh(new THREE.CylinderGeometry(.08,.08,.9,6),GOLD,false),x-5+i*5,.45,z-1);aCirc(A,x-5+i*5,z-1,.9,1)}
  const sg=labelSprite(t('loc.foodcourt'),t('loc.foodcourt.sub'));sg.position.set(x,7,z);sg.scale.set(6,1.5,1);sg.userData.k='foodcourt';A.g.add(sg);SIGNS.push(sg);sp.foodcourt=[x,z-4.2]}
 // the park: grass, a pond, trees and benches
 {const px=34,pz=34;const gr=flat(44,34,new THREE.MeshLambertMaterial({color:'#bdbdbd',map:rep(groundTex('#5c9a4e',['#4c8a42','#83b85e','#e07ab8'],900),6,6)}),px,pz,.025);
  const pond=add(A,mesh(new THREE.CircleGeometry(6,40),new THREE.MeshStandardMaterial({color:'#3ab0d8',emissive:'#1a6a90',emissiveIntensity:.2,roughness:.1,transparent:true,opacity:.9}),false,true),px+6,.05,pz+4);pond.rotation.x=-Math.PI/2;aCirc(A,px+6,pz+4,5.6,.4);A.water=pond.material;
  const tr=[],cn=[];for(let i=0;i<16;i++){const x=px-19+rnd()*38,z=pz-14+rnd()*28;if(Math.hypot(x-px-6,z-pz-4)<8||Math.abs(z-pz)<2)continue;tr.push([x,1.6,z,1]);cn.push([x,4,z,1.6+rnd()*.5]);aCirc(A,x,z,.5,6)}
  instanced(A,new THREE.CylinderGeometry(.24,.42,3.2,8),BARK('#8a6c60'),tr);instanced(A,leafGeo(1.6),LEAF('#f7a8d2','#ff8ccc',.08),cn);
  for(let i=0;i<4;i++){const b=add(A,mesh(new THREE.BoxGeometry(2.2,.15,.6),SM('#b98a5a'),true),px-12+i*7,.55,pz-6);aBox(A,px-13.1+i*7,px-10.9+i*7,pz-6.3,pz-5.7,.7)}
  const sg=labelSprite(t('loc.park'),t('loc.park.sub'));sg.position.set(px,5,pz-10);sg.scale.set(6,1.5,1);sg.userData.k='park';A.g.add(sg);SIGNS.push(sg);sp.park=[px-6,pz-6]}
 // the Prism: a holographic landmark in the central plaza
 {const pm=TM('#e9dcff','#b48cff',1.1);NIGHT_MATS.push({m:pm,d:.8,n:1.8});
  const pr=add(A,mesh(new THREE.OctahedronGeometry(2.6,0),pm,true),0,6,0);pr.scale.y=1.6;A.prism=pr;
  add(A,mesh(new THREE.CylinderGeometry(3.4,3.8,.8,32),MARBLE,true,true),0,.4,0);add(A,mesh(new THREE.TorusGeometry(3.6,.12,8,48),GOLD,false).rotateX(Math.PI/2),0,.82,0);aCirc(A,0,0,3.8,1);
  const sg=labelSprite(t('loc.prismplaza'),t('loc.prismplaza.sub'));sg.position.set(0,12,0);sg.scale.set(6,1.5,1);sg.userData.k='prismplaza';A.g.add(sg);SIGNS.push(sg);sp.prismplaza=[0,5.2]}
 // skyline: towers around the edge, kept off the roads
 const TC=['#c9b8ff','#9fb4ff','#ffc6ea','#bfe3ff','#d8ccff'];
 for(let i=0;i<22;i++){const a=i/22*Math.PI*2+.07,r=80+rnd()*10,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(z)<12||Math.abs(x)<12)continue;tower(x,z,8+rnd()*8,8+rnd()*8,24+rnd()*50,pick(TC))}
 for(const [x,z] of [[-82,-40],[82,40],[-40,-60],[40,60],[-88,30],[88,-30]])tower(x,z,9,9,30+rnd()*30,pick(TC));
 for(const m of TK.flush(true))if(m.material!==towerM){LOOK.extra.push(m);m.visible=LOOK.tier!=='low'}FK.flush(true);
 // street lamps
 const lampM=TM('#fff4cf','#ffd98a',1.2);NIGHT_MATS.push({m:lampM,d:.4,n:1.8});
 for(let x=-84;x<=84;x+=14){if(Math.abs(x)<10)continue;for(const z of[-10,10]){add(A,mesh(new THREE.CylinderGeometry(.07,.09,4,6),GOLD,false),x,2,z);add(A,mesh(new THREE.SphereGeometry(.3,10,8),lampM,false),x,4.1,z);aCirc(A,x,z,.2,4)}}
 // the Skybridge back to The Crown, on the west edge
 {const bm=new THREE.MeshStandardMaterial({color:'#e8e2ff',metalness:.4,roughness:.25,emissive:'#b48cff',emissiveIntensity:.25});
  add(A,mesh(new THREE.BoxGeometry(160,.6,7),bm,false,true),-178,-.3,0);
  for(const z of[-3.4,3.4])add(A,mesh(new THREE.BoxGeometry(160,.12,.12),GOLD,false),-178,1.1,z);
  const arch=add(A,mesh(new THREE.TorusGeometry(4.2,.3,8,32,Math.PI),GOLD,false),-97,0,0);arch.rotation.y=Math.PI/2;
  const sg=labelSprite(t('loc.p_bridge'),t('loc.p_bridge.sub'));sg.position.set(-96,6.5,0);sg.scale.set(6,1.5,1);sg.userData.k='p_bridge';A.g.add(sg);SIGNS.push(sg)}
 A.clamp=p=>{const r=Math.hypot(p.x,p.z);const lim=p.x<-90&&Math.abs(p.z)<3.2?99.5:98;if(r>lim){p.x*=lim/r;p.z*=lim/r}};
 sp.p_bridge=[-95.5,0];
 A.spots=sp;A.arrive=[-92,0,Math.PI/2];
 A.citizens={n:10,area:()=>{const x=(Math.random()-.5)*150,z=(Math.random()<.5?-1:1)*(8.5+Math.random()*1.5);return Math.random()<.35?[34+(Math.random()-.5)*30,34+(Math.random()-.5)*20]:[x,z]},outfits:['city','summer','layered','boho','studio','street','casual']}}

/* ---------- light in the air, and joining what stands still ---------- */
const roomBeam=shaftMat('#ffe0b4',.06),skyBeam=shaftMat('#d6d8ff',.07);
shaft(AREAS.academy.g,0,0,8.9,-2,4.9,4.1,skyBeam);
for(const [k,w,h,z] of [['cafe',9.7,3.3,0],['academy',14.7,6,0]])for(const s of k==='cafe'?[-1,1]:[1])for(const o of[-1.3,1.3])shaft(AREAS[k].g,s*w,0,h,z+o,1.7,1.05,roomBeam,-s*3.6,.5);
shaft(AREAS.home.g,0,0,2.7,-4.7,1.9,1.1,skyBeam,0,3);shaft(AREAS.atelier.g,0,0,4.4,-7.6,2.1,1.4,skyBeam,0,4);
for(const [x,z] of [[-36,-24],[-46,-22],[-14,22],[14,-8],[-20,52],[8,48]])shaft(AREAS.verdant.g,x,0,8.5,z,2.2,1.4,beamM,3,2.2);
for(const k of ['cafe','academy','atelier','home','verdant','azure','prism']){const A=AREAS[k];batch(A.g,[...(A.float||[]).map(f=>f.m),A.blades,A.ferry,A.prism,A.beam,A.win,A.foam])}

/* ---------- distant views: other islands seen from where you are ---------- */
function farIsland(top,x,z,s,extra){const g=new THREE.Group();g.position.set(x,-20,z);g.scale.setScalar(s);
 g.add(mesh(new THREE.CylinderGeometry(30,26,4,24),TM(top),false));g.add(mesh(new THREE.ConeGeometry(26,30,16),TM('#7a6aa8'),false).rotateX(Math.PI).translateY(17));if(extra)extra(g);scene.add(g);return g}
const VISTA={
 verdant:farIsland('#7fd88f',-330,-240,1.4,g=>{for(let i=0;i<14;i++)g.add(mesh(leafGeo(4.4,14),i%3?farLeaf:farBloom,false).translateX((Math.random()-.5)*44).translateZ((Math.random()-.5)*44).translateY(5))}),
 azure:farIsland('#f4e2b8',320,-300,1.4,g=>{g.add(mesh(new THREE.CircleGeometry(12,24),TM('#3fd2e0','#1a8aa8',.4),false).rotateX(-Math.PI/2).translateY(2.1));g.add(mesh(new THREE.CylinderGeometry(1.5,2,16,8),TM('#ffffff'),false).translateX(20).translateY(10))}),
 crown:farIsland('#d9d2ee',0,-380,1.6,g=>{for(let i=0;i<10;i++)g.add(mesh(new THREE.BoxGeometry(4,20+Math.random()*40,4),TM('#9fb4ff','#7a8cff',.3),false).translateX((Math.random()-.5)*40).translateZ((Math.random()-.5)*40).translateY(15))}),
 ash:farIsland('#a85a4a',360,180,1.2,g=>{g.add(mesh(new THREE.ConeGeometry(14,26,10),TM('#5a3a3a','#ff6a3a',.3),false).translateY(14))}),
 celestial:farIsland('#cfc4ff',-300,260,1.1,g=>{g.add(mesh(new THREE.OctahedronGeometry(10,0),TM('#e9dcff','#b48cff',1.2),false).translateY(26))})};
const VISTA_SHOW={crown:['verdant','azure','ash','celestial'],verdant:['crown','azure','celestial'],azure:['crown','verdant','ash'],prism:['verdant','azure','ash']};

/* ---------- switching areas ---------- */
function setArea(id){AREA=AREAS[id]||AREAS.crown;
 for(const k in AREAS)AREAS[k].g.visible=k===AREA.id;
 COLL.length=0;COLL.push(...AREA.coll);CIRC.length=0;CIRC.push(...AREA.circ);
 const out=AREA.kind==='out';clouds.visible=clouds2.visible=out;stars.visible=moon.visible=out;
 for(const p of PODS)p.g.visible=AREA.id==='crown';
 const show=VISTA_SHOW[AREA.id]||[];for(const k in VISTA)VISTA[k].visible=show.includes(k);
 scene.fog.near=out?120:30;scene.fog.far=out?520:140}
// lighting inside: the sun can't reach, so ambient light is raised instead (called after applyTime)
function areaLight(){if(AREA.kind==='in'){setEnv(renderer,scene,'room');hemi.intensity=.62;sun.intensity=.05;if(bloom)bloom.strength=.12}}
function animateArea(dt,T){const A=AREA;if(A.float)for(const f of A.float){f.m.position.y=f.y+Math.sin(T+f.p)*.35;f.m.rotation.y+=dt*.4}
 if(A.blades)A.blades.rotation.z+=dt*.6;if(A.beam){A.beam.rotation.y+=dt*.8;A.beam.visible=nightF>.25}if(A.ferry)A.ferry.position.y=-.6+Math.sin(T*1.2)*.15;
 if(A.petals){const p=A.petals.geometry.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i)-dt*.6;if(y<.2)y=16;p.setY(i,y)}p.needsUpdate=true}
 if(A.foam)A.foam.material.opacity=.45+Math.sin(T*1.5)*.15;if(A.prism){A.prism.rotation.y+=dt*.5;A.prism.position.y=6+Math.sin(T*.9)*.3}}

// people who live in the other regions wander around their own area
function buildRegionCitizens(){seed=777;for(const id of ['verdant','azure','prism']){const A=AREAS[id],C=A.citizens;for(let i=0;i<C.n;i++){const fr=rnd()<.5?'Feminine':'Masculine';
 const look={frame:fr,face:pick(FACES),features:pick(FEATURES),species:rnd()<.15?'Aetherian':'Human',body:pick(fr==='Masculine'?BODIES_M:BODIES_F),skin:pick(SKINS),hair:pick(fr==='Masculine'?HAIRS_M:HAIRS_F),hairColor:pick(HAIRC),eyes:pick(EYES),outfit:pick(C.outfits),acc:pick(ACCS),makeup:pick(MAKEUP),anim:pick(ANIMS),height:pick(HEIGHTS),cw:Math.floor(rnd()*CWAYS.length)};
 const ch=makeChar(look);const p=C.area();ch.position.set(p[0],0,p[1]);ch.visible=false;scene.add(ch);CIT.push({ch,t:null,wait:rnd()*4,line:CITLINES[(i+3)%CITLINES.length],night:i%2===0,area:id,home:C.area,rline:id+'.'+(i%4)})}}}
