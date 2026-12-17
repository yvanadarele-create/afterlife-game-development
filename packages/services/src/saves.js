// Save boundary. Local saves now; cloud saves later behind the same interface.
export const SAVE_ENVELOPE_VERSION = 1;

export class SaveStore {
  async read(_slot) { throw new Error('not implemented'); }
  async write(_slot, _envelope) { throw new Error('not implemented'); }
}

export class MemorySaveStore extends SaveStore {
  constructor() { super(); this.slots = new Map(); }
  async read(slot) { return this.slots.has(slot) ? JSON.parse(this.slots.get(slot)) : null; }
  async write(slot, env) { this.slots.set(slot, JSON.stringify(env)); }
}

export class BrowserLocalSaveStore extends SaveStore {
  constructor(storage = globalThis.localStorage, prefix = 'afterlife.') { super(); this.storage = storage; this.prefix = prefix; }
  async read(slot) { try { const v = this.storage.getItem(this.prefix + slot); return v ? JSON.parse(v) : null; } catch { return null; } }
  async write(slot, env) { try { this.storage.setItem(this.prefix + slot, JSON.stringify(env)); } catch { /* storage full or blocked */ } }
}

export const wrapSave = (state, now = Date.now()) => ({ envelope: SAVE_ENVELOPE_VERSION, savedAt: now, state });

/** Upgrades old saves step by step. Add one migration per schema bump; never edit old ones. */
const MIGRATIONS = {
  // 1: (s) => ({ ...s, schemaVersion: 2, newField: default })
};
export function migrate(state, targetVersion) {
  let s = state;
  while (s.schemaVersion < targetVersion) {
    const m = MIGRATIONS[s.schemaVersion];
    if (!m) throw new Error(`No migration from schema ${s.schemaVersion}`);
    s = m(s);
  }
  if (s.schemaVersion > targetVersion) throw new Error('Save is from a newer version of the game');
  return s;
}
