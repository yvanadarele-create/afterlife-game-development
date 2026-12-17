/* AFTERLIFE localization core.
   - Dictionaries live in locales/<lang>.js and register with I18N.add(lang, {key: text}).
   - t(key, vars) looks the key up in the current language, falls back to English, then to a
     readable form of the key (never "undefined"). Missing keys are reported once in the console.
   - {name} placeholders are filled from vars. tn(key, n, vars) picks key.one / key.other with
     Intl.PluralRules, so French "1 nuit / 2 nuits" and English "1 night / 2 nights" both work.
   - Elements with data-i18n (text), data-i18n-aria (aria-label), data-i18n-ph (placeholder) and
     data-i18n-title (title) are filled by I18N.apply(). Listeners run on every language change,
     so the game re-renders live without a restart.
   Adding a language: create locales/<id>.js with the same keys and add it to LANGS. */
const I18N=(()=>{
 const D={},listeners=[],warned=new Set();
 const LANGS=[{id:'en',name:'English',flag:'🇬🇧'},{id:'fr',name:'Français',flag:'🇫🇷'}];
 let lang='en',plural=new Intl.PluralRules('en');
 const add=(l,dict)=>{D[l]=Object.assign(D[l]||{},dict)};
 const fill=(s,v)=>v?s.replace(/\{(\w+)\}/g,(m,k)=>v[k]!==undefined&&v[k]!==null?v[k]:m):s;
 const human=k=>{const p=k.split('.');const s=p[p.length-1].replace(/[_-]/g,' ');return s.charAt(0).toUpperCase()+s.slice(1)};
 function lookup(k){let s=D[lang]&&D[lang][k];if(s!==undefined)return s;
  s=D.en&&D.en[k];if(!warned.has(k)){warned.add(k);console.warn(`[i18n] missing ${s===undefined?'everywhere':lang}: ${k}`)}return s}
 function t(k,v){const s=lookup(k);return s===undefined?human(k):fill(s,v)}
 function tn(k,n,v){const f=plural.select(n);const key=D[lang]&&D[lang][`${k}.${f}`]!==undefined||D.en&&D.en[`${k}.${f}`]!==undefined?`${k}.${f}`:`${k}.other`;return t(key,Object.assign({n},v))}
 const has=k=>!!(D[lang]&&D[lang][k]!==undefined)||!!(D.en&&D.en[k]!==undefined);
 function apply(root){root=root||document;
  root.querySelectorAll('[data-i18n]').forEach(e=>{e.textContent=t(e.dataset.i18n)});
  root.querySelectorAll('[data-i18n-aria]').forEach(e=>e.setAttribute('aria-label',t(e.dataset.i18nAria)));
  root.querySelectorAll('[data-i18n-ph]').forEach(e=>e.setAttribute('placeholder',t(e.dataset.i18nPh)));
  root.querySelectorAll('[data-i18n-title]').forEach(e=>e.setAttribute('title',t(e.dataset.i18nTitle)))}
 function set(l){if(!D[l])l='en';lang=l;plural=new Intl.PluralRules(l);document.documentElement.lang=l;document.title=t('doc.title');apply();listeners.forEach(f=>{try{f(l)}catch(e){console.error(e)}})}
 const detect=()=>{const n=(navigator.languages&&navigator.languages[0]||navigator.language||'en').slice(0,2).toLowerCase();return LANGS.some(x=>x.id===n)?n:'en'};
 return{add,t,tn,has,apply,set,detect,LANGS,get lang(){return lang},onChange:f=>listeners.push(f),dict:l=>D[l]}
})();
const t=I18N.t,tn=I18N.tn;
