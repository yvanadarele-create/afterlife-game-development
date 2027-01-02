// Unit tests for the shop and the Paystack webhook, with a stand-in for Paystack's servers.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { MemoryStore } from '../apps/web-prototype/api/_lib/store.js';
import * as shop from '../apps/web-prototype/api/shop.js';
import * as hook from '../apps/web-prototype/api/paystack.js';
import { summarize, entitlementsFor } from '../apps/web-prototype/api/_lib/entitlements.js';
import { playerId } from '../apps/web-prototype/api/_lib/player.js';

const KEY = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', OTHER = 'B'.repeat(32), DAY = 86_400_000;
const realFetch = globalThis.fetch;
let n = 0, paystack, sent;
const req = (method, { key = KEY, body, headers = {} } = {}) => new Request('https://game.test/api/shop', { method, headers: { ...(key ? { 'x-player-key': key } : {}), 'x-forwarded-for': `10.1.${n >> 8}.${++n & 255}`, ...headers }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
const call = async (fn, o) => { const r = await shop[fn](req(fn, o)); return { status: r.status, body: await r.json() }; };
const buy = (sku, o = {}) => call('POST', { body: { sku, email: 'a@b.co' }, ...o });
const check = (reference, o = {}) => call('PUT', { body: { reference }, ...o });
const mine = async (key = KEY) => (await call('GET', { key })).body.you;

beforeEach(() => {
  globalThis.__afterlifeStore = new MemoryStore(); globalThis.__afterlifePricesApproved = true;
  Object.assign(process.env, { PAYSTACK_SECRET_KEY: 'sk_live_abc', PAYSTACK_WEBHOOK_SECRET: 'whsec_xyz', VERCEL_ENV: 'production' });
  paystack = {}; sent = [];
  globalThis.fetch = async (url, o = {}) => {
    assert.equal(o.headers.authorization, 'Bearer ' + process.env.PAYSTACK_SECRET_KEY);
    if (url.endsWith('/transaction/initialize')) { const b = JSON.parse(o.body); sent.push(b); paystack[b.reference] = { reference: b.reference, status: 'ongoing', amount: Number(b.amount), currency: b.currency, domain: /_live_/.test(process.env.PAYSTACK_SECRET_KEY) ? 'live' : 'test' }; return Response.json({ status: true, data: { authorization_url: 'https://checkout.paystack.com/x1' } }); }
    const t = paystack[decodeURIComponent(url.split('/verify/')[1])];
    return t ? Response.json({ status: true, data: t }) : Response.json({ status: false, message: 'not found' }, { status: 404 });
  };
});
afterEach(() => { globalThis.fetch = realFetch; delete globalThis.__afterlifePricesApproved; globalThis.__afterlifeStore = undefined; for (const k of ['PAYSTACK_SECRET_KEY', 'PAYSTACK_WEBHOOK_SECRET', 'VERCEL_ENV']) delete process.env[k]; });
const pay = (ref, more) => Object.assign(paystack[ref], { status: 'success', paid_at: new Date().toISOString() }, more);

test('closed without a key, without approved prices, and with a test key on the live site; no prices are shown', async () => {
  for (const set of [() => { delete process.env.PAYSTACK_SECRET_KEY; }, () => { process.env.PAYSTACK_SECRET_KEY = 'pk_live_abc'; }, () => { process.env.PAYSTACK_SECRET_KEY = 'sk_test_abc'; }, () => { process.env.PAYSTACK_SECRET_KEY = 'sk_live_abc'; globalThis.__afterlifePricesApproved = false; }]) {
    set();
    const g = await call('GET');
    assert.equal(g.body.state, 'soon');
    assert.ok(g.body.items.every((i) => !('price' in i)));
    assert.equal((await buy('premium30')).status, 503);
  }
  assert.equal(sent.length, 0);
});

test('an outfit: ordered, paid, kept, and only for the player who bought it', async () => {
  const b = await buy('outfit-hero');
  assert.equal(b.status, 201); assert.equal(b.body.url, 'https://checkout.paystack.com/x1');
  assert.equal(sent[0].amount, '100000'); assert.equal(sent[0].currency, 'XOF'); assert.equal(sent[0].callback_url, 'https://game.test/?shop=back');
  const ref = b.body.reference;
  assert.equal((await check(ref)).body.status, 'pending'); assert.deepEqual((await mine()).outfits, []);
  pay(ref);
  const c = await check(ref);
  assert.equal(c.body.status, 'paid'); assert.deepEqual(c.body.you.outfits, ['hero']); assert.equal(c.body.you.premium, false);
  assert.equal((await check(ref, { key: OTHER })).status, 404); assert.deepEqual((await mine(OTHER)).outfits, []);
  assert.equal((await buy('outfit-hero')).status, 409);
  assert.ok(![...globalThis.__afterlifeStore.items].some(([p, v]) => p.includes(KEY) || v.text.includes(KEY) || v.text.includes('a@b.co')), 'neither the code nor the email is stored');
});

test('a wrong amount, currency or mode gives nothing', async () => {
  for (const bad of [{ amount: 100 }, { currency: 'NGN' }, { domain: 'test' }, { reference: 'al-' + '0'.repeat(24) }]) {
    const { body } = await buy('premium30'); pay(body.reference, bad);
    assert.equal((await check(body.reference)).body.status, 'mismatch');
  }
  assert.equal((await mine()).premium, false);
});

test('premium opens every outfit, adds up, counts a payment once, and ends', async () => {
  const a = await buy('premium30'); pay(a.body.reference); await check(a.body.reference); await check(a.body.reference);
  let y = await mine();
  assert.equal(y.premium, true); assert.equal(y.outfits.length, 4); assert.deepEqual(y.bought, []);
  assert.ok(Math.abs(y.until - Date.now() - 30 * DAY) < 60_000);
  const b = await buy('premium30'); pay(b.body.reference); await check(b.body.reference);
  y = await mine(); assert.ok(Math.abs(y.until - Date.now() - 60 * DAY) < 60_000);
  const g = [{ sku: 'premium30', paidAt: 0 }, { sku: 'outfit-noir', paidAt: 5 }];
  assert.deepEqual(summarize(g, 31 * DAY), { premium: false, until: null, bought: ['noir'], outfits: ['noir'] });
});

test('bad requests are refused', async () => {
  assert.equal((await buy('outfit-street')).status, 400);
  assert.equal((await call('POST', { body: { sku: 'premium30', email: 'nope' } })).status, 400);
  assert.equal((await buy('premium30', { key: null })).status, 400);
  assert.equal((await check('../saves/x')).status, 404);
  globalThis.fetch = async () => Response.json({ status: false, message: 'Invalid key' }, { status: 401 });
  assert.equal((await buy('premium30')).status, 502);
});

const signed = (e, { secret = 'whsec_xyz', t = Math.floor(Date.now() / 1000) } = {}) => { const raw = JSON.stringify(e); return hook.POST(new Request('https://game.test/api/paystack', { method: 'POST', body: raw, headers: { 'paystack-signature': `t=${t},v1=whk_1:${'0'.repeat(128)},v1=whk_2:${createHmac('sha512', secret).update(`${t}.${raw}`).digest('hex')}` } })); };

test('the webhook delivers when the player never comes back, and refuses forgeries', async () => {
  const { body } = await buy('outfit-noir'), e = { event: 'charge.success', data: { reference: body.reference } };
  assert.equal((await signed(e)).status, 200); assert.deepEqual((await mine()).outfits, [], 'a signed message alone is not enough');
  pay(body.reference);
  assert.equal((await signed(e, { secret: 'whsec_bad' })).status, 401);
  assert.equal((await signed(e, { t: Math.floor(Date.now() / 1000) - 400 })).status, 401);
  assert.equal((await hook.POST(new Request('https://game.test/', { method: 'POST', body: JSON.stringify(e) }))).status, 401);
  assert.deepEqual((await mine()).outfits, []);
  assert.equal((await signed(e)).status, 200); assert.deepEqual((await mine()).outfits, ['noir']);
  await signed({ event: 'refund.processed', data: { transaction_reference: body.reference, amount: '50000' } }); assert.deepEqual((await mine()).outfits, ['noir']);
  await signed({ event: 'refund.processed', data: { transaction_reference: body.reference, amount: '100000' } }); assert.deepEqual((await mine()).outfits, []);
  assert.equal((await check(body.reference)).body.status, 'refunded');
});

test('the older webhook signature works only with a secret key and no signing secret', async () => {
  const { body } = await buy('outfit-noir'); pay(body.reference);
  const raw = JSON.stringify({ event: 'charge.success', data: { reference: body.reference } });
  const old = (k) => hook.POST(new Request('https://game.test/', { method: 'POST', body: raw, headers: { 'x-paystack-signature': createHmac('sha512', k).update(raw).digest('hex') } }));
  assert.equal((await old('sk_live_abc')).status, 401);
  delete process.env.PAYSTACK_WEBHOOK_SECRET;
  assert.equal((await old('sk_live_abc')).status, 200); assert.deepEqual((await mine()).outfits, ['noir']);
});

test('test-card payments never count in the live game', async () => {
  process.env.VERCEL_ENV = 'preview'; process.env.PAYSTACK_SECRET_KEY = 'sk_test_abc';
  const { body } = await buy('outfit-hero'); pay(body.reference); await check(body.reference);
  assert.deepEqual((await mine()).outfits, ['hero']);
  process.env.VERCEL_ENV = 'production';
  assert.deepEqual((await entitlementsFor(globalThis.__afterlifeStore, await playerId(req('GET')))).outfits, []);
});
