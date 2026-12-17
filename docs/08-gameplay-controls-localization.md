# 08 · Gameplay experience, controls, accessibility and localization

Status: implemented in the web prototype and browser-tested on 17 December 2026. This page lists what exists, how it is built, and exactly what was tested. Anything not listed under "Tested" has not been verified.

## What the player experiences

1. **First launch.** A language picker (English 🇬🇧 / Français 🇫🇷) appears and cannot be dismissed until a language is chosen. The choice is saved.
2. **Title screen.** Continue (only when a save exists), New Game, Settings, Language, Credits. Every button does something.
3. **Character creation**, then a 5-card intro to Aurelia and The Crown. Space or a click advances; "Skip intro" skips.
4. **Seren's welcome** at the Crystal Fountain. She gives three paid nights at Halcyon Residences and asks what the player wants from this life. The answer sets one of seven ambitions (Fortune, Creator & entrepreneur, Explorer, Scholar, Leader, Fashion icon, A peaceful life). Each has a first milestone with a reward. Ambitions can be changed at any time in the Character menu.
5. **First mission, "Your First Opportunity".** Check in at home, get hired by Kai, work a café shift. The tracker shows title, description, objectives with progress, direction and distance, and the reward. A banner announces new and completed missions.
6. **Seven missions in total** for this stage. After them, free play continues: work, study, fashion, relationships.

## Controls

| Action | Keyboard (default) | Also | Gamepad | Touch |
|---|---|---|---|---|
| Move | W A S D | Arrow keys | Left stick | Left joystick |
| Camera | Hold mouse + drag, wheel to zoom | — | Right stick | Drag on screen |
| Run (hold, or toggle in Settings) | Left Shift | Right Shift | RB | Run button |
| Jump | Space | — | A | Jump button |
| Interact / talk | E | Enter | X | Use button |
| Missions | J | — | Y | Missions button |
| Character & inventory | I | — | View | Character button |
| Pause / back | Esc | — | Start / B | Menu button |

- Keys are bound by physical position (`KeyboardEvent.code`), so an AZERTY keyboard gets Z Q S D automatically. Labels show the player's layout where the browser can report it (Chromium's `navigator.keyboard.getLayoutMap`). Elsewhere they show the QWERTY name.
- The primary key of each action can be remapped in Settings → Controls. Choosing a key already used by another action swaps the two, and the swap is announced. Esc is reserved. "Reset keys to default" restores everything.
- Movement:
  - walk 2.1 m/s, run 4.7 m/s, sprint 6.4 m/s after 1.3 s of running
  - acceleration and deceleration, so speed builds and settles naturally
  - turning slows you down, so sharp turns don't feel jarring
  - a jump buffer and coyote time, so jumps feel responsive
  - a landing dip and Land animation after a real fall
- Camera: smoothed follow, distance kept between sessions, collision against buildings, a wider view when sprinting, and the player model hides if the camera gets too close.
- Interaction:
  - one prompt at a time, showing the key, the action and the target
  - NPC range 2.7 m; prefers what you face
  - 0.3 s guard after closing a panel, so a key can't trigger twice by accident
  - NPCs wave and face you

## Accessibility and settings

| Setting | Options |
|---|---|
| Language | English / Français |
| Text size | S, M, L, XL |
| Control tips | On/off, with "Replay tips" |
| Dialogue text | Instant, fast, normal; click to show it all |
| Subtitles | Always on (there is no voice acting yet, so every line is text) |
| Camera | Sensitivity, invert vertical |
| Running | Toggle run instead of hold |
| Camera distance | Adjustable |
| Audio | Master, music and sound-effect volumes |
| Graphics | Glow effect on/off |

- Panels have numbered choices (1–9).
- Esc closes the topmost layer.
- The tracker can be minimised, and that state is saved.
- Short landscape screens (phones held sideways) get a compact layout.

## Localization

- `js/i18n.js` handles lookups:
  - `t(key, vars)` fills `{placeholder}`s.
  - `tn()` picks `.one` or `.other` via `Intl.PluralRules`.
  - Missing keys fall back to English, then to a readable form of the key, never `undefined`. Each missing key logs a console warning once.
  - `data-i18n` attributes translate static HTML.
  - `I18N.onChange` listeners re-render everything when the language changes mid-game, including 3D location signs.
- `locales/en.js` and `locales/fr.js` hold 822 keys each. The French uses natural "tu" phrasing and French typography (spaces before `:`, guillemets « »).
- Saves store keys and ids, never translated sentences, so missions, memories and items follow the current language.
- Adding a language means adding `locales/xx.js`, a `<script>` tag and an entry in `I18N.LANGS`.
- `npm run locales` (`tools/check-locales.mjs`) checks that:
  - every key the code uses exists in English
  - French has exactly the same keys
  - placeholders match
  - no string is empty
- `npm run scripts` (`tools/check-scripts.mjs`) parses all page scripts together, as the browser does. It catches a name declared twice across files. That bug happened once during this work and broke the whole game.

## Tested (real Chromium, software WebGL, via `tools/e2e/`)

`flow.js` is the full new-player path. It was run in English and in French, and each run passed 36 of 36 checks:

- language picker → title → credits → creator → intro (advance + skip)
- walk / run / jump / land / mouse camera
- tips appear in order
- Seren's prompt and dialogue → ambition → mission banner and tracker
- J and I menus, Esc
- check-in at home → hired by Kai → café shift → mission complete with reward
- pause → settings → language switched live (HUD re-rendered in the other language) → save → reload
- language remembered → Continue restores the same save
- no missing-translation warnings, no page or console errors

`extra.js` passed 18 of 18:

- a version-1 save migrates and loads, and old text memories still show
- remap with swap notice, reset, and remap jump to F (F jumps, Space no longer does)
- Esc cancels a pending remap
- text size XL scales the UI
- tracker minimise persists along with the remap after reload
- touch layout with joystick and touch wording

`touch.js` checks that the phone landscape layout (844×390) has no overlapping HUD elements.

## Not tested, or known limitations

- **Gamepad:** written against the standard Gamepad API mapping, but never tested with a real controller.
- **Touch:** checked as layout plus element presence in an emulated phone only. No real-device play.
- **Real AZERTY keyboard:** the remapping logic is tested, but the layout-label display has not been checked on an actual AZERTY keyboard.
- **Slow frame rates:** each frame is capped at 0.05 s, so below 20 fps the game runs in slow motion rather than skipping. The test machine renders at about 3 fps in software, which is why the tests measure in game time.
- **Voice acting:** none. Music and sound effects are synthesised live.
- **Visual review:** done by looking at screenshots of the title, creator, intro, play, dialogue, journal, controls, touch layout and the language switch. It is not exhaustive.
- **NPC crowd:** townspeople can walk between the camera and a conversation partner.
