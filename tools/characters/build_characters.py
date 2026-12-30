"""Builds the character files of the web game: chars/female.glb, chars/male.glb, chars/tex/*.webp, chars/characters.json.

  CHAR_DATA=<ara3d-data/package/assets> python tools/characters/build_characters.py [skin eyes clothes hair mesh]      (needs numpy and pillow)

Body, skin, eyes, hair, clothes and shoes come from CC0 MakeHuman data (see packs.py). Curly hair is generated here
(hairgen.py). The skeleton and the animation clips are kept from the existing GLB files, which came out of
tools/blender (Mixamo clips and our own). Every piece is fitted to the same body, skinned, and carries the body morphs.
"""
import json
import os
import sys
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageFilter

import hairgen
from glb import Reader, Writer
from packs import DATA, Base, Proxy
from specs import FACE_KEYS, SPECS

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
OUT = os.path.join(ROOT, 'apps/web-prototype/chars')
TEX = os.path.join(OUT, 'tex')
SRC = os.path.join(DATA, 'textures')


# ------------------------------------------------------------------ geometry helpers

def smooth_normals(P, F, group=None):
    g = np.arange(len(P)) if group is None else group
    fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    N = np.zeros((len(P), 3))
    for k in range(3):
        np.add.at(N, g[F[:, k]], fn)
    N = N[g]
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)


def nearest(A, B, chunk=2000):
    """Index of and distance to the closest point of B for every point of A."""
    ix, ds = np.empty(len(A), int), np.empty(len(A))
    for i in range(0, len(A), chunk):
        d = ((A[i:i + chunk, None] - B[None]) ** 2).sum(-1)
        ix[i:i + chunk] = d.argmin(1)
        ds[i:i + chunk] = np.sqrt(d.min(1))
    return ix, ds


def smoothstep(x, a, b):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ------------------------------------------------------------------ one character

class Character:
    def __init__(self, base, gender):
        self.b, self.g = base, gender
        spec = SPECS[gender]
        V = (base.rest + base.combine(spec['base'])) * .1
        self.body_v = np.unique(base.fv)
        self.body_v = self.body_v[self.body_v < 13380]
        self.floor = V[self.body_v, 1].min()
        V[:, 1] -= self.floor
        self.V = V
        self.body_keys = {k: base.combine(s) * .1 for k, s in spec['body_keys'].items()}
        self.face_keys = {k: base.combine(s) * .1 for k, s in FACE_KEYS.items()}
        self.soften()
        self.rd = Reader(os.path.join(OUT, f'{gender}.glb'))
        j = self.rd.j
        self.joint = {j['nodes'][n]['name']: i for i, n in enumerate(j['skins'][0]['joints'])}
        self.cols = np.array([self.joint[b] for b in base.bones])
        self.w = Writer()
        self.nodes, self.meshes, self.mats = [], [], {}
        self.hides = {}
        eye = V[base.W[:, base.bones.index('eye.L')] > .5]
        self.eye = eye.mean(0) * [0, 1, 1]
        self.crown = V[self.body_v, 1].max()

    def soften(self):
        """Smooths the nipple area, so tight clothes read clean."""
        b, V = self.b, self.V
        E = np.concatenate([b.fv[:, [0, 1]], b.fv[:, [1, 2]], b.fv[:, [2, 3]], b.fv[:, [3, 0]]])
        E = E[(E < 13380).all(1)]
        E = np.unique(np.sort(E, 1), axis=0)
        deg = np.bincount(E.ravel(), minlength=b.n)
        f = np.zeros(b.n)
        for s in 'LR':
            br = np.flatnonzero((b.W[:, b.bones.index(f'breast.{s}')] > .3) & (np.arange(b.n) < 13380))
            tip = br[V[br, 2].argmax()]
            f[br] = np.maximum(f[br], np.clip(1 - np.linalg.norm(V[br] - V[tip], axis=1) / .035, 0, 1))
        for _ in range(12):
            S = np.zeros_like(V)
            np.add.at(S, E[:, 0], V[E[:, 1]])
            np.add.at(S, E[:, 1], V[E[:, 0]])
            avg = S / np.maximum(deg, 1)[:, None]
            V += (avg - V) * (.5 * f)[:, None]

    # ---- writing
    def material(self, name, rough=.6, two=False, mask=False):
        if name not in self.mats:
            self.mats[name] = len(self.mats)
            m = {'name': name, 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': rough}}
            if two:
                m['doubleSided'] = True
            if mask:
                m['alphaMode'], m['alphaCutoff'] = 'MASK', .4
            self.w.j.setdefault('materials', []).append(m)
        return self.mats[name]

    def add(self, name, P, F, FT, uvs, W, material, keys=None, normals=None, extra=None):
        """Splits vertices at texture seams and writes one skinned mesh."""
        N = smooth_normals(P, F) if normals is None else normals
        pair = np.stack([F.ravel(), FT.ravel()], 1)
        U, inv = np.unique(pair, axis=0, return_inverse=True)
        vi, ti = U[:, 0], U[:, 1]
        idx = inv.reshape(-1)
        order = np.argsort(-W[vi], axis=1, kind='stable')[:, :4]
        ww = np.take_along_axis(W[vi], order, 1)
        ww = ww / np.maximum(ww.sum(1, keepdims=True), 1e-9)
        q = np.round(ww * 255).astype(int)
        q[:, 0] += 255 - q.sum(1)
        jj = np.where(q > 0, self.cols[order], 0)
        uv = uvs[ti] * [1, -1] + [0, 1]  # OBJ textures start at the bottom, glTF at the top
        w = self.w
        at = {'POSITION': w.acc(P[vi], '<f4', minmax=True), 'NORMAL': w.acc(np.round(N[vi] * 127), 'i1', norm=True),
              'JOINTS_0': w.acc(jj, 'u1'), 'WEIGHTS_0': w.acc(q, 'u1', norm=True)}
        at['TEXCOORD_0'] = w.acc(np.round(uv * 65535), '<u2', norm=True) if uv.min() >= 0 and uv.max() <= 1 else w.acc(uv, '<f4')
        for k, (v, dt) in (extra or {}).items():
            v = v[vi]
            at[k] = w.acc(np.round(np.clip(v, 0, 1) * 255) if dt == 'u1' else v, dt, norm=dt == 'u1')
        prim = {'attributes': at, 'indices': w.acc(idx, '<u2'), 'material': material}
        mesh = {'name': name, 'primitives': [prim]}
        keys = {k: d for k, d in (keys or {}).items() if np.abs(d).max() > 1e-4}
        if keys:
            prim['targets'] = [{'POSITION': w.sparse(d[vi], 1e-4 if name == 'Body' else 4e-4)} for d in keys.values()]
            mesh['extras'] = {'targetNames': list(keys)}
        self.meshes.append(mesh)
        self.nodes.append({'name': name, 'mesh': len(self.meshes) - 1, 'skin': 0})
        return len(vi), len(idx) // 3

    def morphs(self, px, sel, face=()):
        ref = px.fit(self.V)
        out = {k: (px.fit(self.V + d) - ref)[sel] for k, d in self.body_keys.items()}
        for k in face:
            out[k] = (px.fit(self.V + self.face_keys[k]) - ref)[sel]
        return out

    def piece(self, name, px, sel, material, face=(), body=True, move=None, sway=None, hide=True, extra=None, drop=None, W=None):
        """Adds the part `sel` (vertex indices) of a fitted proxy. drop: vertices to cut away (sleeves, trouser legs)."""
        keep = np.zeros(len(px.R), bool)
        keep[sel] = True
        if drop is not None:
            keep &= ~drop
        fm = keep[px.v].all(1)
        F, FT = px.v[fm], px.t[fm]
        used = np.unique(F)
        remap = np.full(len(px.R), -1)
        remap[used] = np.arange(len(used))
        P = px.fit(self.V)
        full = smooth_normals(P, px.v[keep[px.v].all(1)])
        if move is not None:
            P = move(P, full)
        keys = self.morphs(px, used, face) if body else {k: v for k, v in self.morphs(px, used, face).items() if k in face}
        ex = dict(extra or {})
        if sway is not None:
            ex['_SWAY'] = (sway(P[used])[:, None], '<f4')
        n = self.add(name, P[used], remap[F], FT, px.uvs, (px.weights() if W is None else W)[used], material, keys, full[used], ex)
        if hide and len(px.hides):
            self.hides.setdefault(name, []).append((P[used], px))
        return n

    # ---- body
    def build_body(self):
        b, V = self.b, self.V
        q = b.fv[(b.fv < 13380).all(1)]
        t = b.ft[(b.fv < 13380).all(1)]
        F = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
        FT = np.concatenate([t[:, [0, 1, 2]], t[:, [0, 2, 3]]])

        def mask(names, lo, hi):
            m = np.max([np.linalg.norm(b.target(n), axis=1) for n in names], 0)
            return smoothstep(m / m.max(), lo, hi)
        lips = mask(['mouth/mouth-lowerlip-volume-incr', 'mouth/mouth-upperlip-volume-incr'], .12, .45)
        blush = mask(['cheek/l-cheek-volume-incr', 'cheek/r-cheek-volume-incr'], .1, .9)
        lids = mask(['expression/units/caucasian/eye-left-closure', 'expression/units/caucasian/eye-right-closure'], .05, .5)
        n = 13380
        self.body_P, self.body_F = V[:n], F
        bits = self.mask_bits(n)
        keys = {**self.body_keys, **self.face_keys}
        r = self.add('Body', V[:n], F, FT, b.uvs, b.W[:n], self.material('Skin', .5), {k: d[:n] for k, d in keys.items()},
                     extra={'_MASK': (bits[:, None].astype(float), '<f4'), '_MAKE': (np.stack([lips, blush, lids], 1)[:n], 'u1')})
        self.nodes.insert(0, self.nodes.pop())
        return r

    def mask_bits(self, n):
        """For every skin vertex: which garments cover it (one bit each), so covered skin is not drawn."""
        bits = np.zeros(n, int)
        self.mask_names = list(self.hides)
        for i, name in enumerate(self.mask_names):
            for P, px in self.hides[name]:
                h = px.hides[px.hides < n]
                _, d = nearest(self.V[h], P)
                bits[h[d < .03]] |= 1 << i
        return bits

    # ---- everything else
    def build(self, tex):
        g, F = self.g, self.g == 'female'
        P_ = lambda n: Proxy(self.b, n)
        bone = lambda *names: np.array([self.b.bones.index(x) for x in self.b.bones if x.startswith(names)])
        arm = lambda px, c=.5: px.weights()[:, bone('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal')].sum(1) > c
        rep = {}
        # eyes: the eyeball only (the clear cornea shell of the source is left out)
        eyes = P_('eyes_high-poly')
        ep = eyes.fit(self.V)
        shell = np.zeros(len(ep), bool)  # the clear cornea uses a flat patch in the corner of the picture
        shell[np.unique(eyes.v[(eyes.uvs[eyes.t] @ [1, -1]).min(1) > .8])] = True
        for s, nm in ((1, 'Eye_L'), (-1, 'Eye_R')):
            parts = [p for p in eyes.parts if ep[p, 0].mean() * s > 0]
            ball = [p for p in parts if eyes.uvs[np.unique(eyes.t[np.isin(eyes.v[:, 0], p)])].std() > .05] or parts
            rep[nm] = self.piece(nm, eyes, ball[0] if len(ball) == 1 else np.concatenate(ball), self.material('Eye', .15), body=False, hide=False, drop=shell)
        rep['Brows'] = self.piece('Brows', P_('eyebrows_eyebrow%s' % ('001' if F else '009')), slice(None), self.material('Brows', .8, True, True),
                                  ('FaceSoft', 'FaceSharp', 'BrowUp', 'BrowDown'), body=False, hide=False, move=lambda p, n: p + n * .0004)
        rep['Lashes'] = self.piece('Lashes', P_('eyelashes_eyelashes0%d' % (2 if F else 1)), slice(None), self.material('Lashes', .8, True, True), ('Blink',), body=False, hide=False)
        # ---- clothes. Names are the ones the game's outfit table uses.
        jeans = P_('outfit_female_casualsuit01' if F else 'outfit_male_casualsuit04')
        order = sorted(jeans.parts[:2], key=lambda p: jeans.fit(self.V)[p, 1].mean())
        rep['bottom_pants'] = self.piece('bottom_pants', jeans, order[0], self.material('Denim' if F else 'DenimM', .85, True))
        tee = jeans if F else P_('outfit_male_casualsuit06')
        top = max(tee.parts[:2], key=lambda p: tee.fit(self.V)[p, 1].mean())
        teem = self.material('TeeF' if F else 'TeeM', .85, True)
        rep['top_tee'] = self.piece('top_tee', tee, top, teem)
        rep['top_tank'] = self.piece('top_tank', tee, top, teem, drop=arm(tee, .32))
        if F:
            sh = P_('outfit_female_casualsuit02')
            y = sh.fit(self.V)[:, 1]
            low = np.concatenate([p for p in sh.parts if y[p].mean() < .97])
            rep['bottom_shorts'] = self.piece('bottom_shorts', sh, low, self.material('Shorts', .85, True))
            sp = P_('outfit_female_sportsuit01')
            a, z = sorted(sp.parts[:2], key=lambda p: sp.fit(self.V)[p, 1].mean())
            rep['bottom_capri'] = self.piece('bottom_capri', sp, a, self.material('Sport', .6, True))
            rep['top_crop'] = self.piece('top_crop', sp, z, self.material('Sport', .6, True))
            el = P_('outfit_female_elegantsuit01')
            a, z = sorted(el.parts[:2], key=lambda p: el.fit(self.V)[p, 1].mean())
            hip = self.V[self.b.W[:, self.b.bones.index('root')] > .3][:, 1].mean()
            skirt = lambda p: .35 * np.clip((hip - .02 - p[:, 1]) / .45, 0, 1) ** 1.3
            rep['bottom_skirt'] = self.piece('bottom_skirt', el, a, self.material('Elegant', .75, True), sway=skirt)
            rep['top_long'] = self.piece('top_long', el, z, self.material('Elegant', .75, True))
            for nm, src, mt in (('dress_mini', 'outfit_toigo_bodice_dress_with_lace_ruffle_skirt', 'DressLace'),
                                ('dress_ruffle', 'outfit_toigo_strapless_ruffle_top_dress', 'DressRuffle')):
                d = P_(src)
                rep[nm] = self.piece(nm, d, np.concatenate([p for p in d.parts if len(p) > 60]), self.material(mt, .7, True, True), sway=skirt)
        else:
            y = jeans.fit(self.V)[:, 1]
            knee = self.V[self.b.W[:, self.b.bones.index('lowerleg01.L')] > .5][:, 1].max()
            rep['bottom_shorts'] = self.piece('bottom_shorts', jeans, order[0], self.material('DenimM'), drop=y < knee)
            sh = P_('outfit_male_casualsuit03')
            z = max(sh.parts[:2], key=lambda p: sh.fit(self.V)[p, 1].mean())
            rep['top_long'] = self.piece('top_long', sh, z, self.material('Shirt', .8, True))
        jk = P_('outfit_male_casualsuit05')
        jp = jk.parts
        coat, inner = jp[0], np.concatenate(jp[2:4])
        rep['outer_jacket'] = self.piece('outer_jacket', jk, coat, self.material('Jacket', .8, True))
        rep['inner_jacket'] = self.piece('inner_jacket', jk, inner, self.material('Jacket'), hide=False)
        rep['outer_vest'] = self.piece('outer_vest', jk, coat, self.material('Jacket'), drop=arm(jk, .3), move=lambda p, n: p + n * .006)
        su = P_('outfit_toigo_male_double-breasted_suit')
        y = su.fit(self.V)[:, 1]
        slacks, blazer = sorted(su.parts[:2], key=lambda p: y[p].mean())
        mid = [p for p in su.parts[2:]]
        x = np.abs(su.fit(self.V)[:, 0])
        shirt = np.concatenate([p for p in mid if y[p].mean() > y[blazer].max() - .16 and x[p].max() > .06])
        tie = np.concatenate([p for p in mid if y[p].mean() > y[blazer].max() - .16 and x[p].max() <= .06])
        rest = np.concatenate([p for p in mid if y[p].mean() <= y[blazer].max() - .16])
        sm = self.material('Suit', .7, True)
        rep['bottom_slacks'] = self.piece('bottom_slacks', su, slacks, sm)
        rep['outer_blazer'] = self.piece('outer_blazer', su, np.concatenate([blazer, rest]), sm)
        rep['inner_blazer'] = self.piece('inner_blazer', su, shirt, sm, hide=False)
        rep['tie_blazer'] = self.piece('tie_blazer', su, tie, sm, hide=False)
        for nm, src, mt in (('shoes_sneakers', 'shoes_shoes05', 'Sneaker'), ('shoes_boots', 'shoes_shoes01', 'Leather')):
            s = P_(src)
            sock = np.concatenate(s.parts[2:4])
            rep[nm] = self.piece(nm, s, np.concatenate(s.parts[:2] + s.parts[4:]), self.material(mt, .5, True))
            # boots get a shaft: the sock, widened, in the leather of the shoe
            boot = nm == 'shoes_boots'
            rep[nm.replace('shoes', 'sock')] = self.piece(nm.replace('shoes', 'sock'), s, sock, self.material('Shaft' if boot else 'Sock', .5 if boot else .9, True),
                                                          hide=False, move=(lambda p, n: p + n * .009) if boot else None)
        self.hair(rep, tex)
        rep['Body'] = self.build_body()
        self.finish()
        return rep

    # ---- hair
    def hair(self, rep, tex):
        F = self.g == 'female'
        eye, crown, V, b = self.eye, self.crown, self.V, self.b
        chin = eye[1] - .115
        sway = lambda p: np.clip((eye[1] - .02 - p[:, 1]) / .34, 0, 1) ** 1.3
        P_ = lambda n: Proxy(b, 'hair_' + n)
        face = ('FaceSoft', 'FaceSharp')
        hd, up, nk = (b.bones.index(x) for x in ('head', 'spine01', 'neck01'))

        def hw(P):  # follows the head; below the chin it is shared with the upper back so it rests on the shoulders
            t = smoothstep(chin - P[:, 1], -.02, .16) * .75
            W = np.zeros((len(P), len(b.bones)))
            W[:, hd], W[:, nk], W[:, up] = 1 - t, t * .3, t * .7
            return W

        def proxy(name, src, mat, sel=None, move=None, node=None):
            px = P_(src)
            P = px.fit(V) if move is None else move(px.fit(V), None)
            col = .62 + .38 * smoothstep(np.linalg.norm((P - [0, eye[1] + .03, eye[2] - .085]) / [.085, .12, .1], axis=1), .85, 1.25)
            m = self.material(mat, .5, True, True)
            fm = np.ones(len(px.R), bool) if sel is None else sel(px, P)
            used_col = None
            keep = np.flatnonzero(fm)
            f = fm[px.v].all(1)
            used = np.unique(px.v[f])
            used_col = col[used][:, None]
            rep[node or name] = self.piece(node or name, px, keep, m, face, body=False, hide=False, move=move, sway=sway, W=hw(P), extra={'_AO': (used_col, 'u1')})

        # skull ellipsoid used to keep generated hair outside the head
        skull = V[(b.W[:, hd] > .9) & (np.arange(b.n) < 13380)]
        sk = skull[(skull[:, 1] > eye[1]) & (skull[:, 2] < eye[2])]
        ctr = np.array([0, eye[1] + .02, (sk[:, 2].min() + eye[2] + .015) / 2])
        rad = np.array([np.abs(sk[:, 0]).max(), sk[:, 1].max() - ctr[1], eye[2] + .015 - ctr[2]])
        cap = P_('short04')
        cp = cap.fit(V)
        capF = cap.v[np.isin(cap.v[:, 0], np.concatenate(cap.parts[:1]))]

        def cards(name, seed, fill):
            c = hairgen.Cards(ctr, rad, seed)
            fill(c)
            P, N, U, T, S, C = c.arrays()
            rep[name] = self.add(name, P, T, T, U * [1, -1] + [0, 1], hw(P), self.material('Locks', .55, True, True), None, N, {'_SWAY': (S[:, None], '<f4'), '_AO': (C[:, None], 'u1')})

        def scalp(c, n, keep=lambda p, q: True):
            out = []
            for p, q in hairgen.sample(cp, capF, n, c.rng, keep):
                o = p - ctr
                q = q if q @ o > 0 else -q
                out.append((p - q * .004, q))
            return out

        under = lambda name, move=None: proxy(name + '_cap', 'short04', 'HairShort4', move=move)
        front = lambda p: smoothstep(p[2] - ctr[2], 0, rad[2])
        if F:
            proxy('hair_long', 'culturalibre_hair_01', 'HairLong')
            proxy('hair_bob', 'toigo_blunt_bob', 'HairBob')
            proxy('hair_pixie', 'short03', 'HairPixie')
            proxy('hair_braids', 'elvs_double_mh_braid', 'HairBraids')
            pony = P_('ponytail01')
            pp = pony.fit(V)
            tail_z = pp[:, 2].min()
            knot = np.array([0, eye[1] + .075, sk[:, 2].min() - .02])
            slick = lambda px, P: np.isin(np.arange(len(P)), np.concatenate([p for p in px.parts if P[p, 1].min() > chin - .02 and P[p, 2].max() > ctr[2] - .02]))
            proxy('hair_pony_cap', 'ponytail01', 'HairPony', slick)
            proxy('hair_buns_cap', 'ponytail01', 'HairPony', slick)

            def tail(c):  # a big curly ponytail, like the heroine of the target artwork
                # three overlapping bodies along an arc: up and back from the band, then down
                for at, r, n in (((0, .035, -.055), (.062, .058, .058), 80), ((0, -.045, -.105), (.085, .095, .072), 130), ((0, -.19, -.108), (.074, .13, .06), 130)):
                    c.mass(n, knot + at, np.array(r), lambda p: True, lambda p: .13, .034, (2, 4), .008, 2, 5, sway=lambda p: float(np.clip((knot[1] + .03 - p[1]) / .34, 0, 1)) ** 1.1)
            cards('hair_pony_tail', 3, tail)
            bun = P_('rehmanpolanski_hair_bun_brown')
            bp = bun.fit(V)
            k = max(bun.parts, key=lambda p: -bp[p, 2].mean() if len(p) > 200 else -9)
            bc = bp[k].mean(0)
            for s, nm in ((1, 'l'), (-1, 'r')):
                at = np.array([s * .068, crown + .012, ctr[2] + .005])
                proxy(None, 'rehmanpolanski_hair_bun_brown', 'HairBun', lambda px, P: np.isin(np.arange(len(P)), k), lambda P, n, at=at: (P - bc) * .82 + at, 'hair_buns_' + nm)

            line = eye[1] + .058  # hairline
            open_ = lambda p, w=.066, z=.03: not (p[2] > ctr[2] + z and p[1] < line + .012 * (abs(p[0]) < .03) and abs(p[0]) < w + max(0, ctr[2] + z + .05 - p[2]) * .2) and not (p[2] > ctr[2] + .055 and p[1] < line - .02)

            def curly(c):
                o = ctr + [0, -.022, -.022]
                c.mass(760, o, rad * [1.62, 1.42, 1.42], lambda p: open_(p) and p[1] > chin - .05, lambda p: max(.03, min(p[1] - line + .012 if p[2] > ctr[2] + .035 and abs(p[0]) < .075 else .12, p[1] - chin + .1)), .023, (2, 4), .008, 1.8, 5, sway=lambda p: float(sway(np.array([p]))[0]) * .7, floor=-.6)
            under('hair_curly')
            cards('hair_curly_locks', 4, curly)

            def wavy(c):
                o = ctr + [0, -.06, -.02]
                sw = lambda p: float(sway(np.array([p]))[0])
                c.mass(520, o, [rad[0] * 1.3, rad[1] * 1.13 + .06, rad[2] * 1.22], lambda p: open_(p, .07, .035) and p[1] > chin - .1, lambda p: max(.03, min(p[1] - line + .012 if p[2] > ctr[2] + .035 and abs(p[0]) < .06 else .2, p[1] - chin + .1)), .03, (5, 7), .009, 1.3, 7, 1.0, sw, free=.05, floor=-.45)
            under('hair_wavy')
            cards('hair_wavy_locks', 6, wavy)
        else:
            proxy('hair_short', 'short02', 'HairShort2')
            proxy('hair_textured', 'short01', 'HairShort1')
            proxy('hair_buzz', 'short04', 'HairShort4')
            proxy('hair_medium', 'culturalibre_hair_02', 'HairSwept')
            proxy('hair_bun', 'rehmanpolanski_hair_bun_brown', 'HairBun')
            proxy('hair_shoulder', 'toigo_curled_under_bob', 'HairCurled')

            line = eye[1] + .062
            open_ = lambda p: not (p[2] > ctr[2] + .02 and p[1] < line) and p[1] > eye[1] - .05

            def afro(c):
                c.mass(760, ctr + [0, .012, -.012], rad * 1.34, open_, lambda p: .03 if p[1] > line + .03 or p[2] < ctr[2] else .014, .02, (0, 1), .006, 1, 3, core=.9)
            under('hair_afro')
            cards('hair_afro_locks', 8, afro)

            def curlyt(c):
                c.mass(520, ctr + [0, .03, .004], rad * [1.12, 1.18, 1.14], lambda p: p[1] > line + .004 - .02 * (p[2] < ctr[2]), lambda p: .036, .019, (2, 4), .007, 1.2, 4, core=.84)
            under('hair_curly')
            cards('hair_curly_locks', 9, curlyt)

    def finish(self):
        """Copies the skeleton and clips, then writes the GLB."""
        j, w = self.rd.j, self.w
        keep = [i for i, n in enumerate(j['nodes']) if 'mesh' not in n]
        nm = {i: k for k, i in enumerate(keep)}
        nodes = []
        for i in keep:
            n = dict(j['nodes'][i])
            n['children'] = [nm[c] for c in n.get('children', []) if c in nm]
            if not n['children']:
                n.pop('children')
            nodes.append(n)
        rig = next(k for k, n in enumerate(nodes) if n['name'] == 'Rig')
        nodes[rig]['children'] = nodes[rig].get('children', []) + list(range(len(nodes), len(nodes) + len(self.nodes)))
        w.j['nodes'] = nodes + self.nodes
        w.j['meshes'] = self.meshes
        sk = j['skins'][0]
        w.j['skins'] = [{'joints': [nm[x] for x in sk['joints']], 'inverseBindMatrices': w.acc(self.rd.acc(sk['inverseBindMatrices']), '<f4')}]
        cache, anims = {}, []

        def cp(a, mm=False):
            if a not in cache:
                cache[a] = w.acc(self.rd.acc(a), '<f4', minmax=mm)
            return cache[a]
        for a in j['animations']:
            sm = [{'input': cp(s['input'], True), 'output': cp(s['output']), 'interpolation': s.get('interpolation', 'LINEAR')} for s in a['samplers']]
            ch = [{'sampler': c['sampler'], 'target': {'node': nm[c['target']['node']], 'path': c['target']['path']}} for c in a['channels']]
            anims.append({'name': a['name'], 'samplers': sm, 'channels': ch})
        w.j['animations'] = anims
        w.j['scenes'], w.j['scene'] = [{'nodes': [nm[x] for x in j['scenes'][0]['nodes'] if x in nm]}], 0
        w.save(os.path.join(OUT, f'{self.g}.glb'))


# ------------------------------------------------------------------ textures

def load_rgb(name, size):
    return Image.open(os.path.join(SRC, name)).convert('RGB').resize((size, size), Image.LANCZOS)


def save(im, name, q=82):
    im.save(os.path.join(TEX, name + '.webp'), 'WEBP', quality=q, method=6)


def lin(x):
    x = np.asarray(x, float) / 255
    return np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)


def srgb8(x):
    x = np.clip(x, 0, 1)
    return np.uint8(np.round(255 * np.where(x <= .0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - .055)))


def skins():
    """Skin pictures are divided by their own average tone, so the player's skin colour multiplies them.
    `_l` is used for light tones and `_d` for deep tones: lips, palms and blood tone differ between the two."""
    for g in ('female', 'male'):
        for tag, src in (('l', 'caucasian'), ('d', 'african')):
            a = lin(load_rgb(f'skin_young_{src}_{g}_bare.jpg', 1024))
            chest = a[int(.2 * 1024):int(.36 * 1024), int(.2 * 1024):int(.44 * 1024)].reshape(-1, 3)
            cheek = a[int(.44 * 1024):int(.6 * 1024), int(.80 * 1024):int(.86 * 1024)].reshape(-1, 3)
            tone = (np.median(chest, 0) + np.median(cheek, 0)) / 2
            r = a / tone
            r = 1 + (r - 1) * (1.0 if tag == 'l' else .85)
            # stored at half range: 0.5 (linear) means "exactly the chosen skin tone"
            save(Image.fromarray(srgb8(np.clip(r * .5, 0, 1))), f'skin_{g[0]}_{tag}', 88)
    # pores: a small tiling height field turned into a normal map
    rng = np.random.default_rng(3)
    n = 256
    f = np.fft.fft2(rng.normal(0, 1, (n, n)))
    k = np.hypot(np.fft.fftfreq(n)[:, None], np.fft.fftfreq(n)[None])
    h = np.real(np.fft.ifft2(f * np.exp(-((k - .11) / .05) ** 2)))
    h = -np.abs(h / h.std()) ** .8
    nx, ny = np.roll(h, 1, 1) - np.roll(h, -1, 1), np.roll(h, 1, 0) - np.roll(h, -1, 0)
    N = np.stack([nx * .35, ny * .35, np.ones_like(h)], -1)
    N /= np.linalg.norm(N, axis=-1, keepdims=True)
    save(Image.fromarray(np.uint8(np.round(N * 127.5 + 127.5))), 'skin_pores', 80)


def eyes():
    src = {'brown': '#5a3a22', 'blue': '#2f6fd6', 'green': '#2f9e63', 'violet': '#8a4fd8', 'gold': '#d9a53a', 'red': '#c93a5a'}
    base = {'brown': 'brown', 'blue': 'blue', 'green': 'green', 'violet': 'ice', 'gold': 'brownlight', 'red': 'ice'}
    for k in src:
        im = Image.open(os.path.join(SRC, f'eyes_{base[k]}.png')).convert('RGB').resize((512, 512), Image.LANCZOS)
        a = np.asarray(im, float)
        if base[k] == 'ice':
            c = np.array([int(src[k][i:i + 2], 16) for i in (1, 3, 5)], float)
            sat = a.max(-1) - a.min(-1)
            y, x = np.mgrid[0:512, 0:512] / 512
            m = np.minimum(np.hypot(x - .705, y - .295), np.hypot(x - .295, y - .705))
            t = (1 - smoothstep(m, .108, .118))[..., None]
            lum = a.mean(-1, keepdims=True) / 150
            a = a * (1 - t) + np.clip(c * lum * 1.15, 0, 255) * t
        save(Image.fromarray(np.uint8(a)), 'eye_' + k, 88)


def grey(name, size, out, mean=.8, alpha=False, normal=None, white=None):
    im = Image.open(os.path.join(SRC, name)).convert('RGBA').resize((size, size), Image.LANCZOS)
    a = np.asarray(im, float)
    l = lin(a[..., :3]) @ [.3, .5, .2]
    vis = a[..., 3] > 128
    top = np.percentile(l[vis], 92)
    l = np.clip(l / max(top, 1e-4) * mean, 0, 1)
    if white is not None:
        l = white(l)
    rgb = np.repeat(srgb8(l)[..., None], 3, -1)
    if alpha:
        save(Image.fromarray(np.dstack([rgb, np.uint8(a[..., 3])])), out, 84)
    else:
        save(Image.fromarray(rgb), out, 80)
    if normal:
        save(load_rgb(normal, size), out + '_n', 82)


def clothes():
    grey('outfit_female_casualsuit01_dye.jpg', 1024, 'denim_f', .85, normal='outfit_female_casualsuit01_normal.jpg')
    grey('outfit_male_casualsuit04_dye.jpg', 1024, 'denim_m', .85, normal='outfit_male_casualsuit04_normal.jpg')
    grey('outfit_female_sportsuit01_dye.jpg', 1024, 'sport', .85, normal='outfit_female_sportsuit01_normal.jpg')
    grey('outfit_male_casualsuit06_dye.jpg', 1024, 'tee_m', .85, normal='outfit_male_casualsuit06_normal.jpg')
    grey('outfit_female_casualsuit02_dye.jpg', 1024, 'shorts', .85, normal='outfit_female_casualsuit02_normal.jpg')
    grey('outfit_female_elegantsuit01_dye.jpg', 1024, 'elegant', .85, normal='outfit_female_elegantsuit01_normal.jpg', white=lambda l: .55 + .45 * l)
    grey('outfit_male_casualsuit03_dye.jpg', 1024, 'shirt', .85, normal='outfit_male_casualsuit03_normal.jpg', white=lambda l: .55 + .45 * l)
    grey('outfit_male_casualsuit05_dye.jpg', 1024, 'jacket', .85, normal='outfit_male_casualsuit05_normal.jpg')
    grey('outfit_toigo_male_double-breasted_suit_dye.jpg', 1024, 'suit', .85, normal='outfit_toigo_male_double-breasted_suit_normal.jpg')
    for a, b in (('bodice_dress_with_lace_ruffle_skirt', 'dress_lace'), ('strapless_ruffle_top_dress', 'dress_ruffle')):
        grey(f'outfit_toigo_{a}_dye.png', 1024, b, .9, alpha=True, white=lambda l: .45 + .55 * l)
    # the tee uses the plain panels of the sports top, which share its layout: no logo on the chest
    t, s = (Image.open(os.path.join(TEX, f + '.webp')).convert('RGB') for f in ('denim_f', 'sport'))
    t.paste(s.crop((0, 0, 1024, 460)), (0, 0))
    t.save(os.path.join(TEX, 'denim_f.webp'), 'WEBP', quality=80, method=6)
    # sneakers: keep the shading, lose the colour, lift the darks; leather: neutral so it can be dyed
    grey('outfit_shoes05.jpg', 512, 'sneaker', .95, white=lambda l: .3 + .7 * l ** .7)
    grey('outfit_shoes01.jpg', 512, 'leather', .8, normal='outfit_shoes01_normal.jpg', white=lambda l: .25 + .75 * l)


HAIR = {'HairLong': 'culturalibre_hair_01', 'HairBob': 'toigo_blunt_bob', 'HairPixie': 'short03', 'HairBraids': 'elvs_double_mh_braid', 'HairPony': 'ponytail01',
        'HairBun': 'rehmanpolanski_hair_bun_brown', 'HairShort1': 'short01', 'HairShort2': 'short02', 'HairShort4': 'short04', 'HairSwept': 'culturalibre_hair_02',
        'HairCurled': 'toigo_curled_under_bob'}


def hair_tex():
    for k, v in HAIR.items():
        grey(f'hair_{v}_dye.png', 512 if k in ('HairPixie', 'HairShort4', 'HairBun') else 1024, k.lower(), .8, alpha=True)
    hairgen.lock_texture(os.path.join(TEX, 'locks.webp'))
    for a, b in (('eyebrows_eyebrow001', 'brows_f'), ('eyebrows_eyebrow009', 'brows_m'), ('eyelashes_eyelashes02', 'lashes_f'), ('eyelashes_eyelashes01', 'lashes_m')):
        im = Image.open(os.path.join(SRC, a + '.png')).convert('RGBA').resize((256, 256), Image.LANCZOS)
        al = np.asarray(im)[..., 3]
        save(Image.fromarray(np.dstack([np.full(al.shape + (3,), 215, np.uint8), al])), b, 80)


def one(g):
    c = Character(Base(), g)
    rep = c.build(None)
    print(g, os.path.getsize(os.path.join(OUT, f'{g}.glb')), rep)
    return {'gender': g, 'maskBits': c.mask_names, 'garments': sorted(k for k in rep if k.split('_')[0] in ('top', 'bottom', 'outer', 'dress', 'shoes')),
            'hair': sorted({'_'.join(k.split('_')[:2]) for k in rep if k.startswith('hair_')}), 'bodyKeys': list(c.body_keys), 'faceKeys': list(c.face_keys)}


def main():
    os.makedirs(TEX, exist_ok=True)
    jobs = {'skin': skins, 'eyes': eyes, 'clothes': clothes, 'hair': hair_tex}
    want = sys.argv[1:] or [*jobs, 'mesh']
    with Pool() as pool:
        todo = [pool.apply_async(jobs[w]) for w in want if w in jobs]
        if 'mesh' in want:
            path = os.path.join(OUT, 'characters.json')
            old = json.load(open(path))
            man = {g: {**r, 'animations': old[g]['animations'], 'clips': old[g]['clips']} for g, r in zip(('female', 'male'), pool.map(one, ('female', 'male')))}
            json.dump(man, open(path, 'w'), indent=1)
        for t in todo:
            t.get()
    print('textures', sum(os.path.getsize(os.path.join(TEX, f)) for f in os.listdir(TEX)))


if __name__ == '__main__':
    main()
