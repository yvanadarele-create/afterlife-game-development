"""Curly, coily and wavy hair, made of cards: small strips with a painted lock of hair on them."""
import math

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

UP = np.array([0, 1.0, 0])


def lock_texture(path, size=1024):
    """Atlas with 8 columns: 0-1 coils, 2-4 curls, 5-7 loose waves. Light grey hair on a transparent ground."""
    rng = np.random.default_rng(5)
    S = size * 2
    L = Image.new('L', (S, S), 150)
    A = Image.new('L', (S, S), 0)
    dl, da = ImageDraw.Draw(L), ImageDraw.Draw(A)
    cw = S / 8
    for col in range(8):
        turns, amp, n = ((11, .24, 60), (9, .25, 60), (5, .27, 70), (4.2, .28, 70), (3.4, .27, 70), (2.0, .17, 90), (1.6, .16, 90), (1.2, .13, 90))[col]
        strands = sorted(((rng.random(), k) for k in range(n)))
        for depth, k in strands:  # back to front, so nearer strands are lighter
            ph = rng.normal(0, .42) + (math.pi if k % 5 == 0 else 0)
            cx = (col + .5) * cw + np.clip(rng.normal(0, .09), -.17, .17) * cw
            end = .8 + .2 * rng.random()
            tw = turns * (1 + rng.normal(0, .03))
            pts, lum = [], []
            for i in range(161):
                v = i / 160
                if v > end:
                    break
                taper = min(1, (1 - v / end) * 3.2 + .12) * min(1, .55 + v * 4)
                a = ph + tw * math.tau * v
                pts.append((cx + math.sin(a) * amp * cw * taper, v * S))
                lum.append(math.cos(a))
            w = 6 if col < 5 else 5
            for i in range(len(pts) - 1):
                g = int(np.clip(70 + 60 * depth + 110 * max(0, lum[i]) ** 2 + 34 * lum[i], 30, 255))
                dl.line([pts[i], pts[i + 1]], fill=g, width=int(w + 1.2))
                da.line([pts[i], pts[i + 1]], fill=255, width=int(w + (lum[i] > 0)))
    # bleed the colour outwards so the edges do not pick up the background when the picture is scaled down
    a = np.asarray(A, float) / 255
    l = np.asarray(L, float)
    blur = lambda x: np.asarray(Image.fromarray(np.uint8(np.clip(x, 0, 255))).filter(ImageFilter.GaussianBlur(10)), float)
    num, den = blur(l * a), blur(a * 255) / 255
    l = np.where(a > .5, l, np.where(den > .02, num / np.maximum(den, .02), 130))
    out = Image.merge('RGBA', [Image.fromarray(np.uint8(np.clip(l, 0, 255)))] * 3 + [A]).resize((size, size), Image.LANCZOS)
    out.save(path, 'WEBP', quality=82, alpha_quality=85, method=6)


class Cards:
    def __init__(self, centre, radius, seed=1):
        self.c, self.r = np.asarray(centre, float), np.asarray(radius, float)
        self.rng = np.random.default_rng(seed)
        self.P, self.N, self.U, self.F, self.S, self.C = [], [], [], [], [], []

    def out(self, p, pad):
        """Pushes a point outside the skull ellipsoid."""
        d = (p - self.c) / (self.r + pad)
        k = np.linalg.norm(d)
        return p if k >= 1 else self.c + d / max(k, 1e-6) * (self.r + pad)

    def add(self, root, normal, length, width, cols, gravity=1.0, lift=.6, seg=6, comb=None, pad=.012, curl_in=0.0):
        rng = self.rng
        n = normal / np.linalg.norm(normal)
        d = n * lift + rng.normal(0, .16, 3) + (comb if comb is not None else 0)
        d /= np.linalg.norm(d)
        p, path = np.array(root, float), [np.array(root, float)]
        st = length / seg
        for i in range(seg):
            d = d + np.array([0, -gravity * .42, 0])
            d /= np.linalg.norm(d)
            q = self.out(p + d * st, pad * min(1, (i + 1) / 2))
            path.append(q)
            d = (q - p) / max(np.linalg.norm(q - p), 1e-6)
            p = q
        col = int(rng.integers(cols[0], cols[1] + 1))
        flip = rng.random() < .5
        roll = rng.normal(0, .5)
        base = len(self.P)
        shade = .82 + .18 * rng.random()
        for i, q in enumerate(path):
            t = path[min(i + 1, seg)] - path[max(i - 1, 0)]
            t /= max(np.linalg.norm(t), 1e-6)
            o = q - self.c
            o = o / max(np.linalg.norm(o), 1e-6)
            s = np.cross(t, o)
            if np.linalg.norm(s) < .05:
                s = np.cross(t, UP if abs(t[1]) < .9 else np.array([1.0, 0, 0]))
            s /= np.linalg.norm(s)
            s = s * math.cos(roll) + np.cross(t, s) * math.sin(roll)
            v = i / seg
            w = width * (.75 + .25 * min(1, v * 3))
            for k in (0, 1):
                self.P.append(q + s * (k - .5) * w)
                self.N.append(o * .85 + n * .15)
                self.U.append(((col + ((1 - k) if flip else k) * .96 + .02) / 8, v * .985 + .008))
                self.S.append(min(1, v * length / .32))
                self.C.append(shade * (.5 + .5 * min(1, v * 1.7)))
            if i:
                a = base + i * 2
                self.F += [(a - 2, a - 1, a), (a - 1, a + 1, a)]

    def strand(self, path, out, width, col, shade, tip=1.0, sway=None, roll=.3):
        """One lock along a given path. `out`: outward directions, used for the light and to lay the card flat."""
        rng, n = self.rng, len(path) - 1
        flip, r, base = rng.random() < .5, rng.normal(0, roll), len(self.P)
        for i, q in enumerate(path):
            t = path[min(i + 1, n)] - path[max(i - 1, 0)]
            t = t / max(np.linalg.norm(t), 1e-6)
            s = np.cross(t, out[i])
            s /= max(np.linalg.norm(s), 1e-6)
            s = s * math.cos(r) + np.cross(t, s) * math.sin(r)
            v = i / n
            for k in (0, 1):
                self.P.append(q + s * (k - .5) * width)
                self.N.append(out[i])
                self.U.append(((col + ((1 - k) if flip else k) * .96 + .02) / 8, v * .985 + .008))
                self.S.append(sway[i] if sway is not None else 0)
                self.C.append(shade * (.55 + .45 * min(1, v * 2.2)) * (1 - (1 - tip) * v))
            if i:
                a = base + i * 2
                self.F += [(a - 2, a - 1, a), (a - 1, a + 1, a)]

    def mass(self, n, centre, radius, keep, length, width, cols, curl=.007, turns=2.2, seg=5, part=0.0, sway=lambda p: 0.0, core=.9, free=-.25, floor=-1.0):
        """A body of curls: locks lie on a rounded volume and hang down along it, over a dark inner shell.
        keep(p) says where hair may be; length(p) is the length of a lock that starts at p."""
        rng, c, R = self.rng, np.asarray(centre, float), np.asarray(radius, float)
        for i in range(n):
            y = 1 - 2 * (i + .5) / n
            a, k = i * 2.39996 + rng.normal(0, .12), math.sqrt(1 - y * y)
            o = np.array([math.cos(a) * k, y, math.sin(a) * k]) + rng.normal(0, .06, 3)
            o /= np.linalg.norm(o)
            dep = rng.random() ** .6
            rr = R * (core + .05 + (1.0 - core) * dep)
            p = c + o * rr
            if o[1] < floor or not keep(p):
                continue
            L, st = length(p) * (.8 + .4 * rng.random()), 0
            st = L / seg
            path, outs, d = [p], [o], None
            for _ in range(seg):
                e = (p - c) / rr
                nr = e / rr
                nr /= np.linalg.norm(nr)
                t = np.array([0, -1.0, 0]) if d is not None and e[1] < free else np.array([(np.sign(e[0]) if part else e[0]) * (.9 if part else .8), -.75, e[2] * .8 - .1]) * [1, 1, 1]
                if not (d is not None and e[1] < free):
                    t = t - (t @ nr) * nr
                t = t / max(np.linalg.norm(t), 1e-6) + (d * .6 if d is not None else rng.normal(0, .25, 3))
                t /= np.linalg.norm(t)
                p, d = p + t * st, t
                k = np.linalg.norm((p - c) / rr)
                if k > 1 and e[1] > free:  # stay on the volume instead of flying off it
                    p = c + (p - c) / k
                path.append(p)
                outs.append(nr)
            ph, am = rng.random() * math.tau, curl * (.6 + .8 * rng.random())
            q = []
            for j, x in enumerate(path):
                th = ph + math.tau * turns * j / seg
                s = np.cross(outs[j], UP if abs(outs[j][1]) < .95 else np.array([1.0, 0, 0]))
                s /= np.linalg.norm(s)
                q.append(x + (outs[j] * math.cos(th) * .8 + s * math.sin(th)) * am)
            self.strand(q, outs, width * (.85 + .3 * rng.random()), int(rng.integers(cols[0], cols[1] + 1)), .5 + .5 * dep, sway=[sway(x) for x in q], roll=.14)
        # inner shell: closes the gaps between the locks
        nu, nv, base, idx = 20, 12, len(self.P), {}
        for j in range(nv + 1):
            for i in range(nu + 1):
                th, ph = math.pi * j / nv, math.tau * i / nu
                o = np.array([math.cos(ph) * math.sin(th), math.cos(th), math.sin(ph) * math.sin(th)])
                p = c + o * R * core * (1 + .035 * math.sin(ph * 5 + th * 7))
                idx[j, i] = len(self.P)
                self.P.append(p)
                self.N.append(o)
                self.U.append(((7 + .38 + .24 * (i % 2)) / 8, .12 + .5 * j / nv))
                self.S.append(sway(p))
                self.C.append(.3)
        for j in range(nv):
            for i in range(nu):
                q = [idx[j, i], idx[j, i + 1], idx[j + 1, i + 1], idx[j + 1, i]]
                if all(keep(self.P[x]) and self.P[x][1] > c[1] - R[1] * .62 for x in q):
                    self.F += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]

    def arrays(self):
        N = np.array(self.N)
        return (np.array(self.P), N / np.linalg.norm(N, axis=1, keepdims=True), np.array(self.U), np.array(self.F), np.array(self.S), np.array(self.C))


def sample(P, F, n, rng, keep=lambda p, q: True):
    """Points spread evenly over a surface, with their normals (simple dart throwing)."""
    a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]
    fn = np.cross(b - a, c - a)
    ar = np.linalg.norm(fn, axis=1)
    pr = ar / ar.sum()
    out, gap = [], math.sqrt(ar.sum() / 2 / n) * .72
    for _ in range(n * 30):
        f = rng.choice(len(F), p=pr)
        u, v = rng.random(2)
        if u + v > 1:
            u, v = 1 - u, 1 - v
        p = a[f] + (b[f] - a[f]) * u + (c[f] - a[f]) * v
        nn = fn[f] / max(ar[f], 1e-12)
        if keep(p, nn) and all(np.linalg.norm(p - q[0]) > gap for q in out):
            out.append((p, nn))
            if len(out) >= n:
                break
    return out
