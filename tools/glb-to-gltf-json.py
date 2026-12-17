"""Converts a .glb into an equivalent embedded glTF (JSON with a base64 buffer).
The artifact host serves .json but not .glb; three.js GLTFLoader reads both forms."""
import base64, json, struct, sys

src, dst = sys.argv[1], sys.argv[2]
d = open(src, 'rb').read()
assert d[:4] == b'glTF'
off, js, binc = 12, None, None
while off < len(d):
    ln, typ = struct.unpack('<I4s', d[off:off + 8])
    chunk = d[off + 8:off + 8 + ln]
    if typ == b'JSON':
        js = json.loads(chunk)
    elif typ == b'BIN\x00':
        binc = chunk
    off += 8 + ln
js['buffers'][0]['uri'] = 'data:application/octet-stream;base64,' + base64.b64encode(binc).decode()
for img in js.get('images', []):  # embedded images stay as bufferView references
    pass
json.dump(js, open(dst, 'w'), separators=(',', ':'))
