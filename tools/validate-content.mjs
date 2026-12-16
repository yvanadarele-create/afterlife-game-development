// Cross-checks content files so broken references fail CI instead of failing in play.
import { loadContent } from './load-content.mjs';
const c = loadContent();
const errors = [];
const skillIds = new Set(c.skills.skills.map((s) => s.id));
const npcIds = new Set(c.npcs.npcs.map((n) => n.id));
const stageIds = new Set(c.stages.stages.map((s) => s.id));
const cats = new Set(c.outfits.categories);
for (const [name, file] of Object.entries(c)) if (file.version !== 1) errors.push(`${name}: missing version`);
for (const p of c.skills.paths) for (const k of Object.keys(p.requires)) if (!skillIds.has(k)) errors.push(`path ${p.id}: unknown skill ${k}`);
for (const o of c.outfits.items) { if (!cats.has(o.category)) errors.push(`outfit ${o.id}: unknown category`); if (!Number.isInteger(o.aurPrice) || o.aurPrice < 0) errors.push(`outfit ${o.id}: bad price`); }
for (const s of c.quests.mainPath.steps) { if (s.advancesStageTo && !stageIds.has(s.advancesStageTo)) errors.push(`step ${s.id}: unknown stage`); if (s.doneWhen.met && !npcIds.has(s.doneWhen.met)) errors.push(`step ${s.id}: unknown npc`); }
for (const st of c.quests.sideStories) { if (!npcIds.has(st.giver)) errors.push(`story ${st.id}: unknown giver`); for (const [k, o] of Object.entries(st.outcomes)) for (const n of Object.keys(o.relationships ?? {})) if (!npcIds.has(n)) errors.push(`story ${st.id}/${k}: unknown npc ${n}`); }
for (const q of c.quests.exam) if (!(q.correct >= 0 && q.correct < q.answers.length)) errors.push(`exam: bad answer index for "${q.q}"`);
for (const p of c.catalog.products) if (p.price !== null) errors.push(`catalog ${p.sku}: prices must stay null until pricing is approved`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Content OK: ${c.npcs.npcs.length} NPCs, ${c.outfits.items.length} outfits, ${c.quests.mainPath.steps.length} main steps, ${c.skills.skills.length} skills.`);
