// Skill progression. Pure functions: no rendering, no storage, no randomness.
export const levelOf = (xp) => Math.floor(Math.sqrt(Math.max(0, xp) / 12));
export const xpForLevel = (level) => 12 * level * level;

/** Adds xp to a skill. Returns { from, to } levels so callers can celebrate a level-up. */
export function gainXp(state, skillId, xp) {
  if (!(skillId in state.skills)) throw new Error(`Unknown skill: ${skillId}`);
  if (!(xp > 0)) return { from: levelOf(state.skills[skillId]), to: levelOf(state.skills[skillId]) };
  const from = levelOf(state.skills[skillId]);
  state.skills[skillId] += xp;
  return { from, to: levelOf(state.skills[skillId]) };
}

/** A path opens when every required skill reaches its level. */
export const pathOpen = (state, path) =>
  Object.entries(path.requires).every(([k, lv]) => levelOf(state.skills[k] ?? 0) >= lv);
export const openPaths = (state, paths) => paths.filter((p) => pathOpen(state, p));
