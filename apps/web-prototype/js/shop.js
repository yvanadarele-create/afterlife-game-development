/* ================= SHOP: PREMIUM AND PAID OUTFITS =================
   Talks to api/shop on Vercel. Nobody signs in: each browser makes a random player code, and what was paid for
   belongs to that code. The server decides what a player has; this file only asks and shows. Paying happens on
   Paystack's page, so no card or phone number is ever typed into the game. Paid items only change how you look. */
const SHOP_LS='afterlife.player.v1',PAID=['hero','canaan','nebula','noir'];
let shopInfo=null,shopPics={},shopPicR=null;
function shopCfg(){try{return JSON.parse(localStorage.getItem(SHOP_LS))||{}}catch(e){return {}}}
function shopSet(c){try{localStorage.setItem(SHOP_LS,JSON.stringify(c));return true}catch(e){return false}}
function playerKey(){const c=shopCfg();if(!c.key){c.key=cloudNewKey();shopSet(c)}return c.key}
// the last answer from the server is kept, so paid outfits also work offline until premium ends
function shopYou(){const y=shopCfg().you||{};const on=!!y.premium&&y.until>Date.now();return{premium:on,until:on?y.until:null,bought:y.bought||[],outfits:on?PAID:(y.bought||[])}}
const shopPremium=()=>shopYou().premium,shopOwns=k=>shopYou().outfits.includes(k);
const ownedNow=()=>S.owned.concat(shopYou().outfits.filter(k=>!S.owned.includes(k)));
async function shopCall(method,body){const c=shopCfg(),h={};if(c.key)h['x-player-key']=c.key;if(body)h['content-type']='application/json';
 const r=await cloudFetch('/shop',{method,headers:h,body:body?JSON.stringify(body):undefined});return r}
function shopTake(you){if(!you)return;const c=shopCfg();c.you=you;shopSet(c);shopBadge();shopSync()}
async function shopRefresh(){try{const r=await shopCall('GET');if(r.status!==200||!r.body.items)return null;shopInfo=r.body;if(shopCfg().key)shopTake(r.body.you);return shopInfo}catch(e){return null}}
function shopBadge(){const n=$('hName');if(n)n.classList.toggle('prem',shopPremium())}
/* Called when a life starts or purchases change. The player code travels inside the save of somebody who paid, so a
   cloud save brings their purchases to a new device. An outfit that is no longer theirs goes back to the wardrobe. */
function shopSync(){if(!S)return;const c=shopCfg(),y=c.you||{},has=(y.bought||[]).length||y.until;
 if(has&&c.key)S.pk=c.key;else if(S.pk&&S.pk!==c.key&&/^[A-Z2-7]{32}$/.test(S.pk)){c.key=S.pk;delete c.you;shopSet(c);shopRefresh();return}
 if(PAID.includes(S.look.outfit)&&c.you&&!shopOwns(S.look.outfit)){const o=S.look.outfit;S.look.outfit='street';if(mode==='play')rebuildPlayer();save();toast(t('shop.ended',{o:outName(o)}))}}
// payments that were started here but not confirmed yet (mobile money can take a minute)
function shopWait(ref,on){const c=shopCfg();c.wait=(c.wait||[]).filter(w=>w.ref!==ref&&Date.now()-w.at<3*864e5);if(on)c.wait.push({ref,at:Date.now()});shopSet(c)}
async function shopConfirm(ref){const r=await shopCall('PUT',{reference:ref});if(r.status===404){shopWait(ref,false);return null}if(r.status!==200)return null;const b=r.body;if(b.status!=='pending')shopWait(ref,false);shopTake(b.you);return b}
async function shopConfirmOld(){for(const w of (shopCfg().wait||[]).slice())try{const b=await shopConfirm(w.ref);if(b&&b.status==='paid')toast(t('shop.paidToast',{i:shopItemName(b.sku)}))}catch(e){return}}

const shopItemName=sku=>sku==='premium30'?t('shop.premium'):outName(String(sku).replace('outfit-',''));
const fcfa=n=>new Intl.NumberFormat(I18N.lang==='fr'?'fr-FR':'en-GB').format(n)+' FCFA';
const euros=n=>new Intl.NumberFormat(I18N.lang==='fr'?'fr-FR':'en-GB',{style:'currency',currency:'EUR'}).format(n/655.957);// the franc has a fixed rate to the euro
const shopDate=ms=>new Date(ms).toLocaleDateString(I18N.lang==='fr'?'fr-FR':'en-GB',{day:'numeric',month:'long',year:'numeric'});

/* ---------- pictures: every outfit is shown on the player's own character ---------- */
function shopLook(k){const d=S||loadSave(),L=Object.assign({},d?d.look:CL,{outfit:k,cw:0});delete L.name;return L}
function shopDraw(){if(!CHAR.ready)return;const box=[...document.querySelectorAll('#mbox [data-pic]')];if(!box.length)return;
 try{if(!shopPicR){shopPicR=setupRenderer(new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}));shopPicR.setPixelRatio(1);shopPicR.setSize(320,460,false)}
  const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight('#ffffff','#6a5aa8',.9));for(const [c,i,x,y,z] of [['#fff3e0',1.05,1.2,2.4,3],['#a98cff',.8,-2.6,2,-2],['#ffc27a',.7,2.6,2,-2]]){const l=new THREE.DirectionalLight(c,i);l.position.set(x,y,z);sc.add(l)}
  const cam=new THREE.PerspectiveCamera(26,320/460,.1,20);
  for(const b of box){const k=b.dataset.pic,L=shopLook(k),key=JSON.stringify(L)+(charTex.loaded|0);
   if(shopPics[k]!==undefined&&shopPics[k].key===key){b.src=shopPics[k].url;continue}
   const ch=makeChar(L),h=1.78*(HEIGHT_K[L.height]||1);if(ch.userData.mixer)ch.userData.mixer.update(.6);ch.rotation.y=GAR[k].cape?-.75:.35;sc.add(ch);ch.updateMatrixWorld(true);cam.position.set(0,h*.56,4.35);cam.lookAt(0,h*.5,0);
   shopPicR.render(sc,cam);const url=shopPicR.domElement.toDataURL('image/webp',.9);sc.remove(ch);disposeTree(ch);shopPics[k]={key,url};b.src=url}
 }catch(e){console.warn('[shop] no pictures',e)}}
function shopPicsSoon(){requestAnimationFrame(shopDraw);for(const ms of [900,2500,6000])setTimeout(()=>{if(modalOpen)shopDraw()},ms)}// fabrics arrive one by one

/* ---------- screens ---------- */
async function shopModal(){modal(`<h3>${esc(t('shop.title'))}</h3><p>${esc(t('cloud.checking'))}</p>`);const h=await shopRefresh();if(!modalOpen)return;
 if(!h){modal(`<h3>${esc(t('shop.title'))}</h3><p>${esc(t('shop.offline'))}</p>`+cloudCol(`<button class="btn gold" data-close>${esc(t('ui.close'))}</button>`));return}
 shopConfirmOld().then(()=>{if(modalOpen&&$('shopGrid'))shopScreen()});shopScreen()}
function shopScreen(){const h=shopInfo,y=shopYou(),open=h.state!=='soon',P=h.items.find(i=>i.kind==='premium');
 const price=i=>open?`<div class="sp"><b>${esc(fcfa(i.price))}</b> <small>${esc(t('shop.about',{e:euros(i.price)}))}</small></div>`:'';
 const wear=k=>S&&mode!=='title'?`<button class="btn" data-wearp="${k}" ${S.look.outfit===k?'disabled':''}>${esc(t(S.look.outfit===k?'inv.wearing':'inv.wear'))}</button>`:`<small>${esc(t('shop.yours'))}</small>`;
 const card=i=>{const k=i.outfit,bought=y.bought.includes(k);return`<div class="item shopi"><img data-pic="${k}" alt="${esc(outName(k))}"><b>${esc(outName(k))}</b><span>${esc(t('outfit.'+k+'.d'))}</span>${bought?'':price(i)}${shopOwns(k)?wear(k):''}${!bought&&open?`<button class="btn${shopOwns(k)?'':' gold'}" data-buy="${i.sku}">${esc(t(shopOwns(k)?'shop.keep':'shop.buy'))}</button>`:''}</div>`};
 modal(`<h3>${esc(t('shop.title'))}</h3>${h.state==='test'?`<p class="later" style="display:inline-block">${esc(t('shop.test'))}</p>`:''}${open?'':`<p><b style="color:var(--gold)">${esc(t('shop.soon'))}</b> ${esc(t('shop.soonText'))}</p>`}
  <div class="qcard"><h3>${esc(t('shop.premium'))}</h3><ul><li>${esc(t('shop.p.0'))}</li><li>${esc(t('shop.p.1'))}</li><li>${esc(t('shop.p.2',{n:h.days}))}</li></ul>${y.premium?`<p style="margin:6px 0">${esc(t('shop.until',{d:shopDate(y.until)}))}</p>`:''}${price(P)}${open?`<button class="btn gold" data-buy="${P.sku}" style="margin-top:8px">${esc(t(y.premium?'shop.extend':'shop.get',{n:h.days}))}</button>`:''}</div>
  <div class="grid2" id="shopGrid">${h.items.filter(i=>i.kind==='outfit').map(card).join('')}</div>
  <p style="font-size:13px;opacity:.75;margin-top:12px">${esc(t('shop.fair'))}</p>`+cloudCol(cloudBtn('shCode',t('shop.code'))+`<button class="btn" data-close>${esc(t('ui.close'))}</button>`));
 $('mbox').scrollTop=0;
 $('mbox').querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>shopBuy(b.dataset.buy));
 $('mbox').querySelectorAll('[data-wearp]').forEach(b=>b.onclick=()=>{const s=$('mbox').scrollTop;wearOutfit(b.dataset.wearp);shopScreen();$('mbox').scrollTop=s});
 $('shCode').onclick=shopCode;shopPicsSoon()}
function shopBuy(sku){const i=shopInfo.items.find(x=>x.sku===sku);
 modal(`<h3>${esc(shopItemName(sku))}</h3><p>${esc(t(i.kind==='premium'?'shop.sum.premium':'shop.sum.outfit',{p:fcfa(i.price),n:shopInfo.days}))}</p>
  <div class="field"><label for="shMail">${esc(t('shop.mail'))}</label><input type="email" id="shMail" autocomplete="email" inputmode="email" maxlength="120" class="shin"></div>
  <p style="font-size:13px;opacity:.8">${esc(t('shop.mailWhy'))}</p><p style="font-size:13px;opacity:.8">${esc(t('shop.minor'))}</p><p id="shMsg" role="alert" style="font-size:14px;min-height:1.5em;color:#ffb4b4"></p>`+cloudCol(cloudBtn('shPay',t('shop.pay'),1)+cloudBtn('shBack',t('ui.back'))));
 const m=$('shMail');m.focus();m.onkeydown=e=>{if(e.key!=='Escape')e.stopPropagation();if(e.key==='Enter')$('shPay').click()};$('shBack').onclick=shopScreen;
 $('shPay').onclick=async()=>{const msg=s=>{if($('shMsg'))$('shMsg').textContent=s},email=m.value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){msg(t('shop.err.mail'));return}
  playerKey();if(!shopCfg().key){msg(t('shop.err.storage'));return}// without storage the purchase could not be found again
  const b=$('shPay');b.disabled=true;msg('');
  try{const r=await shopCall('POST',{sku,email});if(r.status===201){shopWait(r.body.reference,true);if(S&&mode==='play')save();location.href=r.body.url;return}
   msg(t({400:'shop.err.mail',409:'shop.err.own',429:'shop.err.slow',503:'shop.err.closed'}[r.status]||'shop.err.net'))}catch(e){msg(t('shop.err.net'))}b.disabled=false}}
// the same purchases on another phone or computer
function shopCode(){const has=!!shopCfg().key;
 modal(`<h3>${esc(t('shop.code'))}</h3><p>${esc(t('shop.codeText'))}</p>${has?`<div class="row" style="border:0"><code id="shKey" class="shkey">•••• •••• •••• ••••</code><span class="seg">${cloudBtn('shShow',t('cloud.show'))}</span></div>`:''}
  <div class="field"><label for="shIn">${esc(t('shop.codeEnter'))}</label><input type="text" id="shIn" autocomplete="off" spellcheck="false" maxlength="48" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" class="shin" style="font-family:ui-monospace,monospace"></div><p id="shMsg" role="alert" style="font-size:14px;min-height:1.5em;color:#ffb4b4"></p>`+cloudCol(cloudBtn('shUse',t('shop.codeUse'),1)+cloudBtn('shBack',t('ui.back'))));
 if(has)$('shShow').onclick=()=>{$('shKey').textContent=cloudPretty(shopCfg().key)};$('shBack').onclick=shopScreen;$('shIn').onkeydown=e=>{if(e.key!=='Escape')e.stopPropagation()};
 $('shUse').onclick=async()=>{const k=cloudClean($('shIn').value);if(k.length!==32){$('shMsg').textContent=t('cloud.err.code');return}
  const old=shopCfg();shopSet({key:k});let y=null;try{const r=await shopCall('GET');y=r.status===200?r.body.you:null}catch(e){}
  if(!y||!(y.premium||y.bought.length)){shopSet(old);if($('shMsg'))$('shMsg').textContent=t(y?'shop.codeNone':'shop.err.net');return}// keep this device's own code
  shopTake(y);toast(t('shop.codeDone'));shopScreen()}}
async function shopReturn(){const q=new URLSearchParams(location.search);if(!q.has('shop'))return;const ref=q.get('reference')||q.get('trxref')||'';history.replaceState(null,'',location.pathname);
 if(!ref)return;const show=(a,b,again)=>{modal(`<h3>${esc(a)}</h3><p>${esc(b)}</p>`+cloudCol((again?cloudBtn('shAgain',t('shop.checkAgain'),1):'')+cloudBtn('shOpen',t('shop.title'),!again)+`<button class="btn" data-close>${esc(t('ui.close'))}</button>`));$('shOpen').onclick=shopModal;if(again)$('shAgain').onclick=check};
 async function check(){modal(`<h3>${esc(t('shop.checking'))}</h3><p>${esc(t('cloud.checking'))}</p>`);let b=null;
  for(let i=0;i<4;i++){try{b=await shopConfirm(ref)}catch(e){b=null}if(b&&b.status!=='pending')break;await new Promise(r=>setTimeout(r,2500))}
  if(b&&b.status==='paid')show(t('shop.thanks'),t(b.sku==='premium30'?'shop.thanks.premium':'shop.thanks.outfit',{i:shopItemName(b.sku)}));
  else if(b&&['failed','abandoned','reversed','refunded'].includes(b.status))show(t('shop.failed'),t('shop.failedText'));
  else if(b&&b.status==='mismatch')show(t('shop.failed'),t('shop.mismatch'));
  else show(t('shop.pending'),t('shop.pendingText'),true)}
 check()}
$('bShop').onclick=()=>{audioInit();shopModal()};$('pShop').onclick=shopModal;
shopBadge();shopReturn();if(shopCfg().key)shopRefresh().then(()=>shopConfirmOld());
