"""Turns photographed light (HDRIs) into the small pictures the game reflects.

Source: npm package @pmndrs/assets 1.7.0 (CC0), folder hdri/, which holds resized Poly Haven HDRIs.
    npm pack @pmndrs/assets@1.7.0, unpack it, then:
    python -I tools/textures/light_maps.py <unpacked>/package/hdri apps/web-prototype/assets/light
Needs OpenEXR, numpy and pillow.

Brightness goes far beyond white in these files. It is kept in ordinary 8-bit pictures by storing
(value / 24) ** (1/4); js/look.js undoes that. clouds.webp holds the cloud cover (red) and how brightly
the clouds are lit (green) of the upper half of the "sky" picture.
"""
import base64, io, os, re, sys, tempfile
import numpy as np
import OpenEXR
from PIL import Image, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
TOP = 24.0
os.makedirs(OUT, exist_ok=True)


def load(name):
    text = open(os.path.join(SRC, name + '.exr.js')).read()
    with tempfile.NamedTemporaryFile(suffix='.exr') as f:
        f.write(base64.b64decode(re.search(r"base64,([^'\"]+)", text).group(1)))
        f.flush()
        ch = OpenEXR.File(f.name).channels()
        a = ch['RGB'].pixels if 'RGB' in ch else np.stack([ch[k].pixels for k in 'RGB'], -1)
        return np.nan_to_num(np.array(a, 'f4')[..., :3], nan=TOP, posinf=TOP)


for kind, name in dict(day='sky', dusk='dawn', night='night', room='lobby', forest='forest').items():
    a = np.clip(load(name), 0, TOP)
    if kind == 'room':  # the lobby has bright green walls: pull its colours together
        a = a * .35 + a.mean(-1, keepdims=True) * np.array([1.08, 1, .9]) * .65
    im = Image.fromarray((np.clip(a / TOP, 0, 1) ** .25 * 255 + .5).astype('u1'))
    im.save(os.path.join(OUT, kind + '.webp'), quality=88, method=6)
    print(kind, 'mean', a.mean((0, 1)).round(3), 'sky', a[:128].mean((0, 1)).round(3), 'ground', a[128:].mean((0, 1)).round(3))

a = np.clip(load('sky')[:128], 0, 3)
white = a.min(-1) / (a.max(-1) + 1e-4)                       # clouds are grey or white, the sky is blue
# the sun itself is so bright that the file has a hole there: fill it from around
x, y = 305, 59
Y, X = np.mgrid[0:128, 0:512]
d = np.hypot(X - x, Y - y)
white[d < 9] = np.median(white[(d >= 9) & (d < 13)])
a[d < 9] = np.median(a[(d >= 9) & (d < 13)], 0)
cover = np.clip((white - .58) / .3, 0, 1)
# the thick middle of a cloud is bluish too: close the holes
def disk(v, r, f):
    out = v
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx * dx + dy * dy <= r * r + 1:
                out = f(out, np.roll(np.pad(v, ((r, r), (0, 0)), 'edge'), (dy, dx), (0, 1))[r:-r])
    return out
c = disk(disk(cover, 5, np.maximum), 5, np.minimum)
c = np.array(Image.fromarray((np.tile(c, 3) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(2.2)))[:, 512:1024] / 255
cover = np.maximum(cover, np.clip(c * 1.5 - .5, 0, 1))
light = np.clip(a.mean(-1) / 1.6, 0, 1) ** .6
im = Image.fromarray((np.stack([cover, light, 0 * light], -1) * 255).astype('u1')).resize((1024, 256), Image.BICUBIC)
im.save(os.path.join(OUT, 'clouds.webp'), quality=86, method=6)
