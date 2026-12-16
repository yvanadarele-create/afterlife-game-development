# First playable prototype plan

## Where we are

**v0.1 is already playable:** https://claude.ai/artifact/8gdK7ZeQYDkZzCszfNFp45 (single HTML file in `apps/web-prototype/`). It was verified by a scripted headless playthrough from character creation to Chapter III, including save and reload. It has not been tested on a real phone or GPU.

Its weakness is structure: all data and rules live in one 1,000-line file. The new `content/` and `packages/core` already hold the same data and rules, with tests.

## v0.2 goal: same game, proper foundations, more to do

| # | Task | Done when |
|---|---|---|
| 1 | Split the prototype into modules: `world`, `characters`, `ui`, `audio`, `systems`, `main` | Builds and plays exactly as v0.1 |
| 2 | Load `content/*.json` at start-up | No game data hard-coded in the client |
| 3 | Replace in-client rules with `packages/core` | Unit tests and the scripted playthrough both pass |
| 4 | Save via `services.saves`, versioned envelope, v0.1 saves migrated | Existing v0.1 players keep their lives |
| 5 | Playwright smoke test in CI | CI fails if the game stops booting or the first quest breaks |
| 6 | Second side story ("The Lost Caravan": Verdant Lands tease) | 3+ outcomes, uses existing systems |
| 7 | Second career: Academy research assistant (needs the Foundations Certificate) | Has a mini-game and a rank ladder |
| 8 | Ten more citizen lines, Lio and Nova follow-up scenes | — |
| 9 | Publish v0.2 by link; 5 playtesters; feedback logged in Linear | — |

## Test plan

- `npm run check` on every push (content + rules).
- Scripted browser playthrough: create character → meet Seren → rent → shift → enrol → exam → Chapter III.
- Manual check on one phone and one laptop before each published build.

## Not in v0.2

Unreal work (waiting on hardware), payments, accounts, multiplayer, combat.
