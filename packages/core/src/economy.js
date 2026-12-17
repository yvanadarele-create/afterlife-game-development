import { advanceTo } from './time.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function spend(state, amount) {
  if (!Number.isInteger(amount) || amount < 0) throw new Error('Amount must be a non-negative integer');
  if (state.money < amount) return false;
  state.money -= amount;
  return true;
}
export function earn(state, amount) {
  if (!Number.isInteger(amount) || amount < 0) throw new Error('Amount must be a non-negative integer');
  state.money += amount;
}

export const foodPrice = (state, economy) =>
  economy.foodPrice.byOutcome[state.sideStories.bread_and_prices] ?? economy.foodPrice.default;

/** Sleeping at home: pay rent and old debt; unpaid rent becomes debt; too much debt loses the room. */
export function sleepAtHome(state, economy) {
  if (!state.flags.rented) throw new Error('No room to sleep in');
  const owed = economy.rentPerNight + state.debt;
  const paid = Math.min(state.money, owed);
  state.money -= paid;
  state.debt = owed - paid;
  let evicted = false;
  if (state.debt >= economy.evictionDebt) { state.flags.rented = false; state.debt = 0; evicted = true; }
  advanceTo(state, 7, economy);
  state.energy = 100;
  state.hunger = clamp(state.hunger - 15, 5, 100);
  return { paid, debt: state.debt, evicted };
}

/** Running out of energy is a setback, never a game over. */
export function collapse(state, economy) {
  const fee = Math.min(state.money, economy.collapseFee);
  state.money -= fee;
  advanceTo(state, 8, economy);
  state.energy = 55;
  state.hunger = Math.max(state.hunger, 30);
  return { fee };
}

export function cafeShiftPay(state, economy, correctOrders, socialLevel) {
  const c = economy.cafe;
  const base = c.basePay + state.job.rank * c.payPerRank;
  const tips = correctOrders * c.tipPerCorrectOrder + socialLevel * 2;
  return { base, tips, total: base + tips };
}
