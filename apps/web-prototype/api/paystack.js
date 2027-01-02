// Paystack calls this address after every payment, even when the player closed the page too early.
// Set it in the Paystack dashboard as the webhook URL: https://<the game>/api/paystack
import { getStore } from './_lib/store.js';
import { json, fail } from './_lib/http.js';
import { revoke, settle } from './_lib/entitlements.js';
import { webhookIsGenuine } from './_lib/paystack.js';

const REF_RE = /^al-[0-9a-f]{24}$/;

export async function POST(request) {
  const raw = await request.text();
  if (raw.length > 256 * 1024 || !webhookIsGenuine(request.headers, raw)) return fail(401, 'bad_signature', 'Not signed by Paystack.');
  const store = getStore();
  if (!store) return fail(503, 'storage_not_configured', 'No storage.'); // Paystack tries again later
  let e; try { e = JSON.parse(raw); } catch { return fail(400, 'bad_json', 'The body is not valid JSON.'); }
  const d = e?.data || {};
  try {
    // the message is only a hint to look: settle() asks Paystack itself before anything is given
    if (e.event === 'charge.success' && REF_RE.test(d.reference)) await settle(store, d.reference);
    if (e.event === 'refund.processed' && REF_RE.test(d.transaction_reference)) await revoke(store, d.transaction_reference, d.amount);
  } catch (err) { console.error('[paystack webhook]', err); return fail(500, 'try_again', 'Could not record this yet.'); }
  return json({ ok: true });
}
