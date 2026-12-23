#!/usr/bin/env python3
"""Makes every sound on the site from maths: no samples, no licences, nothing to credit.

Usage: pip install numpy scipy && python3 scripts/build-sounds.py   (needs ffmpeg)
Writes public/sound/*-v2.mp3 and lib/sound-map.json. The files are cached for a year, so raise VERSION on any change.

The notes are the Sun's. Its surface rings at frequencies that follow DNU * (n + l/2 + EPS), a few thousandths of a
hertz. Sped up about 180,000 times, the modes picked in SUN land on a warm major chord, so all sounds agree.
"""
import json, pathlib, subprocess, tempfile
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt
from scipy.io import wavfile

VERSION = "v2"
SR = 44100
root = pathlib.Path(__file__).resolve().parent.parent
rng = np.random.default_rng(11)

DNU, EPS = 135.1, 1.45  # microhertz between neighbouring modes, and their offset
mode = lambda n, l: DNU * (n + l / 2 + EPS)
SPEED = 293.66 / mode(10, 1)  # hertz per microhertz
SUN = [mode(n, l) * SPEED for n, l in [(10, 1), (12, 0), (13, 1), (16, 1), (18, 1), (22, 1), (25, 0), (28, 1)]]
sun = lambda i, octave=0: SUN[i] * 2.0 ** octave

T = lambda s: np.arange(int(round(s * SR))) / SR
buf = lambda s: np.zeros((2, int(s * SR)))
rise = lambda n, p: np.linspace(0, 1, n) ** p


def filt(x, kind, f, order=2):
    return sosfilt(butter(order, np.asarray(f) / (SR / 2), kind, output="sos"), x)


def pan(x, p):
    a = (np.asarray(p) + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)]) * 1.2


def put(b, x, at):
    x, i = x if x.ndim == 2 else np.stack([x, x]), int(at * SR)
    m = min(x.shape[1], b.shape[1] - i)
    if m > 0:
        b[:, i:i + m] += x[:, :m]


def drift(n, rate, depth):
    k = max(4, int(n / SR * rate) + 3)
    return np.interp(np.linspace(0, k - 1, n), np.arange(k), rng.normal(size=k)) * depth


# ---------- Voices ----------
def ember(f, dur, dec):
    """Struck light: one mode with the two that sit beside it on the Sun, bending down as it cools."""
    t, near = T(dur), DNU * SPEED * f / SUN[0]
    y = np.zeros(len(t))
    for k, a in [(0, 1), (.5, .22), (-.5, .18), (1, .1)]:
        fr = (f + k * near * .5) * (1 + .012 * np.exp(-t / .03))
        y += a * np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / (dec * (1 - .4 * abs(k))))
    y += .3 * np.sin(4 * np.pi * f * t) * np.exp(-t / (dec * .3))
    spark = filt(rng.normal(size=len(t)), "highpass", 5000) * np.exp(-t / .05) * (rng.random(len(t)) > .9) * .5
    return (y + spark) * np.minimum(1, t / .002)


def glow(f, dur, parts=7, roll=1.3):
    """A held note: three slightly loose voices whose overtones keep moving."""
    n = len(T(dur))
    out = np.zeros((2, n))
    for v, p in [(-1, -.6), (0, 0), (1, .6)]:
        ph = 2 * np.pi * np.cumsum(f * (1 + v * .0025 + drift(n, 1.5, .0009))) / SR
        out += pan(sum(np.sin(h * ph + h * v) * h ** -roll * (1 + .5 * drift(n, 1.2, .5)) for h in range(1, parts + 1)), p) / 3
    return out


def flare(n, amount):
    """Crackle. amount(0..1) is how much of it there is over time."""
    k = np.linspace(0, 1, n)
    return filt(rng.normal(size=(2, n)), "highpass", 3000) * (rng.random((2, n)) > .9992 - .012 * amount(k)) * .7


def tail(rt, dark=5000, pre=.02):
    """An echo space whose highs die before its lows."""
    t = T(rt)
    ir = sum(filt(rng.normal(size=(2, len(t))), "bandpass", [lo, hi]) * np.exp(-6.9 * t / (rt * k))
             for lo, hi, k in [(120, 500, 1), (500, 1800, .8), (1800, dark, .5), (dark, dark * 2, .25)])
    ir = np.pad(ir * np.minimum(1, t / .03), ((0, 0), (int(pre * SR), 0)))
    return ir / np.sqrt((ir ** 2).sum(axis=1, keepdims=True))


def hall(x, rt, wet, bloom=0.0):
    """Echo, plus a second one an octave up."""
    n, ir = x.shape[1], tail(rt)
    w = np.stack([fftconvolve(x[c], ir[c])[:n] for c in (0, 1)])
    if bloom:
        g, up = 4096, np.zeros_like(w)
        for i in range(0, n - 2 * g, g // 4):
            up[:, i:i + g] += w[:, i:i + 2 * g:2] * np.hanning(g) * .5
        up = filt(up, "highpass", 500)
        w = w + bloom * np.stack([fftconvolve(up[c], ir[1 - c])[:n] for c in (0, 1)])
    return x + wet * w


def done(x, peak, fade=.1):
    x = filt(x, "highpass", 30)
    x = np.tanh(x / np.abs(x).max() * 1.5)
    n = int(fade * SR)
    x[:, -n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    return x / np.abs(x).max() * peak


def chord(notes, dur, attack, hold):
    """notes: (which mode, octave, loudness). A short glare first, then a long glow."""
    t = T(dur)
    env = np.minimum(1, t / attack) * (.35 * np.exp(-t / .5) + .65 * np.exp(-np.maximum(0, t - hold) / 1.7))
    return sum(glow(sun(i, o), dur, 9, 1.15) * g for i, o, g in notes) * env


# ---------- Buttons ----------
def tap():
    b = buf(.5)
    put(b, ember(sun(0, 1), .5, .13), 0)
    return done(hall(b, .5, .16), .42)


def pair(a, z, gap=.08):
    b = buf(.9)
    put(b, pan(ember(sun(a, 1), .85, .2), -.3), 0)
    put(b, pan(ember(sun(z, 1), .8, .24), .3), gap)
    return done(hall(b, .8, .22), .4)


def success():
    b = buf(2.2)
    for i, d in enumerate([0, 2, 3, 5]):
        put(b, pan(ember(sun(d, 1), 2, .5), (i - 1.5) * .35), i * .1)
    put(b, chord([(0, 0, .25), (3, 0, .2)], 2, .25, .2), .1)
    return done(hall(b, 1.6, .35), .48, .4)


# ---------- Scenes ----------
def intro():
    """Modes light up one by one and lean upward over a boil, then the Sun opens."""
    b, hit = buf(8.4), 2.8
    n = int(hit * SR)
    for i, d in enumerate([0, 3, 2, 5, 4, 7]):
        at = int(i * .36 * SR)
        put(b, glow(sun(d, -1 if i < 2 else 0), (n - at) / SR, 6) * rise(n - at, 1.5) * .42, at / SR)
    put(b, filt(rng.normal(size=(2, n)), "bandpass", [60, 420]) * (1 + drift(n, 14, .7)) * rise(n, 2) * .5, 0)
    put(b, flare(n, lambda k: k ** 3) * rise(n, 1.5), 0)
    t = T(5.6)
    put(b, np.sin(2 * np.pi * (sun(0, -3) * t + 3.5 * (1 - np.exp(-t / .09)))) * np.exp(-t / 1.3) * .5, hit)
    put(b, chord([(0, -2, .55), (3, -2, .4), (0, -1, .4), (2, -1, .34), (3, -1, .3), (5, -1, .26), (4, 0, .1)], 5.6, .02, .3), hit)
    for i, (d, at) in enumerate([(5, .5), (7, .82), (6, 1.2), (4, 1.9), (5, 2.7)]):
        put(b, pan(ember(sun(d, 1), 2.5, .7), (-1) ** i * .6) * .13, hit + at)
    return done(hall(b, 4.2, .5, .5), .8, 1.2)


def core():
    """Through the white: a quick pull, then a flare that breaks over you and cools."""
    b, hit = buf(4.2), .5
    n = int(hit * SR)
    for d in (0, 3, 5):
        t = T(hit)
        put(b, np.sin(2 * np.pi * np.cumsum(sun(d, -1) * 2 ** (1.0 * (t / hit) ** 2)) / SR) * rise(n, 2) * .3, 0)
    m = int(3.6 * SR)
    put(b, flare(m, lambda k: np.exp(-k * 7)) * np.exp(-T(3.6) / .8) * 1.3, hit)
    put(b, filt(rng.normal(size=(2, m)), "bandpass", [90, 1400]) * np.exp(-T(3.6) / .35) * .8, hit)
    t = T(3.6)
    put(b, np.sin(2 * np.pi * (sun(0, -3) * t + 4 * (1 - np.exp(-t / .07)))) * np.exp(-t / .8) * .7, hit)
    put(b, chord([(0, -1, .4), (3, -1, .34), (5, -1, .3), (6, 0, .12), (7, 0, .1)], 3.6, .015, .1), hit)
    return done(hall(b, 3.4, .5, .4), .7, .8)


def earth():
    """Earth comes into view: the chord swells far off, with a few lights on it."""
    t = T(5)
    b = buf(5.6)
    env = np.sin(np.pi * np.clip(t / 5, 0, 1)) ** 1.5
    put(b, sum(glow(sun(i, o), 5, 5, 1.7) * g for i, o, g in [(0, -1, .5), (3, -1, .42), (4, -1, .24), (5, -1, .3), (2, 0, .2)]) * env, 0)
    for i, (d, at) in enumerate([(3, 1.5), (5, 1.9), (7, 2.45), (4, 3.2)]):
        put(b, pan(ember(sun(d, 1), 2, .6), (-1) ** i * .5) * .12, at)
    return done(hall(b, 3.6, .5, .4), .5, .8)


def clouds():
    """Closing in: solar wind that fills the ears and thins out."""
    n = int(3.6 * SR)
    k = np.linspace(0, 1, n)
    air = sum(filt(rng.normal(size=(2, n)), "bandpass", [f * .8, f * 1.25]) * np.exp(-((np.sin(np.pi * k) * 3.4 - i) / .8) ** 2) * g
              for i, (f, g) in enumerate([(260, 1), (520, .8), (1050, .6), (2100, .42), (4200, .3)]))
    b = air * (1 + drift(n, 9, .25)) * np.sin(np.pi * k) ** 1.4
    b += glow(sun(3, -1), n / SR + .0001, 4, 1.8)[:, :n] * np.sin(np.pi * k) ** 2 * .1
    return done(hall(b, 1.8, .3), .42, .5)


def land():
    """Arriving at a project: a low mode with weight, and its fifth."""
    b = buf(3.6)
    put(b, pan(ember(sun(0, -1), 3.4, 1.0), -.2) * .7, 0)
    put(b, pan(ember(sun(3, -1), 3.2, .9), .25) * .5, .14)
    put(b, pan(ember(sun(5, 0), 2.6, .7), .5) * .16, .36)
    put(b, chord([(0, -2, .2), (3, -1, .1)], 3.4, .2, .1), 0)
    return done(hall(b, 2.8, .42, .25), .52, .8)


def bell(i):
    b = buf(2.2)
    put(b, pan(ember(sun([2, 3, 5][i], 1), 2.2, .75), (i - 1) * .5), 0)
    return done(hall(b, 2.0, .35, .2), .34 + .03 * i, .6)


def greet():
    """The star greeting: 2.6 s of stars gathering, 2.8 s written across the sky, 2.2 s going home."""
    b = buf(8.2)
    for i in range(46):
        k = (i / 46) ** .75
        d, o = [0, 2, 3, 4, 5, 6, 7][rng.integers(7)], int(rng.integers(0, 2))
        put(b, pan(ember(sun(d, o), 1.2, .16 + .2 * k), rng.uniform(-1, 1) * (1.05 - k)) * (.05 + .13 * k), k * 2.5)
    t = T(5.6)
    env = np.minimum(1, t / .3) * np.minimum(1, np.exp(-(t - 2.8) / 1.1))
    put(b, sum(glow(sun(i, o), 5.6, 6, 1.4) * g for i, o, g in [(0, -1, .5), (2, -1, .36), (3, -1, .36), (5, -1, .3), (2, 0, .14)]) * env, 2.5)
    for i in range(18):
        k = i / 18
        put(b, pan(ember(sun([7, 5, 4, 3, 2, 0][i % 6], 1), .9, .14), rng.uniform(-1, 1) * (.3 + k)) * .1 * (1 - k * .8), 5.4 + k * 1.9)
    return done(hall(b, 3.2, .45, .4), .58, .8)


LOOP = 12.0


def hum():
    """A 12 s glow that repeats without a seam: all its parts complete whole cycles, and its echo wraps round."""
    t = T(LOOP)
    n = len(t)
    whole = lambda f: round(f * LOOP) / LOOP
    b = np.zeros((2, n))
    for i, o, g, p, r in [(0, -2, .5, 0, 1), (3, -2, .32, -.4, 2), (0, -1, .26, .4, 3), (2, -1, .15, -.7, 2), (5, -1, .1, .7, 5)]:
        for v in (-.17, .17):
            tone = sum(h ** -1.35 * (1 + .6 * np.sin(2 * np.pi * ((h + r) % 5 + 1) / LOOP * t + h * 2 + v * 9)) *
                       np.sin(2 * np.pi * whole((sun(i, o) + v) * h) * t + h * i) for h in range(1, 7))
            b += pan(tone * (.65 + .35 * np.sin(2 * np.pi * r / LOOP * t + i + v * 9)), p) * g * .5
    fr = np.fft.rfftfreq(n, 1 / SR)
    around = lambda x, h: np.fft.irfft(np.fft.rfft(x) * h, n)
    sparks = np.where(rng.random((2, n)) > .99994, rng.normal(size=(2, n)), 0)
    b += around(sparks, fr ** 2 / (fr ** 2 + 2500 ** 2)) * .5
    wind = around(rng.normal(size=(2, n)), np.exp(-((np.log2(np.maximum(fr, 1) / 420)) / 1.1) ** 2))
    b += wind / np.abs(wind).max() * (.6 + .4 * np.sin(2 * np.pi * 2 / LOOP * t)) * .22
    b += .4 * np.stack([around(b[c], np.fft.rfft(tail(3.5)[c], n)) for c in (0, 1)])
    return b / np.abs(b).max() * .42


def pack(name, sounds, kbps):
    """One file per group. Silence between sounds hides the small offset some browsers add when they decode MP3."""
    gap, parts, where, at = buf(.12), [], {}, 0
    for key, x in sounds.items():
        if key == "bed":  # padded with itself on both sides, so the loop points can sit anywhere inside
            pad = int(.25 * SR)
            x = np.concatenate([x[:, -pad:], x, x[:, :pad]], axis=1)
        parts += [gap, x]
        at += gap.shape[1]
        where[key] = [round(at / SR, 4), round(x.shape[1] / SR, 4)]
        at += x.shape[1]
    y = np.concatenate(parts + [gap], axis=1)
    out = root / "public/sound" / f"{name}-{VERSION}.mp3"
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        wavfile.write(f.name, SR, (np.clip(y, -1, 1).T * 32767).astype(np.int16))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", f"{kbps}k", str(out)], check=True)
    print(out.name, f"{out.stat().st_size / 1024:.0f} KB", f"{y.shape[1] / SR:.1f} s")
    return {"src": f"/sound/{out.name}", "at": where}


if __name__ == "__main__":
    groups = {
        "ui": pack("ui", {"tap": tap(), "open": pair(2, 3), "close": pair(3, 2), "on": pair(3, 5, .11), "success": success()}, 96),
        "scene": pack("scene", {"intro": intro(), "core": core(), "earth": earth(), "clouds": clouds(), "land": land(),
                                "bell1": bell(0), "bell2": bell(1), "bell3": bell(2), "bed": hum()}, 80),
        # Only visits with a company link hear this one, so only they download it.
        "greet": pack("greet", {"greet": greet()}, 96),
    }
    (root / "lib/sound-map.json").write_text(json.dumps(groups, indent=2) + "\n")
