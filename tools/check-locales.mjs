// Checks the game's dictionaries (apps/web-prototype/locales/*.js):
//  1. every key used by the code exists in English (static t('…') calls, data-i18n attributes,
//     memory keys, and the keys the code builds from game data);
//  2. every language has exactly the same keys as English;
//  3. every translation keeps the same {placeholders} as English, and nothing is empty.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'apps', 'web-prototype');
const D = {};
const ctx = { I18N: { add: (l, d) => { D[l] = Object.assign(D[l] || {}, d); } } };
const langs = fs.readdirSync(path.join(root, 'locales')).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3));
for (const l of langs) vm.runInNewContext(fs.readFileSync(path.join(root, 'locales', l + '.js'), 'utf8'), ctx);
const errors = [];
const en = D.en;
if (!en) { console.error('locales/en.js missing'); process.exit(1); }

// keys the code uses
const used = new Set();
const code = fs.readdirSync(path.join(root, 'js')).map(f => fs.readFileSync(path.join(root, 'js', f), 'utf8')).join('\n');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const m of code.matchAll(/\bt\('([a-z][\w.\- ]*[\w])'/gi)) used.add(m[1]);
for (const m of code.matchAll(/'(mem(?:o)?\.[\w.]+)'/g)) used.add(m[1]);
for (const m of code.matchAll(/'(set\.bind\.\w+)'/g)) used.add(m[1]);
for (const m of html.matchAll(/data-i18n(?:-\w+)?="([^"]+)"/g)) used.add(m[1]);
for (const m of code.matchAll(/\btn\('([\w.]+)'/g)) { used.delete(m[1]); used.add(m[1] + '.one'); used.add(m[1] + '.other'); }
const add = (...k) => k.forEach(x => used.add(x));
const each = (arr, f) => arr.forEach(f);
each(['Intelligence', 'Creativity', 'Physical', 'Social', 'Business', 'Survival', 'Magic'], k => add('skill.' + k));
each([0, 1, 2, 3, 4, 5, 6], i => add('stage.' + i));
each([0, 1, 2], i => add('rank.' + i, `exam.${i}.q`, `exam.${i}.a0`, `exam.${i}.a1`, `exam.${i}.a2`));
each([1, 2], i => add('chap.p.' + i));
each([0, 1, 2, 3], i => add(`lesson.${i}.t`, `lesson.${i}.x`, 'drink.' + i));
each([0, 1, 2, 3, 4, 5, 6, 7], i => add('cit.' + i));
each([0, 1, 2, 3, 4], i => add(`cine.${i}.t`, `cine.${i}.s`, 'cred.t.' + i));
each([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], i => add('about.w.' + i));
each([0, 1, 2, 3], i => add('about.l.' + i));
each(['stranger', 'acquaintance', 'friend', 'goodFriend', 'closeFriend', 'rival', 'friendlyRival', 'enemy'], k => add('tier.' + k));
each(['street', 'casual', 'sport', 'beach', 'formal', 'ranger', 'luxe', 'royal', 'celest', 'winter', 'barista', 'scholar', 'kitchen', 'merchant', 'city', 'summer', 'layered', 'boho', 'studio', 'hero', 'canaan', 'nebula', 'noir'], k => add(`outfit.${k}.n`, `outfit.${k}.cat`));
each(['hero', 'canaan', 'nebula', 'noir'], k => add(`outfit.${k}.d`));
for (const m of code.matchAll(/'(shop\.[\w.]+)'/g)) used.add(m[1]);
each(['designer', 'inventor', 'leader', 'explorer', 'weaver'], k => add('path.' + k, `path.${k}.d`));
each(['academy', 'cafe', 'atelier', 'home', 'market', 'gate'], k => add('loc.' + k, `loc.${k}.sub`));
each(['academy', 'cafe', 'atelier', 'home', 'board', 'gate', 'fountain'], k => add('spot.' + k, 'loc.' + k));
each(['seren', 'kai', 'lio', 'mira', 'vasko', 'nova', 'tamsin', 'marisol'], id => each(['role', 'persona', 'goal', 'values', 'secret'], f => add(`npc.${id}.${f}`)));
each(['cooperate', 'expose', 'fair', 'exploit', 'walked'], k => add('food.' + k, 'mira.g.' + k, 'food.short.' + k));
each(['cert', 'fed', 'exposed', 'fair', 'exploit'], k => add('rep.' + k));
each(['key', 'apron', 'seal', 'cert', 'ledger', 'needle'], k => add('item.' + k, `item.${k}.d`));
each(['big', 'slow', 'up', 'net', 'code', 'none', 'broken'], k => add('cloud.err.' + k));
each(['bug', 'idea', 'other'], k => add('fb.kind.' + k));
add('cred.t.5');
each(['missions', 'character', 'inventory', 'skills', 'people', 'memories'], k => add('j.' + k));
each(['general', 'controls', 'audio', 'graphics', 'language', 'textSize', 'hints', 'textSpeed', 'subtitles', 'sens', 'invertY', 'toggleRun', 'camDist', 'master', 'music', 'sfx', 'glow', 'quality'], k => add('set.' + k));
each(['s', 'm', 'l', 'xl'], k => add('set.ts.' + k));
each(['instant', 'fast', 'normal'], k => add('set.tsp.' + k));
each(['forward', 'back', 'left', 'right', 'run', 'jump', 'interact', 'quests', 'character', 'pause', 'walk', 'map'], k => add('act.' + k));
each(['space', 'enter', 'shift', 'ctrl', 'alt', 'tab', 'esc', 'backspace', 'caps'], k => add('key.' + k));
each(['move', 'look', 'run', 'talk', 'quests', 'char', 'jump'], k => add('hint.' + k, `hint.${k}.touch`));
each(['species', 'frame', 'body', 'face', 'features', 'skin', 'eyes', 'hair', 'hairColor', 'makeup', 'acc', 'outfit', 'voice', 'anim', 'height', 'cw'], k => add('cr.' + k));
const OPT = { species: ['Human', 'Aetherian'], frame: ['Feminine', 'Masculine'], body: ['Classic', 'Slim', 'Athletic', 'Curvy', 'Broad', 'Plus'], height: ['Petite', 'Average', 'Tall'], face: ['Classic', 'Soft', 'Sharp'], features: ['Natural', 'Petite nose', 'Full lips'],
  hair: ['Long flow', 'Soft bob', 'High pony', 'Twin buns', 'Short crop', 'Textured', 'Buzz cut', 'Swept', 'Spiked', 'Curly volume', 'Pixie', 'Wavy', 'Twin braids', 'Afro', 'Curly top', 'Man bun', 'Shoulder length'], makeup: ['None', 'Soft glow', 'Bold lip'], acc: ['None', 'Visor glasses', 'Gold earrings', 'Halo circlet'], voice: ['Warm', 'Bright', 'Low'], anim: ['Relaxed', 'Confident', 'Energetic'] };
for (const c in OPT) OPT[c].forEach(v => add(`opt.${c}.${v}`));
const AMB = ['fortune', 'creator', 'explorer', 'scholar', 'leader', 'icon', 'peace'];
each(AMB, a => add('amb.' + a, `amb.${a}.d`, `amb.${a}.goal`, 'seren.w4.' + a));
each([0, 1, 2], i => add('seren.w2.' + i));
// areas: interior and region spots, region landmarks, world map, region citizens
each(['counter', 'desk', 'lecture', 'library', 'mirror', 'bed', 'wardrobe', 'kitchen', 'exit', 'v_dock', 'a_dock', 'elder', 'village', 'windmill', 'greenhouse', 'beachbar', 'lighthouse', 'lagoon', 'cove', 'bridge', 'p_bridge', 'boutique', 'salon', 'gym', 'depot', 'lofts', 'foodcourt', 'park', 'prismplaza'], k => add('spot.' + k));
each(['bridge', 'p_bridge', 'boutique', 'salon', 'gym', 'depot', 'lofts', 'foodcourt', 'park', 'prismplaza'], k => add('loc.' + k, `loc.${k}.sub`));
each([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], i => add('cw.' + i));
each([0, 1, 2, 3, 4, 5, 6, 7], i => add('salon.shade.' + i));
each(['auto', 'high', 'medium', 'low'], k => add('set.q.' + k));
each(['elder', 'village', 'windmill', 'greenhouse', 'beachbar', 'lighthouse', 'cove', 'dock'], k => add('loc.' + k, `loc.${k}.sub`));
each(['crown', 'verdant', 'azure', 'ash', 'celestial', 'lagoon', 'prism'], k => add('loc.' + k));
each(['crown', 'verdant', 'azure', 'ash', 'celestial', 'prism'], k => add('map.' + k));
each(['verdant', 'azure', 'prism'], r => each([0, 1, 2, 3], i => add(`cit.${r}.${i}`)));
add('toast.walkOn', 'toast.walkOff');
// the Golden Road (js/road.js)
each(['attack', 'dodge', 'burst'], k => add('act.' + k));
each(['first', 'stones', 'key', 'key2', 'lamps', 'boss', 'door'], k => add('road.o.' + k));
each(['drop', 'flame', 'moon'], k => add('road.r.' + k));
each([0, 1, 2], i => add('road.clue.' + i, 'road.end.c.' + i, 'road.end.r.' + i));
each(['forest', 'stone', 'future', 'alpine', 'canaan'], k => add('road.w.' + k, `road.w.${k}.d`));
for (const m of code.matchAll(/'(road\.[psk]\.\w+)'/g)) used.add(m[1]);
add('loc.road', 'loc.road.sub', 'loc.forest', 'road.hp', 'road.li', 'road.leave');
const Q = { welcome: ['talk'], first: ['checkin', 'job', 'shift'], quarter: ['visit', 'deliver'], footing: ['save'], lumen: ['enroll'], bread: ['mira', 'resolve'], exam: ['lessons', 'pass'], weave: ['bond', 'ask'] };
for (const q in Q) { add(`q.${q}.t`, `q.${q}.d`, `q.${q}.r`, 'guide.' + q); Q[q].forEach(o => add(`q.${q}.o.${o}`)); }
// prefixes that are only completed at runtime are not keys themselves
for (const k of [...used]) if (k.endsWith('.') || /\.$/.test(k)) used.delete(k);

for (const k of used) if (en[k] === undefined) errors.push(`en: missing key used by the code: ${k}`);
const ph = s => [...String(s).matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
for (const l of langs) {
  if (l === 'en') continue;
  const d = D[l];
  for (const k in en) {
    if (d[k] === undefined) errors.push(`${l}: missing ${k}`);
    else if (ph(d[k]) !== ph(en[k])) errors.push(`${l}: placeholders differ in ${k}: en {${ph(en[k])}} vs ${l} {${ph(d[k])}}`);
  }
  for (const k in d) if (en[k] === undefined) errors.push(`${l}: extra key not in en: ${k}`);
}
for (const l of langs) for (const k in D[l]) if (!String(D[l][k]).trim()) errors.push(`${l}: empty ${k}`);
const unused = Object.keys(en).filter(k => !used.has(k));
if (errors.length) { console.error(errors.join('\n')); console.error(`\n${errors.length} locale problem(s).`); process.exit(1); }
console.log(`Locales OK: ${langs.join(', ')} · ${Object.keys(en).length} keys each · ${used.size} keys referenced by the code` + (unused.length ? ` · ${unused.length} not referenced statically (${unused.slice(0, 8).join(', ')}${unused.length > 8 ? '…' : ''})` : ''));
