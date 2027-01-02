// The shop. No card or mobile money details ever reach this server: paying happens on Paystack's own page.
//   GET   what is for sale, and what this player already has
//   POST  {sku, email} starts a payment and answers with the address of Paystack's page
//   PUT   {reference} checks a payment after the player comes back
import { randomBytes } from 'node:crypto';
import { getStore } from './_lib/store.js';
import { json, fail, readJson, limited } from './_lib/http.js';
import { playerId } from './_lib/player.js';
import { CURRENCY, PREMIUM_DAYS, PRICES_APPROVED, PRODUCTS, product } from './_lib/catalog.js';
import { createOrder, entitlementsFor, readOrder, settle } from './_lib/entitlements.js';
import { keyMode, startPayment } from './_lib/paystack.js';

const REF_RE = /^al-[0-9a-f]{24}$/;
const NOTHING = { premium: false, until: null, bought: [], outfits: [] };

/** 'open' takes real money, 'test' takes Paystack's test cards (never on the live site), 'soon' takes nothing. */
export function shopState(store) {
  const mode = keyMode(), approved = globalThis.__afterlifePricesApproved ?? PRICES_APPROVED;
  if (!store || !mode || !approved) return 'soon';
  if (mode === 'live') return 'open';
  return globalThis.process?.env?.VERCEL_ENV === 'production' ? 'soon' : 'test';
}
const broken = (e) => { console.error('[shop]', e); return fail(502, 'payment_service', 'The payment service did not answer. Please try again.'); };

export async function GET(request) {
  if (limited(request, 'shop-get', 60)) return fail(429, 'slow_down', 'Too many requests. Try again in a minute.');
  const store = getStore(), state = shopState(store), id = await playerId(request);
  const items = PRODUCTS.map(({ price, ...p }) => (state === 'soon' ? p : { ...p, price }));
  return json({ ok: true, state, currency: CURRENCY, days: PREMIUM_DAYS, items, you: store && id ? await entitlementsFor(store, id) : NOTHING });
}

export async function POST(request) {
  if (limited(request, 'shop-buy', 10)) return fail(429, 'slow_down', 'Too many requests. Try again in a minute.');
  const store = getStore();
  if (shopState(store) === 'soon') return fail(503, 'shop_closed', 'The shop is not open yet.');
  const player = await playerId(request);
  if (!player) return fail(400, 'bad_key', 'The player code is not valid.');
  const body = await readJson(request, 4 * 1024); if (body.error) return body.error;
  const item = product(String(body.value?.sku ?? ''));
  if (!item) return fail(400, 'bad_item', 'This item does not exist.');
  const email = String(body.value?.email ?? '').trim();
  if (email.length > 120 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(email)) return fail(400, 'bad_email', 'Please enter a valid email address.');
  if (item.kind === 'outfit' && (await entitlementsFor(store, player)).bought.includes(item.outfit)) return fail(409, 'already_owned', 'You already own this outfit.');
  const reference = 'al-' + randomBytes(12).toString('hex');
  try {
    await createOrder(store, { ref: reference, player, item, currency: CURRENCY });
    // the email goes to Paystack for the receipt and is not stored here
    const url = await startPayment({ email, amount: item.price, currency: CURRENCY, reference, callback: new URL('/?shop=back', request.url).href, metadata: { sku: item.sku } });
    return json({ ok: true, reference, url }, 201);
  } catch (e) { return broken(e); }
}

export async function PUT(request) {
  if (limited(request, 'shop-check', 40)) return fail(429, 'slow_down', 'Too many requests. Try again in a minute.');
  const store = getStore(), player = await playerId(request);
  if (!store || !keyMode()) return fail(503, 'shop_closed', 'The shop is not open yet.');
  if (!player) return fail(400, 'bad_key', 'The player code is not valid.');
  const body = await readJson(request, 1024); if (body.error) return body.error;
  const ref = String(body.value?.reference ?? '');
  const order = REF_RE.test(ref) ? await readOrder(store, ref) : null;
  if (!order || order.player !== player) return fail(404, 'not_found', 'No such payment for this player.');
  try {
    const { status } = await settle(store, ref);
    return json({ ok: true, status, sku: order.sku, you: await entitlementsFor(store, player) });
  } catch (e) { return broken(e); }
}
