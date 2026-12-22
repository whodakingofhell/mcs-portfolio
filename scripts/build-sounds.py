#!/usr/bin/env python3
"""Makes every sound on the site from maths: no samples, no licences, nothing to credit.

Usage: pip install numpy scipy && python3 scripts/build-sounds.py   (needs ffmpeg)
Writes public/sound/ui-v1.mp3, public/sound/scene-v1.mp3 and lib/sound-map.json.

The voice is a small tuned gong, after the kulintang gong rows of the southern Philippines, over a low hum.
All notes come from one five-note scale (D E G A B), so any two sounds that overlap still agree.
"""
import json, pathlib, subprocess, tempfile
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
from scipy.io import wavfile

SR = 44100
rng = np.random.default_rng(7)
root = pathlib.Path(__file__).resolve().parent.parent
D2 = 73.42
note = lambda deg, octave=0: D2 * 2 ** (([0, 2, 5, 7, 9][deg % 5] + 12 * (deg // 5 + octave)) / 12)
T = lambda s: np.arange(int(s * SR)) / SR
st = lambda x: np.stack([x, x]) if x.ndim == 1 else x


def filt(x, kind, f, order=2):
    return sosfilt(butter(order, np.asarray(f) / (SR / 2), kind, output="sos"), x)


def pan(x, p):
    """p: -1 left to 1 right, a number or a curve."""
    a = (np.asarray(p) + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)]) * 1.2


def gong(f, dur, bright=1.0, decay=1.0):
    """One struck gong: a strong hum tone, uneven overtones that die sooner, and a slow beat between close pairs."""
    t = T(dur)
    out = np.zeros_like(t)
    for ratio, amp, d in [(1, 1, 1), (1.004, .45, .9), (2.01, .34, .6), (2.74, .22, .4), (3.76, .13, .26), (5.12, .08, .16), (6.9, .04, .1)]:
        if f * ratio > 15000:
            continue
        a = amp * (bright if ratio > 1.5 else 1)
        out += a * np.sin(2 * np.pi * f * ratio * t + rng.uniform(0, .4)) * np.exp(-t / (decay * d))
    tap = filt(rng.normal(size=len(t)), "bandpass", [900, 5200]) * np.exp(-t / .006) * .35 * bright
    return (out + tap) * np.minimum(1, t / .0015)


def sweep(dur, curve, q=.35):
    """Air: noise through a band whose centre follows curve(0..1) in Hz. Done in short overlapping blocks."""
    n, hop = int(dur * SR), 1024
    src, out, win = rng.normal(size=(2, n + 2 * hop)), np.zeros((2, n + 2 * hop)), np.hanning(2 * hop)
    for i in range(0, n, hop):
        f = float(np.clip(curve(i / n), 40, 14000))
        lo, hi = f * (1 - q), min(f * (1 + q), 20000)
        spec = np.fft.rfft(src[:, i:i + 2 * hop] * win)
        fr = np.fft.rfftfreq(2 * hop, 1 / SR)
        mask = np.exp(-((np.log2(np.maximum(fr, 1) / f)) / np.log2(hi / lo)) ** 2 * 2)
        out[:, i:i + 2 * hop] += np.fft.irfft(spec * mask) * np.sqrt(1000 / f) ** .8
    out = out[:, :n]
    return out / (np.abs(out).max() + 1e-9)


def room(x, dur, wet, dark=5000):
    x = st(x)
    t = T(dur)
    ir = rng.normal(size=(2, len(t))) * np.exp(-t * 6.9 / dur) * np.minimum(1, t / .012)
    ir = filt(filt(ir, "lowpass", dark), "highpass", 140)
    ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True))
    return np.stack([fftconvolve(x[c], ir[c]) for c in (0, 1)])[:, :x.shape[1]] * wet + x


def place(buf, x, at):
    x, i = st(x), int(at * SR)
    m = min(x.shape[1], buf.shape[1] - i)
    buf[:, i:i + m] += x[:, :m]


def done(x, peak, tail=.08):
    x = filt(st(x), "highpass", 28)
    n = int(tail * SR)
    x[:, -n:] *= np.cos(np.linspace(0, np.pi / 2, n)) ** 2
    return x / np.abs(x).max() * peak


# ---------- Buttons ----------
def tap():
    """Every ordinary press: a key going down, with a small gong inside it. The player moves it along the scale."""
    b = np.zeros((2, int(.42 * SR)))
    t = T(.05)
    key = filt(rng.normal(size=len(t)), "bandpass", [1500, 6500]) * np.exp(-t / .0035) + .9 * np.sin(2 * np.pi * 190 * t) * np.exp(-t / .012)
    place(b, key * .5, 0)
    place(b, gong(note(0, 3), .42, .55, .11) * .5, .004)
    return done(room(b, .35, .12), .5)


def pair(a, b_, gap=.075):
    b = np.zeros((2, int(.75 * SR)))
    place(b, pan(gong(note(a, 2), .7, .5, .2), -.25), 0)
    place(b, pan(gong(note(b_, 2), .6, .5, .24), .25), gap)
    return done(room(b, .6, .2), .45)


def success():
    b = np.zeros((2, int(1.8 * SR)))
    for i, d in enumerate([5, 7, 8, 10]):
        place(b, pan(gong(note(d, 1), 1.6, .6, .45), (i - 1.5) * .3), i * .095)
    return done(room(b, 1.2, .3), .5, .3)


# ---------- Scenes ----------
def intro():
    """6.5 s. Air spirals in from both sides, gongs circle faster and faster, then one deep strike opens the hum."""
    b = np.zeros((2, int(6.5 * SR)))
    hit = 2.6
    air = sweep(hit, lambda k: 220 * 2 ** (k ** 2 * 4.2))
    k = np.linspace(0, 1, air.shape[1])
    turn = np.sin(2 * np.pi * (1.2 * k + 3.2 * k ** 3))
    place(b, pan(air.mean(0), turn * .9) * k ** 2.6 * .62, 0)
    at, i, seq = .1, 0, [0, 3, 1, 4, 2, 5, 3, 6, 4, 7, 5, 8, 7, 9, 8, 10]
    while at < hit - .05:
        p = at / hit
        place(b, pan(gong(note(seq[i % 16], 2), 1.3, .5 + .5 * p, .32), .85 * np.sin(i * 2.1)) * (.1 + .2 * p), at)
        at += .36 * (1 - p) ** 1.1 + .06
        i += 1
    t = T(3.8)
    sub = np.sin(2 * np.pi * (D2 / 2 * t + 26 * (1 - np.exp(-t / .05)) * .05)) * np.exp(-t / 1.0) * np.minimum(1, t / .004)
    place(b, sub * .85, hit)
    for d, g, p in [(0, .55, 0), (3, .34, -.5), (5, .3, .5), (9, .14, -.2)]:
        place(b, pan(gong(note(d), 3.8, .8, 1.5), p) * g, hit)
    glitter = sweep(3.4, lambda k: 7500 * (1 - .5 * k))
    place(b, glitter * np.exp(-T(3.4) / .8) * .12, hit)
    return done(room(b, 3.2, .42), .8, .9)


def core():
    """Through the white flash: a fast pull upward, a soft blow, then it hangs in the air."""
    b = np.zeros((2, int(3.8 * SR)))
    hit = .55
    air = sweep(hit, lambda k: 500 * 2 ** (k * 4))
    place(b, air * np.linspace(0, 1, air.shape[1]) ** 2 * .6, 0)
    t = T(3.2)
    place(b, np.sin(2 * np.pi * (36 * t + 2.2 * (1 - np.exp(-t / .06)))) * np.exp(-t / .7) * .9 * np.minimum(1, t / .003), hit)
    burst = sweep(2.4, lambda k: 5200 * 2 ** (-k * 4))
    place(b, burst * np.exp(-T(2.4) / .45) * .5, hit)
    for d, p in [(5, -.6), (8, .6), (10, 0)]:
        place(b, pan(gong(note(d), 3.2, 1, 1.1), p) * .2, hit)
    return done(room(b, 2.6, .45), .72, .6)


def earth():
    """Earth comes into view: a warm bowed chord that swells and lets go."""
    t = T(5)
    env = np.sin(np.pi * np.clip(t / 5, 0, 1)) ** 1.6
    b = np.zeros((2, len(t)))
    for d, g, p in [(0, .5, 0), (3, .4, -.5), (5, .34, .5), (6, .22, -.7), (8, .2, .7)]:
        f = note(d)
        for det in (-.6, .5):
            ph = 2 * np.pi * (f * t + det * t) + 1.2 * np.sin(2 * np.pi * .17 * t + p)
            tone = np.sin(ph) + .28 * np.sin(2 * ph) + .1 * np.sin(3 * ph)
            b += pan(tone, p) * g * .5
    b *= env
    place(b, pan(gong(note(8, 1), 2.6, .7, .9), .3) * .16, 1.3)
    place(b, pan(gong(note(10, 1), 2.2, .7, .9), -.3) * .13, 1.75)
    return done(room(b, 2.8, .4, 3500), .5, .6)


def clouds():
    """Closing in on the cloud: wind that fills up and thins out."""
    air = sweep(3.4, lambda k: 380 * 2 ** (np.sin(np.pi * k) * 2.3), .6)
    k = np.linspace(0, 1, air.shape[1])
    return done(room(air * np.sin(np.pi * k ** .8) ** 2, 1.6, .25), .42, .5)


def land():
    """Arriving at a project: two low gongs and a small high answer."""
    b = np.zeros((2, int(3.4 * SR)))
    place(b, pan(gong(note(0, 1), 3.2, .5, 1.1), -.2) * .6, 0)
    place(b, pan(gong(note(3, 1), 3, .5, 1), .25) * .4, .16)
    place(b, pan(gong(note(9, 1), 2.4, .5, .6), .5) * .12, .42)
    return done(room(b, 2.4, .4), .5, .7)


LOOP = 12.0


def bed():
    """12 s hum that repeats without a seam: every frequency and wobble completes whole cycles in the loop."""
    t = T(LOOP)
    w = lambda f: round(f * LOOP) / LOOP
    b = np.zeros((2, len(t)))
    for d, g, p, r in [(0, .55, 0, 1), (3, .3, -.4, 2), (5, .24, .4, 3), (8, .1, -.7, 2), (10, .07, .7, 5)]:
        f = note(d)
        for det in (-.17, .17):
            lfo = .65 + .35 * np.sin(2 * np.pi * r / LOOP * t + d + det * 9)
            tone = sum(a * np.sin(2 * np.pi * w((f + det) * h) * t + h * d) for h, a in [(1, 1), (2, .35), (3, .16), (4, .08), (6, .04)])
            b += pan(tone * lfo, p) * g * .5
    # Air in the loop: noise built from its spectrum, so its end meets its start.
    n = len(t)
    fr = np.fft.rfftfreq(n, 1 / SR)
    shape = np.exp(-((np.log2(np.maximum(fr, 1) / 900)) / 1.6) ** 2)
    air = np.stack([np.fft.irfft(shape * np.exp(2j * np.pi * rng.random(len(fr))), n) for _ in (0, 1)])
    b += air / np.abs(air).max() * (.7 + .3 * np.sin(2 * np.pi * 2 / LOOP * t)) * .2
    return b / np.abs(b).max() * .42


def pack(name, sounds, kbps):
    """One file per group. Silence between sounds hides the small offset some browsers add when they decode MP3."""
    gap, parts, where, at = np.zeros((2, int(.12 * SR))), [], {}, 0
    for key, x in sounds.items():
        if key == "bed":  # padded with itself on both sides, so the loop points can sit anywhere inside
            pad = int(.25 * SR)
            x = np.concatenate([x[:, -pad:], x, x[:, :pad]], axis=1)
        parts += [gap, x]
        at += gap.shape[1]
        where[key] = [round(at / SR, 4), round(x.shape[1] / SR, 4)]
        at += x.shape[1]
    y = np.concatenate(parts + [gap], axis=1)
    out = root / "public/sound" / f"{name}-v1.mp3"
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        wavfile.write(f.name, SR, (np.clip(y, -1, 1).T * 32767).astype(np.int16))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", f"{kbps}k", str(out)], check=True)
    print(out.name, f"{out.stat().st_size / 1024:.0f} KB", f"{y.shape[1] / SR:.1f} s")
    return {"src": f"/sound/{out.name}", "at": where}


if __name__ == "__main__":
    groups = {
        "ui": pack("ui", {"tap": tap(), "open": pair(3, 5), "close": pair(5, 3), "on": pair(5, 8, .1), "success": success()}, 96),
        "scene": pack("scene", {"intro": intro(), "core": core(), "earth": earth(), "clouds": clouds(), "land": land(), "bed": bed()}, 96),
    }
    (root / "lib/sound-map.json").write_text(json.dumps(groups, indent=2) + "\n")
