// Unit tests for the Vercel Functions in apps/web-prototype/api, run against the in-memory store.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { MemoryStore } from '../apps/web-prototype/api/_lib/store.js';
import * as save from '../apps/web-prototype/api/save.js';
import * as feedback from '../apps/web-prototype/api/feedback.js';
import * as health from '../apps/web-prototype/api/health.js';

const KEY = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
let n = 0;
const req = (method, path, { key, body, ip } = {}) =>
  new Request('http://local' + path, {
    method,
    headers: { ...(key ? { 'x-save-key': key } : {}), 'content-type': 'application/json', 'x-forwarded-for': ip || `10.0.0.${++n}` },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)
  });

beforeEach(() => { globalThis.__afterlifeStore = new MemoryStore(); });

test('health reports connected storage and passes the write/read/delete check', async () => {
  const r = await health.GET(req('GET', '/api/health?check=1'));
  const b = await r.json();
  assert.equal(r.status, 200);
  assert.equal(b.storage, 'verified');
  assert.equal(globalThis.__afterlifeStore.items.size, 0, 'the probe is deleted');
});

test('without storage the API says so instead of pretending', async () => {
  globalThis.__afterlifeStore = undefined;
  const h = await (await health.GET(req('GET', '/api/health'))).json();
  assert.equal(h.storage, 'not_configured');
  const r = await save.GET(req('GET', '/api/save', { key: KEY }));
  assert.equal(r.status, 503);
});

test('save round trip: missing, put, get, delete', async () => {
  assert.equal((await save.GET(req('GET', '/api/save', { key: KEY }))).status, 404);
  const put = await save.PUT(req('PUT', '/api/save', { key: KEY, body: { state: { name: 'Ari', day: 3, money: 99 } } }));
  assert.equal(put.status, 200);
  const got = await (await save.GET(req('GET', '/api/save', { key: KEY }))).json();
  assert.equal(got.name, 'Ari');
  assert.equal(got.day, 3);
  assert.equal(got.state.money, 99);
  assert.ok(got.savedAt > 0);
  assert.equal((await save.DELETE(req('DELETE', '/api/save', { key: KEY }))).status, 200);
  assert.equal((await save.GET(req('GET', '/api/save', { key: KEY }))).status, 404);
});

test('codes with dashes and lower case are accepted; the stored path never contains the key', async () => {
  const pretty = KEY.toLowerCase().match(/.{4}/g).join('-');
  await save.PUT(req('PUT', '/api/save', { key: pretty, body: { state: { name: 'B' } } }));
  const paths = [...globalThis.__afterlifeStore.items.keys()];
  assert.equal(paths.length, 1);
  assert.match(paths[0], /^saves\/[0-9a-f]{64}\.json$/);
  assert.ok(!paths[0].includes(KEY));
  assert.equal((await save.GET(req('GET', '/api/save', { key: KEY }))).status, 200);
});

test('bad keys, bad bodies and oversized saves are refused', async () => {
  assert.equal((await save.GET(req('GET', '/api/save', { key: 'short' }))).status, 400);
  assert.equal((await save.GET(req('GET', '/api/save'))).status, 400);
  assert.equal((await save.PUT(req('PUT', '/api/save', { key: KEY, body: '{nope' }))).status, 400);
  assert.equal((await save.PUT(req('PUT', '/api/save', { key: KEY, body: { state: [1, 2] } }))).status, 400);
  const big = { state: { pad: 'x'.repeat(save.MAX_SAVE_BYTES) } };
  assert.equal((await save.PUT(req('PUT', '/api/save', { key: KEY, body: big }))).status, 413);
});

test('feedback is stored without personal data and validated', async () => {
  const r = await feedback.POST(req('POST', '/api/feedback', { body: { kind: 'bug', text: 'The ferry button overlaps the map', lang: 'fr', area: 'azure', version: '0.3.0' } }));
  assert.equal(r.status, 201);
  const [path] = [...globalThis.__afterlifeStore.items.keys()];
  assert.match(path, /^feedback\/\d{4}-\d{2}-\d{2}\//);
  const rec = JSON.parse(globalThis.__afterlifeStore.items.get(path).text);
  assert.equal(rec.kind, 'bug');
  assert.equal(rec.lang, 'fr');
  assert.ok(!('ip' in rec));
  assert.equal((await feedback.POST(req('POST', '/api/feedback', { body: { text: 'a' } }))).status, 400);
  assert.equal((await feedback.POST(req('POST', '/api/feedback', { body: { text: 'x'.repeat(1001) } }))).status, 400);
});

test('rate limit slows down one address', async () => {
  let last;
  for (let i = 0; i < 7; i++) last = await feedback.POST(req('POST', '/api/feedback', { ip: '9.9.9.9', body: { text: 'hello there' } }));
  assert.equal(last.status, 429);
});
