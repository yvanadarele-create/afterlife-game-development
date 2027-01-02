// The only file that talks to Paystack. Two secrets, set in Vercel and never in the repository:
//   PAYSTACK_SECRET_KEY      sk_… or rk_… : starts and checks payments
//   PAYSTACK_WEBHOOK_SECRET  whsec_…      : proves that a webhook really comes from Paystack
import { createHmac, timingSafeEqual } from 'node:crypto';

const API = 'https://api.paystack.co';
const env = (k) => (globalThis.process?.env?.[k] || '').trim();
const secretKey = () => env('PAYSTACK_SECRET_KEY');

/** 'live', 'test', or null when there is no usable key. */
export function keyMode() { const m = /^(?:sk|rk)_(live|test)_\w+$/.exec(secretKey()); return m ? m[1] : null; }

async function call(path, options = {}) {
  const r = await fetch(API + path, { ...options, headers: { authorization: `Bearer ${secretKey()}`, 'content-type': 'application/json' }, signal: AbortSignal.timeout(15_000) });
  const b = await r.json().catch(() => null);
  return { http: r.status, ok: r.ok && b?.status === true, data: b?.data, message: b?.message };
}

export async function startPayment({ email, amount, currency, reference, callback, metadata }) {
  // Paystack counts in hundredths for every currency, including XOF, which has no cents
  const r = await call('/transaction/initialize', { method: 'POST', body: JSON.stringify({ email, amount: String(amount * 100), currency, reference, callback_url: callback, metadata: JSON.stringify(metadata) }) });
  if (!r.ok || !/^https:\/\/([\w-]+\.)*paystack\.(com|co)\//.test(r.data?.authorization_url || '')) throw new Error(`Paystack could not start the payment (${r.http}): ${r.message || 'no message'}`);
  return r.data.authorization_url;
}

export async function verifyPayment(reference) {
  const r = await call('/transaction/verify/' + encodeURIComponent(reference));
  if (r.ok && r.data) return r.data;
  if (r.http === 404 || r.http === 400) return { status: 'pending' }; // started, but the player never reached the payment page
  throw new Error(`Paystack could not check the payment (${r.http}): ${r.message || 'no message'}`);
}

const hmac = (key, text) => createHmac('sha512', key).update(text).digest('hex');
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** Checks a webhook signature: the current signed header, or the older one when no signing secret is set. */
export function webhookIsGenuine(headers, raw, now = Date.now()) {
  const secret = env('PAYSTACK_WEBHOOK_SECRET');
  if (secret) {
    const parts = (headers.get('paystack-signature') || '').split(',').map((s) => s.trim());
    const t = parts.find((s) => s.startsWith('t='))?.slice(2);
    if (!/^\d+$/.test(t || '') || Math.abs(now / 1000 - Number(t)) > 300) return false;
    const want = hmac(secret, `${t}.${raw}`);
    return parts.some((s) => s.startsWith('v1=') && same(s.slice(s.lastIndexOf(':') + 1).replace(/^v1=/, ''), want));
  }
  return secretKey().startsWith('sk_') && same(headers.get('x-paystack-signature') || '', hmac(secretKey(), raw));
}
