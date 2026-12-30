# The Golden Road: worlds, clues and fights

A second way to play, reached through the door of light by the Crystal Fountain. Five worlds follow one another:
the Whispering Forest, the Stone World, the City After Tomorrow, the High Valleys and Canaan, the city of gold.
Only the forest is playable today; the others show as "Still being built" on the map.

Story: people are never satisfied. Lumi, a spirit fox, always walks one step ahead. The Hollow are people who got what
they wanted and stopped. At the last door the player says why they keep going, and the answer is kept in `S.road.why`.

| Step | What opens the way |
|---|---|
| 1 | Beat the first Hollow |
| 2 | Clue one: a riddle gives the order in which to wake three stones (new order each journey) |
| 3 | Clue two: find the hollow tree with fireflies and take its key |
| 4 | Clue three: make four lamps burn at the same time; each burns for 20 seconds |
| 5 | Beat the Keeper of Enough |
| 6 | Walk through the door of light |

Controls: F or click to strike, Q to dodge, R for a burst of light. Space jumps over shockwaves.

## Where things are
- `apps/web-prototype/js/worlds.js`: scenery of each world. `js/road.js`: rules, opponents, story, screen parts.
- All difficulty numbers are in the `RT` table at the top of `road.js`. `GROUPS` lists which opponents appear where.
- Textures are original, drawn by `tools/textures/forest_textures.py`.

## Fairness rules
Every attack is announced. At most two Hollow attack at once. A fall only leads back to the last checkpoint. The first
half of the Keeper fight stays won. After 3 and 6 falls in one place the player quietly takes less damage.

## Tests
`tools/e2e/road.js` plays the whole world with automated players of three skill levels; `tools/e2e/road-flow.js` checks
the door, saving, falling, the ending and the reward. Automated players only estimate difficulty.
