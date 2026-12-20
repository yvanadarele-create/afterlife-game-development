# 09 · Areas, regions, interiors and movement speed

This pass answers the playtest feedback: movement felt slow, buildings were only menus, and the world felt like one floating plaza.

## Movement

| Mode | Speed | How |
|---|---|---|
| Jog (default) | 7.2 m/s | WASD / left stick |
| Sprint | 10.8 m/s | hold Shift (uses a little energy) |
| Walk | 2.4 m/s | C toggles walking, for slow exploring |

The second playtest said running still felt slow, so jog went from 5.4 to 7.2 m/s and sprint from 7.8 to 10.8 m/s. Acceleration is quicker too, and sharp turns slow you less. `tools/e2e/prism.js` measures both speeds in game time.

Before this pass the default speed was a walk (about 2.4 m/s). The jog and run animations now speed up with the character, so feet do not slide.

## Area model (`apps/web-prototype/js/areas.js`)

- Every place is an **area**. An area is a `THREE.Group` plus its colliders, a movement boundary (`clamp`), named spots and an arrival point.
- Only the current area is visible. `setArea(id)` swaps the group, colliders, fog, sky details and the distant islands on the horizon.
- `enterArea(id)` (in `game.js`) fades the screen, moves the player and saves. The current area is stored in the save (`S.area`).
- NPC schedules may return a third value, the area id. NPCs and citizens only appear in the area you are in.
- The objective marker routes across areas:
  - from inside, to the exit door
  - from another island, to its ferry dock
  - from the Crown, to the right building door or the Sky Gate

## Interiors (walk-in)

| Interior | Contents | Things to do |
|---|---|---|
| Café Aurora | counter, espresso machine, pastry case, tables | Kai is inside; counter = jobs and food |
| Lumen Academy | marble hall, skylight, library shelves, lecture hall, floating books | reception desk = enrol and classes; library = study (enrolled students only) |
| Atelier Vesper | runway, racks, mirrors, mannequins wearing real outfits | Nova is inside; counter = shop; mirror = change your look |
| Halcyon Residences (your room) | bed, desk, wardrobe, kitchenette, city window | sleep, change outfit, cook a cheap meal |

Your room opens once you have checked in or rented.

## The Prism Quarter (a second city district)

Walk east along the Crown's skybridge (the gold arch at the plaza's east edge) and press E at the sign. The bridge is free and quick, unlike the ferry. The Quarter is a large island of shops, towers and a park around a floating crystal, the Prism.

| Place | What you can do |
|---|---|
| Swift Wing Couriers (depot) | Take a delivery to any door in the Crown or the Quarter. Pay is 10 Aur plus distance; arrive inside the time limit for a 40% bonus. |
| Prism Boutique | Five new outfits (45 to 180 Aur) and free colour changes (10 colourways) for whatever you wear |
| Halo Salon | New hairstyle (20 Aur) or hair colour (12 Aur) |
| Pulse Gym | Train for Physical XP (8 Aur); at Physical level 2 you can coach classes for 38 Aur |
| Food court | Noodles 5 Aur, a feast 12 Aur, tea 3 Aur for energy |
| Bloom Park | Rest or jog for free |
| Prism Lofts | Your own loft: 150 Aur deposit, then 30 Aur a night, with a wardrobe |

Mission 3, *The Prism Quarter*, sends every new player over the bridge and through one delivery.

## Regions (separate islands, reached by sky ferry)

Take the ferry at the Sky Gate (12 Aur return, about 45 in-game minutes). Each region has its own ground, weather of colour, residents, NPC and paid work.

- **The Verdant Reaches.** The river and bridge, the village well and market, the windmill, the greenhouse and the Elder Bloom tree.
  - **Tamsin Reed** (farmer): harvest work and a memory secret.
  - Work: windmill, greenhouse and fruit stall jobs.
- **The Azure Coast.** The beach, the lagoon, a boardwalk, beach huts, the Tidelight Bar, the lighthouse and the coral cove.
  - **Marisol Vey** (surf instructor): surf lessons and a memory secret.
  - Work: shifts at the Tidelight Bar.
- **The Ash Frontier** and **The Celestial Expanse** are shown on the map and at the gate as *coming later*. Their buttons are disabled and say so.

**M** opens the world map with all five regions.

## Tests

- `tools/e2e/areas.js` covers:
  - entering and leaving the café
  - each interior
  - the ferry to Verdant
  - marker routing back to the dock
  - Tamsin's schedule
  - the map
  - jog and sprint speeds
  - save and reload on the Azure Coast
- `tools/e2e/prism.js` covers the bridge both ways, a full delivery with pay, the food court, salon, boutique colours and purchase, gym, park, the Prism landmark and the lofts (35 checks, EN and FR).
- `tools/e2e/flow.js` now checks in at Halcyon, leaves the room, walks into the café and takes the job at the counter.

## Known limits

- The regions are hand-built from simple shapes, not final art.
- Interiors have no doors that open and close: a glowing doorway takes you out.
- Character models are unchanged in this pass. See the character plan in the report.
