"""Bake the Euskadi relief: terrarium DEM (z11, x 1003-1014, y 748-757) -> relief.jpg + height.bin + meta.json"""
import json, math, sys
import numpy as np, cv2

Z, X0, Y0 = 11, 1003, 748
SRC = sys.argv[1]
OUT = sys.argv[2]

img = cv2.imread(SRC, cv2.IMREAD_UNCHANGED)[:, :, :3][:, :, ::-1].astype(np.float32)  # RGB
h = img[:, :, 0] * 256 + img[:, :, 1] + img[:, :, 2] / 256 - 32768
H, W = h.shape
N = 2 ** Z * 256

def lonlat_to_px(lon, lat):
    x = (lon + 180) / 360 * N - X0 * 256
    s = math.sin(math.radians(lat))
    y = (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * N - Y0 * 256
    return x, y

lat_c = 42.95
m_per_px = 40075016.686 * math.cos(math.radians(lat_c)) / N

# ---- sea: low pixels connected to the top edge
low = (h <= 0.5).astype(np.uint8)
n, lab = cv2.connectedComponents(low, connectivity=4)
top = set(np.unique(lab[0, :])) - {0}
sea = np.isin(lab, list(top))
land = ~sea

# ---- Euskadi polygon from es-atlas (lon/lat topojson)
topo = json.load(open('node_modules/es-atlas/es/provinces.json'))
sx, sy = topo['transform']['scale']; tx, ty = topo['transform']['translate']
arcs = []
for a in topo['arcs']:
    x = y = 0; pts = []
    for dx, dy in a:
        x += dx; y += dy; pts.append((x * sx + tx, y * sy + ty))
    arcs.append(pts)

def ring(idx):
    pts = []
    for i in idx:
        a = arcs[i] if i >= 0 else arcs[~i][::-1]
        pts.extend(a if not pts else a[1:])
    return pts

def geom_rings(g):
    if g['type'] == 'Polygon':
        return [ring(r) for r in g['arcs']]
    return [ring(r) for p in g['arcs'] for r in p]

SCALE = 4  # supersample polygon raster for clean edges
prov = {}
for g in topo['objects']['provinces']['geometries']:
    if g['id'] in ('01', '20', '48', '31', '39', '09', '26'):
        prov[g['id']] = geom_rings(g)

def raster(rings, scale=1):
    m = np.zeros((H * scale, W * scale), np.uint8)
    polys = [np.array([lonlat_to_px(lo, la) for lo, la in r], np.float64) * scale for r in rings]
    cv2.fillPoly(m, [np.round(p * 8).astype(np.int32) for p in polys], 255, lineType=cv2.LINE_AA, shift=3)
    return m

eus_poly = np.zeros((H, W), np.uint8)
for pid in ('01', '20', '48'):
    eus_poly = np.maximum(eus_poly, raster(prov[pid]))
poly_b = eus_poly > 127
# the atlas coast is coarse (~180 m): let the DEM coastline win near the sea
near_sea = cv2.dilate(sea.astype(np.uint8), np.ones((15, 15), np.uint8)) > 0
grown = cv2.dilate(poly_b.astype(np.uint8), np.ones((11, 11), np.uint8)) > 0
eus = (poly_b | (grown & near_sea)) & land
# drop specks
n, lab, st, _ = cv2.connectedComponentsWithStats(eus.astype(np.uint8), connectivity=4)
keep = np.zeros(n, bool); keep[1:] = st[1:, cv2.CC_STAT_AREA] > 4000
eus = keep[lab]

# ---- hillshade
hz = cv2.GaussianBlur(h, (0, 0), 0.8)
gy, gx = np.gradient(hz, m_per_px)
def shade(az, alt, ex=2.2):
    az, alt = math.radians(az), math.radians(alt)
    slope = np.arctan(ex * np.hypot(gx, gy))
    aspect = np.arctan2(-gx, gy)
    return np.clip(np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect - math.pi / 2), 0, 1)
hs = 0.55 * shade(315, 40) + 0.25 * shade(270, 55) + 0.20 * shade(0, 60)
hs = hs / np.percentile(hs[land], 97)
hs = np.clip(hs, 0, 1.15)

# ---- hypsometric tint (Euskadi)
stops = [(-10, (168, 186, 134)), (150, (156, 177, 118)), (450, (134, 158, 99)), (800, (165, 160, 104)),
         (1100, (168, 140, 98)), (1350, (190, 176, 150)), (1600, (226, 220, 206))]
def ramp(v):
    out = np.zeros(v.shape + (3,), np.float32)
    xs = [s[0] for s in stops]
    for c in range(3):
        out[..., c] = np.interp(v, xs, [s[1][c] for s in stops])
    return out
tint = ramp(hz)
eus_rgb = tint * (0.35 + 0.75 * hs[..., None])

# neighbours: paper with soft relief
paper = np.array([236, 228, 211], np.float32)
nb_rgb = paper * (0.80 + 0.22 * hs[..., None])

# sea: depth tint + soft shading near coast
dist = cv2.distanceTransform(sea.astype(np.uint8), cv2.DIST_L2, 5)
d = np.clip(dist / 180, 0, 1)[..., None]
sea_rgb = np.array([186, 210, 208], np.float32) * (1 - d) + np.array([150, 186, 192], np.float32) * d
shore = np.exp(-dist / 4)[..., None]
sea_rgb = sea_rgb * (1 - 0.35 * shore) + np.array([226, 236, 228], np.float32) * 0.35 * shore

e = cv2.GaussianBlur(eus.astype(np.float32), (0, 0), 0.7)[..., None]
rgb = nb_rgb * (1 - e) + eus_rgb * e
s = cv2.GaussianBlur(sea.astype(np.float32), (0, 0), 0.7)[..., None]
rgb = rgb * (1 - s) + sea_rgb * s

# ---- lines: coastline, province borders (dashed), Euskadi outline
img_o = np.clip(rgb, 0, 255).astype(np.uint8)[:, :, ::-1].copy()  # BGR
coast = cv2.Canny(sea.astype(np.uint8) * 255, 50, 150)
img_o[coast > 0] = (img_o[coast > 0] * 0.55 + np.array([120, 110, 80]) * 0.45).astype(np.uint8)

def draw_rings(rings, color, thick, dash=None):
    for r in rings:
        p = np.array([lonlat_to_px(lo, la) for lo, la in r])
        segs = []
        if dash:
            # cut polyline into dashes by length
            acc = 0; on = True; cur = [p[0]]
            for a, b in zip(p[:-1], p[1:]):
                L = np.hypot(*(b - a)); t0 = 0
                while t0 < L:
                    step = min(L - t0, (dash[0] if on else dash[1]) - acc)
                    q = a + (b - a) * ((t0 + step) / L)
                    if on: cur.append(q)
                    acc += step; t0 += step
                    if acc >= (dash[0] if on else dash[1]) - 1e-9:
                        if on and len(cur) > 1: segs.append(np.array(cur))
                        on = not on; acc = 0; cur = [q]
            if on and len(cur) > 1: segs.append(np.array(cur))
        else:
            segs = [p]
        for sgm in segs:
            ok = (sea[np.clip(sgm[:, 1].astype(int), 0, H - 1), np.clip(sgm[:, 0].astype(int), 0, W - 1)] == 0)
            # skip segments lying in the sea (atlas coast)
            if ok.mean() < 0.5: continue
            cv2.polylines(img_o, [np.round(sgm * 16).astype(np.int32)], False, color, thick, cv2.LINE_AA, shift=4)

# internal Euskadi province borders: draw only where the province edge is inside Euskadi land and not coast
for pid in ('01', '20', '48'):
    draw_rings(prov[pid], (60, 66, 80), 3, dash=(12, 7))
# Euskadi outline from mask
cnts, _ = cv2.findContours(eus.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
outline = np.zeros((H, W), np.uint8)
cv2.drawContours(outline, cnts, -1, 255, 3, cv2.LINE_AA)
outline[cv2.dilate(sea.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0] = 0
a = (outline.astype(np.float32) / 255)[..., None]
img_o = (img_o * (1 - 0.75 * a) + np.array([45, 52, 64]) * 0.75 * a).astype(np.uint8)

# fade the frame's edges into the page's paper colour
CX, CY, CW, CH = 240, 0, 2700, 2304
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
xx -= CX; yy -= CY
def edgew(a, n, f):
    t = np.minimum(a, n - 1 - a) / (n * f)
    t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)
ew = (edgew(xx, CW, .08) * edgew(yy, CH, .08))
ew = np.where(eus, 1.0, ew)[..., None]
img_o = (img_o * ew + np.array([211, 228, 236], np.float32) * (1 - ew)).astype(np.uint8)
EW_MESH = ew[..., 0]

# subtle paper grain
rng = np.random.default_rng(3)
grain = rng.normal(0, 3.2, (H, W)).astype(np.float32)
img_o = np.clip(img_o.astype(np.float32) + grain[..., None], 0, 255).astype(np.uint8)
img_o = img_o[CY:CY+CH, CX:CX+CW]
cv2.imwrite(f'{OUT}/relief.jpg', img_o, [cv2.IMWRITE_JPEG_QUALITY, 84, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])

# ---- mesh heights (every STEP px): Euskadi raised as a plinth, neighbours low, sea below
STEP = 4
ef = cv2.GaussianBlur(eus.astype(np.float32), (0, 0), 1.6)
hm = np.where(sea, -60.0, np.maximum(h, 0) * 0.10 + 10)
hm = hm * (1 - ef) + (np.maximum(h, 0) + 140) * ef
hm = hm * EW_MESH + 0 * (1 - EW_MESH)
hm = hm[CY:CY+CH, CX:CX+CW]
hm = cv2.resize(hm, (CW // STEP, CH // STEP), interpolation=cv2.INTER_AREA)
mh, mw = hm.shape
hm.astype('<i2').tofile(f'{OUT}/height.bin')

meta = dict(z=Z, x0=X0, y0=Y0, cx=CX, cy=CY, w=CW, h=CH, step=STEP, mw=mw, mh=mh, mPerPx=m_per_px,
            maxElev=float(h[eus].max()))
json.dump(meta, open(f'{OUT}/meta.json', 'w'))
print(meta, 'eus px', eus.sum(), 'max', h[eus].max())
cv2.imwrite('/home/claude/build/preview.jpg', cv2.resize(img_o, (CW // 3, CH // 3)))
