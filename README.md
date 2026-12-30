# AFTERLIFE

*The World Is Yours.* A fantasy-futuristic life simulation and adventure game set in Aurelia.

| | |
|---|---|
| Status | Phase 0 (foundation). Web prototype is playable, with cloud saves and feedback. |
| Play | https://afterlife-game-one.vercel.app (Vercel, with backend) · `node tools/dev-server.mjs` locally |
| Checks | `npm run check` (content validation + unit tests) |

## Documents

1. [Integration audit](docs/00-integration-audit.md)
2. [Architecture](docs/01-architecture.md) and [ADR 0001: engine strategy](docs/adr/0001-engine-strategy.md)
3. [Game Design Document](docs/02-game-design-document.md)
4. [Technical roadmap](docs/03-roadmap.md)
5. [MVP feature list](docs/04-mvp-features.md)
6. [Future integrations](docs/05-future-integrations.md)
7. [First playable prototype plan](docs/06-first-playable-plan.md)
8. [Character system](docs/07-character-system.md)
9. [Gameplay, controls and localization](docs/08-gameplay-controls-localization.md)
10. [Areas, regions and interiors](docs/09-areas-regions-interiors.md)
11. [Backend: cloud saves, feedback, health](docs/10-backend.md)
12. [Purpose, economy, variety and the HUD](docs/11-purpose-economy-hud.md)
13. [The Golden Road: worlds, clues and fights](docs/12-golden-road.md)

## Layout

`content/` game data · `packages/core` tested rules · `packages/services` integration interfaces · `apps/web-prototype` playable build (`api/` = Vercel Functions) · `engine/unreal` future production client · `tools/` validators.

Nothing in this repository sells anything. Commerce is an interface with a "not connected" default until a store is integrated and approved.
