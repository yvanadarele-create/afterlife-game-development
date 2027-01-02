// Browser test of the shop: look, buy an outfit, buy premium, wear, move purchases to another device, premium ending.
// Run: PAYSTACK_SECRET_KEY=sk_test_local node --import ./tools/e2e/fake-paystack.mjs tools/dev-server.mjs 8790 &
//      THREE_DIR=<folder holding three@0.147 "build" and "examples"> node tools/e2e/shop.cjs [en|fr] [output folder]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8790', L = process.argv[2] || 'en', OUT = process.argv[3] || '.';
fs.mkdirSync(OUT, { recursive: true });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [];
  const ready = (p) => p.waitForFunction(() => typeof CHAR !== 'undefined' && CHAR.ready, null, { timeout: 120000 });
  const page = async (o) => {
    const p = await (await b.newContext(Object.assign({ viewport: { width: 1280, height: 760 }, serviceWorkers: 'block' }, o))).newPage();
    if (process.env.THREE_DIR) await p.route('https://cdn.jsdelivr.net/npm/three@0.147.0/**', (r) => r.fulfill({ path: path.join(process.env.THREE_DIR, new URL(r.request().url()).pathname.replace('/npm/three@0.147.0/', '')), contentType: 'text/javascript' }));
    await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
    await p.route('https://checkout.paystack.com/**', (r) => r.fulfill({ status: 302, headers: { location: new URL(r.request().url()).searchParams.get('back') } }));
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await p.addInitScript((l) => { if (!localStorage.getItem('afterlife.settings.v1')) localStorage.setItem('afterlife.settings.v1', JSON.stringify({ lang: l, quality: 'low', hints: false })); }, L);
    await p.goto(BASE + '/'); await ready(p); return p;
  };
  const shot = (p, n) => p.screenshot({ path: `${OUT}/shop_${L}_${n}.png`, timeout: 90000 });
  const buy = async (p, sku) => { await p.click(`[data-buy="${sku}"]`); await p.fill('#shMail', 'player@example.com'); await p.click('#shPay'); await p.waitForURL(/shop=back|\/$/, { timeout: 30000 }); await ready(p); await p.waitForSelector('#shOpen', { timeout: 40000 }); };
  const p = await page();
  await p.click('#bNew'); await p.waitForTimeout(600); await p.click('#cgo'); await p.waitForTimeout(600); await p.click('#cskip'); await p.waitForTimeout(800);
  await p.keyboard.press('Escape'); await p.click('#pShop'); await p.waitForSelector('#shopGrid');
  ok(await p.locator('.shopi').count() === 4, 'the shop shows four outfits');
  await p.waitForFunction(() => [...document.querySelectorAll('.shopi img')].every((i) => i.src.startsWith('data:image')), null, { timeout: 60000 });
  await p.waitForTimeout(7000); await shot(p, 'open');
  await p.evaluate(() => { document.getElementById('mbox').scrollTop = 420; }); await p.waitForTimeout(300); await shot(p, 'outfits');
  await p.click('[data-buy="outfit-hero"]'); await p.click('#shPay'); ok((await p.locator('#shMsg').textContent()).length > 5, 'an empty email is refused'); await shot(p, 'pay'); await p.click('#shBack');
  await buy(p, 'outfit-hero'); await shot(p, 'thanks');
  ok(!/shop=|reference/.test(p.url()), 'the address bar is clean after paying');
  ok(await p.evaluate(() => shopOwns('hero') && !shopPremium() && !shopOwns('noir')), 'the hero outfit is owned, the others are not');
  await p.click('#mbox [data-close]'); await p.click('#bCont'); await p.waitForTimeout(900);
  await p.evaluate(() => shopModal()); await p.waitForSelector('[data-wearp="hero"]'); await p.click('[data-wearp="hero"]');
  ok(await p.evaluate(() => S.look.outfit === 'hero'), 'it can be worn from the shop');
  await buy(p, 'premium30');
  ok(await p.evaluate(() => shopPremium() && shopYou().outfits.length === 4 && shopYou().bought.join() === 'hero'), 'premium opens every outfit, and hero stays bought');
  await p.click('#shOpen'); await p.waitForSelector('#shopGrid'); await p.waitForTimeout(1500); await shot(p, 'premium'); await p.click('#mbox [data-close]');
  await p.click('#bCont'); await p.waitForTimeout(900); ok(await p.evaluate(() => $('hName').classList.contains('prem') && S.look.outfit === 'hero' && S.pk === playerKey()), 'gold name in the game, and the save carries the purchases');
  await p.evaluate(() => wardrobe()); ok(/noir|Midnight|minuit/i.test(await p.locator('#pbox').textContent()), 'the wardrobe lists premium outfits'); await p.evaluate(() => closePanel());
  // the cape, running
  await p.evaluate(() => { applyQuality('medium'); S.min = 10 * 60; camD = 3.4; pitch = .12; $('hud').style.visibility = 'hidden'; }); await p.waitForTimeout(1500); await shot(p, 'cape_back');
  await p.evaluate(() => { yaw += Math.PI / 2; }); await p.keyboard.down('KeyD'); await p.waitForTimeout(2500); await shot(p, 'cape_run'); await p.keyboard.up('KeyD');
  // another device: by code
  const code = await p.evaluate(() => playerKey()), q = await page({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await q.tap('#bShop'); await q.waitForSelector('#shopGrid'); await q.waitForTimeout(3500); await shot(q, 'phone');
  await q.tap('#shCode'); await q.fill('#shIn', 'AAAA'.repeat(8)); await q.tap('#shUse'); await q.waitForFunction(() => $('shMsg').textContent.length > 3); ok(await q.evaluate(() => !shopPremium()), 'a code without purchases brings nothing');
  await q.fill('#shIn', code); await q.tap('#shUse'); await q.waitForFunction(() => shopPremium(), null, { timeout: 15000 }); ok(true, 'the code brings the purchases to a phone');
  // premium ends
  await p.evaluate(() => { const c = shopCfg(); c.you = { premium: true, until: Date.now() - 1, bought: [], outfits: [] }; shopSet(c); shopSync(); shopBadge(); });
  ok(await p.evaluate(() => S.look.outfit === 'street' && !$('hName').classList.contains('prem')), 'when premium ends, a borrowed outfit goes back');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
})().catch((e) => { console.log('CRASH', e.message.slice(0, 400)); process.exit(2); });
