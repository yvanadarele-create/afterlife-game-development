const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Changes a relationship and, if given, records a memory the NPC keeps. */
export function changeRelationship(state, npcId, delta, memory) {
  const r = state.relationships[npcId];
  if (!r) throw new Error(`Unknown NPC: ${npcId}`);
  r.value = clamp(r.value + delta, -100, 100);
  if (memory) r.memories.push({ day: state.day, text: memory });
  return r.value;
}

export function tier(value, met) {
  if (value <= -40) return 'Enemy';
  if (value <= -10) return 'Rival';
  if (value < 10) return met ? 'Acquaintance' : 'Stranger';
  if (value < 30) return 'Friend';
  if (value < 60) return 'Good friend';
  return 'Close friend';
}
