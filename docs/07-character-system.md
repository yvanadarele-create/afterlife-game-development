# 07 — Character system: audit, vertical slice and the road to premium quality

Status date: 17 December. This document follows the character brief (sections 1–15) and the
team's rule: placeholders are named as placeholders.

## 1. What was inspected

| Area | Before | Now |
|---|---|---|
| Engine | three.js r147 single-page prototype (`apps/web-prototype`) | unchanged |
| Character assets | Procedural capsules and spheres built in code (`makeCharLegacy`) | Skinned GLB humans built in Blender (`apps/web-prototype/chars/*.glb`) |
| Source | Hand-written primitives | CC0 MakeHuman base mesh, targets, skeleton and weights, processed by `tools/blender/build_characters.py` |
| Rig | none (group rotations) | 78-bone skeleton (MakeHuman default rig with face/toe bones merged into parents) |
| Animation | sine-wave limb swings | `AnimationMixer` with blended clips: Idle, Walk, Run, Talk, Wave; speed-matched locomotion |
| Face | primitive eyes | Morph targets: Blink, Smile, FaceSoft, FaceSharp, NoseSmall, LipsFull, EarsPointed; automatic blinking; smile when talking |
| Controller / camera | third-person orbit camera | unchanged, camera brought closer (4.8 m) so the character is not tiny |
| Rendering | MeshStandard / Toon + bloom composer | Standard PBR materials per character; skin hidden under worn garments to avoid depth fighting |

## 2. Vertical slice delivered (first deliverable of the brief)

- **One female and one male base**, both full human anatomy with hands, feet and smooth joint deformation.
- **Body presets:** Classic, Slim, Athletic, Curvy for the female base; Classic, Slim, Athletic, Broad for the male base. Height comes from uniform scaling (planned).
- **Face options:** Classic, Soft, Sharp face shapes; Natural, Petite nose, Full lips features. Aetherian origin adds pointed ears and Weave-light marks.
- **Hair (8 styles):** female long flow, soft bob, high ponytail, twin buns; male short crop, textured, buzz cut, swept.
- **Garments (10 modular pieces):** crop top, tee, long-sleeve, jacket, shorts, trousers, mini skirt, mini dress, boots, sneakers. The 14 outfits combine these pieces, each with its own colours, and pieces can be swapped individually.
- **Accessories** ride on the head bone: visor glasses, gold earrings, halo circlet.
- **Makeup** (Soft glow, Bold lip) is applied through skin vertex colours.
- **Creator:** a 3D preview scene with drag-to-turn and zoom (Face / Full body).
- **Game:** the player, the 6 story NPCs and 14 citizens all use the new characters, and NPCs wave and talk with you. If the models can't load, the game falls back to the old figures, so play never breaks.
- **Saving:** the appearance is stored in the existing save (`look.frame/face/features` added). Older saves still load, with the frame inferred from the hairstyle.

## 3. Honest quality assessment against the brief

What meets the brief:
- Real human proportions and anatomy, proper rig, no T-pose in game, distinct faces and bodies, blinking, and modular clothes.

What does **not** yet meet the "premium animated-film" standard:

| Brief requirement | Current state | Gap |
|---|---|---|
| Detailed hairstyles with volume and movement | Shell caps and sheets with a strand texture | Needs hair cards (alpha strips) authored per style, plus spring bones for movement. Afro, braids, box braids, locs, waves and updos are missing. |
| Clothing with folds, seams, silhouettes | Smoothed shells offset from the body | Needs garments modelled separately (Marvelous Designer or hand modelling), baked normal maps for folds and seams, loose silhouettes (flared skirts, open jackets) |
| Stylized skin with colour variation | Flat colour plus vertex tint (lips, blush, lids) | Needs painted albedo, subsurface-style shading and normal maps |
| Expressions: sad, anger, surprise, excitement | Blink, smile | MakeHuman expression units can be combined into these morphs. This is the next step and is feasible with the current tools. |
| 26 animations (sit, dance, jump, eat, sleep, climb…) | 5 procedural clips | Procedural keyframing does not reach natural motion quality; needs motion-capture or animator-made clips retargeted onto the rig |
| Eye movement | Eye bones exist, not yet driven | Small code task (look-at the player) |
| LODs, normal maps, asset validation | Not yet | Pipeline tasks |
| Species and creatures (companions, dragons) | Aetherian variant only | Needs new models |

## 4. Recommended pipeline to reach the target

1. **Keep the runtime system** (GLB + modular meshes + morphs + mixer + coverage mask). It is engine-agnostic and carries straight into Unreal (ADR 0001).
2. **Hero bases:** a character artist sculpts two stylized bases on top of this topology, or the bases are licensed. Licensed options need checking for game redistribution rights before purchase.
3. **Hair:** card-based hairstyles authored in Blender. Hair is the highest-impact upgrade.
4. **Clothes:** garments simulated in Marvelous Designer (or modelled), retopologised, then skinned to the same rig with this repo's tools. Fold and seam detail goes into baked normal maps.
5. **Animation:** retarget a mocap library with rights cleared for commercial games, or commission an animator. Expand the mixer into a state machine (locomotion blend, jump and land, sit, emotes).
6. **Textures:** hand-painted stylized skin, hair and fabric maps at 1–2K, compressed to KTX2.

Items 2–5 are paid or external work. They need the owner's approval before money is committed.

## 5. How to rebuild the characters

```
pip install bpy==5.3.1            # Blender as a Python module (Python 3.13)
git clone --depth 1 https://github.com/makehumancommunity/makehuman  (assets are CC0)
MH_DATA=<makehuman>/makehuman/data OUT_DIR=apps/web-prototype/chars python tools/blender/build_characters.py all
```
The output is `female.glb`, `male.glb` (about 3.3 MB each) and `characters.json`, which lists the hairstyles, garments, morph keys, animations and coverage-mask bits.

Then convert each GLB for the web host: `python tools/glb-to-gltf-json.py apps/web-prototype/chars/female.glb apps/web-prototype/chars/female.gltf.json` (same for male).

### Motion-captured clips from Mixamo

Idle, Walk, Run and Talk can come from Mixamo. `tools/blender/retarget_mixamo.py` copies them onto our rig: it aligns each Mixamo bone's rest direction with ours, transfers rotations frame by frame, scales the hips to our leg length and removes the forward drift of walk and run so the game moves the character. `characters.json` then records each clip's natural ground speed (`clips.Walk.speed`, `clips.Run.speed`), which the game uses to match foot speed to movement speed.

```
MIXAMO_DIR=<folder with the FBX files, outside the repo> \
MIXAMO_CLIPS='Walk=Walking.fbx,Run=Running.fbx,Talk=Talking.fbx' \
MH_DATA=... OUT_DIR=... python tools/blender/build_characters.py all
```
Download Mixamo clips as FBX with skin, 30 fps, "In Place" off (the drift is removed here). Clips not listed keep the built-in keyframes (Wave, Jump, Land today). The FBX files are ignored by git: Mixamo's terms allow using the animations in a game but not sharing the raw files.

## 6. Licensing

- MakeHuman base mesh, targets, skeleton and weights: CC0.
- MakeHuman BVH animations are AGPL and are **not** used.
- Walk, Run and Talk are Mixamo motion capture (free to use in games, royalty-free; the raw files are not redistributed). Idle, Wave, Jump and Land are original procedural keyframes. The Mixamo idle was dropped after playtesting: its hand gesture looked odd (see doc 11).
- The build has 8 hairstyles per frame, a Plus body shape and tank, vest and capri garments (doc 11).
- Key art in `docs/art/` and `apps/web-prototype/assets/` was supplied by the project owner.
