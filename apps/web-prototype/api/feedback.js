// Player feedback and bug reports. Stored privately; read them in the Vercel dashboard
// (Storage → the Blob store → feedback/). No IP address, account or contact details are kept.
import { getStore } from './_lib/store.js';
import { json, fail, readJson, limited } from './_lib/http.js';

const KINDS = ['bug', 'idea', 'other'];

export async function POST(request) {
  if (limited(request, 'feedback', 5)) return fail(429, 'slow_down', 'Thanks! Please wait a minute before sending more.');
  const store = getStore();
  if (!store) return fail(503, 'storage_not_configured', 'Feedback is not set up on this server.');
  const body = await readJson(request, 8 * 1024); if (body.error) return body.error;
  const v = body.value || {};
  const text = String(v.text ?? '').trim();
  if (text.length < 3) return fail(400, 'too_short', 'Please write a few words.');
  if (text.length > 1000) return fail(400, 'too_long', 'Please keep it under 1000 characters.');
  const now = new Date();
  const rec = {
    at: now.toISOString(),
    kind: KINDS.includes(v.kind) ? v.kind : 'other',
    text,
    lang: String(v.lang ?? '').slice(0, 5),
    area: String(v.area ?? '').slice(0, 20),
    version: String(v.version ?? '').slice(0, 20),
    device: /Mobi|Android|iPhone|iPad/.test(request.headers.get('user-agent') || '') ? 'mobile' : 'desktop'
  };
  const id = now.toISOString().replace(/[:.]/g, '-') + '-' + Math.random().toString(36).slice(2, 8);
  await store.put(`feedback/${rec.at.slice(0, 10)}/${id}.json`, JSON.stringify(rec));
  return json({ ok: true, id }, 201);
}
