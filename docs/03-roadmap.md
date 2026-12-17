# Technical roadmap

Phases end on **exit criteria**, not dates. Durations are estimates for a small team (owner + Claude + 1–3 freelancers) and will change once real hiring and hardware are known.

| Phase | Goal | Estimate | Exit criteria |
|---|---|---|---|
| 0. Foundation | Structure, docs, tested rules, backups | Now (mostly done) | CI green; repo backed up on GitHub; engine decision recorded |
| 1. Design lab | Prove the life-sim loop is fun, in the web prototype | 4–8 weeks | Prototype reads all data from `content/` and rules from `core`; 2 hours of play with no dead ends; 5+ external playtesters give feedback |
| 2. Unreal vertical slice | The Crown district at production quality | 3–6 months | One district, the character creator and two systems (café, academy) in Unreal at target visuals and 60 fps on a mid-range PC |
| 3. Systems expansion | Business system, Verdant Lands, first combat | 6–9 months | Open a business end to end; second region; combat prototype in the Ashen Frontier |
| 4. Platform & backend | Steam integration, accounts, cloud saves, entitlements | Parallel with Phase 3 | Steam page live (wishlists); ownership verified by Steam; cloud saves round-trip |
| 5. Early Access | Paid release on Steam | After Phases 3–4 | Two regions, Chapters I–III, cosmetics shop live only if store verification is complete |
| 6. Live & expansions | Regions as content updates/DLC, AFTERLIFE+, consoles | Ongoing | — |
| 7. Creator marketplace | User-generated cosmetics with revenue share | Only after legal + moderation | Moderation, payouts and tax handling in place |

## Phase 1 detail (next)

1. Split the single-file prototype into ES modules (`world`, `characters`, `ui`, `audio`, `systems`).
2. Load `content/*.json` in the prototype instead of hard-coded data.
3. Use `packages/core` for all rules, so prototype and tests agree.
4. Save through `services.saves` with versioned envelopes.
5. Add a Playwright smoke test (start → creator → first quest) to CI.
6. New content: a second side story, a second career (Academy research assistant), more citizen dialogue.
7. Playtest build published by link; feedback collected in Linear.

## Phase 2 prerequisites (owner decisions)

- An Unreal workstation (Windows, 8–12 GB+ VRAM GPU, 32 GB+ RAM, fast SSD).
- Version control for large binary art: Git LFS (simpler) or Perforce (better at scale).
- A professional stylized character artist (freelance to start) for the base body, face and hair system.
- Audio middleware choice (FMOD or Wwise).
