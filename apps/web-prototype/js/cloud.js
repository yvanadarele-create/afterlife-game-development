/* ================= CLOUD SAVES AND FEEDBACK =================
   Talks to the game's own API (api/ on Vercel). No account: turning cloud save on makes a random
   save code, kept in this browser. Typing that code on another device downloads the same save.
   If the API is missing (for example when the game runs from a plain file host), every button
   here says so instead of pretending. All names start with "cloud" to keep the shared scope clean. */
const CLOUD_LS='afterlife.cloud.v1',CLOUD_API='api';
let cloudHealth=null,cloudTimer=null,cloudBusy=false;
function cloudCfg(){try{return JSON.parse(localStorage.getItem(CLOUD_LS))||{}}catch(e){return {}}}
function cloudSetCfg(c){try{localStorage.setItem(CLOUD_LS,JSON.stringify(c))}catch(e){}}
function cloudNewKey(){const a='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',b=crypto.getRandomValues(new Uint8Array(32));return Array.from(b,x=>a[x&31]).join('')}
const cloudPretty=k=>k.match(/.{4}/g).join('-');
const cloudClean=s=>String(s||'').toUpperCase().replace(/[^A-Z2-7]/g,'');
function cloudWhen(ms){try{return new Date(ms).toLocaleString(I18N.lang==='fr'?'fr-FR':'en-GB',{dateStyle:'medium',timeStyle:'short'})}catch(e){return new Date(ms).toISOString()}}
async function cloudFetch(path,opt){const r=await fetch(CLOUD_API+path,Object.assign({cache:'no-store'},opt||{}));let b=null;try{b=await r.json()}catch(e){}return {status:r.status,body:b||{}}}
async function cloudCheck(){if(cloudHealth)return cloudHealth;
 try{const r=await cloudFetch('/health');cloudHealth=r.status===200&&r.body.service==='afterlife-api'?(r.body.storage==='not_configured'?'nostore':'ok'):'none'}catch(e){cloudHealth='none'}
 return cloudHealth}
async function cloudUpload(quiet){const c=cloudCfg();if(!c.on||!c.key||!S||cloudBusy)return false;cloudBusy=true;
 try{const r=await cloudFetch('/save',{method:'PUT',headers:{'content-type':'application/json','x-save-key':c.key},body:JSON.stringify({state:S})});
  if(r.status===200){c.last=r.body.savedAt;c.err=0;cloudSetCfg(c);if(!quiet)toast(t('cloud.uploaded'));return true}
  c.err=(c.err||0)+1;cloudSetCfg(c);if(!quiet)toast(t('cloud.err.'+(r.status===413?'big':r.status===429?'slow':'up')),'bad');return false}
 catch(e){if(!quiet)toast(t('cloud.err.net'),'bad');return false}finally{cloudBusy=false}}
// called by save(): upload at most once a minute while playing
function cloudAfterSave(){const c=cloudCfg();if(!c.on)return;if(cloudTimer)return;const wait=Math.max(5000,60000-(Date.now()-(c.last||0)));
 cloudTimer=setTimeout(()=>{cloudTimer=null;cloudUpload(true)},wait)}
function cloudBtn(id,label,gold){return `<button class="btn${gold?' gold':''}" id="${id}">${esc(label)}</button>`}
function cloudCol(inner){return `<div style="display:flex;flex-direction:column;gap:8px;margin-top:12px">${inner}</div>`}
async function cloudModal(){modal(`<h3>${esc(t('cloud.title'))}</h3><p>${esc(t('cloud.checking'))}</p>`);
 const h=await cloudCheck();const c=cloudCfg();const inGame=!!S&&mode!=='title';
 if(h!=='ok'){modal(`<h3>${esc(t('cloud.title'))}</h3><p>${esc(t(h==='nostore'?'cloud.nostore':'cloud.unavailable'))}</p>`+cloudCol(`<button class="btn gold" data-close>${esc(t('ui.close'))}</button>`));return}
 if(!c.on){modal(`<h3>${esc(t('cloud.title'))}</h3><p>${esc(t('cloud.intro'))}</p><p style="font-size:14px;opacity:.8">${esc(t('cloud.privacy'))}</p>`+cloudCol(
   (inGame?cloudBtn('cOn',t('cloud.turnOn'),1):`<p style="font-size:14px;opacity:.8;margin:0">${esc(t('cloud.startFirst'))}</p>`)+cloudBtn('cHave',t('cloud.haveCode'))+`<button class="btn" data-close>${esc(t('ui.close'))}</button>`));
  if($('cOn'))$('cOn').onclick=async()=>{const n=cloudCfg();n.key=cloudNewKey();n.on=true;cloudSetCfg(n);save();const ok=await cloudUpload(true);if(!ok){n.on=false;cloudSetCfg(n);toast(t('cloud.err.up'),'bad')}else toast(t('cloud.onToast'));cloudModal()};
  $('cHave').onclick=cloudCodeForm;return}
 modal(`<h3>${esc(t('cloud.title'))}</h3><p>${esc(c.last?t('cloud.onLast',{when:cloudWhen(c.last)}):t('cloud.onNever'))}</p>
  <p style="font-size:14px;opacity:.85">${esc(t('cloud.codeHelp'))}</p>
  <div class="row" style="border:0"><code id="cCode" style="font:600 16px/1.4 ui-monospace,monospace;letter-spacing:.04em;user-select:text;-webkit-user-select:text">•••• •••• •••• ••••</code><span class="seg">${cloudBtn('cShow',t('cloud.show'))}${cloudBtn('cCopy',t('cloud.copy'))}</span></div>`+cloudCol(
  (inGame?cloudBtn('cUp',t('cloud.uploadNow'),1):'')+cloudBtn('cDown',t('cloud.download'))+cloudBtn('cOff',t('cloud.turnOff'))+cloudBtn('cDel',t('cloud.delete'))+`<button class="btn" data-close>${esc(t('ui.close'))}</button>`));
 $('cShow').onclick=()=>{$('cCode').textContent=cloudPretty(c.key)};
 $('cCopy').onclick=async()=>{try{await navigator.clipboard.writeText(cloudPretty(c.key));toast(t('cloud.copied'))}catch(e){$('cCode').textContent=cloudPretty(c.key);toast(t('cloud.copyManual'))}};
 if($('cUp'))$('cUp').onclick=async()=>{save();await cloudUpload(false);cloudModal()};
 $('cDown').onclick=()=>cloudFetchAndConfirm(c.key);
 $('cOff').onclick=()=>{const n=cloudCfg();n.on=false;delete n.key;cloudSetCfg(n);toast(t('cloud.offToast'));cloudModal()};
 $('cDel').onclick=()=>{modal(`<h3>${esc(t('cloud.delete'))}</h3><p>${esc(t('cloud.deleteSure'))}</p>`+cloudCol(cloudBtn('cDelYes',t('cloud.deleteYes'),1)+cloudBtn('cDelNo',t('ui.back'))));
  $('cDelNo').onclick=cloudModal;$('cDelYes').onclick=async()=>{try{const r=await cloudFetch('/save',{method:'DELETE',headers:{'x-save-key':c.key}});if(r.status!==200)throw 0;const n=cloudCfg();n.on=false;delete n.key;delete n.last;cloudSetCfg(n);toast(t('cloud.deleted'))}catch(e){toast(t('cloud.err.net'),'bad')}cloudModal()}}}
function cloudCodeForm(){modal(`<h3>${esc(t('cloud.haveCode'))}</h3><p>${esc(t('cloud.enterCode'))}</p>
  <input type="text" id="cIn" autocomplete="off" spellcheck="false" maxlength="48" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX" style="font-family:ui-monospace,monospace;-webkit-user-select:text;user-select:text">
  <p id="cMsg" style="font-size:14px;min-height:1.5em;color:#ffb4b4"></p>`+cloudCol(cloudBtn('cGo',t('cloud.find'),1)+cloudBtn('cBack',t('ui.back'))));
 const inp=$('cIn');inp.focus();inp.onkeydown=e=>{if(e.key!=='Escape')e.stopPropagation();if(e.key==='Enter')$('cGo').click()};
 $('cBack').onclick=cloudModal;
 $('cGo').onclick=()=>{const k=cloudClean(inp.value);if(k.length!==32){$('cMsg').textContent=t('cloud.err.code');return}cloudFetchAndConfirm(k)}}
async function cloudFetchAndConfirm(key){let r;try{r=await cloudFetch('/save',{headers:{'x-save-key':key}})}catch(e){toast(t('cloud.err.net'),'bad');return}
 if(r.status!==200){if($('cMsg'))$('cMsg').textContent=t(r.status===404?'cloud.err.none':r.status===400?'cloud.err.code':'cloud.err.net');else toast(t(r.status===404?'cloud.err.none':'cloud.err.net'),'bad');return}
 const b=r.body,st=migrate(b.state);if(!st){toast(t('cloud.err.broken'),'bad');return}
 modal(`<h3>${esc(t('cloud.found'))}</h3><p>${esc(t('cloud.foundText',{name:b.name||'—',day:b.day||1,when:cloudWhen(b.savedAt)}))}</p><p style="font-size:14px;opacity:.85">${esc(t('cloud.replaceWarn'))}</p>`+cloudCol(cloudBtn('cUse',t('cloud.use'),1)+cloudBtn('cNo',t('ui.back'))));
 $('cNo').onclick=cloudModal;
 $('cUse').onclick=()=>{try{localStorage.setItem(SAVE,JSON.stringify(st))}catch(e){toast(t('err.save'),'bad');return}
  const n=cloudCfg();n.key=key;n.on=true;n.last=b.savedAt;cloudSetCfg(n);
  S=null;closeModal();if(mode!=='title'){closePause();toTitle()}else refreshTitle();toast(t('cloud.loaded'))}}
/* feedback */
function feedbackModal(){let kind='bug';
 modal(`<h3>${esc(t('fb.title'))}</h3><p>${esc(t('fb.sub'))}</p><div class="seg" style="justify-content:flex-start;margin:8px 0">${['bug','idea','other'].map(k=>`<button class="opt${k==='bug'?' on':''}" data-k="${k}">${esc(t('fb.kind.'+k))}</button>`).join('')}</div>
  <textarea id="fbT" maxlength="1000" rows="5" style="width:100%;font:16px Outfit,sans-serif;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:rgba(0,0,0,.3);color:var(--ink);-webkit-user-select:text;user-select:text" placeholder="${esc(t('fb.ph'))}"></textarea>
  <p style="font-size:13px;opacity:.75">${esc(t('fb.privacy'))}</p><p id="fbMsg" style="font-size:14px;min-height:1.4em;color:#ffb4b4"></p>`+cloudCol(cloudBtn('fbGo',t('fb.send'),1)+`<button class="btn" data-close>${esc(t('ui.close'))}</button>`));
 $('mbox').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{kind=b.dataset.k;$('mbox').querySelectorAll('[data-k]').forEach(x=>x.classList.toggle('on',x===b))});
 const ta=$('fbT');ta.focus();ta.onkeydown=e=>{if(e.key!=='Escape')e.stopPropagation()};
 $('fbGo').onclick=async()=>{const text=ta.value.trim();if(text.length<3){$('fbMsg').textContent=t('fb.short');return}
  $('fbGo').disabled=true;
  if(await cloudCheck()!=='ok'){$('fbMsg').textContent=t('fb.unavailable');$('fbGo').disabled=false;return}
  try{const r=await cloudFetch('/feedback',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({kind,text,lang:I18N.lang,area:(typeof AREA!=='undefined'&&AREA)?AREA.id:'',version:'0.3.0'})});
   if(r.status===201){closeModal();toast(t('fb.thanks'))}else{$('fbMsg').textContent=t(r.status===429?'fb.slow':'fb.error');$('fbGo').disabled=false}}
  catch(e){$('fbMsg').textContent=t('fb.error');$('fbGo').disabled=false}}}
$('bCloud').onclick=()=>{audioInit();cloudModal()};
$('pCloud').onclick=cloudModal;$('pFb').onclick=feedbackModal;
