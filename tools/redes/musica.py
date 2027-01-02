#!/usr/bin/env python3
"""Original music for the short videos: written and synthesised here, so nobody can claim it.
Three takes of the same tune (same key and hook, other drums) at 120 beats a minute: every cut of the video falls on a beat.
The wood percussion answers in pairs, like a txalaparta.   python3 musica.py carpeta"""
import sys, numpy as np, wave
SR = 44100; BPM = 120; B = 60 / BPM; BARS = 11; N = int(SR * (BARS * 4 * B + .6)); rng = np.random.default_rng(7)
mid = lambda n: 440 * 2 ** ((n - 69) / 12)


def put(buf, x, t, g=1., pan=0.):
    i = int(t * SR); n = min(len(x), N - i)
    if n <= 0: return
    a = (pan + 1) * np.pi / 4
    buf[i:i + n, 0] += x[:n] * g * np.cos(a) * 1.3; buf[i:i + n, 1] += x[:n] * g * np.sin(a) * 1.3


def env(n, a, d): t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) / d)
def lp(x, fc):  # one-pole twice
    k = 1 - np.exp(-2 * np.pi * fc / SR); from scipy.signal import lfilter
    return lfilter([k], [1, k - 1], lfilter([k], [1, k - 1], x))
def hp(x, fc): return x - lp(x, fc)


def pluck(f, dur=1.4, bright=.5):  # plucked string (Karplus-Strong)
    from scipy.signal import lfilter
    n = int(SR * dur); p = SR / f; L = int(p - .5); e = np.zeros(n); b = lp(rng.uniform(-1, 1, L), 1500 + 6000 * bright); e[:L] = b - b.mean()
    a = np.zeros(L + 2); a[0] = 1; a[L] = -.5 * .9965; a[L + 1] = -.5 * .9965
    y = lfilter([1], a, e); y = np.interp(np.arange(n) * f / (SR / (L + .5)), np.arange(n), y, right=0)   # the loop only gives whole samples: stretch it to the exact note
    return y / (np.abs(y).max() + 1e-9) * np.minimum(1, (n - np.arange(n)) / (.08 * SR))


def wood(f, dur=.32):  # a struck plank: three partials of a free bar
    n = int(SR * dur); t = np.arange(n) / SR
    y = sum(g * np.sin(2 * np.pi * f * r * t) * np.exp(-t / d) for r, g, d in ((1, 1, .085), (2.756, .5, .04), (5.404, .28, .018)))
    return y + .35 * hp(rng.normal(size=n), 2500) * np.exp(-t / .004)


def kick():
    t = np.arange(int(.42 * SR)) / SR; return np.sin(2 * np.pi * (47 * t + 95 * .028 * (1 - np.exp(-t / .028)))) * np.exp(-t / .15) + .2 * np.exp(-t / .002)
def clap():
    n = int(.26 * SR); t = np.arange(n) / SR; x = hp(rng.normal(size=n), 900); e = sum(np.where(t >= d, np.exp(-(t - d) / .008), 0) for d in (0, .011, .023)) + np.where(t > .03, np.exp(-(t - .03) / .07), 0); return lp(x, 7000) * e * .6
def hat(d=.03): n = int(.14 * SR); return hp(rng.normal(size=n), 7500) * np.exp(-np.arange(n) / SR / d)
def bass(f, dur): n = int(SR * dur); t = np.arange(n) / SR; return np.tanh(1.7 * (np.sin(2 * np.pi * f * t) + .28 * np.sin(4 * np.pi * f * t))) * np.minimum(1, t / .006) * np.minimum(1, (dur - t) / .04)
def pad(fs, dur):
    n = int(SR * dur); t = np.arange(n) / SR; y = 0
    for f in fs:
        for dt in (-.0035, 0, .0035): y = y + sum(np.sin(2 * np.pi * f * (1 + dt) * k * t + k) / k ** 1.6 for k in (1, 2, 3, 4))
    return lp(y, 1400) / len(fs) / 3 * np.minimum(1, t / .25) * np.minimum(1, (dur - t) / .3)


# D major, a bright four-chord turn: D, A, Bm, G
CH = [(50, (62, 66, 69)), (45, (61, 64, 69)), (47, (62, 66, 71)), (43, (62, 67, 71))]
HOOK = [(0, 74), (.75, 76), (1.5, 78), (2.5, 76), (3, 74), (3.5, 69)], [(0, 73), (.75, 74), (1.5, 76), (2.5, 74), (3, 73), (3.5, 69)], [(0, 71), (.75, 74), (1.5, 78), (2.5, 81), (3.25, 78)], [(0, 79), (.75, 78), (1.5, 74), (2.5, 76), (3, 78), (3.5, 81)]


def song(kind):
    M, D = np.zeros((N, 2)), np.zeros((N, 2)); K = []
    fl = {'monte': 1., 'costa': .8, 'paseo': .55}[kind]
    for b in range(BARS):
        t0 = b * 4 * B; root, tri = CH[b % 4]; intro, drop, out = b < 3, 3 <= b < 9, b >= 9
        put(M, pad([mid(x) for x in tri], 4 * B + .25), t0, .16 if intro else .2)
        # picked chords in eighths
        pat = (0, 1, 2, 1, 0, 2, 1, 2)
        for i, k in enumerate(pat): put(M, pluck(mid(tri[k] + (12 if i in (3, 7) else 0)), 1., .55), t0 + i * B / 2, (.2 if intro else .15) * (1.15 if i % 2 == 0 else .85), -.35 + .1 * i)
        if not intro or b == 2:
            for s, n in HOOK[b % 4]: put(M, pluck(mid(n), 1.3, .85), t0 + s * B, .36 if drop else .26, .18); put(M, pluck(mid(n + 12), .8, .4), t0 + s * B + .012, .1, -.3)
        # planks: one player on the beat, the other fills in between
        P = [(0, 392, 1), (.5, 494, .6), (.75, 587, .8), (1.5, 494, .7), (2, 392, 1), (2.5, 587, .6), (2.75, 494, .8), (3.25, 587, .6), (3.5, 659, .8)]
        for s, f, g in P:
            if intro and b == 0 and s not in (0, 2): continue
            put(D, wood(f * (1 if kind != 'costa' else .89)), t0 + s * B, .21 * g * (1 if drop else .7), -.55 if f < 500 else .55)
        if drop or b == 9:
            for s in ((0, 1, 2, 3) if kind == 'monte' else (0, 1.5, 2) if kind == 'costa' else (0, 2)): put(D, kick(), t0 + s * B, .8 * (.75 + .25 * fl)); K.append(t0 + s * B)
            for s in (1, 3): put(D, clap(), t0 + s * B, .36 * fl, .05)
            for s in range(8): put(D, hat(.05 if s % 2 else .022), t0 + s * B / 2, (.2 if s % 2 else .11) * fl, .3)
            for s, L in (((0, .9), (1.5, .45), (2, .9), (3.5, .45)) if kind != 'paseo' else ((0, 1.8), (2, 1.8))): put(M, bass(mid(root - 12 if root > 47 else root), L * B), t0 + s * B, .3)
        if b in (0, 1, 2): put(D, kick(), t0, .55); K.append(t0)
    # a breath up into the drop, and a last hit
    n = int(2 * B * SR); r = hp(rng.normal(size=n), 1200) * np.linspace(0, 1, n) ** 2.4; put(D, lp(r, 9000), 3 * 4 * B - 2 * B, .2)
    c = hp(rng.normal(size=int(1.9 * SR)), 3500) * env(int(1.9 * SR), .002, .5)
    for b in (3, 9): put(D, c, b * 4 * B, .16)
    e = (BARS * 4 - .0) * B
    # the kick makes room for itself
    duck = np.ones(N); td = np.arange(int(.24 * SR)) / (.24 * SR)
    for k in K: i = int(k * SR); duck[i:i + len(td)] = np.minimum(duck[i:i + len(td)], (.5 + .5 * td)[:max(0, N - i)])
    # a small room
    X = M * duck[:, None] + D * .0; wet = np.zeros_like(X)
    for d, g in ((.029, .3), (.041, .26), (.067, .2), (.097, .15), (.143, .1)): i = int(d * SR); wet[i:] += lp((X + D * .5)[:-i, ::-1].T, 4500).T * g
    Y = X + D + wet * .55; Y = hp(Y.T, 28).T; Y /= np.percentile(np.abs(Y), 99.7); Y = np.tanh(Y * 1.05) * .9
    f = int(.5 * SR); Y[-f:] *= np.linspace(1, 0, f)[:, None]; return Y


def main(o):
    for k in ('monte', 'costa', 'paseo'):
        Y = song(k); w = wave.open(f'{o}/{k}.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(Y, -1, 1) * 32767).astype('<i2').tobytes()); w.close(); print(k, round(len(Y) / SR, 2), 's pico', round(np.abs(Y).max(), 2), 'rms', round(float(np.sqrt((Y ** 2).mean())), 3))


if __name__ == '__main__': main(sys.argv[1])
