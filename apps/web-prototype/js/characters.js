/* AFTERLIFE characters: builds a person from a look (see OUTFITS / GAR in world.js). Loaded after world.js.

   chars/female.glb and chars/male.glb hold one body, every hairstyle and garment, morph targets and the
   recorded clips. They are fitted from CC0 MakeHuman assets by tools/characters/build_characters.py.
   Pictures live in chars/tex and load only when somebody wears them. Most are colourless ("dye")
   pictures multiplied by the chosen colour, so one download covers every colourway.
   Custom vertex data: _mask garments covering the skin here, _make lips/blush/eyelids,
   _sway how loosely hair or a skirt hangs, _ao shadow inside the hair. */
const CHAR={ready:false,failed:false,tpl:{},info:{},phase:{}};
function loadCharacters(){
 if(!THREE.GLTFLoader||!THREE.SkeletonUtils){CHAR.failed=true;return Promise.resolve()}
 const ld=new THREE.GLTFLoader();
 // the packed file is less than half the size; browsers that can't unpack it (before 2023) take the plain one
 const raw=f=>fetch(f).then(r=>{if(!r.ok)throw new Error(f+' '+r.status);return r.arrayBuffer()});
 const unpack=b=>{const h=new Uint8Array(b,0,2);return h[0]===31&&h[1]===139?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b};
 const file=f=>typeof DecompressionStream==='undefined'?raw(f):raw(f+'.gz').then(unpack).catch(()=>raw(f));
 const one=(k,f)=>file(f).then(b=>ld.parseAsync(b,'')).then(g=>{g.scene.traverse(o=>{if(o.geometry){o.geometry.userData.shared=true;o.name=o.name.replace(/_\d+$/,"")}});CHAR.tpl[k]=g;CHAR.info[k]=measure(g)});
 return Promise.all([one('F','chars/female.glb'),one('M','chars/male.glb'),fetch('chars/characters.json').then(r=>r.json()).then(j=>{CHAR.man=j})])
  .then(()=>{prepareMotion();['skin_f_l','skin_m_l','skin_f_d','skin_m_d'].forEach(n=>charTex(n));CHAR.ready=true})
  .catch(e=>{console.warn('Character models unavailable, using simple figures.',e);CHAR.failed=true})}
function measure(g){// head landmarks in bind pose, for accessories
 g.scene.updateMatrixWorld(true);const v=new THREE.Vector3();
 const mid=n=>{const o=g.scene.getObjectByName(n);o.geometry.computeBoundingBox();return o.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld)};
 const eL=mid('Eye_L'),eR=mid('Eye_R'),body=g.scene.getObjectByName('Body'),pos=body.geometry.attributes.position;let top=0,half=0;
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(body.matrixWorld);if(v.y>top)top=v.y;if(Math.abs(v.y-eL.y)<.03&&v.z<eL.z-.03)half=Math.max(half,Math.abs(v.x))}
 return {eL,eR,top,half,eye:eL.clone().add(eR).multiplyScalar(.5)}}

/* ---------- pictures ---------- */
const TEXC={};
function charTex(name,data){// data: not a colour (normal map). A grey pixel (clear for hair) stands in until the file arrives.
 if(TEXC[name])return TEXC[name];const c=document.createElement('canvas');c.width=c.height=2;const x=c.getContext('2d');
 if(!/^(hair|locks|lashes|brows|dress)/.test(name)){x.fillStyle=data?'#8080ff':/^skin/.test(name)?'#bcbcbc':'#e4e4e4';x.fillRect(0,0,2,2)}
 const t=new THREE.Texture(c);t.flipY=false;t.anisotropy=4;if(!data)t.encoding=THREE.sRGBEncoding;t.needsUpdate=true;
 if(name==='skin_pores')t.wrapS=t.wrapT=THREE.RepeatWrapping;
 const im=new Image();im.decoding='async';im.onload=()=>{t.dispose();t.image=im;t.needsUpdate=true;charTex.loaded=(charTex.loaded||0)+1};im.src='chars/tex/'+name+'.webp';
 return TEXC[name]=t}
const CLOTH={Denim:['denim_f',1,.9],TeeF:['denim_f',1,.88],DenimM:['denim_m',1,.9],TeeM:['tee_m',1,.88],Shorts:['shorts',1,.9],Sport:['sport',1,.62],Elegant:['elegant',1,.8],Shirt:['shirt',1,.85],
 Jacket:['jacket',1,.78],Suit:['suit',1,.75],DressLace:['dress_lace',0,.7],DressRuffle:['dress_ruffle',0,.62],Sneaker:['sneaker',0,.55],Leather:['leather',1,.4],Shaft:[null,0,.45],Sock:[null,0,.95]};
const EYE_TEX={'#5a3a22':'brown','#2f6fd6':'blue','#2f9e63':'green','#8a4fd8':'violet','#d9a53a':'gold','#c93a5a':'red'};

/* ---------- shading ---------- */
const std=o=>new THREE.MeshStandardMaterial(Object.assign({metalness:0},o));
const DIRECT='reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );';
/* Skin: light bleeds past the shadow edge and turns red there, pores break up the shine, and a faint
   glow at grazing angles stands for the fine hair every face has. That is what removes the plastic look. */
function skinMat(L,fr,aeth){const c=new THREE.Color(L.skin),deep=c.r*.3+c.g*.6+c.b*.1<.2;
 const m=std({color:L.skin,map:charTex(`skin_${fr.toLowerCase()}_${deep?'d':'l'}`),normalMap:charTex('skin_pores',1),roughness:deep?.44:.48});m.normalScale.set(.32,.32);
 const mk=L.makeup,U={uLip:{value:new THREE.Vector4(0,0,0,0)},uBlush:{value:new THREE.Vector4(0,0,0,0)},uLid:{value:new THREE.Vector4(0,0,0,0)}};
 const v4=(u,h,a)=>{const k=new THREE.Color(h);u.value.set(k.r,k.g,k.b,a)};
 if(mk==='Bold lip'){v4(U.uLip,deep?'#8e1638':'#b81f45',.86);v4(U.uBlush,deep?'#a8402e':'#e88276',.2);v4(U.uLid,'#4a2838',.4)}
 else if(mk==='Soft glow'){v4(U.uLip,deep?'#a04a4c':'#d9727a',.6);v4(U.uBlush,deep?'#b8503a':'#f08d84',.32);v4(U.uLid,deep?'#8a5238':'#b98270',.34)}
 else{v4(U.uLip,deep?'#7a3a34':'#c4746a',.22)}
 if(aeth){m.emissive=new THREE.Color('#6d55ff');m.emissiveIntensity=.05}
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 _make;varying vec3 vMake;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMake=_make;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uLip,uBlush,uLid;varying vec3 vMake;')
   .replace('#include <map_fragment>',`vec3 sk=texture2D(map,vUv).rgb*2.;diffuseColor.rgb*=sk;
    diffuseColor.rgb=mix(diffuseColor.rgb,uBlush.rgb*min(sk.g,1.1),vMake.y*uBlush.a);
    diffuseColor.rgb=mix(diffuseColor.rgb,uLid.rgb*min(sk.g,1.1),vMake.z*uLid.a);
    float lipL=clamp(dot(sk,vec3(.33))*1.5,.35,1.15);diffuseColor.rgb=mix(diffuseColor.rgb,uLip.rgb*lipL,vMake.x*uLip.a);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness-vMake.x*(.08+.14*uLip.a);')
   .replace('#include <normal_fragment_maps>',`vec3 mapN=texture2D(normalMap,vUv*26.).xyz*2.-1.;mapN.xy*=normalScale*(1.-vMake.x*.6);normal=perturbNormal2Arb(-vViewPosition,normal,mapN,faceDirection);`)
   .replace('#include <lights_physical_pars_fragment>',THREE.ShaderChunk.lights_physical_pars_fragment.replace(DIRECT,`
    // under the skin red light travels furthest: it sees the smooth shape, blue sees every pore, green is in between
    vec3 Ng=normalize(vNormal);float rs=dot(Ng,directLight.direction),rf=dot(geometry.normal,directLight.direction);vec3 raw=vec3(mix(rf,rs,.85),mix(rf,rs,.4),rf);
    vec3 wr=vec3(.46,.2,.12);vec3 soft=clamp((raw+wr)/(1.+wr),0.,1.);
    // and it shines through thin places (ears, nose, fingers) when the light is behind them
    float thin=pow(clamp(dot(geometry.viewDir,-normalize(directLight.direction+Ng*.35)),0.,1.),3.)*(1.-.75*abs(dot(Ng,geometry.viewDir)));
    reflectedLight.directDiffuse+=(soft+vec3(1.,.24,.1)*thin*.9)*directLight.color*BRDF_Lambert(material.diffuseColor);`))
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    {float g=pow(1.-clamp(dot(geometry.normal,geometry.viewDir),0.,1.),3.);reflectedLight.indirectDiffuse+=irradiance*RECIPROCAL_PI*g*.22*(diffuseColor.rgb+vec3(.06,.02,.015));}`)};
 m.customProgramCacheKey=()=>'skin';return m}
const SWAY_V=['#include <common>\nattribute float _sway;uniform vec3 uSway;uniform float uT;',`#include <skinning_vertex>
 {float w=_sway;vec3 o=uSway*w;o.x+=sin(uT*1.7+position.y*9.)*.012*w;o.z+=cos(uT*1.3+position.x*11.)*.01*w;o.y+=dot(uSway.xz,uSway.xz)*w*1.2;transformed+=o;}`];
/* Fabric: a soft fuzz lit from the side instead of a hard shine. */
const PLAIN=(r,g,b)=>{const k=r+'';if(PLAIN[k])return PLAIN[k];const t=new THREE.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.needsUpdate=true;return PLAIN[k]=t};
function clothMat(name,color,sway){const [tx,nm,ro]=CLOTH[name]||[null,0,.8],m=std({color,roughness:ro,side:THREE.DoubleSide});const lea=name==='Leather'||name==='Shaft'||name==='Sneaker'?0:.5;
 m.map=tx?charTex(tx):PLAIN(255,255,255);m.normalMap=nm?charTex(tx+'_n',1):PLAIN(128,128,255);m.normalScale.set(.9,-.9);// every cloth has both pictures, so they all share one shader
 if(/^Dress/.test(name))m.alphaTest=.5;
 m.onBeforeCompile=s=>{if(sway){s.uniforms.uSway=sway;s.uniforms.uT=LOOK.time;s.vertexShader=s.vertexShader.replace('#include <common>',SWAY_V[0]).replace('#include <skinning_vertex>',SWAY_V[1])}
  s.uniforms.uFuzz={value:lea};s.fragmentShader='uniform float uFuzz;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {float g=pow(1.-clamp(dot(geometry.normal,geometry.viewDir),0.,1.),2.5);reflectedLight.indirectDiffuse+=irradiance*RECIPROCAL_PI*g*uFuzz*(diffuseColor.rgb+.03);}`)};
 m.customProgramCacheKey=()=>'cloth'+(sway?1:0);return m}
/* Hair: strands shine across their length (two shifted bands, one white, one in the hair's colour). */
function hairMat(name,color,sway,hasSway,hasAo){const m=std({color,map:charTex(name.toLowerCase()),roughness:.62,side:THREE.DoubleSide,alphaTest:.5});m.alphaToCoverage=true;
 m.onBeforeCompile=s=>{s.uniforms.uSway=sway;s.uniforms.uT=LOOK.time;let v=s.vertexShader;
  if(hasSway)v=v.replace('#include <common>',SWAY_V[0]).replace('#include <skinning_vertex>',SWAY_V[1]);
  if(hasAo)v=v.replace('#include <common>','#include <common>\nattribute float _ao;varying float vAo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAo=_ao;');s.vertexShader=v;
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+(hasAo?'varying float vAo;':'')+'float strand;')
   .replace('#include <map_fragment>',`vec4 hm=texture2D(map,vUv);strand=hm.r;diffuseColor.rgb*=.12+1.2*hm.r;${hasAo?'diffuseColor.rgb*=.3+.7*vAo;strand*=vAo;':''}
    float ha=hm.a;diffuseColor.a=clamp((ha-.42)/max(fwidth(ha),.12)+.5,0.,1.);`)
   .replace('#include <alphatest_fragment>','if(diffuseColor.a<.12)discard;')
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n'+(name==='Locks'?'normal=normalize(vNormal);':''))// painted locks are lit as one rounded body, whichever way a card faces
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    {vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 a=dFdx(vUv),b=dFdy(vUv);vec3 T=q1*a.x-q0*b.x;T=normalize(T*sign(a.x*b.y-a.y*b.x)+1e-6);
     vec3 N=geometry.normal,V=geometry.viewDir,Ld=directionalLights[0].direction,H=normalize(Ld+V);float j=(strand-.5)*.35;
     float t1=dot(normalize(T+N*(j-.08)),H),t2=dot(normalize(T+N*(j+.16)),H);float s1=pow(max(1.-t1*t1,0.),90.),s2=pow(max(1.-t2*t2,0.),26.);
     float lit=smoothstep(-.25,.5,dot(N,Ld));vec3 lc=directionalLights[0].color*RECIPROCAL_PI;
     reflectedLight.directSpecular+=lc*lit*(s1*.09+s2*.42*(diffuseColor.rgb+.012))*strand;
     float g=pow(1.-clamp(dot(N,V),0.,1.),3.);reflectedLight.indirectDiffuse+=irradiance*RECIPROCAL_PI*g*.35*diffuseColor.rgb;}
    #endif`)};
 m.customProgramCacheKey=()=>'hair'+(hasSway?1:0)+(hasAo?1:0)+(name==='Locks'?1:0);return m}
function eyeMat(L){const m=std({map:charTex('eye_'+(EYE_TEX[L.eyes]||'brown')),color:'#f4f0ee',roughness:.06});m.envMapIntensity=1.3;
 if(!EYE_TEX[L.eyes]){m.color.set(L.eyes).lerp(new THREE.Color('#ffffff'),.4)}return m}

/* ---------- a person ---------- */
const BODYGEO={};
function coveredBody(fr,base,worn){// skin hidden under garments is left out, together with its vertices and morph data
 const man=CHAR.man&&CHAR.man[fr==='M'?'male':'female'],mask=base.attributes._mask;if(!man||!mask)return base;
 let bits=0;worn.forEach(n=>{const k=man.maskBits.indexOf(n);if(k>=0)bits|=1<<k});const key=fr+bits;if(BODYGEO[key])return BODYGEO[key];
 const src=base.index.array,map=new Int32Array(mask.count).fill(-1),from=[],out=[];
 for(let i=0;i<src.length;i+=3){const t=[src[i],src[i+1],src[i+2]];if(t.every(v=>mask.getX(v)&bits))continue;for(const v of t){if(map[v]<0){map[v]=from.length;from.push(v)}out.push(map[v])}}
 const cut=a=>{const n=a.itemSize,F=a.isInterleavedBufferAttribute,A=new (F?a.data.array.constructor:a.array.constructor)(from.length*n),get=['getX','getY','getZ','getW'];
  if(F)from.forEach((v,i)=>{const o=v*a.data.stride+a.offset;for(let k=0;k<n;k++)A[i*n+k]=a.data.array[o+k]});else from.forEach((v,i)=>{for(let k=0;k<n;k++)A[i*n+k]=a.array[v*n+k]});return new THREE.BufferAttribute(A,n,a.normalized)};
 const g=new THREE.BufferGeometry();for(const n in base.attributes)if(n!=='_mask')g.setAttribute(n,cut(base.attributes[n]));
 g.morphAttributes={position:base.morphAttributes.position.map(cut)};g.morphTargetsRelative=base.morphTargetsRelative;g.setIndex(out);
 g.boundingSphere=base.boundingSphere;g.boundingBox=base.boundingBox;g.userData.shared=true;return BODYGEO[key]=g}
/* A person's build and face shape never change while they are on screen, so they are added into the vertices
   once instead of being worked out for every vertex in every frame. Only the moving face stays a morph.
   Each baked geometry also gets `userData.far` and `userData.mid`: the same vertices with
   coarser triangle lists, for people in the distance and for the Low quality setting. */
const LIVE_KEYS=['Blink','Smile','MouthOpen','BrowUp','BrowDown'],BAKED={};
function bakeShape(base,dict,keys,id,cards,skin){const used=Object.keys(dict||{}).filter(k=>keys[k]&&!LIVE_KEYS.includes(k)),key=id+'|'+used.map(k=>k+keys[k]).join();if(BAKED[key])return BAKED[key];
 const g=new THREE.BufferGeometry();for(const n in base.attributes)g.setAttribute(n,base.attributes[n]);g.setIndex(base.index);const M=base.morphAttributes.position,dc={};
 if(M){const p=base.attributes.position,A=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){A[i*3]=p.getX(i);A[i*3+1]=p.getY(i);A[i*3+2]=p.getZ(i)}
  for(const k of used){const m=M[dict[k]],w=keys[k];for(let i=0;i<p.count;i++){A[i*3]+=m.getX(i)*w;A[i*3+1]+=m.getY(i)*w;A[i*3+2]+=m.getZ(i)*w}}g.setAttribute('position',new THREE.BufferAttribute(A,3));
  const live=LIVE_KEYS.filter(k=>dict[k]!==undefined);if(live.length){g.morphAttributes={position:live.map(k=>M[dict[k]])};g.morphTargetsRelative=true;live.forEach((k,i)=>dc[k]=i)}}
 g.boundingSphere=base.boundingSphere||(base.computeBoundingSphere(),base.boundingSphere);g.userData={shared:true,dict:dc,base,cards,skin};return BAKED[key]=g}
/* The coarser versions are made the first time somebody needs one. The triangle list depends only on the original mesh, so everyone shares it. */
const COARSE=new WeakMap();
function lod(g,which){const u=g.userData;if(!u.base||(which==='mid'&&!u.skin))return g;if(u[which])return u[which];
 let c=COARSE.get(u.base);if(!c)COARSE.set(u.base,c={});const f=new THREE.BufferGeometry();for(const n in g.attributes)f.setAttribute(n,g.attributes[n]);
 f.morphAttributes=g.morphAttributes;f.morphTargetsRelative=g.morphTargetsRelative;f.boundingSphere=g.boundingSphere;f.userData=u;f.setIndex(c[which]||(c[which]=coarse(u.base,u.cards,which==='mid'?.013:.034)));return u[which]=f}
function coarse(g,cards,size){// vertices that share a small cube become one; painted hair locks are thinned out instead
 const src=g.index.array,n=g.attributes.position.count,out=[];
 if(cards){for(let i=0;i<src.length;i+=6){if((src[i]>>4)%5<2||src[i]>n-280)for(let k=0;k<6&&i+k<src.length;k++)out.push(src[i+k])}}
 else{const fine=size<.02,keep=new Uint8Array(n);if(fine){// hems and seams stay exactly as they are
   const E=new Map(),e=(a,b)=>{const k=a<b?a*65536+b:b*65536+a;E.set(k,(E.get(k)||0)+1)};for(let i=0;i<src.length;i+=3){e(src[i],src[i+1]);e(src[i+1],src[i+2]);e(src[i+2],src[i])}E.forEach((c,k)=>{if(c===1){keep[Math.floor(k/65536)]=1;keep[k%65536]=1}})}
  const p=g.attributes.position,uv=g.attributes.uv,cell=new Map(),rep=new Int32Array(n),q=v=>Math.round(v/size)+200;
  for(let i=0;i<n;i++){if(keep[i]){rep[i]=i;continue}let k=(q(p.getX(i))*400+q(p.getY(i)))*400+q(p.getZ(i));if(fine&&uv)k=(k*13+Math.round(uv.getX(i)*12))*13+Math.round(uv.getY(i)*12);const h=cell.get(k);if(h===undefined){cell.set(k,i);rep[i]=i}else rep[i]=h}
  const seen=new Set();for(let i=0;i<src.length;i+=3){const a=rep[src[i]],b=rep[src[i+1]],c=rep[src[i+2]];if(a===b||b===c||a===c)continue;const k=a<b&&a<c?(a*65536+b)*32768+c:b<c?(b*65536+c)*32768+a:(c*65536+a)*32768+b;if(seen.has(k))continue;seen.add(k);out.push(a,b,c)}}
 return out}
const HEAD=['Body','Eye_L','Eye_R','Brows','Lashes'];
function wornBy(fr,L){// mesh names of an outfit, with the shirt that belongs under a jacket and what goes inside the shoes
 const gl=(GAR[L.outfit]||GAR.street)[fr].slice();
 for(const o of ['jacket','blazer'])if(gl.includes('outer_'+o)){for(let i=gl.length;i--;)if(gl[i].startsWith('top_'))gl.splice(i,1);gl.push('inner_'+o);if(o==='blazer')gl.push('tie_blazer')}
 if(gl.includes('shoes_boots'))gl.push('sock_boots');else if(!gl.some(g=>/^bottom_(pants|slacks|capri)/.test(g)))gl.push('sock_sneakers');return gl}
/* A cape hangs from both shoulders on the upper spine. It uses the same loose-cloth movement as hair and skirts,
   only more of it toward the hem, so it streams out behind a runner. */
const CAPE={};
function capeGeo(fr){if(CAPE[fr])return CAPE[fr];const nx=18,ny=16,P=[],U=[],W=[],I=[],w0=fr==='M'?.215:.175,d=fr==='M'?.135:.115;
 for(let j=0;j<=ny;j++){const v=j/ny,drop=v*(fr==='M'?1.12:1.05),half=w0+.17*Math.pow(v,.8);for(let i=0;i<=nx;i++){const u=i/nx*2-1,fold=Math.cos(u*15.7)*.02*Math.min(1,v*2.2);
   // over the shoulders at the top, flat across the back further down
   const wrap=Math.pow(Math.abs(u),3)*(.15*(1-v)*(1-v));P.push(u*half,-drop+.035*(1-v)*(1-u*u),-d-.05*Math.sin(Math.min(1,v*3)*1.57)-.13*v*v+wrap+fold);U.push(i/nx,1-v);W.push(Math.pow(v,1.5)*2.6)}}
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;I.push(a,a+1,b,b,a+1,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('_sway',new THREE.Float32BufferAttribute(W,1));g.setIndex(I);g.computeVertexNormals();g.userData.shared=true;return CAPE[fr]=g}
function wearCape(model,color,sway,fr){const bone=model.getObjectByName('spine01'),L=model.getObjectByName('upperarm01L'),R=model.getObjectByName('upperarm01R');if(!bone||!L||!R)return;
 const k=model.scale.x,a=model.worldToLocal(L.getWorldPosition(new THREE.Vector3())),b=model.worldToLocal(R.getWorldPosition(new THREE.Vector3())),y=(a.y+b.y)/2+.045,z=(a.z+b.z)/2;
 const put=(o,x,h,q)=>{o.position.set(x,h,q);model.add(o);o.updateMatrixWorld(true);bone.attach(o)};
 const c=new THREE.Mesh(capeGeo(fr),clothMat('Elegant',color,sway));c.castShadow=true;c.frustumCulled=false;put(c,0,y,z);
 for(const s of [-1,1]){const g=new THREE.Mesh(CAPE.clasp||(CAPE.clasp=new THREE.SphereGeometry(.021,14,10)),GOLD);CAPE.clasp.userData.shared=true;g.scale.z=.5;put(g,s*(fr==='M'?.115:.092),y-.035,z+(fr==='M'?.112:.085))}}
function makeChar(L){if(!CHAR.ready)return makeCharLegacy(L);
 const fr=frameOf(L)==='Masculine'?'M':'F',tpl=CHAR.tpl[fr],info=CHAR.info[fr];
 const root=new THREE.Group(),model=THREE.SkeletonUtils.clone(tpl.scene);root.add(model);model.scale.setScalar(HEIGHT_K[L.height]||1);
 const gar=(GAR[L.outfit]||GAR.street),gl=wornBy(fr,L),cw=CWAYS[L.cw|0],gc=cw?[cw[0],cw[1],cw[2],gar.c[3],cw[0]]:gar.c;
 let hairKey=HAIR_MESH[L.hair]||(fr==='F'?'hair_long':'hair_short');if((fr==='F')!==HAIRS_F.includes(L.hair)&&!(fr==='M'&&L.hair==='Spiked'))hairKey=fr==='F'?'hair_long':'hair_short';
 const aeth=L.species==='Aetherian',glow=(OUTFITS[L.outfit]||{}).glow,sway={value:new THREE.Vector3()};
 const body=L.body==='Classic'?null:(fr==='F'?({Broad:'Athletic'}[L.body]||L.body):({Curvy:'Broad'}[L.body]||L.body));
 const keys={Slim:0,Athletic:0,Curvy:0,Broad:0,Plus:0,FaceSoft:L.face==='Soft'?.8:0,FaceSharp:L.face==='Sharp'?.8:0,NoseSmall:L.features==='Petite nose'?1:0,LipsFull:L.features==='Full lips'?1:0,EarsPointed:aeth?1:0,Smile:.28,Blink:0,MouthOpen:0,BrowUp:0,BrowDown:0};
 if(body)keys[body]=.85;
 const all=[],meshes=[],mats={},drop=[],parts={};let skel=null;
 model.traverse(o=>{if(!o.isMesh)return;const key=o.name;
  if(!(HEAD.includes(key)||key===hairKey||key.startsWith(hairKey+'_')||gl.includes(key))){drop.push(o);return}
  if(o.isSkinnedMesh){if(skel)o.skeleton=skel;else skel=o.skeleton}// one skeleton per person: bones are uploaded once
  const mn=o.material.name,at=o.geometry.attributes;let m;
  if(mn==='Skin'){m=skinMat(L,fr,aeth);o.geometry=coveredBody(fr,o.geometry,gl)}
  else if(mn==='Eye')m=eyeMat(L);
  else if(mn==='Brows'||mn==='Lashes'){m=std({map:charTex(mn.toLowerCase()+'_'+fr.toLowerCase()),roughness:.9,side:THREE.DoubleSide,blending:THREE.CustomBlending,depthWrite:false,alphaTest:.05});o.renderOrder=1;/* not "transparent": three.js would draw it twice and rebuild it every frame */m.color.set(mn==='Lashes'?'#120c10':L.hairColor);if(mn==='Brows')m.color.multiplyScalar(.42)}
  else if(key.startsWith('hair_'))m=hairMat(mn,L.hairColor,sway,!!at._sway,!!at._ao);
  else{const c=/^(top|inner)_/.test(key)?gc[0]:key.startsWith('bottom_')?gc[1]:/^(outer|tie)_/.test(key)?gc[2]:key==='sock_sneakers'?'#f4f2f6':gl.includes('bottom_slacks')&&(mn==='Shaft'||key==='sock_boots')?gc[1]:/* a boot top that peeks out at the ankle looks like the trousers *//^(shoes|sock)_/.test(key)?gc[3]:gc[4]||gc[0];
   m=clothMat(mn,c,at._sway?sway:null);if(key.startsWith('tie_'))m.color.multiplyScalar(.45);if(gar.metal&&/^(dress|outer|shoes)_/.test(key)){m.metalness=LOOK.tier==='low'?.12:gar.metal;m.roughness=.42}if(glow&&/^(dress|outer)_/.test(key)){m.emissive=new THREE.Color(gc[2]);m.emissiveIntensity=.035}}
  const back=mn==='Eye'?3:mn==='Skin'?2:key.startsWith('bottom_')?1:0;if(back){m.polygonOffset=true;m.polygonOffsetFactor=back*2;m.polygonOffsetUnits=back*60}/* skin (and the eyes in it) stays under cloth, waistbands under tops */
  m.name=mn;o.material=m;o.castShadow=!/^(Eye_|Brows|Lashes|inner_|tie_|sock_sneakers)/.test(key);o.receiveShadow=false;mats[mn]=m;(parts[key]=parts[key]||[]).push(o);
  o.geometry=bakeShape(o.geometry,o.morphTargetDictionary,keys,fr+o.geometry.id,mn==='Locks',mn==='Skin');const g=o.geometry;o.morphTargetDictionary=g.userData.dict;o.morphTargetInfluences=Object.keys(g.userData.dict).map(k=>keys[k]||0);
  if(o.morphTargetInfluences.length)meshes.push(o);else o.morphTargetInfluences=undefined;all.push({o,near:o.geometry,shadow:o.castShadow})});
 drop.forEach(o=>o.parent.remove(o));
 // accessories ride on the head bone
 const head=model.getObjectByName('head');model.updateMatrixWorld(true);const k=model.scale.x;
 const atH=(obj,x,y,z)=>{obj.position.set(x,y,z);model.add(obj);obj.updateMatrixWorld(true);head.attach(obj)};
 const E=info.eye,sep=info.eL.x-info.eR.x;
 if(L.acc==='Visor glasses'){const s=sep*1.28,g=new THREE.Mesh(new THREE.CylinderGeometry(s,s*.97,sep*.52,28,1,true,-1.12,2.24),std({color:'#9fe6ff',emissive:'#2f9fd0',emissiveIntensity:.35,roughness:.05,metalness:.3,transparent:true,opacity:.62,side:THREE.DoubleSide}));g.scale.z=.8;atH(g,0,E.y,E.z-.052);
  const r=new THREE.Mesh(new THREE.TorusGeometry(s,.0022,6,40,2.24),GOLD);r.rotation.set(Math.PI/2,0,Math.PI/2-1.12);r.scale.y=.8;atH(r,0,E.y+sep*.27,E.z-.052)}
 if(L.acc==='Gold earrings'){[-1,1].forEach(s=>{const e=new THREE.Mesh(new THREE.TorusGeometry(.011,.0022,8,24),GOLD);e.rotation.y=Math.PI/2-.3*s;atH(e,s*(info.half-.002),E.y-.062,E.z-.085)})}
 if(L.acc==='Halo circlet'){const h=new THREE.Mesh(new THREE.TorusGeometry(.11,.0045,8,48),TM('#fff2b0','#ffd76a',1.4));h.rotation.x=Math.PI/2-.25;atH(h,0,info.top+.06,E.z-.07)}
 if(aeth){const mk=TM('#9fe6ff','#9fe6ff',1.4);[[0,.052],[-.016,.044],[.016,.044]].forEach(p=>{const d=new THREE.Mesh(new THREE.SphereGeometry(.0026,8,6),mk);atH(d,p[0],E.y+p[1],E.z+.004)})}
 if(gar.cape)wearCape(model,gar.cape,sway,fr);
 const blob=blobShadow();blob.visible=false;root.add(blob);
 root.userData={all,far:null,meshes,mats,parts,keys,skinned:true,talk:false,blob,sway:sway.value,look:null,guard:false};
 setupMotion(root,model,fr,L);return root}
