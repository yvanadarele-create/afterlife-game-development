export const SAVE_SCHEMA_VERSION = 1;

/** Creates a new life. `content` is the parsed content/ folder. */
export function createState({ name, look }, content) {
  if (!name || typeof name !== 'string') throw new Error('A name is required');
  const relationships = {};
  for (const n of content.npcs.npcs) relationships[n.id] = { value: n.startingRelationship ?? 0, met: false, memories: [] };
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    name: name.trim().slice(0, 18),
    look: { ...look },
    day: 1, minute: 8 * 60,
    money: content.economy.startingMoney, debt: 0,
    energy: 90, hunger: 75, reputation: 0,
    stage: 0, mainStep: 0,
    skills: Object.fromEntries(content.skills.skills.map((s) => [s.id, 0])),
    ownedOutfits: content.outfits.items.filter((o) => o.starter).map((o) => o.id),
    job: { hired: false, shifts: 0, rank: 0 },
    education: { enrolled: false, lessons: 0, passed: false },
    relationships, sideStories: {}, flags: {}, journal: []
  };
}
