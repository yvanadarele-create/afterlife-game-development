/* AFTERLIFE look: colour, light and materials shared by every scene. Loaded before world.js.

   - Colours are lit in linear light and shown in sRGB through a soft film curve (`CustomToneMapping`),
     so highlights roll off instead of clipping and skin and gold keep their hue.
   - `scene.environment` holds a small blurred picture of the sky (or of a warm room). Materials only
     use it for reflections; soft ambient light comes from the hemisphere light alone, which keeps the
     cost of a pixel close to what it was.
   - Low quality drops the reflections and the leaf movement, Medium keeps them, High adds bloom and
     film grading in half-float buffers.
   Air: far things take the colour of the sky, glow toward the sun and sink into haze low down (`HAZE`).
   Custom ShaderMaterials must end with #include <tonemapping_fragment> and #include <encodings_fragment>. */
const LOOK={tier:'medium',env:{},envNow:null,time:{value:0},wind:{value:1},gold:[],glass:[],swap:[],extra:[]};

/* ---------- colour ---------- */
/* The air between you and far things. The same sums colour the sky, so towers melt into it without an edge.
   Plain objects on purpose: three.js copies vectors into every material but shares these. */
const HAZE={sun:{x:0,y:1,z:0},up:{x:0,y:1,z:0},col:{x:0,y:0,z:0},k:{x:0,y:-30,z:60},dir:null,scr:null};
const MIE='float mie(float m){return .36/pow(max(1.64-1.6*m,.01),1.5)*.022;}';// light scattered forward by haze (Henyey-Greenstein)
const hzV=window.THREE&&new THREE.Vector3();
function hazeTick(camera){camera.updateMatrixWorld();const e=camera.matrixWorldInverse.elements;HAZE.up.x=e[4];HAZE.up.y=e[5];HAZE.up.z=e[6];HAZE.k.x=camera.matrixWorld.elements[13];if(!HAZE.dir)return;
 hzV.copy(HAZE.dir).transformDirection(camera.matrixWorldInverse);HAZE.sun.x=hzV.x;HAZE.sun.y=hzV.y;HAZE.sun.z=hzV.z;
 // where the sun is on the screen, for the light rays on High
 const z=-hzV.z,s=HAZE.scr||(HAZE.scr={});if(z<.05){s.k=0;return}const p=camera.projectionMatrix.elements;s.x=hzV.x/z*p[0]*.5+.5;s.y=hzV.y/z*p[5]*.5+.5;s.a=camera.aspect;const off=Math.max(Math.abs(s.x-.5),Math.abs(s.y-.5));s.k=(HAZE.rays||0)*Math.min(1,Math.max(0,(1.15-off)/.55))}
const FILM=`
vec3 film(vec3 c){
 float x=min(c.r,min(c.g,c.b));c-=x<.08?x-6.25*x*x:.04;
 float peak=max(c.r,max(c.g,c.b));const float s=.72;if(peak<s)return max(c,vec3(0.));
 float d=1.-s,np=1.-d*d/(peak+d-s);c*=np/peak;
 return mix(vec3(np),c,1./(.15*(peak-np)+1.));}`;
if(window.THREE){
 THREE.ColorManagement.legacyMode=false;
 const C=THREE.ShaderChunk;
 C.tonemapping_pars_fragment=C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',FILM+'\nvec3 CustomToneMapping( vec3 color ) { return film( color * toneMappingExposure ); }');
 // fog belongs in linear light, before the film curve
 C.fog_pars_vertex='#ifdef USE_FOG\n varying vec3 vFogV;\n#endif\n';C.fog_vertex='#ifdef USE_FOG\n vFogV = mvPosition.xyz;\n#endif\n';
 C.fog_pars_fragment=C.fog_pars_fragment.replace('varying float vFogDepth;','varying vec3 vFogV;\n#define vFogDepth (-vFogV.z)\nuniform vec3 hazeSun,hazeUp,hazeCol,hazeK;\n'+MIE);
 for(const k in THREE.ShaderLib){const u=THREE.ShaderLib[k].uniforms;if(u.fogColor)Object.assign(u,{hazeSun:{value:HAZE.sun},hazeUp:{value:HAZE.up},hazeCol:{value:HAZE.col},hazeK:{value:HAZE.k}})}
 C.tonemapping_fragment=`
#ifdef USE_FOG
 #ifdef FOG_EXP2
  float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
 #else
  float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
 #endif
 #if defined( TONE_MAPPING )
  if ( vFogDepth > 30. ) {
   float low = clamp( ( hazeK.y - hazeK.x - dot( vFogV, hazeUp ) ) / hazeK.z, 0., 1. );
   fogFactor = 1. - ( 1. - fogFactor ) * ( 1. - low * low * smoothstep( 40., 170., vFogDepth ) * .9 );
  }
  if ( fogFactor > .002 ) gl_FragColor.rgb = mix( gl_FragColor.rgb, pow( fogColor, vec3( 2.2 ) ) + hazeCol * mie( dot( normalize( vFogV ), hazeSun ) ), fogFactor );
 #else
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
 #endif
#endif
`+C.tonemapping_fragment;
 C.fog_fragment='';
 // reflections only: the diffuse half of the environment is left to the hemisphere light
 C.envmap_physical_pars_fragment=C.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureCubeUV( envMap, worldNormal, 1.0 );','vec4 envMapColor = vec4( 0.0 );');
}
function setupRenderer(r){r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.CustomToneMapping;r.toneMappingExposure=1.06;return r}

/* ---------- reflections ---------- */
const ENV_SKY={day:['#4f7fe8','#ffe6d2','#8d7fb8','#fff2d8',14],dusk:['#3a3590','#ff9d6a','#5a3a70','#ffb070',12],night:['#10164a','#5a3aa0','#140f30','#a8b4ff',4],room:['#6a5a78','#8a7488','#4a3c50','#ffe0b0',5]};
/* Photographs of real light (HDRI) in assets/light, see tools/textures/light_maps.py. Until one has arrived, or
   if it is missing, the reflections come from the simple painted sky below. Last numbers: strength, and how much
   of the game's own colours is mixed in. */
const PHOTO={day:[1.75,.34],dusk:[.8,.3],night:[1.5,.5],room:[.95,.2],forest:[.62,.12]},photo={};ENV_SKY.forest=['#9fc0a0','#dfe8c0','#4a4a34','#fff0c8',6];
function photoFor(kind){if(kind in photo)return photo[kind];photo[kind]=null;new THREE.TextureLoader().load('assets/light/'+kind+'.webp',t=>{t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;photo[kind]=t;const o=LOOK.env[kind];LOOK.env[kind]=null;if(o)LOOK.old=o},undefined,()=>{});return null}
function envMap(renderer,kind){if(LOOK.env[kind])return LOOK.env[kind];const [a,b,c,s,k]=ENV_SKY[kind],ph=photoFor(kind);
 const sc=new THREE.Scene(),B=(col,i)=>new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(i),side:THREE.DoubleSide});
 const dome=new THREE.Mesh(new THREE.SphereGeometry(50,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{a:{value:new THREE.Color(a)},b:{value:new THREE.Color(b)},c:{value:new THREE.Color(c)},t:{value:ph},q:{value:new THREE.Vector2(...(ph?PHOTO[kind]:[0,1]))}},
  vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 a,b,c;uniform vec2 q;uniform sampler2D t;varying vec3 p;void main(){vec3 n=normalize(p),g=n.y>0.?mix(b,a,pow(n.y,.5)):mix(b,c,min(1.,-n.y*3.));if(q.x>0.){vec3 h=texture2D(t,vec2(atan(n.z,n.x)*.1591549+.5,asin(clamp(n.y,-1.,1.))*.3183099+.5)).rgb;h*=h;h*=h;g=mix(h*24.*q.x,g,q.y);}gl_FragColor=vec4(g,1.);}'}));sc.add(dome);
 const at=(w,h,x,y,z,m)=>{const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);q.position.set(x,y,z);q.lookAt(0,0,0);sc.add(q)};
 if(ph&&(kind==='room'||kind==='forest')){}else if(kind==='room'||kind==='forest'){const m=B(s,k);for(const [x,z] of [[-12,-6],[12,-6],[0,14]])at(9,5,x,18,z,m);at(8,14,-26,6,0,B('#cfdcff',2.2));at(8,14,26,6,0,B('#cfdcff',2.2))}
 else{at(12,12,18,30,20,B(s,k));if(!ph)at(26,12,-24,16,18,B(b,1.7));
  const dark=B(c,.8),win=B(kind==='night'?'#ffd9a0':'#ffffff',kind==='night'?1.6:1.05);for(let i=0;i<16;i++){const t=i/16*6.283;at(4+i%3*1.4,9+(i*7)%11,Math.cos(t)*40,2+(i*5)%4,Math.sin(t)*40,i%4===1?win:dark)}}
 const g=new THREE.PMREMGenerator(renderer),old=renderer.toneMapping;renderer.toneMapping=THREE.NoToneMapping;const t=g.fromScene(sc,.02,.1,100).texture;renderer.toneMapping=old;g.dispose();
 sc.traverse(o=>{if(o.geometry){o.geometry.dispose();o.material.dispose()}});return LOOK.env[kind]=t}
function setEnv(renderer,sc,kind){LOOK.want=kind;const t=LOOK.tier==='low'?null:envMap(renderer,kind);if(sc.environment!==t)sc.environment=t;if(LOOK.old&&LOOK.old!==t){LOOK.old.dispose();LOOK.old=null}}

/* ---------- materials ---------- */
// matte painted surface; `e` makes it glow
const TM=(c,e,ei)=>{const m=new THREE.MeshLambertMaterial({color:c});if(e){m.emissive=new THREE.Color(e);m.emissiveIntensity=ei||1}return m};
const SM=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.6,metalness:.05},o||{}));
/* Without reflections metal would turn black, so on Low gold becomes a bright satin paint. */
function goldFor(m,low){m.metalness=low?.25:.92;m.emissiveIntensity=low?.5:.16;m.needsUpdate=true}

/* Trees: a crown of leaf cards. The normals point away from the middle, so light wraps softly around
   the whole crown, and a small wind movement runs in the vertex shader. */
let leafMap=null;
function leafTex(){if(leafMap)return leafMap;const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let i=0;i<150;i++){const a=R()*6.283,r=Math.sqrt(R())*92,px=128+Math.cos(a)*r,py=128+Math.sin(a)*r,l=15+R()*13,v=150+Math.floor(R()*105);
  x.save();x.translate(px,py);x.rotate(a+(R()-.5)*1.6);x.fillStyle=`rgb(${v},${v},${v})`;x.beginPath();x.moveTo(-l,0);x.quadraticCurveTo(0,-l*.62,l,0);x.quadraticCurveTo(0,l*.62,-l,0);x.fill();
  x.strokeStyle=`rgba(255,255,255,.35)`;x.lineWidth=1.2;x.beginPath();x.moveTo(-l*.8,0);x.lineTo(l*.8,0);x.stroke();x.restore()}
 leafMap=new THREE.CanvasTexture(c);leafMap.encoding=THREE.sRGBEncoding;leafMap.anisotropy=2;return leafMap}
const leafGeos={};
function leafGeo(r,n=26){if(LOOK.tier==='low')n=Math.round(n*.6);const key=r+'_'+n;if(leafGeos[key])return leafGeos[key];const P=[],N=[],U=[],C=[],I=[];let s=31;const R=()=>(s=(s*16807)%2147483647)/2147483647;
 const v=new THREE.Vector3(),q=new THREE.Quaternion(),e=new THREE.Euler(),d=new THREE.Vector3();
 for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,a=i*2.39996,k=Math.sqrt(1-y*y),rr=r*(.52+R()*.2);d.set(Math.cos(a)*k,y,Math.sin(a)*k);
  q.setFromUnitVectors(v.set(0,0,1),d);q.multiply(new THREE.Quaternion().setFromEuler(e.set((R()-.5)*1.1,(R()-.5)*1.1,R()*6.283)));const h=r*(n<20?.74:.62+R()*.2),b=P.length/3;
  for(const [u,w] of [[-1,-1],[1,-1],[1,1],[-1,1]]){v.set(u*h,w*h,0).applyQuaternion(q).addScaledVector(d,rr);P.push(v.x,v.y,v.z);const l=v.length()||1;N.push(v.x/l,v.y/l*.8+.25,v.z/l);U.push((u+1)/2,(w+1)/2);const t=.55+.45*Math.min(1,Math.max(0,(v.y/r+1)/1.7));C.push(t,t,t)}
  I.push(b,b+1,b+2,b,b+2,b+3)}
 // a dark core closes the gaps, so only the leaves that face the camera need to be drawn
 const co=new THREE.IcosahedronGeometry(r*.62,1).attributes.position;for(let i=0;i<co.count;i++){const b=P.length/3;v.fromBufferAttribute(co,i);P.push(v.x,v.y,v.z);const l=v.length();N.push(v.x/l,v.y/l*.8+.25,v.z/l);U.push(.42+(i%3)*.08,.45+(i%2)*.1);C.push(.34,.34,.34);I.push(b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.userData.shared=true;return leafGeos[key]=g}
// light that comes through a leaf from behind: warm, and strongest when you look toward the sun
const thinLeaf=f=>f.replace('#include <lights_lambert_pars_fragment>',THREE.ShaderChunk.lights_lambert_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',`reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
 float thru=clamp(-dot(geometry.viewDir,directLight.direction),0.,1.);reflectedLight.directDiffuse+=directLight.color*(.12+1.5*thru*thru*thru)*(1.-dotNL)*BRDF_Lambert(material.diffuseColor)*vec3(1.12,1.05,.62);`));
function windy(m,amp){m.onBeforeCompile=s=>{s.uniforms.uT=LOOK.time;s.uniforms.uW=LOOK.wind;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT,uW;').replace('#include <begin_vertex>',`#include <begin_vertex>
  {vec3 o=vec3(0.);
  #ifdef USE_INSTANCING
   o=instanceMatrix[3].xyz;
  #endif
  float p=dot(o,vec3(.7,.3,.9))+dot(position,vec3(1.3,.9,1.7));transformed+=normal*0.+vec3(sin(uT*1.3+p),sin(uT*1.9+p*1.4)*.5,cos(uT*1.1+p))*${amp.toFixed(3)}*uW;}`);
  // both sides of a leaf are lit like the outside of the crown
  s.fragmentShader=thinLeaf(s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);'))};
 m.customProgramCacheKey=()=>'windy'+amp;return m}
const LEAF=(c,e,ei,map)=>{const m=new THREE.MeshLambertMaterial({color:c,map:map||leafTex(),alphaTest:.45,side:map?THREE.DoubleSide:THREE.FrontSide,vertexColors:true});if(e){m.emissive=new THREE.Color(e);m.emissiveIntensity=(ei||1)*.45}return windy(m,.05)};

// one palm leaf: a strip that arches over, with narrow leaflets painted on it
function frondTex(){if(frondTex.t)return frondTex.t;const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d');for(let i=0;i<46;i++){const y=250-i*5.2,l=62*Math.sin(Math.min(1,(i+5)/14)*1.57)*(1-Math.pow(i/47,3)*.75),v=170+(i%3)*28;x.fillStyle=`rgb(${v},${v},${v})`;for(const s of [-1,1]){x.beginPath();x.moveTo(64,y+5);x.quadraticCurveTo(64+s*l*.6,y-3,64+s*l,y-18);x.quadraticCurveTo(64+s*l*.5,y-8,64,y-5);x.fill()}}x.fillStyle='#e8e2b0';x.fillRect(62,8,4,246);
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return frondTex.t=t}
function frondGeo(){const P=[],N=[],U=[],C=[],I=[],n=6;for(let i=0;i<=n;i++){const t=i/n,y=3.7*Math.sin(t*1.25)/1.25*1.05,z=1.9*t*t,w=.62;for(const k of [-1,0,1]){P.push(k*w,y,z+(k?.16:0));N.push(k*.45,.35,-.8);U.push((k+1)/2,t);const q=.6+.4*t;C.push(q,q,q)}if(i)for(const o of [0,1]){const a=(i-1)*3+o;I.push(a,a+1,a+4,a,a+4,a+3)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);return g}

// what casts the shadow of a leaf crown: a plain ball that is itself never seen
const SHADE=()=>SHADE.m||(SHADE.m=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));

/* ---------- High quality: bloom and film grading ---------- */
const GRADE_U={tDiffuse:{value:null},uE:{value:1.06},uV:{value:.16},tR:{value:null},uR:{value:0}};
const GRADE={uniforms:GRADE_U,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse,tR;uniform float uE,uV,uR;varying vec2 v;${FILM}
 void main(){vec3 c=texture2D(tDiffuse,v).rgb;if(uR>0.)c+=texture2D(tR,v).rgb*uR;c=film(c*uE);float l=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(l),c,1.08);c=mix(c,c*c*(3.-2.*c),.16);vec2 q=v-.5;c*=1.-uV*smoothstep(.2,.75,dot(q,q)*1.6);
  c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`};
function makeComposer(renderer,scene,camera){const s=renderer.getSize(new THREE.Vector2());const rt=new THREE.WebGLRenderTarget(Math.max(1,s.x),Math.max(1,s.y),{type:THREE.HalfFloatType,samples:4});
 const c=new THREE.EffectComposer(renderer,rt);c.addPass(new THREE.RenderPass(scene,camera));c.addPass(new BlurPass(scene,camera));c.addPass(new RaysPass());
 const b=new THREE.UnrealBloomPass(new THREE.Vector2(512,512),.3,.55,.98);[b.renderTargetBright,...b.renderTargetsHorizontal,...b.renderTargetsVertical].forEach(t=>{t.texture.type=THREE.HalfFloatType});c.addPass(b);
 const gr=new THREE.ShaderPass(new THREE.ShaderMaterial(GRADE));gr.uniforms=gr.material.uniforms=GRADE_U;c.addPass(gr);return {composer:c,bloom:b}}
// the film curve runs in the last pass there, so materials must not apply it themselves
function renderHigh(renderer,composer){const t=renderer.toneMapping;renderer.toneMapping=THREE.NoToneMapping;composer.render();renderer.toneMapping=t}

/* ---------- quality ---------- */
function lookQuality(q){LOOK.tier=q;RELIEF.steps.value=q==='high'?8:2;LOOK.extra.forEach(m=>{m.visible=q!=='low'});LOOK.wind.value=q==='low'?0:1;LOOK.gold.forEach(m=>goldFor(m,q==='low'));LOOK.glass.forEach(m=>{m.metalness=q==='low'?.15:.45});LOOK.swap.forEach(o=>{o.m.material=q==='low'?o.lo:o.hi})}

/* ---------- surfaces drawn in code ---------- */
// polished stone slabs with veins and thin gold joints; returns pictures of colour, roughness and height
function marbleSlabs(size,n,base,vein,joint){const c=document.createElement('canvas'),k=document.createElement('canvas'),hc=document.createElement('canvas');c.width=c.height=k.width=k.height=size;hc.width=hc.height=512;const x=c.getContext('2d'),y=k.getContext('2d'),z=hc.getContext('2d'),hw=512/n;z.fillStyle='#000';z.fillRect(0,0,512,512);let s=77;const R=()=>(s=(s*16807)%2147483647)/2147483647;const w=size/n;
 y.fillStyle='#fff';y.fillRect(0,0,size,size);
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){x.save();x.beginPath();x.rect(i*w,j*w,w,w);x.clip();const b=base[Math.floor(R()*base.length)];x.fillStyle=b;x.fillRect(i*w,j*w,w,w);
  for(let q=0;q<7;q++){const px=(i+R())*w,py=(j+R())*w,r=w*(.2+R()*.5),g=x.createRadialGradient(px,py,0,px,py,r);const a=.05+R()*.09;g.addColorStop(0,R()<.5?`rgba(255,255,255,${a})`:`rgba(90,70,140,${a})`);g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(i*w,j*w,w,w)}
  for(let q=0;q<4;q++){let px=(i+R())*w,py=(j+R())*w,a=R()*6.283;x.strokeStyle=vein;x.globalAlpha=.1+R()*.22;x.lineWidth=.6+R()*1.7;x.beginPath();x.moveTo(px,py);for(let t=0;t<16;t++){a+=(R()-.5)*1.1;px+=Math.cos(a)*w*.08;py+=Math.sin(a)*w*.08;x.lineTo(px,py)}x.stroke()}x.globalAlpha=1;x.restore();
  const g=Math.floor(205+R()*50);y.fillStyle=`rgb(${g},${g},${g})`;y.fillRect(i*w,j*w,w,w);
  // every slab lies a little higher or lower, with a rounded edge down to the joint
  const top=205+(g*7%50);for(let q=0;q<6;q++){const v=Math.round(top*Math.sin((q+1)/6*1.57)),e=1.5+q*1.1;z.fillStyle=`rgb(${v},${v},${v})`;z.fillRect(i*hw+e,j*hw+e,hw-2*e,hw-2*e)}}
 for(let i=0;i<=n;i++)for(const [a,b,cw,ch] of [[i*w-2,0,4,size],[0,i*w-2,size,4]]){x.fillStyle=joint;x.fillRect(a,b,cw,ch);y.fillStyle='#888';y.fillRect(a,b,cw,ch)}
 const t=new THREE.CanvasTexture(c),r=new THREE.CanvasTexture(k);t.encoding=THREE.sRGBEncoding;for(const q of [t,r]){q.wrapS=q.wrapT=THREE.RepeatWrapping;q.anisotropy=8}return {map:t,rough:r,height:hc}}
// a soft dark spot under people when real shadows are off
let blobT=null;
function blobShadow(){if(!blobT){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'rgba(20,10,40,.6)');g.addColorStop(.5,'rgba(20,10,40,.28)');g.addColorStop(1,'rgba(20,10,40,0)');x.fillStyle=g;x.fillRect(0,0,64,64);blobT=new THREE.CanvasTexture(c)}
 const m=new THREE.Mesh(blobShadow.g||(blobShadow.g=new THREE.PlaneGeometry(1.05,1.05).rotateX(-Math.PI/2)),blobShadow.m||(blobShadow.m=new THREE.MeshBasicMaterial({map:blobT,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})));
 blobShadow.g.userData.shared=blobShadow.m.userData.shared=true;m.position.y=.03;return m}
// ground cover: thousands of short strokes read as grass or as raked sand from eye height; the picture tiles
function groundTex(base,spots,n,kind='grass'){const S=512,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');let s=13;const R=()=>(s=(s*16807)%2147483647)/2147483647;x.fillStyle=base;x.fillRect(0,0,S,S);
 const wrap=(px,py,r,f)=>{for(const a of [0,-S,S])for(const b of [0,-S,S])if(px+a>-r&&px+a<S+r&&py+b>-r&&py+b<S+r)f(px+a,py+b)};
 for(let i=0;i<26;i++){const px=R()*S,py=R()*S,r=50+R()*90,k=spots[i%2],a=.16+R()*.14;wrap(px,py,r,(u,v)=>{const g=x.createRadialGradient(u,v,0,u,v,r);g.addColorStop(0,k);g.addColorStop(1,k+'00');x.globalAlpha=a;x.fillStyle=g;x.fillRect(u-r,v-r,r*2,r*2)})}
 if(kind==='grass'){for(let i=0;i<n*3;i++){const px=R()*S,py=R()*S,a=-1.57+(R()-.5)*1.5,l=5+R()*10;x.globalAlpha=.25+R()*.4;x.strokeStyle=R()<.22?'#1f5a34':spots[i%2];x.lineWidth=.8+R()*1.1;wrap(px,py,16,(u,v)=>{x.beginPath();x.moveTo(u,v);x.lineTo(u+Math.cos(a)*l,v+Math.sin(a)*l);x.stroke()})}
  for(let i=0;i<n/60;i++){const px=R()*S,py=R()*S,k=spots[2+i%Math.max(1,spots.length-2)];x.globalAlpha=.9;x.fillStyle=k;wrap(px,py,6,(u,v)=>{for(let q=0;q<5;q++){x.beginPath();x.arc(u+Math.cos(q*1.257)*2,v+Math.sin(q*1.257)*2,1.4,0,7);x.fill()}x.fillStyle='#fff4c0';x.beginPath();x.arc(u,v,1.1,0,7);x.fill();x.fillStyle=k})}}
 else for(let i=0;i<n*4;i++){x.globalAlpha=.1+R()*.22;x.fillStyle=R()<.12?'#fff6dc':spots[i%spots.length];const r=.5+R()*1.3;x.beginPath();x.arc(R()*S,R()*S,r,0,7);x.fill()}
 x.globalAlpha=1;const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;t.userData={kind,height:groundHeight(kind,wrap,n)};return t}
/* How high the ground is, for relief(): clumps of grass, or sand in wind ripples with footprints of the wind. The picture tiles. */
function groundHeight(kind,wrap,n){const S=512,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');let s=29;const R=()=>(s=(s*16807)%2147483647)/2147483647;
 if(kind==='sand'){const d=x.createImageData(S,S),P=6.28318/S;for(let j=0;j<S;j++)for(let i=0;i<S;i++){const w=Math.sin(i*P+1)*9+Math.sin(j*P*2+i*P)*7+Math.sin(i*P*3+j*P*2)*3,r=Math.sin((j*P*26)+(i*P*5)+w*.42),a=.5+.5*Math.sin(i*P*2+Math.sin(j*P)*2)*Math.sin(j*P*2+1),v=120+(r>0?r*.8:r)*48*(.35+a*.65)+Math.sin(i*P*2+j*P)*26+(R()-.5)*16,o=(j*S+i)*4;d.data[o]=d.data[o+1]=d.data[o+2]=v;d.data[o+3]=255}x.putImageData(d,0,0)}
 else{x.fillStyle='#4a4a4a';x.fillRect(0,0,S,S);for(let i=0;i<n;i++){const px=R()*S,py=R()*S,r=5+R()*15,v=110+Math.floor(R()*145);x.globalAlpha=.35+R()*.4;wrap(px,py,r,(u,w)=>{const g=x.createRadialGradient(u,w,0,u,w,r);g.addColorStop(0,`rgb(${v},${v},${v})`);g.addColorStop(1,`rgba(${v},${v},${v},0)`);x.fillStyle=g;x.fillRect(u-r,w-r,r*2,r*2)})}x.globalAlpha=1}
 return c}
function barkTex(){if(barkTex.t)return barkTex.t;const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d');x.fillStyle='#c9bcc4';x.fillRect(0,0,64,128);for(let i=0;i<150;i++){const v=Math.floor(90+Math.random()*130);x.strokeStyle=`rgba(${v},${v-12},${v-4},.5)`;x.lineWidth=1+Math.random()*2;const px=Math.random()*64,py=Math.random()*128;x.beginPath();x.moveTo(px,py);x.lineTo(px+(Math.random()-.5)*6,py+12+Math.random()*26);x.stroke()}
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;return barkTex.t=t}
const BARK=c=>new THREE.MeshLambertMaterial({color:c,map:barkTex()});
// walls get darker towards the floor and the ceiling, as in a real room
function wallShade(){if(wallShade.t)return wallShade.t;const c=document.createElement('canvas');c.width=4;c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'#b9b4bc');g.addColorStop(.14,'#f4f2f4');g.addColorStop(.72,'#ffffff');g.addColorStop(.93,'#d8d3da');g.addColorStop(1,'#a49daa');x.fillStyle=g;x.fillRect(0,0,4,128);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return wallShade.t=t}
// a floor that shines on Medium and High, and is plain on Low
function shinyFloor(m,o){const lo=m.material,hi=new THREE.MeshStandardMaterial(Object.assign({color:lo.color,map:lo.map,roughness:.32,metalness:0,envMapIntensity:.8},o||{}));m.material=hi;LOOK.swap.push({m,hi,lo});return m}
