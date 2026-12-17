# ADR 0001: Engine strategy

**Status:** Proposed. Waiting for the owner's decision.

## Context

The vision calls for Unreal Engine 5: a cinematic, stylized third-person world. This development environment cannot run Unreal: it is Linux with no GPU and has no editor installed. No owner computer is attached yet. A working web prototype (Three.js) already exists and is playable.

## Options

| | A. Unreal only, starting now | B. Web only | C. Shared design core + web lab now, Unreal production client later |
|---|---|---|---|
| Can start today | No: blocked on hardware | Yes | Yes |
| Final visual quality | Highest | Limited | Highest |
| Fast iteration on systems and story | Slow | Fast | Fast |
| Commercial PC/console release | Yes | Hard | Yes |
| Wasted work | Low | High if we later switch | Low: content and rules carry over |

## Recommendation: C

- `content/` (JSON) holds the design data: NPCs, quests, economy, outfits, skills. Any client reads it.
- `packages/core` holds the rules as pure, tested functions. They become the reference implementation and its tests become the specification when the logic is ported to Unreal C++.
- `apps/web-prototype` is the design lab: a quick way to test whether systems are fun before they are built properly in Unreal.
- Once an Unreal workstation exists (Phase 2), the production client is built in Unreal 5 and reads the same content files.

## Consequences

- Some rules logic exists twice (JavaScript reference, C++ production). The shared test cases in `packages/core/test` keep the two in step.
- Unreal's licence charges a royalty on gross revenue above a lifetime threshold per product. Check the current Unreal EULA before committing; that check is the owner's.
- If the owner prefers a web-first commercial game (option B), the same structure still works. Only Phase 2 changes.
