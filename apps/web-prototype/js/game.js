/* AFTERLIFE prototype: state, missions, ambitions, tutorial, dialogue, movement, camera, HUD and menus.
   All player-facing text goes through t()/tn() (js/i18n.js); the words live in locales/en.js and locales/fr.js. */

/* ================= STATE ================= */
let S=null;
const SAVE_V=3;
function fresh(look,name){return{v:SAVE_V,name,look,day:1,min:8*60,money:60,energy:90,hunger:75,rep:0,stage:0,qi:0,ambition:null,amb:{},freeNights:0,visited:{},
 tut:{d:{},done:false},skills:Object.fromEntries(SK.map(k=>[k,0])),owned:FREE_OUTFITS().concat(FREE_OUTFITS().includes(look.outfit)?[]:[look.outfit]),cour:{job:null,runs:0,earned:0},job:{hired:false,shifts:0,rank:0},edu:{enrolled:false,lessons:0,passed:false,failDay:0},
 rel:Object.fromEntries(Object.keys(NPCS).map(k=>[k,{v:k==='lio'?-5:0,met:false,last:0,mem:[]}])),food:0,foodOut:null,flags:{},log:[],pos:[0,22],area:'crown',debt:0,run:0,road:{lv:0,best:{},run:null,follow:1}}}
const FREE_OUTFITS=()=>Object.keys(OUTFITS).filter(k=>!OUTFITS[k].npc&&OUTFITS[k].p===0);
function migrate(d){if(!d)return null;
 if(d.v===1){// stage-1 saves: an 8-step main path → missions
  const map=[0,1,1,2,3,4,5,6,7];d.qi=map[Math.min(d.main||0,8)];delete d.main;
  if(d.rel&&d.rel.seren&&d.rel.seren.met)d.flags.welcomed=1;
  d.ambition=null;d.amb={};d.freeNights=0;d.visited={};d.tut={d:{},done:true};d.v=2}
 if(d.v===2){// the Prism Quarter mission is now mission 3; later missions move up by one
  if(d.qi>=2)d.qi++;d.v=3}
 if(d.v!==SAVE_V)return null;roadFix(d);
 d.cour=d.cour||{job:null,runs:0,earned:0};if(d.cour.job)d.cour.job.t0=null;
 d.owned=Array.from(new Set((d.owned||[]).concat(FREE_OUTFITS())));
 d.look.voice=d.look.voice||'Warm';d.area=AREAS[d.area]?d.area:'crown';for(const k in NPCS)if(!d.rel[k])d.rel[k]={v:0,met:false,last:0,mem:[]};d.visited=d.visited||{};d.amb=d.amb||{};d.tut=d.tut||{d:{},done:true};d.tut.d=d.tut.d||{};return d}
const lvl=x=>Math.floor(Math.sqrt(x/12));
const hour=()=>S.min/60;
const fmtT=()=>{const h=Math.floor(S.min/60),m=Math.floor(S.min%60);return t('time.fmt',{d:S.day,hm:`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`})};
function save(){if(!S)return;try{localStorage.setItem(SAVE,JSON.stringify(S));if(typeof cloudAfterSave==='function')cloudAfterSave();const s=$('saved');s.style.opacity=.85;clearTimeout(save.tm);save.tm=setTimeout(()=>s.style.opacity=0,1400)}catch(e){toast(t('err.save'),'bad')}}
function loadSave(){try{return migrate(JSON.parse(localStorage.getItem(SAVE)))}catch(e){return null}}
hot&&hot.snapshot&&hot.snapshot(()=>({S,mode}));
const first=id=>NPCS[id].name.split(' ')[0];
const skillName=k=>t('skill.'+k);
const opt=(cat,v)=>t(`opt.${cat}.${v}`);

/* ================= AUDIO ================= */
let AC=null,master=null,musicBus=null,sfxBus=null,musicT=0,chordI=0;
function audioInit(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.connect(AC.destination);
 musicBus=AC.createGain();sfxBus=AC.createGain();musicBus.connect(master);sfxBus.connect(master);applyVolumes();
 const dl=AC.createDelay();dl.delayTime.value=.33;const fb=AC.createGain();fb.gain.value=.35;dl.connect(fb);fb.connect(dl);dl.connect(musicBus);AC.dly=dl}catch(e){AC=null}}
function applyVolumes(){if(!AC)return;master.gain.value=SET.master*.7;musicBus.gain.value=SET.music;sfxBus.gain.value=SET.sfx}
const CH=[[48,55,64,71],[45,52,60,67,71],[41,48,57,64],[43,50,59,62,66]];
const f=m=>440*Math.pow(2,(m-69)/12);
function tone(freq,t0,dur,type,vol,bus,toDelay){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),lp=AC.createBiquadFilter();o.type=type;o.frequency.value=freq;lp.type='lowpass';lp.frequency.value=nightF>.5?900:1800;
 g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+Math.min(.8,dur*.3));g.gain.exponentialRampToValueAtTime(.0001,t0+dur);o.connect(lp);lp.connect(g);g.connect(bus||sfxBus);if(toDelay)g.connect(AC.dly);o.start(t0);o.stop(t0+dur+.05)}
function musicTick(){if(!AC||SET.music<=0||AC.state!=='running')return;const now=AC.currentTime;if(now<musicT-.2)return;const t0=Math.max(now,musicT);const c=CH[chordI%4];
 c.forEach(n=>{tone(f(n),t0,4.4,'sine',.045,musicBus);tone(f(n)*1.004,t0,4.4,'triangle',.02,musicBus)});tone(f(c[0]-12),t0,4.2,'sine',.07,musicBus);
 const arp=nightF>.5?[0,2,1,3]:[0,1,2,3,2,1,3,2];arp.forEach((k,i)=>tone(f(c[k%c.length]+12),t0+i*(4/arp.length),.6,'triangle',.035,musicBus,true));
 musicT=t0+4;chordI++}
function chime(kind){if(!AC)return;const t0=AC.currentTime;const seq=kind==='quest'?[72,76,79,84]:kind==='coin'?[84,88]:kind==='bad'?[60,56]:kind==='step'?[67]:[79];seq.forEach((n,i)=>tone(f(n),t0+i*.09,.9,'sine',.12,sfxBus))}
function blip(){if(!AC)return;const b={Warm:62,Bright:70,Low:55}[S&&S.look.voice]||62;const t0=AC.currentTime;for(let i=0;i<3;i++)tone(f(b+[0,4,7][i]),t0+i*.06,.15,'sine',.05,sfxBus)}

/* ================= UI HELPERS ================= */
function toast(text,kind){const d=document.createElement('div');d.className='toast card';d.textContent=text;$('toasts').appendChild(d);if(kind)chime(kind);setTimeout(()=>d.remove(),4200);while($('toasts').children.length>3)$('toasts').firstChild.remove()}
let panelOpen=false,panelLock=false,journalOpen=false,pauseOpen=false,settingsOpen=false,lastClose=-9,typeTm=null;
function panel(o){panelOpen=true;$('panel').classList.remove('hide');blip();clearInterval(typeTm);
 const ch=(o.ch||[]).concat(o.noClose?[]:[{t:o.closeT||t('ui.leave'),f:closePanel}]);
 const pb=$('pbox');
 pb.innerHTML=`<div class="who"><h3 id="pTitle">${esc(o.title)}</h3>${o.role?`<span class="role">${esc(o.role)}</span>`:''}</div><div class="txt" id="pTxt"></div>${o.html||''}<div class="ch">${ch.map((c,i)=>`<button class="btn${c.gold?' gold':''}" data-i="${i}" ${c.ok===false?'disabled':''}><span class="n">${i<9?i+1:''}</span><span>${esc(c.t)}${c.sub?`<small style="display:block;opacity:.75;font-weight:400">${esc(c.sub)}</small>`:''}${c.ok===false&&c.why?`<span class="why">— ${esc(c.why)}</span>`:''}</span></button>`).join('')}</div>${ch.length>1&&!isTouch?`<div class="tip">${esc(t('ui.numberTip'))}</div>`:''}`;
 pb.setAttribute('aria-labelledby','pTitle');
 pb.querySelectorAll('.ch .btn').forEach(b=>b.onclick=()=>{const c=ch[+b.dataset.i];if(c.ok===false)return;c.f()});
 typeText($('pTxt'),o.text||'');
 const firstBtn=pb.querySelector('.ch .btn:not(:disabled)');firstBtn&&firstBtn.focus({preventScroll:true});
 if(o.after)o.after()}
function typeText(el,txt){el.setAttribute('aria-label',txt);const sp={instant:0,fast:6,normal:16}[SET.textSpeed]??16;if(!sp||!txt){el.textContent=txt;return}
 let i=0;el.textContent='';el.onclick=()=>{clearInterval(typeTm);el.textContent=txt};
 typeTm=setInterval(()=>{i=Math.min(txt.length,i+2);el.textContent=txt.slice(0,i);if(i>=txt.length)clearInterval(typeTm)},sp)}
function closePanel(){if(panelLock)return;clearInterval(typeTm);panelOpen=false;$('panel').classList.add('hide');lastClose=T;clearHeld();updateHUD()}
function say(title,text,next){panel({title,text,ch:[{t:t('ui.continue'),f:next||closePanel,gold:1}],noClose:1})}
let modalOpen=false;
function modal(html,opts){$('mbox').innerHTML=html;$('modal').classList.remove('hide');modalOpen=true;modal.locked=!!(opts&&opts.locked);
 $('mbox').querySelectorAll('[data-close]').forEach(b=>b.onclick=closeModal);const fb=$('mbox').querySelector('button');fb&&fb.focus({preventScroll:true})}
function closeModal(){if(modal.locked)return;$('modal').classList.add('hide');modalOpen=false}
let bannerTm=null;const bannerQ=[];
function banner(kind,title,sub){bannerQ.push({kind,title,sub});if(!bannerTm)nextBanner()}
function nextBanner(){const b=bannerQ.shift();const el=$('qbanner');if(!b){bannerTm=null;el.classList.add('hide');return}
 el.innerHTML=`<small>${esc(b.kind)}</small><b>${esc(b.title)}</b>${b.sub?`<span>${esc(b.sub)}</span>`:''}`;el.classList.remove('hide');el.style.opacity=1;chime('quest');
 bannerTm=setTimeout(()=>{el.style.opacity=0;bannerTm=setTimeout(nextBanner,500)},3800)}

/* ================= SYSTEMS ================= */
function gain(k,x){const o=lvl(S.skills[k]);S.skills[k]+=x;const n=lvl(S.skills[k]);if(n>o){toast(t('toast.skillUp',{skill:skillName(k),n}),'quest');PATHS.forEach(p=>{if(!S.flags['path_'+p.id]&&pathOpen(p)){S.flags['path_'+p.id]=1;setTimeout(()=>toast(t('toast.path',{name:t('path.'+p.id)}),'quest'),900)}})}}
const pathOpen=p=>Object.entries(p.req).every(([k,v])=>lvl(S.skills[k])>=v);
function money(d){S.money=Math.round(S.money+d);if(d>0)chime('coin')}
function rel(id,d,mem){const r=S.rel[id];r.v=clamp(r.v+d,-100,100);if(mem){r.mem.push({d:S.day,k:mem});S.log.push({d:S.day,k:mem,npc:id})}
 if(d)toast(t('toast.rel',{who:first(id),d:(d>0?'+':'')+d,tier:tier(id)}));
 if(id==='lio'&&r.v>=40&&!S.flags.lioAlly){S.flags.lioAlly=1;r.mem.push({d:S.day,k:'mem.lio.ally'});setTimeout(()=>toast(t('toast.lioAlly'),'quest'),800)}}
function tierId(id){const v=S.rel[id].v;if(id==='lio'&&!S.flags.lioAlly&&v<40&&S.rel.lio.met&&v>-40)return v<10?'rival':'friendlyRival';return v<=-40?'enemy':v<=-10?'rival':v<10?(S.rel[id].met?'acquaintance':'stranger'):v<30?'friend':v<60?'goodFriend':'closeFriend'}
const tier=id=>t('tier.'+tierId(id));
function repCh(d,why){S.rep=clamp(S.rep+d,-100,100);toast(t('toast.rep',{d:(d>0?'+':'')+d,why:why?' · '+t('rep.'+why):''}))}
function pass(mins,{energy=0,hunger=0}={}){S.energy=clamp(S.energy-energy,0,100);S.min+=mins;S.hunger=clamp(S.hunger-mins*.045-hunger,0,100);while(S.min>=1440){S.min-=1440;S.day++}checkMain();updateHUD()}
const needE=n=>S.energy>=n;
const open=(a,b)=>hour()>=a&&hour()<b;
const foodPrice=()=>({exploit:14,fair:6,expose:7,cooperate:8,walked:10}[S.foodOut]||9);
function eat(cost,amt,where){if(S.money<cost)return toast(t('eat.no'),'bad');money(-cost);S.hunger=clamp(S.hunger+amt,0,100);pass(20);toast(t('eat.t',{where,amt}))}
function memo(k,v){S.log.push({d:S.day,k,v})}
function memText(m){if(!m.k)return m.t||'';const v=Object.assign({},m.v);if(v.q)v.q=t(`q.${v.q}.t`);if(v.amb)v.amb=t('amb.'+v.amb);if(v.stage!=null)v.stage=stageName(v.stage);if(v.o)v.o=outName(v.o);if(v.k)v.k=t('food.short.'+v.k);if(v.r)v.r=t('loc.'+v.r);return(m.npc?first(m.npc)+': ':'')+t(m.k,v)}

/* ================= MISSIONS ================= */
/* A mission is a short chain of objectives. Each objective is read from the game state, so progress
   is never out of sync with what the player actually did. Only the current mission is tracked. */
const QUESTS=[
 {id:'welcome',obj:[{id:'talk',done:s=>!!s.flags.welcomed,tg:()=>'seren'}],reward:()=>{S.freeNights=Math.max(S.freeNights,3)}},
 {id:'first',obj:[{id:'checkin',done:s=>!!s.flags.rented,tg:()=>'@home'},{id:'job',done:s=>s.job.hired,tg:()=>sched('kai')?'kai':'@cafe'},{id:'shift',done:s=>s.job.shifts>=1,tg:()=>'@cafe'}],reward:()=>{money(25);gain('Business',6)}},
 {id:'quarter',obj:[{id:'visit',done:s=>!!s.visited.prism,tg:()=>'@bridge'},{id:'deliver',done:s=>s.cour.runs>=1,tg:()=>'@depot'}],reward:()=>{money(30);gain('Physical',6)}},
 {id:'footing',obj:[{id:'save',done:s=>s.money>=120,prog:s=>[Math.min(s.money,120),120],tg:()=>'@cafe'}],reward:()=>gain('Survival',8)},
 {id:'lumen',obj:[{id:'enroll',done:s=>s.edu.enrolled,tg:()=>'@academy'}],reward:()=>gain('Intelligence',6)},
 {id:'bread',obj:[{id:'mira',done:s=>s.food>=1,tg:()=>'mira'},{id:'resolve',done:s=>!!s.foodOut,tg:()=>S.flags.ledger||S.flags.vaskoHint?'mira':'vasko'}],reward:()=>gain('Social',5)},
 {id:'exam',obj:[{id:'lessons',done:s=>s.edu.lessons>=3,prog:s=>[Math.min(s.edu.lessons,3),3],tg:()=>'@academy'},{id:'pass',done:s=>s.edu.passed,tg:()=>'@academy'}],reward:()=>money(30)},
 {id:'weave',obj:[{id:'bond',done:s=>s.rel.seren.v>=25||!!s.flags.weave,prog:s=>[clamp(s.rel.seren.v,0,25),25],tg:()=>'seren'},{id:'ask',done:s=>!!s.flags.weave,tg:()=>'seren'}],reward:()=>gain('Magic',10)}
];
const curQ=()=>S&&S.qi<QUESTS.length?QUESTS[S.qi]:null;
const curObj=q=>q.obj.find(o=>!o.done(S))||q.obj[q.obj.length-1];
const qTitle=q=>t(`q.${q.id}.t`),objText=(q,o)=>t(`q.${q.id}.o.${o.id}`);
function checkMain(){if(!S)return;let moved=false;
 while(S.qi<QUESTS.length&&QUESTS[S.qi].obj.every(o=>o.done(S))){const q=QUESTS[S.qi];S.qi++;q.reward();memo('memo.mission',{q:q.id});
  banner(t('banner.done'),qTitle(q),t('banner.reward',{r:t(`q.${q.id}.r`)}));moved=true;
  const n=curQ();if(n)banner(t('banner.new'),qTitle(n),objText(n,curObj(n)))}
 if(moved){if(S.qi>=2&&S.stage<1)setTimeout(()=>stageUp(1),4800);if(S.qi>=QUESTS.length&&S.stage<2)setTimeout(()=>stageUp(2),4800);save();updateTracker(true)}
 checkAmbition()}
const STAGEP=[0,1,2];
function stageUp(n){if(S.stage>=n)return;S.stage=n;LOOK.pulse=1;/* the great crystal bursts open */memo('memo.chapter',{stage:n});save();
 $('chN').textContent=t('chap.n',{n:['I','II','III','IV','V','VI','VII'][n]});$('chT').textContent=stageName(n);$('chP').textContent=t('chap.p.'+n);
 const c=$('chap');c.classList.remove('hide');c.style.opacity=0;requestAnimationFrame(()=>c.style.opacity=1);chime('quest');
 setTimeout(()=>{c.style.opacity=0;setTimeout(()=>c.classList.add('hide'),1000)},4200);
 if(n>=2){gateBar.material.color.set('#ffe39a');gateBar.material.opacity=.55}}

/* ================= AMBITIONS ================= */
/* The player's chosen life goal. Every ambition is a valid way to "win"; each has a first milestone
   that can be reached in this build, and it can be changed at any time from the character menu. */
const friends=s=>Object.values(s.rel).filter(r=>r.v>=10).length;
const AMBITIONS=[
 {id:'fortune',prog:s=>[Math.min(s.money,300),300]},
 {id:'creator',prog:s=>[s.flags.apprentice?1:0,1]},
 {id:'explorer',prog:s=>[Math.min(Object.keys(s.visited).length,12),12]},
 {id:'scholar',prog:s=>[s.edu.passed?3:Math.min(s.edu.lessons,2)+(s.edu.enrolled?1:0),3]},
 {id:'leader',prog:s=>[clamp(s.rep,0,15),15]},
 {id:'icon',prog:s=>[Math.min(s.owned.length,4),4]},
 {id:'peace',prog:s=>[Math.min(friends(s),3),3]}
];
const ambOf=id=>AMBITIONS.find(a=>a.id===id);
function ambGoal(id){const a=ambOf(id),[x,y]=a.prog(S);return S.amb[id]?t('amb.reached'):t(`amb.${id}.goal`,{a:x,b:y})}
function checkAmbition(){if(!S||!S.ambition||S.amb[S.ambition])return;const a=ambOf(S.ambition),[x,y]=a.prog(S);
 if(x>=y){S.amb[a.id]=1;money(50);memo('memo.ambition',{amb:a.id});banner(t('banner.amb'),t('amb.'+a.id),t('banner.ambReward'));save()}}
function setAmbition(id){const prev=S.ambition;S.ambition=id;if(prev!==id)memo('memo.ambChosen',{amb:id});save();updateHUD();checkAmbition()}
function ambitionChoices(after){return AMBITIONS.map(a=>({t:t('amb.'+a.id),sub:t(`amb.${a.id}.d`),gold:S.ambition===a.id,f:()=>{setAmbition(a.id);after(a.id)}}))}

/* ================= LOCATIONS ================= */
function academy(){
 if(!open(8,18))return panel({title:t('loc.academy'),text:t('academy.closed')});
 const e=S.edu,ch=[];
 if(!e.enrolled)ch.push({t:t('academy.enroll'),ok:S.money>=60,why:t('why.money',{n:60}),gold:1,f:()=>{money(-60);e.enrolled=true;memo('memo.enrolled');checkMain();say(t('loc.academy'),t('academy.r.enroll'),academy)}});
 else{if(e.lessons<LESSONS.length)ch.push({t:t('academy.lesson',{n:e.lessons+1,name:t(`lesson.${e.lessons}.t`)}),ok:needE(15),why:t('why.tired'),gold:1,f:lesson});
  if(e.lessons>=3&&!e.passed)ch.push({t:t('academy.exam'),ok:e.failDay!==S.day,why:t('why.retake'),gold:1,f:exam});
  if(e.lessons>=1)ch.push({t:t('academy.study'),ok:needE(10),why:t('why.tired'),f:()=>{pass(120,{energy:10});gain('Intelligence',12);say(t('academy.library'),t('academy.r.study'),academy)}})}
 panel({title:t('loc.academy'),role:e.passed?t('academy.role.cert'):e.enrolled?t('academy.role.enrolled',{n:e.lessons}):t('academy.role.not'),text:t('academy.text'),ch})}
function lesson(){const i=S.edu.lessons;S.edu.lessons++;pass(120,{energy:15});gain('Intelligence',25);if(S.edu.lessons===2)gain('Magic',6);checkMain();
 say(t('lesson.title',{n:S.edu.lessons,name:t(`lesson.${i}.t`)}),t(`lesson.${i}.x`)+'\n\n'+t('lesson.gain')+(S.edu.lessons===3?'\n\n'+t('lesson.examReady'):''),academy)}
function exam(){let i=0,sc=0;const q=()=>{if(i>=EXAM.length)return done();const Q=EXAM[i];panel({title:t('exam.title',{i:i+1}),text:t(`exam.${i}.q`),noClose:1,ch:[0,1,2].map(k=>({t:t(`exam.${i}.a${k}`),f:()=>{if(k===Q.c)sc++;i++;q()}}))})};
 const done=()=>{pass(90,{energy:10});if(sc>=2){S.edu.passed=true;gain('Intelligence',40);repCh(5,'cert');memo('memo.exam.pass',{sc});rel('seren',8,'mem.seren.exam');checkMain();
   say(t('exam.results'),t('exam.pass',{sc})+(sc===3?' '+t('exam.perfect'):'')+'\n\n'+t('exam.lio'),closePanel)}
  else{S.edu.failDay=S.day;gain('Intelligence',8);memo('memo.exam.fail');say(t('exam.results'),t('exam.fail',{sc}),closePanel)}};
 q()}
function cafe(){
 if(!open(7,21))return panel({title:t('loc.cafe'),text:t('cafe.closed')});
 const j=S.job,ch=[];
 if(!j.hired)ch.push({t:t('cafe.ask'),ok:S.rel.kai.met||!!sched('kai'),why:t('why.kaiAway'),gold:1,f:()=>hire()});
 else ch.push({t:t('cafe.shift',{rank:rankName(j.rank)}),ok:needE(25),why:t('why.tiredWork'),gold:1,f:shift});
 ch.push({t:t('cafe.meal',{p:foodPrice()+2}),ok:S.money>=foodPrice()+2,why:t('why.noMoney'),f:()=>{eat(foodPrice()+2,45,t('loc.cafe'));cafe()}});
 ch.push({t:t('cafe.latte'),ok:S.money>=5,why:t('why.noMoney'),f:()=>{money(-5);S.energy=clamp(S.energy+15,0,100);pass(10);toast(t('cafe.latte.t'));cafe()}});
 panel({title:t('loc.cafe'),role:j.hired?t('cafe.role.hired',{rank:rankName(j.rank),n:j.shifts}):t('cafe.role'),text:t('cafe.text'),ch})}
function hire(){S.job.hired=true;if(!S.rel.kai.met){S.rel.kai.met=true;refreshLabels()}rel('kai',5,'mem.kai.hired');memo('memo.job');checkMain();say(NPCS.kai.name,t('kai.r.hired'),cafe)}
const DRINKS=[{c:'#e9c46a'},{c:'#9b5de5'},{c:'#3ec6e0'},{c:'#e76f51'}];
function shift(){let i=0,sc=0,N=6,tm=null,left=0;const TT=3.6;panelLock=true;
 const next=()=>{clearInterval(tm);if(i>=N)return end();const want=Math.floor(Math.random()*4);left=TT;
  panel({title:t('shift.title',{i:i+1,n:N}),role:t('shift.role',{sc}),text:'',noClose:1,html:`<div class="mg"><div class="order">${esc(t('shift.wants'))} <span class="dot" style="background:${DRINKS[want].c}"></span><b>${esc(t('drink.'+want))}</b></div><div class="bar"><i id="mgT" style="width:100%;background:var(--gold)"></i></div></div>`,
   ch:DRINKS.map((d,k)=>({t:t('drink.'+k),f:()=>{if(k===want){sc++;blip()}else chime('bad');i++;next()}})),
   after:()=>{tm=setInterval(()=>{if(pauseOpen)return;left-=.05;const el=$('mgT');if(el)el.style.width=clamp(left/TT*100,0,100)+'%';if(left<=0){chime('bad');i++;next()}},50)}})};
 const end=()=>{panelLock=false;const base=42+S.job.rank*16,tips=sc*5+Math.floor(lvl(S.skills.Social)*3);money(base+tips);pass(240,{energy:25,hunger:6});S.job.shifts++;
  gain('Business',8+sc*2);gain('Social',6);rel('kai',sc>=5?3:1);memo('memo.shift',{n:S.job.shifts,sc,N});checkMain();
  say(t('shift.doneT'),t('shift.done',{sc,n:N,base,tips})+(sc<=2?'\n\n'+t('shift.rough'):''),closePanel)};
 next()}
function atelier(){
 if(!open(10,20))return panel({title:t('loc.atelier'),text:t('atelier.closed')});
 const ch=Object.entries(OUTFITS).filter(([k,o])=>!o.npc&&o.shop!=='prism'&&o.p>0).map(([k,o])=>{const own=S.owned.includes(k),wear=S.look.outfit===k;
  return own?{t:t(wear?'atelier.wearing':'atelier.wear',{o:outName(k),cat:outCat(k)}),ok:!wear,f:()=>{wearOutfit(k);atelier()}}:{t:t('atelier.buy',{o:outName(k),cat:outCat(k),p:o.p}),ok:S.money>=o.p,why:t('why.noMoney'),f:()=>{money(-o.p);S.owned.push(k);wearOutfit(k);memo('memo.bought',{o:k});gain('Creativity',4);checkAmbition();atelier()}}});
 if(S.flags.apprentice){const pay=40+lvl(S.skills.Creativity)*12;ch.unshift({t:t('atelier.commission',{p:pay}),ok:needE(20),why:t('why.tired'),gold:1,f:()=>{pass(180,{energy:20});money(pay);gain('Creativity',14);gain('Business',8);rel('nova',2);say(t('atelier.commissionT'),t('atelier.r.commission',{p:pay}),atelier)}})}
 ch.push(shopChoice());
 panel({title:t('loc.atelier'),role:t('atelier.role'),text:t('atelier.text'),ch})}
const shopChoice=()=>({t:t('shop.open'),sub:t('shop.openSub'),f:()=>{closePanel();shopModal()}});
function wearOutfit(k){S.look.outfit=k;rebuildPlayer();save()}
function home(){
 const ch=[];
 if(!S.flags.rented){if(S.freeNights>0)ch.push({t:t('home.checkin',{n:S.freeNights}),gold:1,f:()=>{S.flags.rented=true;memo('memo.checkin');checkMain();enterArea('home');say(t('loc.home'),t('home.r.checkin'))}});
  else ch.push({t:t('home.rent'),gold:1,f:()=>{S.flags.rented=true;memo('memo.rented');checkMain();enterArea('home');say(t('loc.home'),t('home.r.rent'))}})}
 else{ch.push({t:t('home.sleep'),gold:1,f:sleep});
  ch.push({t:t('home.nap'),f:()=>{pass(120);S.energy=clamp(S.energy+25,0,100);toast(t('home.nap.t'));home()}});
  ch.push({t:t('home.wardrobe'),f:wardrobe});
  ch.push({t:t('home.edit'),f:()=>{closePanel();openCreator(true)}});
  ch.push({t:t('home.save'),f:()=>{save();toast(t('toast.saved'))}})}
 ch.push({t:t('home.eat',{p:foodPrice()}),ok:S.money>=foodPrice(),why:t('why.noMoney'),f:()=>{eat(foodPrice(),35,t('loc.home'));home()}});
 const role=S.flags.rented?(S.debt?t('home.role.owes',{d:S.debt}):S.freeNights>0?tn('home.role.free',S.freeNights):t('home.role.room')):t('home.role.none');
 panel({title:t('loc.home'),role,text:t(S.flags.rented?'home.text.room':'home.text'),ch})}
function wardrobe(){panel({title:t('wardrobe.title'),role:t('wardrobe.role'),text:t('wardrobe.text'),ch:ownedNow().filter(k=>OUTFITS[k]).map(k=>({t:t(S.look.outfit===k?'wardrobe.wearing':'wardrobe.wear',{o:outName(k)}),ok:S.look.outfit!==k,f:()=>{wearOutfit(k);wardrobe()}})).concat([{t:t('shop.open'),gold:1,f:()=>{closePanel();shopModal()}},{t:t('ui.back'),f:()=>AREA.id==='prism'?lofts():home()}])})}
function sleep(){const msg=[];
 if(S.freeNights>0){S.freeNights--;msg.push(tn('sleep.free',S.freeNights))}
 else{const rent=20;const pay=Math.min(S.money,rent+S.debt);money(-pay);const owed=rent+S.debt-pay;
  if(owed>0){S.debt=owed;msg.push(t('sleep.owe',{d:S.debt}));if(S.debt>=60){S.flags.rented=false;S.debt=0;msg.push(t('sleep.lost'));memo('memo.lostroom')}}
  else{S.debt=0;msg.push(t('sleep.paid',{p:pay}))}}
 advanceTo(7);S.energy=100;S.hunger=clamp(S.hunger-15,5,100);save();
 say(t('sleep.title'),t('sleep.text',{msg:msg.join('\n')}),closePanel)}
function advanceTo(h){let mins=(h*60-S.min+1440)%1440;if(mins<60)mins+=1440;pass(mins)}
function fountain(){
 const ch=[{t:t('fountain.sketch'),ok:needE(5),why:t('why.tired'),f:()=>{pass(60,{energy:5});gain('Creativity',14);say(t('loc.fountain'),t('fountain.r.sketch'),fountain)}},
  {t:t('fountain.rest'),f:()=>{pass(60);S.energy=clamp(S.energy+10,0,100);fountain()}}];
 if(S.flags.weave)ch.splice(1,0,{t:t('fountain.meditate'),ok:needE(5),why:t('why.tired'),gold:1,f:()=>{pass(60,{energy:5});gain('Magic',16);say(t('fountain.weaveT'),t('fountain.r.meditate'),fountain)}});
 if(hour()>=21||hour()<5)ch.push({t:t('fountain.bench'),f:()=>{advanceTo(7);S.energy=60;S.hunger=clamp(S.hunger-15,5,100);gain('Survival',12);memo('memo.bench');save();say(t('sleep.title'),t('fountain.r.bench'),closePanel)}});
 panel({title:t('loc.fountain'),role:t('fountain.role'),text:t('fountain.text'),ch})}
function board(){const ch=[{t:t('board.read'),f:()=>say(t('board.title'),t('board.jobs'),board)}];
 if(S.food>=1&&!S.foodOut)ch.push({t:t(S.flags.ledger?'board.ledger.re':'board.ledger'),gold:!S.flags.ledger,f:()=>{pass(60,{energy:3});if(lvl(S.skills.Intelligence)>=2||S.flags.ledger){if(!S.flags.ledger){S.flags.ledger=1;gain('Intelligence',10);memo('memo.ledger')}
  say(t('board.ledgerT'),t('board.r.ledger'),board)}
  else say(t('board.ledgerT'),t('board.r.ledger.no'),board)}});
 panel({title:t('board.title'),text:t('board.text'),ch})}
const FARE=12;
function gate(){const go=r=>({t:t('gate.go',{place:t('loc.'+r),p:FARE}),ok:S.money>=FARE,why:t('why.money',{n:FARE}),gold:1,f:()=>{money(-FARE);pass(45);memo('memo.travel',{r});enterArea(r);toast(t('toast.arrive',{place:t('loc.'+r)}))}});
 panel({title:t('loc.gate'),role:t('gate.role'),text:t('gate.ferry',{p:FARE})+'\n\n'+t(S.stage>=2?'gate.open':'gate.closed'),
  ch:[go('verdant'),go('azure'),{t:t('gate.go.later',{place:t('loc.ash')}),ok:false,why:t('ui.later')},{t:t('gate.go.later',{place:t('loc.celestial')}),ok:false,why:t('ui.later')}]})}
function ferryBack(){panel({title:t('loc.dock'),role:t('loc.'+AREA.id),text:t('dock.text'),ch:[{t:t('dock.back'),gold:1,f:()=>{pass(45);enterArea('crown',[0,57,Math.PI]);toast(t('toast.arrive',{place:t('loc.crown')}))}}]})}
/* ---- region activities ---- */
function job(title,text,mins,en,pay,gains,back){if(!needE(en))return toast(t('why.tired'),'bad');pass(mins,{energy:en});money(pay);for(const k in gains)gain(k,gains[k]);checkAmbition();say(title,text+'\n'+t('job.pay',{p:pay}),back)}
function elder(){const ch=[{t:t('elder.rest'),f:()=>{pass(60);S.energy=clamp(S.energy+15,0,100);if(S.flags.weave)gain('Magic',8);toast(t('elder.rest.t'));elder()}},
 {t:t('elder.sketch'),ok:needE(5),why:t('why.tired'),f:()=>{pass(60,{energy:5});gain('Creativity',12);say(t('loc.elder'),t('elder.r.sketch'),elder)}}];
 panel({title:t('loc.elder'),role:t('loc.verdant'),text:t('elder.text'),ch})}
function village(){const p=6;panel({title:t('loc.village'),role:t('loc.verdant'),text:t('village.text'),ch:[{t:t('village.fruit',{p}),ok:S.money>=p,why:t('why.noMoney'),f:()=>{eat(p,30,t('loc.village'));village()}}]})}
function windmill(){panel({title:t('loc.windmill'),role:t('loc.verdant'),text:t('windmill.text'),ch:[{t:t('windmill.help'),ok:needE(15),why:t('why.tired'),gold:1,f:()=>job(t('loc.windmill'),t('windmill.r'),120,15,24,{Physical:10,Business:4},windmill)}]})}
function greenhouse(){panel({title:t('loc.greenhouse'),role:t('loc.verdant'),text:t('greenhouse.text'),ch:[{t:t('greenhouse.help'),ok:needE(12),why:t('why.tired'),gold:1,f:()=>job(t('loc.greenhouse'),t('greenhouse.r'),120,12,22,{Survival:8,Intelligence:4},greenhouse)}]})}
function beachbar(){const p=foodPrice()+3;panel({title:t('loc.beachbar'),role:t('loc.azure'),text:t('beachbar.text'),ch:[
 {t:t('beachbar.shift'),ok:needE(20),why:t('why.tired'),gold:1,f:()=>job(t('loc.beachbar'),t('beachbar.r'),180,20,34,{Social:8,Business:5},beachbar)},
 {t:t('beachbar.eat',{p}),ok:S.money>=p,why:t('why.noMoney'),f:()=>{eat(p,45,t('loc.beachbar'));beachbar()}},
 {t:t('beachbar.coco'),ok:S.money>=4,why:t('why.noMoney'),f:()=>{money(-4);S.energy=clamp(S.energy+12,0,100);pass(10);toast(t('beachbar.coco.t'));beachbar()}}]})}
function lighthouse(){panel({title:t('loc.lighthouse'),role:t('loc.azure'),text:t('lighthouse.text'),ch:[{t:t('lighthouse.climb'),ok:needE(8),why:t('why.tired'),gold:1,f:()=>{pass(60,{energy:8});gain('Creativity',10);gain('Physical',4);say(t('loc.lighthouse'),t('lighthouse.r'),lighthouse)}}]})}
function lagoon(){panel({title:t('loc.lagoon'),role:t('loc.azure'),text:t('lagoon.text'),ch:[{t:t('lagoon.swim'),ok:needE(10),why:t('why.tired'),gold:1,f:()=>{pass(60,{energy:10});gain('Physical',12);say(t('loc.lagoon'),t('lagoon.r'),lagoon)}}]})}
function cove(){panel({title:t('loc.cove'),role:t('loc.azure'),text:t('cove.text'),ch:[{t:t('cove.watch'),f:()=>{pass(60);S.energy=clamp(S.energy+10,0,100);if(S.flags.weave)gain('Magic',6);toast(t('cove.watch.t'));cove()}}]})}
function library(){if(!S.edu.enrolled)return panel({title:t('academy.library'),role:t('loc.academy'),text:t('academy.libOnly')});
 panel({title:t('academy.library'),role:t('loc.academy'),text:t('academy.libText'),ch:[{t:t('academy.study'),ok:needE(10),why:t('why.tired'),gold:1,f:()=>{pass(120,{energy:10});gain('Intelligence',12);say(t('academy.library'),t('academy.r.study'),library)}}]})}
function kitchen(){const p=foodPrice();panel({title:t('spot.kitchen'),role:t('loc.home'),text:t('kitchen.text'),ch:[{t:t('home.eat',{p}),ok:S.money>=p,why:t('why.noMoney'),gold:1,f:()=>{eat(p,35,t('loc.home'));kitchen()}}]})}
/* ---- the Prism Quarter ---- */
function boutique(){const ch=Object.entries(OUTFITS).filter(([k,o])=>o.shop==='prism').map(([k,o])=>{const own=S.owned.includes(k),wear=S.look.outfit===k;
  return own?{t:t(wear?'atelier.wearing':'atelier.wear',{o:outName(k),cat:outCat(k)}),ok:!wear,f:()=>{wearOutfit(k);boutique()}}:{t:t('atelier.buy',{o:outName(k),cat:outCat(k),p:o.p}),ok:S.money>=o.p,why:t('why.noMoney'),f:()=>{money(-o.p);S.owned.push(k);wearOutfit(k);memo('memo.bought',{o:k});checkAmbition();boutique()}}});
 ch.push(shopChoice());ch.push({t:t('boutique.colours'),sub:t('boutique.colours.d'),gold:1,f:colours});
 panel({title:t('loc.boutique'),role:t('loc.prism'),text:t('boutique.text'),ch})}
function colours(){panel({title:t('boutique.colours'),role:t('loc.boutique'),text:t('boutique.colours.t',{o:outName(S.look.outfit)}),
 ch:CWAYS.map((c,i)=>({t:t(((S.look.cw|0)===i)?'cw.wearing':'cw.wear',{c:t('cw.'+i)}),ok:(S.look.cw|0)!==i,f:()=>{S.look.cw=i;rebuildPlayer();save();colours()}})).concat([{t:t('ui.back'),f:boutique}])})}
const SALON={style:20,colour:12};
function salon(){const fr=frameOf(S.look)==='Masculine'?HAIRS_M:HAIRS_F;
 panel({title:t('loc.salon'),role:t('loc.prism'),text:t('salon.text',{a:SALON.style,b:SALON.colour}),ch:[
  {t:t('salon.style',{p:SALON.style}),gold:1,ok:S.money>=SALON.style,why:t('why.noMoney'),f:()=>panel({title:t('salon.style.t'),role:t('loc.salon'),text:t('salon.pick'),
   ch:fr.map(h=>({t:S.look.hair===h?t('salon.current',{h:opt('hair',h)}):opt('hair',h),ok:S.look.hair!==h,f:()=>{money(-SALON.style);S.look.hair=h;rebuildPlayer();pass(45);gain('Creativity',2);save();say(t('loc.salon'),t('salon.r.style',{h:opt('hair',h)}),salon)}})).concat([{t:t('ui.back'),f:salon}])})},
  {t:t('salon.colour',{p:SALON.colour}),ok:S.money>=SALON.colour,why:t('why.noMoney'),f:()=>panel({title:t('salon.colour.t'),role:t('loc.salon'),text:t('salon.pick'),
   ch:HAIRC.map((c,i)=>({t:t('salon.shade.'+i)+(S.look.hairColor===c?' ✓':''),ok:S.look.hairColor!==c,f:()=>{money(-SALON.colour);S.look.hairColor=c;rebuildPlayer();pass(30);save();say(t('loc.salon'),t('salon.r.colour'),salon)}})).concat([{t:t('ui.back'),f:salon}])})}]})}
function gym(){const ch=[{t:t('gym.train',{p:8}),gold:1,ok:S.money>=8&&needE(12),why:S.money<8?t('why.noMoney'):t('why.tired'),f:()=>{money(-8);pass(60,{energy:12,hunger:4});gain('Physical',12);say(t('loc.gym'),t('gym.r.train'),gym)}}];
 const can=lvl(S.skills.Physical)>=2;
 ch.push({t:t('gym.coach',{p:38}),ok:can&&needE(18),why:can?t('why.tired'):t('why.coach'),f:()=>job(t('loc.gym'),t('gym.r.coach'),120,18,38,{Physical:6,Social:6},gym)});
 panel({title:t('loc.gym'),role:t('loc.prism'),text:t('gym.text'),ch})}
function foodcourt(){panel({title:t('loc.foodcourt'),role:t('loc.prism'),text:t('foodcourt.text'),ch:[
 {t:t('foodcourt.noodles',{p:5}),gold:1,ok:S.money>=5,why:t('why.noMoney'),f:()=>{eat(5,35,t('loc.foodcourt'));foodcourt()}},
 {t:t('foodcourt.feast',{p:12}),ok:S.money>=12,why:t('why.noMoney'),f:()=>{eat(12,70,t('loc.foodcourt'));foodcourt()}},
 {t:t('foodcourt.tea',{p:3}),ok:S.money>=3,why:t('why.noMoney'),f:()=>{money(-3);S.energy=clamp(S.energy+10,0,100);pass(10);toast(t('foodcourt.tea.t'));foodcourt()}}]})}
function park(){panel({title:t('loc.park'),role:t('loc.prism'),text:t('park.text'),ch:[
 {t:t('park.rest'),f:()=>{pass(30);S.energy=clamp(S.energy+8,0,100);toast(t('park.rest.t'));park()}},
 {t:t('park.jog'),ok:needE(6),why:t('why.tired'),f:()=>{pass(30,{energy:6});gain('Physical',6);toast(t('park.jog.t'));park()}}]})}
function prismPlaza(){panel({title:t('loc.prismplaza'),role:t('loc.prism'),text:t('prismplaza.text')})}
const LOFT={deposit:150,rent:30};
function lofts(){const ch=[];
 if(!S.flags.loft)ch.push({t:t('lofts.move',{p:LOFT.deposit}),gold:1,ok:S.money>=LOFT.deposit,why:t('why.money',{n:LOFT.deposit}),f:()=>{money(-LOFT.deposit);S.flags.loft=1;memo('memo.loft');checkAmbition();save();say(t('loc.lofts'),t('lofts.r.move',{r:LOFT.rent}),lofts)}});
 else{ch.push({t:t('lofts.sleep',{p:LOFT.rent}),gold:1,ok:S.money>=LOFT.rent,why:t('why.money',{n:LOFT.rent}),f:()=>{money(-LOFT.rent);advanceTo(7);S.energy=100;S.hunger=clamp(S.hunger+20,5,100);gain('Survival',3);save();say(t('sleep.title'),t('lofts.r.sleep'),closePanel)}});
  ch.push({t:t('lofts.wardrobe'),f:wardrobe})}
 panel({title:t('loc.lofts'),role:t('loc.prism'),text:t(S.flags.loft?'lofts.text.own':'lofts.text',{p:LOFT.deposit,r:LOFT.rent}),ch})}
/* ---- courier deliveries: run a parcel to a door, across one or both districts ---- */
const DROPS=[['crown','cafe'],['crown','academy'],['crown','atelier'],['crown','home'],['crown','board'],['crown','fountain'],
 ['prism','boutique'],['prism','salon'],['prism','gym'],['prism','lofts'],['prism','foodcourt'],['prism','park'],['prism','prismplaza']];
const spotP=(a,id)=>{if(a==='crown'&&id==='fountain')return[0,9.5];const sp=SPOTS.find(x=>x.a===a&&x.id===id);return sp?sp.p:null};
function routeLen(a1,p1,a2,p2){if(a1===a2)return Math.hypot(p1[0]-p2[0],p1[1]-p2[1]);
 const b1=a1==='prism'?spotP('prism','p_bridge'):[65.5,0],b2=a2==='prism'?spotP('prism','p_bridge'):[65.5,0];return Math.hypot(p1[0]-b1[0],p1[1]-b1[1])+Math.hypot(p2[0]-b2[0],p2[1]-b2[1])+14}
function newDelivery(){const from=spotP('prism','depot');const d=DROPS[Math.floor(Math.random()*DROPS.length)];
 const p=spotP(d[0],d[1]),dist=routeLen('prism',from,d[0],p);
 return {a:d[0],id:d[1],p,dist:Math.round(dist),pay:Math.round(10+dist*.2),limit:Math.round(dist/6+18),t0:null}}
function depot(){const c=S.cour,ch=[];
 if(!c.job)ch.push({t:t('depot.take'),gold:1,ok:needE(5),why:t('why.tired'),f:()=>{c.job=newDelivery();c.job.t0=T;closePanel();toast(t('depot.go',{place:t('loc.'+c.job.id),s:c.job.limit}));updateTracker(true)}});
 else ch.push({t:t('depot.cancel'),f:()=>{c.job=null;updateTracker(true);toast(t('depot.cancelled'));depot()}});
 panel({title:t('loc.depot'),role:t('loc.prism'),text:t('depot.text')+'\n\n'+t('depot.stats',{n:c.runs,m:c.earned}),ch})}
function courierTick(){const j=S.cour&&S.cour.job;if(!j)return;if(j.t0==null)j.t0=T;
 if(AREA.id!==j.a||Math.hypot(ppos.x-j.p[0],ppos.z-j.p[1])>3.4)return;
 const secs=Math.round(T-j.t0),fast=secs<=j.limit,pay=j.pay+(fast?Math.round(j.pay*.4):0);
 S.cour.job=null;S.cour.runs++;S.cour.earned+=pay;money(pay);pass(Math.max(10,Math.round(j.dist/5)),{energy:4});gain('Physical',4);gain('Business',3);
 memo('memo.delivery',{p:pay});checkMain();save();updateTracker(true);
 banner(t('depot.done'),t('loc.'+j.id),t(fast?'depot.paid.fast':'depot.paid',{p:pay,s:secs}))}
/* ---- moving between areas ---- */
function enterArea(id,pos){closePanel();const A=AREAS[id];const P=pos||(A.kind==='in'?A.inPos:A.arrive);
 const fd=$('fade');fd.classList.add('on');
 setTimeout(()=>{S.area=id;setArea(id);ppos.set(P[0],0,P[1]);vel.set(0,0,0);onGround=true;face=yaw=yawS=P[2];pitch=pitchS=A.kind==='in'?.22:.32;
  camD=A.kind==='in'?Math.min(SET.camDist,3.8):SET.camDist;player.position.copy(ppos);placeNPCs();updateCamera(0,true);nearKey='';trkKey='';
  $('mmLbl').textContent=t('loc.'+id);S.pos=[ppos.x,ppos.z];if(id==='prism'&&!S.visited.prism){S.visited.prism=1;checkMain()}save();setTimeout(()=>fd.classList.remove('on'),60)},220)}
function leaveInterior(){const A=AREA;enterArea('crown',A.door.out)}
function placeNPCs(){for(const id in npcObj){const tg=sched(id),o=npcObj[id];if(tg&&(tg[2]||'crown')===AREA.id){o.ch.position.set(tg[0],0,tg[1]);o.ch.visible=true}else o.ch.visible=false}
 for(const c of CIT){const here=(c.area||'crown')===AREA.id;c.ch.visible=here;if(here&&c.home){const p=c.home();c.ch.position.set(p[0],0,p[1])}}}
/* ---- world map (M) ---- */
function worldMap(){if(mode!=='play'||overlayOpen())return;if(roadOn())return roadMap(false);const R=[['crown','#d9d2ee'],['prism','#9fb4ff'],['verdant','#7fd88f'],['azure','#3fd2e0'],['ash','#d07a5a'],['celestial','#b48cff']];
 const here=AREA.kind==='in'?'crown':AREA.id;
 modal(`<h3>${esc(t('map.title'))}</h3><p>${esc(t('map.sub'))}</p><div class="wmap">${R.map(([k,c])=>{const later=k==='ash'||k==='celestial';
  return`<div class="reg${k===here?' here':''}${later?' later':''}"><i style="background:${c}"></i><b>${esc(t('loc.'+k))}</b><span>${esc(t('map.'+k))}</span><em>${esc(k===here?t('map.here'):later?t('ui.later'):k==='crown'?t('map.home'):k==='prism'?t('map.bridge'):t('map.ferry',{p:FARE}))}</em></div>`}).join('')}</div><button class="btn gold" data-close>${esc(t('ui.close'))}</button>`)}

/* ================= DIALOGUE ================= */
function meet(id){const r=S.rel[id];let firstMeet=false;if(!r.met){r.met=true;firstMeet=true;gain('Social',6);refreshLabels()}if(r.last!==S.day){r.last=S.day;if(!firstMeet)gain('Social',3)}return firstMeet}
function serenWelcome(){const n=NPCS.seren,P=(text,ch)=>panel({title:n.name,role:npcF('seren','role'),text,ch,noClose:1});
 const step2=k=>P(t('seren.w2.'+k),[{t:t('ui.continue'),gold:1,f:step3}]);
 const step3=()=>P(t('seren.w3'),ambitionChoices(id=>P(t('seren.w4.'+id)+'\n\n'+t('seren.w4.next'),[{t:t('seren.w4.ok'),gold:1,f:()=>{S.flags.welcomed=1;memo('memo.welcomed');closePanel();checkMain();tutEvent('talk');refreshLabels()}}])));
 P(t('seren.w1'),[
  {t:t('seren.w1.c0'),f:()=>{rel('seren',3,'mem.seren.who');step2(0)}},
  {t:t('seren.w1.c1'),f:()=>{rel('seren',2,'mem.seren.why');step2(1)}},
  {t:t('seren.w1.c2'),f:()=>{rel('seren',-2,'mem.seren.alone');step2(2)}}])}
function talk(id){const n=NPCS[id],r=S.rel[id];const P=(text,ch,role)=>panel({title:n.name,role:role||`${npcF(id,'role')} · ${tier(id)}`,text,ch});const once=k=>S.flags[k+S.day];const mark=k=>S.flags[k+S.day]=1;
 const back=()=>talk(id);
 if(id==='seren'){meet(id);
  if(!S.flags.welcomed)return serenWelcome();
  const ch=[{t:t('seren.c.guide'),f:()=>say(n.name,guidance(),back)}];
  if(!once('ts'))ch.push({t:t('seren.c.day'),f:()=>{mark('ts');rel('seren',4,null);gain('Social',3);checkMain();say(n.name,t(S.stage>=1?'seren.r.day1':'seren.r.day0'),back)}});
  if(!S.flags.weave)ch.push({t:t('seren.c.weave'),ok:r.v>=25,why:t('why.bond',{v:Math.max(0,r.v)}),gold:r.v>=25,f:()=>{S.flags.weave=1;gain('Magic',20);rel('seren',6,'mem.seren.weave');checkMain();say(n.name,t('seren.r.weave'),closePanel)}});
  if(r.v>=50&&!S.flags.serenSecret)ch.push({t:t('seren.c.assembly'),f:()=>{S.flags.serenSecret=1;rel('seren',5,'mem.seren.secret');say(n.name,t('seren.r.assembly'),back)}});
  ch.push({t:t('seren.c.ambition'),f:()=>P(t('seren.amb'),ambitionChoices(aid=>say(n.name,t('seren.w4.'+aid),back)))});
  let g='seren.g.back';if(S.foodOut==='exploit')g='seren.g.exploit';else if(S.foodOut&&S.foodOut!=='walked')g='seren.g.fed';if(S.stage>=2)g='seren.g.stage2';
  return P(t(g),ch)}
 if(id==='kai'){
  if(meet(id))return P(t('kai.first'),[{t:t('kai.first.c0'),gold:1,f:hire},{t:t('kai.first.c1'),f:()=>{rel('kai',1,'mem.kai.met');closePanel()}}]);
  const ch=[];if(!S.job.hired)ch.push({t:t('kai.c.job'),gold:1,f:hire});
  const j=S.job;if(j.rank===0&&j.hired)ch.push({t:t('kai.c.promo1'),ok:j.shifts>=3&&lvl(S.skills.Business)>=2,why:t('why.promo1'),f:()=>{j.rank=1;rel('kai',4,'mem.kai.promo1');say(n.name,t('kai.r.promo1'),back)}});
  if(j.rank===1)ch.push({t:t('kai.c.promo2'),ok:j.shifts>=6&&S.edu.passed,why:t('why.promo2'),f:()=>{j.rank=2;rel('kai',5,'mem.kai.promo2');say(n.name,t('kai.r.promo2'),back)}});
  if(!once('kc'))ch.push({t:t('kai.c.biz'),f:()=>{mark('kc');rel('kai',2);gain('Business',4);say(n.name,t(r.v>=30?'kai.r.biz.close':'kai.r.biz'),back)}});
  return P(t('kai.g'),ch)}
 if(id==='lio'){
  if(meet(id))return P(t('lio.first'),[
   {t:t('lio.first.c0'),f:()=>{S.flags.rivalry=1;rel('lio',-5,'mem.lio.rival');say(n.name,t('lio.r.rival'),closePanel)}},
   {t:t('lio.first.c1'),f:()=>{rel('lio',8,'mem.lio.study');say(n.name,t('lio.r.study'),closePanel)}},
   {t:t('lio.first.c2'),f:()=>{rel('lio',0,'mem.lio.shrug');closePanel()}}]);
  const ch=[];
  if(S.edu.passed&&!S.flags.lioExam)ch.push({t:t('lio.c.exam'),gold:1,f:()=>say(n.name,t('lio.r.exam'),()=>panel({title:n.name,role:npcF('lio','role'),text:t('lio.exam.q'),noClose:1,ch:[
   {t:t('lio.exam.c0'),f:()=>{S.flags.lioExam=1;rel('lio',22,'mem.lio.help');gain('Intelligence',10);gain('Social',6);say(n.name,t('lio.r.help'),closePanel)}},
   {t:t('lio.exam.c1'),f:()=>{S.flags.lioExam=1;rel('lio',-18,'mem.lio.gloat');say(n.name,t('lio.r.gloat'),closePanel)}}]}))});
  if(!once('lc'))ch.push({t:t(S.flags.lioAlly?'lio.c.chat.ally':'lio.c.chat'),f:()=>{mark('lc');rel('lio',3);gain('Intelligence',3);say(n.name,t(S.flags.lioAlly?'lio.r.chat.ally':'lio.r.chat'),back)}});
  return P(t(S.flags.lioAlly?'lio.g.ally':r.v<-30?'lio.g.cold':'lio.g'),ch)}
 if(id==='mira'){
  meet(id);const ch=[];
  if(S.food===0)return P(t('mira.first'),[
   {t:t('mira.first.c0'),gold:1,f:()=>{S.food=1;rel('mira',5,'mem.mira.help');memo('memo.bread.took');checkMain();say(n.name,t('mira.r.help'),closePanel)}},
   {t:t('mira.first.c1'),f:()=>{rel('mira',-5,'mem.mira.no');closePanel()}}]);
  if(!S.foodOut){
   ch.push({t:t('mira.c.donate'),ok:S.money>=50,why:t('why.money',{n:50}),f:()=>finishFood('cooperate')});
   if(S.flags.ledger)ch.push({t:t('mira.c.expose'),gold:1,f:()=>finishFood('expose')});
   ch.push({t:t('mira.c.walk'),f:()=>finishFood('walked')});
   return P(t(S.flags.vaskoHint||S.flags.ledger?'mira.g.found':'mira.g.luck'),ch)}
  if(!once('mc'))ch.push({t:t('mira.c.kitchen'),ok:needE(10),why:t('why.tired'),f:()=>{mark('mc');pass(60,{energy:10});rel('mira',4);gain('Social',5);gain('Survival',4);S.hunger=clamp(S.hunger+20,0,100);say(n.name,t('mira.r.kitchen'),back)}});
  return P(t('mira.g.'+S.foodOut),ch)}
 if(id==='vasko'){
  if(meet(id)){rel('vasko',2,'mem.vasko.met')}
  const ch=[{t:t('vasko.c.buy',{p:foodPrice()}),ok:S.money>=foodPrice(),why:t('why.noMoney'),f:()=>{eat(foodPrice(),40,t('vasko.stall'));talk('vasko')}}];
  if(S.food>=1&&!S.foodOut){
   ch.unshift({t:t('vasko.c.why'),f:()=>{if(lvl(S.skills.Social)>=2){S.flags.vaskoHint=1;rel('vasko',3,'mem.vasko.levy');say(n.name,t('vasko.r.why'),back)}else say(n.name,t('vasko.r.why.no'),back)}},
    {t:t('vasko.c.deal'),f:()=>finishFood('exploit')},
    {t:t('vasko.c.fair'),ok:lvl(S.skills.Social)>=2||lvl(S.skills.Business)>=2||!!S.flags.ledger,why:t('why.fair'),gold:1,f:()=>finishFood('fair')});
   return P(t('vasko.offer'),ch)}
  return P(t(S.foodOut==='exploit'?'vasko.g.exploit':S.foodOut==='expose'?'vasko.g.expose':'vasko.g'),ch)}
 if(id==='tamsin'){
  if(meet(id))return P(t('tamsin.first'),[{t:t('tamsin.first.c0'),f:()=>{rel('tamsin',3,'mem.tamsin.met');talk(id)}}]);
  const ch=[{t:t('tamsin.harvest'),ok:needE(20),why:t('why.tired'),gold:1,f:()=>{rel('tamsin',3,'mem.tamsin.harvest');job(n.name,t('tamsin.r.harvest'),120,20,32,{Physical:10,Survival:6},back)}}];
  if(!once('tt'))ch.push({t:t('tamsin.c.crown'),f:()=>{mark('tt');rel('tamsin',2);gain('Social',3);say(n.name,t('tamsin.r.crown'),back)}});
  if(r.v>=20&&!S.flags.tamsinSecret)ch.push({t:t('tamsin.c.bridge'),f:()=>{S.flags.tamsinSecret=1;rel('tamsin',4,'mem.tamsin.bridge');say(n.name,t('tamsin.r.bridge'),back)}});
  return P(t('tamsin.g'),ch)}
 if(id==='marisol'){
  if(meet(id))return P(t('marisol.first'),[{t:t('marisol.first.c0'),f:()=>{rel('marisol',3,'mem.marisol.met');talk(id)}}]);
  const ch=[{t:t('marisol.surf',{p:15}),ok:S.money>=15&&needE(15),why:S.money<15?t('why.noMoney'):t('why.tired'),gold:1,f:()=>{money(-15);pass(90,{energy:15});gain('Physical',14);rel('marisol',3,'mem.marisol.surf');say(n.name,t('marisol.r.surf'),back)}}];
  if(!once('mt'))ch.push({t:t('marisol.c.coast'),f:()=>{mark('mt');rel('marisol',2);gain('Social',3);say(n.name,t('marisol.r.coast'),back)}});
  if(r.v>=20&&!S.flags.marisolSecret)ch.push({t:t('marisol.c.dream'),f:()=>{S.flags.marisolSecret=1;rel('marisol',4,'mem.marisol.dream');say(n.name,t('marisol.r.dream'),back)}});
  return P(t('marisol.g'),ch)}
 if(id==='nova'){
  if(meet(id))return P(t('nova.first'),[{t:t('nova.first.c0'),f:()=>{rel('nova',2,'mem.nova.met');closePanel()}}]);
  const ch=[];
  if(!S.flags.apprentice)ch.push({t:t('nova.c.appr'),ok:lvl(S.skills.Creativity)>=3&&lvl(S.skills.Business)>=2,why:t('why.appr'),gold:1,f:()=>{S.flags.apprentice=1;rel('nova',8,'mem.nova.appr');memo('memo.appr');checkAmbition();say(n.name,t('nova.r.appr'),back)}});
  if(!once('nc'))ch.push({t:t('nova.c.look'),f:()=>{mark('nc');rel('nova',2);gain('Creativity',4);const o=OUTFITS[S.look.outfit];say(n.name,o.p>=200?t('nova.r.look.bold',{o:outName(S.look.outfit)}):t('nova.r.look'),back)}});
  if(r.v>=30&&!S.flags.novaSecret)ch.push({t:t('nova.c.start'),f:()=>{S.flags.novaSecret=1;rel('nova',4,'mem.nova.start');say(n.name,t('nova.r.start'),back)}});
  return P(t('nova.g'),ch)}
}
function finishFood(k){S.foodOut=k;const R={
 cooperate:()=>{money(-50);repCh(12,'fed');rel('mira',20,'mem.food.cooperate.mira');rel('seren',6,'mem.food.cooperate.seren')},
 expose:()=>{repCh(18,'exposed');rel('mira',16,'mem.food.expose.mira');rel('vasko',4,'mem.food.expose.vasko');rel('seren',8,'mem.food.expose.seren');S.flags.assemblyWatching=1;gain('Social',8)},
 fair:()=>{repCh(10,'fair');rel('mira',12,'mem.food.fair.mira');rel('vasko',2,'mem.food.fair.vasko');rel('seren',5,'mem.food.fair.seren');gain('Business',12);gain('Social',6)},
 exploit:()=>{money(110);repCh(-15,'exploit');rel('mira',-25,'mem.food.exploit.mira');rel('vasko',12,'mem.food.exploit.vasko');rel('seren',-10,'mem.food.exploit.seren');gain('Business',15)},
 walked:()=>{rel('mira',-6,'mem.food.walked.mira')}}[k];R();
 memo('memo.bread.done',{k});checkMain();save();say(t('q.bread.t'),t('food.'+k)+'\n\n'+t('food.price',{p:foodPrice()}),closePanel)}
function guidance(){if(S.qi>=QUESTS.length)return t('guide.done');const q=curQ();return t('guide.'+q.id)}

/* ================= TUTORIAL ================= */
/* Short, skippable hints that teach one control at a time and complete when the player does it. */
const TUT=[{id:'move'},{id:'look'},{id:'run'},{id:'talk'},{id:'quests'},{id:'char'},{id:'jump'}];
let tutStat={moved:0,look:0,ran:0};
function tutCur(){if(!S||S.tut.done)return null;return TUT.find(x=>!S.tut.d[x.id])||null}
function tutEvent(id){if(!S||S.tut.done||!id||S.tut.d[id])return;const c=tutCur();S.tut.d[id]=1;if(c&&c.id===id){chime('step');tutStat={moved:0,look:0,ran:0}}
 if(!tutCur()){S.tut.done=true;toast(t('hint.done'),'quest')}drawHint(true)}
function tutSkip(){S.tut.done=true;drawHint(true);toast(t('hint.skipped'))}
let hintKey='';
function drawHint(force){const el=$('hint');const c=tutCur();const show=c&&SET.hints&&mode==='play'&&!overlayOpen();
 if(!show){el.classList.add('hide');hintKey='';return}
 const key=c.id+I18N.lang+isTouch+JSON.stringify(SET.binds);if(key===hintKey&&!force){el.classList.remove('hide');return}hintKey=key;
 const K={fwd:kbd('forward'),left:kbd('left'),back:kbd('back'),right:kbd('right'),run:kbd('run'),jump:kbd('jump'),use:kbd('interact','g'),quests:kbd('quests'),char:kbd('character')};
 const txt=t(`hint.${c.id}${isTouch?'.touch':''}`).replace(/\{(\w+)\}/g,(m,k)=>K[k]||m);
 el.innerHTML=`<span class="ic">✦</span><span>${txt}</span><button class="x" id="hintX">${esc(t('hint.skip'))}</button>`;el.classList.remove('hide');$('hintX').onclick=tutSkip}

/* ================= INPUT ================= */
let mode='title',down=new Set(),joy={x:0,y:0,id:null},touchRun=false,runToggled=false,jumpBuf=0,remapAct=null;
const isTouch=matchMedia('(pointer:coarse)').matches;if(isTouch)document.body.classList.add('touch');
const held=a=>bindsOf(a).some(c=>down.has(c))||!!GP[a];
function clearHeld(){down.clear()}
const overlayOpen=()=>panelOpen||journalOpen||pauseOpen||settingsOpen||modalOpen;
addEventListener('keydown',e=>{
 if(remapAct){e.preventDefault();finishRemap(e.code);return}
 if(e.target.tagName==='INPUT'&&e.code!=='Escape')return;
 const c=e.code;
 if(c==='Escape'){e.preventDefault();return escape()}
 if(mode==='intro'){if(c==='Space'||c==='Enter'){e.preventDefault();cineNext()}return}
 if(mode!=='play')return;
 if(modalOpen||settingsOpen||pauseOpen)return;
 if(panelOpen){const m=/^(?:Digit|Numpad)([1-9])$/.exec(c);if(m){const b=$('pbox').querySelectorAll('.ch .btn')[+m[1]-1];if(b&&!b.disabled){e.preventDefault();b.click()}}return}
 if(bindsOf('quests').includes(c)){e.preventDefault();return toggleJournal('missions')}
 if(bindsOf('character').includes(c)){e.preventDefault();return toggleJournal('character')}
 if(journalOpen)return;
 if(bindsOf('interact').includes(c)){e.preventDefault();return interact()}
 if(roadOn()&&!e.repeat){if(bindsOf('attack').includes(c)){e.preventDefault();return roadAttack()}if(bindsOf('dodge').includes(c)){e.preventDefault();return roadDodge()}if(bindsOf('burst').includes(c)){e.preventDefault();return roadBurst()}}
 if(bindsOf('jump').includes(c)){e.preventDefault();if(!e.repeat)jumpBuf=.15}
 if(SET.toggleRun&&bindsOf('run').includes(c)&&!e.repeat)runToggled=!runToggled;
 if(bindsOf('walk').includes(c)&&!e.repeat){walkMode=!walkMode;toast(t(walkMode?'toast.walkOn':'toast.walkOff'))}
 if(bindsOf('map').includes(c)&&!e.repeat){e.preventDefault();return worldMap()}
 if(c.startsWith('Arrow'))e.preventDefault();
 down.add(c)});
addEventListener('keyup',e=>down.delete(e.code));
addEventListener('blur',clearHeld);
function escape(){
 if(modalOpen)return closeModal();
 if(settingsOpen)return closeSettings();
 if(mode==='intro')return endIntro();
 if(mode!=='play')return;
 if(journalOpen)return toggleJournal();
 if(panelOpen){if(!panelLock)closePanel();return}
 if(pauseOpen)return closePause();
 openPause()}
// camera drag (mouse or touch)
let drag=null;
// (canvas `cv` is declared in world.js)
cv.addEventListener('pointerdown',e=>{audioInit();drag={id:e.pointerId,x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
 if(mode==='creator'){cRot+=dx*.01;return}if(mode!=='play'||overlayOpen())return;lookBy(dx,dy,isTouch?1.4:1)});
cv.addEventListener('pointerup',()=>drag=null);cv.addEventListener('pointercancel',()=>drag=null);
// mouse look without holding a button: a click on the game locks the pointer (desktop only)
let lockTold=false;
cv.addEventListener('click',()=>{if(isTouch||mode!=='play'||overlayOpen()||document.pointerLockElement||!cv.requestPointerLock)return;
 try{const r=cv.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(e){}});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement===cv&&!lockTold){lockTold=true;toast(t('toast.mouseLook'))}});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement!==cv||mode!=='play'||overlayOpen())return;lookBy(e.movementX,e.movementY,1)});
// inside a level, a click attacks once the mouse is captured; the right button dodges
document.addEventListener('mousedown',e=>{if(document.pointerLockElement!==cv||!roadOn())return;if(e.button===0)roadAttack();else if(e.button===2)roadDodge()});
const freeMouse=()=>{if(document.pointerLockElement)document.exitPointerLock()};
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{if(mode==='creator'){cZoom=clamp(cZoom-e.deltaY*.0015,0,1);return}if(mode!=='play'||overlayOpen())return;camD=clamp(camD+e.deltaY*.006,2.2,9);SET.camDist=camD;clearTimeout(wheelTm);wheelTm=setTimeout(saveSettings,500)},{passive:true});
let wheelTm=null;
function lookBy(dx,dy,k){const s=.0052*SET.sens*k;yaw-=dx*s;pitch=clamp(pitch+dy*s*.8*(SET.invertY?-1:1),-.25,1.2);if(S&&!S.tut.done)tutStat.look+=Math.abs(dx*s)+Math.abs(dy*s)}
// touch controls
if(isTouch){$('joy').classList.remove('hide');$('tbtns').classList.remove('hide');
 const J=$('joy');const upd=e=>{const r=J.getBoundingClientRect();let x=(e.clientX-r.left-65)/55,y=(e.clientY-r.top-65)/55;const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}joy.x=x;joy.y=y;J.firstChild.style.transform=`translate(${x*40}px,${y*40}px)`};
 J.addEventListener('pointerdown',e=>{audioInit();joy.id=e.pointerId;J.setPointerCapture(e.pointerId);upd(e)});J.addEventListener('pointermove',e=>{if(e.pointerId===joy.id)upd(e)});
 const rel_=()=>{joy={x:0,y:0,id:null};J.firstChild.style.transform=''};J.addEventListener('pointerup',rel_);J.addEventListener('pointercancel',rel_);
 $('tbE').onclick=()=>interact();$('tbJ').onpointerdown=()=>{jumpBuf=.15};$('tbR').onclick=()=>{touchRun=!touchRun;$('tbR').classList.toggle('on',touchRun)}}
// gamepad (standard mapping): left stick move, right stick camera, A jump, X interact, B back, RB run, Y missions, Back/View character, Start pause
const GP={};let gpPrev=[];
function pollGamepad(dt){const pads=navigator.getGamepads?navigator.getGamepads():[];const p=pads&&Array.from(pads).find(x=>x&&x.connected);
 for(const k in GP)delete GP[k];GP.mx=0;GP.my=0;if(!p)return;
 const dz=v=>Math.abs(v)<.18?0:v;GP.mx=dz(p.axes[0]||0);GP.my=dz(p.axes[1]||0);
 const rx=dz(p.axes[2]||0),ry=dz(p.axes[3]||0);if((rx||ry)&&mode==='play'&&!overlayOpen())lookBy(rx*900*dt,ry*600*dt,1);
 const b=p.buttons.map(x=>x.pressed),edge=i=>b[i]&&!gpPrev[i];gpPrev=b;
 GP.run=b[5]||b[7]||b[10];
 if(edge(9))escape();
 if(mode==='intro'&&edge(0))cineNext();
 if(mode!=='play')return;
 if(panelOpen){const btns=[...$('pbox').querySelectorAll('.ch .btn:not(:disabled)')];const i=btns.indexOf(document.activeElement);
  if(edge(13)&&btns.length)btns[(i+1)%btns.length].focus();if(edge(12)&&btns.length)btns[(i-1+btns.length)%btns.length].focus();if(edge(0)&&i>=0)btns[i].click();if(edge(1)&&!panelLock)closePanel();return}
 if(journalOpen){if(edge(1)||edge(3))toggleJournal();return}
 if(pauseOpen||settingsOpen||modalOpen){if(edge(1))escape();return}
 if(edge(0))jumpBuf=.15;if(edge(2))roadOn()&&!near?roadAttack():interact();if(roadOn()){if(edge(1))roadDodge();if(edge(4))roadBurst()}if(edge(3))toggleJournal('missions');if(edge(8))toggleJournal('character')}

/* ================= INTERACTION ================= */
const SPOTS=[
 {id:'academy',p:[0,-37],r:3.4,f:()=>open(8,18)?enterArea('academy'):panel({title:t('loc.academy'),text:t('academy.closed')})},
 {id:'cafe',p:[36.3,0],r:3.4,f:()=>open(7,21)?enterArea('cafe'):panel({title:t('loc.cafe'),text:t('cafe.closed')})},
 {id:'atelier',p:[-36.3,0],r:3.4,f:()=>open(10,20)?enterArea('atelier'):panel({title:t('loc.atelier'),text:t('atelier.closed')})},
 {id:'home',p:[-34,27.3],r:3.4,f:()=>S.flags.rented?enterArea('home'):home()},
 {id:'board',p:[34.2,29.6],r:2.6,f:board},
 {id:'gate',p:[0,61],r:5,f:gate},
 {id:'fountain',p:[0,0],r:9,rin:5,f:fountain},
 {id:'bridge',p:[65.5,0],r:3.2,f:()=>{pass(10);enterArea('prism');toast(t('toast.arrive',{place:t('loc.prism')}))}}];
SPOTS.forEach(s=>s.a='crown');
// interiors: the main counter runs the place's menu; the doorway takes you back outside
const ISPOT=(a,id,r,f,l)=>SPOTS.push({id:a+'_'+id,a,p:AREAS[a].spots[id],r,f,l:l||'spot.'+id,lm:false});
ISPOT('cafe','counter',2.4,cafe);
ISPOT('academy','desk',2.6,academy);ISPOT('academy','lecture',2.6,academy);ISPOT('academy','library',2.6,library);
ISPOT('atelier','counter',2.4,atelier);ISPOT('atelier','mirror',2,()=>openCreator(true));
ISPOT('home','bed',2.2,home);ISPOT('home','wardrobe',1.8,wardrobe);ISPOT('home','kitchen',1.8,kitchen);
for(const a of ['cafe','academy','atelier','home'])SPOTS.push({id:a+'_exit',a,p:[0,AREAS[a].D/2-.9],r:1.7,f:()=>leaveInterior(),l:'spot.exit',lm:false});
// regions: landmarks count toward the Explorer ambition
const RSPOT=(a,id,key,r,f)=>SPOTS.push({id:key,a,p:AREAS[a].spots[id],r,f,l:'spot.'+key});
RSPOT('verdant','dock','v_dock',3.2,ferryBack);RSPOT('verdant','elder','elder',4,elder);RSPOT('verdant','village','village',3.5,village);
RSPOT('verdant','windmill','windmill',3.5,windmill);RSPOT('verdant','greenhouse','greenhouse',3.5,greenhouse);
RSPOT('azure','dock','a_dock',3.2,ferryBack);RSPOT('azure','beachbar','beachbar',3,beachbar);RSPOT('azure','lighthouse','lighthouse',3.5,lighthouse);
RSPOT('azure','lagoon','lagoon',3,lagoon);RSPOT('azure','cove','cove',4,cove);
RSPOT('prism','p_bridge','p_bridge',3.2,()=>{pass(10);enterArea('crown',[62,0,-Math.PI/2]);toast(t('toast.arrive',{place:t('loc.crown')}))});
RSPOT('prism','boutique','boutique',3,boutique);RSPOT('prism','salon','salon',3,salon);RSPOT('prism','gym','gym',3,gym);
RSPOT('prism','depot','depot',3,depot);RSPOT('prism','lofts','lofts',3,lofts);RSPOT('prism','foodcourt','foodcourt',3.4,foodcourt);
RSPOT('prism','park','park',4,park);RSPOT('prism','prismplaza','prismplaza',4.5,prismPlaza);
let near=null,nearKey='';
function findNear(){if(!player)return;let best=null,bs=1e9;const px=ppos.x,pz=ppos.z,fx=Math.sin(face),fz=Math.cos(face);
 const score=(x,z,range)=>{const dx=x-px,dz=z-pz,d=Math.hypot(dx,dz);if(d>range)return 1e9;const dot=d>.01?(dx*fx+dz*fz)/d:1;if(dot<-.35&&d>1.3)return 1e9;return d*(1.4-dot*.4)};// prefer what you are facing
 for(const id in npcObj){const o=npcObj[id];if(!o.ch.visible)continue;const s=score(o.ch.position.x,o.ch.position.z,2.7);if(s<bs){bs=s;best={l:S.rel[id].met?t('prompt.talk',{name:first(id)}):t('prompt.stranger'),f:()=>talk(id),npc:id,k:'n'+id}}}
 if(!best)for(const s of SPOTS){if(s.a!==AREA.id||s.on&&!s.on())continue;const d=Math.hypot(s.p[0]-px,s.p[1]-pz);if(d<s.r&&(!s.rin||d>s.rin)&&d<bs){bs=d;best={l:t(s.l||'spot.'+s.id),f:s.f,k:'s'+s.id}}}
 if(!best)for(const c of CIT){if(!c.ch.visible)continue;const s=score(c.ch.position.x,c.ch.position.z,2.1);if(s<bs){bs=s;best={l:t('prompt.citizen'),f:()=>{gain('Social',1);panel({title:t('cit.title'),text:`“${t('cit.'+(c.rline||c.line))}”`})},k:'c'}}}
 near=best;const pr=$('prompt');
 if(best&&!overlayOpen()){const key=best.k+best.l+I18N.lang+bindsOf('interact')[0];if(key!==nearKey){nearKey=key;pr.innerHTML=isTouch?`<kbd class="g">${esc(t('touch.use'))}</kbd>${esc(best.l)}`:`${kbd('interact','g')}${esc(best.l)}`}pr.classList.remove('hide')}else{pr.classList.add('hide');nearKey=''}
 for(const id in npcObj){const o=npcObj[id],on=near&&near.npc===id;o.lab.scale.set(on?3:2.6,on?.75:.65,1);o.lab.visible=!(on&&panelOpen)}}
function interact(){if(mode!=='play'||overlayOpen()||T-lastClose<.3)return;if(!near)return;audioInit();
 const pr=$('prompt');pr.classList.add('pulse');setTimeout(()=>pr.classList.remove('pulse'),140);
 if(near.npc&&npcObj[near.npc]){gesture(npcObj[near.npc].ch,'Wave');const o=npcObj[near.npc].ch;face=Math.atan2(o.position.x-ppos.x,o.position.z-ppos.z)}
 near.f()}

/* ================= PLAYER ================= */
let player=null,yaw=Math.PI,pitch=.32,yawS=Math.PI,pitchS=.32,camD=SET.camDist,camCur=SET.camDist;
let vel=new THREE.Vector3(),onGround=true,face=Math.PI,coyote=0,runT=0,airT=0,landDip=0,tiredWarn=-99;
const ppos=new THREE.Vector3(0,0,22);
// default pace is a jog; Shift sprints; the walk key (C) toggles a relaxed walk
const MV={walk:2.4,run:7.2,sprint:10.8,acc:36,dec:32,air:.35,jump:6,g:17,coyote:.12};// m/s; run is the default when you move
let walkMode=false;
function rebuildPlayer(){if(player){scene.remove(player);disposeTree(player)}player=makeChar(S.look);scene.add(player);player.position.copy(ppos);player.rotation.y=face}
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
function collide(p,r){for(const b of COLL){const cx=clamp(p.x,b.x0,b.x1),cz=clamp(p.z,b.z0,b.z1);const dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz);if(d<r){if(d>1e-4){p.x=cx+dx/d*r;p.z=cz+dz/d*r}else{const o=[p.x-b.x0,b.x1-p.x,p.z-b.z0,b.z1-p.z],m=Math.min(...o);if(m===o[0])p.x=b.x0-r;else if(m===o[1])p.x=b.x1+r;else if(m===o[2])p.z=b.z0-r;else p.z=b.z1+r}}}
 for(const c of CIRC){const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),m=c.r+r;if(d<m&&d>1e-4){p.x=c.x+dx/d*m;p.z=c.z+dz/d*m}}
 AREA.clamp(p)}
function moveInput(){let x=0,z=0;if(held('forward'))z-=1;if(held('back'))z+=1;if(held('left'))x-=1;if(held('right'))x+=1;x+=joy.x+(GP.mx||0);z+=joy.y+(GP.my||0);const m=Math.hypot(x,z);if(m>1){x/=m;z/=m}return{x,z,m:Math.min(1,m)}}
function updatePlayer(dt){const I=moveInput();
 const wantRun=(SET.toggleRun?runToggled:held('run'))||touchRun||!!GP.run;
 const canRun=S.energy>3||roadOn(),moving=I.m>.12;
 if(wantRun&&!canRun&&moving&&T-tiredWarn>20){tiredWarn=T;toast(t('warn.tooTired'))}
 const sprint=wantRun&&canRun&&moving,running=sprint;runT=sprint?runT+dt:0;
 let tx=0,tz=0;
 if(moving){const fx=Math.sin(yaw),fz=Math.cos(yaw);let mx=fx*-I.z-fz*I.x,mz=fz*-I.z+fx*I.x;const ml=Math.hypot(mx,mz)||1;mx/=ml;mz/=ml;
  const d=wrapA(Math.atan2(mx,mz)-face),rate=(onGround?10:4)*dt;face=wrapA(face+clamp(d*(1-Math.exp(-dt*16)),-rate,rate));
  const sp=(sprint?MV.sprint:walkMode?MV.walk:MV.run)*clamp(I.m*1.25,.4,1)*(Math.abs(d)>1.9?.45:Math.abs(d)>1.1?.8:1);
  tx=mx*sp;tz=mz*sp;
  if(sprint&&!roadOn()){S.energy=clamp(S.energy-dt*.5,0,100);S.run+=dt;if(S.run>8){S.run=0;gain('Physical',2)}}}
 if(roadOn())[tx,tz]=roadSteer(tx,tz);// attacks, dodges and blows limit or replace the walking speed
 const cur=Math.hypot(vel.x,vel.z),tgt=Math.hypot(tx,tz);let acc=(tgt>=cur?MV.acc:MV.dec)*(onGround?1:MV.air);
 let dx=tx-vel.x,dz=tz-vel.z;const dl=Math.hypot(dx,dz),st=acc*dt;if(dl>st){dx*=st/dl;dz*=st/dl}vel.x+=dx;vel.z+=dz;
 // jump with a short input buffer and coyote time, so it feels responsive
 jumpBuf=Math.max(0,jumpBuf-dt);coyote=onGround?MV.coyote:Math.max(0,coyote-dt);
 if(jumpBuf>0&&(onGround||coyote>0)){vel.y=MV.jump;onGround=false;coyote=0;jumpBuf=0;tutEvent('jump')}
 if(!onGround){vel.y-=MV.g*dt;airT+=dt}
 ppos.addScaledVector(vel,dt);
 if(ppos.y<=0&&!onGround){const impact=-vel.y;ppos.y=0;vel.y=0;onGround=true;airT=0;if(impact>3){gesture(player,'Land');landDip=Math.min(.16,impact*.022);vel.x*=.55;vel.z*=.55}}
 if(onGround)ppos.y=0;
 collide(ppos,.45);player.position.copy(ppos);player.rotation.y=face;
 const hs=Math.hypot(vel.x,vel.z);if(roadOn())tickFighter(dt);(roadOn()?roadAnim:animChar)(player,hs,dt,!onGround&&airT>.08);
 // tutorial progress
 if(!S.tut.done){tutStat.moved+=hs*dt;if(running)tutStat.ran+=dt;const c=tutCur();
  if(c&&c.id==='move'&&tutStat.moved>3.5)tutEvent('move');else if(c&&c.id==='look'&&tutStat.look>1.1)tutEvent('look');else if(c&&c.id==='run'&&tutStat.ran>1.2)tutEvent('run')}
 // landmarks visited (explorer ambition)
 for(const s of SPOTS){if(s.a!==AREA.id||s.lm===false)continue;if(!S.visited[s.id]&&Math.hypot(s.p[0]-ppos.x,s.p[1]-ppos.z)<s.r+4){S.visited[s.id]=1;if(s.id!=='fountain')toast(t('toast.discovered',{name:t('loc.'+s.id.replace(/^[vap]_/,''))}));checkAmbition()}}
 if(AREA.id==='crown'&&!S.visited.market&&Math.hypot(34-ppos.x,36-ppos.z)<12){S.visited.market=1;toast(t('toast.discovered',{name:t('loc.market')}));checkAmbition()}}
function tickTime(dt){const gm=dt*2;S.min+=gm;S.hunger=clamp(S.hunger-gm*.045,0,100);S.energy=clamp(S.energy-gm*(S.hunger<=0?.06:.012)-(hour()>=1&&hour()<5?gm*.03:0),0,100);
 if(S.min>=1440){S.min-=1440;S.day++}
 if(S.hunger<=0&&T-hungerWarn>30){hungerWarn=T;toast(t('warn.starving'),'bad')}
 if(S.energy<=0)collapse()}
let hungerWarn=-99;
function collapse(){const fee=Math.min(S.money,15);money(-fee);advanceTo(8);S.energy=55;S.hunger=Math.max(S.hunger,30);S.area='crown';setArea('crown');placeNPCs();ppos.set(S.flags.rented?-34:0,0,S.flags.rented?25:12);memo('memo.collapse');gain('Survival',6);save();
 say(t('collapse.title'),t('collapse.text',{fee}),closePanel)}

/* ================= CAMERA ================= */
/* Third-person orbit camera with smoothing and collision: a segment from the player's head to the
   desired camera position is tested against buildings (boxes) and round obstacles (cylinders); the
   camera moves in front of whatever it would hit, so it never ends up inside a wall. */
const camTgt=new THREE.Vector3(),camDir=new THREE.Vector3(),camPos=new THREE.Vector3();
function camHit(a,b){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,R=.28;let tm=1;
 for(const B of COLL){let t0=0,t1=1,ok=true;
  for(const [o,d,lo,hi] of [[a.x,dx,B.x0-R,B.x1+R],[a.y,dy,-5,B.h+R],[a.z,dz,B.z0-R,B.z1+R]]){if(Math.abs(d)<1e-6){if(o<lo||o>hi){ok=false;break}continue}let u=(lo-o)/d,v=(hi-o)/d;if(u>v){const w=u;u=v;v=w}t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1){ok=false;break}}
  if(ok&&t0<tm)tm=t0}
 const A=dx*dx+dz*dz;if(A>1e-8)for(const c of CIRC){const r=c.r+R,ox=a.x-c.x,oz=a.z-c.z,C=ox*ox+oz*oz-r*r;if(C<0)continue;const Bq=2*(ox*dx+oz*dz),disc=Bq*Bq-4*A*C;if(disc<0)continue;const s=(-Bq-Math.sqrt(disc))/(2*A);if(s>=0&&s<tm&&a.y+dy*s<=(c.h||4)+R)tm=s}
 return tm}
function updateCamera(dt,snap){const k=snap?1:1-Math.exp(-dt*18);yawS=yawS+wrapA(yaw-yawS)*k;pitchS=lerp(pitchS,pitch,k);
 landDip=Math.max(0,landDip-dt*.5);
 const hx=ppos.x,hy=ppos.y+1.45-landDip,hz=ppos.z;
 if(snap)camTgt.set(hx,hy,hz);else{const kh=1-Math.exp(-dt*16),kv=1-Math.exp(-dt*7);camTgt.x=lerp(camTgt.x,hx,kh);camTgt.z=lerp(camTgt.z,hz,kh);camTgt.y=lerp(camTgt.y,hy,kv)}
 camDir.set(Math.sin(yawS)*Math.cos(pitchS),Math.sin(pitchS),Math.cos(yawS)*Math.cos(pitchS));
 camPos.copy(camTgt).addScaledVector(camDir,-camD);
 const fr=camHit(camTgt,camPos),want=fr<1?Math.max(.5,fr*camD-.12):camD;
 camCur=snap?want:want<camCur?lerp(camCur,want,1-Math.exp(-dt*28)):lerp(camCur,want,1-Math.exp(-dt*3.5));
 camera.position.copy(camTgt).addScaledVector(camDir,-camCur);if(camera.position.y<.3)camera.position.y=.3;if(AREA.ceil&&camera.position.y>AREA.ceil-.35)camera.position.y=AREA.ceil-.35;
 camera.lookAt(camTgt);
 const fov=58+(runT>.25?6:runT>0?2:0);if(Math.abs(camera.fov-fov)>.05){camera.fov=lerp(camera.fov,fov,1-Math.exp(-dt*4));camera.updateProjectionMatrix()}
 if(player)player.visible=camCur>.75}

/* ================= NPC UPDATE ================= */
const tmpV=new THREE.Vector3();
function sched(id){return NPCS[id].sched(hour())}
function updateNPCs(dt){if(!S||!player)return;for(const id in npcObj){const o=npcObj[id],ch=o.ch,tg=sched(id);
  if(!tg||(tg[2]||'crown')!==AREA.id){ch.visible=false;continue}
  if(!ch.visible){ch.visible=true;ch.position.set(tg[0],0,tg[1])}
  const dx=tg[0]-ch.position.x,dz=tg[1]-ch.position.z,d=Math.hypot(dx,dz);let spd=0;
  const busy=panelOpen&&near&&near.npc===id;
  if(d>.3&&!busy){spd=Math.min(2.4,d*2);ch.position.x+=dx/d*spd*dt;ch.position.z+=dz/d*spd*dt;collideNPC(ch.position);ch.rotation.y=Math.atan2(dx,dz)}
  else{const pd=Math.hypot(ppos.x-ch.position.x,ppos.z-ch.position.z);if(pd<5){const a=Math.atan2(ppos.x-ch.position.x,ppos.z-ch.position.z);ch.rotation.y+=wrapA(a-ch.rotation.y)*clamp(dt*5,0,1)}}
  ch.userData.talk=busy;ch.userData.look=ppos;animChar(ch,spd,dt)}
 player.userData.look=near&&near.npc&&npcObj[near.npc]?npcObj[near.npc].ch.position:null;
 const nightHide=hour()>=22||hour()<6;
 for(const c of CIT){c.ch.visible=(c.area||'crown')===AREA.id&&!(nightHide&&c.night);if(!c.ch.visible)continue;c.ch.userData.look=ppos;
  if(!c.t||c.wait>0){c.wait-=dt;if(c.wait<=0||!c.t){const a=Math.random()*Math.PI*2,r=9+Math.random()*27;c.t=c.home?c.home():[Math.cos(a)*r,Math.sin(a)*r];if(c.wait<=0)c.wait=0}animChar(c.ch,0,dt);if(c.wait>0)continue}
  const dx=c.t[0]-c.ch.position.x,dz=c.t[1]-c.ch.position.z,d=Math.hypot(dx,dz);
  if(d<.4){c.wait=2+Math.random()*6;c.t=null;animChar(c.ch,0,dt);continue}
  c.ch.position.x+=dx/d*1.7*dt;c.ch.position.z+=dz/d*1.7*dt;collideNPC(c.ch.position);c.ch.rotation.y=Math.atan2(dx,dz);animChar(c.ch,1.7,dt)}}
function collideNPC(p){for(const c of CIRC){const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz),m=c.r+.4;if(d<m&&d>1e-4){p.x=c.x+dx/d*m;p.z=c.z+dz/d*m}}}

/* ================= HUD ================= */
// overall level: one plus every skill level, so any way of living moves it up
const charLevel=()=>1+SK.reduce((n,k)=>n+lvl(S.skills[k]||0),0);
/* the HUD portrait is the player's own character, rendered once into a small canvas whenever the look changes */
let porR=null,porKey='',porFail=false;
function drawPortrait(){if(!S||!CHAR.ready||porFail||mode!=='play')return;const key=JSON.stringify(S.look)+(charTex.loaded|0);if(key===porKey)return;porKey=key;
 try{if(!porR){porR=setupRenderer(new THREE.WebGLRenderer({canvas:$('hPor'),antialias:true,alpha:true}));porR.setPixelRatio(1);porR.setSize(168,168,false)}
  const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight('#ffffff','#6a5aa8',1.05));const dl=new THREE.DirectionalLight('#fff3e0',.9);dl.position.set(.8,2.2,3);sc.add(dl);
  const ch=makeChar(S.look);sc.add(ch);ch.updateMatrixWorld(true);
  const fr=frameOf(S.look)==='Masculine'?'M':'F',E=CHAR.info[fr].eye,k=HEIGHT_K[S.look.height]||1;
  const cam=new THREE.PerspectiveCamera(26,1,.05,10);cam.position.set(.08,E.y*k+.03,E.z*k+.72);cam.lookAt(0,E.y*k-.045,E.z*k);
  porR.render(sc,cam);sc.remove(ch);disposeTree(ch)}catch(e){porFail=true}}
function updateHUD(){if(!S)return;$('hName').textContent=S.name;const L=charLevel();$('hLv').textContent=L;$('hLvT').textContent=t('hud.lv',{n:L});
 $('hCoord').textContent=`${Math.round(ppos.x)}, ${Math.round(ppos.z)}`;drawPortrait();$('hStage').textContent=t('hud.chapter',{stage:stageName(S.stage),rep:(S.rep>0?'+':'')+S.rep});$('hTime').textContent=fmtT();
 $('hMoney').textContent=S.debt?t('hud.owes',{m:S.money,d:S.debt}):t('hud.money',{m:S.money});
 $('bEn').style.width=S.energy+'%';$('bHu').style.width=S.hunger+'%';$('hEn').textContent=Math.round(S.energy);$('hHu').textContent=Math.round(S.hunger);
 $('hAmb').innerHTML=S.ambition?`${esc(t('hud.amb'))} <b>${esc(t('amb.'+S.ambition))}</b> · ${esc(ambGoal(S.ambition))}`:(S.flags.welcomed?esc(t('hud.amb.none',{key:keyLabel(bindsOf('character')[0])})):'');
 $('kQ').textContent=keyLabel(bindsOf('quests')[0]);$('kM').textContent=keyLabel(bindsOf('map')[0]);$('kC').textContent=keyLabel(bindsOf('character')[0]);
 updateTracker()}
let trkKey='';
function updateTracker(force){if(!S)return;const el=$('trk'),q=curQ();if(roadOn())return roadTracker(el,force);el.classList.toggle('mini',!!SET.trackerMin);
 let h;
 if(!q)h=`<div class="hd"><span class="k">${esc(t('trk.free.k'))}</span>${minBtn()}</div><div class="body"><h4>${esc(t('trk.free.t'))}</h4><div class="d">${esc(t('trk.free.d'))}</div></div>`;
 else{const cur=curObj(q);
  h=`<div class="hd"><span class="k">${esc(t('trk.mission'))} · ${S.qi+1}/${QUESTS.length}</span>${minBtn()}</div><h4>${esc(qTitle(q))}</h4><div class="body"><div class="d">${esc(t(`q.${q.id}.d`))}</div>`+
  q.obj.map(o=>{const d=o.done(S),c=o===cur;const pr=o.prog&&!d?` <span class="pr">(${o.prog(S)[0]}/${o.prog(S)[1]})</span>`:'';return`<div class="ob ${d?'done':c?'':'next'}"><span class="m">${d?'✓':c?'◆':'·'}</span><span>${esc(objText(q,o))}${pr}</span></div>`}).join('')+
  `<div class="nav"><span class="arr" id="trkArr">↑</span><span id="trkDist"></span></div><div class="rw">${esc(t('trk.reward'))} ${esc(t(`q.${q.id}.r`))}</div></div>`}
 const j=S.cour&&S.cour.job;
 if(j){const left=Math.max(0,j.limit-Math.round(T-(j.t0==null?T:j.t0)));h=`<div class="job"><div class="hd"><span class="k">${esc(t('trk.job'))}</span></div><div class="d">${esc(t('trk.job.to',{place:t('loc.'+j.id),where:t('loc.'+j.a)}))}</div><div class="d">${esc(left>0?t('trk.job.time',{s:left,p:Math.round(j.pay*1.4)}):t('trk.job.late',{p:j.pay}))}</div></div>`+h}
 h+=roadCard();
 const key=h+I18N.lang;if(key===trkKey&&!force)return;trkKey=key;el.innerHTML=h;
 const mb=el.querySelector('.min');mb.onclick=()=>{SET.trackerMin=!SET.trackerMin;saveSettings();updateTracker(true)}}
const minBtn=()=>`<button class="min" aria-label="${esc(t(SET.trackerMin?'trk.expand':'trk.collapse'))}" title="${esc(t(SET.trackerMin?'trk.expand':'trk.collapse'))}">${SET.trackerMin?'▸':'▾'}</button>`;
// where the current objective is; if it is in another area, point to the way there (door, exit or ferry)
function targetPos(){const rt=roadTarget();if(rt!==undefined)return rt;
 const j=S.cour&&S.cour.job;if(j)return routeTo(j.a,j.p,3.2);
 if(roadFollow())return routeTo('crown',[8.6,11.2],4.4);
 const q=curQ();if(!q)return null;const o=curObj(q),tg=o.tg&&o.tg();if(!tg)return null;
 let area,pt;
 if(tg[0]==='@'){const id=tg.slice(1);if(AREAS[id]&&AREAS[id].kind==='in'){area=id;const sp=SPOTS.find(x=>x.a===id&&x.lm===false&&!x.id.endsWith('_exit'));pt=sp.p}
  else{const sp=SPOTS.find(x=>x.id===id&&x.lm!==false);area=sp?sp.a:'crown';pt=sp&&sp.p}}
 else{const sc=sched(tg);if(!sc)return null;area=sc[2]||'crown';const n=npcObj[tg];pt=area===AREA.id&&n.ch.visible?[n.ch.position.x,n.ch.position.z]:[sc[0],sc[1]]}
 if(!pt)return null;
 return routeTo(area,pt,tg[0]==='@'?3.2:2.95)}
// the marker shows the target itself, or the way out of here toward it (door, exit, Skybridge or ferry)
function routeTo(area,pt,h){if(area===AREA.id)return[pt[0],h,pt[1]];
 const way=s=>{const x=SPOTS.find(y=>y.id===s);return[x.p[0],3.2,x.p[1]]};
 if(AREA.kind==='in')return way(AREA.id+'_exit');
 if(AREA.id==='prism')return way('p_bridge');
 if(AREA.id!=='crown')return way(AREA.id==='verdant'?'v_dock':'a_dock');
 if(area==='prism')return way('bridge');
 if(AREAS[area]&&AREAS[area].kind==='in')return way(area);
 return way('gate')}
function updateNav(mt){const a=$('trkArr'),d=$('trkDist');if(!a||!d)return;
 if(!mt){a.style.visibility='hidden';if(roadOn()){d.textContent='';return}const q=curQ(),tg=q&&curObj(q).tg&&curObj(q).tg();d.textContent=tg&&tg[0]!=='@'?t('trk.away',{name:first(tg)}):'';return}
 a.style.visibility='';const dx=mt[0]-ppos.x,dz=mt[2]-ppos.z,dist=Math.hypot(dx,dz);const rel=wrapA(Math.atan2(dx,dz)-yawS);a.style.transform=`rotate(${-rel}rad)`;
 d.textContent=dist<3?t('trk.here'):t('trk.dist',{m:Math.round(dist)})}
// mini-map (north up)
const mm=$('mm'),mx=mm.getContext('2d');let mmT=0;
function drawMinimap(mt){const W=mm.width,c=W/2,A=AREA,sc=(W/2-6)/A.mapR;mx.clearRect(0,0,W,W);
 const P=(x,z)=>[c+x*sc,c+z*sc];
 mx.fillStyle='rgba(20,14,50,.85)';mx.beginPath();mx.arc(c,c,W/2,0,7);mx.fill();
 const ground={forest:'#26402f',crown:'#4a3f78',verdant:'#3f7a55',azure:'#8a7a58',prism:'#3a3466'}[A.id]||'#5a4a88';
 mx.fillStyle=ground;mx.strokeStyle='rgba(232,196,106,.7)';mx.lineWidth=2;
 if(A.kind==='in'){const [x0,z0]=P(-A.W/2,-A.D/2);mx.fillRect(x0,z0,A.W*sc,A.D*sc);mx.strokeRect(x0,z0,A.W*sc,A.D*sc)}
 else{const R=(A.R||72)*sc;mx.beginPath();mx.arc(c,c,R,0,7);mx.fill();mx.beginPath();mx.arc(c,c,R,0,7);mx.stroke()}
 if(A.mini)A.mini(mx,P,sc);
 if(A.id==='crown'){mx.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<4;i++){mx.save();mx.translate(c,c);mx.rotate(i*Math.PI/2);mx.fillRect(-2.5*sc,12*sc,5*sc,46*sc);mx.restore()}}
 if(A.id==='azure'){mx.fillStyle='#3fd2e0';const [x,z]=P(0,22);mx.beginPath();mx.arc(x,z,36*sc,0,7);mx.fill()}
 mx.fillStyle='#8f7fd0';for(const b of COLL){if(b.h<(A.kind==='in'?.8:5)||A.kind==='in'&&(b.x1-b.x0>A.W||b.z1-b.z0>A.D||Math.abs(b.z0)>=A.D/2||Math.abs(b.x0)>=A.W/2&&Math.abs(b.x1)>=A.W/2))continue;const [x0,z0]=P(b.x0,b.z0),[x1,z1]=P(b.x1,b.z1);mx.fillRect(x0,z0,x1-x0,z1-z0)}
 if(A.id==='crown'){mx.fillStyle='#6fe0ff';mx.beginPath();mx.arc(c,c,6*sc,0,7);mx.fill()}
 for(const sp of SPOTS){if(sp.a!==A.id||sp.on&&!sp.on())continue;const [x,z]=P(sp.p[0],sp.p[1]);mx.fillStyle=sp.id.endsWith('_exit')?'#ffd98a':'rgba(255,255,255,.55)';mx.beginPath();mx.arc(x,z,W*.014,0,7);mx.fill()}
 for(const id in npcObj){const o=npcObj[id];if(!o.ch.visible||!S.rel[id].met&&id!=='seren')continue;const [x,z]=P(o.ch.position.x,o.ch.position.z);mx.fillStyle='#d9c2ff';mx.beginPath();mx.arc(x,z,W*.02,0,7);mx.fill()}
 if(mt){const [x,z]=P(mt[0],mt[2]);const r=W*.035+Math.sin(T*4)*W*.006;mx.fillStyle='#ffd76a';mx.beginPath();mx.moveTo(x,z-r);mx.lineTo(x+r,z);mx.lineTo(x,z+r);mx.lineTo(x-r,z);mx.closePath();mx.fill()}
 const [px,pz]=P(ppos.x,ppos.z);mx.save();mx.translate(px,pz);
 mx.fillStyle='rgba(255,255,255,.12)';mx.beginPath();mx.moveTo(0,0);mx.arc(0,0,W*.16,Math.PI/2-yawS-.5,Math.PI/2-yawS+.5);mx.closePath();mx.fill();
 mx.rotate(-face+Math.PI);mx.fillStyle='#fff';mx.beginPath();mx.moveTo(0,-W*.045);mx.lineTo(W*.03,W*.03);mx.lineTo(-W*.03,W*.03);mx.closePath();mx.fill();mx.restore()}

/* ================= CHARACTER MENU (journal) ================= */
const JT=['missions','character','inventory','skills','people','memories'];let jtab='missions';
function toggleJournal(tab){if(tab&&journalOpen&&jtab!==tab){jtab=tab;return drawJournal()}
 journalOpen=!journalOpen;$('journal').classList.toggle('hide',!journalOpen);clearHeld();if(journalOpen){if(tab)jtab=tab;drawJournal();tutEvent(jtab==='missions'?'quests':jtab==='character'?'char':'');}else drawHint(true)}
$('journal').addEventListener('click',e=>{if(e.target.id==='journal')toggleJournal()});
function drawJournal(){if(jtab==='missions')tutEvent('quests');if(jtab==='character')tutEvent('char');
 $('jtabs').innerHTML=JT.map(k=>`<button role="tab" aria-selected="${k===jtab}" class="${k===jtab?'on':''}" data-t="${k}">${esc(t('j.'+k))}${k==='missions'?` <kbd>${esc(keyLabel(bindsOf('quests')[0]))}</kbd>`:k==='character'?` <kbd>${esc(keyLabel(bindsOf('character')[0]))}</kbd>`:''}</button>`).join('')+`<button class="x" data-x="1">${esc(t('ui.close'))} ✕</button>`;
 $('jtabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.dataset.x)return toggleJournal();jtab=b.dataset.t;drawJournal()});
 let h='';const q=curQ();
 if(jtab==='missions'){
  if(q){const cur=curObj(q);h+=`<div class="qcard"><h4>${esc(t('trk.mission'))} ${S.qi+1}/${QUESTS.length}</h4><h3>${esc(qTitle(q))}</h3><div class="mem">${esc(t(`q.${q.id}.d`))}</div>`+
   q.obj.map(o=>{const d=o.done(S);const pr=o.prog&&!d?` (${o.prog(S)[0]}/${o.prog(S)[1]})`:'';return`<div class="qrow ${d?'done':''}"><span class="m">${d?'✓':o===cur?'◆':'·'}</span><span>${esc(objText(q,o)+pr)}</span></div>`}).join('')+
   `<div class="mem" style="margin-top:8px"><b>${esc(t('trk.reward'))}</b> ${esc(t(`q.${q.id}.r`))}</div><div class="mem"><b>${esc(t('j.giver'))}</b> ${esc(guidance())}</div></div>`}
  else h+=`<div class="qcard"><h3>${esc(t('trk.free.t'))}</h3><div class="mem">${esc(t('trk.free.d'))}</div></div>`;
  h+=`<h4>${esc(t('j.done'))}</h4>`+(S.qi?QUESTS.slice(0,S.qi).map(x=>`<div class="qrow done"><span class="m">✓</span><span>${esc(qTitle(x))} — ${esc(t(`q.${x.id}.r`))}</span></div>`).join(''):`<div class="mem">${esc(t('j.none'))}</div>`);
  h+=`<h4>${esc(t('j.later'))}</h4>`+QUESTS.slice(S.qi+1).map(()=>`<div class="qrow"><span class="m">·</span><span>${esc(t('j.hidden'))}</span></div>`).join('');
  h+=`<h4>${esc(t('j.paths'))}</h4>`+PATHS.map(p=>`<div class="qrow ${pathOpen(p)?'':'done'}"><span class="m">${pathOpen(p)?'◆':'·'}</span><span><b>${esc(t('path.'+p.id))}</b> — ${Object.entries(p.req).map(([k,v])=>`${esc(skillName(k))} ${lvl(S.skills[k])}/${v}`).join(', ')}. ${esc(t('path.'+p.id+'.d'))}${p.live?'':` <span class="later">${esc(t('ui.later'))}</span>`}</span></div>`).join('')}
 if(jtab==='character'){
  h+=`<h4>${esc(S.name)}</h4><div class="mem">${esc(t('j.summary',{day:S.day,money:S.money,rep:S.rep,outfits:S.owned.length}))}<br>${esc(t('j.home'))} ${esc(S.flags.rented?t('j.home.room'):t('j.home.none'))}${S.freeNights>0&&S.flags.rented?' · '+esc(tn('home.role.free',S.freeNights)):''}<br>${esc(t('j.look',{frame:opt('frame',S.look.frame||frameOf(S.look)),hair:opt('hair',S.look.hair),outfit:outName(S.look.outfit)}))}</div>`;
  h+=`<h4>${esc(t('j.ambition'))}</h4>`+(S.ambition?`<div class="qcard"><h3>${esc(t('amb.'+S.ambition))}</h3><div class="mem">${esc(t(`amb.${S.ambition}.d`))}</div><div class="mem"><b>${esc(t('j.milestone'))}</b> ${esc(ambGoal(S.ambition))}${S.amb[S.ambition]?'':' · '+esc(t('j.milestoneReward'))}</div></div>`:`<div class="mem">${esc(t('j.noAmbition'))}</div>`);
  h+=`<div class="mem" style="margin:6px 0">${esc(t('j.changeAmb'))}</div><div class="amb">${AMBITIONS.map(a=>`<button class="btn${S.ambition===a.id?' gold':''}" data-amb="${a.id}">${esc(t('amb.'+a.id))}<small>${esc(t(`amb.${a.id}.d`))}</small></button>`).join('')}</div>`;
  h+=`<h4>${esc(t('j.stages'))}</h4><div class="stg">${STAGES.map(i=>`<span class="${i===S.stage?'now':i<S.stage?'past':''}">${esc(stageName(i))}</span>`).join('')}</div>`;
  h+=`<div class="opts" style="margin-top:10px"><button class="btn" id="jSave">${esc(t('home.save'))}</button><button class="btn" id="jEdit">${esc(t('j.edit'))}</button></div>`}
 if(jtab==='inventory'){
  h+=`<h4>${esc(t('inv.money'))}</h4><div class="mem">${esc(t('hud.money',{m:S.money}))}${S.debt?' · '+esc(t('inv.debt',{d:S.debt})):''}</div>`;
  const items=[];if(S.flags.rented)items.push('key');if(S.job.hired)items.push('apron');if(S.edu.enrolled)items.push(S.edu.passed?'cert':'seal');if(S.flags.ledger)items.push('ledger');if(S.flags.apprentice)items.push('needle');
  h+=`<h4>${esc(t('inv.items'))}</h4>`+(items.length?`<div class="grid2">${items.map(k=>`<div class="item"><b>${esc(t('item.'+k))}</b>${esc(t('item.'+k+'.d'))}</div>`).join('')}</div>`:`<div class="mem">${esc(t('inv.empty'))}</div>`);
  h+=`<h4>${esc(t('inv.outfits'))}</h4><div class="mem">${esc(t('inv.cosmetic'))}</div><div class="grid2">${ownedNow().filter(k=>OUTFITS[k]).map(k=>`<div class="item"><b>${esc(outName(k))}</b>${esc(outCat(k))}<br><button class="btn${S.look.outfit===k?' gold':''}" data-wear="${k}" ${S.look.outfit===k?'disabled':''}>${esc(t(S.look.outfit===k?'inv.wearing':'inv.wear'))}</button></div>`).join('')}</div>`;
  h+=`<div class="mem" style="margin-top:8px">${esc(t('inv.shop'))}</div>`}
 if(jtab==='skills'){h+=`<h4>${esc(t('j.skillsT'))}</h4>`+SK.map(k=>{const l=lvl(S.skills[k]),a=12*l*l,b=12*(l+1)*(l+1);return`<div class="sk"><span>${esc(skillName(k))}</span><div class="bar"><i style="width:${(S.skills[k]-a)/(b-a)*100}%;background:${SKC[k]}"></i></div><span>${esc(t('j.lv',{n:l}))}</span></div>`}).join('');
  h+=`<h4>${esc(t('j.grow'))}</h4><div class="mem">${esc(t('j.growText'))}</div>`;
  h+=`<h4>${esc(t('j.career'))}</h4><div class="mem">${esc(t('loc.cafe'))}: ${esc(S.job.hired?t('j.cafeJob',{rank:rankName(S.job.rank),n:S.job.shifts}):t('j.notHired'))}<br>${esc(t('loc.academy'))}: ${esc(S.edu.passed?t('item.cert'):S.edu.enrolled?t('academy.role.enrolled',{n:S.edu.lessons}):t('academy.role.not'))}${S.flags.apprentice?'<br>'+esc(t('loc.atelier'))+': '+esc(t('j.apprentice')):''}</div>`;
  if(S.edu.lessons)h+=`<h4>${esc(t('j.notes'))}</h4>`+LESSONS.slice(0,S.edu.lessons).map(i=>`<div class="mem"><b>${esc(t(`lesson.${i}.t`))}.</b> ${esc(t(`lesson.${i}.x`))}</div>`).join('')}
 if(jtab==='people'){h+=Object.keys(NPCS).map(id=>{const n=NPCS[id],r=S.rel[id];if(!r.met)return`<div class="npc"><div class="top"><b>${esc(t('j.unmet'))}</b></div></div>`;
  return`<div class="npc"><div class="top"><b>${esc(n.name)}</b><small>${esc(npcF(id,'role'))}</small></div><div class="sk" style="grid-template-columns:130px minmax(0,1fr) 60px"><span>${esc(tier(id))}</span><div class="bar"><i style="width:${(r.v+100)/2}%;background:${r.v>=0?'#e8c46a':'#e76f51'}"></i></div><span>${r.v>0?'+':''}${r.v}</span></div>
  <div class="mem"><b>${esc(t('j.persona'))}</b> ${esc(npcF(id,'persona'))} <b>${esc(t('j.values'))}</b> ${esc(npcF(id,'values'))}</div><div class="mem"><b>${esc(t('j.goal'))}</b> ${esc(npcF(id,'goal'))}</div><div class="mem"><b>${esc(t('j.secret'))}</b> ${esc(r.v>=50?npcF(id,'secret'):t('j.closer'))}</div>
  ${r.mem.length?`<div class="mem" style="margin-top:6px"><b>${esc(t('j.remembers'))}</b></div>`+r.mem.slice(-5).map(m=>`<div class="mem">${esc(t('j.day',{d:m.d}))} · ${esc(memText(m))}</div>`).join(''):''}</div>`}).join('')}
 if(jtab==='memories'){h+=`<h4>${esc(t('j.story'))}</h4>`+(S.log.length?S.log.slice().reverse().map(m=>`<div class="mem">${esc(t('j.day',{d:m.d}))} · ${esc(memText(m))}</div>`).join(''):`<div class="mem">${esc(t('j.nothing'))}</div>`)}
 $('jbody').innerHTML=h;
 if($('jSave'))$('jSave').onclick=()=>{save();toast(t('toast.saved'))};if($('jEdit'))$('jEdit').onclick=()=>{toggleJournal();openCreator(true)};
 $('jbody').querySelectorAll('[data-amb]').forEach(b=>b.onclick=()=>{setAmbition(b.dataset.amb);toast(t('toast.ambition',{name:t('amb.'+b.dataset.amb)}));drawJournal()});
 $('jbody').querySelectorAll('[data-wear]').forEach(b=>b.onclick=()=>{wearOutfit(b.dataset.wear);drawJournal()})}

/* ================= PAUSE, SETTINGS, LANGUAGE, CREDITS ================= */
function openPause(){pauseOpen=true;clearHeld();$('pause').classList.remove('hide');$('pRes').focus({preventScroll:true});drawHint()}
function closePause(){pauseOpen=false;$('pause').classList.add('hide');drawHint(true)}
$('pRes').onclick=closePause;$('pSet').onclick=()=>openSettings('general');$('pCtl').onclick=()=>openSettings('controls');
$('pSave').onclick=()=>{save();toast(t('toast.saved'))};
$('pQuit').onclick=()=>{save();closePause();toTitle()};
const STABS=['general','controls','audio','graphics'];let stab='general';
function openSettings(tab){settingsOpen=true;stab=tab||'general';$('settings').classList.remove('hide');drawSettings()}
function closeSettings(){settingsOpen=false;remapAct=null;$('settings').classList.add('hide');saveSettings()}
$('sDone').onclick=closeSettings;
function drawSettings(){$('stabs').innerHTML=STABS.map(k=>`<button role="tab" class="${k===stab?'on':''}" data-t="${k}">${esc(t('set.'+k))}</button>`).join('');
 $('stabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{stab=b.dataset.t;remapAct=null;drawSettings()});
 const row=(l,sub,ctl)=>`<div class="row"><div class="l">${esc(t(l))}${sub?`<small>${esc(t(sub))}</small>`:''}</div>${ctl}</div>`;
 const seg=(key,vals,lab)=>`<div class="seg">${vals.map(v=>`<button class="opt${SET[key]===v?' on':''}" data-set="${key}" data-v="${v}">${esc(t(lab+v))}</button>`).join('')}</div>`;
 const tog=key=>`<div class="seg"><button class="opt${SET[key]?' on':''}" data-tog="${key}" data-v="1">${esc(t('set.on'))}</button><button class="opt${!SET[key]?' on':''}" data-tog="${key}" data-v="0">${esc(t('set.off'))}</button></div>`;
 const rng=(key,min,max,step,fmt)=>`<span style="display:flex;align-items:center;gap:8px"><input type="range" min="${min}" max="${max}" step="${step}" value="${SET[key]}" data-rng="${key}" aria-label="${esc(t('set.'+key))}"><span class="v" id="v_${key}">${fmt(SET[key])}</span></span>`;
 const pct=v=>Math.round(v*100)+'%';
 let h='';
 if(stab==='general'){h+=row('set.language',null,`<div class="seg">${I18N.LANGS.map(L=>`<button class="opt${I18N.lang===L.id?' on':''}" data-lang="${L.id}">${L.flag} ${L.name}</button>`).join('')}</div>`);
  h+=row('set.textSize','set.textSize.d',seg('textSize',['s','m','l','xl'],'set.ts.'));
  h+=row('set.hints','set.hints.d',tog('hints'));
  h+=row('set.textSpeed','set.textSpeed.d',seg('textSpeed',['instant','fast','normal'],'set.tsp.'));
  h+=row('set.subtitles','set.subtitles.d',`<span class="v">${esc(t('set.always'))}</span>`);
  if(S&&S.tut.done)h+=row('set.replayHints',null,`<button class="btn" id="sReplay">${esc(t('set.replay'))}</button>`)}
 if(stab==='controls'){h+=row('set.sens',null,rng('sens',.3,2.5,.1,v=>(+v).toFixed(1)+'×'));
  h+=row('set.invertY',null,tog('invertY'));
  h+=row('set.toggleRun','set.toggleRun.d',tog('toggleRun'));
  h+=row('set.camDist',null,rng('camDist',2.2,9,.1,v=>(+v).toFixed(1)+' m'));
  h+=`<h4 style="font-family:Unbounded;font-size:14px;color:var(--gold);margin:16px 0 4px">${esc(t('set.keys'))}</h4><div class="mem">${esc(t('set.keys.d'))}</div>`;
  for(const a of ACTIONS){const b=bindsOf(a);h+=row('act.'+a,null,`<span style="display:flex;gap:6px;align-items:center">${b.slice(1).map(c=>`<kbd>${esc(keyLabel(c))}</kbd>`).join('')}<button class="bind${remapAct===a?' wait':''}" data-bind="${a}">${remapAct===a?esc(t('set.press')):esc(keyLabel(b[0]))}</button></span>`)}
  h+=row('act.pause',null,`<kbd>${esc(t('key.esc'))}</kbd>`);
  h+=`<div id="bindMsg" class="mem" style="color:#ffb3a0;min-height:1.5em"></div><button class="btn" id="sReset">${esc(t('set.reset'))}</button>`;
  h+=`<h4 style="font-family:Unbounded;font-size:14px;color:var(--gold);margin:16px 0 4px">${esc(t('set.pad'))}</h4><div class="mem">${esc(t('set.pad.d'))}</div>`;
  h+=`<h4 style="font-family:Unbounded;font-size:14px;color:var(--gold);margin:16px 0 4px">${esc(t('set.touch'))}</h4><div class="mem">${esc(t('set.touch.d'))}</div>`}
 if(stab==='audio'){h+=row('set.master',null,rng('master',0,1,.05,pct));h+=row('set.music',null,rng('music',0,1,.05,pct));h+=row('set.sfx',null,rng('sfx',0,1,.05,pct));h+=`<div class="mem" style="margin-top:8px">${esc(t('set.audio.d'))}</div>`}
 if(stab==='graphics'){h+=row('set.quality','set.quality.d',seg('quality',['auto','high','medium','low'],'set.q.'));
  if(SET.quality==='auto')h+=`<div class="mem">${esc(t('set.q.now',{q:t('set.q.'+qualNow)}))}</div>`;
  h+=row('set.glow','set.glow.d',tog('glow'))}
 $('sbody').innerHTML=h;
 $('sbody').querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{setLang(b.dataset.lang);drawSettings()});
 $('sbody').querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{SET[b.dataset.set]=b.dataset.v;saveSettings();if(b.dataset.set==='textSize')applyTextSize();if(b.dataset.set==='quality')applyQuality(SET.quality==='auto'?qualStart():SET.quality);drawSettings()});
 $('sbody').querySelectorAll('[data-tog]').forEach(b=>b.onclick=()=>{SET[b.dataset.tog]=b.dataset.v==='1';saveSettings();if(b.dataset.tog==='glow')glow=SET.glow&&!!composer;if(b.dataset.tog==='hints'){drawHint(true)}if(b.dataset.tog==='toggleRun')runToggled=false;drawSettings()});
 $('sbody').querySelectorAll('[data-rng]').forEach(r=>r.oninput=()=>{const k=r.dataset.rng;SET[k]=+r.value;$('v_'+k).textContent=k==='sens'?SET[k].toFixed(1)+'×':k==='camDist'?SET[k].toFixed(1)+' m':Math.round(SET[k]*100)+'%';if(k==='camDist')camD=SET[k];audioInit();applyVolumes();saveSettings()});
 $('sbody').querySelectorAll('[data-bind]').forEach(b=>b.onclick=()=>{remapAct=b.dataset.bind;drawSettings()});
 if($('sReset'))$('sReset').onclick=()=>{resetBinds();drawSettings();updateHUD()};
 if($('sReplay'))$('sReplay').onclick=()=>{S.tut={d:{},done:false};tutStat={moved:0,look:0,ran:0};toast(t('toast.hintsOn'));drawSettings()}}
function finishRemap(code){const a=remapAct;remapAct=null;if(code==='Escape'){drawSettings();return}const other=actionUsing(code,a),prev=bindsOf(a)[0];const err=rebind(a,code);drawSettings();const msg=$('bindMsg');
 if(msg&&err)msg.textContent=t(err,{key:keyLabel(code),action:t('act.'+actionUsing(code,a))});
 else if(msg&&other)msg.textContent=t('set.bind.swapped',{key:keyLabel(code),action:t('act.'+other),old:keyLabel(prev)});hintKey='';nearKey='';updateHUD()}
function setLang(l){SET.lang=l;saveSettings();I18N.set(l)}
function langModal(firstRun){modal(`<h3>${esc(t('lang.title'))}</h3><p>${esc(t('lang.sub'))}</p><div class="lang">${I18N.LANGS.map(L=>`<button class="btn${I18N.lang===L.id?' gold':''}" data-l="${L.id}"><span style="font-size:24px">${L.flag}</span>${L.name}</button>`).join('')}</div>`,{locked:firstRun});
 $('mbox').querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{setLang(b.dataset.l);modal.locked=false;closeModal()})}
function creditsModal(){const li=(p,n)=>Array.from({length:n},(_,i)=>`<li>${esc(t(p+i))}</li>`).join('');
 modal(`<h3>${esc(t('cred.title'))}</h3><p>${esc(t('cred.p'))}</p><b>${esc(t('cred.tech'))}</b><ul>${li('cred.t.',6)}</ul><b>${esc(t('about.works'))}</b><ul>${li('about.w.',10)}</ul><b>${esc(t('about.later'))}</b><ul>${li('about.l.',4)}</ul><p style="font-size:14px;opacity:.75">${esc(t('about.saves'))}</p><button class="btn gold" data-close>${esc(t('ui.close'))}</button>`)}

/* ================= CREATOR ================= */
const cscene=new THREE.Scene();
const ccam=new THREE.PerspectiveCamera(34,1,.1,100);
// studio light: a warm key from the front, cool fill, and a violet and a gold light from behind that draw the outline
cscene.add(new THREE.HemisphereLight('#dfe4ff','#6a5578',.42));for(const [c,i,x,y,z] of [['#fff0dc',.95,1.6,2.6,3.2],['#a98cff',.9,-3.2,2.6,-2.6],['#ffc27a',.7,3.4,2.2,-2.4]]){const l=new THREE.DirectionalLight(c,i);l.position.set(x,y,z);cscene.add(l)}
{const ped=mesh(new THREE.CylinderGeometry(1.1,1.25,.25,40),SM('#3a2c66',{roughness:.22}),false);ped.position.y=-.125;cscene.add(ped);const ring=mesh(new THREE.TorusGeometry(1.15,.04,8,60),TM('#ffdf9a','#e8b04a',.7),false);ring.rotation.x=Math.PI/2;cscene.add(ring);
 const bg=mesh(new THREE.SphereGeometry(20,24,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,map:canvasTex(512,256,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0c0824');g.addColorStop(.42,'#2a1b5c');g.addColorStop(.56,'#5b3a86');g.addColorStop(.62,'#2c1c56');g.addColorStop(1,'#120b2c');x.fillStyle=g;x.fillRect(0,0,w,h);for(let i=0;i<9;i++){const a=i/9*w+18,q=x.createRadialGradient(a,h*.5,2,a,h*.5,34);q.addColorStop(0,i%2?'rgba(255,196,110,.35)':'rgba(170,130,255,.35)');q.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=q;x.fillRect(a-40,h*.5-40,80,80)}})}),false);cscene.add(bg);
 for(let i=0;i<24;i++){const s=mesh(new THREE.OctahedronGeometry(.025+rnd()*.04,0),TM('#b48cff','#8b6cff',.8),false);s.position.set((rnd()-.5)*9,rnd()*4,-3-rnd()*5);cscene.add(s)}}
let cChar=null,cRot=0,editing=false,cZoom=0,cZoomS=0;
let CL={name:'',frame:'Feminine',face:'Classic',features:'Natural',species:'Human',body:'Athletic',height:'Average',cw:0,skin:SKINS[2],hair:'Long flow',hairColor:HAIRC[1],eyes:EYES[3],outfit:'street',acc:'None',makeup:'Soft glow',voice:'Warm',anim:'Confident'};
function cBuild(){if(cChar){cscene.remove(cChar);disposeTree(cChar)}cChar=makeChar(CL);cscene.add(cChar)}
function cFields(){const sw=(k,arr)=>`<div class="opts" role="radiogroup" aria-label="${esc(t('cr.'+k))}">${arr.map((c,i)=>`<button class="sw${CL[k]===c?' on':''}" style="background:${c}" data-k="${k}" data-v="${c}" role="radio" aria-checked="${CL[k]===c}" aria-label="${esc(t('cr.swatch',{n:i+1}))}"></button>`).join('')}</div>`;
 const op=(k,arr)=>`<div class="opts" role="radiogroup" aria-label="${esc(t('cr.'+k))}">${arr.map(c=>`<button class="opt${CL[k]===c?' on':''}" data-k="${k}" data-v="${esc(c)}" role="radio" aria-checked="${CL[k]===c}">${esc(opt(k,c))}</button>`).join('')}</div>`;
 const F=(k,b)=>`<div class="field"><span class="lbl">${esc(t('cr.'+k))}</span>${b}</div>`;
 const outs=editing?ownedNow():FREE_OUTFITS();
 $('cfields').innerHTML=(editing?'':`<div class="field"><label for="cName">${esc(t('cr.name'))}</label><input type="text" id="cName" maxlength="18" placeholder="${esc(t('cr.namePh'))}" value="${esc(CL.name)}"></div>`)+
  (editing?'':F('species',op('species',['Human','Aetherian'])+`<div style="font-size:13px;opacity:.7;margin-top:6px">${esc(t('cr.originNote'))}</div>`))+
  F('frame',op('frame',FRAMES))+F('body',op('body',frameOf(CL)==='Masculine'?BODIES_M:BODIES_F))+F('height',op('height',HEIGHTS))+F('face',op('face',FACES))+F('features',op('features',FEATURES))+F('skin',sw('skin',CL.species==='Aetherian'?['#e4dcff','#d0c4ff','#bfe0ff','#ffd8f0','#c9a8ff','#8e7ad8']:SKINS))+F('eyes',sw('eyes',EYES))+
  F('hair',op('hair',frameOf(CL)==='Masculine'?HAIRS_M:HAIRS_F))+F('hairColor',sw('hairColor',HAIRC))+F('makeup',op('makeup',MAKEUP))+F('acc',op('acc',ACCS))+
  F('outfit',`<div class="opts" role="radiogroup">${outs.map(k=>`<button class="opt${CL.outfit===k?' on':''}" data-k="outfit" data-v="${k}" role="radio" aria-checked="${CL.outfit===k}">${esc(outName(k))}</button>`).join('')}</div>`)+
  F('cw',`<div class="opts" role="radiogroup" aria-label="${esc(t('cr.cw'))}">${CWAYS.map((c,i)=>`<button class="sw${(CL.cw|0)===i?' on':''}" style="background:${cwSwatch(i)}" data-k="cw" data-v="${i}" role="radio" aria-checked="${(CL.cw|0)===i}" aria-label="${esc(t('cw.'+i))}" title="${esc(t('cw.'+i))}"></button>`).join('')}</div>`)+
  F('voice',op('voice',VOICES))+F('anim',op('anim',ANIMS));
 $('cfields').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{CL[b.dataset.k]=b.dataset.v;if(b.dataset.k==='species')CL.skin=CL.species==='Aetherian'?'#e4dcff':SKINS[2];if(b.dataset.k==='frame'){const m=CL.frame==='Masculine';CL.hair=m?'Short crop':'Long flow';if(!(m?BODIES_M:BODIES_F).includes(CL.body))CL.body='Athletic';CL.makeup=m?'None':CL.makeup}cFields();cBuild();blipC()});
 const n=$('cName');if(n)n.oninput=()=>CL.name=n.value}
$('cFace').onclick=()=>{cZoom=1};$('cFull').onclick=()=>{cZoom=0};
function blipC(){audioInit();if(AC){const t0=AC.currentTime;tone(f(76),t0,.25,'sine',.06)}}
function openCreator(edit){editing=!!edit;if(edit)CL=Object.assign({},S.look,{name:S.name});mode='creator';$('title').classList.add('hide');$('hud').classList.add('hide');$('creator').classList.remove('hide');$('cgo').textContent=t(edit?'ui.done':'cr.go');$('cback').classList.toggle('hide',!!edit);cFields();cBuild()}
$('cback').onclick=()=>{$('creator').classList.add('hide');toTitle()};
$('cgo').onclick=()=>{audioInit();if(editing){const nm=S.name;S.look=Object.assign({},CL);delete S.look.name;S.name=nm;rebuildPlayer();save();$('creator').classList.add('hide');$('hud').classList.remove('hide');mode='play';return}
 const name=(CL.name||'').trim()||t('cr.defaultName');const look=Object.assign({},CL);delete look.name;S=fresh(look,name);save();$('creator').classList.add('hide');startWorld();intro()};

/* ================= FLOW ================= */
function startWorld(){shopSync();setArea(S.area||'crown');$('mmLbl').textContent=t('loc.'+AREA.id);rebuildPlayer();ppos.set(S.pos[0],0,S.pos[1]);vel.set(0,0,0);onGround=true;player.position.copy(ppos);refreshLabels();placeNPCs();
 if(AREA.id==='crown'&&S.pos[0]===0&&S.pos[1]===22){yaw=face=Math.PI}pitch=.32;yawS=yaw;pitchS=pitch;camD=SET.camDist;updateCamera(0,true);trkKey='';updateHUD()}
function toTitle(){mode='title';setArea('crown');$('hud').classList.add('hide');$('title').classList.remove('hide');closePanel();if(journalOpen)toggleJournal();refreshTitle()}
// introduction: five short cards that explain where you are, who you are and what you can do
let cineT=0,cineI=0,cineCardT=0;const CINE_N=5,CINE_LEN=5.2;
function intro(){mode='intro';cineT=0;cineI=-1;$('cine').classList.remove('hide');$('cskip').classList.remove('hide');$('cineD').innerHTML=Array.from({length:CINE_N},()=>'<i></i>').join('');cineNext()}
function cineNext(){cineI++;if(cineI>=CINE_N)return endIntro();cineCardT=0;const c=$('cineC');c.style.opacity=0;
 setTimeout(()=>{$('cineT').textContent=t(`cine.${cineI}.t`);$('cineS').textContent=t(`cine.${cineI}.s`);c.style.opacity=1},cineI?350:50);
 $('cineD').querySelectorAll('i').forEach((d,i)=>d.classList.toggle('on',i===cineI))}
$('cine').onclick=()=>{if(mode==='intro')cineNext()};
function endIntro(){if(mode!=='intro')return;$('cine').classList.add('hide');$('cskip').classList.add('hide');mode='play';$('hud').classList.remove('hide');updateCamera(0,true);updateHUD();
 const q=curQ();if(q)banner(t('banner.new'),qTitle(q),objText(q,curObj(q)));drawHint(true)}
$('cskip').onclick=endIntro;
function refreshTitle(){const has=!!(S||loadSave());$('bCont').classList.toggle('hide',!has);$('bNew').classList.toggle('gold',!has);
 const L=I18N.LANGS.find(x=>x.id===I18N.lang);$('bLangCur').textContent=`${L.flag} ${L.name}`;$('tver').textContent=t('title.ver')}
$('bNew').onclick=()=>{audioInit();if(loadSave()){modal(`<h3>${esc(t('new.t'))}</h3><p>${esc(t('new.p'))}</p><div class="opts" style="gap:10px"><button class="btn gold" id="mYes">${esc(t('new.yes'))}</button><button class="btn" data-close>${esc(t('new.no'))}</button></div>`);$('mYes').onclick=()=>{closeModal();CL.name='';openCreator(false)}}else openCreator(false)};
$('bCont').onclick=()=>{audioInit();const d=loadSave()||S;if(!d)return;S=d;$('title').classList.add('hide');startWorld();mode='play';$('hud').classList.remove('hide');
 toast(t('toast.welcomeBack',{name:S.name}));const q=curQ();if(q)setTimeout(()=>toast(t('toast.current',{obj:objText(q,curObj(q))})),700);if(!S.ambition&&S.flags.welcomed)setTimeout(()=>toast(t('hud.amb.none',{key:keyLabel(bindsOf('character')[0])})),1400);drawHint(true)};
$('bSet').onclick=()=>openSettings('general');$('bLang').onclick=()=>langModal(false);$('bCred').onclick=creditsModal;
$('tQ').onclick=()=>{if(mode==='play'&&!panelOpen&&!pauseOpen)toggleJournal('missions')};
$('tC').onclick=()=>{if(mode==='play'&&!panelOpen&&!pauseOpen)toggleJournal('character')};
$('tM').onclick=()=>{if(mode==='play')worldMap()};
$('tP').onclick=()=>{if(mode==='play'&&!panelOpen&&!journalOpen)openPause()};
// live language switching: everything visible is re-rendered in place
I18N.onChange(()=>{refreshSigns();refreshTitle();hintKey='';nearKey='';trkKey='';if(S){updateHUD();drawHint(true)}if(journalOpen)drawJournal();if(mode==='creator'){cFields();$('cgo').textContent=t(editing?'ui.done':'cr.go')}if(mode==='intro'&&cineI>=0){$('cineT').textContent=t(`cine.${cineI}.t`);$('cineS').textContent=t(`cine.${cineI}.s`)}});
addEventListener('afterlife-layout',()=>{hintKey='';nearKey='';if(S)updateHUD()});

/* ================= LOOP ================= */
const clock=new THREE.Clock();let T=0,hudT=0,lastSec=0;
// who gets motion blur on High: the player, what is in their hands, and people close to the camera
LOOK.movers=()=>{const L=[];if(!player||mode!=='play')return L;L.push(player,player.userData.blade);const near=c=>c.visible&&c.position.distanceToSquared(camera.position)<150;for(const e of rd.en)if(near(e.ch))L.push(e.ch,e.ch.userData.blade);for(const c of CIT)if(near(c.ch))L.push(c.ch);return L};
/* Shadows are drawn on every second picture on Medium. They are soft and people move only a little in 1/60 s, so it
   does not show, and it saves about a sixth of the work. */
let shTick=0;function shadowTick(){const half=qualNow!=='low';renderer.shadowMap.autoUpdate=!half;if(half&&(shTick^=1))renderer.shadowMap.needsUpdate=true}
glow=SET.glow&&!!composer;applyQuality(SET.quality==='auto'?qualStart():SET.quality);
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(composer)composer.setSize(w,h);
 const cw=w>700?w-400:w,ch=w>700?h:h*.42;ccam.aspect=cw/ch;ccam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
function loop(){requestAnimationFrame(loop);const raw=clock.getDelta(),dt=Math.min(raw,.1)*roadTime(raw);/* up to 10 fps still runs at real speed: no slow motion on slower computers */T+=dt;LOOK.time.value=T;LOOK.dt=raw;pollGamepad(dt);if(mode==='play'&&!document.hidden)qualTick(raw);
 if(mode==='creator'){const w=innerWidth,h=innerHeight;const wide=w>700;
  if(cChar){cChar.rotation.y=cRot+Math.sin(T*.4)*.25;animChar(cChar,0,dt)}
  cZoomS=lerp(cZoomS,cZoom,clamp(dt*8,0,1));const eyeY=CHAR.ready?CHAR.info[frameOf(CL)==='Masculine'?'M':'F'].eye.y*(HEIGHT_K[CL.height]||1):1.6,fy=lerp(.92,eyeY-.06,cZoomS),fd=lerp(4.3,1.15,cZoomS);cscene.environment=LOOK.tier==='low'?null:envMap(renderer,'room');ccam.position.set(0,fy+.2*(1-cZoomS)+.02*cZoomS,fd);ccam.lookAt(0,fy-.02,0);
  renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);renderer.setClearColor('#1a1240');renderer.clear();
  if(wide){renderer.setViewport(400,0,w-400,h);renderer.setScissor(400,0,w-400,h)}else{renderer.setViewport(0,h*.58,w,h*.42);renderer.setScissor(0,h*.58,w,h*.42)}
  renderer.setScissorTest(true);renderer.render(cscene,ccam);renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);return}
 const paused=overlayOpen()||mode!=='play';if(paused&&document.pointerLockElement)freeMouse();
 if(S&&!paused){const n=Math.ceil(dt/.034);for(let i=0;i<n;i++)updatePlayer(dt/n);if(roadOn())roadTick(dt);else tickTime(dt)}else if(player&&S){(roadOn()?roadAnim:animChar)(player,0,dt)}
 if(S&&(mode==='play'||mode==='intro')&&!pauseOpen)updateNPCs(dt);
 // world animation
 crystal.rotation.y+=dt*.5;{const k=Math.max(0,Math.sin(T*.45));LOOK.pulse=Math.max(0,(LOOK.pulse||0)-dt*.45);crystalU.b.value.x=.03+k*k*k*.55+LOOK.pulse*LOOK.pulse*2.2}crystal.position.y=5+Math.sin(T*.9)*.25;shards.forEach((s,i)=>{const a=T*.7+i*Math.PI/2;s.position.set(Math.cos(a)*2.3,4.6+Math.sin(T*1.3+i)*.5,Math.sin(a)*2.3);s.rotation.y+=dt*2});
 for(let i=0;i<PN;i++){pPos[i*3+1]+=pVel[i]*dt;if(pPos[i*3+1]>11){pPos[i*3+1]=1;const a=Math.random()*6.28,r=Math.random()*2;pPos[i*3]=Math.cos(a)*r;pPos[i*3+2]=Math.sin(a)*r}}pg.attributes.position.needsUpdate=true;
 ISL.forEach(o=>o.g.position.y=o.y+Math.sin(T*.4+o.p)*1.2);
 PODS.forEach(o=>{o.a+=o.sp*dt;o.g.position.set(Math.cos(o.a)*o.r,o.y+Math.sin(T+o.r)*.6,Math.sin(o.a)*o.r);o.g.rotation.y=-o.a+(o.sp>0?0:Math.PI)});
 SPIN.forEach(s=>s.rotation.z+=dt*.3);
 cloudTex.offset.x+=dt*.003;coreGlow.rotation.y+=dt*.3;gateBar.material.opacity=(S&&S.stage>=2?.5:.28)+Math.sin(T*2)*.08;
 const h=S&&mode!=='title'?hour():(9+T*.05)%24;applyTime(h);if(player){if(AREA.level)roadLight(dt);followSun(ppos)}areaLight();animateArea(dt,T);
 const mt=mode==='play'&&S?targetPos():null;marker.visible=!!mt;if(mt){marker.position.set(mt[0],mt[1]+Math.sin(T*3)*.15,mt[2]);marker.rotation.y+=dt*2}
 // camera
 if(mode==='title'||!player){const a=T*.04+.6;camera.position.set(Math.cos(a)*34,9+Math.sin(T*.1)*2,Math.sin(a)*34);camera.lookAt(0,6,0)}
 else if(mode==='intro'){cineT+=dt;cineCardT+=dt;if(cineCardT>CINE_LEN)cineNext();const k=clamp(cineT/(CINE_N*CINE_LEN),0,1),e=k*k*(3-2*k);const a=lerp(.4,Math.PI*1.5,e);const r=lerp(58,7,e);
  camera.position.set(Math.cos(a)*r,lerp(34,3.2,e),Math.sin(a)*r+ppos.z*e*.7);camera.lookAt(lerp(0,ppos.x,e),lerp(5,1.5,e),lerp(0,ppos.z,e))}
 else{updateCamera(dt,false);if(roadOn())roadCam(dt)}
 // hud
 if(S&&mode==='play'){updateNav(mt);mmT+=dt;if(mmT>.06){mmT=0;drawMinimap(mt)}}
 hudT+=dt;if(S&&mode==='play'&&hudT>.25){hudT=0;courierTick();updateHUD();findNear();drawHint();if(Math.floor(T)!==lastSec){lastSec=Math.floor(T);if(!paused)checkMain();S.pos=[ppos.x,ppos.z];if(lastSec%20===0&&!paused)save()}}
 if(S&&mode==='play')roadOn()?roadMusic():musicTick();
 hazeTick(camera);tickShatter(dt);shadowTick();
 if(glow&&composer&&qualBloom())renderHigh(renderer,composer);else renderer.render(scene,camera)}

/* ================= BOOT ================= */
function start(d){buildNPCs();buildCitizens();buildRegionCitizens();buildAtelierModels();
 if(d&&d.S)S=migrate(d.S);if(!S)S=null;
 if(S)refreshLabels();refreshTitle();
 if(d&&d.mode==='play'&&S){$('title').classList.add('hide');startWorld();mode='play';$('hud').classList.remove('hide')}
 loop();
 if(!SET.lang)langModal(true)}
addEventListener('beforeunload',()=>{if(S&&mode==='play')save()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S&&mode==='play')save()});
I18N.set(SET.lang||I18N.detect());
$('tmenu').style.visibility='hidden';
const boot=d=>loadCharacters().then(()=>{$('tmenu').style.visibility='';if(CHAR.failed)toast(t('err.chars'));start(d)});
hot&&hot.ready?hot.ready(boot):boot((hot&&hot.data)||{});
