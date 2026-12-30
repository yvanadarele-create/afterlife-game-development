/* AFTERLIFE settings and input bindings. Saved in this browser under afterlife.settings.v1.
   Keys are bound by physical position (KeyboardEvent.code), so WASD becomes ZQSD on a French
   AZERTY keyboard automatically, and the labels shown to the player follow their layout. */
const SETTINGS_KEY='afterlife.settings.v1';
const ACTIONS=['forward','back','left','right','run','walk','jump','interact','quests','character','map','attack','dodge','burst'];
const DEFAULT_BINDS={forward:['KeyW','ArrowUp'],back:['KeyS','ArrowDown'],left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],
 run:['ShiftLeft','ShiftRight'],jump:['Space'],interact:['KeyE','Enter'],quests:['KeyJ'],character:['KeyI'],walk:['KeyC'],map:['KeyM'],attack:['KeyF'],dodge:['KeyQ'],burst:['KeyR']};
const SET_DEFAULTS={lang:null,sens:1,invertY:false,camDist:4.6,master:.8,music:.55,sfx:.8,textSize:'m',hints:true,toggleRun:false,textSpeed:'normal',glow:true,quality:'auto',trackerMin:false,binds:{}};
const SET=(()=>{let s={};try{s=JSON.parse(localStorage.getItem(SETTINGS_KEY))||{}}catch(e){}return Object.assign({},SET_DEFAULTS,s,{binds:Object.assign({},s.binds||{})})})();
function saveSettings(){try{localStorage.setItem(SETTINGS_KEY,JSON.stringify(SET))}catch(e){}}
const TEXT_SIZES={s:.9,m:1,l:1.15,xl:1.3};
function applyTextSize(){document.documentElement.style.setProperty('--ui',TEXT_SIZES[SET.textSize]||1)}
applyTextSize();

/* bindings: the primary key of each action can be remapped; secondary keys (arrows, Enter, right Shift) stay */
const bindsOf=a=>{const d=DEFAULT_BINDS[a];const p=SET.binds[a]||d[0];return[p].concat(d.slice(1).filter(c=>c!==p))};
function actionUsing(code,except){return ACTIONS.find(a=>a!==except&&bindsOf(a).includes(code))}
function rebind(a,code){// returns null on success or an error key
 if(code==='Escape')return'set.bind.reserved';
 const other=actionUsing(code,a);
 if(other){if(bindsOf(other)[0]!==code)return'set.bind.taken';SET.binds[other]=bindsOf(a)[0]}// swap primaries
 SET.binds[a]=code;saveSettings();return null}
function resetBinds(){SET.binds={};saveSettings()}

/* key labels follow the player's keyboard layout when the browser can tell us (Chromium) */
let LAYOUT=null;
if(navigator.keyboard&&navigator.keyboard.getLayoutMap)navigator.keyboard.getLayoutMap().then(m=>{LAYOUT=m;window.dispatchEvent(new Event('afterlife-layout'))}).catch(()=>{});
function keyLabel(code){
 const fixed={Space:'key.space',Enter:'key.enter',ShiftLeft:'key.shift',ShiftRight:'key.shift',ControlLeft:'key.ctrl',ControlRight:'key.ctrl',AltLeft:'key.alt',AltRight:'key.alt',Tab:'key.tab',Escape:'key.esc',Backspace:'key.backspace',CapsLock:'key.caps'};
 if(fixed[code])return t(fixed[code]);
 const arrows={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→'};if(arrows[code])return arrows[code];
 if(LAYOUT&&LAYOUT.get(code))return LAYOUT.get(code).toUpperCase();
 if(/^Key[A-Z]$/.test(code))return code.slice(3);if(/^Digit\d$/.test(code))return code.slice(5);if(/^Numpad/.test(code))return'Num '+code.slice(6);
 return code}
const kbd=(a,cls)=>`<kbd${cls?` class="${cls}"`:''}>${esc(keyLabel(bindsOf(a)[0]))}</kbd>`;
