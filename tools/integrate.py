"""Merge corrected routes, rerun signposted routing, write site/routes.json and refresh hike data in index.html."""
import json, math, re, subprocess, sys
B = '/home/claude/build'; S = '/home/claude/site'; D = '/mnt/user-data/uploads/Downloads'
R = json.load(open(f'{D}/euskadi_routes.json')); R.update(json.load(open(f'{D}/euskadi_rutas_corregidas.json')))
json.dump(R, open(f'{B}/routes_all.json', 'w'))
subprocess.run(['python3', f'{B}/official.py', f'{D}/euskadi_senderos.json', f'{B}/routes_all.json',
                f'{D}/euskadi_ortofoto_amplia.bin,{D}/euskadi_ortofoto.bin,{B}/corr_w.bin,{B}/corr_o.bin', f'{B}/routes_official.json'], check=True)
O = json.load(open(f'{B}/routes_official.json'))
KX = 111320 * math.cos(math.radians(43)); KY = 110540
def rdp(pts, eps):
    if len(pts) < 3: return pts
    P = [(p[0] * KX, p[1] * KY) for p in pts]; keep = [False] * len(pts); keep[0] = keep[-1] = True; st = [(0, len(pts) - 1)]
    while st:
        a, b = st.pop(); ax, ay = P[a]; bx, by = P[b]; dx, dy = bx - ax, by - ay; L = math.hypot(dx, dy); best, bi = -1, -1
        for i in range(a + 1, b):
            d = math.hypot(P[i][0] - ax, P[i][1] - ay) if L < 1 else abs(dy * (P[i][0] - ax) - dx * (P[i][1] - ay)) / L
            if d > best: best, bi = d, i
        if best > eps: keep[bi] = True; st += [(a, bi), (bi, b)]
    return [p for p, k in zip(pts, keep) if k]
json.dump({k: rdp(v['c'], 4) for k, v in O.items()}, open(f'{S}/routes.json', 'w'), separators=(',', ':'))

s = open(f'{S}/index.html').read()
m = re.search(r'H\.push\(\.\.\.(\[.*?\])\);\n', s, re.S); NEW = json.loads(m.group(1))
TOP = dict(pagasarri='673 m', pagoeta='714 m', oiz='1.026 m', adarra='≈ 815 m')
def fmt_time(h):
    q = round(h * 4) / 4; hh, mm = int(q), int(round((q - int(q)) * 60))
    return f'≈ {mm} min' if hh == 0 else f'≈ {hh} h' + (f' {mm:02d}' if mm else '')
for h in NEW:
    o = O[h['id']]; km, up, down = o['km'], o['up'], o['down']
    th = km / 4.0; tv = up / 400 + down / 600; t = max(th, tv) + min(th, tv) / 2
    gain = int(round(up / 10) * 10)
    diff = 1 if km <= 10 and gain <= 500 else (2 if km <= 15 and gain <= 1000 else 3)
    if h['id'] == 'aiako': diff = 2
    h.update(km=round(km, 1), gain=gain, time=fmt_time(t), diff=diff, refs=o['refs'])
    w = R[h['id']]['wps'][1]; h['ll'] = [w[1], w[2]]
    if h['id'] in TOP: h['top'] = TOP[h['id']]
    print(f"{h['id']:12s} {h['km']:5.1f} km +{gain} {h['time']} d{diff} {o['src']} {', '.join(o['refs'])[:50]}")
s = s.replace(m.group(1), json.dumps(NEW, ensure_ascii=False, separators=(',', ':')), 1)
# original 12: keep their sourced figures; add signposted refs; Aizkorri pin on the real summit
for k in ['ganekogorta','gaztelugatxe','ogono','gorbeia','itxina','anboto','txindoki','aizkorri','flysch','ulia','nervion','valderejo']:
    refs = json.dumps(O[k]['refs'], ensure_ascii=False)
    s = re.sub(r"(\{id:'%s',)" % k, r"\1refs:%s," % refs.replace('\\', '\\\\'), s, count=1)
s = s.replace("ll:[42.9556,-2.3356],name:'Aizkorri'", "ll:[42.95136,-2.32537],name:'Aizkorri'")
# waypoint labels: re-snap onto the new lines
w = re.search(r'const WAY=(\{.*?\});\n', s); WAY = json.loads(w.group(1))
WAY['ganekogorta'] = [['Pagasarri', 43.21861, -2.94306]]; WAY.pop('pagasarri', None)
for k, L in WAY.items():
    c = O[k]['c']
    for x in L:
        b = min(c, key=lambda p: (p[1] - x[1]) ** 2 + ((p[0] - x[2]) * 0.73) ** 2); x[1], x[2] = b[1], b[0]
s = s.replace(w.group(0), 'const WAY=' + json.dumps(WAY, ensure_ascii=False, separators=(',', ':')) + ';\n', 1)
open(f'{S}/index.html', 'w').write(s)
print('routes.json points', sum(len(rdp(v['c'], 4)) for v in O.values()))
