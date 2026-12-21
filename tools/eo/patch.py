"""Detail patch for one route: PNOA orthophoto (WMTS tiles) + MDT elevation (WCS GeoTIFF) -> texture + height grid,
in the same format the page already uses (hd/index.json 'ortho' / 'wide' / 'pack'). Needs numpy, opencv, tifffile."""
import io, json, math, os
import numpy as np, cv2, tifffile

HERE = os.path.dirname(os.path.abspath(__file__))
MAXTEX = 4096
STEP = 8

_topo = json.load(open(f'{HERE}/provincias_es_atlas.json'))
_sx, _sy = _topo['transform']['scale']; _tx, _ty = _topo['transform']['translate']
_arcs = []
for a in _topo['arcs']:
    x = y = 0; pts = []
    for dx, dy in a:
        x += dx; y += dy; pts.append((x * _sx + _tx, y * _sy + _ty))
    _arcs.append(pts)


def _ring(ix):
    pts = []
    for i in ix:
        a = _arcs[i] if i >= 0 else _arcs[~i][::-1]
        pts.extend(a if not pts else a[1:])
    return pts


EUS = []
for g in _topo['objects']['provinces']['geometries']:
    if g['id'] in ('01', '20', '48'):
        EUS += [_ring(r) for r in g['arcs']] if g['type'] == 'Polygon' else [_ring(r) for p in g['arcs'] for r in p]


def merc(lon, lat, z):
    N = 2 ** z * 256; s = math.sin(math.radians(lat))
    return (lon + 180) / 360 * N, (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * N


def inv(px, py, z):
    N = 2 ** z * 256
    return px / N * 360 - 180, np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * py / N))))


def tile_range(bbox, z, margin_m, nmin, nmax):
    """bbox = (s, w, n, e) in degrees -> x0, x1, y0, y1 (inclusive) tiles, centred, clamped to nmin..nmax tiles a side"""
    s, w, n, e = bbox
    dlat = margin_m / 110540; dlon = margin_m / (111320 * math.cos(math.radians((s + n) / 2)))
    xa, ya = merc(w - dlon, n + dlat, z); xb, yb = merc(e + dlon, s - dlat, z)
    out = []
    for a, b in ((xa / 256, xb / 256), (ya / 256, yb / 256)):
        c = (a + b) / 2; k = min(nmax, max(nmin, int(math.ceil(b - a))))
        lo = int(math.floor(c - k / 2)); out += [lo, lo + k - 1]
    return out[0], out[1], out[2], out[3]


def tile_bbox(x0, x1, y0, y1, z, pad=0.003):
    w, n = inv(x0 * 256, y0 * 256, z); e, s = inv((x1 + 1) * 256, (y1 + 1) * 256, z)
    return float(s) - pad, float(w) - pad, float(n) + pad, float(e) + pad


def read_dem(tiff_bytes):
    t = tifffile.TiffFile(io.BytesIO(tiff_bytes)); pg = t.pages[0]
    a = pg.asarray().astype(np.float32)
    if a.ndim == 3: a = a[..., 0]
    scx, scy = pg.tags['ModelPixelScaleTag'].value[:2]; tie = pg.tags['ModelTiepointTag'].value
    return dict(a=a, lon0=tie[3], lat0=tie[4], sx=scx, sy=scy)


def dem_at(dem, lon, lat):
    a = dem['a']; c = (lon - dem['lon0']) / dem['sx'] - .5; r = (dem['lat0'] - lat) / dem['sy'] - .5
    if not (0 <= c < a.shape[1] - 1 and 0 <= r < a.shape[0] - 1): return None
    c0, r0 = int(c), int(r); fc, fr = c - c0, r - r0
    v = (a[r0, c0] * (1 - fc) + a[r0, c0 + 1] * fc) * (1 - fr) + (a[r0 + 1, c0] * (1 - fc) + a[r0 + 1, c0 + 1] * fc) * fr
    return float(v) if np.isfinite(v) and v > -100 else None


def build(img_bgr, z, x0t, y0t, dem, meta, band):
    """Returns (texture BGR, height-grid PNG array, index entry) like tools/build3.py did."""
    im = img_bgr; H, W = im.shape[:2]; F = 2 ** (11 - z)
    x0, y0 = x0t * 256, y0t * 256
    d = dem['a'].copy(); d[(d < -100) | ~np.isfinite(d)] = 0
    d = cv2.GaussianBlur(d, (0, 0), 1.0)
    gw, gh = W // STEP + 1, H // STEP + 1
    gx, gy = np.meshgrid(np.arange(gw) * STEP + x0, np.arange(gh) * STEP + y0)
    lon, lat = inv(gx.astype(np.float64), gy.astype(np.float64), z)
    mapx = ((lon - dem['lon0']) / dem['sx'] - 0.5).astype(np.float32)
    mapy = ((dem['lat0'] - lat) / dem['sy'] - 0.5).astype(np.float32)
    h = cv2.remap(d, mapx, mapy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    m = np.zeros((gh, gw), np.uint8)
    for r in EUS:
        q = np.array([merc(lo, la, z) for lo, la in r]); q = (q - [x0, y0]) / STEP
        cv2.fillPoly(m, [np.round(q * 8).astype(np.int32)], 255, lineType=cv2.LINE_AA, shift=3)
    eus = cv2.GaussianBlur((m > 127).astype(np.float32), (0, 0), 1.0)
    sea = h <= 0.2
    real = np.where(sea, -60.0, h + 140.0)
    over = np.where(sea, -60.0, (np.maximum(h, 0) * 0.10 + 10) * (1 - eus) + (np.maximum(h, 0) + 140) * eus)
    yy, xx = np.mgrid[0:gh, 0:gw].astype(np.float32)

    def edge(a, n):
        tt = np.clip(np.minimum(a, n - 1 - a) / (n * 0.09), 0, 1); return tt * tt * (3 - 2 * tt)
    w = edge(xx, gw) * edge(yy, gh) if band else np.ones_like(xx)
    hm = real * w + over * (1 - w)
    v = np.clip(np.round(hm).astype(np.int32) + 1000, 0, 65535)
    hp = np.zeros((gh, gw, 3), np.uint8); hp[..., 2] = v >> 8; hp[..., 1] = v & 255
    tex = im
    if max(W, H) > MAXTEX:
        s = MAXTEX / max(W, H); tex = cv2.resize(im, (int(W * s), int(H * s)), interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(tex, cv2.COLOR_BGR2LAB)
    lab[..., 0] = cv2.createCLAHE(clipLimit=1.6, tileGridSize=(8, 8)).apply(lab[..., 0])
    tex = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
    lut = np.clip(((np.arange(256) / 255.0) ** 0.82) * 255, 0, 255).astype(np.uint8)
    tex = cv2.LUT(tex, lut)
    hsv = cv2.cvtColor(tex, cv2.COLOR_BGR2HSV).astype(np.float32); hsv[..., 1] *= 1.12
    tex = cv2.cvtColor(np.clip(hsv, 0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR)
    tex = np.clip(tex.astype(np.float32) * [0.97, 1.0, 1.04], 0, 255).astype(np.uint8)
    if sea.any():
        sm = cv2.resize(sea.astype(np.float32), (tex.shape[1], tex.shape[0]), interpolation=cv2.INTER_LINEAR)
        sm = cv2.GaussianBlur(sm, (0, 0), 3)
        dist = cv2.distanceTransform((sm > 0.5).astype(np.uint8), cv2.DIST_L2, 5) * (W / tex.shape[1]) * (1.75 * 2 ** (16 - z)) / 56
        dd = np.clip(dist / 180, 0, 1)[..., None]
        seac = np.array([208, 210, 186], np.float32) * (1 - dd) + np.array([192, 186, 150], np.float32) * dd
        a3 = (np.clip(sm, 0, 1) * 0.9)[..., None]
        tex = (tex.astype(np.float32) * (1 - a3) + seac * a3).astype(np.uint8)
    entry = dict(x=x0 * F - meta['x0'] * 256 - meta['cx'], y=y0 * F - meta['y0'] * 256 - meta['cy'],
                 w=W * F, h=H * F, mw=gw, mh=gh, hmin=float(h[~sea].min()) if (~sea).any() else 0, hmax=float(h.max()))
    return tex, hp, entry


def stack(ims):
    Wd = max(i.shape[1] for i in ims); Hd = sum(i.shape[0] for i in ims)
    out = np.zeros((Hd, Wd, 3), np.uint8); y = 0; pos = []
    for i in ims:
        out[y:y + i.shape[0], :i.shape[1]] = i; pos.append([y, i.shape[1], i.shape[0]]); y += i.shape[0]
    return out, pos
