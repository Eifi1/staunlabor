"""Mozart's dice game: two dice thrown sixteen times pick sixteen bars of 176, and the bars make a waltz.

The game is a printed sheet: a table of numbers and a table of music. The
table of numbers has two parts of eight columns, A to H, one column for each
bar of the waltz, and a row for each sum two dice can show, 2 to 12. Throw
two dice for the first bar, find the sum in column A of the first part, and
the number there names a bar in the table of music; throw again for column B,
and so on, sixteen times. The sixteen bars, one after the other, are a waltz
in C major, 3/8, its first part played twice. The print (N. Simrock, Bonn,
plate 48) names Mozart as its author; that has never been shown.

**The chance.** Each die shows each of its six faces as often, and the two
fall independently, so each of the 36 pairs of faces is as likely as any
other: a sum ``S`` comes from ``min(S − 1, 13 − S)`` of them, a 7 from six,
a 2 or a 12 from one. The sixteen throws are independent too.

**The waltzes.** The table holds 176 numbers, every bar of the music once.
A column offers eleven bars, but not always eleven different ones: all eleven
bars of column H of the first part are the same bar (a chord of G major,
with the two endings around the repeat), and in column H of the second part
ten are the same final bar and one, bar 78, closes otherwise. Counted from
the notes, so ``11¹⁶`` choices of numbers make ``11¹⁴ · 1 · 2`` different
waltzes. Where a column holds the same bar under several sums, their chances
add up; the most likely waltz takes the likeliest bar of every column, and two
sets of sixteen throws give the same waltz with the chance ``∏ Σ p²``, the
sum over a column's different bars of their chances squared, multiplied
over the columns.

**The notes.** Each bar is written here as the print has it, treble and bass,
each note a key (MIDI's numbers, 60 for middle C) and a length in
sixteenths, six to the bar. They were taken from Tim Mendoza's
``mozart-dice-game`` (2016, released into the public domain under The
Unlicense) and checked bar by bar against an independent transcription;
where the two disagreed (twelve bars and two second endings), the scan of
Simrock's print was read again and decides. A note sounds at
``440 Hz · 2^((k − 69)/12)``, equal temperament at today's A, which the
1790s did not use; the print gives no tempo, and the page plays a bar in
``BAR_S`` seconds.

**What it leaves out.** The print's ornaments (trills and the like) and its
slurs: the notes are played plain. Whether
the second part is repeated: the instructions call for the repeat sign after
the first part only, so the waltz is played A A B. Loaded dice and a hand
that throws unevenly.
"""

from __future__ import annotations

import re
from collections.abc import Iterator, Sequence
from dataclasses import dataclass

#: The table of numbers as the print has it: a row for each sum, 2 to 12, and
#: a column for each bar of the waltz, the first part's A to H, then the
#: second part's A to H.
TABLE: tuple[tuple[int, ...], ...] = (
    (96, 22, 141, 41, 105, 122, 11, 30, 70, 121, 26, 9, 112, 49, 109, 14),
    (32, 6, 128, 63, 146, 46, 134, 81, 117, 39, 126, 56, 174, 18, 116, 83),
    (69, 95, 158, 13, 153, 55, 110, 24, 66, 139, 15, 132, 73, 58, 145, 79),
    (40, 17, 113, 85, 161, 2, 159, 100, 90, 176, 7, 34, 67, 160, 52, 170),
    (148, 74, 163, 45, 80, 97, 36, 107, 25, 143, 64, 125, 76, 136, 1, 93),
    (104, 157, 27, 167, 154, 68, 118, 91, 138, 71, 150, 29, 101, 162, 23, 151),
    (152, 60, 171, 53, 99, 133, 21, 127, 16, 155, 57, 175, 43, 168, 89, 172),
    (119, 84, 114, 50, 140, 86, 169, 94, 120, 88, 48, 166, 51, 115, 72, 111),
    (98, 142, 42, 156, 75, 129, 62, 123, 65, 77, 19, 82, 137, 38, 149, 8),
    (3, 87, 165, 61, 135, 47, 147, 33, 102, 4, 31, 164, 144, 59, 173, 78),
    (54, 130, 10, 103, 28, 37, 106, 5, 35, 20, 108, 92, 12, 124, 44, 131),
)

#: The table of music: each bar's treble, then after ``|`` its bass. A note is
#: its name and octave (``c4`` is middle C, ``f#5`` the F sharp an octave and
#: a fourth above), notes struck together joined by ``+``, then ``:`` and its
#: length in sixteenths; ``r`` is a rest. Six sixteenths to the bar.
SCORE: dict[int, str] = {
    1: "f5:2 d5:2 g5:2 | f3:2 d3:2 g3:2",
    2: "a4:2 f#4:1 g4:1 b4:1 g5:1 | b2+g3:4 r:2",
    3: "g5:2 c5:2 e5:2 | c3+e3:4 r:2",
    4: "g5:2 d5:4 | g2:1 b2:1 g3:2 b2:2",
    5: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
    6: "g4:2 c5:2 e5:2 | c3+e3:4 r:2",
    7: "e5:1 c5:1 e5:1 g5:1 c6:1 g5:1 | c3+g3:4 r:2",
    8: "c5:4 r:2 | c3:2 g2:2 c2:2",
    9: "c5+e5:2 b4+d5:2 r:2 | g3:4 g2:2",
    10: "b4:1 a4:1 b4:1 c5:1 d5:1 b4:1 | g3:4 r:2",
    11: "e5:1 c5:1 b4:1 a4:1 g4:1 f#4:1 | c3:2 d3:2 d2:2",
    12: "e4+c5:2 e4+c5:2 e4+c5:2 | c3:2 c3:2 c3:2",
    13: "c5:2 g4:2 e4:2 | e3+g3:4 r:2",
    14: "c5:4 r:2 | c3:2 g2:2 c2:2",
    15: "e5:2 g5:1 e5:1 c5:2 | c3+g3:4 c3+e3:2",
    16: "a5:2 f#5:2 d5:2 | d3+f#3:4 c3+f#3:2",
    17: "c5:1 g4:1 c5:1 e5:1 g4:1 c5:1 | e3+g3:4 r:2",
    18: "g4:2 c5:2 e5:2 | c3+e3:4 c3+g3:2",
    19: "e5:1 c5:1 e5:2 g5:2 | c3+g3:4 c3+e3:2",
    20: "g5:2 b5:1 d6:1 d5:2 | b2:4 r:2",
    21: "c5:1 e5:1 g5:1 d5:1 a4:1 f#5:1 | c3:2 d3:2 d2:2",
    22: "e5:2 c5:2 g4:2 | c3:4 r:2",
    23: "f5:1 e5:1 d5:1 e5:1 f5:1 g5:1 | f3:1 e3:1 d3:1 e3:1 f3:1 g3:1",
    24: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
    25: "d4:1 f#4:1 a4:1 d5:1 f#5:1 a5:1 | d3:4 c3:2",
    26: "c5+e5:2 c5+e5:2 c5+e5:2 | c3:1 e3:1 g3:1 e3:1 c4:1 c3:1",
    27: "f5:1 e5:1 f5:1 d5:1 c5:1 b4:1 | g3+b3:4 r:2",
    28: "f#5:1 d5:1 a4:1 a5:1 f#5:1 d5:1 | c3+a3:4 r:2",
    29: "b4:1 d5:1 g5:1 d5:1 b4:2 | g3:4 g2:2",
    30: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
    31: "e5:1 c5:1 g4:2 e5:2 | c3+g3:4 c3+g3:2",
    32: "g4:2 c5:2 e5:2 | c3+e3:4 r:2",
    33: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
    34: "e5:1 c5:1 d5:1 b4:1 g4:2 | g3:4 r:2",
    35: "a4:2 d5:2 f#5:2 | d3+f#3:4 c3+a3:2",
    36: "a4:1 e5:1 d5:1 g5:1 f#5:1 a5:1 | c3:2 d3:2 d2:2",
    37: "g5:1 b5:1 g5:1 d5:1 b4:2 | b2+d3:4 r:2",
    38: "c5:2 g4:2 e5:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
    39: "g5:2 g4:2 g4:2 | b2:1 d3:1 g3:1 d3:1 b2:1 g2:1",
    40: "c5:1 b4:1 c5:1 e5:1 g4:1 c5:1 | c3+e3:4 r:2",
    41: "c5:1 b4:1 c5:1 e5:1 g4:2 | c3+e3:4 r:2",
    42: "b4:1 c5:1 d5:1 b4:1 a4:1 g4:1 | g2:4 r:2",
    43: "g5:2 f5:1 e5:1 d5:1 c5:1 | c3+e3:4 r:2",
    44: "a4:2 f5:1 d5:1 a4:1 b4:1 | f3:4 g3:2",
    45: "c5:1 b4:1 c5:1 g4:1 e4:1 c4:1 | e3+g3:4 r:2",
    46: "g5:2 b5:1 g5:1 d5:1 b4:1 | b2+d3:4 r:2",
    47: "g5:2 g5:1 d5:1 b5:2 | b2+d3:4 r:2",
    48: "e5:2 c5:1 e5:1 g5:1 c6:1 | c3+g3:4 c3+e3:2",
    49: "e5:2 c5:2 g4:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
    50: "c5:2 e5:1 c5:1 g4:2 | e3+g3:4 r:2",
    51: "c5:1 g4:1 e5:1 c5:1 g5:1 e5:1 | c3+e3:4 r:2",
    52: "d5:1 c#5:1 d5:1 f5:1 g4:1 b4:1 | f3:4 g3:2",
    53: "c5+e5:2 c5+e5:1 d5+f5:1 e5+g5:2 | c3:4 r:2",
    54: "e4+c5:2 e4+c5:2 e4+c5:2 | c3:2 c3:2 c3:2",
    55: "g5:2 b5:2 d5:2 | b2+d3:4 r:2",
    56: "d5:1 b4:1 g4:2 r:2 | g2+g3:4 g3:2",
    57: "e5:2 c5:2 g4:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
    58: "g5:2 e5:2 c5:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
    59: "g5:2 c5:2 e5:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
    60: "g5:2 f5:1 e5:1 d5:1 c5:1 | c3+e3:4 r:2",
    61: "c5:2 e5:1 c5:1 g5:2 | e3+g3:4 r:2",
    62: "e5:1 c5:1 b4:1 g4:1 a4:1 f#4:1 | c3:2 d3:2 d2:2",
    63: "e5:1 c5:1 b4:1 c5:1 g4:2 | c3:4 r:2",
    64: "e5:1 g5:1 c6:1 g5:1 e5:1 c5:1 | c3+g3:4 c3+g3:2",
    65: "d5:1 a4:1 d5:2 f#5:2 | d3+f#3:4 r:2",
    66: "f#5:2 a5:2 f#5:2 | d3+a3:2 d3+f#3:2 c3+d3:2",
    67: "c5:1 b4:1 c5:1 e5:1 g4:1 c5:1 | c3+e3:4 e3+g3:2",
    68: "g5:2 b5:1 g5:1 d5:1 g5:1 | b2:4 r:2",
    69: "g5:2 e5:2 c5:2 | c3+e3:4 r:2",
    70: "f#5:2 a5:1 f#5:1 d5:1 f#5:1 | d3:4 c3:2",
    71: "g5:1 b5:1 d6:1 b5:1 g5:2 | b2+d3:4 b2+d3:2",
    72: "f5:1 e5:1 d5:1 c5:1 b4:1 d5:1 | f3:4 g3:2",
    73: "g5:2 e5:2 c5:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
    74: "c6:1 b5:1 c6:1 g5:1 e5:1 c5:1 | c3+e3:4 r:2",
    75: "d5+f#5:2 d5+f#5:2 d5+f#5:2 | c3:2 c3:2 c3:2",
    76: "c6:1 b5:1 c6:1 g5:1 e5:1 c5:1 | c3+e3:4 c3+g3:2",
    77: "g5:1 b5:1 g5:2 d5:2 | b2+d3:4 b2+g3:2",
    78: "c5:2 c4:2 r:2 | c3:4 c2:2",
    79: "c5:4 r:2 | c3:2 g2:2 c2:2",
    80: "d5:2 a4:2 f#5:2 | c3:4 r:2",
    81: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
    82: "d5:1 b4:1 g4:2 g5:2 | b2+g3:4 b2+d3:2",
    83: "c5:4 r:2 | c3:2 g2:2 c2:2",
    84: "c5:1 g4:1 e5:1 c5:1 g5:1 e5:1 | c3+e3:4 r:2",
    85: "c5:2 e5:2 g4:2 | e3+g3:4 r:2",
    86: "d5:2 d5:1 g5:1 b5:2 | b2+g3:4 r:2",
    87: "g5:2 c5:2 e5:2 | c3+e3:4 c3+g3:2",
    88: "g5:1 d5:1 g5:1 b5:1 g5:1 d5:1 | b2+d3:4 b2+d3:2",
    89: "f5:1 e5:1 d5:2 g5:2 | f3:1 e3:1 d3:2 g3:2",
    90: "f#5:1 a5:1 d6:1 a5:1 f#5:1 a5:1 | c3+a3:4 c3+a3:2",
    91: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
    92: "b4+d5:2 g5:1 b5:1 d5:2 | g2+g3:4 g3:2",
    93: "c5:4 r:2 | c3:2 g2:2 c2:2",
    94: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
    95: "g5:2 e5:2 c5:2 | c3+e3:4 r:2",
    96: "e5:2 c5:2 g4:2 | c3:4 r:2",
    97: "g5:1 f#5:1 g5:1 d5:1 b4:1 g4:1 | b2+d3:4 b2+g3:2",
    98: "c5:2 g4:2 e5:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
    99: "f#5:2 a5:2 d5:2 | c3+a3:4 c3+a3:2",
    100: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
    101: "e5:1 d5:1 e5:1 g5:1 c6:1 g5:1 | c3+g3:4 c3+e3:2",
    102: "f#5:1 d5:1 a4:2 f#5:2 | c3+a3:4 c3+a3:2",
    103: "c5:1 e5:1 c5:1 g4:1 e4:2 | e3+g3:4 r:2",
    104: "e5:1 d5:1 e5:1 g5:1 c6:1 g5:1 | c3:4 r:2",
    105: "f#5:2 a5:1 f#5:1 d5:1 f#5:1 | c3:4 r:2",
    106: "a4:2 d5:1 c5:1 b4:1 a4:1 | c3:2 d3:2 d2:2",
    107: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
    108: "e5:2 g5:2 c6:2 | c3+g3:4 c3+e3:2",
    109: "d5:1 f5:1 d5:1 f5:1 b4:1 d5:1 | f3+a3:4 g3+d4:2",
    110: "b4+d5:1 a4+c5:1 a4+c5:1 g4+b4:1 g4+b4:1 f#4+a4:1 | c3:2 d3:2 d2:2",
    111: "c5:4 r:2 | c3:2 g2:2 c2:2",
    112: "e5:2 c5:2 g4:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
    113: "f5:2 d5:2 b4:2 | g3+b3:4 r:2",
    114: "b4+d5:2 b4+d5:2 b4+d5:2 | g3:2 g3:2 g3:2",
    115: "c5:1 g4:1 e5:1 c5:1 g5:1 e5:1 | c3+e3:4 r:2",
    116: "d5:1 f5:1 a5:1 f5:1 d5:1 b4:1 | f3:4 g3:2",
    117: "d5:1 a4:1 d5:1 f#5:1 a5:1 f#5:1 | d3+f#3:4 r:2",
    118: "e5:1 a5:1 g5:1 b5:1 f#5:1 a5:1 | c3:2 d3:2 d2:2",
    119: "e5:1 c5:1 g5:1 e5:1 c6:1 g5:1 | c3+e3:4 r:2",
    120: "d6:2 a5:1 f#5:1 d5:1 a4:1 | d3+f#3:4 c3+f#3:2",
    121: "g5:2 b5:1 g5:1 d5:2 | b2+g3:4 r:2",
    122: "g5:1 f#5:1 g5:1 b5:1 d5:2 | b2+d3:2 b2+d3:2 b2+g3:2",
    123: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
    124: "e4+c5:2 e4+c5:2 e4+c5:2 | c3:2 c3:2 c3:2",
    125: "g5:1 e5:1 d5:1 b4:1 g4:2 | g3:2 g2:2 r:2",
    126: "c5:1 g4:1 c5:1 e5:1 g5:1 c5+e5:1 | e3:4 e3:1 c3:1",
    127: "g4+b4+d5+g5:4 r:2 | g2:2 g3:1 f3:1 e3:1 d3:1",
    128: "b4:2 d5:2 g5:2 | g2:4 r:2",
    129: "a5:1 g5:1 f#5:1 g5:1 d5:2 | b2+d3:2 b2+d3:2 b2+g3:2",
    130: "e4+c5:2 e4+c5:2 e4+c5:2 | c3:2 c3:2 c3:2",
    131: "c5:4 r:2 | c3:2 g2:2 c2:2",
    132: "c5+e5:2 b4+d5:1 g4+b4:1 g4:2 | g3:2 g2:2 r:2",
    133: "d5:2 g5:1 d5:1 b4:1 d5:1 | b2+g3:4 r:2",
    134: "a4:1 e5:1 b4+d5:1 a4+c5:1 g4+b4:1 f#4+a4:1 | c3:2 d3:2 d2:2",
    135: "f#5:2 f#5:1 d5:1 a5:2 | c3+d3:2 c3+d3:2 c3+d3:2",
    136: "c6:1 b5:1 c6:1 g5:1 e5:1 c5:1 | c3+e3:4 r:2",
    137: "c5:2 g4:2 e5:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
    138: "a4+d5+f#5:2 f#5:4 | d2:1 d3:1 c#3:1 d3:1 c3:1 d3:1",
    139: "g5:1 b5:1 g5:1 b5:1 d5:2 | b2:4 r:2",
    140: "a4:2 a4:1 d5:1 f#5:2 | c3+f#3:2 c3+f#3:2 c3+a3:2",
    141: "d5:1 e5:1 f5:1 d5:1 c5:1 b4:1 | b2+g3:4 g2:2",
    142: "c5:2 g4:2 e5:2 | c3+e3:4 r:2",
    143: "g5:2 d5:1 b4:1 g4:2 | b2+d3:4 b2+d3:2",
    144: "g5:2 c5:2 e5:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
    145: "d5:1 f5:1 a4:1 d5:1 b4:1 d5:1 | f3:4 g3:2",
    146: "f#4+d5:2 d5+f#5:2 f#5+a5:2 | c3:2 c3:2 c3:2",
    147: "e5:1 c6:1 b5:1 g5:1 a5:1 f#5:1 | c3:2 d3:2 d2:2",
    148: "c6:1 b5:1 c6:1 g5:1 e5:1 c5:1 | c3+e3:4 r:2",
    149: "f5:1 d5:1 a4:2 b4:2 | f3:4 g3:2",
    150: "g4+c5+e5:2 e5:4 | c3:1 b2:1 c3:1 d3:1 e3:1 f#3:1",
    151: "c5:4 r:2 | c3:2 g2:2 c2:2",
    152: "g5:2 f5:1 e5:1 d5:1 c5:1 | c3+e3:4 r:2",
    153: "d5:1 a4:1 f#5:1 d5:1 a5:1 f#5:1 | c3:4 r:2",
    154: "d5:1 c#5:1 d5:1 f#5:1 a5:1 f#5:1 | c3:4 r:2",
    155: "g5:1 b5:1 g5:1 d5:1 b4:1 g4:1 | b2+d3:4 r:2",
    156: "c5:1 g4:1 e5:1 c5:1 g5:2 | e3+g3:4 r:2",
    157: "e5:1 d5:1 e5:1 g5:1 c6:1 g5:1 | c3:4 r:2",
    158: "b4:2 d5:1 b4:1 a4:1 g4:1 | g2:4 r:2",
    159: "e5:1 g5:1 d5:1 c5:1 b4:1 a4:1 | c3:2 d3:2 d2:2",
    160: "c5:1 b4:1 c5:1 e5:1 g4:1 c5:1 | c3+e3:4 c3+e3:2",
    161: "f#4+d5:2 f#4+d5:2 f#4+d5:2 | c3:2 c3:2 c3:2",
    162: "e5:1 d5:1 e5:1 g5:1 c6:1 g5:1 | c3+g3:4 c3+e3:2",
    163: "g5:1 f#5:1 g5:1 d5:1 b4:1 g4:1 | b2+d3:4 r:2",
    164: "d5:2 g4:4 | g3:1 f#3:1 g3:1 d3:1 b2:1 g2:1",
    165: "d5:2 b4:2 g4:2 | b2:4 r:2",
    166: "d5:1 b5:1 g5:1 d5:1 b4:2 | g3+b3:4 r:2",
    167: "c5:2 c5:1 d5:1 e5:2 | c3+e3:4 r:2",
    168: "g5:2 f5:1 e5:1 d5:1 c5:1 | c3+e3:4 e3+g3:2",
    169: "e5:1 g5:1 d5:1 g5:1 a4:1 f#5:1 | c3:2 d3:2 d2:2",
    170: "c5:4 r:2 | c3:2 g2:2 c2:2",
    171: "b4:1 c5:1 d5:1 e5:1 f5:1 d5:1 | g2+g3:4 b2+g3:2",
    172: "c5:4 r:2 | c3:2 g2:2 c2:2",
    173: "f5:1 a5:1 a4:2 b4:1 d5:1 | f3:4 g3:2",
    174: "g4:2 c5:2 e5:2 | c3+e3:1 g3:1 c3+e3:1 g3:1 c3+e3:1 g3:1",
    175: "e5:1 c5:1 b4:1 d5:1 g5:2 | g3:2 g2:2 r:2",
    176: "a5:1 g5:1 b5:1 g5:1 d5:1 g5:1 | b2+d3:4 b2+d3:2",
}

#: Column H of the first part, the bar before the repeat, has two endings in
#: the print: the bar itself leads back to the beginning (the first ending),
#: and this bass, under the same chord, on to the second part. All eleven bars
#: of the column end so.
SECOND_ENDING = "g4+b4+d5+g5:4 r:2 | g2:2 b3:1 g3:1 f#3:1 e3:1"

#: The faces of a die, the columns of the table, and the bars of each part.
SIDES = 6
COLUMNS = 16
PART = 8
#: The lowest and highest sum of two dice: the table's rows.
LOWEST = 2
HIGHEST = 12
#: Sixteenths to the bar: 3/8.
SIXTEENTHS = 6
#: How long the page plays a bar, s: a dotted quarter at 80 a minute. The
#: print gives no tempo.
BAR_S = 0.75
#: The pitch of the A above middle C, Hz, and its key: equal temperament at
#: today's standard pitch.
A4_HZ = 440.0
A4_KEY = 69
#: The page's first waltz's seed: the year Wikipedia gives for Mozart's
#: manuscript of the 176 bars.
EXHIBIT_SEED = 1787
#: The most waltzes the page throws in one visit's tally.
MOST_WALTZES = 1000

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
_STEPS = {"c": 0, "d": 2, "e": 4, "f": 5, "g": 7, "a": 9, "b": 11}
_NOTE = re.compile(r"([a-g])(#?)(\d)")


@dataclass(frozen=True)
class Note:
    """A note of a bar: where it starts and how long it lasts, in sixteenths
    from the bar's start, and its key (MIDI's numbers, 60 for middle C)."""

    onset: int
    length: int
    key: int


@dataclass(frozen=True)
class Bar:
    treble: tuple[Note, ...]
    bass: tuple[Note, ...]


@dataclass(frozen=True)
class Group:
    """The bars of one column that are the same music: the one of them its
    likeliest sum picks, by its number, the sums that pick any of them, and
    the pairs of faces that give those."""

    bar: int
    sums: tuple[int, ...]
    ways: int


@dataclass(frozen=True)
class Likeliest:
    """The waltz that comes most often: its bars, and its chance."""

    bars: tuple[int, ...]
    chance: float


@dataclass(frozen=True)
class Throw:
    """One throw of the two dice."""

    first: int
    second: int


@dataclass(frozen=True)
class Sounding:
    """A note of the waltz as it is played: start and length in sixteenths
    from the waltz's start, its key, and whether the bass plays it."""

    start: int
    length: int
    key: int
    bass: bool


def _voice(text: str) -> tuple[Note, ...]:
    notes: list[Note] = []
    at = 0
    for token in text.split():
        names, _, length = token.partition(":")
        if not length.isdigit() or int(length) < 1:
            raise ValueError(f"a note's length is a whole number of sixteenths: {token!r}")
        if names != "r":
            for name in names.split("+"):
                found = _NOTE.fullmatch(name)
                if found is None:
                    raise ValueError(f"a note is a name and an octave: {name!r}")
                step = _STEPS[found[1]] + (1 if found[2] else 0)
                notes.append(Note(onset=at, length=int(length), key=12 * (int(found[3]) + 1) + step))
        at += int(length)
    if at != SIXTEENTHS:
        raise ValueError(f"a voice fills its bar's {SIXTEENTHS} sixteenths: {text!r}")
    return tuple(notes)


def parse(text: str) -> Bar:
    """A bar of the score from its text: treble, ``|``, bass."""
    treble, bar, bass = text.partition("|")
    if not bar:
        raise ValueError(f"a bar is its treble and its bass, apart by '|': {text!r}")
    return Bar(treble=_voice(treble), bass=_voice(bass))


#: The 176 bars, parsed once.
BARS: dict[int, Bar] = {number: parse(text) for number, text in SCORE.items()}
_SECOND = parse(SECOND_ENDING)


def _sum(total: int) -> int:
    if not LOWEST <= total <= HIGHEST:
        raise ValueError(f"two dice show {LOWEST} to {HIGHEST}")
    return total


def _column(column: int) -> int:
    if not 0 <= column < COLUMNS:
        raise ValueError(f"the table's columns are 0 to {COLUMNS - 1}")
    return column


def ways(total: int) -> int:
    """The pairs of faces of two dice that add up to ``total``: ``min(S − 1, 13 − S)``."""
    _sum(total)
    return min(total - 1, 13 - total)


def chance(total: int) -> float:
    """The chance two dice show ``total``: its pairs of the 36."""
    return ways(total) / SIDES**2


def bar_at(column: int, total: int) -> int:
    """The bar the table names in ``column`` (0 to 15) for the sum ``total``."""
    return TABLE[_sum(total) - LOWEST][_column(column)]


def groups(column: int) -> tuple[Group, ...]:
    """The different bars of ``column``: bars whose notes are the same, treble
    and bass, are one, in the order of their first sum, each named by the bar
    of its likeliest sum (the nearest 7), so the likeliest waltz is the row
    of sevens."""
    _column(column)
    found: dict[Bar, list[int]] = {}
    for total in range(LOWEST, HIGHEST + 1):
        found.setdefault(BARS[bar_at(column, total)], []).append(total)
    return tuple(
        Group(bar=bar_at(column, max(sums, key=ways)), sums=tuple(sums), ways=sum(ways(s) for s in sums))
        for sums in found.values()
    )


def different(column: int) -> int:
    """How many different bars ``column`` offers."""
    return len(groups(column))


def waltzes() -> int:
    """The different waltzes the table makes: the product of every column's
    different bars."""
    count = 1
    for column in range(COLUMNS):
        count *= different(column)
    return count


def naive() -> int:
    """The waltzes the table seems to make, eleven numbers in each of sixteen
    columns: ``11¹⁶``."""
    return (HIGHEST - LOWEST + 1) ** COLUMNS


def likeliest() -> Likeliest:
    """The waltz that comes most often: every column's bar with the most pairs
    of faces (the first of equals), and its chance."""
    bars: list[int] = []
    chance_of = 1.0
    for column in range(COLUMNS):
        best = max(groups(column), key=lambda g: g.ways)
        bars.append(best.bar)
        chance_of *= best.ways / SIDES**2
    return Likeliest(bars=tuple(bars), chance=chance_of)


def same_chance() -> float:
    """The chance two sets of sixteen throws give the same waltz: in each
    column the chances of its different bars squared and added up, then
    multiplied over the columns."""
    out = 1.0
    for column in range(COLUMNS):
        out *= sum((g.ways / SIDES**2) ** 2 for g in groups(column))
    return out


def waltz_chance(totals: Sequence[int]) -> float:
    """The chance sixteen throws give the waltz ``totals`` pick: in each column
    the pairs of faces of every sum that picks the same bar, over 36,
    multiplied over the columns."""
    if len(totals) != COLUMNS:
        raise ValueError(f"a waltz is {COLUMNS} throws")
    out = 1.0
    for column, total in enumerate(totals):
        _sum(total)
        out *= next(g.ways for g in groups(column) if total in g.sums) / SIDES**2
    return out


def waltz(totals: Sequence[int]) -> tuple[int, ...]:
    """The bars ``totals`` pick, column by column from the first: up to sixteen."""
    if len(totals) > COLUMNS:
        raise ValueError(f"a waltz is at most {COLUMNS} throws")
    return tuple(bar_at(column, total) for column, total in enumerate(totals))


def _seeded(seed: int) -> None:
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``: draws in ``[0, 1)``, one after the other."""
    state = seed
    while True:
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296


def throws(seed: int, count: int = COLUMNS) -> tuple[Throw, ...]:
    """``count`` throws of two dice from ``seed``: throw ``i`` takes draw
    ``2i`` for the first die and ``2i + 1`` for the second, the face
    ``⌊6u⌋ + 1``."""
    _seeded(seed)
    if not 1 <= count <= COLUMNS:
        raise ValueError(f"a waltz is 1 to {COLUMNS} throws")
    draws = _draws(seed)
    return tuple(Throw(first=int(next(draws) * SIDES) + 1, second=int(next(draws) * SIDES) + 1) for _ in range(count))


def tally(seed: int, waltzes_thrown: int) -> tuple[int, ...]:
    """How often each sum, 2 to 12, came in ``waltzes_thrown`` waltzes of
    sixteen throws, waltz ``k`` thrown from the seed ``seed + k`` (past
    2³² − 1 from 0 again)."""
    _seeded(seed)
    if not 1 <= waltzes_thrown <= MOST_WALTZES:
        raise ValueError(f"a tally is 1 to {MOST_WALTZES} waltzes")
    counts = [0] * (HIGHEST - LOWEST + 1)
    for k in range(waltzes_thrown):
        for throw in throws((seed + k) & _MASK):
            counts[throw.first + throw.second - LOWEST] += 1
    return tuple(counts)


def _played(bars: Sequence[int]) -> list[tuple[int, Bar]]:
    """The bars in the order they sound: the first part twice, its last bar
    the first time as printed and the second time with the second ending,
    then the second part once."""
    if len(bars) != COLUMNS:
        raise ValueError(f"a waltz to play is {COLUMNS} bars")
    for column, number in enumerate(bars):
        if number not in (TABLE[r][column] for r in range(HIGHEST - LOWEST + 1)):
            raise ValueError(f"bar {number} is not in column {column} of the table")
    first = [(n, BARS[n]) for n in bars[:PART]]
    ending = (bars[PART - 1], Bar(treble=BARS[bars[PART - 1]].treble, bass=_SECOND.bass))
    return first + first[:-1] + [ending] + [(n, BARS[n]) for n in bars[PART:]]


def performance(bars: Sequence[int]) -> tuple[int, ...]:
    """The bar numbers in the order they sound: twenty-four of them."""
    return tuple(n for n, _ in _played(bars))


def notes(bars: Sequence[int]) -> tuple[Sounding, ...]:
    """Every note of the waltz as it is played, treble then bass in each bar,
    its start counted in sixteenths from the waltz's first."""
    out: list[Sounding] = []
    for k, (_, bar) in enumerate(_played(bars)):
        at = k * SIXTEENTHS
        for voice, is_bass in ((bar.treble, False), (bar.bass, True)):
            out.extend(Sounding(start=at + n.onset, length=n.length, key=n.key, bass=is_bass) for n in voice)
    return tuple(out)


def hz(key: int) -> float:
    """A key's pitch in equal temperament: ``440 Hz · 2^((k − 69)/12)``."""
    return A4_HZ * 2 ** ((key - A4_KEY) / 12)
