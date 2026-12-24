#!/usr/bin/env python3
"""Render the game's background carols and sound effects.

Every tune is a traditional, public-domain carol; the arrangement below is our own.
Needs: pip install mido numpy scipy ; apt install fluidsynth fluid-soundfont-gm ffmpeg
Usage: make_music.py [name ...]
"""
import os, random, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import mido
import numpy as np
from scipy.io import wavfile

SF = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio')
TPB = 480
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
# program per channel, with a gentle mix (volume) and pan
CH = {'box': (0, 10, 92, 56), 'cel': (1, 8, 100, 72), 'harp': (2, 46, 88, 44), 'str': (3, 49, 66, 64),
      'pizz': (4, 45, 78, 60), 'glock': (5, 9, 50, 84), 'choir': (6, 52, 54, 64), 'piano': (7, 0, 84, 60),
      'tub': (8, 14, 46, 78), 'flute': (10, 73, 66, 50), 'horn': (11, 60, 48, 76), 'mar': (12, 12, 100, 64)}


def pitch(s):
    p = NOTE[s[0]]
    i = 1
    while s[i] in '#b':
        p += 1 if s[i] == '#' else -1
        i += 1
    return p + 12 * (int(s[i:]) + 1)


def chord(c):
    root = NOTE[c[0]]
    r = c[1:]
    if r[:1] in ('#', 'b'):
        root += 1 if r[0] == '#' else -1
        r = r[1:]
    third = 3 if r.startswith('m') else 4
    notes = [root, root + third, root + 7]
    if r.endswith('7'):
        notes.append(root + 10)
    return [n % 12 for n in notes], root % 12


def parse(mel):
    t, out = 0.0, []
    for tok in mel.replace('|', ' ').split():
        n, d = tok.split('/')
        d = float(d)
        if n != 'r':
            out.append((t, d, pitch(n)))
        t += d
    return out, t


def parse_ch(s, bar):
    t, out = 0.0, []
    for b in s.split('|'):
        parts = b.split()
        for p in parts:
            c, _, d = p.partition(':')
            d = float(d) if d else bar / len(parts)
            out.append((t, d, c))
            t += d
    return out, t


class Song:
    def __init__(self, bpm, seed=1):
        self.ev, self.bpm, self.r = [], bpm, random.Random(seed)

    def add(self, ch, t, d, p, v):
        t = max(0, t + self.r.uniform(-.008, .008))
        self.ev.append((t, d, CH[ch][0], p, max(1, min(120, int(v + self.r.uniform(-4, 4))))))

    def save(self, path):
        mf = mido.MidiFile(ticks_per_beat=TPB)
        tr = mido.MidiTrack()
        mf.tracks.append(tr)
        tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(self.bpm)))
        for c, prog, vol, pan in CH.values():
            tr.append(mido.Message('program_change', channel=c, program=prog))
            for cc, val in ((7, vol), (10, pan), (91, 62), (93, 6)):
                tr.append(mido.Message('control_change', channel=c, control=cc, value=val))
        msgs = []
        for t, d, c, p, v in self.ev:
            msgs.append((int(t * TPB), 1, mido.Message('note_on', channel=c, note=p, velocity=v)))
            msgs.append((int((t + d) * TPB), 0, mido.Message('note_off', channel=c, note=p)))
        now = 0
        for t, _, m in sorted(msgs, key=lambda x: (x[0], x[1])):
            tr.append(m.copy(time=t - now))
            now = t
        mf.save(path)


def near(pc, centre):
    n = centre - (centre % 12) + pc
    return min((n - 12, n, n + 12), key=lambda x: abs(x - centre))


def accomp(s, t0, chords, bar, style):
    for t, d, c in chords:
        pcs, root = chord(c)
        T = t0 + t
        if 'pizz' in style:
            s.add('pizz', T, .9, near(root, 43), 70)
            if bar == 4 and d >= 4:
                s.add('pizz', T + 2, .9, near(pcs[2], 43), 58)
        if 'str' in style:
            for pc in pcs[:3]:
                s.add('str', T, d * .98, near(pc, 60), 50)
            s.add('str', T, d * .98, near(root, 48), 46)
        if 'choir' in style:
            for pc in pcs[:3]:
                s.add('choir', T, d * .98, near(pc, 65), 44)
        if 'horn' in style:
            s.add('horn', T, d * .95, near(pcs[1], 58), 46)
        if 'harp' in style:
            lad = sorted({near(pc, 54) for pc in pcs[:3]} | {near(pc, 66) for pc in pcs[:3]})
            order = [0, 2, 4, 3, 5, 3, 4, 2]
            k = 0
            while k * .5 < d - 1e-6:
                s.add('harp', T + k * .5, 1.4, lad[min(order[k % 8], len(lad) - 1)], 58 if k else 68)
                k += 1
        if 'oom' in style:     # light "oom-pah" on the off beats
            k = 1
            while k < d - 1e-6:
                if bar == 3 or k % 2 == 1:
                    for pc in pcs[:3]:
                        s.add('piano', T + k, .45, near(pc, 62), 38)
                k += 1


def melody(s, t0, mel, voices, bar, off):
    for t, d, p in mel:
        strong = 8 if abs(((t - off) % bar)) < 1e-6 else 0
        for name, octv, v in voices:
            s.add(name, t0 + t, d * .97 if name in ('flute', 'str', 'horn', 'choir') else max(d, .9), p + 12 * octv, v + strong)


def build(key, bpm, bar, pickup, sections, plan, seed):
    """sections: name -> (melody, chords). plan: [(section, voices, accomp style)]"""
    s = Song(bpm, seed)
    t = 0.0
    tonic = key
    for i in range(2):                       # two-bar shimmering intro
        accomp(s, t, [(0, bar, tonic)], bar, ('harp', 'str') if i else ('harp',))
        t += bar
    first = True
    for name, voices, style in plan:
        mel, ch = sections[name]
        m, ml = parse(mel)
        c, cl = parse_ch(ch, bar)
        assert abs(ml - cl) < 1e-6 or abs(ml - pickup - cl) < 1e-6 or abs(ml - cl - 0) < 1e-6, (name, ml, cl)
        melody(s, t - pickup, m, voices, bar, pickup)
        accomp(s, t, c, bar, style)
        t += cl
    # closing roll
    pcs, root = chord(tonic)
    notes = sorted(near(pc, o) for o in (48, 60, 72, 84) for pc in pcs)
    for i, n in enumerate(notes):
        s.add('harp', t + i * .11, 4, n, 60)
    s.add('glock', t + 1.4, 3, near(root, 84), 56)
    for pc in pcs:
        s.add('str', t, 3.5, near(pc, 60), 44)
    return s


BOX = [('box', 1, 84), ('piano', 0, 40)]
CEL = [('cel', 0, 88), ('glock', 1, 44)]
FLU = [('flute', 1, 74), ('cel', 0, 66)]
FULL = [('cel', 0, 86), ('box', 1, 64), ('flute', 1, 54), ('glock', 1, 38)]
PNO = [('piano', 0, 78), ('box', 1, 50)]
S1, S2, S3 = ('harp',), ('harp', 'str', 'pizz'), ('harp', 'str', 'pizz', 'choir', 'horn')
O1, O2, O3 = ('oom', 'pizz'), ('oom', 'pizz', 'str'), ('oom', 'pizz', 'str', 'harp', 'horn')

SONGS = {}
SONGS['wewish'] = dict(key='G', bpm=138, bar=3, pickup=1, seed=3, sections={
    'v': ('D4/1 | G4/1 G4/.5 A4/.5 G4/.5 F#4/.5 | E4/1 E4/1 E4/1 | A4/1 A4/.5 B4/.5 A4/.5 G4/.5 | F#4/1 D4/1 D4/1 |'
          'B4/1 B4/.5 C5/.5 B4/.5 A4/.5 | G4/1 E4/1 D4/.5 D4/.5 | E4/1 A4/1 F#4/1 | G4/2',
          'G|C|A7|D|B7|Em|C:1 D7:2|G'),
    'c': ('D4/1 | G4/1 G4/1 G4/1 | F#4/2 F#4/1 | G4/1 F#4/1 E4/1 | D4/2 A4/1 | B4/1 A4/1 G4/1 | D5/1 D4/1 D4/.5 D4/.5 | E4/1 A4/1 F#4/1 | G4/2',
          'G|D|A7|D|G|Bm|C:1 D7:2|G')},
    plan=[('v', BOX, S1), ('c', PNO, O1), ('v', CEL, O2), ('v', FLU, S2), ('c', CEL, O2), ('v', FULL, O3)])
SONGS['jolly'] = dict(key='F', bpm=148, bar=4, pickup=0, seed=4, sections={
    'a': ('A4/1 A4/1 A4/1 A4/1 | G4/1 G4/1 G4/2 | F4/1 F4/1 F4/1 F4/1 | A4/4 | D4/1 D4/1 D4/1 D4/1 | C4/1 C4/1 F4/2 | G4/1 F4/1 G4/1 A4/1 | G4/4',
          'F|C|Dm|Am|Bb|F|G7|C7'),
    'b': ('A4/1 A4/1 A4/1 A4/1 | G4/1 G4/1 G4/2 | F4/1 F4/1 F4/1 F4/1 | A4/4 | D4/1 D4/1 D4/1 D4/1 | C4/1 C4/1 F4/2 | G4/1 F4/1 G4/1 A4/1 | F4/4',
          'F|C|Dm|Am|Bb|F|C7|F')},
    plan=[('a', BOX, S1), ('b', PNO, O1), ('a', CEL, O2), ('b', FLU, O2), ('a', PNO, S2), ('b', FULL, O3)])
SONGS['deck'] = dict(key='F', bpm=132, bar=4, pickup=0, seed=5, sections={
    'v': ('C5/1.5 Bb4/.5 A4/1 G4/1 | F4/1 G4/1 A4/1 F4/1 | G4/.5 A4/.5 Bb4/.5 G4/.5 A4/1.5 G4/.5 | F4/1 E4/1 F4/2 |'
          'C5/1.5 Bb4/.5 A4/1 G4/1 | F4/1 G4/1 A4/1 F4/1 | G4/.5 A4/.5 Bb4/.5 G4/.5 A4/1.5 G4/.5 | F4/1 E4/1 F4/2 |'
          'G4/1.5 A4/.5 Bb4/1 G4/1 | A4/1.5 Bb4/.5 C5/1 G4/1 | A4/.5 B4/.5 C5/1 D5/.5 E5/.5 F5/1 | E5/1 D5/1 C5/2 |'
          'C5/1.5 Bb4/.5 A4/1 G4/1 | F4/1 G4/1 A4/1 F4/1 | D5/.5 D5/.5 D5/.5 D5/.5 C5/1.5 Bb4/.5 | A4/1 G4/1 F4/2',
          'F|F|C7 F|C7 F|F|F|C7 F|C7 F|C7|F C|F F|G7 C|F|F|Bb F|C7 F')},
    plan=[('v', BOX, O1), ('v', CEL, O2), ('v', FULL, O3)])
SONGS['joy'] = dict(key='D', bpm=100, bar=2, pickup=0, seed=6, sections={
    'v': ('D5/1 C#5/.75 B4/.25 | A4/1.5 G4/.5 | F#4/1 E4/1 | D4/1.5 A4/.5 | B4/1.5 B4/.5 | C#5/1.5 C#5/.5 | D5/1.5 D5/.5 |'
          'D5/.5 C#5/.5 B4/.5 A4/.5 | A4/.75 G4/.25 F#4/.5 D5/.5 | D5/.5 C#5/.5 B4/.5 A4/.5 | A4/.75 G4/.25 F#4/.5 F#4/.5 |'
          'F#4/.5 F#4/.5 F#4/.5 F#4/.25 G4/.25 | A4/1.5 G4/.25 F#4/.25 | E4/.5 E4/.5 E4/.5 E4/.25 F#4/.25 | G4/1.5 F#4/.25 E4/.25 |'
          'D4/.5 D5/1 B4/.5 | A4/.75 G4/.25 F#4/.5 G4/.5 | F#4/1 E4/1 | D4/2',
          'D|D|D A7|D|G|A|D|D|D|D|D|D|D|A7|A7|D G|D|D A7|D')},
    plan=[('v', BOX, S1), ('v', CEL, S2), ('v', FULL, S3)])
_t = 'C4/.5 | F4/.75 F4/.25 F4/1.5 G4/.5 | A4/.75 A4/.25 A4/1.5 A4/.5 | G4/.5 A4/.5 Bb4/1 E4/1 | G4/1 F4/1 r/.5 '
_m = 'C5/.5 | C5/.5 A4/.5 D5/1.5 C5/.5 | C5/.5 Bb4/.5 Bb4/1.5 Bb4/.5 | Bb4/.5 G4/.5 C5/1.5 Bb4/.5 | Bb4/.5 A4/.5 A4/1 r/.5 '
_tc, _mc = 'F|Dm|Gm:2 C7:1|C7:1 F:2', 'F:1 D7:2|Gm|C7|F'
SONGS['tannen'] = dict(key='F', bpm=96, bar=3, pickup=.5, seed=7, sections={
    'v': (_t + _t + _m + _t + '', '|'.join([_tc, _tc, _mc, _tc]))},
    plan=[('v', BOX, S1), ('v', CEL, S2), ('v', FULL, S3)])
SONGS['jingle'] = dict(key='F', bpm=184, bar=4, pickup=0, seed=8, sections={
    'v': ('C4/1 A4/1 G4/1 F4/1 | C4/3 C4/.5 C4/.5 | C4/1 A4/1 G4/1 F4/1 | D4/3 D4/1 | D4/1 Bb4/1 A4/1 G4/1 | E4/3 E4/1 | C5/1 C5/1 Bb4/1 G4/1 | A4/3 C4/1 |'
          'C4/1 A4/1 G4/1 F4/1 | C4/3 C4/1 | C4/1 A4/1 G4/1 F4/1 | D4/3 D4/1 | D4/1 Bb4/1 A4/1 G4/1 | C5/1 C5/1 C5/1 C5/1 | D5/1 C5/1 Bb4/1 G4/1 | F4/2 C5/2',
          'F|F|F|Bb|Gm|C7|C7|F|F|F|F|Bb|Gm|C7|C7|F C7'),
    'c': ('A4/1 A4/1 A4/2 | A4/1 A4/1 A4/2 | A4/1 C5/1 F4/1.5 G4/.5 | A4/4 | Bb4/1 Bb4/1 Bb4/1.5 Bb4/.5 | Bb4/1 A4/1 A4/1 A4/.5 A4/.5 | A4/1 G4/1 G4/1 A4/1 | G4/2 C5/2 |'
          'A4/1 A4/1 A4/2 | A4/1 A4/1 A4/2 | A4/1 C5/1 F4/1.5 G4/.5 | A4/4 | Bb4/1 Bb4/1 Bb4/1.5 Bb4/.5 | Bb4/1 A4/1 A4/1 A4/.5 A4/.5 | C5/1 C5/1 Bb4/1 G4/1 | F4/4',
          'F|F|F|F|Bb|F|G7|C7|F|F|F|F|Bb|F|C7|F')},
    plan=[('v', BOX, O1), ('c', CEL, O2), ('v', PNO, O2), ('c', FULL, O3)])
SONGS['noel'] = dict(key='C', bpm=100, bar=3, pickup=1, seed=9, sections={
    'v': ('E4/.5 D4/.5 | C4/1.5 D4/.5 E4/.5 F4/.5 | G4/2 A4/.5 B4/.5 | C5/1 B4/1 A4/1 | G4/2 A4/.5 B4/.5 | C5/1 B4/1 A4/1 | G4/1 A4/1 B4/1 | C5/1 G4/1 F4/1 | E4/2',
          'C|C:2 G:1|Am:1 Em:1 F:1|C|Am:1 Em:1 F:1|C:1 F:1 G:1|Am:1 C:1 G7:1|C'),
    'r': ('E4/.5 D4/.5 | C4/1.5 D4/.5 E4/.5 F4/.5 | G4/2 C5/.5 B4/.5 | A4/2 A4/1 | G4/3 | C5/1 B4/1 A4/1 | G4/1 A4/1 B4/1 | C5/1 G4/1 F4/1 | E4/2',
          'C|C|F|C|Am:1 Em:1 F:1|C:1 F:1 G:1|Am:1 C:1 G7:1|C')},
    plan=[('v', BOX, S1), ('v', CEL, S2), ('r', FLU, S2), ('v', PNO, S2), ('v', CEL, S3), ('r', FULL, S3)])
SONGS['silent'] = dict(key='C', bpm=84, bar=3, pickup=0, seed=10, sections={
    'v': ('G4/1.5 A4/.5 G4/1 | E4/3 | G4/1.5 A4/.5 G4/1 | E4/3 | D5/2 D5/1 | B4/3 | C5/2 C5/1 | G4/3 | A4/2 A4/1 | C5/1.5 B4/.5 A4/1 | G4/1.5 A4/.5 G4/1 | E4/3 |'
          'A4/2 A4/1 | C5/1.5 B4/.5 A4/1 | G4/1.5 A4/.5 G4/1 | E4/3 | D5/2 D5/1 | F5/1.5 D5/.5 B4/1 | C5/3 | E5/3 | C5/1.5 G4/.5 E4/1 | G4/1.5 F4/.5 D4/1 | C4/3 | r/3',
          'C|C|C|C|G|G7|C|C|F|F|C|C|F|F|C|C|G|G7|C|C|C|G7|C|C')},
    plan=[('v', BOX, S1), ('v', FULL, S3)])

SONGS['hark'] = dict(key='F', bpm=126, bar=4, pickup=0, seed=11, sections={
    'v': ('C4/1 F4/1 F4/1.5 E4/.5 | F4/1 A4/1 A4/1 G4/1 | C5/1 C5/1 C5/1.5 Bb4/.5 | A4/1 G4/1 A4/2 | C4/1 F4/1 F4/1.5 E4/.5 | F4/1 A4/1 A4/1 G4/1 | C5/1 G4/1 G4/1.5 E4/.5 | E4/1 D4/1 C4/2 |'
          'C5/1 C5/1 C5/1 F4/1 | Bb4/1 A4/1 A4/1 G4/1 | C5/1 C5/1 C5/1 F4/1 | Bb4/1 A4/1 A4/1 G4/1 | D5/1.5 D5/.5 D5/1 C5/1 | Bb4/1 A4/1 Bb4/2 | G4/1 A4/.5 Bb4/.5 C5/1.5 F4/.5 | F4/1 G4/1 A4/2 |'
          'D5/1.5 D5/.5 D5/1 C5/1 | Bb4/1 A4/1 Bb4/2 | G4/1 A4/.5 Bb4/.5 C5/1.5 F4/.5 | F4/1 G4/1 F4/2',
          'F|F:3 C7:1|F|F:1 C7:1 F:2|F|F:2 Dm:1 G7:1|C|C:1 G7:1 C:2|F|Bb:1 F:2 C7:1|F|Bb:1 F:2 C7:1|Bb|Gm:1 D:1 Gm:2|C7:2 F:2|F:1 C7:1 F:2|Bb|Gm:1 D:1 Gm:2|C7:2 F:2|F:1 C7:1 F:2')},
    plan=[('v', BOX, O1), ('v', FULL, O3)])
SONGS['wences'] = dict(key='F', bpm=138, bar=4, pickup=0, seed=12, sections={
    'v': ('F4/1 F4/1 F4/1 G4/1 | F4/1 F4/1 C4/2 | D4/1 C4/1 D4/1 E4/1 | F4/2 F4/2 | F4/1 F4/1 F4/1 G4/1 | F4/1 F4/1 C4/2 | D4/1 C4/1 D4/1 E4/1 | F4/2 F4/2 |'
          'C5/1 Bb4/1 A4/1 G4/1 | A4/1 G4/1 F4/2 | D4/1 C4/1 D4/1 E4/1 | F4/2 F4/2 | C4/1 C4/1 D4/1 E4/1 | F4/1 F4/1 G4/2 | C5/1 Bb4/1 A4/1 G4/1 | F4/2 Bb4/2 | F4/4',
          'F|F:2 C:2|Bb:2 C7:2|F|F|F:2 C:2|Bb:2 C7:2|F|F:3 C7:1|F:1 C7:1 F:2|Bb:2 C7:2|F|F:2 Gm:1 C7:1|F:2 C7:2|F:2 Dm:1 C7:1|F:2 Bb:2|F')},
    plan=[('v', BOX, O1), ('v', CEL, O2), ('v', FULL, O3)])

# sound effects: (instrument, start sec, length, note, velocity); all in C so the game can transpose them to the song
SFX = {
    'pop': [('mar', 0, .4, 'G5', 80), ('mar', .05, .5, 'C6', 84)],
    'grab': [('pizz', 0, .5, 'G4', 80), ('box', 0, .5, 'G5', 60)],
    'place': [('glock', 0, 1, 'C5', 80), ('cel', .06, 1, 'E5', 80), ('cel', .12, 1.2, 'G5', 84)],
    'star': [('cel', 0, .6, 'E6', 90), ('cel', .06, .6, 'G6', 90), ('glock', .12, 1, 'C6', 70)],
    'tick': [('box', 0, .6, 'C6', 70)],
    'throw': [('harp', 0, .5, 'G4', 70), ('harp', .05, .5, 'C5', 76), ('harp', .10, .6, 'E5', 76)],
    'hit': [('mar', 0, .5, 'C5', 96), ('glock', .02, 1, 'E5', 80), ('cel', .07, 1, 'C6', 76)],
    'oops': [('pizz', 0, .4, 'E4', 74), ('pizz', .13, .4, 'D4', 70), ('pizz', .26, .6, 'C4', 74)],
    'jump': [('harp', i * .04, .8, n, 72) for i, n in enumerate(['C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'C6'])],
    'splash': [('harp', i * .045, .8, n, 70 - i * 3) for i, n in enumerate(['C6', 'A5', 'G5', 'E5', 'D5', 'C5', 'A4', 'G4'])],
    'spin': [('harp', i * .05, 1.2, n, 66) for i, n in enumerate(['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6'])] + [('glock', .7, 1.4, 'G5', 60)],
    'bell': [('tub', 0, 2, 'C5', 84), ('glock', 0, 2, 'C6', 60)],
    'success': [('cel', 0, 1, 'C5', 90), ('cel', .12, 1, 'E5', 90), ('cel', .24, 1, 'G5', 92), ('cel', .36, 1.6, 'C6', 98), ('glock', .36, 1.6, 'E6', 70), ('harp', .36, 1.6, 'C4', 70), ('harp', .36, 1.6, 'G4', 70)],
    'fanfare': [('harp', i * .06, 2, n, 74) for i, n in enumerate(['C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'C6', 'E6'])]
             + [(ins, .5, 2.2, n, v) for ins, n, v in (('str', 'C4', 80), ('str', 'E4', 80), ('str', 'G4', 80), ('choir', 'C5', 70), ('choir', 'G4', 70), ('tub', 'C5', 80), ('glock', 'C6', 74), ('cel', 'G5', 80), ('cel', 'E6', 80))],
}


def render(mid, out, music, q):
    wav = mid + '.wav'
    subprocess.run(['fluidsynth', '-ni', '-q', '-g', '.55', '-r', '44100', '-O', 'float', '-T', 'wav',
                    '-o', 'synth.reverb.room-size=0.62', '-o', 'synth.reverb.damp=0.35', '-o', 'synth.reverb.level=0.55',
                    '-o', 'synth.polyphony=512', '-F', wav, SF, mid], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    a = subprocess.run(['ffmpeg', '-v', 'error', '-i', wav, '-af', 'highpass=f=45,lowpass=f=12500', '-f', 'f32le', '-ac', '2', '-ar', '44100', '-'], check=True, capture_output=True).stdout
    x = np.frombuffer(a, np.float32).reshape(-1, 2).astype(np.float64)
    # trim to the audible part, then fade the tail to true digital silence
    env = np.abs(x).max(1)
    last = np.nonzero(env > env.max() * 10 ** (-52 / 20))[0][-1]
    x = x[:last + 1]
    n = min(len(x), int((1.2 if music else .25) * 44100))
    x[-n:] *= (np.cos(np.linspace(0, np.pi, n)) * .5 + .5)[:, None]
    if music:
        x = np.vstack([x, np.zeros((int(.6 * 44100), 2))])
    rms = np.sqrt((x ** 2).mean())
    x *= min(10 ** (-20.5 / 20) / rms if music else 9e9, 10 ** (-1.5 / 20) / np.abs(x).max())
    dith = (np.random.default_rng(0).random(x.shape) - .5) / 32768
    dith[np.abs(x).max(1) == 0] = 0
    wavfile.write(wav, 44100, ((x + dith) * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-codec:a', 'libmp3lame', '-q:a', q, *([] if music else ['-ac', '1']), out], check=True)
    pk = 20 * np.log10(np.abs(x).max())
    print(f'{os.path.basename(out):16s} {len(x)/44100:6.1f}s peak {pk:5.1f} dBFS  rms {20*np.log10(np.sqrt((x**2).mean())):6.1f}  {os.path.getsize(out)//1024} KB', flush=True)


def job(name, tmp):
    mid = os.path.join(tmp, name + '.mid')
    if name in SONGS:
        d = dict(SONGS[name])
        build(d['key'], d['bpm'], d['bar'], d['pickup'], d['sections'], d['plan'], d['seed']).save(mid)
        render(mid, os.path.join(OUT, name + '.mp3'), True, '3')
    else:
        s = Song(60)
        s.r = random.Random(0)
        for ins, t, d, n, v in SFX[name]:
            s.ev.append((t, d, CH[ins][0], pitch(n), v))
        s.save(mid)
        render(mid, os.path.join(OUT, 'sfx-' + name + '.mp3'), False, '4')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    names = sys.argv[1:] or [*SONGS, *SFX]
    with tempfile.TemporaryDirectory() as tmp, ThreadPoolExecutor(os.cpu_count()) as ex:
        list(ex.map(lambda n: job(n, tmp), names))
