/* AFTERLIFE effects: the parts of the look that need more than a material. Loaded after look.js, before world.js.

   KIT        many small parts (greebles, lamps, whole towers) drawn as a few GPU instanced meshes
   batch()    joins the still pieces of a place that differ only in shape and colour into one mesh
   relief()   stone and ground with real depth: normals plus a parallax step on Medium, a ray march on High
   brushed()  metal with a brushed grain, so highlights stretch across it (anisotropic reflections)
   fracture() Voronoi: cuts a solid into cells that fly or float apart in the vertex shader (one draw call)
   shafts()   soft beams of light with dust in them, for rooms and streets
   RAYS, BLUR High only: light rays from the sun and motion blur of moving people and weapons */

/* ---------- GPU instancing: a kit of small parts ---------- */
const UNIT={box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(.5,.5,1,10),tower:new THREE.CylinderGeometry(.5,.54,1,24),cone:new THREE.ConeGeometry(.5,1,8)};
for(const k in UNIT)UNIT[k].userData.shared=true;
const kM=new THREE.Matrix4(),kQ=new THREE.Quaternion(),kE=new THREE.Euler(),kS=new THREE.Vector3(),kP=new THREE.Vector3(),kC=new THREE.Color();
// on Low, plain matt surfaces use a simpler light sum; there are no reflections there, so it looks the same
const plainM=new Map();
function lowSwap(o){const m=o.material;if(!m.isMeshStandardMaterial||m.metalness>.5||m.transparent||m.normalMap||m.emissiveMap||Object.prototype.hasOwnProperty.call(m,'onBeforeCompile')||NIGHT_MATS.some(q=>q.m===m))return o;
 let lo=plainM.get(m);if(!lo)plainM.set(m,lo=new THREE.MeshLambertMaterial({color:m.color,map:m.map,emissive:m.emissive,emissiveIntensity:m.emissiveIntensity,vertexColors:m.vertexColors,side:m.side}));
 LOOK.swap.push({m:o,hi:m,lo});if(LOOK.tier==='low')o.material=lo;return o}
class Kit{
 constructor(root){this.root=root;this.l=new Map()}
 // geometry, material, place, size, colour, turn, and four numbers the material may read per instance
 put(geo,mat,x,y,z,sx,sy,sz,col,ry=0,ex,rx=0,rz=0){const k=geo.uuid+mat.uuid;let e=this.l.get(k);if(!e)this.l.set(k,e={geo,mat,m:[],c:[],x:[],tint:false});
  kM.compose(kP.set(x,y,z),kQ.setFromEuler(kE.set(rx,ry,rz,'YXZ')),kS.set(sx,sy,sz));e.m.push(...kM.elements);kC.set(col||'#ffffff');if(col)e.tint=true;e.c.push(kC.r,kC.g,kC.b);if(ex)e.x.push(...ex)}
 flush(cast=false,rec=false){const out=[];for(const e of this.l.values()){const n=e.m.length/16,geo=e.x.length?e.geo.clone():e.geo;if(e.x.length)geo.setAttribute('aEx',new THREE.InstancedBufferAttribute(new Float32Array(e.x),4));
   const im=new THREE.InstancedMesh(geo,e.mat,n);im.instanceMatrix.array.set(e.m);if(e.tint)im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(e.c),3);im.castShadow=cast;im.receiveShadow=rec;im.frustumCulled=false;this.root.add(lowSwap(im));out.push(im)}this.l.clear();return out}}

/* ---------- joining still pieces ----------
   Everything here is opaque, does not move and shares its kind of material, so it can be one draw call.
   The colour of each piece goes into its vertices. Pieces in `keep` (and what hangs under them) stay as they are. */
const batchMat=new Map();
function batch(root,keep=[]){const skip=new Set(keep.filter(Boolean)),G=new Map(),inv=new THREE.Matrix4(),tmp=new THREE.Matrix4();root.updateMatrixWorld(true);inv.copy(root.matrixWorld).invert();
 const night=new Set(NIGHT_MATS.map(o=>o.m)),fixed=new Set([...LOOK.swap.map(o=>o.m)]);
 (function walk(o){if(skip.has(o)||o.userData.still===false)return;for(const c of o.children)walk(c);
  const m=o.material;if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||fixed.has(o)||!m||Array.isArray(m)||m.transparent||m.alphaTest||m.userData.live)return;
  if(!m.isMeshStandardMaterial&&!m.isMeshLambertMaterial)return;if(Object.prototype.hasOwnProperty.call(m,'onBeforeCompile')&&m!==GOLD)return;if(o.geometry.attributes.color)return;
  // gold, marble and lights that change at night keep their own material; the rest is grouped by how it looks
  const own=m===GOLD||m===MARBLE||night.has(m)||m.map||m.emissiveMap||m.normalMap;
  const key=(own?m.uuid:[m.type,m.roughness,m.metalness,m.side,m.flatShading,m.emissive.getHex()?m.emissive.getHexString()+m.emissiveIntensity:''].join())+(o.castShadow?1:0)+(o.receiveShadow?1:0);
  let e=G.get(key);if(!e)G.set(key,e={m,own,L:[]});e.L.push(o)})(root);
 for(const [key,e] of G){if(e.L.length<2)continue;let nv=0,ni=0;for(const o of e.L){const g=o.geometry;nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),C=e.own?null:new Float32Array(nv*3),I=new Uint32Array(ni),v=new THREE.Vector3(),nm=new THREE.Matrix3();let a=0,b=0;
  for(const o of e.L){const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=o.material.color,flip=(tmp.multiplyMatrices(inv,o.matrixWorld)).determinant()<0;nm.getNormalMatrix(tmp);
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(tmp).toArray(P,(a+i)*3);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize().toArray(N,(a+i)*3);if(u){U[(a+i)*2]=u.getX(i);U[(a+i)*2+1]=u.getY(i)}if(C)c.toArray(C,(a+i)*3)}
   const q=g.index?g.index.count:p.count;for(let i=0;i<q;i+=3)for(let j=0;j<3;j++){const k=flip?i+[0,2,1][j]:i+j;I[b+i+j]=a+(g.index?g.index.getX(k):k)}a+=p.count;b+=q}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('normal',new THREE.BufferAttribute(N,3));geo.setAttribute('uv',new THREE.BufferAttribute(U,2));if(C)geo.setAttribute('color',new THREE.BufferAttribute(C,3));geo.setIndex(new THREE.BufferAttribute(I,1));
  let m=e.m;if(!e.own){m=batchMat.get(key);if(!m){m=e.m.clone();m.color.set('#ffffff');m.vertexColors=true;batchMat.set(key,m)}}
  const j=new THREE.Mesh(geo,m);j.castShadow=e.L[0].castShadow;j.receiveShadow=e.L[0].receiveShadow;j.userData.joined=e.L.length;root.add(lowSwap(j));for(const o of e.L){if(o.children.length){o.geometry=EMPTY;o.castShadow=false}else o.removeFromParent()}}}
const EMPTY=new THREE.BufferGeometry();EMPTY.setAttribute('position',new THREE.BufferAttribute(new Float32Array(0),3));EMPTY.userData.shared=true;

/* ---------- relief ---------- */
// a picture of heights becomes a texture with the surface direction (rgb) and the height (a); the picture tiles
function reliefTex(cv,strength,rx=1,ry=rx){const w=cv.width,h=cv.height,s=cv.getContext('2d').getImageData(0,0,w,h).data,o=new Uint8Array(w*h*4),H=(x,y)=>s[(((y+h)%h)*w+(x+w)%w)*4]/255;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const nx=(H(x-1,y)-H(x+1,y))*strength,ny=(H(x,y+1)-H(x,y-1))*strength,l=1/Math.hypot(nx,ny,1),i=((h-1-y)*w+x)*4;o[i]=(nx*l*.5+.5)*255;o[i+1]=(ny*l*.5+.5)*255;o[i+2]=(l*.5+.5)*255;o[i+3]=H(x,y)*255}
 const t=new THREE.DataTexture(o,w,h,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.repeat.set(rx,ry);t.needsUpdate=true;return t}
const RELIEF={steps:{value:2}};
/* For flat floors only (a plane turned to face up), so the directions along the picture are known:
   u runs along x and v along -z. `per` is how many times the picture repeats per metre, `depth` in metres. */
function relief(m,tex,per,depth,near=20){m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uRe:{value:tex},uRp:{value:new THREE.Vector3(per,depth,near)},uRs:RELIEF.steps});
  s.fragmentShader='uniform sampler2D uRe;uniform vec3 uRp;uniform float uRs;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`vec2 rUv=vUv;float rD=length(vViewPosition),rF=1.-smoothstep(uRp.z*.55,uRp.z,rD);
   if(rF>0.){vec3 rV=(vec4(vViewPosition,0.)*viewMatrix).xyz/rD;vec2 rS=vec2(rV.x,-rV.z)/max(rV.y,.18)*uRp.y*uRp.x*rF;
    if(uRs<4.){float hh=texture2D(uRe,vUv).a;rUv=vUv-rS*(1.-hh);}
    else{vec2 sz=vec2(textureSize(uRe,0)),dx=dFdx(vUv)*sz,dy=dFdy(vUv)*sz;float lo=max(0.,.25*log2(max(dot(dx,dx)*dot(dy,dy),1e-8))),st=1./uRs,z=0.,last=0.,hh=1.-textureLod(uRe,vUv,lo).a;for(int i=0;i<16;i++){if(z>=hh||float(i)>=uRs)break;last=hh-z;z+=st;rUv=vUv-rS*z;hh=1.-textureLod(uRe,rUv,lo).a;}float ov=z-hh;rUv+=rS*st*ov/max(ov+last,1e-4);}}
   diffuseColor*=texture2D(map,rUv);`)
   .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;
   #ifdef USE_ROUGHNESSMAP
    roughnessFactor*=texture2D(roughnessMap,rUv).g;
   #endif`)
   .replace('#include <normal_fragment_maps>',`{vec4 rT=texture2D(uRe,rUv);vec3 rN=rT.xyz*2.-1.;normal=normalize((viewMatrix*vec4(rN.x,rN.z,-rN.y,0.)).xyz);diffuseColor.rgb*=.8+.2*smoothstep(.0,.55,rT.a);}`)};
 m.customProgramCacheKey=()=>'relief';m.userData.live=1;return m}
// swaps the plain floor for one with relief on Medium and High
function reliefFloor(mesh,tex,per,depth,o){const lo=mesh.material,std=lo.isMeshStandardMaterial||o&&o.shine,hi=std?new THREE.MeshStandardMaterial(Object.assign({color:lo.color,map:lo.map,metalness:0},o&&o.shine)):lo.clone();relief(hi,tex,per,depth);mesh.material=hi;const old=LOOK.swap.find(s=>s.m===mesh);if(old)old.hi=hi;else LOOK.swap.push({m:mesh,hi,lo});return mesh}

/* ---------- brushed metal (anisotropic reflections) ----------
   The grain runs level around things. Highlights then stretch up and down across it, as on real brushed gold. */
function brushed(m,k=.75){const D='#include <lights_fragment_maps>';m.onBeforeCompile=s=>{if(LOOK.tier==='low')return;s.fragmentShader=s.fragmentShader
   .replace('#include <lights_fragment_begin>',`vec3 aU=viewMatrix[1].xyz;vec3 aT=cross(aU,normal);float aL=length(aT);aT=aL>.08?aT/aL:normalize(viewMatrix[0].xyz-normal*dot(viewMatrix[0].xyz,normal));vec3 aB=cross(normal,aT);
   #include <lights_fragment_begin>
   #if NUM_DIR_LIGHTS > 0
   {vec3 aH=normalize(directionalLights[0].direction+geometry.viewDir);float tH=dot(aT,aH),bH=dot(aB,aH),nH=max(dot(normal,aH),.0),nL=clamp(dot(normal,directionalLights[0].direction),0.,1.);
    vec2 ab=vec2(${(.55*k).toFixed(3)},.09);float dA=tH*tH/(ab.x*ab.x)+bH*bH/(ab.y*ab.y)+nH*nH;reflectedLight.directSpecular+=directionalLights[0].color*material.specularColor*nL*min(1./(3.14159*ab.x*ab.y*dA*dA),14.)*.25*.35;}
   #endif`)
   .replace(D,THREE.ShaderChunk.lights_fragment_maps.replace('getIBLRadiance( geometry.viewDir, geometry.normal, material.roughness )',`getIBLRadiance( geometry.viewDir, normalize(mix(geometry.normal,normalize(cross(cross(aB,-geometry.viewDir),aB)),${(.5*k).toFixed(3)})), material.roughness )`))};
 m.customProgramCacheKey=()=>LOOK.tier==='low'?'plain':'brushed'+k;return m}

/* ---------- Voronoi fracture ----------
   Every cell is the part of a convex solid that is nearer to its own seed than to any other seed. */
function solidFaces(geo,sx=1,sy=1,sz=1){const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position,F=[];for(let i=0;i<p.count;i+=3)F.push([0,1,2].map(j=>new THREE.Vector3(p.getX(i+j)*sx,p.getY(i+j)*sy,p.getZ(i+j)*sz)));return F}
function voronoi(faces,seeds){const n=new THREE.Vector3(),mid=new THREE.Vector3(),out=[];
 seeds.forEach((s,i)=>{let P=faces.map(f=>({f,cut:0}));
  for(let j=0;j<seeds.length&&P.length;j++){if(j===i)continue;n.copy(seeds[j]).sub(s).normalize();const d=n.dot(mid.copy(s).add(seeds[j]).multiplyScalar(.5)),Q=[],cap=[];
   for(const {f,cut} of P){const o=[];for(let k=0;k<f.length;k++){const a=f[k],b=f[(k+1)%f.length],da=n.dot(a)-d,db=n.dot(b)-d;if(da<=0)o.push(a);if(da*db<0){const c=a.clone().lerp(b,da/(da-db));o.push(c);cap.push(c)}}if(o.length>2)Q.push({f:o,cut})}
   if(cap.length>2){const c=new THREE.Vector3();cap.forEach(p=>c.add(p));c.divideScalar(cap.length);const u=cap[0].clone().sub(c).normalize(),w=new THREE.Vector3().crossVectors(n,u);cap.sort((a,b)=>{const A=Math.atan2(mid.copy(a).sub(c).dot(w),mid.dot(u)),B=Math.atan2(mid.copy(b).sub(c).dot(w),mid.dot(u));return A-B});const L=cap.filter((p,k)=>p.distanceToSquared(cap[(k+1)%cap.length])>1e-9);if(L.length>2)Q.push({f:L,cut:1})}
   P=Q}
  if(P.length>3)out.push(P)});return out}
function fracture(faces,count,seed=1){let q=seed*7919%2147483647;const R=()=>(q=(q*16807)%2147483647)/2147483647,bb=new THREE.Box3();faces.forEach(f=>f.forEach(p=>bb.expandByPoint(p)));
 const seeds=[],c=new THREE.Vector3(),sz=bb.getSize(new THREE.Vector3());bb.getCenter(c);for(let i=0;i<count;i++){const y=R()-.5,a=R()*6.283,r=Math.sqrt(R())*.46*(1-Math.abs(y)*.6);seeds.push(new THREE.Vector3(c.x+Math.cos(a)*r*sz.x,c.y+y*sz.y*.92,c.z+Math.sin(a)*r*sz.z))}
 const P=[],N=[],C=[],A=[],a=new THREE.Vector3(),b=new THREE.Vector3();
 for(const cell of voronoi(faces,seeds)){c.set(0,0,0);let n=0;for(const {f} of cell)for(const p of f){c.add(p);n++}c.divideScalar(n);const r=[R()*2-1,R()*2-1,R()*2-1,R()];
  for(const {f,cut} of cell)for(let k=1;k<f.length-1;k++){a.copy(f[k]).sub(f[0]);b.copy(f[k+1]).sub(f[0]);a.cross(b).normalize();for(const p of [f[0],f[k],f[k+1]]){P.push(p.x,p.y,p.z);N.push(a.x,a.y,a.z);C.push(c.x,c.y,c.z,cut);A.push(...r)}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('aC',new THREE.Float32BufferAttribute(C,4));g.setAttribute('aR',new THREE.Float32BufferAttribute(A,4));return g}
/* uB.x how far the pieces float apart, uB.y seconds since it burst, uB.z height of the ground below the middle, uB.w speed */
function shardMat(m,U){m.onBeforeCompile=s=>{s.uniforms.uB=U.b;s.uniforms.uK=U.k;s.uniforms.uG=U.g;
  s.vertexShader='attribute vec4 aC,aR;uniform vec4 uB;uniform vec3 uK;varying float vCut;vec3 turn(vec3 v,vec3 k,float a){float c=cos(a);return v*c+cross(k,v)*sin(a)+k*dot(k,v)*(1.-c);}\n'+s.vertexShader
   .replace('#include <beginnormal_vertex>',`vCut=aC.w;vec3 sAx=normalize(aR.xyz+1e-3);float sLand=1e3;vec3 sV=normalize(aC.xyz*vec3(1.,.4,1.)+aR.xyz*.35)*uB.w*(.45+aR.w)+uK;sV.y+=uB.w*.45*aR.w;
    if(uB.y>0.){float h=aC.y-uB.z;sLand=(sV.y+sqrt(max(sV.y*sV.y+19.6*h,0.)))/9.8;}float sT=min(uB.y,sLand);float sA=uB.x*(1.2+aR.w*2.)+sT*(5.+7.*aR.w);vec3 objectNormal=turn(normal,sAx,sA);`)
   .replace('#include <begin_vertex>',`vec3 transformed=aC.xyz*(1.+uB.x)+turn(position-aC.xyz,sAx,sA)*(1.-smoothstep(1.3,2.4,uB.y+aR.w*.5));transformed+=sV*sT-vec3(0.,4.9*sT*sT,0.);`);
  s.fragmentShader='uniform vec3 uG;varying float vCut;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat gz=1.-abs(dot(normalize(vViewPosition),normal));totalEmissiveRadiance=mix(totalEmissiveRadiance,uG*(.12+1.25*gz*gz),vCut);')};
 m.customProgramCacheKey=()=>'shard';m.userData.live=1;return m}
const shardU=(glow,w=0)=>({b:{value:new THREE.Vector4(0,0,0,w)},k:{value:new THREE.Vector3()},g:{value:new THREE.Color(glow)}});
// a body that breaks: up to four at once, each one draw call and no work per piece on the processor
const BURST=[];let burstGeo=null;
function shatter(x,y,z,h,glow,kx=0,kz=0,power=2.4,col='#17141d'){if(!burstGeo){burstGeo=fracture(solidFaces(new THREE.IcosahedronGeometry(1,1),.27,.5,.22),72,5);burstGeo.userData.shared=true}
 let b=BURST.find(q=>!q.m.visible);if(!b){if(BURST.length>=4)b=BURST.reduce((p,q)=>q.t>p.t?q:p);else{const U=shardU(glow,power),m=new THREE.Mesh(burstGeo,shardMat(new THREE.MeshStandardMaterial({color:col,roughness:.22,metalness:.3}),U));m.frustumCulled=false;m.castShadow=false;scene.add(m);b={m,U};BURST.push(b)}}
 b.t=.001;b.m.visible=true;b.m.position.set(x,y,z);b.m.scale.setScalar(h);b.m.rotation.y=Math.random()*6.28;b.m.material.color.set(col);b.U.g.value.set(glow).multiplyScalar(2.2);b.g0=b.U.g.value.clone();b.U.b.value.set(0,.001,-y/h+.02,power);const c=Math.cos(b.m.rotation.y),s=Math.sin(b.m.rotation.y);b.U.k.value.set(kx*c-kz*s,1.2,kx*s+kz*c)}
function tickShatter(dt){for(const b of BURST){if(!b.m.visible)continue;b.t+=dt;b.U.b.value.y=b.t;b.U.g.value.copy(b.g0).multiplyScalar(Math.max(.1,1-b.t/1.1));if(b.t>2.5)b.m.visible=false}}

/* ---------- light shafts ---------- */
const SHAFT={u:{uT:LOOK.time}};
function shaftMat(col,k){const m=new THREE.ShaderMaterial({uniforms:{uT:LOOK.time,uC:{value:new THREE.Color(col)},uK:{value:k}},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
 vertexShader:'varying vec2 vU;varying vec3 vN,vV,vP;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 v=viewMatrix*w;vV=-v.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*v;}',
 // the edge of a cone fades out, so it reads as light in the air and not as a surface; dust drifts through it
 fragmentShader:`uniform float uT,uK;uniform vec3 uC;varying vec2 vU;varying vec3 vN,vV,vP;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
 float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){float d=length(vV);float e=abs(dot(normalize(vN),vV/d));float a=e*e*e*smoothstep(0.,.35,vU.y)*smoothstep(1.,.45,vU.y)*smoothstep(.6,3.5,d)*(.55+.75*n(vP*.9+vec3(uT*.12,-uT*.07,uT*.05)));gl_FragColor=vec4(uC*a*uK,1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
 }`});return m}
function shaft(root,x,y0,y1,z,r0,r1,mat,tx=0,tz=0){const g=new THREE.CylinderGeometry(r1,r0,y1-y0,20,1,true);const p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<0){p.setX(i,p.getX(i)+tx);p.setZ(i,p.getZ(i)+tz)}const m=new THREE.Mesh(g,mat);m.position.set(x,(y0+y1)/2,z);m.renderOrder=5;root.add(m);return m}

/* ---------- High: rays from the sun ----------
   What is brighter than white near the sun is smeared away from it. Roofs and people in front cut the rays. */
const QUAD='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
class RaysPass extends THREE.Pass{
 constructor(){super();this.needsSwap=false;const rt=()=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});this.a=rt();this.b=rt();
  this.pick=new THREE.ShaderMaterial({uniforms:{t:{value:null},s:{value:new THREE.Vector4()}},vertexShader:QUAD,fragmentShader:'uniform sampler2D t;uniform vec4 s;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb;float l=max(c.r,max(c.g,c.b));vec2 d=(v-s.xy)*vec2(s.z,1.);gl_FragColor=vec4(c/max(l,1e-3)*min(max(l-.72,0.),2.2)*exp(-dot(d,d)*7.),1.);}',depthTest:false,depthWrite:false});
  this.blur=new THREE.ShaderMaterial({uniforms:{t:{value:null},s:{value:new THREE.Vector4()},k:{value:.5}},vertexShader:QUAD,fragmentShader:'uniform sampler2D t;uniform vec4 s;uniform float k;varying vec2 v;void main(){vec2 d=(s.xy-v)*k/10.;vec3 c=vec3(0.);float w=1.,q=0.;vec2 p=v;for(int i=0;i<10;i++){c+=texture2D(t,p).rgb*w;q+=w;w*=.93;p+=d;}gl_FragColor=vec4(c/q,1.);}',depthTest:false,depthWrite:false});this.fs=new THREE.FullScreenQuad()}
 setSize(w,h){w=Math.max(1,w>>2);h=Math.max(1,h>>2);this.a.setSize(w,h);this.b.setSize(w,h)}
 render(r,w,read){const s=HAZE.scr,u=GRADE_U;if(!s||s.k<=0){u.uR.value=0;return}
  this.pick.uniforms.s.value.set(s.x,s.y,s.a,0);this.blur.uniforms.s.value.set(s.x,s.y,0,0);const go=(m,t,o,k)=>{m.uniforms.t.value=t;if(k)m.uniforms.k.value=k;this.fs.material=m;r.setRenderTarget(o);this.fs.render(r)};
  go(this.pick,read.texture,this.a);go(this.blur,this.a.texture,this.b,.85);go(this.blur,this.b.texture,this.a,.22);u.tR.value=this.a.texture;u.uR.value=s.k}}

/* ---------- High: motion blur per object ----------
   Only people and weapons that move are drawn into a small picture of speeds: where each point is now against
   where it was one frame ago, bones included. The camera runs along with the player, so for them only the way
   the arms, legs and weapon move counts. The picture is then smeared along those speeds. */
const VELV=`uniform mat4 pM,cVP;uniform vec3 own;varying vec4 vA,vB;
#include <common>
#include <skinning_pars_vertex>
#ifdef USE_SKINNING
uniform sampler2D pBones;mat4 pBone(const in float i){float j=i*4.,x=mod(j,float(boneTextureSize)),y=floor(j/float(boneTextureSize)),d=1./float(boneTextureSize);y=d*(y+.5);return mat4(texture2D(pBones,vec2(d*(x+.5),y)),texture2D(pBones,vec2(d*(x+1.5),y)),texture2D(pBones,vec2(d*(x+2.5),y)),texture2D(pBones,vec2(d*(x+3.5),y)));}
#endif
void main(){vec3 transformed=position;vec4 was=vec4(position,1.);
#ifdef USE_SKINNING
 mat4 boneMatX=getBoneMatrix(skinIndex.x),boneMatY=getBoneMatrix(skinIndex.y),boneMatZ=getBoneMatrix(skinIndex.z),boneMatW=getBoneMatrix(skinIndex.w);
 vec4 b=bindMatrix*was;was=bindMatrixInverse*(pBone(skinIndex.x)*b*skinWeight.x+pBone(skinIndex.y)*b*skinWeight.y+pBone(skinIndex.z)*b*skinWeight.z+pBone(skinIndex.w)*b*skinWeight.w);
#endif
#include <skinning_vertex>
 vA=cVP*modelMatrix*vec4(transformed,1.);vB=cVP*(pM*was+vec4(own,0.));gl_Position=vA;}`;
class BlurPass extends THREE.Pass{
 constructor(scene,camera){super();this.scene=scene;this.camera=camera;this.st=new WeakMap();this.sk=new WeakMap();this.cVP=new THREE.Matrix4();this.col=new THREE.Color();this.at=new THREE.Vector3();
  this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
  this.mat=new THREE.ShaderMaterial({uniforms:{t:{value:null},q:{value:this.rt.texture},px:{value:new THREE.Vector2()},bx:{value:new THREE.Vector4()}},vertexShader:QUAD,depthTest:false,depthWrite:false,fragmentShader:`uniform sampler2D t,q;uniform vec2 px;uniform vec4 bx;varying vec2 v;
   void main(){if(v.x<bx.x||v.y<bx.y||v.x>bx.z||v.y>bx.w){gl_FragColor=texture2D(t,v);return;}
    vec4 me=texture2D(q,v);vec2 m=me.xy;float l=dot(m,m);for(int i=0;i<12;i++){float a=float(i)*2.4,r=sqrt(float(i)+.5)*5.;vec2 s=texture2D(q,v+vec2(cos(a),sin(a))*r*px).xy;float d=dot(s,s);if(d>l){l=d;m=s;}}
    vec3 c=texture2D(t,v).rgb,g=vec3(0.);if(l<4e-6){gl_FragColor=vec4(c,1.);return;}
    float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5,w=0.;vec2 e=normalize(m*vec2(1.78,1.))*vec2(.5625,1.)*.0028;for(int i=0;i<10;i++){vec2 p=v+m*((float(i)+.5+n)/10.-.5);float k=step(.5,texture2D(q,p).z)*step(.5,texture2D(q,p+e).z)*step(.5,texture2D(q,p-e).z);g+=texture2D(t,p).rgb*k;w+=k;}
    // the share of the time something was in front of this point: that much of it covers what is behind
    if(w>0.)c=mix(c,g/w,w/10.);gl_FragColor=vec4(c,1.);}`});this.fs=new THREE.FullScreenQuad(this.mat);this.dt=.016;this.last=0}
 setSize(w,h){this.rt.setSize(Math.max(1,w),Math.max(1,h));this.mat.uniforms.px.value.set(1/w,1/h)}
 render(r,write,read){const now=++this.last,dt=LOOK.dt||.016;const cam=this.camera;this.cVP.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
  const L=[],roots=LOOK.movers?LOOK.movers():[],cut=dt>.2,shutter=Math.min(1,.022/Math.max(dt,.001));
  for(const o of roots)if(o&&o.visible)o.traverseVisible(m=>{if(!m.isMesh||!m.geometry.attributes.position||!m.layers.isEnabled(0)||m.material.transparent&&!m.isSkinnedMesh)return;let s=this.st.get(m);
    if(!s){s={w:m.matrixWorld.clone(),v:new THREE.ShaderMaterial({uniforms:{pM:{value:null},own:{value:new THREE.Vector3()},cVP:{value:this.cVP},pBones:{value:null},sh:{value:1}},vertexShader:VELV,side:THREE.DoubleSide,fragmentShader:'uniform float sh;varying vec4 vA,vB;void main(){vec2 d=(vA.xy/vA.w-vB.xy/vB.w)*.5*sh;float l=length(d);d*=min(1.,.022/max(l,1e-5));gl_FragColor=vec4(d,1.,1.);}'}),n:-9};s.v.uniforms.pM.value=s.w;this.st.set(m,s)}
    if(m.skeleton){let k=this.sk.get(m.skeleton);if(!k&&m.skeleton.boneTexture){const t=m.skeleton.boneTexture,a=new Float32Array(m.skeleton.boneMatrices);k=new THREE.DataTexture(a,t.image.width,t.image.height,t.format,THREE.FloatType);k.needsUpdate=true;this.sk.set(m.skeleton,k)}s.v.uniforms.pBones.value=k||null;if(!k)return}
    s.fresh=now-s.n===1;if(o===player||o===player.userData.blade)s.v.uniforms.own.value.copy(player.position).sub(this.at);s.v.uniforms.sh.value=s.fresh&&!cut?shutter:0;L.push([m,s,m.material,m.layers.mask])});
  this.needsSwap=L.length>0;if(!this.needsSwap){this.at.copy(player?player.position:this.at);return}
  // only the part of the picture around the people that move is looked at
  const bx=this.mat.uniforms.bx.value.set(1,1,0,0),V=this.V||(this.V=new THREE.Vector4());for(const o of roots)if(o&&o.visible&&o.isGroup&&o.parent===this.scene){const p=o.position,k=o.scale.y,R=1.9*k;for(let i=0;i<8;i++){V.set(p.x+(i&1?R:-R),p.y+(i&2?2.9*k:-.5),p.z+(i&4?R:-R),1).applyMatrix4(this.cVP);
   if(V.w<.1){bx.set(0,0,1,1);break}const x=V.x/V.w*.5+.5,y=V.y/V.w*.5+.5;bx.x=Math.min(bx.x,x);bx.y=Math.min(bx.y,y);bx.z=Math.max(bx.z,x);bx.w=Math.max(bx.w,y)}}
  this.mat.uniforms.t.value=read.texture;r.getClearColor(this.col);const al=r.getClearAlpha(),au=r.shadowMap.autoUpdate,mask=cam.layers.mask,bg=this.scene.background;
  r.shadowMap.autoUpdate=false;r.setRenderTarget(this.rt);r.setClearColor(0,0);r.clear();
  if(L.length){for(const [m,s] of L){m.material=s.v;m.layers.mask=1<<9}cam.layers.set(9);this.scene.background=null;this.scene.matrixWorldAutoUpdate=false;r.render(this.scene,cam);this.scene.matrixWorldAutoUpdate=true;this.scene.background=bg;cam.layers.mask=mask;for(const [m,s,o,k] of L){m.material=o;m.layers.mask=k}}
  r.setClearColor(this.col,al);r.shadowMap.autoUpdate=au;r.setRenderTarget(this.renderToScreen?null:write);this.fs.render(r);
  const seen=new Set();for(const [m,s] of L){s.w.copy(m.matrixWorld);s.n=now;if(m.skeleton&&!seen.has(m.skeleton)){seen.add(m.skeleton);const k=this.sk.get(m.skeleton);k.image.data.set(m.skeleton.boneMatrices);k.needsUpdate=true}}this.at.copy(player?player.position:this.at)}}
