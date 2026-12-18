// Cloud saves without accounts. The game makes a random save key (shown to the player as a
// transfer code). Whoever holds the key can read or replace that one save; nothing else.
// The key is sent in a header, never in the URL, and the server stores only its SHA-256 hash.
import { getStore } from './_lib/store.js';
import { json, fail, readJson, limited, sha256 } from './_lib/http.js';

export const MAX_SAVE_BYTES = 256 * 1024;
export const KEY_RE = /^[A-Z2-7]{32}$/; // 160 random bits, base32

async function slot(request) {
  const store = getStore();
  if (!store) return { error: fail(503, 'storage_not_configured', 'Cloud saves are not set up on this server.') };
  const key = (request.headers.get('x-save-key') || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  if (!KEY_RE.test(key)) return { error: fail(400, 'bad_key', 'The save code is not valid.') };
  return { store, path: `saves/${await sha256('afterlife-save:' + key)}.json` };
}

export async function GET(request) {
  if (limited(request, 'save-get', 30)) return fail(429, 'slow_down', 'Too many requests. Try again in a minute.');
  const s = await slot(request); if (s.error) return s.error;
  const text = await s.store.get(s.path);
  if (!text) return fail(404, 'not_found', 'No cloud save for this code.');
  const rec = JSON.parse(text);
  return json({ ok: true, savedAt: rec.savedAt, name: rec.name, day: rec.day, state: rec.state });
}

export async function PUT(request) {
  if (limited(request, 'save-put', 20)) return fail(429, 'slow_down', 'Too many requests. Try again in a minute.');
  const s = await slot(request); if (s.error) return s.error;
  const body = await readJson(request, MAX_SAVE_BYTES); if (body.error) return body.error;
  const v = body.value;
  if (!v || typeof v !== 'object' || !v.state || typeof v.state !== 'object' || Array.isArray(v.state)) {
    return fail(400, 'bad_save', 'A save must contain a game state object.');
  }
  const rec = {
    v: 1,
    savedAt: Date.now(),
    name: String(v.state.name ?? '').slice(0, 40),
    day: Number.isFinite(v.state.day) ? v.state.day : null,
    state: v.state
  };
  await s.store.put(s.path, JSON.stringify(rec));
  return json({ ok: true, savedAt: rec.savedAt, bytes: body.size });
}

export async function DELETE(request) {
  if (limited(request, 'save-del', 10)) return fail(429, 'slow_down', 'Too many requests. Try again in a minute.');
  const s = await slot(request); if (s.error) return s.error;
  await s.store.del(s.path);
  return json({ ok: true });
}
