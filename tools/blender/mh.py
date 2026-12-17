"""MakeHuman (CC0 assets) loading helpers for the AFTERLIFE character builder.

Reads the base mesh, morph targets, skeleton and skin weights straight from the
MakeHuman data folder (MH_DATA). Coordinates are converted from MakeHuman
(decimetres, Y up, facing +Z) to Blender (metres, Z up, facing -Y).
"""
import json
import os
from mathutils import Vector

MH = os.environ.get('MH_DATA', '/home/user/makehumancommunity/makehuman/makehuman/data')


def conv(x, y, z):
    return Vector((x * 0.1, -z * 0.1, y * 0.1))


def load_obj():
    verts, uvs, faces = [], [], []
    group = None
    with open(f'{MH}/3dobjs/base.obj') as fh:
        for line in fh:
            if line.startswith('v '):
                verts.append(conv(*map(float, line.split()[1:4])))
            elif line.startswith('vt '):
                uvs.append(tuple(map(float, line.split()[1:3])))
            elif line.startswith('g '):
                group = line.split()[1]
            elif line.startswith('f '):
                vs, ts = [], []
                for tok in line.split()[1:]:
                    p = tok.split('/')
                    vs.append(int(p[0]) - 1)
                    ts.append(int(p[1]) - 1 if len(p) > 1 and p[1] else -1)
                faces.append((vs, ts, group))
    return verts, uvs, faces


_cache = {}


def target(name):
    """Returns {vertex index: offset Vector} for a MakeHuman target, or {} if missing."""
    if name in _cache:
        return _cache[name]
    path = f'{MH}/targets/{name}.target'
    out = {}
    if not os.path.exists(path):
        print('WARNING missing target', name)
    else:
        with open(path) as fh:
            for line in fh:
                if not line.strip() or line[0] == '#':
                    continue
                p = line.split()
                if len(p) >= 4:
                    out[int(p[0])] = conv(float(p[1]), float(p[2]), float(p[3]))
    _cache[name] = out
    return out


def combine(spec):
    """spec: list of (target name, weight). Returns summed offsets."""
    out = {}
    for name, w in spec:
        for i, o in target(name).items():
            out[i] = out.get(i, Vector()) + o * w
    return out


def apply(verts, offsets):
    for i, o in offsets.items():
        verts[i] = verts[i] + o


def load_skeleton():
    with open(f'{MH}/rigs/default.mhskel') as fh:
        sk = json.load(fh)
    with open(f'{MH}/rigs/default_weights.mhw') as fh:
        w = json.load(fh)['weights']
    return sk, w


def joint_pos(verts, sk, name):
    idx = sk['joints'][name]
    return sum((verts[i] for i in idx), Vector()) / len(idx)
