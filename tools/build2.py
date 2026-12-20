"""Fine relief from the bundle the browser saved:
 - global z12 (28 m/px): relief split in 2x2 JPEG blocks + one height grid (step 6 px = 168 m)
 - one patch per hike at z14 (7 m/px): relief JPEG + height PNG (step 2 px = 14 m)
Colours, plinth and edge fade match build.py so the patches sit seamlessly on the overview."""
import json, math, sys, os
import numpy as np, cv2

BUNDLE, OUT = sys.argv[1], sys.argv[2]
os.makedirs(f'{OUT}/hd', exist_ok=True)
raw = open(BUNDLE, 'rb').read()
hl = int(raw[:8]); head = json.loads(raw[8:8 + hl]); base = 8 + hl
meta11 = json.load(open(f'{OUT}/meta.json'))
X0_11, Y0_11, CX11, CY11 = meta11['x0'], meta11['y0'], meta11['cx'], meta11['cy']

def decode(part):
    buf = np.frombuffer(raw[base + part['off']: base + part['off'] + part['len']], np.uint8)
    img = cv2.imdecode(buf, cv2.IMREAD_UNCHANGED)[:, :, :3][:, :, ::-1].astype(np.float32)
    return img[:, :, 0] * 256 + img[:, :, 1] + img[:, :, 2] / 256 - 32768

# ---------- Euskadi polygon (lon/lat) ----------
topo = json.load(open('/home/claude/build/node_modules/es-atlas/es/provinces.json'))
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
    return [ring(r) for r in g['arcs']] if g['type'] == 'Polygon' else [ring(r) for p in g['arcs'] for r in p]
EUS = []
for g in topo['objects']['provinces']['geometries']:
    if g['id'] in ('01', '20', '48'): EUS.append(geom_rings(g))

def merc(lon, lat, z):
    N = 2 ** z * 256
    s = math.sin(math.radians(lat))
    return (lon + 180) / 360 * N, (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * N

def eus_mask(z, ox, oy, W, H, sea):
    m = np.zeros((H, W), np.uint8)
    for rings in EUS:
        polys = [np.array([merc(lo, la, z) for lo, la in r]) - [ox, oy] for r in rings]
        cv2.fillPoly(m, [np.round(p * 8).astype(np.int32) for p in polys], 255, lineType=cv2.LINE_AA, shift=3)
    poly = m > 127
    k = max(3, int(11 * 2 ** (z - 11)) | 1)
    near_sea = cv2.dilate(sea.astype(np.uint8), np.ones((k + 4, k + 4), np.uint8)) > 0
    grown = cv2.dilate(poly.astype(np.uint8), np.ones((k, k), np.uint8)) > 0
    return (poly | (grown & near_sea)) & ~sea

def sea_mask(h, connected=True):
    low = (h <= 0.5).astype(np.uint8)
    if not connected: return low.astype(bool) & (cv2.erode(low, np.ones((9, 9), np.uint8)) > 0) | (h < -2)
    n, lab = cv2.connectedComponents(low, connectivity=4)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    big = [i for i in border if (lab == i).sum() > 2000]
    return np.isin(lab, big)

stops = [(-10, (168, 186, 134)), (150, (156, 177, 118)), (450, (134, 158, 99)), (800, (165, 160, 104)),
         (1100, (168, 140, 98)), (1350, (190, 176, 150)), (1600, (226, 220, 206))]
def ramp(v):
    out = np.zeros(v.shape + (3,), np.float32); xs = [s[0] for s in stops]
    for c in range(3): out[..., c] = np.interp(v, xs, [s[1][c] for s in stops])
    return out

def relief(h, eus, sea, mpp, ex, blur=0.8):
    hz = cv2.GaussianBlur(h, (0, 0), blur)
    gy, gx = np.gradient(hz, mpp)
    def shade(az, alt):
        az, alt = math.radians(az), math.radians(alt)
        slope = np.arctan(ex * np.hypot(gx, gy)); aspect = np.arctan2(-gx, gy)
        return np.clip(np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect - math.pi / 2), 0, 1)
    hs = 0.55 * shade(315, 40) + 0.25 * shade(270, 55) + 0.20 * shade(0, 60)
    land = ~sea
    hs = np.clip(hs / np.percentile(hs[land] if land.any() else hs, 97), 0, 1.15)
    eus_rgb = ramp(hz) * (0.35 + 0.75 * hs[..., None])
    nb_rgb = np.array([236, 228, 211], np.float32) * (0.80 + 0.22 * hs[..., None])
    dist = cv2.distanceTransform(sea.astype(np.uint8), cv2.DIST_L2, 5) * (mpp / 56)
    d = np.clip(dist / 180, 0, 1)[..., None]
    sea_rgb = np.array([186, 210, 208], np.float32) * (1 - d) + np.array([150, 186, 192], np.float32) * d
    shore = np.exp(-dist / 4)[..., None]
    sea_rgb = sea_rgb * (1 - .35 * shore) + np.array([226, 236, 228], np.float32) * .35 * shore
    e = cv2.GaussianBlur(eus.astype(np.float32), (0, 0), 0.7)[..., None]
    rgb = nb_rgb * (1 - e) + eus_rgb * e
    s = cv2.GaussianBlur(sea.astype(np.float32), (0, 0), 0.7)[..., None]
    rgb = rgb * (1 - s) + sea_rgb * s
    img = np.clip(rgb, 0, 255).astype(np.uint8)[:, :, ::-1].copy()
    # Euskadi outline
    cnts, _ = cv2.findContours(eus.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    ol = np.zeros(eus.shape, np.uint8); cv2.drawContours(ol, cnts, -1, 255, 3, cv2.LINE_AA)
    ol[cv2.dilate(sea.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0] = 0
    a = (ol.astype(np.float32) / 255)[..., None]
    img = (img * (1 - .75 * a) + np.array([45, 52, 64]) * .75 * a).astype(np.uint8)
    coast = cv2.Canny(sea.astype(np.uint8) * 255, 50, 150) > 0
    img[coast] = (img[coast] * .55 + np.array([120, 110, 80]) * .45).astype(np.uint8)
    g = np.random.default_rng(3).normal(0, 3.0, eus.shape).astype(np.float32)
    return np.clip(img.astype(np.float32) + g[..., None], 0, 255).astype(np.uint8)

def mesh_heights(h, eus, sea):
    ef = cv2.GaussianBlur(eus.astype(np.float32), (0, 0), 1.6)
    hm = np.where(sea, -60.0, np.maximum(h, 0) * 0.10 + 10)
    return hm * (1 - ef) + (np.maximum(h, 0) + 140) * ef

def save_h(hm, path):
    v = np.clip(np.round(hm).astype(np.int32) + 1000, 0, 65535)
    img = np.zeros(v.shape + (3,), np.uint8); img[..., 2] = v >> 8; img[..., 1] = v & 255
    cv2.imwrite(path, img)

out = {}
for part in head:
    h = decode(part)
    H, W = h.shape
    z = part['z']; ox, oy = part['x0'] * 256, part['y0'] * 256
    lat_c = 43.0
    mpp = 40075016.686 * math.cos(math.radians(lat_c)) / (2 ** z * 256)
    if part['k'] == 'global':
        # same frame as the z11 overview, doubled
        cx, cy, cw, ch = CX11 * 2, CY11 * 2, meta11['w'] * 2, meta11['h'] * 2
        h = h[cy:cy + ch, cx:cx + cw]; ox += cx; oy += cy
        sea = sea_mask(h); eus = eus_mask(z, ox, oy, cw, ch, sea)
        img = relief(h, eus, sea, mpp, 2.2, blur=1.2)
        # edge fade into the page colour, as in build.py
        yy, xx = np.mgrid[0:ch, 0:cw].astype(np.float32)
        def edgew(a, n, f):
            t = np.clip(np.minimum(a, n - 1 - a) / (n * f), 0, 1); return t * t * (3 - 2 * t)
        ew = np.where(eus, 1.0, edgew(xx, cw, .08) * edgew(yy, ch, .08))
        img = (img * ew[..., None] + np.array([211, 228, 236], np.float32) * (1 - ew[..., None])).astype(np.uint8)
        hm = mesh_heights(h, eus, sea) * ew
        BX, BY = 2, 2
        bw, bh = cw // BX, ch // BY
        for j in range(BY):
            for i in range(BX):
                cv2.imwrite(f'{OUT}/hd/g_{i}_{j}.jpg', img[j * bh:(j + 1) * bh, i * bw:(i + 1) * bw], [cv2.IMWRITE_JPEG_QUALITY, 82, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
        STEP = 6
        hs = np.pad(cv2.GaussianBlur(hm.astype(np.float32), (0, 0), STEP / 2.5), ((0, 1), (0, 1)), mode='edge')[::STEP, ::STEP]
        save_h(hs, f'{OUT}/hd/g_h.png')
        out['global'] = dict(z=z, blocks=[BX, BY], bw=bw, bh=bh, w=cw, h=ch, step=STEP, mw=hs.shape[1], mh=hs.shape[0])
        print('global', cw, ch, hs.shape)
    else:
        sea = sea_mask(h)
        eus = eus_mask(z, ox, oy, W, H, sea)
        img = relief(h, eus, sea, mpp, 1.9, blur=3.0)
        # patch edges fade to transparent-ish by blending into the z11-level look is not possible here;
        # the page fades the patch alpha at its border instead
        cv2.imwrite(f'{OUT}/hd/p_{part["k"]}.jpg', img, [cv2.IMWRITE_JPEG_QUALITY, 80, cv2.IMWRITE_JPEG_PROGRESSIVE, 1])
        hm = mesh_heights(h, eus, sea)
        STEP = 2
        hs = np.pad(cv2.GaussianBlur(hm.astype(np.float32), (0, 0), STEP / 2.5), ((0, 1), (0, 1)), mode='edge')[::STEP, ::STEP]
        save_h(hs, f'{OUT}/hd/p_{part["k"]}_h.png')
        # position in the z11 overview's pixel frame
        f = 2 ** (11 - z)
        out[part['k']] = dict(x=ox * f - X0_11 * 256 - CX11, y=oy * f - Y0_11 * 256 - CY11, w=W * f, h=H * f, mw=hs.shape[1], mh=hs.shape[0])
json.dump(out, open(f'{OUT}/hd/index.json', 'w'))
print('patches', len(out) - 1)
