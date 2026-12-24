"""Cuts and layers recordings into the sound effects of the game.

    python3 tools/sounds.py <kenney> <cdogs>

<kenney>  public/sounds of the npm package game-sound-effects 0.2.3.
          Only the folders by Kenney are used.
<cdogs>   usr/share/games/cdogs-sdl/sounds of the Ubuntu package
          cdogs-sdl-data 2.0.0. Only files marked CC0-1.0 in its
          copyright file are used. See public/sounds/credits.txt.

Needs numpy and ffmpeg. Writes public/sounds/<hash>.mp3 and public/clips.js
(format it with Prettier), and prints the sources for credits.txt.
"""
import glob
import hashlib
import json
import os
import subprocess
import sys

import numpy as np

SR = 44100
kenney, cdogs = sys.argv[1:3]
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
folders = {
    'rpg': 'rpg-audio',
    'hit': 'impact-sounds',
    'sci': 'sci-fi-sounds',
    'jingle': 'music-jingles',
    'casino': 'casino-audio',
    'ui': 'ui-audio',
}
used, cache = set(), {}
roll = np.random.default_rng(7)


def load(name):
    """'hit/impactWood_light_000' is by Kenney, '@ricochet/0' from C-Dogs."""
    if name not in cache:
        if name[0] == '@':
            path = glob.glob(os.path.join(cdogs, name[1:]) + '.*')[0]
        else:
            folder, file = name.split('/')
            path = os.path.join(kenney, folders[folder], file + '.mp3')
        used.add(name)
        raw = subprocess.run(
            ['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
            capture_output=True, check=True).stdout
        x = np.frombuffer(raw, np.float32).astype(float)
        cache[name] = x / np.abs(x).max()
    return cache[name]


def bend(x, rate, to=None):
    """Play faster and higher, or slower and lower, like a tape."""
    if to is None:
        steps = np.arange(0, len(x) - 1, rate)
    else:
        n = int(len(x) / ((rate + to) / 2))
        steps = np.cumsum(np.linspace(rate, to, n))
        steps = steps[steps < len(x) - 1]
    if max(rate, to or 0) > 1.2:
        x = tone(x, high=SR / 2 / max(rate, to or 0))
    return np.interp(steps, np.arange(len(x)), x)


def tone(x, low=0, high=0):
    """Take away what is below `low` or above `high`, with gentle slopes."""
    n = len(x) + 2048
    f = np.maximum(np.fft.rfftfreq(n, 1 / SR), 1)
    X = np.fft.rfft(x, n)
    if low:
        X = X / (1 + (low / f) ** 4)
    if high:
        X = X / (1 + (f / high) ** 4)
    return np.fft.irfft(X, n)[: len(x)]


def cut(name, rate=1, to=None, skip=0, len_=None, low=0, high=0, fade=0.03, rise=0, back=False):
    x = load(name)
    # Every cut starts at the sound, not at the silence before it.
    start = int(np.argmax(np.abs(x) > 0.02)) + int(skip * SR)
    x = x[start:]
    if len_:
        x = x[: int(len_ * SR * (rate + (to or rate)) / 2)]
    x = bend(x, rate, to)
    if low or high:
        x = tone(x, low, high)
    if back:
        x = x[::-1]
    x = x.copy()
    k = min(len(x), int(fade * SR))
    x[len(x) - k:] *= np.linspace(1, 0, k)
    k = max(1, min(len(x), int((rise or 0.001) * SR)))
    x[:k] *= np.linspace(0, 1, k) ** 1.5
    return x


def mix(*layers):
    """Layers are (start, level, sound)."""
    n = max(int(at * SR) + len(x) for at, _, x in layers)
    out = np.zeros(n)
    for at, level, x in layers:
        i = int(at * SR)
        out[i: i + len(x)] += level * x
    return out


def space(x, level=0.12, size=0.22, bright=3800):
    """A small hall around the recordings puts them in the same place."""
    n = int(size * 2.2 * SR)
    t = np.arange(n) / SR
    walls = roll.normal(size=n) * np.exp(-t / (size / 3)) * np.minimum(1, t / 0.008)
    walls = tone(walls, 250, bright)
    walls /= np.sqrt((walls ** 2).sum())
    size_ = len(x) + n
    wet = np.fft.irfft(np.fft.rfft(x, size_) * np.fft.rfft(walls, size_), size_)
    return np.concatenate([x, np.zeros(n)]) + level * wet


def heard(x):
    """Loudest moment on the small speaker of a phone, in dB."""
    n = len(x) * 2
    f = np.fft.rfftfreq(n, 1 / SR)
    y = np.fft.irfft(np.fft.rfft(x, n) * ((f / 350) ** 2 / (1 + (f / 350) ** 2)), n)[: len(x)]
    k = int(SR * 0.06)
    return 10 * np.log10(np.convolve(y ** 2, np.ones(k) / k, 'same').max() + 1e-12)


def finish(x, loud):
    x = tone(x, 45)
    # The limiter rounds the peaks, so approach the wanted loudness in steps.
    y = x
    gain = 1
    for _ in range(12):
        gain *= 10 ** ((loud - heard(y)) / 20)
        y = np.tanh(x * gain / 0.92) * 0.92
        if abs(loud - heard(y)) < 0.2:
            break
    level = np.abs(y) > 0.004
    end = min(len(y), len(y) - int(np.argmax(level[::-1])) + int(0.02 * SR))
    y = y[:end].copy()
    k = min(len(y), int(0.02 * SR))
    y[len(y) - k:] *= np.linspace(1, 0, k)
    return y


def slap(x, time=0.13, level=0.4):
    return mix((0, 1, x), (time, level, tone(x, high=2600)), (time * 2, level * 0.4, tone(x, high=1700)))


takes = {}


def add(name, loud, *versions, hall=0.12, size=0.22):
    takes[name] = [finish(space(v, hall, size) if hall else v, loud) for v in versions]


K = 'hit/impact'

# Menus: knocks on wood, glass, coins and a small bell.
add('tap', -23, *[mix((0, 1, cut(f'{K}Wood_light_00{i}', r, len_=0.09)), (0, 0.15, cut('ui/click3', 1.1)))
                  for i, r in [(0, 1.7), (1, 1.85), (2, 1.75), (3, 1.62)]], hall=0.05)
add('back', -23, *[mix((0, 1, cut(f'{K}Wood_light_00{i}', r, len_=0.1)), (0.045, 0.5, cut(f'{K}Wood_light_00{i}', r * 0.8, len_=0.1)))
                   for i, r in [(4, 1.35), (2, 1.25)]], hall=0.05)
add('error', -19, *[mix((0, 1, cut(f'{K}Wood_medium_00{i}', 1.15, len_=0.2)), (0.135, 0.85, cut(f'{K}Wood_medium_00{j}', 1.02, len_=0.25)),
                        (0, 0.4, cut(f'{K}Plank_medium_00{i}', 1.3, len_=0.12)), (0.135, 0.35, cut(f'{K}Plank_medium_00{j}', 1.2, len_=0.12)))
                    for i, j in [(0, 1), (2, 3)]])
add('notice', -17, mix((0, 0.8, cut(K + 'Bell_heavy_000', 2.4, low=300, len_=0.5, fade=0.3)), (0.17, 1, cut(K + 'Bell_heavy_002', 3.0, low=300, len_=0.55, fade=0.4))), hall=0.2)
add('join', -19, *[mix((0, 1, cut(f'{K}Glass_light_00{i}', 1.0)), (0, 0.6, cut(f'rpg/bookPlace{j}', 1.3, len_=0.12)))
                   for i, j in [(0, 1), (2, 3)]])
add('equip', -20, *[mix((0, 0.7, cut(f'rpg/handleSmallLeather{i}', 1.1)), (0.09, 0.8, cut(f'rpg/beltHandle{j}', 0.95)), (0.2, 1, cut('rpg/metalLatch', r)))
                    for i, j, r in [('', 1, 0.85), ('2', 2, 0.92)]])
add('buy', -16, *[mix((0, 1, cut(f'rpg/handleCoins{i}', r, len_=0.5)), (0.02, 0.5, cut('rpg/metalLatch', 0.8)),
                      (0.2, 0.42, cut(f'{K}Bell_heavy_00{j}', 3.3, low=400, len_=0.45, fade=0.3)))
                  for i, r, j in [('', 1.05, 1), ('2', 0.95, 3)]])
add('coins', -19, mix(*[(t, l, cut(n, r)) for t, l, n, r in [
    (0, 0.9, 'casino/chips-collide-1', 1), (0.13, 0.7, 'casino/chip-lay-1', 1.05), (0.22, 0.8, 'casino/chips-collide-3', 0.95),
    (0.29, 0.6, 'casino/chip-lay-2', 1), (0.36, 0.9, 'rpg/handleCoins2', 1), (0.47, 0.7, 'casino/chips-collide-2', 1.1),
    (0.53, 0.5, 'casino/chips-stack-3', 1), (0.66, 0.8, 'rpg/handleCoins', 1.1)]]))
add('reward', -17, mix((0, 1, cut('jingle/jingles_PIZZI10', 1.335)), (0.02, 0.55, cut('jingle/jingles_STEEL10', 1.335)), (0.46, 0.7, cut('jingle/jingles_STEEL16', 1.335)),
                       (0.42, 0.45, cut('rpg/handleCoins', 1.05)), (0.6, 0.25, cut(K + 'Bell_heavy_001', 3.2, low=400, len_=0.7, fade=0.5))), hall=0.2, size=0.35)

# The count-in is a drummer's: three stick hits, then the bell of the ring.
add('tick', -18, *[mix((0, 1, cut(f'{K}Wood_light_00{i}', 1.25, len_=0.16)), (0.004, 0.6, cut(f'{K}Plank_medium_00{i}', 1.5, len_=0.14)))
                   for i in (0, 1, 3)], hall=0.18)
add('go', -15, mix((0, 1, cut(K + 'Bell_heavy_000', 1.5, low=200, len_=1.0, fade=0.7)), (0, 0.8, cut(K + 'Punch_heavy_001', 1.3)),
                   (0.13, 0.7, cut(K + 'Bell_heavy_003', 1.52, low=200, len_=0.9, fade=0.7)), (0, 0.4, cut(K + 'Plate_medium_002', 1.1))), hall=0.2, size=0.4)
add('start', -20, mix((0, 0.8, cut('rpg/doorOpen_1', 0.85)), (0.1, 0.4, cut('rpg/creak2', 0.8, len_=0.5)), (0.12, 0.5, cut('rpg/cloth3', 0.8)),
                      (0.72, 1, cut('sci/impactMetal_000', 1.1)), (0.72, 0.7, cut(K + 'Plate_heavy_002', 0.9))), hall=0.22, size=0.45)
add('clock', -21, cut(K + 'Metal_light_000', 1.5, len_=0.1), cut(K + 'Metal_light_002', 1.22, len_=0.1))
rings = [0, 0.105, 0.2, 0.31, 0.405, 0.515, 0.61, 0.72, 0.81]
add('alarm', -17, mix(*[(t, 0.75 + 0.25 * (i % 2), cut(f'{K}Bell_heavy_00{i % 4}', 1.75 + 0.03 * (i % 3), low=250, len_=0.3 if i < 8 else 0.9, fade=0.2 if i < 8 else 0.7))
                       for i, t in enumerate(rings)]), hall=0.2, size=0.4)
# A heartbeat.
add('warn', -20, *[mix((0, 1, cut(f'{K}Punch_medium_00{i}', 1.25, len_=0.2)), (0.17, 0.7, cut(f'{K}Punch_medium_00{i}', 1.1, len_=0.22)),
                       (0, 0.3, cut(f'{K}Generic_light_00{i}', 0.9)), (0.17, 0.2, cut(f'{K}Generic_light_00{i}', 0.8)))
                   for i in (0, 1)], hall=0.05)

# The disc: an arm in a sleeve, air along an edge, a glove, steel on steel.
add('throw', -18, *[mix((0, 0.75, cut(f'rpg/cloth{c}', 1.7, low=200)), (0.015, 1, cut(f'rpg/knifeSlice{k}', r, low=350, len_=0.3, fade=0.12)),
                        (0, 0.22, cut(f'{K}Plate_light_00{p}', 1.7, low=900, len_=0.25, fade=0.2)))
                    for c, k, r, p in [(1, '', 1.12, 0), (2, '2', 1.0, 1), (3, '', 0.95, 2), (4, '2', 1.18, 3)]])
add('catch', -18, *[mix((0, 1, cut(f'{K}Punch_medium_00{i}', 1.6, len_=0.16, low=150)), (0, 0.8, cut(f'rpg/handleSmallLeather{l}', 1.25, skip=0.05)),
                        (0.004, 0.32, cut(f'{K}Metal_light_00{i}', r, low=700, len_=0.16, fade=0.12)))
                    for i, l, r in [(0, '', 1.2), (1, '2', 1.3), (2, '', 1.1), (3, '2', 1.25)]], hall=0.08)
add('spark', -19, *[mix((0, 1, cut(f'{K}Metal_medium_00{i}', 1.15)), (0, 0.55, cut(f'@ricochet/{r}', 1.15, low=400)), (0, 0.5, cut(f'{K}Plate_light_00{i}', 1.2, low=300)))
                    for i, r in [(0, 0), (1, 3), (2, 5), (3, 7)]], hall=0.16)
add('clash', -15, *[mix((0, 1, cut(f'{K}Plate_heavy_00{i}', 1.25)), (0, 0.8, cut(f'{K}Metal_light_00{i}', 0.8, low=300)), (0.012, 0.8, cut(f'{K}Metal_heavy_00{i}', 1.3)),
                        (0.02, 0.5, cut(f'@ricochet/{r}', 0.9, low=400)), (0.17, 0.2, cut(f'casino/chips-collide-{i + 1}', 1.3)), (0.29, 0.13, cut(f'casino/chip-lay-{min(i + 1, 3)}', 1.4)))
                    for i, r in [(0, 1), (2, 4), (3, 8)]], hall=0.22, size=0.35)
add('dash', -19, *[mix((0, 1, cut(f'hit/footstep_concrete_00{i}', 1.0, low=150)), (0.02, 1, cut(f'rpg/cloth{c}', 1.9, low=250)), (0.03, 0.7, cut(f'@hits/gas/{w}', 1.0)),
                       (0.03, 0.35, cut('@launch', r, low=500, len_=0.25, fade=0.15)))
                   for i, c, w, r in [(0, 2, 0, 1.0), (2, 4, 3, 1.1), (3, 1, 6, 0.92)]], hall=0.08)
add('dodge', -18, *[mix((0, 1, cut(f'rpg/drawKnife{k}', r, low=500)), (0, 0.6, cut(f'rpg/cloth{c}', 2.1, low=300)), (0.12, 0.2, cut(f'{K}Bell_heavy_00{b}', 4.0, low=900, len_=0.4, fade=0.3)))
                    for k, r, c, b in [(1, 1.0, 3, 0), (2, 1.35, 1, 2)]], hall=0.16)
add('block', -15, *[mix((0, 1, cut(f'{K}Plate_heavy_00{i}', 0.95)), (0, 0.75, cut(f'rpg/metalPot{p}', r, low=200, len_=0.7, fade=0.4)), (0.006, 0.7, cut(f'{K}Glass_heavy_00{i}', 1.1)),
                        (0, 0.7, cut(f'{K}Punch_heavy_00{i}', 1.2, len_=0.25)))
                    for i, p, r in [(0, 1, 1.1), (1, 3, 1.25), (3, 2, 1.0)]], hall=0.2, size=0.35)

# Power-ups
add('spawn', -23, mix((0, 1, cut(K + 'Glass_light_000', 1.1)), (0.09, 0.9, cut(K + 'Glass_light_002', 1.45))), mix((0, 1, cut(K + 'Glass_light_003', 1.15)), (0.1, 0.9, cut(K + 'Glass_light_001', 1.5))), hall=0.18)
add('boost', -17, mix((0, 0.7, cut('rpg/cloth4', 1.8, low=250)), (0.02, 0.5, cut('@launch', 0.85, low=400)), (0.05, 1, cut('jingle/jingles_PIZZI16', 1.5)), (0.05, 0.4, cut('jingle/jingles_STEEL16', 1.5, len_=0.5, fade=0.3))))
add('guard', -17, mix((0, 0.9, cut('rpg/drawKnife1', 0.85)), (0.21, 1, cut(K + 'Plate_medium_000', 1.05)), (0.21, 0.6, cut('rpg/metalPot2', 1.25, low=300, len_=0.5, fade=0.35)), (0.21, 0.5, cut(K + 'Punch_medium_002', 1.1))), hall=0.18)
add('mega', -14, mix((0, 1, cut('@knuckles', 1.0, len_=0.36)), (0.3, 0.75, cut('@chars/alert/zombie/1', 0.95, 0.8, low=120)), (0.62, 1, cut(K + 'Punch_heavy_000', 1.0)), (0.62, 0.6, cut(K + 'Plate_heavy_003', 0.8))), hall=0.18, size=0.35)

# An alien is cut in half: the edge, the body, the goo, and two landings.
goo = [(0.0, 0.42), (0.9, 1.35), (2.2, 2.65), (3.95, 4.4)]
add('slice', -13.5, *[mix((0, 0.8, cut(f'rpg/drawKnife{d}', r, low=900, len_=0.2, fade=0.08)),
                          (0.035, 1.15, cut(f'@hits/knife_flesh/{a}', 0.92)), (0.09, 0.9, cut(f'@hits/knife_flesh/{b}', 0.6, high=5200)),
                          (0.05, 0.55, cut(f'{K}Punch_heavy_00{i}', 1.35, len_=0.2)),
                          (0.17, 0.75, cut('sci/slime_001', 1.0, skip=goo[i][0], len_=0.42, low=180, fade=0.14, rise=0.02)),
                          (0.71, 0.9, cut(f'{K}Punch_heavy_00{i}', 1.15, len_=0.3)), (0.72, 0.6, cut(f'@hits/knife_flesh/{c}', 0.55, high=3200)),
                          (0.87, 0.6, cut(f'{K}Punch_medium_00{i}', 1.0, len_=0.25)), (0.88, 0.35, cut(f'@hits/knife_flesh/{a}', 0.5, high=2600)))
                      for i, (d, r, a, b, c) in enumerate([(1, 1.15, 0, 4, 8), (2, 1.45, 2, 6, 1), (1, 1.0, 5, 8, 3), (2, 1.3, 7, 1, 6)])], hall=0.14)
add('zap', -16, *[mix((0, 1, cut(f'sci/explosionCrunch_00{e}', r, len_=0.7, fade=0.35)), (0.05, 0.6, cut('@gas_leak', 1.1, low=900, len_=0.75, fade=0.5)), (0, 0.6, cut('@explosion_small', b, len_=0.4, fade=0.3)))
                  for e, r, b in [(2, 1.15, 1.1), (0, 1.4, 0.95)]], hall=0.14)
add('score', -17, *[mix((0, 1, cut('jingle/jingles_STEEL16', r)), (0, 0.6, cut('jingle/jingles_PIZZI16', r)), (0.1, 0.3, cut(K + 'Bell_heavy_002', 2.6 * r / 1.26, low=400, len_=0.5, fade=0.4)))
                    for r in (1.26, 1.335)], hall=0.16)
add('doomed', -17, mix((0, 0.8, cut(K + 'Punch_heavy_002', 0.85)), (0.08, 1, cut('jingle/jingles_SAX00', 0.84, 0.72)), (0.3, 0.25, cut('rpg/metalPot1', 0.8, low=200, len_=0.8, fade=0.5))), hall=0.18, size=0.4)

# Voices. Real people and animals, played faster or slower for each alien.
V = '@chars/die/'
A = '@chars/alert/'
screams = [
    [(V + 'man/4', 1.75, 1.45), (V + 'man/7', 1.85, 1.5)],  # Zipp
    [(V + 'alien/1', 1.0, 0.8), (V + 'alien/0', 1.1, 0.85)],  # Pip
    [(V + 'woman/1', 1.22, 1.0), (V + 'woman/2', 1.3, 1.05)],  # Nova
    [(V + 'man/3', 1.12, 0.9), (V + 'man/6', 1.2, 0.95)],  # Blaze
    [(V + 'man/5', 1.55, 1.3), (V + 'man/3', 1.5, 1.2)],  # Echo
    [(V + 'woman/4', 1.15, 0.95), (V + 'woman/3', 1.35, 1.1)],  # Luna
    [(V + 'zombie/3', 1.9, 1.5), (V + 'zombie/4', 1.6, 1.3)],  # Nori
    [(V + 'zombie/0', 0.85, 0.7), (V + 'man/5', 0.85, 0.7)],  # Rokk
    [(V + 'woman/1', 1.55, 1.25), (V + 'woman/4', 1.5, 1.2)],  # Lyra
]
chatter = [
    [('@hahaha', 1.55, None), (A + 'man/0', 1.9, None)],
    [(A + 'alien/0', 1.05, None), (A + 'alien/1', 1.1, None)],
    [(A + 'woman/1', 1.2, None), (A + 'woman/0', 1.6, None)],
    [('@hahaha', 1.05, None), (A + 'man/1', 1.25, None)],
    [('@hahaha', 1.3, None), (A + 'man/0', 1.5, None)],
    [(A + 'woman/0', 1.85, None), (A + 'woman/1', 1.0, None)],
    [(A + 'zombie/1', 1.75, None), (A + 'zombie/3', 1.9, None)],
    [('@hahaha', 0.72, None), (A + 'zombie/0', 0.85, None)],
    [(A + 'woman/1', 1.5, None), ('@hahaha', 1.9, None)],
]
for kind, loud, longest, cast in [('yelp', -13, 0.8, screams), ('emote', -17, 0.7, chatter)]:
    for i, lines in enumerate(cast):
        sung = [cut(n, r, to, len_=longest, low=140, fade=0.1) for n, r, to in lines]
        add(kind + str(i), loud, *[slap(x) if i == 4 else x for x in sung], hall=0.14)

# The arenas
add('laser', -23, mix((0, 1, cut('sci/forceField_002', 0.9)), (0.25, 0.7, cut('sci/laserLarge_000', 0.7, low=200)), (0, 0.5, cut('sci/doorOpen_001', 1.0, len_=0.6, fade=0.3))))
add('fall', -21, *[cut('@gas_leak', r, r * 0.45, skip=0.1, len_=0.75, low=250, rise=0.6, fade=0.04) for r in (1.7, 1.5)])
add('impact', -15, *[mix((0, 1, cut(f'@explosion/{e}', 1.15, len_=0.9, fade=0.6)), (0, 1, cut(f'{K}Mining_00{i}', 1.1)), (0.2, 0.35, cut(f'@footsteps/gravel/{i}', 0.9)),
                         (0.38, 0.28, cut(f'@footsteps/gravel/{i + 3}', 1.1)), (0.55, 0.2, cut(f'@footsteps/gravel/{i + 5}', 1.0)))
                     for i, e in [(0, 0), (1, 3), (2, 5)]], hall=0.18, size=0.45)
add('beam', -23, mix((0, 1, cut('sci/spaceEngineSmall_002', 1.5, 2.1, skip=0.5, len_=1.1, low=200, rise=0.25, fade=0.4)), (0, 0.7, cut('sci/forceField_000', 1.2, low=200))))
add('stun', -16, *[mix((0, 1, cut(f'{K}Tin_medium_00{i}', 1.0)), (0, 0.8, cut(f'rpg/metalPot{p}', r, low=250, len_=0.5, fade=0.35)), (0.02, 0.5, cut(f'{K}Punch_medium_00{i}', 1.2)), (0.09, 0.4, cut(f'@ricochet/{i}', 1.5, low=600, len_=0.25, fade=0.15)))
                   for i, p, r in [(0, 1, 1.35), (1, 3, 1.4), (3, 2, 1.2)]])

# Results. The long notes come from one held note of the saxophone.
note = cut('jingle/jingles_SAX07', skip=0.72, fade=0.12)


def horn(semitones, long=None):
    x = bend(note, 2 ** (semitones / 12) * (1 + roll.normal() * 0.0025))
    if long and len(x) > long * SR:
        x = x[: int(long * SR)].copy()
        k = int(0.05 * SR)
        x[-k:] *= np.linspace(1, 0, k)
    return x


def chord(at, long, *steps):
    # People never start a note at exactly the same time.
    return [(at + abs(roll.normal()) * 0.012, 0.55 + roll.random() * 0.15, horn(s, long)) for s in steps]


add('roundWin', -17, mix((0, 1, cut('jingle/jingles_SAX10', 1)), (0.01, 0.7, cut('jingle/jingles_STEEL10', 1)), (0.45, 0.25, cut(K + 'Bell_heavy_000', 2.67, low=400, len_=0.6, fade=0.45)),
                         (0.5, 0.35, cut('@hahaha', 1.5, low=200))), hall=0.18, size=0.4)
add('roundLose', -19, mix((0, 1, cut('jingle/jingles_SAX11', 0.94)), (0.01, 0.4, cut('jingle/jingles_PIZZI11', 0.94))), hall=0.18, size=0.4)
# D is 0: G major, C major, D major, and home.
fanfare = [*chord(0, 0.13, 0, 5, 9), *chord(0.17, 0.13, 0, 5, 9), *chord(0.34, 0.13, 0, 5, 9), *chord(0.51, 0.36, 2, 5, 10),
           *chord(0.93, 0.36, 4, 7, 12), *chord(1.35, 0.8, 0, 5, 9, 17)]
booms = [(t, 0.8, cut(f'{K}Punch_heavy_00{i % 4}', 1.1)) for i, t in enumerate([0, 0.51, 0.93, 1.35])]
add('victory', -15, mix(*fanfare, *booms, (1.35, 0.6, cut('jingle/jingles_STEEL10', 1)), (1.36, 0.35, cut(K + 'Bell_heavy_001', 1.5, low=250, len_=1.2, fade=0.9)),
                        (1.75, 0.45, cut('@hahaha', 1.55, low=200)), (1.95, 0.35, cut('@hahaha', 1.1, low=200)), (2.05, 0.3, cut(A + 'woman/1', 1.2, low=200))), hall=0.2, size=0.5)
add('defeat', -17, mix((0, 1, cut('jingle/jingles_SAX07', 0.92, 0.86)), (0.02, 0.4, cut('jingle/jingles_PIZZI07', 0.92, 0.86)), (1.35, 0.4, cut(K + 'Punch_heavy_003', 0.9)), (1.4, 0.3, cut('rpg/metalPot1', 0.9, low=200, len_=0.9, fade=0.6))), hall=0.18, size=0.4)

# One file. The click at the start shows how much silence a decoder adds.
gap = np.zeros(int(0.06 * SR))
click = np.zeros(int(0.1 * SR))
click[:44] = 0.9
parts, clips, at = [click], {}, len(click)
for name, list_ in takes.items():
    clips[name] = []
    for x in list_:
        clips[name].append([round(at / SR, 4), round(len(x) / SR, 4)])
        parts += [x, gap]
        at += len(x) + len(gap)
pcm = (np.clip(np.concatenate(parts), -1, 1) * 32767).astype('<i2').tobytes()
if len(sys.argv) > 3:  # Keep an uncompressed copy to listen to.
    with open(sys.argv[3], 'wb') as f:
        f.write(pcm)
mp3 = subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1',
                      '-c:a', 'libmp3lame', '-q:a', '5', '-f', 'mp3', '-'], input=pcm, capture_output=True, check=True).stdout
file = 'sounds/' + hashlib.sha256(mp3).hexdigest()[:10] + '.mp3'
os.makedirs(os.path.join(here, 'sounds'), exist_ok=True)
for old in glob.glob(os.path.join(here, 'sounds', '*.mp3')):
    os.remove(old)
with open(os.path.join(here, file), 'wb') as f:
    f.write(mp3)
with open(os.path.join(here, 'clips.js'), 'w') as f:
    f.write('// Written by tools/sounds.py. Start and length of every take in seconds.\n')
    f.write(f"export const file = '/{file}'\nexport const clips = {{\n")
    for name, list_ in clips.items():
        f.write(f'  {name}: {json.dumps(list_)},\n')
    f.write('}\n')
print(f'{sum(map(len, clips.values()))} takes of {len(clips)} sounds, {at / SR:.1f} s, {len(mp3) / 1000:.0f} KB')
print('\n'.join(sorted(used)))
