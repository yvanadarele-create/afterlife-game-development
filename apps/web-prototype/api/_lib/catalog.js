// What the shop sells. This is the only place where real prices live; the browser only displays them.
// Everything here is cosmetic: nothing sold for money changes stats, skills, progress or Aur.

/** Stays false until YVANA has chosen the prices. While false, the shop shows "opening soon" and takes no money. */
export const PRICES_APPROVED = false;
export const CURRENCY = 'XOF'; // FCFA: whole francs, no cents
export const PREMIUM_DAYS = 30;
export const PAID_OUTFITS = ['hero', 'canaan', 'nebula', 'noir'];

export const PRODUCTS = [
  { sku: 'premium30', kind: 'premium', days: PREMIUM_DAYS, price: 2500 },
  ...PAID_OUTFITS.map((outfit) => ({ sku: 'outfit-' + outfit, kind: 'outfit', outfit, price: 1000 }))
];
export const product = (sku) => PRODUCTS.find((p) => p.sku === sku) || null;
