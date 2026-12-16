// Analytics boundary. Off by default; only sends when the player has consented
// and a provider is configured. Events carry no names, emails or free text.
export const EVENTS = ['session_start', 'character_created', 'main_step_completed', 'stage_reached', 'side_story_resolved', 'shift_completed', 'exam_result', 'session_end'];

export class NoopAnalytics { track() {} }
export class MemoryAnalytics {
  constructor() { this.events = []; this.consented = false; }
  setConsent(v) { this.consented = !!v; }
  track(name, props = {}) {
    if (!EVENTS.includes(name)) throw new Error(`Unregistered event: ${name}`);
    if (this.consented) this.events.push({ name, props });
  }
}
