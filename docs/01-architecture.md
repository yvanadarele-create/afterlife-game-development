# Architecture

## Principles

1. **Data, not code, describes the world.** NPCs, quests, prices and outfits live in `content/`. Adding a character should not need a programmer.
2. **Rules are pure and tested.** `packages/core` holds no rendering, storage, network or randomness. Given a state and an action, it returns a new state.
3. **Every outside service sits behind an interface.** Gameplay calls `services.commerce`, `services.saves` and so on, never a vendor SDK directly. Each interface ships with a safe default ("not connected"), so the game always runs.
4. **The server decides what a player owns.** The client never grants a paid item to itself.
5. **Saves are versioned.** Every save carries a schema version, and old saves upgrade through migrations that are never edited once shipped.

## Layout

```
afterlife/
├─ content/                 Game design data (JSON), validated in CI
│  ├─ npcs.json  quests.json  economy.json  skills.json
│  ├─ outfits.json  regions.json  stages.json
│  └─ catalog.json          Future store products (design only, no prices)
├─ packages/
│  ├─ core/                 Rules engine: skills, time, economy, relationships,
│  │                        quests, save state, entitlement checks. Pure + tested.
│  └─ services/             Interfaces + placeholder implementations:
│                           commerce, saves, analytics, errors, identity, registry
├─ apps/
│  └─ web-prototype/        Playable Three.js build (v0.1)
├─ engine/unreal/           Future Unreal 5 project (Phase 2)
├─ tools/                   Content loader and validator
├─ docs/                    This documentation
└─ .github/workflows/ci.yml Runs content validation + tests on every push
```

## How a frame of gameplay flows

```
Input → Client (web or Unreal) → core rules (pure) → new state
                                     ↑ reads content/*.json
Client → services.saves / analytics / errors / commerce → adapters → outside services
```

The client owns presentation: rendering, animation, audio, UI. Core owns truth: money, time, skills, relationships, quests. Services own everything that leaves the machine.

## Service boundaries

| Service | Today | Later adapter |
|---|---|---|
| `saves` | Browser storage / in-memory | Platform cloud saves (Steam), then our own backend |
| `commerce` | `NotConnectedCommerce`: nothing for sale | Steam, Epic, console stores; web checkout only if needed |
| `identity` | Guest | Platform accounts; optional AFTERLIFE account |
| `analytics` | No-op; consent-gated | PostHog or similar, once playtests begin |
| `errors` | Console | Sentry |

To add an integration: write an adapter that implements the interface, register it in `packages/services/src/registry.js` behind configuration, and add tests. Gameplay code does not change.

## Commercial architecture (designed now, built later)

```
Store (Steam / Epic / console / web) ──receipt──▶ Backend: verify ──▶ Entitlement ledger
                                                                       │
Client ◀── fetchEntitlements() ◀───────────────────────────────────────┘
   └─ core.outfitUnlocked(state, id, entitlements)
```

- **Product types:** base game, cosmetic packs, expansions (regions), AFTERLIFE+ subscription. See `content/catalog.json`.
- **Entitlement ids** are stable strings (`outfit.celestial_atelier.*`, `region.azure`). Gameplay only ever asks `has(id)`.
- **Inventory** = items earned in play (in the save) ∪ items granted by entitlements (from the server). A refund removes an entitlement but never corrupts a save.
- **Subscription** grants extras that never affect progress or power, and expiry never deletes a player's creations.
- **Creator marketplace (far future):** creator submissions → moderation → catalog entry with a revenue-share rule → payouts through a regulated payments partner. Needs legal, tax and moderation work first.
- **Rules enforced in CI today:** catalog prices must stay empty until pricing is approved. Paid items may not change stats.

## Quality gates

- `npm run check` = content validation + unit tests. Runs in CI on every push.
- The web prototype is smoke-tested in headless Chromium (screenshots + a scripted playthrough).
- Every feature is labelled **playable**, **prototype** or **planned**. Docs never call a placeholder "working".
