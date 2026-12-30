"""A small GLB reader and writer: just what the character files need."""
import gzip
import json
import struct

import numpy as np

CT = {'<f4': 5126, '<u2': 5123, 'u1': 5121, 'i1': 5120, '<u4': 5125}
TY = {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}


def tidy(a):
    """Rounds to 1/32768 (0.03 mm): invisible, and the file compresses to about half."""
    return np.round(np.asarray(a, 'f8') * 32768) / 32768


class Reader:
    def __init__(self, path):
        with open(path, 'rb') as fh:
            b = fh.read()
        n = struct.unpack('<I', b[12:16])[0]
        self.j = json.loads(b[20:20 + n])
        self.bin = b[28 + n:]

    def acc(self, i):
        a = self.j['accessors'][i]
        v = self.j['bufferViews'][a['bufferView']]
        dt = {c: d for d, c in CT.items()}[a['componentType']]
        c = {t: k for k, t in TY.items()}[a['type']]
        return np.frombuffer(self.bin, dt, a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)


class Writer:
    def __init__(self):
        self.b = bytearray()
        self.j = {'asset': {'version': '2.0', 'generator': 'AFTERLIFE tools/characters'}, 'bufferViews': [], 'accessors': []}

    def view(self, data, stride=0):
        while len(self.b) % 4:
            self.b += b'\0'
        self.j['bufferViews'].append({'buffer': 0, 'byteOffset': len(self.b), 'byteLength': len(data), **({'byteStride': stride} if stride else {})})
        self.b += data
        return len(self.j['bufferViews']) - 1

    def acc(self, arr, dt, norm=False, minmax=False):
        arr = np.asarray(arr)
        if arr.ndim == 1:
            arr = arr[:, None]
        n, c = arr.shape
        if dt == '<f4':
            arr = tidy(arr)
        d, stride = arr.astype(dt), 0
        raw = d
        if dt in ('u1', 'i1') and c in (1, 3):  # vertex data stays 4-byte aligned
            raw, stride = np.concatenate([d, np.zeros((n, 4 - c), d.dtype)], 1), 4
        a = {'bufferView': self.view(raw.tobytes(), stride), 'componentType': CT[dt], 'count': n, 'type': TY[c]}
        if norm:
            a['normalized'] = True
        if minmax:
            a['min'], a['max'] = [[float(x) for x in f(0)] for f in (d.min, d.max)]
        self.j['accessors'].append(a)
        return len(self.j['accessors']) - 1

    def sparse(self, arr, eps=5e-5):
        """A morph target: only the vertices that move are stored."""
        arr = tidy(arr).astype('<f4')
        ix = np.flatnonzero(np.abs(arr).max(1) > eps)
        a = {'componentType': 5126, 'count': len(arr), 'type': 'VEC3', 'min': arr.min(0).tolist(), 'max': arr.max(0).tolist()}
        if len(ix):
            a['sparse'] = {'count': len(ix), 'indices': {'bufferView': self.view(ix.astype('<u2').tobytes()), 'componentType': 5123},
                           'values': {'bufferView': self.view(arr[ix].tobytes())}}
        self.j['accessors'].append(a)
        return len(self.j['accessors']) - 1

    def save(self, path):
        while len(self.b) % 4:
            self.b += b'\0'
        self.j['buffers'] = [{'byteLength': len(self.b)}]
        js = json.dumps(self.j, separators=(',', ':')).encode()
        js += b' ' * (-len(js) % 4)
        with open(path, 'wb') as fh:
            fh.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(self.b)))
            fh.write(struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(self.b), b'BIN\0') + bytes(self.b))
        with open(path, 'rb') as fh, open(path + '.gz', 'wb') as gz:  # what the game downloads
            gz.write(gzip.compress(fh.read(), 9, mtime=0))
