import json, re, sys
sys.path.insert(0, 'routes')
from new_hikes2 import NEW2, TYPES2
S = '/home/claude/site'
O = json.load(open('routes_official3.json')); R = json.load(open('routes_new3.json'))
MON = dict(SUM=[1,1,1,2,2,2,2,2,2,2,2,1], COAST=[1,1,2,2,2,2,1,1,2,2,2,1], ALL=[1,1,2,2,2,2,2,2,2,2,2,1])
exec(open('integrate.py').read().split('def rdp')[1].join(['def rdp', '']).split('\njson.dump')[0]) if False else None
def rdp(pts, eps):
    import math
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; kx = 81400; ky = 111000
    dx, dy = (b[0]-a[0])*kx, (b[1]-a[1])*ky; L = math.hypot(dx, dy) or 1e-9
    dm, im = 0, 0
    for i in range(1, len(pts)-1):
        p = pts[i]; d = abs(((p[0]-a[0])*kx)*dy - ((p[1]-a[1])*ky)*dx)/L if L > 1 else math.hypot((p[0]-a[0])*kx, (p[1]-a[1])*ky)
        if d > dm: dm, im = d, i
    if dm > eps: return rdp(pts[:im+1], eps)[:-1] + rdp(pts[im:], eps)
    return [a, b]
RT = json.load(open(f'{S}/routes.json'))
for k, v in O.items(): RT[k] = rdp(v['c'], 4)
json.dump(RT, open(f'{S}/routes.json', 'w'), separators=(',', ':'))
def fmt_time(h):
    q = round(h * 4) / 4; hh, mm = int(q), int(round((q - int(q)) * 60))
    return f'≈ {mm} min' if hh == 0 else f'≈ {hh} h' + (f' {mm:02d}' if mm else '')
out = []
for h in NEW2:
    h = dict(h); o = O[h['id']]; km, up, down = o['km'], o['up'], o['down']
    th = km / 4.0; tv = up / 400 + down / 600; t = max(th, tv) + min(th, tv) / 2
    gain = int(round(up / 10) * 10)
    diff = 1 if km <= 10 and gain <= 500 else (2 if km <= 15 and gain <= 1000 else 3)
    wps = R[h['id']]['wps']; tgt = wps[2] if len(wps) == 5 else wps[1]
    h.update(months=MON[h['months']], km=round(km, 1), gain=gain, time=fmt_time(t), diff=diff,
             type=TYPES2.get(h['id'], 'oab'), ll=[tgt[1], tgt[2]], calc=True,
             src=[['OpenStreetMap', f"https://www.openstreetmap.org/#map=14/{tgt[1]:.4f}/{tgt[2]:.4f}"]], refs=o['refs'])
    out.append(h); print(f"{h['id']:11s} {h['km']:5.1f} km +{gain} {h['time']} d{diff} {h['type']}")
s = open(f'{S}/index.html').read()
if '"id":"sollube"' in s: s = re.sub(r'H\.push\(\.\.\.\[\{"id":"sollube".*?\]\);\n', '', s, flags=re.S)
m = re.search(r'H\.push\(\.\.\.\[.*?\]\);\n', s, re.S)
s = s[:m.end()] + 'H.push(...' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ');\n' + s[m.end():]
w = re.search(r'const WAY=(\{.*?\});\n', s); WAY = json.loads(w.group(1))
c = O['erlo']['c']; x = ['Xoxote', 43.19985, -2.28651]
b = min(c, key=lambda p: (p[1]-x[1])**2 + ((p[0]-x[2])*0.73)**2); WAY['erlo'] = [['Xoxote', b[1], b[0]]]
s = s.replace(w.group(0), 'const WAY=' + json.dumps(WAY, ensure_ascii=False, separators=(',', ':')) + ';\n', 1)
open(f'{S}/index.html', 'w').write(s)
