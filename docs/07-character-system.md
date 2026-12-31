# 07 — Characters, materials, light and movement

Status date: 31 December. The first version of this system (Blender build, simple shells for hair and clothes)
is described in the git history of this file. This page says how it works now.

## 1. The pieces

| File | What it does |
|---|---|
| `js/look.js` | Quality tiers, film colour curve, reflections, gold, marble, leaves, bark, ground and wall shading |
| `js/fx.js` | Instanced building parts, joined still pieces, ground relief, brushed gold, Voronoi shards, light shafts, sun rays and motion blur (see section 6) |
| `js/characters.js` | Loads the bodies and pictures, and dresses a person: `makeChar(look)` |
| `js/motion.js` | How people move: walking, looking, breathing, hair, faces and fight moves |
| `chars/female.glb`, `male.glb` | One body, all hairstyles and garments, face shapes and clips. The game downloads the `.gz` copy and uses the plain file only in browsers that can't unpack it |
| `chars/tex/*.webp` | Skin, eyes, hair and cloth pictures. They load only when somebody wears them |
| `tools/characters/` | Builds everything in `chars/` |

## 2. Rebuilding the characters

```
npm pack ara3d-data@1.4.0        # MakeHuman's CC0 bodies, clothes, hair and skins in one package
python3 -m venv venv && venv/bin/pip install numpy pillow
CHAR_DATA=<package/assets> venv/bin/python tools/characters/build_characters.py mesh hair clothes skin eyes
```

`mesh` alone takes a few seconds.
The skeleton and the Walk, Run and Talk clips are taken from the existing GLB files, so keep those in place.
Those clips came from `tools/blender/` (Mixamo retargeting).

## 3. Rules that keep it fast

- Body shape and face shape are added into the vertices once (`bakeShape`). Only blinking, smiling, talking and brows stay live.
- People further than about 14 m (8 m on Low) use a coarser triangle list of the same body (`lod`). Low also uses a lighter body up close.
- All cloth shares one shader. A garment without a picture gets a plain 1×1 one.
- Don't combine `transparent:true` with `DoubleSide` on people: this version of three.js draws those twice and rebuilds the material every frame.
- Low has no reflections, no shadows (a soft blob instead) and thinner tree crowns.

## 4. Moving people

- `animChar(ch, speed, dt, inAir)` runs once per frame. It puts the bones it turns back before each update, so other code may turn bones after it.
- `gesture(ch, name)` plays a clip once, and `gesture(ch, null)` lets go. Fight clips: Attack1 (left punch), Attack2 (right punch), Attack3 (kick), Dodge, Hit, Fall. `FIGHT[name]` gives the length and the moment of impact in seconds.
- `ch.userData.guard = true` holds the fight stance. `ch.userData.look = Vector3` makes someone look at that point.

## 5. Checking it

`tools/e2e/look.cjs` takes pictures of the creator, the city, the regions and the interiors, and reports errors and draw counts.

## 6. Effects, and where each one runs

| Effect | Where in the code | Low | Medium | High |
|---|---|---|---|---|
| Greebling and GPU instancing | `Kit`, `greeble`, `facade` | near buildings | yes | yes |
| Relief (displacement) in floors | `relief` | no | one parallax step | 8-step march |
| Displaced rock | `crag` | yes | yes | yes |
| Brushed gold (anisotropic) | `brushed` | plain | yes | yes |
| Sky and haze scattering | `HAZE`, sky shader in `world.js` | yes | yes | yes |
| HDRI light and clouds | `photoFor`, `assets/light/` | clouds only | yes | yes |
| Light through skin and leaves | `characters.js`, `thinLeaf` | yes | yes | yes |
| Light shafts | `shaft` | indoors and forest | yes | yes |
| Sun rays, HDR bloom, motion blur per person | `RaysPass`, `BlurPass` | no | no | yes |
| Voronoi shards | `fracture`, `shatter` | yes | yes | yes |

- Still pieces that share a look are joined with `batch(root, keep)`. Put anything that moves or changes in `keep`.
- `lowSwap` gives plain matt surfaces a simpler light sum on Low. `LOOK.extra` lists pieces that Low leaves out.
- Medium and High redraw shadows every second frame (`shadowTick`).
- `tools/textures/light_maps.py` turns HDRI photos into the small pictures in `assets/light/`. The brightness is stored as (value / 24)^(1/4).

## 7. What is still missing

- The figures are detailed game characters, not scans. Hair is made of flat painted locks, so some edges show up close.
- There is no cloth simulation. Skirts and hair follow with a spring.
- Dancing, eating, sleeping and climbing have no clips yet. Creatures need new models.

## 8. Licensing

- MakeHuman bodies, targets, skeleton, clothes, hair and skins: CC0.
- MakeHuman BVH animations are AGPL and are **not** used.
- Walk, Run and Talk are Mixamo motion capture (free to use in games; the raw files are not redistributed). Idle, Wave, Jump, Land and the fight moves are made in this repo.
- Light and cloud photos in `assets/light/`: Poly Haven HDRIs, CC0, taken from the npm package `@pmndrs/assets@1.7.0`.
- Key art in `docs/art/` and `apps/web-prototype/assets/` was supplied by the project owner.
