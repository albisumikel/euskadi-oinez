"""Route each hike along signposted trails (OSM route=hiking relations: GR, PR, SL, Caminos) where possible.
Inputs: senderos json (from the browser), BRouter routes (start/vias/end and fallback line), MDT05 tiffs (wide bundle).
Output: routes_official.json {id: {c:[[lon,lat,ele]...], src:'marked'|'brouter', refs:[...], km, up, down}}"""
import json, math, sys, io
import numpy as np, networkx as nx, tifffile
from scipy.spatial import cKDTree

SEND, ROUTES, BUNDLES, OUT = sys.argv[1], sys.argv[2], sys.argv[3].split(','), sys.argv[4]
rels = json.load(open(SEND)); R = json.load(open(ROUTES))
LAT0 = 43.0; KX = 111320 * math.cos(math.radians(LAT0)); KY = 110540
def xy(lon, lat): return (lon * KX, lat * KY)

# ---- graph of signposted trails
G = nx.Graph(); edge_refs = {}
for r in rels:
    lab = (r['t']['ref'] or r['t']['name'])[:40]
    for w in r['w']:
        for a, b in zip(w[:-1], w[1:]):
            a, b = tuple(a), tuple(b)
            if a == b: continue
            d = math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY)
            G.add_edge(a, b, w=d)
            edge_refs.setdefault(frozenset((a, b)), set()).add(lab)
nodes = list(G.nodes); P = np.array([xy(*n) for n in nodes]); tree = cKDTree(P)
print('graph', G.number_of_nodes(), 'nodes', G.number_of_edges(), 'edges')

# ---- MDT05 from the bundles (largest coverage first)
dems = []
for B in BUNDLES:
    raw = open(B, 'rb').read(); hl = int(raw[:8]); head = json.loads(raw[8:8 + hl]); base = 8 + hl
    for p in head:
        if p['t'] != 'dem': continue
        t = tifffile.TiffFile(io.BytesIO(raw[base + p['off']: base + p['off'] + p['len']])); pg = t.pages[0]
        a = pg.asarray().astype(np.float32); a[(a < -100) | ~np.isfinite(a)] = np.nan
        sx, sy = pg.tags['ModelPixelScaleTag'].value[:2]; tie = pg.tags['ModelTiepointTag'].value
        dems.append((tie[3], tie[4], sx, sy, a))
    del raw
dems.sort(key=lambda d: -d[4].size)
def elev(lon, lat):
    for lon0, lat0, sx, sy, a in dems:
        c = (lon - lon0) / sx - .5; r = (lat0 - lat) / sy - .5
        if 0 <= c < a.shape[1] - 1 and 0 <= r < a.shape[0] - 1:
            c0, r0 = int(c), int(r); fc, fr = c - c0, r - r0
            v = (a[r0, c0] * (1 - fc) + a[r0, c0 + 1] * fc) * (1 - fr) + (a[r0 + 1, c0] * (1 - fc) + a[r0 + 1, c0 + 1] * fc) * fr
            if np.isfinite(v): return float(v)
    return None

def snap(lon, lat, maxd=250):
    d, i = tree.query(xy(lon, lat))
    return (nodes[i], d) if d <= maxd else (None, d)

def length(c): return sum(math.hypot((b[0] - a[0]) * KX, (b[1] - a[1]) * KY) for a, b in zip(c[:-1], c[1:]))

out = {}
for k, v in R.items():
    wps = v['wps']; bc = [[p[0], p[1]] for p in v['c']]; brl = length(bc)
    # cut the BRouter line at each waypoint (monotonic nearest index), one sub-line per leg
    bt = np.array([xy(p[0], p[1]) for p in bc]); cut = [0]
    for w in wps[1:-1]:
        q = np.array(xy(w[2], w[1])); start = cut[-1]
        d = np.hypot(*(bt[start:] - q).T); cut.append(start + int(np.argmin(d)))
    cut.append(len(bc) - 1)
    sn = [snap(w[2], w[1]) for w in wps]
    c = []; refs = set(); marked_m = 0
    for i in range(len(wps) - 1):
        leg_b = bc[cut[i]:cut[i + 1] + 1] if cut[i + 1] > cut[i] else [bc[cut[i]]]
        lb = length(leg_b) if len(leg_b) > 1 else 0
        a, da = sn[i]; b, db = sn[i + 1]; use = None
        if a is not None and b is not None and a != b and nx.has_path(G, a, b):
            seg = nx.shortest_path(G, a, b, weight='w')
            leg_m = [list(p) for p in seg]
            if da > 15: leg_m = [[wps[i][2], wps[i][1]]] + leg_m
            if db > 15: leg_m = leg_m + [[wps[i + 1][2], wps[i + 1][1]]]
            lm = length(leg_m)
            if lb == 0 or 0.7 * lb <= lm <= 1.3 * lb:
                use = leg_m; marked_m += lm
                for x, y in zip(seg[:-1], seg[1:]): refs |= edge_refs.get(frozenset((x, y)), set())
        if use is None and len(leg_b) > 2:
            # keep the leg's ends, run the stretch in between on the signposted network where the line meets it
            dd, ii = tree.query(np.array([xy(p[0], p[1]) for p in leg_b]))
            near = np.where(dd < 30)[0]
            if len(near) >= 2 and near[-1] > near[0]:
                ia, ib = near[0], near[-1]; na, nb = nodes[ii[ia]], nodes[ii[ib]]
                if na != nb and nx.has_path(G, na, nb):
                    seg = nx.shortest_path(G, na, nb, weight='w'); mid = [list(p) for p in seg]
                    lm = length(mid); lo = length(leg_b[ia:ib + 1])
                    if lo > 200 and 0.7 * lo <= lm <= 1.3 * lo:
                        use = leg_b[:ia] + mid + leg_b[ib + 1:]; marked_m += lm
                        for x, y in zip(seg[:-1], seg[1:]): refs |= edge_refs.get(frozenset((x, y)), set())
        leg = use if use else leg_b
        if c and leg and c[-1] == leg[0]: leg = leg[1:]
        c += leg
    total = length(c) or 1
    share = marked_m / total
    src = 'marked' if share > 0.85 else ('mixed' if share > 0.15 else 'brouter')
    refs = {r for r in refs if r.strip()}
    # densify to <= 15 m steps, then elevation from MDT05 (BRouter's own as fallback)
    dc = []
    for a, b in zip(c[:-1], c[1:]):
        n = max(1, int(math.hypot((b[0] - a[0]) * KX, (b[1] - a[1]) * KY) // 15))
        for j in range(n): dc.append([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n])
    dc.append(c[-1])
    e = [elev(p[0], p[1]) for p in dc]
    miss = sum(x is None for x in e)
    if miss:
        bt = cKDTree(np.array([xy(p[0], p[1]) for p in v['c']]))
        for i, x in enumerate(e):
            if x is None: e[i] = v['c'][bt.query(xy(*dc[i]))[1]][2]
    e = np.array(e, np.float32)
    es = np.convolve(np.pad(e, 4, mode='edge'), np.ones(9) / 9, mode='valid')     # ~120 m smoothing window
    d = np.diff(es); up = float(d[d > 0].sum()); down = float(-d[d < 0].sum())
    km = length(dc) / 1000
    out[k] = dict(c=[[round(p[0], 5), round(p[1], 5), int(round(z))] for p, z in zip(dc, e)], src=src, share=round(share, 2), refs=sorted(refs)[:6],
                  km=round(km, 2), up=round(up), down=round(down))
    print(f"{k:13s} {src:7s} {share:4.0%} {km:5.1f} km (brouter {brl/1000:5.1f}) +{up:5.0f} {', '.join(sorted(refs))[:70]}")
json.dump(out, open(OUT, 'w'))
