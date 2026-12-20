"""Hike detail patches from IGN data, read from the bundle the browser saved:
 PNOA orthophoto (z16 tiles, ~1.75 m/px here) + MDT05 elevation (5 m, EPSG:4258 GeoTIFF).
Writes site/hd/o_<id>.jpg (texture) and site/hd/o_<id>_h.png (heights every 8 texture px, ~14 m)
and adds an 'ortho' section to site/hd/index.json with each patch's place in the z11 overview frame."""
import io, json, math, sys
import numpy as np, cv2, tifffile

BUNDLE, SITE = sys.argv[1], sys.argv[2]
PRE = sys.argv[3] if len(sys.argv) > 3 else 'o'; KEY = sys.argv[4] if len(sys.argv) > 4 else 'ortho'; BAND = (sys.argv[5] if len(sys.argv) > 5 else 'band') == 'band'
raw = open(BUNDLE, 'rb').read()
hl = int(raw[:8]); head = json.loads(raw[8:8 + hl]); base = 8 + hl
meta = json.load(open(f'{SITE}/meta.json'))
idx = json.load(open(f'{SITE}/hd/index.json'))
MAXTEX = 4096; STEP = 8

# Euskadi polygon for the plinth formula in the blend band
topo = json.load(open('/home/claude/build/node_modules/es-atlas/es/provinces.json'))
sx, sy = topo['transform']['scale']; tx, ty = topo['transform']['translate']
arcs = []
for a in topo['arcs']:
    x = y = 0; pts = []
    for dx, dy in a:
        x += dx; y += dy; pts.append((x * sx + tx, y * sy + ty))
    arcs.append(pts)
def ring(ix):
    pts = []
    for i in ix:
        a = arcs[i] if i >= 0 else arcs[~i][::-1]
        pts.extend(a if not pts else a[1:])
    return pts
EUS = []
for g in topo['objects']['provinces']['geometries']:
    if g['id'] in ('01', '20', '48'):
        EUS += [ring(r) for r in g['arcs']] if g['type'] == 'Polygon' else [ring(r) for p in g['arcs'] for r in p]

def merc(lon, lat, z):
    N = 2 ** z * 256; s = math.sin(math.radians(lat))
    return (lon + 180) / 360 * N, (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * N
def inv(px, py, z):
    N = 2 ** z * 256
    return px / N * 360 - 180, np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * py / N))))

parts = {}
for p in head:
    parts.setdefault(p['k'], {})[p['t']] = p
def blob(p): return raw[base + p['off']: base + p['off'] + p['len']]

out = {}
for k, pp in parts.items():
    if 'dem' not in pp:
        print(k, 'no elevation in this bundle, skipped'); continue
    im = cv2.imdecode(np.frombuffer(blob(pp['img']), np.uint8), cv2.IMREAD_COLOR)
    H, W = im.shape[:2]
    Z = pp['img'].get('z', 16); F = 2 ** (11 - Z)
    x0, y0 = pp['img']['x0'] * 256, pp['img']['y0'] * 256
    # --- elevation on the mesh grid (every STEP texture px)
    t = tifffile.TiffFile(io.BytesIO(blob(pp['dem'])))
    dem = t.pages[0].asarray().astype(np.float32)
    tags = t.pages[0].tags
    scx, scy = tags['ModelPixelScaleTag'].value[:2]
    tie = tags['ModelTiepointTag'].value
    lon0, lat0 = tie[3], tie[4]
    dem[(dem < -100) | ~np.isfinite(dem)] = 0
    dem = cv2.GaussianBlur(dem, (0, 0), 1.0)
    gw, gh = W // STEP + 1, H // STEP + 1
    gx, gy = np.meshgrid(np.arange(gw) * STEP + x0, np.arange(gh) * STEP + y0)
    lon, lat = inv(gx.astype(np.float64), gy.astype(np.float64), Z)
    mapx = ((lon - lon0) / scx - 0.5).astype(np.float32)
    mapy = ((lat0 - lat) / scy - 0.5).astype(np.float32)
    h = cv2.remap(dem, mapx, mapy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    # Euskadi mask on the grid, for the overview's plinth formula
    m = np.zeros((gh, gw), np.uint8)
    for r in EUS:
        q = np.array([merc(lo, la, Z) for lo, la in r]); q = (q - [x0, y0]) / STEP
        cv2.fillPoly(m, [np.round(q * 8).astype(np.int32)], 255, lineType=cv2.LINE_AA, shift=3)
    eus = cv2.GaussianBlur((m > 127).astype(np.float32), (0, 0), 1.0)
    sea = h <= 0.2
    real = np.where(sea, -60.0, h + 140.0)                               # true shape inside the patch
    over = np.where(sea, -60.0, (np.maximum(h, 0) * 0.10 + 10) * (1 - eus) + (np.maximum(h, 0) + 140) * eus)  # overview formula
    yy, xx = np.mgrid[0:gh, 0:gw].astype(np.float32)
    def edge(a, n):
        tt = np.clip(np.minimum(a, n - 1 - a) / (n * 0.09), 0, 1); return tt * tt * (3 - 2 * tt)
    w = edge(xx, gw) * edge(yy, gh) if BAND else np.ones_like(xx)
    hm = real * w + over * (1 - w)
    v = np.clip(np.round(hm).astype(np.int32) + 1000, 0, 65535)
    hp = np.zeros((gh, gw, 3), np.uint8); hp[..., 2] = v >> 8; hp[..., 1] = v & 255
    cv2.imwrite(f'{SITE}/hd/{PRE}_{k}_h.png', hp)
    # --- texture: a touch of contrast, capped at 4096 px
    tex = im
    if max(W, H) > MAXTEX:
        s = MAXTEX / max(W, H); tex = cv2.resize(im, (int(W * s), int(H * s)), interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(tex, cv2.COLOR_BGR2LAB); l = lab[..., 0]
    lab[..., 0] = cv2.createCLAHE(clipLimit=1.6, tileGridSize=(8, 8)).apply(l)
    tex = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
    lut = np.clip(((np.arange(256) / 255.0) ** 0.82) * 255, 0, 255).astype(np.uint8)   # lift shadows
    tex = cv2.LUT(tex, lut)
    hsv = cv2.cvtColor(tex, cv2.COLOR_BGR2HSV).astype(np.float32); hsv[..., 1] *= 1.12
    tex = cv2.cvtColor(np.clip(hsv, 0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR)
    tex = np.clip(tex.astype(np.float32) * [0.97, 1.0, 1.04], 0, 255).astype(np.uint8)  # a little warmer
    # sea: repaint in the overview's sea colours so the coast reads the same inside and outside the patch
    if sea.any():
        sm = cv2.resize(sea.astype(np.float32), (tex.shape[1], tex.shape[0]), interpolation=cv2.INTER_LINEAR)
        sm = cv2.GaussianBlur(sm, (0, 0), 3)
        dist = cv2.distanceTransform((sm > 0.5).astype(np.uint8), cv2.DIST_L2, 5) * (W / tex.shape[1]) * (1.75 * 2 ** (16 - Z)) / 56
        d = np.clip(dist / 180, 0, 1)[..., None]
        seac = np.array([208, 210, 186], np.float32) * (1 - d) + np.array([192, 186, 150], np.float32) * d   # BGR
        a3 = (np.clip(sm, 0, 1) * 0.9)[..., None]
        tex = (tex.astype(np.float32) * (1 - a3) + seac * a3).astype(np.uint8)
    cv2.imwrite(f'{SITE}/hd/{PRE}_{k}.jpg', tex, [cv2.IMWRITE_JPEG_QUALITY, 80, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
    out[k] = dict(x=x0 * F - meta['x0'] * 256 - meta['cx'], y=y0 * F - meta['y0'] * 256 - meta['cy'],
                  w=W * F, h=H * F, mw=gw, mh=gh, hmin=float(h[~sea].min()) if (~sea).any() else 0, hmax=float(h.max()))
    print(f'{k:13s} tex {tex.shape[1]}x{tex.shape[0]} grid {gw}x{gh} dem {dem.shape} {h.min():.0f}..{h.max():.0f} m')
idx.setdefault(KEY, {}).update(out)
json.dump(idx, open(f'{SITE}/hd/index.json', 'w'))
