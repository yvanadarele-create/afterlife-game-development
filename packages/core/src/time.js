// Game clock and needs. One game day = 1440 game minutes.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Passes time for an activity. energy/hunger are extra costs on top of natural decay. */
export function advance(state, minutes, economy, { energy = 0, hunger = 0 } = {}) {
  if (minutes < 0) throw new Error('Time cannot go backwards');
  const n = economy.needs;
  state.energy = clamp(state.energy - energy, 0, 100);
  state.hunger = clamp(state.hunger - minutes * n.hungerPerGameMinute - hunger, 0, 100);
  state.minute += minutes;
  while (state.minute >= 1440) { state.minute -= 1440; state.day += 1; }
  return state;
}

/** Advances to the next occurrence of an hour (at least one hour ahead). */
export function advanceTo(state, hour, economy) {
  let mins = (hour * 60 - state.minute + 1440) % 1440;
  if (mins < 60) mins += 1440;
  return advance(state, mins, economy);
}

export const hourOf = (state) => state.minute / 60;
export const isOpen = (state, [from, to]) => hourOf(state) >= from && hourOf(state) < to;
