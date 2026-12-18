// Health check. GET /api/health reports whether storage is connected;
// GET /api/health?check=1 also writes, reads back and deletes a test record.
import { getStore } from './_lib/store.js';
import { json, fail, limited, VERSION } from './_lib/http.js';

export async function GET(request) {
  const store = getStore();
  const out = { ok: true, service: 'afterlife-api', version: VERSION, time: new Date().toISOString(), storage: store ? 'connected' : 'not_configured' };
  if (store && new URL(request.url).searchParams.get('check') === '1') {
    if (limited(request, 'health-check', 6)) return fail(429, 'slow_down', 'Too many checks. Try again in a minute.');
    const path = `health/check-${Math.random().toString(36).slice(2, 10)}.json`;
    const probe = JSON.stringify({ probe: Date.now() });
    try {
      await store.put(path, probe);
      const back = await store.get(path);
      await store.del(path);
      out.storage = back === probe ? 'verified' : 'mismatch';
    } catch (e) {
      out.ok = false; out.storage = 'error'; out.detail = String(e && e.message || e).slice(0, 200);
    }
  }
  return json(out, out.ok ? 200 : 500);
}
