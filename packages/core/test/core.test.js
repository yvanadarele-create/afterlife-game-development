import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadContent } from '../../../tools/load-content.mjs';
import * as C from '../src/index.js';

const content = loadContent();
const eco = content.economy;
const fresh = () => C.createState({ name: 'Ayla', look: { outfit: 'street' } }, content);

test('new life starts with starter outfits, 40 Aur, Lio as a slight rival', () => {
  const s = fresh();
  assert.equal(s.money, 40);
  assert.deepEqual(s.ownedOutfits.sort(), ['casual', 'street']);
  assert.equal(s.relationships.lio.value, -5);
  assert.throws(() => C.createState({ name: '' }, content));
});

test('skill levels follow 12*l^2 and report level-ups', () => {
  const s = fresh();
  assert.deepEqual(C.gainXp(s, 'intelligence', 11), { from: 0, to: 0 });
  assert.deepEqual(C.gainXp(s, 'intelligence', 1), { from: 0, to: 1 });
  assert.equal(C.levelOf(48), 2);
  assert.throws(() => C.gainXp(s, 'flying', 5));
});

test('designer path opens only with creativity 3 and business 2', () => {
  const s = fresh();
  const designer = content.skills.paths.find((p) => p.id === 'designer');
  s.skills.creativity = C.xpForLevel(3);
  assert.equal(C.pathOpen(s, designer), false);
  s.skills.business = C.xpForLevel(2);
  assert.equal(C.pathOpen(s, designer), true);
});

test('time rolls over days and hunger decays', () => {
  const s = fresh();
  C.advance(s, 1440, eco);
  assert.equal(s.day, 2);
  assert.ok(s.hunger < 75);
  assert.throws(() => C.advance(s, -1, eco));
});

test('rent: paid when possible, becomes debt, eviction at 60 is recoverable', () => {
  const s = fresh(); s.flags.rented = true;
  assert.deepEqual(C.sleepAtHome(s, eco), { paid: 20, debt: 0, evicted: false });
  assert.equal(s.minute, 7 * 60); assert.equal(s.energy, 100);
  s.money = 0;
  C.sleepAtHome(s, eco); C.sleepAtHome(s, eco);
  const r = C.sleepAtHome(s, eco);
  assert.equal(r.evicted, true); assert.equal(s.flags.rented, false); assert.equal(s.debt, 0);
});

test('collapse costs a capped fee and is never a game over', () => {
  const s = fresh(); s.money = 5;
  assert.deepEqual(C.collapse(s, eco), { fee: 5 });
  assert.equal(s.energy, 55);
});

test('money cannot go negative or take fractional amounts', () => {
  const s = fresh();
  assert.equal(C.spend(s, 41), false); assert.equal(s.money, 40);
  assert.throws(() => C.earn(s, 1.5));
});

test('main path advances through data-driven conditions and changes stage', () => {
  const s = fresh(); const mp = content.quests.mainPath, st = content.stages.stages;
  assert.deepEqual(C.checkMainPath(s, mp, st).completed, []);
  s.relationships.seren.met = true; s.flags.rented = true; s.job.shifts = 1;
  const r = C.checkMainPath(s, mp, st);
  assert.deepEqual(r.completed, ['meet_seren', 'find_home', 'first_shift']);
  assert.equal(r.stage, 'struggle'); assert.equal(s.stage, 1);
});

test('Bread and Prices outcomes enforce requirements and apply consequences', () => {
  const story = content.quests.sideStories[0];
  const s = fresh();
  assert.deepEqual(C.resolveOutcome(s, story, 'expose'), { ok: false, reason: 'requirements' });
  assert.deepEqual(C.resolveOutcome(s, story, 'cooperate'), { ok: false, reason: 'money' });
  s.flags.ledger = true;
  assert.equal(C.resolveOutcome(s, story, 'expose').ok, true);
  assert.equal(s.reputation, 18); assert.equal(s.flags.assemblyWatching, true);
  assert.equal(C.foodPrice(s, eco), 7);
  assert.throws(() => C.resolveOutcome(s, story, 'walked'));
  const t = fresh(); C.resolveOutcome(t, story, 'exploit');
  assert.equal(t.money, 150); assert.equal(t.relationships.mira.value, -25);
});

test('relationship tiers and memory', () => {
  const s = fresh();
  C.changeRelationship(s, 'kai', 35, 'Hired you');
  assert.equal(C.tier(s.relationships.kai.value, true), 'Good friend');
  assert.equal(s.relationships.kai.memories[0].text, 'Hired you');
  assert.equal(C.tier(-50, true), 'Enemy');
});

test('entitlements: wildcard grants unlock outfits; nothing unlocked by default', () => {
  const s = fresh();
  const none = new C.EntitlementSet();
  assert.equal(C.outfitUnlocked(s, 'celest', none), false);
  assert.equal(C.outfitUnlocked(s, 'street', none), true);
  const e = new C.EntitlementSet(['outfit.celest']);
  assert.equal(new C.EntitlementSet(['outfit.*']).has('outfit.royal'), true);
  assert.equal(new C.EntitlementSet(['outfit.*']).has('region.azure'), false);
  assert.equal(C.outfitUnlocked(s, 'celest', e), true);
});
