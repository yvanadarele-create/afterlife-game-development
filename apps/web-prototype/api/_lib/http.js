// Small helpers shared by the API routes (Web-standard Request/Response).
export const VERSION = '0.3.0';

export const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers }
  });

export const fail = (status, code, message) => json({ ok: false, error: code, message }, status);

/** Read a JSON body with a hard size cap, without trusting Content-Length. */
export async function readJson(request, maxBytes) {
  const buf = await request.arrayBuffer();
  if (buf.byteLength > maxBytes) return { error: fail(413, 'too_large', `Body is over ${maxBytes} bytes.`) };
  if (buf.byteLength === 0) return { error: fail(400, 'empty', 'The request body is empty.') };
  try { return { value: JSON.parse(new TextDecoder().decode(buf)), size: buf.byteLength }; } catch { return { error: fail(400, 'bad_json', 'The body is not valid JSON.') }; }
}

/**
 * Best-effort rate limit per client address. Counters live in this function instance's memory,
 * so they reset when Vercel starts a new instance; it slows down scripts, it is not a hard guarantee.
 */
const hits = new Map();
export function limited(request, bucket, max, windowMs = 60_000) {
  const ip = (request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  const k = bucket + ':' + ip, now = Date.now();
  const e = hits.get(k);
  if (!e || now - e.t > windowMs) { hits.set(k, { t: now, n: 1 }); return false; }
  e.n += 1;
  if (hits.size > 5000) hits.clear();
  return e.n > max;
}

export async function sha256(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
