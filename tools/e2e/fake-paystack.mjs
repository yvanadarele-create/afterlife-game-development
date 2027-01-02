// A stand-in for Paystack's servers, for local tests only. Load it before the dev server:
//   PAYSTACK_SECRET_KEY=sk_test_local node --import ./tools/e2e/fake-paystack.mjs tools/dev-server.mjs 8790
// Every payment is "ongoing" the first time it is checked and "success" after that, like mobile money.
const real = globalThis.fetch, pays = {};
globalThis.__afterlifePricesApproved = true;
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  if (!url.startsWith('https://api.paystack.co/')) return real(url, o);
  if (url.endsWith('/transaction/initialize')) {
    const b = JSON.parse(o.body); pays[b.reference] = { n: 0, b };
    return Response.json({ status: true, data: { authorization_url: `https://checkout.paystack.com/test?back=${encodeURIComponent(b.callback_url + '&trxref=' + b.reference + '&reference=' + b.reference)}` } });
  }
  const p = pays[url.split('/verify/')[1]];
  if (!p) return Response.json({ status: false, message: 'Transaction reference not found' }, { status: 404 });
  return Response.json({ status: true, data: { reference: p.b.reference, status: p.n++ ? 'success' : 'ongoing', amount: Number(p.b.amount), currency: p.b.currency, domain: 'test', paid_at: new Date().toISOString() } });
};
