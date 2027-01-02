// What a player has paid for. Each confirmed payment is one small file:
//   shop/orders/<reference>.json             written when checkout starts (what was ordered, by which player id)
//   shop/players/<player id>/<reference>.json written once Paystack confirms the money arrived
// A payment is always written under the same name, so a repeated webhook can never count twice.
import { PAID_OUTFITS, PREMIUM_DAYS, product } from './catalog.js';
import { keyMode, verifyPayment } from './paystack.js';

const DAY = 86_400_000;
const orderPath = (ref) => `shop/orders/${ref}.json`;
const grantPath = (id, ref) => `shop/players/${id}/${ref}.json`;
const isProduction = () => globalThis.process?.env?.VERCEL_ENV === 'production';
const read = async (store, path) => { const s = await store.get(path); return s ? JSON.parse(s) : null; };

/** Turns payment records into what the player has now. Each premium payment adds 30 days after the previous one ends. */
export function summarize(grants, now = Date.now()) {
  const ok = grants.filter((g) => g && !g.revoked).sort((a, b) => a.paidAt - b.paidAt);
  let until = null;
  const own = new Set();
  for (const g of ok) {
    const p = product(g.sku);
    if (!p) continue;
    if (p.kind === 'premium') until = Math.max(until ?? 0, g.paidAt) + (g.days ?? PREMIUM_DAYS) * DAY;
    else own.add(p.outfit);
  }
  const premium = until !== null && until > now;
  // `bought` is kept for ever; `outfits` also holds everything premium opens while it lasts
  return { premium, until: premium ? until : null, bought: [...own], outfits: premium ? [...PAID_OUTFITS] : [...own] };
}

export async function entitlementsFor(store, id, now = Date.now()) {
  const grants = await Promise.all((await store.list(`shop/players/${id}/`)).map((p) => read(store, p)));
  // preview and live share one store: payments made with test cards never count in the live game
  return summarize(grants.filter((g) => g && !(isProduction() && g.mode !== 'live')), now);
}

export async function createOrder(store, { ref, player, item, currency }) {
  await store.put(orderPath(ref), JSON.stringify({ v: 1, ref, player, sku: item.sku, days: item.days, amount: item.price, currency, mode: keyMode(), at: Date.now() }));
}
export const readOrder = (store, ref) => read(store, orderPath(ref));

/** Asks Paystack about a payment and, only if the full amount arrived, records it. */
export async function settle(store, ref) {
  const order = await readOrder(store, ref);
  if (!order) return { status: 'unknown' };
  const done = await read(store, grantPath(order.player, ref));
  if (done) return { status: done.revoked ? 'refunded' : 'paid', order };
  const pay = await verifyPayment(ref);
  if (pay.status !== 'success') return { status: ['failed', 'abandoned', 'reversed'].includes(pay.status) ? pay.status : 'pending', order };
  if (pay.reference !== ref || pay.currency !== order.currency || Number(pay.amount) !== order.amount * 100 || pay.domain !== order.mode) return { status: 'mismatch', order };
  const paidAt = Date.parse(pay.paid_at ?? pay.paidAt) || Date.now();
  await store.put(grantPath(order.player, ref), JSON.stringify({ v: 1, ref, sku: order.sku, days: order.days, amount: order.amount, currency: order.currency, mode: order.mode, paidAt }));
  return { status: 'paid', order };
}

/** A full refund takes the item back; a partial one changes nothing. */
export async function revoke(store, ref, refunded) {
  const order = await readOrder(store, ref);
  if (!order || !(Number(refunded) >= order.amount * 100)) return false;
  const path = grantPath(order.player, ref);
  const g = (await read(store, path)) || { v: 1, ref, sku: order.sku, mode: order.mode, paidAt: order.at };
  await store.put(path, JSON.stringify({ ...g, revoked: Date.now() }));
  return true;
}
