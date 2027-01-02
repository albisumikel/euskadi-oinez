#!/usr/bin/env python3
"""The short vertical video of a route, always with the same format: 22 seconds, 1080x1920, cut to the beat.

  0-2 s    the best photo and a line that says what it is
  2-6 s    four photos, one fact on each: length, climb, time, difficulty
  6-18 s   the flight over the real path, with the names of the hills
  18-22 s  the web address

  python3 reel.py salida ruta [ruta…]      needs: films (VUELOS), photos (FOTOS, or web/ph), music (MUSICA, see musica.py)"""
import glob, io, json, math, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
H_ = os.path.dirname(os.path.abspath(__file__)); EO = os.path.dirname(os.path.dirname(H_))
VUELOS, FOTOS, MUSICA = (os.environ.get(k, d) for k, d in (('VUELOS', '/tmp/v1'), ('FOTOS', EO + '/web/ph'), ('MUSICA', '/tmp/mus')))
W, H, FPS, BEAT = 1080, 1920, 30, 15
YEL, CRE, INK = (255, 205, 0), (255, 255, 250), (12, 38, 48)
T_HOOK, T_PH, T_FLY, T_END = 4 * BEAT, 8 * BEAT, 24 * BEAT, 8 * BEAT; TOT = T_HOOK + T_PH + T_FLY + T_END
X0 = 64
_ttf = '/tmp/archivo-redes.ttf'
if not os.path.exists(_ttf):
    from fontTools.ttLib import TTFont
    f = TTFont(H_ + '/archivo.woff2' if os.path.exists(H_ + '/archivo.woff2') else EO + '/web/fonts/archivo.woff2'); f.flavor = None; f.save(_ttf + str(os.getpid())); os.replace(_ttf + str(os.getpid()), _ttf)
_fc = {}


def F(s, w=700, st=100):
    k = (int(s), w, st)
    if k not in _fc:
        f = ImageFont.truetype(_ttf, int(s)); ax = f.get_variation_axes(); f.set_variation_by_axes([max(a['minimum'], min(a['maximum'], w if b'eight' in a['name'] else st)) for a in ax]); _fc[k] = f
    return _fc[k]


ALT = next((p for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf') if os.path.exists(p)), None)
def latin(t): return all(ord(c) < 0x250 or c in '–—’“”…·' for c in t)


def fit(t, s, w, st, mx):
    while F(s, w, st).getlength(t) > mx and s > 30: s -= 3
    return F(s, w, st)


R = {json.load(open(p))['id']: json.load(open(p)) for p in glob.glob(EO + '/data/rutas/*.json')}
ORD = json.load(open(H_ + '/orden.json'))
COM = {c['k']: c for c in json.load(open(EO + '/data/comarcas.json'))}
PROV = {'bi': 'Bizkaia', 'gi': 'Gipuzkoa', 'ar': 'Araba'}


def route(i):
    r = dict(R[i])
    if r.get('of'):
        for k in ('name', 'll', 'photos', 'note'): r[k] = r.get(k) or R[r['of']].get(k)
    return r


def num(x): return f'{x:,}'.replace(',', '.')
def dec(x): return (f'{x:.1f}').rstrip('0').rstrip('.').replace('.', ',')


def hook(r):
    """One true line. Which one depends on the walk; routes of the same kind take turns"""
    n = r['name']; h = sum(map(ord, r['id'])); mins = (lambda m: int(m[1] or 0) * 60 + int(m[2] or 0))(__import__('re').match(r'≈? ?(?:(\d+) h)? ?(\d+)?(?: min)?', r['time']))
    t = r['time'].replace('≈ ', ''); fam, coast, top = 'family' in r['tags'], 'coast' in r['tags'], 'summit' in r['tags']
    if r.get('of'): return 'Otra forma de subir a', n
    if r['id'] in ('gorbeia', 'oiz', 'sollube', 'ganekogorta', 'kolitza'): return 'Uno de los cinco bocineros:', n
    if r['diff'] == 3: return ('¿Te atreves con esta?', 'De las que cuestan y compensan:', 'Para ganarse la comida:')[h % 3], n
    if r['id'] == 'ogono': return 'Monte y mar en la misma ruta:', n  # a cliff: not one to sell as a children's walk
    if fam and mins <= 150: return (f'Plan con niños, {t}:', f'Un paseo de {t}:', 'Para ir con toda la familia:')[h % 3], n
    if coast: return ('Monte y mar en la misma ruta:', 'Con el Cantábrico al lado:', 'Andando por la costa:')[h % 3], n
    if r['diff'] == 1: return (f'Fácil y en {t}:', 'Un plan sencillo para el finde:')[h % 2], n
    return ('¿Has subido aquí?', 'Guárdate este monte:', 'Plan para este finde:', '¿Conoces esta ruta?')[h % 4] if top else ('Guárdate esta ruta:', 'Plan para este finde:', '¿Conoces esta ruta?')[h % 3], n


def lines(n):
    for s in (' · ', '–'):
        if s in n: a, b = n.split(s, 1); return [a + ('–' if s == '–' else ''), b]
    w = n.split()
    if len(n) > 12 and len(w) > 1:
        k = min(range(1, len(w)), key=lambda k: abs(len(' '.join(w[:k])) - len(' '.join(w[k:])))); return [' '.join(w[:k]), ' '.join(w[k:])]
    return [n]


def shadow(im, r=10, a=.55):
    s = Image.new('RGBA', im.size, INK + (0,)); s.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(r)).point(lambda v: int(min(255, v * 1.5) * a))); s.alpha_composite(im); return s


def mountain(d, x, y, s, col):  # the sign of the web
    d.polygon([(x + a * s / 24, y + b * s / 24) for a, b in ((2, 20), (9, 7), (13, 13), (15.5, 9.5), (22, 20))], fill=col)


def layer(): return Image.new('RGBA', (W, H), (0, 0, 0, 0))


def logo():
    """Top left, on yellow, during the whole video"""
    im = layer(); d = ImageDraw.Draw(im); f = F(50, 800, 78); w = f.getlength('Euskadi oinez'); d.rounded_rectangle((X0, 232, X0 + 92 + w + 30, 232 + 88), 16, fill=YEL + (255,)); mountain(d, X0 + 16, 232 + 9, 66, INK); d.text((X0 + 92, 232 + 45), 'Euskadi oinez', font=f, fill=INK, anchor='lm'); return im


def grad(top=.5, bot=.75, a=560, b=900):
    y = np.arange(H); g = np.clip(1 - y / a, 0, 1) ** 1.2 * top + np.clip((y - b) / (H - b - 250), 0, 1) ** 1.1 * bot; k = np.repeat(np.minimum(g, .9)[:, None], W, 1)[..., None].astype(np.float32); return 1 - k, np.array(INK, np.float32) * k


def credit(d, t):
    d.text((X0, 1560), t, font=fit(t, 24, 500, 92, W - 2 * X0) if latin(t) or not ALT else ImageFont.truetype(ALT, 21), fill=CRE + (225,))


class Photo:
    """A photo that fills the frame and drifts: sideways if it is wide, a slow push if it is tall"""
    def __init__(s, f, k, credit_):
        im = Image.open(f).convert('RGB'); z = max(H / im.height, W / im.width) * 1.07; s.im = im.resize((round(im.width * z), round(im.height * z)), Image.LANCZOS)
        if z > 1.35: s.im = s.im.filter(ImageFilter.UnsharpMask(2.2, 70, 2))
        s.k = k; s.cr = credit_; s.ex = s.im.width - W; s.ey = s.im.height - H; s.fx, s.fy = focus(im)
        a = np.asarray(s.im, np.float32); m = float(a[::16, ::16].mean()); s.gain = float(np.clip(118 / max(m, 1), .92, 1.18))
    def at(s, u):
        run = min(s.ex, 190); c = np.clip(s.fx * s.im.width - W / 2, run / 2, s.ex - run / 2) if s.ex > run else s.ex / 2; x = c + (u - .5) * run * (1 if s.k % 2 else -1); y = np.clip(s.fy * s.im.height - H * .45, 0, s.ey) * (.6 + .4 * u)
        x0, y0 = float(np.clip(x, 0, s.ex)), float(np.clip(y, 0, s.ey)); b = s.im.transform((W, H), Image.AFFINE, (1, 0, x0, 0, 1, y0), Image.BILINEAR); return np.minimum(255, np.asarray(b, np.float32) * s.gain)


def focus(im):
    """Where the picture has its detail: keeps the hill or the chapel in the frame instead of the middle of nowhere"""
    g = np.asarray(im.convert('L').resize((96, 72), Image.BILINEAR), np.float32); e = np.abs(np.diff(g, axis=1, prepend=g[:, :1])) + np.abs(np.diff(g, axis=0, prepend=g[:1])); e = np.asarray(Image.fromarray(e).filter(ImageFilter.GaussianBlur(7)) if False else e)
    c = np.maximum(e.mean(0) - e.mean() * .6, 0) + e.mean() * .25; p = np.linspace(0, 1, 96); return float((c * p).sum() / c.sum()), .5


def pill(n, e, st):
    f = F(40 if st else 34, 760, 88); g = F(32 if st else 28, 520, 88); w = f.getlength(n) + (14 + g.getlength(e) if e else 0) + 38; h = 68 if st else 58
    im = Image.new('RGBA', (int(w) + 4, h + 40), (0, 0, 0, 0)); d = ImageDraw.Draw(im); bg = YEL if st else CRE; d.rounded_rectangle((0, 0, w, h), 12, fill=bg + (248,)); d.line((w / 2, h, w / 2, h + 34), fill=bg + (255,), width=5)
    d.text((19, h / 2), n, font=f, fill=INK, anchor='lm')
    if e: d.text((19 + f.getlength(n) + 14, h / 2), e, font=g, fill=INK, anchor='lm')
    return im


def hav(a, b): return math.hypot((a[0] - b[0]) * 111.32 * math.cos(math.radians((a[1] + b[1]) / 2)), (a[1] - b[1]) * 110.57)
ease = lambda u: u * u * (3 - 2 * u)
def pop(k, n=7): u = min(1, max(0, k / n)); return 1 - (1 - u) ** 3


def film(i):
    """Every frame of the vertical flight, read once from the best file there is"""
    f = next(p for p in (f'{VUELOS}/{i}-v.av1.mp4', f'{VUELOS}/{i}-v.h264.mp4') if os.path.exists(p)); pr = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', f, '-vf', f'scale={W}:{H}:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    while True:
        b = pr.stdout.read(W * H * 3)
        if len(b) < W * H * 3: break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3)
    pr.wait()


def make(i, out, only=None):
    r = route(i); J = json.load(open(f'{EO}/web/vuelo/{i}.json')); n, step, U = J['n'], J['step'], J['u']; ph = r.get('photos') or []
    LOGO = shadow(logo(), 12, .4); shade = grad(.5, .86, 620, 700); sh2 = grad(.5, .8, 560, 1080)
    # which frame of the flight goes on each frame of the video: a run-up, then steady
    f0 = int(n * .05); v = np.linspace(1.35, .85, T_FLY); v = np.cumsum(v) - v[0]; idx = f0 + np.round(v / v[-1] * (n - 1 - f0)).astype(int)
    still = [int(n * q) for q in (.5, .22, .72, .36, .9)]   # when photos are short, views from the flight itself
    want = set(still) | {n - 1}; keep = {}; src = film(i); cur = -1; fr = None
    for k, x in enumerate(src):
        if k in want: keep[k] = x.copy()
    got = k + 1; last = keep.get(n - 1, x)
    def photo(p, k):
        f = f'{FOTOS}/{p["f"]}'; f = f if os.path.exists(f) else f'{EO}/web/ph/{p["f"]}'; who = (p.get('art') or 'Wikimedia Commons').strip(); return Photo(f, k, f'Foto: {who[:44]}, {p["lic"].replace("Public domain", "dominio público")}')
    def sky(k, q): b = io.BytesIO(); Image.fromarray(keep[min(still[q], got - 1)]).save(b, 'PNG'); b.seek(0); return Photo(b, k, '© geoEuskadi, Gobierno Vasco (CC BY 4.0). Vista 3D')
    # orden.json: which photos, best first; -1 is a view from the flight. What is missing is filled with the flight, in between
    o = [j for j in ORD.get(i, ORD.get(r.get('of'), list(range(len(ph))))) if j < len(ph)][:5]; fill = 5 - len(o)
    while fill: o.insert(min(len(o), 1 + 2 * (5 - len(o) - fill + sum(x == -1 for x in o))), -1); fill -= 1
    shots, q = [], 0
    for k, j in enumerate(o[:5]):
        if j < 0: shots.append(sky(k, q)); q += 1
        else: shots.append(photo(ph[j], k))
    # ---- the hook
    a, nm = hook(r); L = lines(nm); HK = layer(); d = ImageDraw.Draw(HK); fs = min((F(330, 850, 66), *(fit(t, 330, 850, 66, W - 2 * X0) for t in L)), key=lambda f: f.size); lh = fs.size * .86; y = 1390 - lh * len(L)
    fa = fit(a, 70, 700, 84, W - 2 * X0); d.text((X0, y - 34), a, font=fa, fill=YEL, anchor='ls')
    for k, t in enumerate(L): d.text((X0 - fs.size * .03, y + lh * (k + .8)), t, font=fs, fill=CRE, anchor='ls')
    c = COM[r['r']]; d.text((X0, 1452), f'{c["n"]["es"]}, {PROV[c["p"]]}', font=F(44, 560, 88), fill=CRE, anchor='ls'); HK = shadow(HK)
    # ---- four facts
    tp = {'oab': 'ida y vuelta', 'loop': 'circular', 'line': 'de principio a fin'}[r['type']]; facts = [(dec(r['km']) + ' km', tp), ('+' + num(r['gain']) + ' m', 'de subida'), (r['time'].replace('≈ ', ''), 'con paradas'), (['', 'Fácil', 'Moderada', 'Difícil'][r['diff']], 'de dificultad' if False else 'dificultad')]; FC = []
    for t, s in facts: q = layer(); d = ImageDraw.Draw(q); f = fit(t, 300, 850, 66, W - 2 * X0 - 60); d.text((X0 - 8, 1340), t, font=f, fill=CRE, anchor='ls'); d.text((X0, 1430), s, font=F(64, 700, 84), fill=YEL, anchor='ls'); FC.append(shadow(q))
    # ---- the flight
    T = r['track']; cu = [0]
    for p, q in zip(T, T[1:]): cu.append(cu[-1] + hav(p, q))
    oab = r['type'] == 'oab'; LN = cu[-1]
    if oab: k = min(range(len(cu)), key=lambda j: abs(cu[j] - LN / 2)); T, cu = T[:k + 1], cu[:k + 1]; LN = cu[-1]
    sc = (r['km'] / 2 if oab else r['km']) / LN; ele = [p[2] for p in T]; lo, hi = min(ele), max(ele); hi = max(hi, lo + 60); px0, px1, py0, py1 = X0, W - 170, 1372, 1462
    P = [(px0 + (px1 - px0) * a_ / LN, py1 - (py1 - py0) * (e - lo) / (hi - lo)) for a_, e in zip(cu, ele)]; A, B = layer(), layer()
    for q, c1, c2, w in ((A, CRE + (80,), CRE + (235,), 4), (B, YEL + (165,), YEL + (255,), 7)): d = ImageDraw.Draw(q); d.polygon([(px0, py1 + 10)] + P + [(px1, py1 + 10)], fill=c1); d.line(P, fill=c2, width=w, joint='curve')
    d = ImageDraw.Draw(A); d.text((X0, 1546), 'euskadioinez.com', font=F(54, 800, 84), fill=YEL, anchor='ls'); t = '© geoEuskadi, Gobierno Vasco (CC BY 4.0). Imagen 3D hecha con fotos aéreas'; d.text((X0, 1592), t, font=F(23, 500, 92), fill=CRE + (225,), anchor='ls')
    NM = layer(); d = ImageDraw.Draw(NM); t = nm.replace(' · ', ', '); f = fit(t, 84, 850, 70, W - 2 * X0); d.text((X0, 352 + f.size * .82), t, font=f, fill=CRE, anchor='ls'); NM = shadow(NM)
    lab = []
    for p in J['pts']:
        k, v_ = p['k'], p.get('v') or []
        if not v_: continue
        if k == 's': q = (r['start'].split(' (')[0], '', 1)
        elif k[0] == 'w' and k[1:].isdigit():
            if int(k[1:]) >= len(r.get('way', [])): continue
            q = (r['way'][int(k[1:])][0], '', 1)
        elif k == 'top':
            if '–' in nm or ' · ' in nm or any(w[0] == nm for w in r.get('way', [])): continue
            q = (nm, r['top'].replace('≈ ', '~') if 'summit' in r['tags'] else '', 1)
        else:
            o = R.get(k[2:])
            if not o or not o.get('name') or '–' in o['name']: continue
            q = (o['name'].split(' · ')[0], o['top'].replace('≈ ', '~') if 'summit' in o['tags'] else '', 0)
        lab.append([v_, pill(*q), q[2], 0., None])
    # ---- the end
    bg = np.asarray(Image.fromarray(last).filter(ImageFilter.GaussianBlur(14)), np.float32) * .36 + np.array(INK, np.float32) * .64; EN = layer(); d = ImageDraw.Draw(EN); mountain(d, X0 - 20, 500, 300, YEL)
    f = fit('Euskadi oinez', 260, 850, 66, W - 2 * X0); d.text((X0 - 6, 1000), 'Euskadi oinez', font=f, fill=CRE, anchor='ls'); g = F(56, 600, 88); d.text((X0, 1100), 'La ruta, el mapa y el GPX.', font=g, fill=CRE, anchor='ls'); d.text((X0, 1172), 'Gratis y sin registro.', font=g, fill=CRE, anchor='ls')
    BT = layer(); d = ImageDraw.Draw(BT); f = fit('euskadioinez.com', 110, 850, 74, W - 2 * X0 - 90); w = f.getlength('euskadioinez.com'); d.rounded_rectangle((X0, 1250, X0 + w + 84, 1400), 20, fill=YEL); d.text((X0 + 42, 1326), 'euskadioinez.com', font=f, fill=INK, anchor='lm')
    SV = layer(); d = ImageDraw.Draw(SV); x = X0; y = 1444; d.polygon([(x, y), (x + 36, y), (x + 36, y + 52), (x + 18, y + 38), (x, y + 52)], fill=CRE); d.text((x + 58, y + 26), 'Guárdalo para cuando vayas', font=F(46, 640, 88), fill=CRE, anchor='lm')
    used = []
    for s in shots:
        c_ = s.cr.replace('Foto: ', '')
        if s.cr.startswith('Foto') and c_ not in used: used.append(c_)
    t = 'Fotos de Wikimedia Commons: ' + '; '.join(used) if used else ''; d = ImageDraw.Draw(EN); ww = W - 2 * X0; fy = F(21, 500, 90) if latin(t) or not ALT else ImageFont.truetype(ALT, 18); rows = ['']
    for w_ in (t + '. ' if t else '').split() + 'Imagen 3D © geoEuskadi, Gobierno Vasco (CC BY 4.0).'.split():
        if fy.getlength(rows[-1] + ' ' + w_) > ww: rows.append('')
        rows[-1] = (rows[-1] + ' ' + w_).strip()
    for k, t in enumerate(rows[:5]): d.text((X0, 1540 + k * 27), t, font=fy, fill=CRE + (215,))

    kind = 'costa' if 'coast' in r['tags'] else 'paseo' if r['diff'] == 1 else 'monte'; os.makedirs(out, exist_ok=True); dst = f'{out}/{i}.mp4'; enc = None
    if only is None:
        enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', f'{MUSICA}/{kind}.wav', '-t', f'{TOT / FPS:.3f}', '-af', f'volume=-2.5dB,afade=t=out:st={TOT / FPS - .6:.2f}:d=0.6', '-c:v', 'libx264', '-preset', 'medium', '-profile:v', 'high', '-crf', '20', '-maxrate', '8200k', '-bufsize', '12M', '-g', '60', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', '-metadata', f'title={nm}', '-metadata', 'artist=Euskadi oinez (euskadioinez.com)', '-movflags', '+faststart', dst], stdin=subprocess.PIPE)
    it = film(i); cur = -1; fr = last
    def put(im, l, a=1., dx=0, dy=0):
        if a <= 0: return
        bb = l.getbbox()
        if not bb: return
        c = l.crop(bb)
        if a < 1: c.putalpha(c.getchannel('A').point(lambda z: int(z * a)))
        im.paste(c, (bb[0] + round(dx), bb[1] + round(dy)), c)
    for t in range(TOT):
        if t < T_HOOK + T_PH:
            if only is not None and t not in only: continue
            if t < T_HOOK:
                s, u, z = shots[0], t / T_HOOK, 1; im = Image.fromarray((s.at(u) * shade[0] + shade[1]).clip(0, 255).astype(np.uint8)); put(im, HK, 1, 0, 0 if t < 1 else 26 * (1 - pop(t + 3, 8)) * (t < 8)); k0 = t
            else:
                q = t - T_HOOK; k = q // (2 * BEAT); k0 = q % (2 * BEAT); s = shots[1 + k]; im = Image.fromarray((s.at(k0 / (2 * BEAT)) * shade[0] + shade[1]).clip(0, 255).astype(np.uint8)); put(im, FC[k], min(1, .25 + k0 / 4), -60 * (1 - pop(k0, 6)), 0)
            d = ImageDraw.Draw(im, 'RGBA'); credit(d, s.cr)
            if k0 < 3 and t >= T_HOOK: im = Image.blend(im, Image.new('RGB', (W, H), (255, 255, 255)), (.42, .2, .08)[k0])
        elif t < T_HOOK + T_PH + T_FLY:
            q = t - T_HOOK - T_PH; want_ = min(int(idx[q]), got - 1)
            while cur < want_: fr = next(it); cur += 1
            ff = min(want_, n - 1) / step; j = min(len(U) - 2, int(ff)); u = U[j] + (U[j + 1] - U[j]) * min(1, ff - j); use = []; dr = []
            for l in lab:
                on, pos = False, None
                for s0, c_ in l[0]:
                    m = len(c_) // 2 - 1; z = ff - s0
                    if z < 0 or z > m: continue
                    g_ = min(max(m - 1, 0), int(z)); w_ = z - g_; pos = (c_[g_ * 2] + (c_[g_ * 2 + 2] - c_[g_ * 2]) * w_, c_[g_ * 2 + 1] + (c_[g_ * 2 + 3] - c_[g_ * 2 + 1]) * w_) if m else (c_[0], c_[1]); on = True; break
                if pos:
                    p_ = l[1]; gap = 16 if l[2] else 4; bx = (pos[0] - p_.width / 2, pos[1] - p_.height - gap, pos[0] + p_.width / 2, pos[1] - gap); l[4] = bx
                    if bx[0] < 24 or bx[2] > W - 24 or bx[1] < 470 or bx[3] > 1230 or any(bx[0] < o[2] + 10 and bx[2] > o[0] - 10 and bx[1] < o[3] and bx[3] > o[1] for o in use): on = False
                    if on: use.append(bx)
                l[3] = min(1, l[3] + .2) if on else max(0, l[3] - .25)
                if l[3] > 0 and l[4] and pos: dr.append((l[1], l[4], l[3]))
            if only is not None and t not in only: continue
            im = Image.fromarray((fr * sh2[0] + sh2[1]).clip(0, 255).astype(np.uint8))
            for p_, bx, o in dr: put(im, p_, o, bx[0], bx[1])
            put(im, A); put(im, NM); xp = px0 + (px1 - px0) * u; g_ = B.crop((0, py0 - 12, int(xp) + 1, py1 + 12)); im.paste(g_, (0, py0 - 12), g_); kk = u * LN; h_ = float(np.interp(kk, cu, ele)); d = ImageDraw.Draw(im); yy = py1 - (py1 - py0) * (h_ - lo) / (hi - lo); d.ellipse((xp - 14, yy - 14, xp + 14, yy + 14), fill=YEL, outline=INK, width=5)
            s = f'{kk * sc:.1f}'.replace('.', ',') + ' km'; f = F(96, 850, 70); d.text((X0, 1346), s, font=f, fill=CRE, anchor='ls'); d.text((X0 + F(96, 850, 70).getlength('00,0 km') + 26, 1346), num(round(h_)) + ' m de altitud', font=F(46, 620, 88), fill=CRE, anchor='ls')
            if q < 4: im = Image.blend(im, Image.new('RGB', (W, H), (255, 255, 255)), (.7, .45, .22, .08)[q])
        else:
            if only is not None and t not in only: continue
            q = t - T_HOOK - T_PH - T_FLY; u = ease(min(1, q / 8)); im = Image.fromarray((last * (1 - u) * 1. + bg * u).clip(0, 255).astype(np.uint8)); put(im, EN, u, 0, 30 * (1 - pop(q, 9)))
            b = max(0, 1 - ((q % (2 * BEAT)) / 9)) * (q >= 8); z = 1 + .035 * b; bb = BT.getbbox(); c_ = BT.crop(bb); c_ = c_.resize((round(c_.width * z), round(c_.height * z)), Image.BICUBIC)
            if q > 5: im.paste(c_, (round(bb[0] - (c_.width - (bb[2] - bb[0])) / 2), round(bb[1] - (c_.height - (bb[3] - bb[1])) / 2)), c_)
            put(im, SV, min(1, max(0, (q - 18) / 8)))
        if t < T_HOOK + T_PH + T_FLY + 4: put(im, LOGO)
        if only is not None: im.save(f'{out}/{i}-{t}.png')
        else: enc.stdin.write(im.tobytes())
    if enc: enc.stdin.close(); assert enc.wait() == 0; print(i, round(os.path.getsize(dst) / 1e6, 1), 'MB', kind, len(ph), 'fotos', flush=True)


if __name__ == '__main__':
    only = [int(x) for x in os.environ['SOLO'].split(',')] if os.environ.get('SOLO') else None
    for i in sys.argv[2:]: make(i, sys.argv[1], only)
