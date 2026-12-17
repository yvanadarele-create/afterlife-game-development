import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/index.js';

test('commerce placeholder sells nothing and grants nothing', async () => {
  const c = new S.NotConnectedCommerce();
  assert.equal((await c.availability()).available, false);
  assert.deepEqual(await c.listProducts(), []);
  assert.equal((await c.beginPurchase('afterlife.base')).ok, false);
  assert.deepEqual(await c.fetchEntitlements(), []);
});

test('saves round-trip and migrations refuse unknown versions', async () => {
  const store = new S.MemorySaveStore();
  await store.write('slot1', S.wrapSave({ schemaVersion: 1, money: 5 }, 0));
  assert.equal((await store.read('slot1')).state.money, 5);
  assert.equal(await store.read('missing'), null);
  assert.throws(() => S.migrate({ schemaVersion: 1 }, 2), /No migration/);
  assert.throws(() => S.migrate({ schemaVersion: 3 }, 1), /newer version/);
});

test('analytics only records registered events after consent', () => {
  const a = new S.MemoryAnalytics();
  a.track('session_start'); assert.equal(a.events.length, 0);
  a.setConsent(true); a.track('session_start'); assert.equal(a.events.length, 1);
  assert.throws(() => a.track('credit_card_entered'));
});

test('registry defaults to safe placeholders', () => {
  const s = S.createServices();
  assert.ok(s.commerce instanceof S.NotConnectedCommerce);
  assert.equal(s.identity.kind, 'guest');
});
