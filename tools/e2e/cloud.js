// Browser test of cloud saves and feedback against the local dev server.
// Run: node tools/dev-server.mjs 8790 & then: THREE_DIR=<folder holding three@0.147 "build" and "examples"> node tools/e2e/cloud.js [en|fr]
// THREE_DIR is optional; without it three.js loads from the CDN.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://localhost:8790';
const L = process.argv[2] || 'en';
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };

async function page(b, errs) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 760 } });
  const p = await ctx.newPage();
  if (process.env.THREE_DIR) await p.route('https://cdn.jsdelivr.net/npm/three@0.147.0/**', (r) => {
    const rel = new URL(r.request().url()).pathname.replace('/npm/three@0.147.0/', '');
    r.fulfill({ path: path.join(process.env.THREE_DIR, rel), contentType: 'text/javascript' });
  });
  await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto(BASE + '/');
  await p.waitForFunction(() => typeof CHAR !== 'undefined' && CHAR.ready, null, { timeout: 120000 });
  return p;
}
const toastHas = (p, re) => p.waitForFunction((s) => [...document.querySelectorAll('.toast')].some((d) => new RegExp(s).test(d.textContent)), re.source, { timeout: 20000 }).then(() => true, () => false);

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errs = [];
  const W = (p, ms) => p.waitForTimeout(ms);
  // device A: new game, turn cloud save on
  const a = await page(b, errs);
  await a.click(`#mbox [data-l="${L}"]`); await a.click('#bNew'); await W(a, 800); await a.click('#cgo'); await W(a, 800); await a.click('#cskip'); await W(a, 1500);
  await a.evaluate(() => { S.money = 777; S.day = 4; save(); });
  await a.keyboard.press('Escape'); await W(a, 300);
  await a.click('#pCloud');
  await a.waitForSelector('#cOn', { timeout: 20000 });
  ok(true, 'pause menu → Cloud save shows the turn-on screen');
  await a.screenshot({ path: `cloud_${L}_intro.png` });
  await a.click('#cOn');
  await a.waitForSelector('#cShow', { timeout: 20000 });
  ok(await a.evaluate(() => JSON.parse(localStorage.getItem('afterlife.cloud.v1')).on === true), 'cloud save turned on and first upload done');
  ok(/\d/.test(await a.locator('#mbox p').first().textContent()), 'shows the last upload time');
  await a.click('#cShow');
  const code = (await a.locator('#cCode').textContent()).trim();
  ok(/^([A-Z2-7]{4}-){7}[A-Z2-7]{4}$/.test(code), 'save code shown in groups: ' + code.slice(0, 9) + '…');
  await a.screenshot({ path: `cloud_${L}_on.png` });
  await a.evaluate(() => { S.money = 888; });
  await a.click('#cUp');
  ok(await toastHas(a, /cloud|ligne/i), 'Upload now confirms with a toast');
  await a.click('#mbox [data-close]'); await W(a, 300);
  // feedback
  await a.click('#pFb'); await a.waitForSelector('#fbT');
  await a.click('#fbGo'); ok((await a.locator('#fbMsg').textContent()).length > 3, 'empty feedback is refused with a message');
  await a.click('#mbox [data-k="idea"]');
  await a.fill('#fbT', 'Add a swimming animation in the lagoon');
  ok(await a.evaluate(() => S && typeof S.money === 'number'), 'typing in the feedback box does not break the game');
  await a.screenshot({ path: `cloud_${L}_feedback.png` });
  await a.click('#fbGo');
  ok(await toastHas(a, /Thank|Merci/), 'feedback sent');
  // device B: fresh browser, restore by code
  const bp = await page(b, errs);
  if (await bp.isVisible(`#mbox [data-l="${L}"]`)) await bp.click(`#mbox [data-l="${L}"]`);
  ok(!(await bp.isVisible('#bCont')), 'device B starts with no save');
  await bp.click('#bCloud'); await bp.waitForSelector('#cHave');
  ok(!(await bp.isVisible('#cOn')), 'on the title screen it asks to start a game before turning on');
  await bp.click('#cHave'); await bp.waitForSelector('#cIn');
  await bp.fill('#cIn', 'AAAA-BBBB'); await bp.click('#cGo');
  ok((await bp.locator('#cMsg').textContent()).length > 5, 'a short code is rejected');
  await bp.fill('#cIn', 'AAAA'.repeat(8)); await bp.locator('#cMsg').evaluate((e) => { e.textContent = ''; }); await bp.click('#cGo');
  await bp.waitForFunction(() => document.querySelector('#cMsg').textContent.length > 0, null, { timeout: 15000 }).catch(() => {});
  { const m = await bp.locator('#cMsg').textContent(); ok(/found|Aucune/.test(m), 'an unknown code says no save was found: ' + m); }
  await bp.fill('#cIn', code.toLowerCase()); await bp.click('#cGo');
  await bp.waitForSelector('#cUse', { timeout: 20000 });
  const found = await bp.locator('#mbox p').first().textContent();
  ok(/4/.test(found), 'shows the save before loading it: ' + found);
  await bp.screenshot({ path: `cloud_${L}_found.png` });
  await bp.click('#cUse');
  ok(await toastHas(bp, /Continue|Continuer/), 'loaded, asks to press Continue');
  ok(await bp.isVisible('#bCont'), 'Continue appears');
  await bp.click('#bCont'); await W(bp, 1500);
  ok(await bp.evaluate(() => S.money === 888 && S.day === 4), 'device B continues with the uploaded game (money 888, day 4)');
  ok(await bp.evaluate(() => JSON.parse(localStorage.getItem('afterlife.cloud.v1')).on === true), 'cloud save is on for device B too');
  // no API (for example the plain file host): honest message
  const c = await page(b, errs);
  await c.route('**/api/health', (r) => r.fulfill({ status: 404, body: 'not found' }));
  if (await c.isVisible(`#mbox [data-l="${L}"]`)) await c.click(`#mbox [data-l="${L}"]`);
  await c.click('#bCloud'); await W(c, 1200);
  ok(!(await c.isVisible('#cHave')) && /not|pas/.test(await c.locator('#mbox p').first().textContent()), 'without the API it says cloud save is not available');
  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close();
})().catch((e) => { console.log('CRASH', e.message.slice(0, 300)); process.exitCode = 2; });
