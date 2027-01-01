/* AFTERLIFE — the worlds of the Golden Road (level scenery only; the rules are in road.js).
   A world is an area like the ones in areas.js, with a walkable shape made of glades and paths. It is built
   the first time it is needed, so the rest of the game does not start any slower. Textures are original and
   drawn by tools/textures/forest_textures.py.

   buildForest() fills AREAS.forest and sets A.lv, the handles road.js plays with: gates, stones, trees, lamps… */

const WT={};// textures, loaded once on first use
function wTex(n,color,rx,ry){const k=n+(rx||'');if(WT[k])return WT[k];const x=new THREE.TextureLoader().load('assets/road/'+n+'.webp');
 if(color)x.encoding=renderer.outputEncoding;x.anisotropy=4;if(rx){x.wrapS=x.wrapT=THREE.RepeatWrapping;x.repeat.set(rx,ry||rx)}return WT[k]=x}
const windU={value:0};
/* foliage: leaf cards lit as one soft volume (both faces use the same normal) and moved by the wind */
function foliage(map,o){const m=new THREE.MeshLambertMaterial(Object.assign({map,alphaTest:.42,side:THREE.DoubleSide},o.mat||{}));
 m.onBeforeCompile=s=>{s.uniforms.uT=windU;
  s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  vec3 iw=vec3(instanceMatrix[3][0],0.,instanceMatrix[3][2]);
  #else
  vec3 iw=vec3(0.);
  #endif
  float wk=${o.root?'uv.y*uv.y':'1.'}*${(o.sway||.1).toFixed(3)};
  transformed.x+=sin(uT*1.3+iw.x*.35+iw.z*.2+position.y*.6)*wk;transformed.z+=cos(uT*1.05+iw.z*.4+position.x*.7)*wk*.7;`);
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))
   .replace('#include <lights_lambert_pars_fragment>',thinLeaf('#include <lights_lambert_pars_fragment>'))
   // plants dissolve when the camera pushes into them, so they never hide the player
   .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
   float nearK=smoothstep(${o.root?'2.6,5.2':'1.6,3.4'},length(vViewPosition));if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>nearK)discard;`)};
 return m}
function mergeGeo(list){let n=0,m=0;for(const g of list){n+=g.attributes.position.count;m+=g.index.count}
 const p=new Float32Array(n*3),no=new Float32Array(n*3),u=new Float32Array(n*2),ix=new Uint32Array(m);let a=0,b=0;
 for(const g of list){p.set(g.attributes.position.array,a*3);no.set(g.attributes.normal.array,a*3);u.set(g.attributes.uv.array,a*2);const gi=g.index.array;for(let i=0;i<gi.length;i++)ix[b+i]=gi[i]+a;a+=g.attributes.position.count;b+=gi.length}
 const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.BufferAttribute(p,3));r.setAttribute('normal',new THREE.BufferAttribute(no,3));r.setAttribute('uv',new THREE.BufferAttribute(u,2));r.setIndex(new THREE.BufferAttribute(ix,1));return r}
/* a ball of leaf cards; normals point away from the middle so light wraps around it */
function leafBall(n,rx,ry,size){const L=[],m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
 for(let i=0;i<n;i++){const a=i*2.39996,h=1-2*(i+.5)/n,r=Math.sqrt(1-h*h),k=.62+rnd()*.38,s=size*(.8+rnd()*.5);const g=new THREE.PlaneGeometry(s,s);
  e.set(rnd()*6.28,rnd()*6.28,rnd()*6.28);q.setFromEuler(e);m.compose(new THREE.Vector3(Math.cos(a)*r*rx*k,h*ry*k,Math.sin(a)*r*rx*k),q,new THREE.Vector3(1,1,1));g.applyMatrix4(m);
  const P=g.attributes.position,N=g.attributes.normal;for(let j=0;j<P.count;j++){const v=new THREE.Vector3(P.getX(j)/rx,P.getY(j)/ry+.35,P.getZ(j)/rx).normalize();N.setXYZ(j,v.x,v.y,v.z)}L.push(g)}
 return mergeGeo(L)}
function cardClump(n,w,h,lean){const L=[];for(let i=0;i<n;i++){const g=new THREE.PlaneGeometry(w,h);g.translate(0,h/2,0);g.rotateX(lean||0);g.rotateY(i/n*Math.PI*(lean?2:1)+.3);const N=g.attributes.normal;for(let j=0;j<4;j++)N.setXYZ(j,0,1,0);L.push(g)}return mergeGeo(L)}
/* a trunk that leans a little, narrows upward and spreads into roots */
function trunkGeo(h,r,bend,seg=9,rings=9){const g=new THREE.CylinderGeometry(1,1,h,seg,rings,true);g.translate(0,h/2,0);const P=g.attributes.position,a0=rnd()*6;
 for(let i=0;i<P.count;i++){const y=P.getY(i)/h,a=Math.atan2(P.getZ(i),P.getX(i));const flare=Math.pow(1-Math.min(1,y*4.5),2.2);
  const k=r*((1-y*.62)+flare*(.75+.75*Math.pow(Math.abs(Math.sin(a*2.5+a0)),2)))*(1+.09*Math.sin(a*3+y*7+a0));
  P.setX(i,Math.cos(a)*k+Math.sin(y*2.2+a0)*bend*y);P.setZ(i,Math.sin(a)*k+Math.cos(y*1.7+a0)*bend*y)}
 g.computeVertexNormals();return g}
function rockGeo(d,s){let g=new THREE.IcosahedronGeometry(1,d);const P=g.attributes.position,o=s*17.3;// one displacement per direction, so faces stay joined
 for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);const k=1+.2*Math.sin(x*2.7+o)*Math.cos(z*3.1+o)+.13*Math.sin(y*5.3+x*3+o)+.06*Math.sin(z*11+y*9+o);P.setXYZ(i,x*k,y*k,z*k)}
 g.computeVertexNormals();const N=g.attributes.normal;for(let i=0;i<P.count;i++){const v=new THREE.Vector3(P.getX(i),P.getY(i),P.getZ(i)).normalize();N.setXYZ(i,(N.getX(i)+v.x)/2,(N.getY(i)+v.y)/2,(N.getZ(i)+v.z)/2)}
 if(!g.index){const ix=[];for(let i=0;i<P.count;i++)ix.push(i);g.setIndex(ix)}return g}
/* glowing signs carved in stone */
const GLYPH={drop:(x,s)=>{x.moveTo(0,-s);x.bezierCurveTo(s*.2,-s*.4,s*.7,0,s*.7,s*.35);x.arc(0,s*.35,s*.7,0,Math.PI);x.bezierCurveTo(-s*.7,0,-s*.2,-s*.4,0,-s)},
 flame:(x,s)=>{x.moveTo(0,-s);x.bezierCurveTo(s*.9,-s*.2,s*.8,s,0,s);x.bezierCurveTo(-s*.9,s,-s*.7,0,-s*.25,-s*.15);x.bezierCurveTo(-s*.25,-s*.5,-s*.1,-s*.8,0,-s);x.moveTo(0,s*.75);x.bezierCurveTo(s*.4,s*.6,s*.3,s*.2,0,0);x.bezierCurveTo(-s*.3,s*.3,-s*.35,s*.6,0,s*.75)},
 moon:(x,s)=>{x.arc(0,0,s*.9,-.95,.95+Math.PI*0,true);x.arc(s*.52,0,s*.73,1.63,-1.63,false)},
 eye:(x,s)=>{x.moveTo(-s,0);x.quadraticCurveTo(0,-s*.9,s,0);x.quadraticCurveTo(0,s*.9,-s,0);x.moveTo(s*.28,0);x.arc(0,0,s*.28,0,6.3)},
 key:(x,s)=>{x.arc(0,-s*.5,s*.4,0,6.3);x.moveTo(0,-s*.1);x.lineTo(0,s);x.moveTo(0,s*.55);x.lineTo(s*.4,s*.55);x.moveTo(0,s*.9);x.lineTo(s*.4,s*.9)},
 star:(x,s)=>{for(let i=0;i<=8;i++){const a=i*Math.PI/4-Math.PI/2,r=i%2?s*.35:s;x[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}}};
function glyphMesh(k,size,col){const tx=canvasTex(256,256,(x,w,h)=>{x.translate(128,128);x.strokeStyle='#fff';x.lineCap=x.lineJoin='round';for(const [b,l,a] of [[26,20,.35],[10,13,.7],[0,8,1]]){x.shadowColor='#fff';x.shadowBlur=b;x.lineWidth=l;x.globalAlpha=a;x.beginPath();GLYPH[k](x,74);x.stroke()}});
 const m=new THREE.MeshBasicMaterial({map:tx,color:col,transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2});return new THREE.Mesh(new THREE.PlaneGeometry(size,size),m)}
let glowTx=null;const glowTex=()=>glowTx||(glowTx=canvasTex(128,128,(x,w)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,w)}));
function glowSprite(col,s,o=1){const p=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:col,transparent:true,opacity:o,depthWrite:false,blending:THREE.AdditiveBlending}));p.scale.set(s,s,1);return p}
const OUT_CHUNKS='\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
/* the golden light that fills an open door */
function portalMat(a,b){return new THREE.ShaderMaterial({uniforms:{uT:windU,uA:{value:new THREE.Color(a)},uB:{value:new THREE.Color(b)},uO:{value:1}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
 vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float uT,uO;uniform vec3 uA,uB;varying vec2 vU;
 float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 p=(vU-.5)*vec2(2.,2.);float r=length(p*vec2(1.,.8));float a=atan(p.y,p.x);float q=n(vec2(a*2.+uT*.35+r*3.,r*5.-uT*.9))*.6+n(vec2(a*5.-uT*.5,r*9.-uT*1.6))*.4;
 float e=smoothstep(1.,.55,r);vec3 c=mix(uA,uB,smoothstep(.25,.8,q));c+=uB*pow(max(0.,1.-r),2.)*1.2;gl_FragColor=vec4(c,e*uO*(.5+.5*q));${OUT_CHUNKS}}`})}
/* old stone door frame, used for the door in The Crown and the door at the end of each world */
function stoneDoor(w,h){const g=new THREE.Group(),m=new THREE.MeshLambertMaterial({map:wTex('rock',1,1),normalMap:wTex('rock_n',0,1)});let k=3;
 const put=(sx,sy,sz,x,y,z,rz)=>{const b=mesh(rockGeo(3,k++),m,true,true);b.scale.set(sx,sy,sz);b.position.set(x,y,z);b.rotation.z=rz||0;b.rotation.y=k;b.rotation.y=(k%2)*Math.PI;g.add(b)};
 for(const s of[-1,1]){put(.62,.5,.62,s*(w/2+.35),.3,0);for(let i=0;i<4;i++)put(.42,h*.15,.42,s*(w/2+.32),h*.13+.35+i*h*.215,0,s*.05*(i%2?1:-1))}
 const n=7;for(let i=0;i<n;i++){const a=Math.PI*(i+.5)/n;put(.5,.4,.45,Math.cos(a)*(w/2+.35),h*.86+Math.sin(a)*(w*.42),0,a-Math.PI/2)}
 const shape=new THREE.Shape();shape.moveTo(-w/2,0);shape.lineTo(w/2,0);shape.lineTo(w/2,h*.86);shape.absellipse(0,h*.86,w/2,w*.42,0,Math.PI,false);shape.lineTo(-w/2,0);
 const pg_=new THREE.ShapeGeometry(shape,20),P=pg_.attributes.position,U=pg_.attributes.uv,H=h*.86+w*.42;for(let i=0;i<P.count;i++)U.setXY(i,P.getX(i)/w+.5,P.getY(i)/H);
 const light=mesh(pg_,portalMat('#c98a2a','#ffe9a8'),false);g.add(light);g.userData.light=light;const gl=glowSprite('#ffc860',h*2.1,.4);gl.position.set(0,h*.55,0);g.add(gl);g.userData.glow=gl;return g}

/* ================= LEVEL 1 · THE WHISPERING FOREST ================= */
AREAS.forest||newArea('forest',{kind:'out',mapR:112,level:1,arrive:[0,84,Math.PI]});
const FOREST=(()=>{// walkable shape: glades [x,z,r] joined by paths [glade,glade,half width]
 const G={start:[0,80,9],g1:[-12,50,14],g2:[14,14,17],nook:[-21,6,8],g3:[0,-28,14.5],g4:[0,-70,20],end:[0,-99,5]};
 const P=[['start','g1',3.4],['g1','g2',3.2],['g2','nook',2.6],['g2','g3',3.2],['g3','g4',3.4],['g4','end',3]];
 const sd=(x,z)=>{let d=1e9;for(const k in G){const c=G[k];d=Math.min(d,Math.hypot(x-c[0],z-c[1])-c[2])}
  for(const [a,b,w] of P){const A=G[a],B=G[b],dx=B[0]-A[0],dz=B[1]-A[1],t=clamp(((x-A[0])*dx+(z-A[1])*dz)/(dx*dx+dz*dz),0,1);d=Math.min(d,Math.hypot(x-A[0]-dx*t,z-A[1]-dz*t)-w)}return d};
 const cl=p=>{for(let i=0;i<3;i++){const d=sd(p.x,p.z)+.5;if(d<=0)return;const e=.05,gx=(sd(p.x+e,p.z)-sd(p.x-e,p.z))/(2*e),gz=(sd(p.x,p.z+e)-sd(p.x,p.z-e))/(2*e),l=Math.hypot(gx,gz)||1;p.x-=gx/l*d;p.z-=gz/l*d}};
 // a point on the path between two glades, just past the edge of the first one, and its direction
 const mouth=(a,b,k)=>{const A=G[a],B=G[b],dx=B[0]-A[0],dz=B[1]-A[1],l=Math.hypot(dx,dz),t=(A[2]+k)/l;return[A[0]+dx*t,A[1]+dz*t,Math.atan2(dx,dz)]};
 return{G,P,sd,clamp:cl,mouth}})();
AREAS.forest.clamp=FOREST.clamp;
AREAS.forest.mini=(x,P,sc)=>{x.fillStyle='#5f8f6a';for(const k in FOREST.G){const c=FOREST.G[k],p=P(c[0],c[1]);x.beginPath();x.arc(p[0],p[1],c[2]*sc,0,7);x.fill()}
 x.strokeStyle='#5f8f6a';for(const [a,b,w] of FOREST.P){const A=P(...FOREST.G[a]),B=P(...FOREST.G[b]);x.lineWidth=w*2*sc;x.beginPath();x.moveTo(A[0],A[1]);x.lineTo(B[0],B[1]);x.stroke()}};
function buildForest(){const A=AREAS.forest;if(A.lv)return A.lv;const {G,sd,mouth}=FOREST,seed0=seed;seed=1207;
 const lv=A.lv={gates:[],stones:[],hollows:[],lamps:[],blooms:[],clues:[],chunks:[]};
 const bank=(x,z)=>{const d=sd(x,z);return d<.6?0:Math.min(2.2,(d-.6)*.32)*(.75+.35*Math.sin(x*.31)*Math.cos(z*.27))};
 // ---- ground: leaf litter with a paler trodden path, rising into banks ----
 {const g=new THREE.PlaneGeometry(150,250,100,166);g.rotateX(-Math.PI/2);g.translate(0,0,-8);const p=g.attributes.position,c=new Float32Array(p.count*3),a=new THREE.Color(),mossy=new THREE.Color('#8fa074'),path=new THREE.Color('#e9d9b8'),deep=new THREE.Color('#5c6a50');
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=sd(x,z)+Math.sin(x*.8+z*.5)*.7;p.setY(i,bank(x,z));a.copy(mossy).lerp(path,clamp((-d-1)/3.5,0,1)*.85);if(d>0)a.lerp(deep,clamp(d/6,0,1));c.set([a.r,a.g,a.b],i*3)}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();
  A.g.add(mesh(g,new THREE.MeshLambertMaterial({map:wTex('floor',1,24,40),normalMap:wTex('floor_n',0,24,40),vertexColors:true}),false,true))}
 const barkM=new THREE.MeshLambertMaterial({map:wTex('bark',1,2,3),normalMap:wTex('bark_n',0,2,3)}),rockM=new THREE.MeshLambertMaterial({map:wTex('rock',1,1),normalMap:wTex('rock_n',0,1)});
 lv.barkM=barkM;lv.rockM=rockM;
 const leafM=[foliage(wTex('leaves',1),{sway:.09,mat:{color:'#ffffff'}}),foliage(wTex('leaves',1),{sway:.09,mat:{color:'#e6d49a'}}),foliage(wTex('leaves',1),{sway:.05,mat:{color:'#a9c49a'}})];
 const fernM=foliage(wTex('fern',1),{sway:.12,root:1,mat:{color:'#93a67c'}}),grassM=foliage(wTex('grass',1),{sway:.16,root:1,mat:{color:'#a3ad80'}});
 // ---- trees, bushes, ferns and grass, in strips so far ones can be skipped ----
 const TG=[trunkGeo(13,.42,.9),trunkGeo(15,.55,1.4),trunkGeo(11,.34,1.8)],CG=[leafBall(34,3.6,2.5,3.1),leafBall(30,3,2.9,2.9)],BG=leafBall(9,.95,.7,1.25),FG=cardClump(4,1.7,1.25,-.5),GG=cardClump(3,1,.7);
 const Z=[];const strip=z=>{const i=Math.floor((112-z)/28);return Z[i]||(Z[i]={t:[[],[],[]],c:[[],[],[]],b:[],f:[],g:[],z:112-i*28-14})};
 for(let gx=-62;gx<=62;gx+=4.4)for(let gz=-128;gz<=108;gz+=4.4){const x=gx+(rnd()-.5)*3.6,z=gz+(rnd()-.5)*3.6,d=sd(x,z);if(d<2.3||d>27)continue;if(d>13&&rnd()<.35)continue;
  const s=strip(z),k=.85+rnd()*.55,v=Math.floor(rnd()*3),y=bank(x,z)-.15,ry=rnd()*6.28;s.t[v].push([x,y,z,k,0,ry]);const top=y+[12.2,14,10.2][v]*k;
  const m=rnd()<.24?1:0;s.c[m].push([x,top,z,k*(.95+rnd()*.35),rnd()*.3,rnd()*6.28]);s.c[rnd()<.2?1:0].push([x+(rnd()-.5)*3.4,top-2.6*k,z+(rnd()-.5)*3.4,k*.78,0,rnd()*6.28])}
 for(let i=0;i<1500;i++){const x=(rnd()-.5)*100,z=106-rnd()*222,d=sd(x,z);if(d<.7||d>7)continue;const y=bank(x,z);strip(z).b.push([x,y+.45,z,.8+rnd()*1.1,0,rnd()*6.28])}
 for(let i=0;i<3400;i++){const x=(rnd()-.5)*90,z=106-rnd()*222,d=sd(x,z);if(d<.2||d>5)continue;strip(z).f.push([x,bank(x,z)-.05,z,.6+rnd()*.7,0,rnd()*6.28])}
 for(let i=0;i<9000;i++){const x=(rnd()-.5)*90,z=106-rnd()*222,d=sd(x,z);if(d<-5||d>3)continue;if(rnd()<clamp(-d/5,0,1))continue;strip(z).g.push([x,bank(x,z)-.04,z,.55+rnd()*.7,0,rnd()*6.28])}
 for(const s of Z){if(!s)continue;const ch={z:s.z,m:[],grass:null};const put=(geo,mat,list,cast)=>{if(!list.length)return null;const im=instanced(A,geo,mat,list,cast);im.frustumCulled=false;ch.m.push(im);return im};
  s.t.forEach((l,i)=>{const im=put(TG[i],barkM,l,true);if(im)im.receiveShadow=true});put(CG[0],leafM[0],s.c[0],true);put(CG[1],leafM[1],s.c[1],true);put(BG,leafM[2],s.b,false);ch.fern=put(FG,fernM,s.f,false);ch.grass=put(GG,grassM,s.g,false);
  for(const k of['fern','grass'])if(ch[k])ch[k].userData.n=ch[k].count;lv.chunks.push(ch)}
 // ---- rocks and fallen logs ----
 {const L=[[],[]];for(let i=0;i<150;i++){const x=(rnd()-.5)*80,z=100-rnd()*210,d=sd(x,z);if(d<-.4||d>5)continue;const k=.3+rnd()*rnd()*1.5;L[i%2].push([x,bank(x,z)+k*.15,z,k,rnd(),rnd()*6,0,1,.7,1])}
  L.forEach((l,i)=>{const im=instanced(A,rockGeo(2,i+1),rockM,l,true);im.receiveShadow=true;im.frustumCulled=false});
  for(const [x,z,ry,l,r] of [[-20,43,.5,7,.55],[25,21,-.7,6,.5],[-9,-19,1.2,5,.42]]){const t=mesh(trunkGeo(l,r,.3,12,6),barkM,true,true);t.rotation.set(Math.PI/2-.06,0,0);const g=new THREE.Group();g.position.set(x,r*.85,z);g.rotation.y=ry;g.add(t);t.position.z=-l/2;A.g.add(g);
   for(let k=-1;k<=1;k++)aCirc(A,x+Math.sin(ry)*k*l*.32,z+Math.cos(ry)*k*l*.32,r+.35,1.1)}}
 // ---- light shafts and fireflies ----
 {const m=new THREE.ShaderMaterial({uniforms:{uT:windU,uC:{value:new THREE.Color('#ffdc9a')},uK:{value:1}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
   vertexShader:'varying vec2 vU;varying float vS,vD;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vS=w.x;vec4 v=viewMatrix*w;vD=-v.z;gl_Position=projectionMatrix*v;}',
   fragmentShader:`uniform float uT,uK;uniform vec3 uC;varying vec2 vU;varying float vS,vD;void main(){float x=abs(vU.x-.5)*2.;float a=(1.-x*x)*smoothstep(0.,.3,vU.y)*smoothstep(1.,.65,vU.y)*(.75+.25*sin(uT*.5+vS));a*=smoothstep(2.,9.,vD)*smoothstep(70.,35.,vD);gl_FragColor=vec4(uC*a*.17*uK,1.);${OUT_CHUNKS}}`});lv.shaftM=m;
  for(const k of ['start','g1','g1','g2','g2','g2','nook','g3','g3','g4','g4','g4']){const c=G[k],a=rnd()*6.28,r=rnd()*c[2]*.7;for(let i=0;i<2;i++){const s=mesh(new THREE.PlaneGeometry(2.4+rnd()*2,19),m,false);s.position.set(c[0]+Math.cos(a)*r,8.4,c[1]+Math.sin(a)*r);s.rotation.set(0,i*1.57+.4,.3,'ZYX');A.g.add(s)}}
  const n=210,p=new Float32Array(n*3),q=new Float32Array(n);const ks=Object.keys(G);for(let i=0;i<n;i++){const c=G[ks[i%ks.length]],a=rnd()*6.28,r=Math.sqrt(rnd())*(c[2]+2);p.set([c[0]+Math.cos(a)*r,.5+rnd()*2.8,c[1]+Math.sin(a)*r],i*3);q[i]=rnd()*6.28}
  lv.flyMat=(c,s)=>new THREE.ShaderMaterial({uniforms:{uT:windU,uC:{value:new THREE.Color(c)},uS:{value:s}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
   vertexShader:'attribute float ph;uniform float uT,uS;varying float vA;void main(){vec3 p=position+vec3(sin(uT*.7+ph*3.),sin(uT*.9+ph*5.)*.5,cos(uT*.6+ph*4.))*.7;vA=.35+.65*pow(.5+.5*sin(uT*1.7+ph*7.),2.);vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=uS*300./max(1.,-v.z);gl_Position=projectionMatrix*v;}',
   fragmentShader:`uniform vec3 uC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);gl_FragColor=vec4(uC*(a*a*1.4+smoothstep(.3,0.,d))*vA,1.);${OUT_CHUNKS}}`});
  const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.BufferAttribute(p,3));fg.setAttribute('ph',new THREE.BufferAttribute(q,1));const f=new THREE.Points(fg,lv.flyMat('#ffe08a',.055));f.frustumCulled=false;A.g.add(f)}
 // ---- thorn gates: living walls that sink into the earth when their clue is solved ----
 const gate=(i,[x,z,ry],glyph)=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;A.g.add(g);const thorn=new THREE.ConeGeometry(.05,.34,5),TH=[];const W=5;
  for(let k=0;k<17;k++){const x0=-W+k/16*W*2,pts=[];for(let j=0;j<6;j++)pts.push(new THREE.Vector3(x0+(rnd()-.5)*2.6*(j?1:.3),j*.9-.3,(rnd()-.5)*1.3));const c=new THREE.CatmullRomCurve3(pts);g.add(mesh(new THREE.TubeGeometry(c,18,.1+rnd()*.13,6),barkM,true));
   for(let j=0;j<11;j++){const p=c.getPoint(.1+j*.08);TH.push([p.x,p.y,p.z,1+rnd(),rnd()*6,rnd()*6,rnd()*6])}}
  for(let k=0;k<5;k++){const c=new THREE.CatmullRomCurve3([-W,-W/2,0,W/2,W].map(q=>new THREE.Vector3(q,.7+k*.8+(rnd()-.5),(rnd()-.5)*1.4)));g.add(mesh(new THREE.TubeGeometry(c,20,.14,6),barkM,true))}
  const im=instanced({g},thorn,SM('#3a2c24'),TH,false);im.frustumCulled=false;
  const s=[-1,1].map(q=>{const m=glyphMesh(glyph,1.7,'#ff7a5a');m.position.set(0,2.2,q*1.05);m.rotation.y=q>0?0:Math.PI;m.material.opacity=.8;g.add(m);return m});
  const co=[];for(let k=-2;k<=2;k++)co.push({x:x+Math.cos(ry)*k*1.7,z:z-Math.sin(ry)*k*1.7,r:1.25,h:4});A.circ.push(...co);lv.gates[i]={g,x,z,ry,co,s,open:0}};
 gate(0,mouth('g1','g2',4),'star');gate(1,mouth('g2','g3',4),'key');gate(2,mouth('g3','g4',2.5),'flame');gate(3,mouth('g4','end',3),'eye');
 // ---- clue tablets ----
 for(const [i,x,z] of [[0,-20.5,54],[1,24,3.5],[2,8.8,-33]]){const g=new THREE.Group();g.position.set(x,0,z);const c=i?G['g'+(i+1)]:G.g1;g.rotation.y=Math.atan2(c[0]-x,c[1]-z);A.g.add(g);
  const b=mesh(rockGeo(3,9+i),rockM,true,true);b.scale.set(.85,1.35,.42);b.position.y=.95;g.add(b);const m=glyphMesh('eye',1,'#ffd98a');m.position.set(0,1.25,.5);m.material.opacity=.9;g.add(m);const gl=glowSprite('#ffcf7a',3.4,.35);gl.position.set(0,1.3,.4);g.add(gl);aCirc(A,x,z,.85,2);lv.clues[i]={x,z,m,gl}}
 // ---- glade 1: three stones ----
 for(const [k,x,z] of [['moon',-19,42.5],['drop',-6,58.5],['flame',-3.5,45]]){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=Math.atan2(G.g1[0]-x,G.g1[1]-z);A.g.add(g);
  const b=mesh(rockGeo(3,k.length*3),rockM,true,true);b.scale.set(.75,1.9,.55);b.position.y=1.35;g.add(b);const col={moon:'#9fc4ff',drop:'#5fe0e8',flame:'#ff9a4a'}[k];const m=glyphMesh(k,1.35,col);m.position.set(0,1.75,.62);g.add(m);const gl=glowSprite(col,4,0);gl.position.set(0,1.7,.5);g.add(gl);aCirc(A,x,z,.85,3);lv.stones.push({k,x,z,m,gl,on:0})}
 // ---- glade 2: hollow trees, one of them with company ----
 [[2,22],[9,29],[26,22],[29,9],[4,3],[-25,3]].forEach(([x,z],i)=>{const g=new THREE.Group();g.position.set(x,0,z);const c=i===5?G.nook:G.g2;g.rotation.y=Math.atan2(c[0]-x,c[1]-z);A.g.add(g);g.add(mesh(trunkGeo(10,.95,.5,16,12),barkM,true,true));
  const cn=mesh(CG[0],leafM[i%2],true);cn.position.y=10;cn.scale.setScalar(1.25);g.add(cn);const hole=mesh(new THREE.CircleGeometry(.42,20),new THREE.MeshBasicMaterial({color:'#080604'}),false);hole.scale.y=1.5;hole.position.set(0,1.45,1.32);hole.rotation.x=-.12;g.add(hole);
  const ring=mesh(new THREE.TorusGeometry(.43,.1,8,20),barkM,false);ring.scale.y=1.5;ring.position.copy(hole.position);ring.rotation.x=-.12;g.add(ring);aCirc(A,x,z,1.35,8);lv.hollows.push({x,z,g,hole,fx:x+Math.sin(g.rotation.y)*2.4,fz:z+Math.cos(g.rotation.y)*2.4})});
 {const n=46,p=new Float32Array(n*3),q=new Float32Array(n);for(let i=0;i<n;i++){const a=rnd()*6.28,r=1.2+rnd()*1.2;p.set([Math.cos(a)*r,.6+rnd()*4.4,Math.sin(a)*r],i*3);q[i]=rnd()*6.28}const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.BufferAttribute(p,3));fg.setAttribute('ph',new THREE.BufferAttribute(q,1));lv.swarm=new THREE.Points(fg,lv.flyMat('#ffd24a',.085));lv.swarm.frustumCulled=false;A.g.add(lv.swarm)}
 // ---- glade 3: a ruined court with four lamps ----
 for(const [x,z,h,t] of [[-10,-22,4.6,.04],[-11.5,-31,2.2,-.05],[10.5,-24,3.4,.06],[5,-40,5,0],[-5,-40,5,0],[12,-32,1.6,.1]]){for(let k=0;k<h/.9;k++){const b=mesh(new THREE.CylinderGeometry(.56,.58,.88,14),rockM,true,true);b.position.set(x+t*k*.9,.44+k*.9,z);b.rotation.set(0,k*1.3,t);A.g.add(b)}aCirc(A,x,z,.8,h)}
 for(const [x,z] of [[-7.5,-20],[7.5,-20],[-7,-36],[6,-36.5]]){const g=new THREE.Group();g.position.set(x,0,z);A.g.add(g);const b=mesh(rockGeo(3,5),rockM,true,true);b.scale.set(.5,.75,.5);b.position.y=.45;g.add(b);const bowl=mesh(new THREE.CylinderGeometry(.5,.26,.3,16),SM('#5a4630',{metalness:.7,roughness:.45}),true);bowl.position.y=1.25;g.add(bowl);
  const f=glowSprite('#ffb04a',2.4,0);f.position.y=1.75;g.add(f);const f2=glowSprite('#fff0c0',.9,0);f2.position.y=1.6;g.add(f2);aCirc(A,x,z,.6,1.4);lv.lamps.push({x,z,f,f2,t:0})}
 // ---- glade 4: ring of stones, and the door ----
 for(let i=0;i<11;i++){const a=i/11*6.28+.28,x=G.g4[0]+Math.cos(a)*18.6,z=G.g4[1]+Math.sin(a)*18.6;if(Math.abs(x)<4)continue;const b=mesh(rockGeo(3,i+2),rockM,true,true);b.scale.set(.9,2+rnd()*1.3,.6);b.position.set(x,1.5,z);b.rotation.set((rnd()-.5)*.15,-a,(rnd()-.5)*.15);A.g.add(b);aCirc(A,x,z,1.05,4)}
 {const d=stoneDoor(3,4);d.position.set(0,0,-101.2);A.g.add(d);lv.door=d}
 // ---- blossoms that heal ----
 const petal=new THREE.SphereGeometry(.17,8,6);petal.scale(1,.28,2);petal.translate(0,0,.3);
 for(const [x,z] of [[4.5,77],[-23,49],[-3,38.5],[17,28],[-19,1.5],[21.5,1],[12,-21],[-12,-27],[-13.5,-61],[13.5,-61],[-13,-80],[13,-80]]){const g=new THREE.Group();g.position.set(x,0,z);A.g.add(g);const pm=TM('#ffc0e6','#ff70c0',.9);for(let i=0;i<6;i++){const p=mesh(petal,pm,false);p.position.y=.55;p.rotation.set(-.45,i/6*6.28,0,'YXZ');g.add(p)}
  const st=mesh(new THREE.CylinderGeometry(.025,.035,.55,5),SM('#4a7a3a'),false);st.position.y=.27;g.add(st);const c=mesh(new THREE.SphereGeometry(.1,8,6),TM('#fff3b0','#ffe070',1.2),false);c.position.y=.6;g.add(c);const gl=glowSprite('#ff8ad0',2,.5);gl.position.y=.65;g.add(gl);lv.blooms.push({x,z,g,t:0})}
 seed=seed0;return lv}
/* light and air of the forest: warm at the start, colder toward its heart, gold once it is won */
const FOREST_AIR=[[90,'#8fae98','#ffe0ac',1.15],[30,'#6f9c94','#ffd9a6',1.05],[-25,'#5a7f8c','#e6d6c4',.95],[-60,'#46597c','#b9c4ee',.9],[-120,'#46597c','#b9c4ee',.9]];
const vFwd=new THREE.Vector3(),wA=new THREE.Color(),wB=new THREE.Color();let wonK=0;
function forestAir(z,won,dt){let i=0;while(i<FOREST_AIR.length-2&&z<FOREST_AIR[i+1][0])i++;const a=FOREST_AIR[i],b=FOREST_AIR[i+1],k=clamp((a[0]-z)/(a[0]-b[0]),0,1);wonK=lerp(wonK,won?1:0,clamp(dt*.6,0,1));
 wA.set(a[1]).lerp(wB.set(b[1]),k).lerp(wB.set('#d8b878'),wonK*.7);scene.fog.color.copy(wA);scene.fog.near=5;scene.fog.far=62;skyU.hor.value.copy(wA);skyU.top.value.copy(wA).lerp(wB.set('#dcebe0'),.35);skyU.bot.value.copy(wA);skyU.cA.value=0;skyU.sunD.value.set(34,46,40).normalize();HAZE.k.y=-1e4;
 sun.color.set(a[2]).lerp(wB.set(b[2]),k).lerp(wB.set('#ffd070'),wonK);sun.intensity=lerp(a[3],b[3],k)+wonK*.2;hemi.intensity=.72;sun.position.set(34,78,40);
 clouds.visible=clouds2.visible=stars.visible=moon.visible=false;auroraM.opacity=0;if(bloom)bloom.strength=.42;
 const lv=AREAS.forest.lv;if(!lv)return;lv.shaftM.uniforms.uK.value=lerp(1,.45,clamp((30-z)/90,0,1))+wonK;const q=qualNow==='low'?.35:qualNow==='medium'?.7:1;
 // strips of forest that are far away or behind the camera are skipped; only near ones cast shadows
 camera.getWorldDirection(vFwd);const cp=camera.position;for(const c of lv.chunks){const dz=c.z-cp.z,ahead=Math.max(vFwd.x*(-62-cp.x),vFwd.x*(62-cp.x))+Math.max(vFwd.z*(dz-16),vFwd.z*(dz+16));const on=Math.abs(dz)<78&&ahead>-10,sh=Math.abs(dz)<(qualNow==='high'?48:30);for(const m of c.m){m.visible=on;if(m.userData.sh===undefined)m.userData.sh=m.castShadow;m.castShadow=m.userData.sh&&sh}for(const n of['fern','grass'])if(c[n])c[n].count=Math.floor(c[n].userData.n*q)}}
