import { levelOf } from './skills.js';
import { changeRelationship } from './relationships.js';

/** Evaluates one data-driven condition from content/quests.json. */
export function conditionMet(state, cond) {
  if (cond.met) return state.relationships[cond.met]?.met === true;
  if (cond.flag) return !!state.flags[cond.flag];
  if (cond.shiftsAtLeast != null) return state.job.shifts >= cond.shiftsAtLeast;
  if (cond.moneyAtLeast != null) return state.money >= cond.moneyAtLeast;
  if (cond.enrolled != null) return state.education.enrolled === cond.enrolled;
  if (cond.examPassed != null) return state.education.passed === cond.examPassed;
  if (cond.foodResolved != null) return !!state.sideStories.bread_and_prices === cond.foodResolved;
  if (cond.skill) return levelOf(state.skills[cond.skill] ?? 0) >= cond.level;
  throw new Error(`Unknown condition: ${JSON.stringify(cond)}`);
}

/** Advances the main path as far as conditions allow. Returns completed step ids and any new stage. */
export function checkMainPath(state, mainPath, stages) {
  const completed = [];
  let stage = null;
  while (state.mainStep < mainPath.steps.length && conditionMet(state, mainPath.steps[state.mainStep].doneWhen)) {
    const step = mainPath.steps[state.mainStep];
    completed.push(step.id);
    state.mainStep += 1;
    if (step.advancesStageTo) {
      const idx = stages.findIndex((s) => s.id === step.advancesStageTo);
      if (idx > state.stage) { state.stage = idx; stage = step.advancesStageTo; }
    }
  }
  return { completed, stage };
}

/** Applies a side-story outcome. Refuses outcomes whose requirements are not met. */
export function resolveOutcome(state, story, outcomeId) {
  const o = story.outcomes[outcomeId];
  if (!o) throw new Error(`Unknown outcome: ${outcomeId}`);
  if (state.sideStories[story.id]) throw new Error('Already resolved');
  if (o.requires && !conditionMet(state, o.requires)) return { ok: false, reason: 'requirements' };
  if (o.requiresAny && !o.requiresAny.some((c) => conditionMet(state, c))) return { ok: false, reason: 'requirements' };
  if (o.cost != null) { if (state.money < o.cost) return { ok: false, reason: 'money' }; state.money -= o.cost; }
  if (o.money) state.money += o.money;
  if (o.reputation) state.reputation = Math.max(-100, Math.min(100, state.reputation + o.reputation));
  for (const [npc, d] of Object.entries(o.relationships ?? {})) changeRelationship(state, npc, d, `${story.id}: ${outcomeId}`);
  for (const f of o.sets ?? []) state.flags[f] = true;
  state.sideStories[story.id] = outcomeId;
  return { ok: true };
}
