"""Shared maths: distances, simplification, route numbers. Standard library only."""
import math

LAT0 = 43.0
KX = 111320 * math.cos(math.radians(LAT0))
KY = 110540


def dist_m(a, b):
    """a, b = [lon, lat, ...]"""
    return math.hypot((b[0] - a[0]) * KX, (b[1] - a[1]) * KY)


def length_m(c):
    return sum(dist_m(a, b) for a, b in zip(c[:-1], c[1:]))


def rdp(pts, eps=4.0):
    """Ramer-Douglas-Peucker in metres; keeps out-and-back tracks (start == end) intact."""
    if len(pts) < 3:
        return list(pts)
    a, b = pts[0], pts[-1]
    dx, dy = (b[0] - a[0]) * KX, (b[1] - a[1]) * KY
    L = math.hypot(dx, dy)
    dm, im = -1, 0
    for i in range(1, len(pts) - 1):
        p = pts[i]
        px, py = (p[0] - a[0]) * KX, (p[1] - a[1]) * KY
        d = abs(px * dy - py * dx) / L if L > 1 else math.hypot(px, py)
        if d > dm:
            dm, im = d, i
    if dm > eps:
        return rdp(pts[:im + 1], eps)[:-1] + rdp(pts[im:], eps)
    return [a, b]


def climb(eles, window=9):
    """Ascent and descent in metres after a moving-average (≈120 m on a 15 m step)."""
    n = len(eles)
    if n < 2:
        return 0, 0
    h = window // 2
    pad = [eles[0]] * h + list(eles) + [eles[-1]] * h
    sm = [sum(pad[i:i + window]) / window for i in range(n)]
    up = sum(max(0, b - a) for a, b in zip(sm[:-1], sm[1:]))
    down = sum(max(0, a - b) for a, b in zip(sm[:-1], sm[1:]))
    return up, down


def walk_hours(km, up, down):
    """MIDE-style: 4 km/h on the flat, 400 m/h up, 600 m/h down; the larger plus half the smaller."""
    th = km / 4.0
    tv = up / 400.0 + down / 600.0
    return max(th, tv) + min(th, tv) / 2


def fmt_time(h):
    q = round(h * 4) / 4
    hh, mm = int(q), int(round((q - int(q)) * 60))
    if hh == 0:
        return f'≈ {mm} min'
    return f'≈ {hh} h' + (f' {mm:02d}' if mm else '')


def difficulty(km, gain):
    if km <= 10 and gain <= 500:
        return 1
    if km <= 15 and gain <= 1000:
        return 2
    return 3


def fmt_top(m):
    m = int(round(m))
    return (f'{m // 1000}.{m % 1000:03d}' if m >= 1000 else str(m)) + ' m'


def numbers(track, kind):
    """km, gain, time, diff from a track [[lon,lat,ele],...] (elevations already on a ~15 m step or not)."""
    # densify to <= 15 m so the smoothing window means the same everywhere
    dc = []
    for a, b in zip(track[:-1], track[1:]):
        n = max(1, int(dist_m(a, b) // 15))
        for j in range(n):
            dc.append(a[2] + (b[2] - a[2]) * j / n)
    dc.append(track[-1][2])
    up, down = climb(dc)
    km = length_m(track) / 1000
    gain = int(round(up / 10) * 10)
    return dict(km=round(km, 1), gain=gain, time=fmt_time(walk_hours(km, up, down)), diff=difficulty(km, gain))
