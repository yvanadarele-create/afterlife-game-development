"""Readers for the CC0 MakeHuman data used by build_characters.py.

Source: the npm package `ara3d-data` 1.4.0 (CC0 1.0, derived from MakeHuman; see its LICENSE.txt).
  npm pack ara3d-data@1.4.0 && tar xzf ara3d-data-1.4.0.tgz && export CHAR_DATA=$PWD/package/assets
Units are decimetres, Y up, characters face +Z, exactly like glTF apart from the scale.
"""
import gzip
import json
import os
import struct

import numpy as np

DATA = os.environ.get('CHAR_DATA', '/tmp/mh/n/ara3d-data/package/assets')
TYPES = {'Uint32Array': '<u4', 'Float32Array': '<f4', 'Uint8Array': 'u1', 'Uint16Array': '<u2'}


def load(name):
    with open(os.path.join(DATA, name), 'rb') as fh:
        b = fh.read()
    if b[:2] == b'\x1f\x8b':
        b = gzip.decompress(b)
    n = struct.unpack('<I', b[4:8])[0]
    head = json.loads(b[8:8 + n])
    o = 8 + n
    arr = {a['name']: np.frombuffer(b, TYPES[a['type']], a['length'], o + a['offset']) for a in head['arrays']}
    return head['meta'], arr


class Base:
    """The MakeHuman base mesh with helpers, its skin weights and morph targets."""

    def __init__(self):
        self.meta, self.a = load('base.pack')
        self.tmeta, self.t = load('targets.pack')
        self.n = self.meta['vertexCount']
        self.rest = self.a['positions'].reshape(-1, 3).astype(float)
        self.uvs = self.a['uvs'].reshape(-1, 2)
        self.fv = self.a['faceVerts'].reshape(-1, 4)
        self.ft = self.a['faceUVs'].reshape(-1, 4)
        self._weights()

    def _weights(self):
        """Dense weights over the kept bones. Face, tongue and toe bones are merged into the nearest kept parent."""
        drop = ('levator', 'oculi', 'orbicularis', 'oris', 'risorius', 'special', 'temporalis', 'tongue', 'jaw', 'toe')
        bones = self.meta['bones']
        parent = {b['name']: b['parent'] for b in bones}

        def kept(b):
            while b.startswith(drop):
                b = parent[b]
            return b
        self.bones = sorted({kept(b['name']) for b in bones})
        ix = {b: i for i, b in enumerate(self.bones)}
        W = np.zeros((self.n, len(self.bones)))
        off = self.a['wOff']
        owner = np.repeat(np.arange(self.n), np.diff(off.astype(int)))
        cols = np.array([ix[kept(b['name'])] for b in bones])[self.a['wBone']]
        np.add.at(W, (owner, cols), self.a['wVal'])
        self.W = W / np.maximum(W.sum(1, keepdims=True), 1e-9)

    def target(self, name):
        o, c, s = self.tmeta['targets'][name][:3]
        sl = slice(o, o + c)

        def axis(k):
            v = self.t[k + 'lo'][sl].astype(np.int64) | (self.t[k + 'hi'][sl].astype(np.int64) << 8)
            return (np.cumsum(v) & 65535).astype(np.uint16).astype(np.int16) * s
        d = np.zeros((self.n, 3))
        d[np.cumsum(self.t['idx'][sl].astype(np.int64)) & 65535] = np.stack([axis('x'), axis('y'), axis('z')], 1)
        return d

    def combine(self, items):
        d = np.zeros((self.n, 3))
        for n, w in items:
            d += self.target(n) * w
        return d


def triangles(sizes, fv, ft):
    v, t, o = [], [], 0
    for s in map(int, sizes):
        for k in range(1, s - 1):
            if len({int(fv[o]), int(fv[o + k]), int(fv[o + k + 1])}) == 3:
                v.append((fv[o], fv[o + k], fv[o + k + 1]))
                t.append((ft[o], ft[o + k], ft[o + k + 1]))
        o += s
    return np.array(v, int), np.array(t, int)


class Proxy:
    """A garment, hairstyle, eyelash strip and so on, described relative to three base vertices per point."""

    def __init__(self, base, name):
        self.meta, a = load(f'proxies/{name}.pack')
        self.base = base
        self.R = a['refs'].reshape(-1, 3).astype(int)
        self.B = a['weights'].reshape(-1, 3).astype(float)
        self.O = a['offsets'].reshape(-1, 3).astype(float)
        self.uvs = a['uvs'].reshape(-1, 2).astype(float)
        self.v, self.t = triangles(a['faceSizes'], a['faceVerts'], a['faceUVs'])
        self.hides = a['deleteVerts'].astype(int)
        self.parts = self._parts()

    def fit(self, V):
        sc = self.meta.get('scale') or [None] * 3
        s = np.array([abs(V[e[0]][k] - V[e[1]][k]) / e[2] if e else .1 for k, e in enumerate(sc)])
        return (V[self.R] * self.B[..., None]).sum(1) + self.O * s

    def weights(self):
        w = (self.base.W[self.R] * np.clip(self.B, 0, None)[..., None]).sum(1)
        return w / np.maximum(w.sum(1, keepdims=True), 1e-9)

    def _parts(self):
        """Connected pieces, largest first: a list of vertex index arrays."""
        p = np.arange(len(self.R))
        while True:
            m = p[self.v].min(1)
            q = p.copy()
            for k in range(3):
                np.minimum.at(q, self.v[:, k], m)
            q = q[q]
            if (q == p).all():
                break
            p = q
        u, n = np.unique(p, return_counts=True)
        return [np.flatnonzero(p == u[k]) for k in np.argsort(-n, kind='stable')]
