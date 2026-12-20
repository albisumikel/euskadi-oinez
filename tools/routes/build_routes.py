"""routes json from BRouter -> site/routes.json (simplified lines with elevation) + new_hikes.json (content + computed stats)"""
import json, math, sys
sys.path.insert(0, '/home/claude/build/routes')
from new_hikes import NEW, TYPES, DIFF_OVERRIDE

SRC, SITE = sys.argv[1], sys.argv[2]
R = json.load(open(SRC))
SUM = [1,1,1,2,2,2,2,2,2,2,2,1]; COAST = [1,1,2,2,2,2,1,1,2,2,2,1]; ALL = [1,1,2,2,2,2,2,2,2,2,2,1]
MONTHS = dict(SUM=SUM, COAST=COAST, ALL=ALL)

def xy(p, lat0):
    return (p[0] * 111320 * math.cos(math.radians(lat0)), p[1] * 110540)

def rdp(pts, eps, lat0):
    if len(pts) < 3: return pts
    P = [xy(p, lat0) for p in pts]
    keep = [False] * len(pts); keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = P[a]; bx, by = P[b]; dx, dy = bx - ax, by - ay; L = math.hypot(dx, dy)
        best, bi = -1, -1
        for i in range(a + 1, b):
            d = math.hypot(P[i][0] - ax, P[i][1] - ay) if L < 1 else abs(dy * (P[i][0] - ax) - dx * (P[i][1] - ay)) / L
            if d > best: best, bi = d, i
        if best > eps:
            keep[bi] = True; stack += [(a, bi), (bi, b)]
    return [p for p, k in zip(pts, keep) if k]

def stats(c):
    lat0 = c[0][1]
    dist = 0; up = down = 0
    # elevation smoothing (moving average over ~5 points) before summing gain
    e = [p[2] for p in c]
    es = [sum(e[max(0, i - 2):i + 3]) / len(e[max(0, i - 2):i + 3]) for i in range(len(e))]
    for i in range(1, len(c)):
        a, b = xy(c[i - 1], lat0), xy(c[i], lat0)
        dist += math.hypot(b[0] - a[0], b[1] - a[1])
        d = es[i] - es[i - 1]
        if d > 0: up += d
        else: down -= d
    return dist / 1000, up, down

def fmt_time(h):
    q = round(h * 4) / 4
    hh, mm = int(q), int(round((q - int(q)) * 60))
    if hh == 0: return f'≈ {mm} min'
    return f'≈ {hh} h' + (f' {mm:02d}' if mm else '')

out = {}
for k, v in R.items():
    c = v['c']
    s = rdp(c, 6, c[0][1])
    out[k] = [[p[0], p[1], p[2]] for p in s]
json.dump(out, open(f'{SITE}/routes.json', 'w'), separators=(',', ':'))

new = []
for h in NEW:
    km, up, down = stats(R[h['id']]['c'])
    th = km / 4.0; tv = up / 400 + down / 600
    t = max(th, tv) + min(th, tv) / 2
    gain = int(round(up / 10) * 10)
    diff = 1 if km <= 10 and gain <= 500 else (2 if km <= 15 and gain <= 1000 else 3)
    diff = DIFF_OVERRIDE.get(h['id'], diff)
    wp = R[h['id']]['wps'][1]
    d = dict(h)
    d.update(km=round(km, 1), gain=gain, time=fmt_time(t), diff=diff, type=TYPES.get(h['id'], 'oab'),
             months=MONTHS[h['months']] if isinstance(h['months'], str) else h['months'],
             ll=[wp[1], wp[2]], calc=True,
             src=[['OpenStreetMap', f'https://www.openstreetmap.org/#map=14/{wp[1]:.4f}/{wp[2]:.4f}']])
    new.append(d)
    print(f"{h['id']:12s} {km:5.1f} km +{gain:4d} m {d['time']:10s} diff {diff} {d['type']}")
json.dump(new, open('/home/claude/build/routes/new_hikes.json', 'w'), ensure_ascii=False)
print('routes points', sum(len(v) for v in out.values()))
