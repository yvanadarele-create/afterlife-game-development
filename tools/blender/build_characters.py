"""AFTERLIFE character builder (run headless with the `bpy` module).

  MH_DATA=<makehuman data> OUT_DIR=<dir> python build_characters.py [female|male|all] [--render]

Builds stylized, rigged, animated human characters from CC0 MakeHuman assets and
exports one GLB per body (female.glb, male.glb). Each GLB holds:
  body (skin + lips), eyes, brows, lashes, hair_* variants, garments (top_*, bottom_*,
  shoes_*, outer_*), morph targets for body/face shape and expressions, and the
  animations Idle, Walk, Run, Wave, Talk.
Everything here is original work layered on CC0 data; no AGPL animation is used.
"""
import math
import os
import sys

import bpy  # noqa: I001  (bpy must load before bmesh/mathutils)
import bmesh
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mh  # noqa: E402

OUT = os.environ.get('OUT_DIR', '/tmp/afterlife_chars')
os.makedirs(OUT, exist_ok=True)

M = 'macrodetails'
SPECS = {
    'female': {
        'base': [
            (f'{M}/universal-female-young-averagemuscle-averageweight', 1),
            (f'{M}/african-female-young', 1 / 3), (f'{M}/asian-female-young', 1 / 3), (f'{M}/caucasian-female-young', 1 / 3),
            (f'{M}/proportions/female-young-averagemuscle-averageweight-idealproportions', 1),
            (f'{M}/height/female-young-averagemuscle-averageweight-maxheight', .15),
            ('breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness', .25),
            # stylization: open, expressive face; delicate features
            ('eyes/l-eye-scale-incr', .55), ('eyes/r-eye-scale-incr', .55),
            ('nose/nose-scale-horiz-decr', .35), ('nose/nose-scale-vert-decr', .2), ('nose/nose-point-width-decr', .4),
            ('nose/nose-point-up', .25), ('chin/chin-width-decr', .3), ('chin/chin-prominent-decr', .15),
            ('cheek/l-cheek-bones-incr', .3), ('cheek/r-cheek-bones-incr', .3),
            ('mouth/mouth-lowerlip-volume-incr', .35), ('mouth/mouth-cupidsbow-incr', .4), ('mouth/mouth-scale-horiz-decr', .1),
            ('neck/neck-scale-horiz-decr', .25), ('neck/neck-scale-depth-decr', .2),
            ('hip/hip-scale-horiz-incr', .15), ('hip/hip-waist-up', .1), ('stomach/stomach-tone-incr', .5),
            ('eyebrows/eyebrows-trans-up', .2), ('head/head-scale-vert-incr', .05), ('head/head-oval', .3),
        ],
        'body_keys': {
            'Slim': [(f'{M}/universal-female-young-averagemuscle-minweight', .55), (f'{M}/universal-female-young-averagemuscle-averageweight', -.55)],
            'Athletic': [(f'{M}/universal-female-young-maxmuscle-averageweight', .55), (f'{M}/universal-female-young-averagemuscle-averageweight', -.55)],
            'Curvy': [(f'{M}/universal-female-young-averagemuscle-maxweight', .35), (f'{M}/universal-female-young-averagemuscle-averageweight', -.35),
                      ('breast/female-young-averagemuscle-averageweight-maxcup-averagefirmness', .3), ('hip/hip-scale-horiz-incr', .35),
                      ('buttocks/buttocks-volume-incr', .5), ('stomach/stomach-tone-incr', .3)],
            'Plus': [(f'{M}/universal-female-young-averagemuscle-maxweight', .7), (f'{M}/universal-female-young-averagemuscle-averageweight', -.7),
                     ('stomach/stomach-tone-incr', -.3)],
        },
    },
    'male': {
        'base': [
            (f'{M}/universal-male-young-averagemuscle-averageweight', 1),
            (f'{M}/african-male-young', 1 / 3), (f'{M}/asian-male-young', 1 / 3), (f'{M}/caucasian-male-young', 1 / 3),
            (f'{M}/proportions/male-young-averagemuscle-averageweight-idealproportions', 1),
            (f'{M}/height/male-young-averagemuscle-averageweight-maxheight', .2),
            ('eyes/l-eye-scale-incr', .4), ('eyes/r-eye-scale-incr', .4),
            ('nose/nose-scale-horiz-decr', .2), ('nose/nose-point-width-decr', .25),
            ('torso/torso-vshape-incr', .45), ('torso/torso-muscle-pectoral-incr', .2), ('stomach/stomach-tone-incr', .6),
            ('chin/chin-width-incr', .1), ('chin/chin-prominent-incr', .15), ('cheek/l-cheek-bones-incr', .25), ('cheek/r-cheek-bones-incr', .25),
            ('head/head-oval', .2),
        ],
        'body_keys': {
            'Slim': [(f'{M}/universal-male-young-averagemuscle-minweight', .5), (f'{M}/universal-male-young-averagemuscle-averageweight', -.5)],
            'Athletic': [(f'{M}/universal-male-young-maxmuscle-averageweight', .6), (f'{M}/universal-male-young-averagemuscle-averageweight', -.6)],
            'Broad': [(f'{M}/universal-male-young-maxmuscle-maxweight', .45), (f'{M}/universal-male-young-averagemuscle-averageweight', -.45), ('torso/torso-vshape-incr', .3)],
            'Plus': [(f'{M}/universal-male-young-averagemuscle-maxweight', .7), (f'{M}/universal-male-young-averagemuscle-averageweight', -.7),
                     ('stomach/stomach-tone-incr', -.4)],
        },
    },
}
FACE_KEYS = {
    'FaceSoft': [('head/head-round', .5), ('chin/chin-width-decr', .25), ('cheek/l-cheek-volume-incr', .4), ('cheek/r-cheek-volume-incr', .4)],
    'FaceSharp': [('head/head-invertedtriangular', .5), ('cheek/l-cheek-bones-incr', .45), ('cheek/r-cheek-bones-incr', .45), ('chin/chin-prominent-incr', .25)],
    'NoseSmall': [('nose/nose-scale-horiz-decr', .4), ('nose/nose-scale-vert-decr', .3), ('nose/nose-scale-depth-decr', .3)],
    'LipsFull': [('mouth/mouth-lowerlip-volume-incr', .6), ('mouth/mouth-cupidsbow-incr', .4), ('mouth/mouth-scale-vert-incr', .3)],
    'EarsPointed': [('ears/l-ear-shape-pointed', 1), ('ears/r-ear-shape-pointed', 1), ('ears/l-ear-scale-vert-incr', .5), ('ears/r-ear-scale-vert-incr', .5)],
    'Blink': [('expression/units/caucasian/eye-left-closure', 1), ('expression/units/caucasian/eye-right-closure', 1)],
    'Smile': [('expression/units/caucasian/mouth-corner-puller', .8), ('expression/units/caucasian/mouth-elevation', .15)],
}


def stylize_body(B):
    """Stylized characters keep silhouettes, not anatomy: smooth the nipple area and the
    toes so skin and the clothes built from it read clean."""
    V = B.V
    nb = {}
    for vs, _, _ in B.faces:
        for k, a in enumerate(vs):
            b = vs[(k + 1) % len(vs)]
            nb.setdefault(a, set()).add(b)
            nb.setdefault(b, set()).add(a)
    sel = {}
    for side in ('L', 'R'):
        br = [i for i, w in B.weights.get(f'breast.{side}', []) if w > .3 and i in nb]
        if br:
            tip = min(br, key=lambda i: V[i].y)  # most forward point
            for i in br:
                d = (V[i] - V[tip]).length
                if d < .035:
                    sel[i] = 1 - d / .035
    for side in ('L', 'R'):
        for i, w in B.weights.get(f'foot.{side}', []):
            if i in nb and V[i].y < B.head(f'foot.{side}').y - .06:
                sel[i] = .8
    for _ in range(12):
        nv = {}
        for i, f in sel.items():
            avg = sum((V[j] for j in nb[i]), Vector()) / len(nb[i])
            nv[i] = V[i].lerp(avg, .5 * f)
        for i, p in nv.items():
            V[i] = p


FACE_BONE_PREFIX = ('levator', 'oculi', 'orbicularis', 'oris', 'risorius', 'special', 'temporalis', 'tongue', 'jaw', 'toe')


def prune_skeleton(sk, weights):
    """Drops facial/tongue/toe bones (faces animate with morphs) and merges their weights
    into the nearest kept ancestor. 163 bones -> ~70, which is friendlier to web GPUs."""
    bones = sk['bones']
    keep = {n for n in bones if not n.startswith(FACE_BONE_PREFIX)}

    def kept(n):
        while n and n not in keep:
            n = bones[n]['parent']
        return n
    for n in list(weights):
        if n not in keep:
            k = kept(n)
            acc = dict(weights.get(k, []) and [(i, w) for i, w in weights[k]])
            for i, w in weights.pop(n):
                acc[i] = acc.get(i, 0) + w
            weights[k] = [[i, w] for i, w in acc.items()]
    for n in list(bones):
        if n in keep:
            bones[n]['parent'] = kept(bones[n]['parent'])
        else:
            del bones[n]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


class Body:
    """Holds the fitted MakeHuman body for one gender and everything derived from it."""

    def __init__(self, gender):
        self.gender = gender
        spec = SPECS[gender]
        verts, self.uvs, faces = mh.load_obj()
        mh.apply(verts, mh.combine(spec['base']))
        self.sk, self.weights = mh.load_skeleton()
        prune_skeleton(self.sk, self.weights)
        # ground the feet at z=0
        body_idx = sorted({i for vs, _, g in faces if g == 'body' for i in vs})
        floor = min(verts[i].z for i in body_idx)
        for i in range(len(verts)):
            verts[i] = verts[i] - Vector((0, 0, floor))
        self.V = verts
        self.all_faces = faces
        self.faces = [f for f in faces if f[2] == 'body']
        self.groups = {}
        for f in faces:
            self.groups.setdefault(f[2], []).append(f)
        self.keys = {k: mh.combine(s) for k, s in list(spec['body_keys'].items()) + list(FACE_KEYS.items())}
        self.J = {name: mh.joint_pos(verts, self.sk, name) for name in self.sk['joints']}
        # dominant bone per base vertex
        self.dom = {}
        best = {}
        for bone, lst in self.weights.items():
            for vi, w in lst:
                if w > best.get(vi, 0):
                    best[vi] = w
                    self.dom[vi] = bone
        stylize_body(self)

    def head(self, bone):
        return self.J[self.sk['bones'][bone]['head']]

    def tail(self, bone):
        return self.J[self.sk['bones'][bone]['tail']]


def make_armature(B):
    arm_data = bpy.data.armatures.new('Rig')
    arm = bpy.data.objects.new('Rig', arm_data)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for name, b in B.sk['bones'].items():
        e = arm_data.edit_bones.new(name)
        e.head = B.J[b['head']]
        e.tail = B.J[b['tail']]
        if (e.tail - e.head).length < 1e-4:
            e.tail = e.head + Vector((0, 0, .01))
        pl = B.sk['planes'].get(b.get('rotation_plane') or '', None)
        if pl:
            p1, p2, p3 = (B.J[n] for n in pl)
            n = (p2 - p1).cross(p3 - p2)
            if n.length > 1e-6:
                e.align_roll(n.normalized())
        eb[name] = e
    for name, b in B.sk['bones'].items():
        if b['parent']:
            eb[name].parent = eb[b['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')
    return arm


def build_mesh(name, B, face_sel, offset=0.0, keymap=True, weights=True, mat_split=None, faces=None, keys=None):
    """Creates a skinned mesh from a subset of body faces, pushed `offset` metres along normals.
    mat_split(face)->slot index lets one mesh carry several materials."""
    faces = [f for f in (faces if faces is not None else B.faces) if face_sel(f)]
    used = sorted({i for vs, _, _ in faces for i in vs})
    remap = {old: new for new, old in enumerate(used)}
    me = bpy.data.meshes.new(name)
    me.from_pydata([B.V[i] for i in used], [], [[remap[i] for i in vs] for vs, _, _ in faces])
    me.update()
    uv = me.uv_layers.new(name='UV')
    li = 0
    for fi, (vs, ts, _) in enumerate(faces):
        for t in ts:
            uv.data[li].uv = B.uvs[t] if t >= 0 else (0, 0)
            li += 1
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if mat_split:
        me.polygons.foreach_set('material_index', [mat_split(f) for f in faces])
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    normals = [Vector(v.normal) for v in me.vertices]
    if offset:
        for v, n in zip(me.vertices, normals):
            v.co = v.co + n * offset
    if keymap:
        obj.shape_key_add(name='Basis', from_mix=False)
        for k, offs in B.keys.items():
            if keys is not None and k not in keys:
                continue
            sk = obj.shape_key_add(name=k, from_mix=False)
            sk.value = 0.0  # bpy 5 defaults new keys to 1.0
            for old, new in remap.items():
                o = offs.get(old)
                if o is not None:
                    sk.data[new].co = sk.data[new].co + o
    if weights:
        for bone, lst in B.weights.items():
            vg = None
            for vi, w in lst:
                if vi in remap:
                    vg = vg or obj.vertex_groups.new(name=bone)
                    vg.add([remap[vi]], w, 'REPLACE')
    return obj, remap


def bind(obj, arm):
    obj.parent = arm
    mod = obj.modifiers.new('Armature', 'ARMATURE')
    mod.object = arm


def mat(name, color, rough=.5, metal=0.0, emit=None, emit_strength=0.0, alpha=1.0, image=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if emit:
        bsdf.inputs['Emission Color'].default_value = (*emit, 1)
        bsdf.inputs['Emission Strength'].default_value = emit_strength
    if image is not None:
        tex = m.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = image
        mix = m.node_tree.nodes.new('ShaderNodeMix')
        mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1
        mix.inputs[6].default_value = (*color, 1)
        m.node_tree.links.new(tex.outputs['Color'], mix.inputs[7])
        m.node_tree.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
        if alpha < 1:
            m.node_tree.links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
    if alpha < 1:
        m.blend_method = 'BLEND' if hasattr(m, 'blend_method') else None
    return m


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)


def target_mask(names, thresh=0.0008):
    s = set()
    for n in names:
        for i, o in mh.target(n).items():
            if o.length > thresh:
                s.add(i)
    return s


def norm_mask(names, lo=.15, hi=.6):
    """Smooth 0..1 weight per base vertex from how far the named targets move it."""
    mag = {}
    for n in names:
        for i, o in mh.target(n).items():
            mag[i] = max(mag.get(i, 0), o.length)
    if not mag:
        return {}
    top = max(mag.values())
    out = {}
    for i, m in mag.items():
        t = min(1, max(0, (m / top - lo) / (hi - lo)))
        out[i] = t * t * (3 - 2 * t)
    return out


def build_body(B, arm):
    """Skin mesh. A COLOR_0 tint (multiplied with the skin colour in the engine) carries
    lips, a soft blush and eyelid shading, so one skin tone slider recolours everything."""
    lips = norm_mask(['mouth/mouth-lowerlip-volume-incr', 'mouth/mouth-upperlip-volume-incr'], .12, .45)
    blush = norm_mask(['cheek/l-cheek-volume-incr', 'cheek/r-cheek-volume-incr'], .1, .9)
    lids = norm_mask(['expression/units/caucasian/eye-left-closure', 'expression/units/caucasian/eye-right-closure'], .05, .5)
    body, remap = build_mesh('Body', B, lambda f: True)
    ca = body.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for old, new in remap.items():
        c = Vector((1, 1, 1))
        c = c.lerp(Vector((.98, .86, .86)), blush.get(old, 0) * .55)
        c = c.lerp(Vector((.86, .78, .84)), lids.get(old, 0) * .6)
        c = c.lerp(Vector((.80, .50, .52)), lips.get(old, 0))
        ca.data[new].color = (*c, 1)
    m = mat('Skin', srgb('#e2b394'), rough=.55)
    nt = m.node_tree
    attr = nt.nodes.new('ShaderNodeVertexColor')
    attr.layer_name = 'Col'
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1
    mix.inputs[6].default_value = (*srgb('#e2b394'), 1)
    nt.links.new(attr.outputs['Color'], mix.inputs[7])
    nt.links.new(mix.outputs[2], nt.nodes['Principled BSDF'].inputs['Base Color'])
    body.data.materials.append(m)
    bind(body, arm)
    B.body_remap = remap
    return body


# ---------------------------------------------------------------- generic synthetic meshes

def make_obj(name, verts, faces, arm, weights, uvs=None, material=None, smooth=True):
    """weights: list (per vertex) of {bone: w}. uvs: per-vertex (u, v) list."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([Vector(v) for v in verts], [], faces)
    me.update()
    if uvs:
        uv = me.uv_layers.new(name='UV')
        for poly in me.polygons:
            for li in poly.loop_indices:
                uv.data[li].uv = uvs[me.loops[li].vertex_index]
    me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons))
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    groups = {}
    for vi, wd in enumerate(weights):
        for b, w in wd.items():
            if w <= 0:
                continue
            g = groups.get(b) or obj.vertex_groups.new(name=b)
            groups[b] = g
            g.add([vi], w, 'REPLACE')
    if material:
        me.materials.append(material)
    bind(obj, arm)
    return obj


def image(name, size, fn):
    """fn(u, v) -> (r, g, b, a) in 0..1. Builds a packed Blender image."""
    w, h = size
    img = bpy.data.images.new(name, w, h, alpha=True)
    px = [0.0] * (w * h * 4)
    for y in range(h):
        for x in range(w):
            r, g, b, a = fn((x + .5) / w, (y + .5) / h)
            k = (y * w + x) * 4
            px[k:k + 4] = (r, g, b, a)
    img.pixels = px
    img.pack()
    return img


def hash1(n):
    n = (n << 13) ^ n
    return 1.0 - ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 1073741824.0


def vnoise(x, seed=0):
    i = math.floor(x)
    f = x - i
    a, b = hash1(i * 57 + seed * 131), hash1((i + 1) * 57 + seed * 131)
    f = f * f * (3 - 2 * f)
    return a + (b - a) * f


# ---------------------------------------------------------------- eyes, brows, lashes, teeth

IRIS_CONE = math.radians(38)


def iris_texture():
    def fn(u, v):
        dx, dy = u - .5, v - .5
        r = math.hypot(dx, dy) * 2
        a = math.atan2(dy, dx)
        if r > 1:
            return (.25, .25, .25, 1)
        streak = .5 + .5 * vnoise(a * 9, 3) * .6 + .2 * vnoise(a * 23, 7)
        base = .45 + .45 * (r - .3) / .7 * .6 + .25 * streak
        if r < .62:
            base += .18 * (1 - r / .62)  # light inner ring
        if r > .82:
            base *= 1 - (r - .82) / .18 * .7  # limbal ring
        if r < .34:
            base = .03  # pupil
        return (min(1, base),) * 3 + (1,)
    return image('Iris', (128, 128), fn)


def build_eyes(B, arm, iris_img):
    objs = []
    sclera = mat('Sclera', srgb('#f4efee'), rough=.25)
    iris = mat('Iris', srgb('#6a3d22'), rough=.12, image=iris_img)
    B.eye = {}
    for side, bone in (('l', 'eye.L'), ('r', 'eye.R')):
        idx = {i for f in B.groups[f'helper-{side}-eye'] for i in f[0]}
        c = sum((B.V[i] for i in idx), Vector()) / len(idx)
        r = sum((B.V[i] - c).length for i in idx) / len(idx)
        B.eye[side] = (c, r)
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=20, radius=r)
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(90), 3, 'X'))
        verts = [tuple(c + v.co) for v in bm.verts]
        faces = [[v.index for v in f.verts] for f in bm.faces]
        bm.free()
        fwd = Vector((0, -1, 0))
        ri = r * math.sin(IRIS_CONE)
        uvs = [(.5 + (v[0] - c.x) / (2 * ri), .5 + (v[2] - c.z) / (2 * ri)) for v in verts]
        o = make_obj(f'Eye_{side.upper()}', verts, faces, arm, [{bone: 1}] * len(verts), uvs)
        o.data.materials.append(sclera)
        o.data.materials.append(iris)
        cosc = math.cos(IRIS_CONE + .02)
        mi = []
        for poly in o.data.polygons:
            cen = Vector(poly.center) - c
            mi.append(1 if cen.normalized().dot(fwd) > cosc else 0)
        o.data.polygons.foreach_set('material_index', mi)
        objs.append(o)
    return objs


def head_weights():
    return {'head': 1}


def body_bvh(obj):
    dg = bpy.context.evaluated_depsgraph_get()
    return BVHTree.FromObject(obj, dg)


def build_brows(B, arm, bvh, thick=1.0):
    m = mat('Brows', srgb('#3a2418'), rough=.8)
    verts, faces, uvs = [], [], []
    for side, sgn in (('l', 1), ('r', -1)):
        c, r = B.eye[side]
        n = 14
        base = len(verts)
        for k in range(n + 1):
            s = k / n
            x = c.x + sgn * (-0.95 * r + s * 2.55 * r)
            z = c.z + 1.62 * r + .38 * r * math.sin(math.pi * min(1, s / .78) * .5) - (max(0, s - .78) / .22) ** 2 * .55 * r
            w = (.36 - .22 * s) * r * thick
            for dz, vv in ((w * .5, 1), (-w * .5, 0)):
                o = Vector((x, c.y - .2, z + dz))
                hit = bvh.ray_cast(o, Vector((0, 1, 0)))
                if hit[0] is None:
                    p = Vector((x, c.y - r, z + dz))
                    nrm = Vector((0, -1, 0))
                else:
                    p, nrm = hit[0], hit[1]
                verts.append(tuple(p + nrm * .0012))
                uvs.append((s, vv))
        for k in range(n):
            a = base + k * 2
            q = [a, a + 2, a + 3, a + 1]
            faces.append(q if sgn > 0 else q[::-1])
    return make_obj('Brows', verts, faces, arm, [head_weights()] * len(verts), uvs, m)


def build_helper(B, arm, name, groups, material, keys=()):
    faces = [f for g in groups for f in B.groups.get(g, [])]
    obj, _ = build_mesh(name, B, lambda f: True, faces=faces, keys=list(keys))
    obj.data.materials.append(material)
    bind(obj, arm)
    return obj


# ---------------------------------------------------------------- hair

def head_frame(B):
    """Cranium centre and size estimated from the eyes."""
    (cl, r), (cr, _) = B.eye['l'], B.eye['r']
    e = (cl + cr) / 2
    C = Vector((0, e.y + 8.2 * r, e.z + 2.2 * r))
    return C, r


def sph(v, C):
    d = v - C
    L = d.length or 1
    return math.atan2(d.x, -d.y), math.asin(max(-1, min(1, d.z / L))), d / L


def hairline_fn(B, front=.058, nape=-.085, temple=.03):
    """Scalp test in head space: high on the forehead, dropping to the nape; ears excluded."""
    (cl, r), (cr, _) = B.eye['l'], B.eye['r']
    E = (cl + cr) / 2
    half = max(B.V[i].x for i, w in B.weights['head'] if w > .5)

    def inside(v):
        dy = v.y - E.y
        t = max(0, min(1, (dy - .02) / .09))
        line = front + (nape - front) * t * t * (3 - 2 * t)
        if abs(v.x) > half * .62 and dy < .07:  # temples
            line = max(line, E.z - E.z + temple) if dy < .03 else line
        ear = abs(v.x) > half * .74 and -.07 < v.z - E.z < .045 and -.01 < dy < .095
        return v.z - E.z > line and not ear
    return inside, E


def build_hair_cap(B, arm, name, offset_fn, material, front=.058, nape=-.085, keys=('FaceSoft', 'FaceSharp')):
    """Hair cap from the scalp, pushed out along normals by offset_fn(height 0..1, back 0..1)."""
    inside, E = hairline_fn(B, front, nape)
    hw = {}
    for b in ('head', 'neck03', 'neck02'):
        for i, w in B.weights.get(b, []):
            hw[i] = hw.get(i, 0) + w
    ok = {i for i, w in hw.items() if w >= .5 and inside(B.V[i])}
    obj, remap = build_mesh(name, B, lambda f: sum(i in ok for i in f[0]) >= 3, keys=list(keys))
    me = obj.data
    ztop = max(v.co.z for v in me.vertices)
    zlo = E.z + nape
    deltas = []
    for v in me.vertices:
        h = max(0, min(1, (v.co.z - zlo) / (ztop - zlo)))
        back = max(0, min(1, (v.co.y - E.y) / .12))
        deltas.append(Vector(v.normal) * offset_fn(h, back))
    for v, d in zip(me.vertices, deltas):
        v.co = v.co + d
    if me.shape_keys:
        for kb in me.shape_keys.key_blocks:
            for k, d in enumerate(deltas):
                kb.data[k].co = kb.data[k].co + d
    uv = me.uv_layers[0]
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv.data[li].uv = ((math.atan2(co.x, -(co.y - E.y - .06)) / math.pi + 1) * 4, (co.z - zlo) * 6)
    smooth_boundary(obj, 10)
    me.materials.append(material)
    bind(obj, arm)
    return obj


def push_out(p, bvh, clear):
    for _ in range(3):
        hit = bvh.find_nearest(p)
        if hit[0] is None:
            return p
        q, n, _, dist = hit
        inside = (p - q).dot(n) < 0
        if inside or dist < clear:
            p = q + n * clear
        else:
            break
    return p


def hair_weights(z, B):
    """Head on top, upper chest at the tips: long hair follows the head but rests on the back."""
    zn = B.head('neck01').z
    t = max(0, min(1, (zn + .03 - z) / .12))
    return {'head': 1 - t, 'spine01': t} if t > 0 else {'head': 1}


def build_curtain(B, arm, bvh, name, az0, az1, length, material, flare=.02, curl=0.0, cols=34, rows=16, el_top=.30):
    """A sheet of hair falling from the scalp: columns around the head (azimuth, 0 = front),
    rows downward; pushed out of the body so it rests on shoulders and back."""
    C, r = head_frame(B)
    verts, uvs, weights = [], [], []
    for j in range(rows + 1):
        t = j / rows
        for i in range(cols + 1):
            az = az0 + (az1 - az0) * i / cols
            Lc = length * (.72 + .28 * (.5 - .5 * math.cos(az)) ** 2)  # U-shaped ends: longest at the back
            d = Vector((math.sin(az) * math.cos(el_top), -math.cos(az) * math.cos(el_top), math.sin(el_top)))
            hit = bvh.ray_cast(C + d * .3, -d)
            top = (hit[0] + hit[1] * .02) if hit[0] else C + d * 10 * r
            horiz = Vector((d.x, d.y, 0)).normalized()
            hug = .30 * min(1, t * Lc / .12)
            p = top + Vector((0, 0, -t * Lc)) + horiz * (flare * t) - horiz * curl * max(0, t - .75) * 4
            p.x, p.y = p.x + (C.x - p.x) * hug * .5, p.y + (C.y - p.y) * hug * .35
            p = push_out(p, bvh, .014)
            verts.append(p)
            uvs.append((i / cols * 5, 1 - t))
    for _ in range(4):  # relax then re-clear
        nv = list(verts)
        for j in range(1, rows + 1):
            for i in range(1, cols):
                k = j * (cols + 1) + i
                avg = (verts[k - 1] + verts[k + 1]) / 2
                nv[k] = push_out(verts[k].lerp(avg, .5), bvh, .014)
        verts = nv
    for p in verts:
        weights.append(hair_weights(p.z, B))
    faces = []
    for j in range(rows):
        for i in range(cols):
            a = j * (cols + 1) + i
            faces.append([a, a + 1, a + cols + 2, a + cols + 1])
    return make_obj(name, [tuple(v) for v in verts], faces, arm, weights, uvs, material)


def build_tube(B, arm, bvh, name, path, radii, material, sides=12, weights_fn=None):
    verts, uvs, weights, faces = [], [], [], []
    n = len(path)
    for j, (p, rad) in enumerate(zip(path, radii)):
        t = (path[min(n - 1, j + 1)] - path[max(0, j - 1)]).normalized()
        a = t.orthogonal().normalized()
        b = t.cross(a)
        for i in range(sides):
            ang = 2 * math.pi * i / sides
            q = p + (a * math.cos(ang) + b * math.sin(ang)) * rad
            verts.append(push_out(q, bvh, .01))
            uvs.append((i / sides * 2, j / (n - 1)))
            weights.append((weights_fn or (lambda z: {'head': 1}))(q.z))
    for j in range(n - 1):
        for i in range(sides):
            a, b2 = j * sides + i, j * sides + (i + 1) % sides
            faces.append([a, b2, b2 + sides, a + sides])
    return make_obj(name, [tuple(v) for v in verts], faces, arm, weights, uvs, material)


def build_sphere(name, centre, radius, scale, arm, material, bone='head'):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=12, radius=radius)
    verts = [tuple(centre + Vector((v.co.x * scale[0], v.co.y * scale[1], v.co.z * scale[2]))) for v in bm.verts]
    faces = [[v.index for v in f.verts] for f in bm.faces]
    uvs = [((math.atan2(v.co.y, v.co.x) / math.pi + 1) * 2, v.co.z / radius * .5 + .5) for v in bm.verts]
    bm.free()
    return make_obj(name, verts, faces, arm, [{bone: 1}] * len(verts), uvs, material)


def hair_texture():
    def fn(u, v):
        x = u * 64
        s = .55 + .25 * vnoise(x * 1.0, 1) + .15 * vnoise(x * 3.1, 2) + .08 * vnoise(x * 9.3 + v * 3, 5)
        s *= .82 + .18 * v  # slightly darker toward the tips' underside
        return (min(1, s),) * 3 + (1,)
    return image('HairStrands', (128, 64), fn)


def build_hairstyles(B, arm, bvh, gender, hair_img):
    """Returns {style id: [objects]}. Every style shares one tintable material."""
    hm = mat('Hair', srgb('#3b2416'), rough=.45, image=hair_img)
    deg = math.radians
    out = {}

    def vol(base, top):
        return lambda h, back: base + top * h ** 1.5

    if gender == 'female':
        cap = lambda n, extra=.0: build_hair_cap(B, arm, n, vol(.006 + extra, .018), hm)  # noqa: E731
        out['hair_long'] = [cap('hair_long_cap'),
                            build_curtain(B, arm, bvh, 'hair_long_fall', deg(62), deg(298), .40, hm, flare=.03)]
        out['hair_bob'] = [cap('hair_bob_cap', .004),
                           build_curtain(B, arm, bvh, 'hair_bob_fall', deg(58), deg(302), .13, hm, flare=.025, curl=.012, rows=8)]
        hv = [B.V[i] for i, w in B.weights['head'] if w > .5]
        E = (B.eye['l'][0] + B.eye['r'][0]) / 2
        back = max((v for v in hv if abs(v.x) < .025 and abs(v.z - E.z - .035) < .025), key=lambda v: v.y)
        crown = max(hv, key=lambda v: v.z)
        back = back + Vector((0, .012, 0))
        path = [back + Vector((0, .035 * math.sin(t * 2.2), -.34 * t * t - .05 * t)) for t in [k / 9 for k in range(10)]]
        out['hair_pony'] = [cap('hair_pony_cap', -.002),
                            build_tube(B, arm, bvh, 'hair_pony_tail', path, [.022 + .018 * math.sin(min(1, k / 9 * 2.5) * math.pi / 2) - .034 * (k / 9) ** 1.6 for k in range(10)], hm,
                                       weights_fn=lambda z: hair_weights(z, B))]
        top = crown + Vector((0, .015, -.012))
        out['hair_buns'] = [cap('hair_buns_cap', -.002),
                            build_sphere('hair_buns_l', top + Vector((.058, 0, -.006)), .04, (1, 1, .92), arm, hm),
                            build_sphere('hair_buns_r', top + Vector((-.058, 0, -.006)), .04, (1, 1, .92), arm, hm)]
        # big natural curls: a rounded volume with a curly surface
        out['hair_curly'] = [build_hair_cap(B, arm, 'hair_curly_cap',
                                            lambda h, b: .022 + .05 * h ** .9 + .016 * b * (1 - h) + .007 * vnoise(h * 46, 7), hm,
                                            front=.056, nape=-.07)]
        out['hair_pixie'] = [build_hair_cap(B, arm, 'hair_pixie_cap', lambda h, b: .006 + .024 * h ** 1.3 + .003 * vnoise(h * 34, 2), hm,
                                            front=.06, nape=-.06)]
        out['hair_wavy'] = [cap('hair_wavy_cap', .003),
                            build_curtain(B, arm, bvh, 'hair_wavy_fall', deg(60), deg(300), .30, hm, flare=.055, curl=.02, rows=14)]
        braids = []
        for sx in (1, -1):
            b0 = back + Vector((.045 * sx, -.004, -.03))
            bp = [b0 + Vector((.012 * sx * t, .03 * math.sin(t * 1.6), -.40 * t)) for t in [k / 11 for k in range(12)]]
            braids.append(build_tube(B, arm, bvh, f'hair_braids_{"l" if sx > 0 else "r"}', bp,
                                     [.019 * (1 - .45 * (k / 11)) * (1 + .18 * math.sin(k * 2.4)) for k in range(12)], hm, sides=10,
                                     weights_fn=lambda z: hair_weights(z, B)))
        out['hair_braids'] = [cap('hair_braids_cap', -.003)] + braids
    else:
        out['hair_short'] = [build_hair_cap(B, arm, 'hair_short_cap', lambda h, b: .007 + .034 * h ** 1.6 * (1 - .4 * b), hm,
                                            front=.064, nape=-.06)]
        out['hair_textured'] = [build_hair_cap(B, arm, 'hair_textured_cap', lambda h, b: .008 + .018 * h ** 1.5 + .004 * vnoise(h * 30, 4), hm,
                                               front=.062, nape=-.065)]
        out['hair_buzz'] = [build_hair_cap(B, arm, 'hair_buzz_cap', lambda h, b: .0025, hm, front=.066, nape=-.06)]
        out['hair_medium'] = [build_hair_cap(B, arm, 'hair_medium_cap', vol(.008, .016), hm),
                              build_curtain(B, arm, bvh, 'hair_medium_fall', deg(64), deg(296), .10, hm, flare=.02, rows=7)]
        out['hair_afro'] = [build_hair_cap(B, arm, 'hair_afro_cap', lambda h, b: .03 + .045 * h ** .8 + .006 * vnoise(h * 50, 9), hm,
                                           front=.06, nape=-.065)]
        out['hair_curly'] = [build_hair_cap(B, arm, 'hair_curly_cap', lambda h, b: .008 + .034 * h ** 1.4 + .009 * vnoise(h * 40, 5), hm,
                                            front=.062, nape=-.06)]
        hv = [B.V[i] for i, w in B.weights['head'] if w > .5]
        crown = max(hv, key=lambda v: v.z)
        out['hair_bun'] = [build_hair_cap(B, arm, 'hair_bun_cap', vol(.007, .012), hm, front=.062, nape=-.07),
                           build_sphere('hair_bun_knot', crown + Vector((0, .07, -.03)), .038, (1, .9, 1), arm, hm)]
        out['hair_shoulder'] = [build_hair_cap(B, arm, 'hair_shoulder_cap', vol(.008, .014), hm),
                                build_curtain(B, arm, bvh, 'hair_shoulder_fall', deg(66), deg(294), .2, hm, flare=.03, curl=.015, rows=10)]
    return out


# ---------------------------------------------------------------- garments

ARM_BONES = ('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal')
LEG_BONES = ('upperleg', 'lowerleg', 'foot')


def landmarks(B):
    h = B.head
    L = {
        'neck': h('neck01').z, 'chest': h('breast.L').z if 'breast.L' in B.sk['bones'] else h('spine01').z,
        'spine01': h('spine01').z, 'spine02': h('spine02').z, 'spine03': h('spine03').z,
        'spine04': h('spine04').z, 'hip': h('spine05').z, 'crotch': h('upperleg01.L').z - .07,
        'knee': h('lowerleg01.L').z, 'ankle': h('foot.L').z,
    }
    L['thigh'] = (L['crotch'] + L['knee']) / 2
    return L


def arm_param(B, v, side):
    """0 at the shoulder joint, 1 at the elbow, 2 at the wrist."""
    S = side
    pts = [B.head(f'upperarm01.{S}'), B.head(f'lowerarm01.{S}'), B.head(f'wrist.{S}')]
    best, bp = 1e9, 0
    for k in range(2):
        a, b = pts[k], pts[k + 1]
        ab = b - a
        t = max(-.5, min(1.2, (v - a).dot(ab) / ab.length_squared))
        d = (a + ab * t - v).length
        if d < best:
            best, bp = d, k + t
    return bp


def dom_bone(B, i):
    return B.dom.get(i, 'root')


def region(B, i):
    b = dom_bone(B, i)
    if b.startswith(ARM_BONES):
        return 'arm'
    if b.startswith(LEG_BONES):
        return 'leg'
    if b in ('head', 'neck02', 'neck03', 'eye.L', 'eye.R'):
        return 'head'
    return 'torso'


def snap_hems(obj, cuts, reach=.03):
    """Moves open-edge vertices onto the nearest horizontal cut so hems read as clean lines."""
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    edge_verts = {v.index for e in bm.edges if e.is_boundary for v in e.verts}
    bm.free()
    moves = {}
    for i in edge_verts:
        z = me.vertices[i].co.z
        best = min(cuts, key=lambda c: abs(c - z), default=None)
        if best is not None and abs(best - z) < reach:
            moves[i] = best - z
    for i, dz in moves.items():
        me.vertices[i].co.z += dz
    if me.shape_keys:
        for kb in me.shape_keys.key_blocks:
            for i, dz in moves.items():
                kb.data[i].co.z += dz
    return set(moves)


def smooth_boundary(obj, iters=6, keep_z=()):
    """Relaxes open edges along themselves (removes the stair-steps of quad selections)."""
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    nb = {}
    for e in bm.edges:
        if e.is_boundary:
            a, b = e.verts[0].index, e.verts[1].index
            nb.setdefault(a, []).append(b)
            nb.setdefault(b, []).append(a)
    bm.free()
    start = {i: Vector(me.vertices[i].co) for i in nb}
    co = dict(start)
    for _ in range(iters):
        nxt = {}
        for i, ns in nb.items():
            if len(ns) != 2:
                nxt[i] = co[i]
                continue
            avg = (co[ns[0]] + co[ns[1]]) / 2
            p = co[i].lerp(avg, .6)
            if i in keep_z:
                p.z = co[i].z
            nxt[i] = p
        co = nxt
    for i in nb:
        d = co[i] - start[i]
        me.vertices[i].co = co[i]
        if me.shape_keys:
            for kb in me.shape_keys.key_blocks:
                kb.data[i].co = kb.data[i].co + d


def drape(obj, bvh, offset, iters):
    """Laplacian-smooths a garment shell, then keeps it `offset` clear of the skin: fabric
    bridges over small body detail instead of shrink-wrapping it."""
    me = obj.data
    bm = bmesh.new()
    bm.from_mesh(me)
    nb = [[e.other_vert(v).index for e in v.link_edges] for v in bm.verts]
    edge = {v.index for v in bm.verts if v.is_boundary}
    bm.free()
    start = [Vector(v.co) for v in me.vertices]
    co = list(start)
    for _ in range(iters):
        co = [c if (i in edge or not nb[i]) else c.lerp(sum((co[j] for j in nb[i]), Vector()) / len(nb[i]), .5)
              for i, c in enumerate(co)]
        co = [push_out(c, bvh, offset) for c in co]
    for i, v in enumerate(me.vertices):
        d = co[i] - start[i]
        v.co = co[i]
        if me.shape_keys:
            for kb in me.shape_keys.key_blocks:
                kb.data[i].co = kb.data[i].co + d


def garment(B, arm, name, pred, offset, material, keys, faces=None, majority=3, cuts=(), bvh=None, iters=0):
    cache = {}

    def ok(i):
        if i not in cache:
            cache[i] = pred(i)
        return cache[i]
    if cuts:
        majority = 1
    obj, remap = build_mesh(name, B, lambda f: sum(ok(i) for i in f[0]) >= min(majority, len(f[0])),
                            offset=offset, keys=keys, faces=faces)
    if bvh is not None and iters:
        drape(obj, bvh, offset, iters)
    snapped = set()
    if cuts:
        lo, hi = cuts
        me = obj.data
        for old, new in remap.items():
            if region(B, old) == 'arm':
                continue
            z = me.vertices[new].co.z
            tz = max(lo if lo is not None else -9, min(hi if hi is not None else 9, z))
            if tz != z:
                me.vertices[new].co.z = tz
                if me.shape_keys:
                    for kb in me.shape_keys.key_blocks:
                        kb.data[new].co.z += tz - z
                snapped.add(new)
    smooth_boundary(obj, 8, keep_z=snapped)
    if faces is None:  # body-derived shell: remember which skin it fully hides
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        edge = {v.index for v in bm.verts if v.is_boundary}
        bm.free()
        B.cover[name] = {old for old, new in remap.items() if new not in edge and new not in snapped}
    obj.data.materials.append(material)
    bind(obj, arm)
    return obj


def build_garments(B, arm, gender, bvh):
    B.cover = {}
    L = landmarks(B)
    keys = list(SPECS[gender]['body_keys'])
    V = B.V
    torso_cy = B.head('spine02').y
    sidec = lambda i: 'L' if V[i].x > 0 else 'R'  # noqa: E731
    reg = {i: region(B, i) for i in range(len(V))}
    ap = {}

    def armp(i):
        if i not in ap:
            ap[i] = arm_param(B, V[i], sidec(i))
        return ap[i]

    def torso_band(lo, hi, neck_front=.07, neck_back=.025):
        def f(i):
            v = V[i]
            if reg[i] != 'torso' or v.z < lo or v.z > hi:
                return False
            front = v.y < torso_cy - .02
            lim = L['neck'] - (neck_front if front else neck_back)
            return v.z < lim
        return f

    def arms(upto):
        return lambda i: reg[i] == 'arm' and armp(i) < upto

    def legs(lo, hi):
        return lambda i: reg[i] in ('leg', 'torso') and lo < V[i].z < hi

    def any_of(*fs):
        return lambda i: any(f(i) for f in fs)

    fab = {
        'top': mat('Fabric_Top', srgb('#f2eef8'), rough=.8),
        'bottom': mat('Fabric_Bottom', srgb('#2d2a4a'), rough=.75),
        'outer': mat('Fabric_Outer', srgb('#4a3f86'), rough=.6),
        'shoes': mat('Leather_Shoes', srgb('#24202e'), rough=.4),
        'dress': mat('Fabric_Dress', srgb('#7b5cd6'), rough=.7),
    }
    for m in fab.values():
        m.use_backface_culling = False
    out = {}
    g = gender == 'female'
    waist = L['spine04'] + (.0 if g else -.02)
    if g:
        out['top_crop'] = garment(B, arm, 'top_crop', torso_band(L['chest'] - .095, L['chest'] + .065, 0, 0), .006, fab['top'], keys,
                                  cuts=(L['chest'] - .095, L['chest'] + .065), bvh=bvh, iters=8)
        out['top_tee'] = garment(B, arm, 'top_tee', any_of(torso_band(L['hip'] + .02, 9, .06), arms(.38)), .010, fab['top'], keys, cuts=(L['hip'] + .02, None), bvh=bvh, iters=8)
        out['top_long'] = garment(B, arm, 'top_long', any_of(torso_band(L['hip'] + .01, 9, .045), arms(1.9)), .010, fab['top'], keys, cuts=(L['hip'] + .01, None), bvh=bvh, iters=8)
        out['outer_jacket'] = garment(B, arm, 'outer_jacket', any_of(torso_band(L['chest'] - .12, 9, .1, .0), arms(1.85)),
                                      .016, fab['outer'], keys, cuts=(L['chest'] - .12, None), bvh=bvh, iters=8)
        out['bottom_shorts'] = garment(B, arm, 'bottom_shorts', legs(L['crotch'] - .09, waist), .006, fab['bottom'], keys, cuts=(L['crotch'] - .09, waist), bvh=bvh, iters=3)
        out['bottom_pants'] = garment(B, arm, 'bottom_pants', legs(L['ankle'] + .035, waist), .010, fab['bottom'], keys, cuts=(L['ankle'] + .035, waist), bvh=bvh, iters=6)
        skirt_faces = B.groups['helper-skirt']
        out['bottom_skirt'] = garment(B, arm, 'bottom_skirt', lambda i: L['crotch'] - .15 < V[i].z, .009,
                                      fab['bottom'], keys, faces=skirt_faces, cuts=(L['crotch'] - .15, None), bvh=bvh, iters=3)
        dress_top = garment(B, arm, 'dress_top', torso_band(waist - .03, 9, .08, .04), .006, fab['dress'], keys, bvh=bvh, iters=8)
        dress_skirt = garment(B, arm, 'dress_skirt', lambda i: L['crotch'] - .2 < V[i].z < waist + .03, .009,
                              fab['dress'], keys, faces=skirt_faces, cuts=(L['crotch'] - .2, None), bvh=bvh, iters=8)
        out['dress_mini'] = join([dress_top, dress_skirt], 'dress_mini')
        B.cover['dress_mini'] = B.cover.pop('dress_top', set())
        out['shoes_boots'] = garment(B, arm, 'shoes_boots', lambda i: reg[i] == 'leg' and V[i].z < L['knee'] - .07, .007, fab['shoes'], keys, cuts=(None, L['knee'] - .07), bvh=bvh, iters=24)
        out['top_tank'] = garment(B, arm, 'top_tank', torso_band(L['hip'] + .02, 9, .075, .04), .008, fab['top'], keys, cuts=(L['hip'] + .02, None), bvh=bvh, iters=8)
        out['outer_vest'] = garment(B, arm, 'outer_vest', torso_band(L['hip'] + .0, 9, .11, .02), .017, fab['outer'], keys, cuts=(L['hip'] + .0, None), bvh=bvh, iters=8)
        mid = (L['knee'] + L['ankle']) / 2
        out['bottom_capri'] = garment(B, arm, 'bottom_capri', legs(mid, waist), .009, fab['bottom'], keys, cuts=(mid, waist), bvh=bvh, iters=6)
    else:
        out['top_tee'] = garment(B, arm, 'top_tee', any_of(torso_band(L['hip'] - .02, 9, .05), arms(.45)), .011, fab['top'], keys, cuts=(L['hip'] - .02, None), bvh=bvh, iters=8)
        out['top_long'] = garment(B, arm, 'top_long', any_of(torso_band(L['hip'] - .02, 9, .035), arms(1.9)), .011, fab['top'], keys, cuts=(L['hip'] - .02, None), bvh=bvh, iters=8)
        out['outer_jacket'] = garment(B, arm, 'outer_jacket', any_of(torso_band(L['hip'] - .05, 9, .09, .0), arms(1.88)),
                                      .017, fab['outer'], keys, cuts=(L['hip'] - .05, None), bvh=bvh, iters=8)
        out['bottom_shorts'] = garment(B, arm, 'bottom_shorts', legs(L['knee'] + .06, waist), .007, fab['bottom'], keys, cuts=(L['knee'] + .06, waist), bvh=bvh, iters=3)
        out['bottom_pants'] = garment(B, arm, 'bottom_pants', legs(L['ankle'] + .03, waist), .015, fab['bottom'], keys, cuts=(L['ankle'] + .03, waist), bvh=bvh, iters=8)
        out['shoes_boots'] = garment(B, arm, 'shoes_boots', lambda i: reg[i] == 'leg' and V[i].z < L['ankle'] + .12, .008, fab['shoes'], keys, cuts=(None, L['ankle'] + .12), bvh=bvh, iters=24)
        out['top_tank'] = garment(B, arm, 'top_tank', torso_band(L['hip'] - .02, 9, .07, .035), .009, fab['top'], keys, cuts=(L['hip'] - .02, None), bvh=bvh, iters=8)
        out['outer_vest'] = garment(B, arm, 'outer_vest', torso_band(L['hip'] - .04, 9, .1, .02), .018, fab['outer'], keys, cuts=(L['hip'] - .04, None), bvh=bvh, iters=8)
    out['shoes_sneakers'] = garment(B, arm, 'shoes_sneakers', lambda i: reg[i] == 'leg' and V[i].z < L['ankle'] + .035, .013,
                                    mat('Fabric_Sneakers', srgb('#eeeaf4'), rough=.6), keys, cuts=(None, L['ankle'] + .035), bvh=bvh, iters=30)
    return out


def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    objs[0].name = name
    objs[0].data.name = name
    return objs[0]


# ---------------------------------------------------------------- animation (original, procedural)

FPS = 30
X = Vector((1, 0, 0))
Y = Vector((0, 1, 0))
Z = Vector((0, 0, 1))


class Poser:
    """Poses bones with rotations expressed in armature rest space (world axes), so the clips
    read the same on any body: q_local = R_rest^-1 * q_world * R_rest."""

    def __init__(self, arm):
        self.arm = arm
        self.rest = {b.name: b.matrix_local.to_quaternion() for b in arm.data.bones}
        self.dir = {b.name: (b.tail_local - b.head_local).normalized() for b in arm.data.bones}
        self.used = set()

    def q(self, bone, qw):
        r = self.rest[bone]
        return r.inverted() @ qw @ r

    def set(self, bone, qw, frame):
        pb = self.arm.pose.bones[bone]
        pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion = self.q(bone, qw)
        pb.keyframe_insert('rotation_quaternion', frame=frame)
        self.used.add(bone)

    def loc(self, bone, world, frame):
        pb = self.arm.pose.bones[bone]
        pb.location = self.rest[bone].inverted() @ world
        pb.keyframe_insert('location', frame=frame)


def aq(axis, deg):
    return Quaternion(axis, math.radians(deg))


def arm_down(P, side, out_deg=9.0):
    """World rotation that brings the A-pose arm down beside the body."""
    d = P.dir[f'upperarm01.{side}']
    sx = 1 if side == 'L' else -1
    target = Vector((sx * math.sin(math.radians(out_deg)), .02, -math.cos(math.radians(out_deg)))).normalized()
    return d.rotation_difference(target)


def bend(P, bone, toward, deg):
    """Rotate a bone's rest direction toward a world direction by deg."""
    d = P.dir[bone]
    k = d.cross(toward)
    if k.length < 1e-6:
        return Quaternion()
    return Quaternion(k.normalized(), math.radians(deg))


FWD = Vector((0, -1, 0))  # characters face -Y in Blender (+Z in three.js)


def new_action(arm, name):
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    arm.animation_data_create()
    arm.animation_data.action = act
    for pb in arm.pose.bones:
        pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion = Quaternion()
        pb.location = Vector()
    return act


def pose_frame(P, f, ph, spec):
    """spec(ph) -> dict bone -> world quaternion (+ '_root' -> world offset)."""
    out = spec(ph)
    for b, v in out.items():
        if b == '_root':
            P.loc('root', v, f)
        else:
            P.set(b, v, f)


def bake(arm, P, name, frames, spec):
    act = new_action(arm, name)
    for f in range(frames + 1):
        pose_frame(P, f + 1, f / frames, spec)
    for fc in iter_fcurves(act):
        fc.modifiers.new('CYCLES') if False else None
    return act


def iter_fcurves(act):
    try:
        return list(act.fcurves)
    except AttributeError:  # Blender 5 layered actions
        out = []
        for layer in act.layers:
            for strip in layer.strips:
                for cb in strip.channelbags:
                    out.extend(cb.fcurves)
        return out


def common_arms(P, ph_swing, elbow, swing_deg, side_sign=1):
    """Arms down + forward/back swing about X + elbow bend."""
    out = {}
    for side, sgn in (('L', 1), ('R', -1)):
        swing = swing_deg * math.sin(2 * math.pi * ph_swing) * sgn * side_sign
        qd = arm_down(P, side)
        out[f'upperarm01.{side}'] = aq(X, -swing) @ qd
        e = elbow + (abs(swing) * .25 if swing > 0 else 0)
        out[f'lowerarm01.{side}'] = bend(P, f'lowerarm01.{side}', FWD, e)
    return out


def legs(P, ph, thigh_amp, knee_amp, back_amp=None):
    out = {}
    back_amp = thigh_amp if back_amp is None else back_amp
    for side, off in (('L', 0), ('R', .5)):
        t = (ph + off) % 1
        s = math.sin(2 * math.pi * t)
        a = thigh_amp * s if s > 0 else back_amp * s  # + = forward
        swing = max(0, math.cos(2 * math.pi * (t - .05)))
        k = 6 + knee_amp * swing ** 1.6
        out[f'upperleg01.{side}'] = aq(X, -a)
        out[f'lowerleg01.{side}'] = aq(X, k)
        out[f'foot.{side}'] = aq(X, -(k - a) * .45 + 4 * s)
    return out


def anim_idle(P):
    def spec(ph):
        w = 2 * math.pi * ph
        o = {}
        for side, sgn in (('L', 1), ('R', -1)):
            o[f'upperarm01.{side}'] = aq(X, -2 - 1.2 * math.sin(w + sgn)) @ arm_down(P, side, 8 + .8 * math.sin(w))
            o[f'lowerarm01.{side}'] = bend(P, f'lowerarm01.{side}', FWD, 12 + 2 * math.sin(w + 1))
        o['spine03'] = aq(X, -1.2 * math.sin(2 * w))  # breathing (two breaths per loop)
        o['spine01'] = aq(X, .8 * math.sin(2 * w + .6))
        o['neck01'] = aq(Z, 3 * math.sin(w)) @ aq(X, .8 * math.sin(2 * w))
        o['spine05'] = aq(Y, 1.5 * math.sin(w))
        o['upperleg01.L'] = aq(Y, -1.0 * math.sin(w))
        o['upperleg01.R'] = aq(Y, -1.0 * math.sin(w))
        o['_root'] = Vector((.006 * math.sin(w), 0, -.003 * (1 - math.cos(2 * w))))
        return o
    return spec


def anim_walk(P):
    def spec(ph):
        w = 2 * math.pi * ph
        o = legs(P, ph, 30, 56, 22)
        o.update(common_arms(P, ph, 14, 19))
        o['spine05'] = aq(Z, 5 * math.sin(w)) @ aq(Y, 2 * math.sin(w))
        o['spine02'] = aq(Z, -6 * math.sin(w))
        o['neck01'] = aq(Z, 2 * math.sin(w))
        o['spine03'] = aq(X, -2)
        o['_root'] = Vector((0, 0, -.022 * (.5 + .5 * math.cos(2 * w))))
        return o
    return spec


def anim_run(P):
    def spec(ph):
        w = 2 * math.pi * ph
        o = legs(P, ph, 42, 100, 24)
        for side, sgn in (('L', 1), ('R', -1)):
            sw = 34 * math.sin(w) * sgn
            o[f'upperarm01.{side}'] = aq(X, -sw) @ arm_down(P, side, 14)
            o[f'lowerarm01.{side}'] = bend(P, f'lowerarm01.{side}', FWD, 82 + 10 * math.sin(w * sgn))
        o['spine05'] = aq(X, -8) @ aq(Z, 8 * math.sin(w))
        o['spine02'] = aq(Z, -10 * math.sin(w))
        o['neck01'] = aq(X, 5)
        o['_root'] = Vector((0, 0, -.05 + .045 * abs(math.sin(2 * math.pi * ph))))
        return o
    return spec


def anim_wave(P):
    base = anim_idle(P)

    def spec(ph):
        o = base(ph)
        up = min(1, ph * 5, (1 - ph) * 5)
        d = P.dir['upperarm01.R']
        raised = d.rotation_difference(Vector((-.55, -.15, .82)).normalized())
        o['upperarm01.R'] = arm_down(P, 'R').slerp(raised, up)
        wav = 22 * math.sin(2 * math.pi * ph * 4) * up
        o['lowerarm01.R'] = aq(Y, wav) @ bend(P, 'lowerarm01.R', Vector((.2, -.3, 1)).normalized(), 70 * up + 12 * (1 - up))
        o['neck01'] = aq(Z, -6 * up) @ aq(X, -3 * up)
        return o
    return spec


def anim_talk(P):
    base = anim_idle(P)

    def spec(ph):
        o = base(ph)
        w = 2 * math.pi * ph
        g = .5 + .5 * math.sin(w * 2)
        for side, sgn in (('L', 1), ('R', -1)):
            o[f'upperarm01.{side}'] = aq(X, -10 - 8 * g * (1 if side == 'R' else .5)) @ arm_down(P, side, 12)
            o[f'lowerarm01.{side}'] = bend(P, f'lowerarm01.{side}', FWD, 55 + 25 * math.sin(w * 2 + sgn))
            o[f'wrist.{side}'] = aq(Z, 15 * sgn * math.sin(w * 3))
        o['neck01'] = aq(X, 4 * math.sin(w * 3)) @ aq(Z, 6 * math.sin(w))
        return o
    return spec


def anim_jump(P):
    """Airborne loop: knees tucked, arms lifted for balance."""
    def spec(ph):
        w = 2 * math.pi * ph
        o = {}
        for side, sgn, th, kn in (('L', 1, 34, 58), ('R', -1, 16, 74)):
            o[f'upperleg01.{side}'] = aq(X, -(th + 3 * math.sin(w)))
            o[f'lowerleg01.{side}'] = aq(X, kn + 4 * math.sin(w + 1))
            o[f'foot.{side}'] = aq(X, 18)
            o[f'upperarm01.{side}'] = aq(X, -14 - 4 * math.sin(w)) @ arm_down(P, side, 38 + 3 * math.sin(w))
            o[f'lowerarm01.{side}'] = bend(P, f'lowerarm01.{side}', FWD, 34)
        o['spine05'] = aq(X, -6)
        o['spine03'] = aq(X, -3)
        o['neck01'] = aq(X, 6)
        return o
    return spec


def anim_land(P):
    """Short landing: absorb with the knees, then stand back up."""
    def spec(ph):
        c = ph / .22 if ph < .22 else (1 - (ph - .22) / .78) ** 1.6
        o = {}
        for side, sgn in (('L', 1), ('R', -1)):
            o[f'upperleg01.{side}'] = aq(X, -44 * c)
            o[f'lowerleg01.{side}'] = aq(X, 6 + 84 * c)
            o[f'foot.{side}'] = aq(X, -38 * c)
            o[f'upperarm01.{side}'] = aq(X, -12 * c) @ arm_down(P, side, 9 + 22 * c)
            o[f'lowerarm01.{side}'] = bend(P, f'lowerarm01.{side}', FWD, 12 + 30 * c)
        o['spine05'] = aq(X, -14 * c)
        o['neck01'] = aq(X, 9 * c)
        o['_root'] = Vector((0, 0, -.15 * c))
        return o
    return spec


ANIMS = [('Idle', 4.0, anim_idle), ('Walk', 1.06, anim_walk), ('Run', .68, anim_run),
         ('Wave', 2.4, anim_wave), ('Talk', 3.0, anim_talk), ('Jump', .8, anim_jump), ('Land', .45, anim_land)]


CLIP_INFO = {}


def build_animations(arm):
    """Hand-made clips, replaced by motion-captured Mixamo clips where MIXAMO_DIR provides them."""
    import retarget_mixamo
    mocap = retarget_mixamo.clip_table()
    P = Poser(arm)
    acts = []
    CLIP_INFO.clear()
    for name, secs, fn in ANIMS:
        if name in mocap:
            act, info = retarget_mixamo.retarget(arm, mocap[name], new_action, name,
                                                 travel=name in ('Walk', 'Run'), trim_last=True)
            info['source'] = 'mixamo'
            print('retargeted', name, info)
        else:
            act = bake(arm, P, name, round(secs * FPS), fn(P))
            info = {'secs': secs, 'source': 'built-in'}
        CLIP_INFO[name] = info
        acts.append(act)
    arm.animation_data.action = None
    for pb in arm.pose.bones:
        pb.rotation_quaternion = Quaternion()
        pb.location = Vector()
    return acts


# ---------------------------------------------------------------- export

def write_cover_mask(B, body, names):
    """Per-vertex bitfield (_MASK): bit k set when garment names[k] fully hides that skin.
    The engine drops skin triangles hidden by what is worn (no z-fighting, less overdraw)."""
    attr = body.data.attributes.new('_MASK', 'FLOAT', 'POINT')
    vals = [0] * len(body.data.vertices)
    for k, n in enumerate(names):
        for old in B.cover.get(n, ()):
            new = B.body_remap.get(old)
            if new is not None:
                vals[new] |= 1 << k
    attr.data.foreach_set('value', [float(v) for v in vals])
    B.mask_bits = names


def build_character(gender):
    reset()
    B = Body(gender)
    arm = make_armature(B)
    body = build_body(B, arm)
    bvh = body_bvh(body)
    parts = {'body': body}
    for o in build_eyes(B, arm, iris_texture()):
        parts[o.name] = o
    parts['brows'] = build_brows(B, arm, bvh, 1.0 if gender == 'female' else 1.35)
    parts['lashes'] = build_helper(B, arm, 'Lashes', ['helper-l-eyelashes-2', 'helper-r-eyelashes-2'],
                                   mat('Lashes', (.01, .01, .012), rough=.6), keys=('Blink',))
    hair = build_hairstyles(B, arm, bvh, gender, hair_texture())
    garments = build_garments(B, arm, gender, bvh)
    write_cover_mask(B, body, list(garments))
    build_animations(arm)
    return B, arm, parts, hair, garments


def export_glb(path):
    kw = dict(filepath=path, export_format='GLB', export_animations=True, export_animation_mode='ACTIONS',
              export_morph=True, export_morph_normal=False, export_skins=True, export_yup=True,
              export_apply=False, export_materials='EXPORT', export_image_format='AUTO',
              export_force_sampling=True, export_attributes=True, export_frame_range=False, export_def_bones=False)
    try:
        bpy.ops.export_scene.gltf(**kw, export_vertex_color='ACTIVE')
    except TypeError:
        bpy.ops.export_scene.gltf(**kw)
    print('exported', path, os.path.getsize(path) // 1024, 'KB')


def manifest(gender, hair, garments):
    return {
        'gender': gender,
        'hair': {k: [o.name for o in v] for k, v in hair.items()},
        'garments': {k: v.name for k, v in garments.items()},
        'maskBits': list(garments),
        'bodyKeys': list(SPECS[gender]['body_keys']),
        'faceKeys': list(FACE_KEYS),
        'animations': [a[0] for a in ANIMS],
        'clips': dict(CLIP_INFO),
    }


def main():
    import json
    args = [a for a in sys.argv[1:] if not a.startswith('-')]
    which = args[-1] if args and args[-1] in ('female', 'male', 'all') else 'all'
    out = {}
    for g in (['female', 'male'] if which == 'all' else [which]):
        B, arm, parts, hair, garments = build_character(g)
        export_glb(os.path.join(OUT, f'{g}.glb'))
        out[g] = manifest(g, hair, garments)
    with open(os.path.join(OUT, 'characters.json'), 'w') as fh:
        json.dump(out, fh, indent=1)


def setup_render(res=(720, 1080)):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 24
    sc.cycles.device = 'CPU'
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.film_transparent = False
    w = bpy.data.worlds.new('W')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (.18, .16, .28, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = .6
    def light(name, loc, energy, color=(1, 1, 1), size=1.5):
        ld = bpy.data.lights.new(name, 'AREA')
        ld.energy, ld.color, ld.size = energy, color, size
        o = bpy.data.objects.new(name, ld)
        sc.collection.objects.link(o)
        o.location = loc
        d = Vector((0, 0, 1.0)) - Vector(loc)
        o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    light('Key', (1.6, -2.6, 2.6), 380, (1, .95, .9))
    light('Fill', (-2.2, -1.8, 1.4), 120, (.8, .85, 1))
    light('Rim', (0, 2.5, 2.2), 260, (.8, .7, 1))
    cam_d = bpy.data.cameras.new('Cam')
    cam = bpy.data.objects.new('Cam', cam_d)
    sc.collection.objects.link(cam)
    sc.camera = cam
    return cam


def aim(cam, loc, target, lens=50):
    cam.location = loc
    cam.data.lens = lens
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print('rendered', path)


if __name__ == '__main__':
    main()
