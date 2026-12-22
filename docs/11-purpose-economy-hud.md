# 11 · Purpose, economy, variety and the HUD

This pass answers the second playtest:
- running felt slow and the game was not smooth;
- the idle pose waved its hands strangely;
- every character wore the same blue shirt;
- the world felt tiny;
- saving money was nearly impossible;
- the HUD did not follow the mockup in `docs/art/target-gameplay-mockup.webp`.

## Smoothness

- **Speed.** Jog is now 7.2 m/s and sprint 10.8 m/s; see doc 09.
- **Graphics quality.** Settings → Graphics has a new quality setting: Auto, High, Medium or Low.
  - It changes the pixel ratio, the shadow map size and bloom. Low turns bloom off.
  - Auto starts at High on desktop and Medium on phones.
  - If Auto measures under 42 fps over 4 seconds, it steps down one level and says so.
- **Shadows** follow the player (snapped to a 4 m grid), so a smaller shadow map stays sharp over a larger world.

## Idle pose

The Mixamo idle clip read as a nervous hand gesture. The characters now use the calm built-in idle (breathing and weight shift). Walk, run and talk still use the Mixamo clips. Rebuild command: doc 07; clips are chosen with `MIXAMO_CLIPS`.

## Variety

**Hairstyles: 8 per frame** (`tools/blender/build_characters.py`).
- Feminine: Long flow, Soft bob, High pony, Twin buns, Curly volume, Pixie, Wavy, Twin braids.
- Masculine: Short crop, Textured, Buzz cut, Swept, Afro, Curly top, Man bun, Shoulder length.

**Bodies.**
- Slim, Athletic, Curvy or Broad, plus a new **Plus** shape.
- A **height** option: Petite, Average or Tall.

**Clothes.**
- New garments: a tank top, an open vest and capri trousers.
- New outfits:
  - **City Casual** is free;
  - **Summer**, **Layered**, **Boho** and **Studio** are sold at the Prism Boutique.
- Every outfit can be worn in **10 colourways**, chosen in the creator or at the boutique for free.
- The rules are unchanged: always a top and a bottom, nothing revealing.

**Townspeople.** Citizens and NPCs now mix all of these, so the streets no longer repeat one look.

## Economy

Before this pass, a café shift paid about as much as a night's rent and food, so nothing was left to save. The changes:

| | Before | Now |
|---|---|---|
| Starting money | 40 Aur | 60 Aur |
| Café shift | 26 Aur + 14 per promotion + tips | 42 Aur + 16 per promotion + tips |
| Other work | the café only, in the city | courier deliveries (16 to 45 Aur each, with a speed bonus) and gym coaching (38 Aur) |
| Cheapest meal | 6 to 14 Aur (depends on a story choice) | 5 Aur (food court noodles) |
| Free outfits | Street, Casual | Street, Casual and City Casual |

A typical day now looks like this:
- earn: one café shift (about 55 Aur) and three or four deliveries (about 100 Aur);
- spend: rent (20 Aur) and food (about 10 Aur);
- result: well over 100 Aur saved a day, so a 300 Aur goal takes two or three days instead of never.

These numbers are tuned by hand and still need playtesting.

## Purpose

There are now 8 missions. Mission 3, *The Prism Quarter*, opens the second district and the courier job early, so there is always paid work.

Longer goals:
- **Ambitions** (character menu);
- a **loft** of your own (150 Aur deposit);
- boutique outfits;
- the Academy;
- the two island regions.

## HUD (following the mockup)

| Mockup element | In the game |
|---|---|
| Round portrait with level badge | A live 3D render of your character's face. The level is 1 plus the sum of skill levels. |
| Name, level, bars | Energy and hunger bars with their values inside, then day, time and chapter |
| Quest tracker | Top left. A courier delivery shows above the mission, with its time limit. |
| Round minimap with N badge and area name / coordinates | Top right, gold and violet ring |
| Vertical menu with icons and key hints | Character, Missions, Map, Menu |
| Currency | Bottom right, gold coin |

**Not copied on purpose:**
- the chat box and the skill hotbar, because the game has no multiplayer and no combat skills, and buttons that do nothing are not allowed;
- the mockup's revealing outfit.

## Tests

- `npm run check`: content, locales (EN/FR parity), script globals and unit tests.
- `tools/e2e/prism.js`, in English and French: speeds, the bridge, delivery pay, each new place.
- `tools/e2e/flow.js`, `areas.js`, `extra.js` and `touch.js` still pass.

## Known limits

- The Prism Quarter is built from simple shapes. Shops are entered through their door menus, not walk-in interiors.
- The courier picks a random destination. There is no parcel prop in the character's hands yet.
- Auto quality is tested in a software-rendered browser only. Real GPUs should stay on High.

## Phone app (installable, phone-shaped layout)

The third playtest said that on a phone the game looked like a wide desktop page. It is now an installable web app (PWA).

**Installing**
- **Android / Chrome / Edge:** the title screen shows **Install the app**, which opens the browser's own install prompt. The button only appears when the browser offers installation.
- **iPhone / iPad (Safari):** Safari has no install prompt, so the same button shows the Share → Add to Home Screen steps, in English or French.
- Once installed, the game opens **full screen from its home-screen icon**, with no browser bar. The icon is the crown from the title art. Inside the installed app, the button hides.
- Files: `manifest.webmanifest`, `sw.js`, `js/app.js` and `assets/icons/`.

**Offline**
- The service worker keeps the game files, so the app starts faster and reopens offline.
- Game code is fetched network-first, so updates still arrive on the next launch.
- three.js, fonts and icons are cached on first use; character models and art are checked for updates on each launch and fall back to the saved copy offline.
- Cloud saves and feedback (`/api/`) are never cached.

**Layout**
- **Upright phones:**
  - the title art fits the screen width, with the menu below it;
  - the HUD shrinks to a compact name panel, a narrow tracker and an icon-only menu column on the right;
  - the minimap is hidden to leave room for the joystick and buttons.
- **Phones held sideways:** the title menu becomes one row under the logo, and the creator's camera buttons move to the top.
- **Notch and home bar:** the HUD stays inside the screen's safe area.

**Tests**
- `tools/e2e/app.js` checks:
  - the manifest and its icons;
  - that the service worker takes control;
  - that the game reopens offline;
  - that the install button appears only where installing is possible;
  - the French iPhone steps;
  - that the portrait HUD pieces do not overlap.
- `tools/e2e/touch.js` checks the sideways layout.
