"""The pictures of the page ``pixels``: a lake between mountains, a face, a page of letters and
four single blocks, in grey steps from 0, black, to 255, white.

The site draws them itself, as arithmetic: no photograph stands behind them. Only sums, products,
divisions, square roots and whole-number scrambling (:func:`_chance`) are used, none of them left
to a library's sine or exponential, so the browser's port (``simulate/pixels-pictures.ts``) comes
to the very same grey steps, not only to nearly the same.

The lake and the face carry a fine grain, as a camera's picture does; the letters are two greys and
nothing between. The blocks are Wikipedia's and Wallace's worked examples, a hard edge and a ramp.
The transform that takes a picture apart is :mod:`image_cosines`.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from functools import cache
from math import floor, sqrt

SIDE = 8
"""Rows and columns of a block (ITU-T T.81, §A.1.3)."""
WIDTH = 192
"""Points across the three pictures: 24 blocks."""
HEIGHT = 144
"""Points down the three pictures: 18 blocks."""
WHITE = 255

PAPER = 240
INK = 24
LINES: tuple[tuple[str, int, int, int], ...] = (
    ("STAUN", 4, 9, 6),
    ("LABOR", 4, 9, 46),
    ("ABCDEFGHIJKLMNO", 2, 6, 86),
    ("PQRSTUVWXYZ 0123456789", 1, 30, 111),
    ("LOREM IPSUM DOLOR SIT AMET", 1, 18, 127),
)
"""The page of letters: the words, points per dot of a letter, the left and the upper end."""

GLYPHS: dict[str, str] = {
    "A": "0e11111f111111",
    "B": "1e11111e11111e",
    "C": "0e11101010110e",
    "D": "1e11111111111e",
    "E": "1f10101e10101f",
    "F": "1f10101e101010",
    "G": "0e11101711110f",
    "H": "1111111f111111",
    "I": "0e04040404040e",
    "J": "0702020202120c",
    "K": "11121418141211",
    "L": "1010101010101f",
    "M": "111b1515111111",
    "N": "11111915131111",
    "O": "0e11111111110e",
    "P": "1e11111e101010",
    "Q": "0e11111115120d",
    "R": "1e11111e141211",
    "S": "0f10100e01011e",
    "T": "1f040404040404",
    "U": "1111111111110e",
    "V": "11111111110a04",
    "W": "1111111515150a",
    "X": "11110a040a1111",
    "Y": "1111110a040404",
    "Z": "1f01020408101f",
    "0": "0e11131519110e",
    "1": "040c040404040e",
    "2": "0e11010204081f",
    "3": "1f02040201110e",
    "4": "02060a121f0202",
    "5": "1f101e0101110e",
    "6": "0608101e11110e",
    "7": "1f010204080808",
    "8": "0e11110e11110e",
    "9": "0e11110f01020c",
    " ": "00000000000000",
}
"""Letters of 5 by 7 dots, the site's own drawing: two hexadecimal digits a row, the left dot is 16."""

EXAMPLES: dict[str, tuple[int, ...]] = {
    # Wikipedia, "JPEG", §Discrete cosine transform.
    "wikipedia": (
        *(52, 55, 61, 66, 70, 61, 64, 73),
        *(63, 59, 55, 90, 109, 85, 69, 72),
        *(62, 59, 68, 113, 144, 104, 66, 73),
        *(63, 58, 71, 122, 154, 106, 70, 69),
        *(67, 61, 68, 104, 126, 88, 68, 70),
        *(79, 65, 60, 70, 77, 68, 58, 75),
        *(85, 71, 64, 59, 55, 61, 65, 83),
        *(87, 79, 69, 68, 65, 76, 78, 94),
    ),
    # Wallace, "The JPEG Still Picture Compression Standard", figure 10 (a).
    "wallace": (
        *(139, 144, 149, 153, 155, 155, 155, 155),
        *(144, 151, 153, 156, 159, 156, 156, 156),
        *(150, 155, 160, 163, 158, 156, 156, 156),
        *(159, 161, 162, 160, 160, 159, 159, 159),
        *(159, 160, 161, 162, 162, 155, 155, 155),
        *(161, 161, 161, 161, 160, 157, 157, 157),
        *(162, 162, 161, 163, 162, 157, 157, 157),
        *(162, 162, 161, 161, 163, 158, 158, 158),
    ),
    # A hard edge down the middle, and a ramp: the same two greys at its ends.
    "edge": (16, 16, 16, 16, 240, 240, 240, 240) * SIDE,
    "ramp": (16, 48, 80, 112, 144, 176, 208, 240) * SIDE,
}
PREVIOUS: dict[str, int] = {"wallace": 12}
"""The first number of the block before, which a file counts from: 0 at a picture's start;
Wallace's block stands in a row, after one with 12."""


@dataclass(frozen=True)
class Picture:
    """A picture in grey steps, line by line."""

    width: int
    height: int
    samples: tuple[int, ...]
    previous: int = 0


# ── the drawing's tools ──────────────────────────────────────────────────────


def _chance(x: int, y: int) -> float:
    """A number from 0 up to 1 that looks drawn at random and is the same every time."""
    h = (x * 374761393 + y * 668265263) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFFFFFF) / 4294967296


def _clamp(value: float) -> float:
    return min(1.0, max(0.0, value))


def _soft(value: float) -> float:
    """From 0 to 1 without a corner at either end."""
    t = _clamp(value)
    return t * t * (3 - 2 * t)


def _mix(a: float, b: float, share: float) -> float:
    return a + (b - a) * share


def _rough(x: float, y: float) -> float:
    """Chance at whole places, soft between them: 0 to 1."""
    i, j = floor(x), floor(y)
    u, v = _soft(x - i), _soft(y - j)
    upper = _mix(_chance(i, j), _chance(i + 1, j), u)
    lower = _mix(_chance(i, j + 1), _chance(i + 1, j + 1), u)
    return _mix(upper, lower, v)


def _folds(x: float, y: float) -> float:
    """Coarse and fine roughness together, as in clouds and rock: 0 to 1."""
    return (8 * _rough(x, y) + 4 * _rough(2 * x, 2 * y) + 2 * _rough(4 * x, 4 * y) + _rough(8 * x, 8 * y)) / 15


def _grain(x: int, y: int, most: float) -> float:
    """A camera's grain: up to ``most`` steps brighter or darker."""
    return most * (_chance(x + 977, y + 331) + _chance(x + 131, y + 811) - 1)


# ── the lake ─────────────────────────────────────────────────────────────────

SHORE = 92
"""The row where the lake begins."""


def _ridge(x: float, peak: float, slope: float, seed: int) -> float:
    """The row of a mountain's outline, its summit near the column ``peak``."""
    return slope * abs(x - peak) + 26 * (_folds(x / 34, seed) - 0.5)


def _scene(x: int, y: float) -> float:
    """The land above the water: sky, sun, clouds and two ranges."""
    sun = (x - 148) * (x - 148) + (y - 24) * (y - 24)
    grey = 118 + 0.95 * y + 105 / (1 + sun / 260)
    if sun < 110:
        grey = 250
    cloud = _soft((_folds(x / 46, y / 15 + 7) - 0.5) * 4)
    grey = _mix(grey, 226, 0.6 * cloud * _soft((70 - y) / 40))
    far = min(38 + _ridge(x, 62, 0.42, 3), 50 + _ridge(x, 158, 0.5, 5))
    rock = 128 + 50 * _folds(x / 9, y / 9 + 40)
    if y < far + 13 + 16 * _folds(x / 6, 90):
        rock = 226 - 46 * _soft((_folds((x + y) / 13, (x - y) / 7 + 60) - 0.42) * 5)
    grey = _mix(grey, rock, _clamp(y - far + 0.5))
    near = min(66 + _ridge(x, 8, 0.3, 11), 78 + _ridge(x, 190, 0.2, 17))
    return _mix(grey, 62 + 40 * _folds(x / 4, y / 3 + 20), _clamp(y - near + 0.5))


def _fir(x: int, y: int, foot: tuple[int, int], tall: int) -> float:
    """How much of a point a fir covers, its foot at ``foot``: 0 or 1."""
    up = foot[1] - y
    if not 0 <= up <= tall:
        return 0.0
    if up < tall * 0.1:
        return float(abs(x - foot[0]) <= 1)
    share = (tall - up) / tall
    branch = (up % 7) / 7
    return float(abs(x - foot[0]) < tall * 0.3 * share * (1.15 - 0.6 * branch) + 0.4)


def _lake(x: int, y: int) -> float:
    if y < SHORE:
        grey = _scene(x, y)
    else:
        # Mirrored, pulled about by the ripples, darker the nearer it is.
        deep = y - SHORE
        ripple = 7 * (_rough(x / 17, y / 1.7) - 0.5) * (1 + deep / 26)
        grey = 0.78 * _scene(x, max(0.0, SHORE - 1.35 * deep + ripple)) + 12 * _rough(x / 6, y) - 0.25 * deep
    bank = 126 + 0.11 * (x - 40) + 5 * _rough(x / 11, 3)
    if y > bank:
        grey = 44 + 74 * _rough(x / 1.3, y / 3.1) * _rough(x / 3, y / 5 + 30)
    for foot, tall in (((22, 134), 88), ((44, 138), 62), ((8, 139), 54)):
        if _fir(x, y, foot, tall):
            grey = 26 + 34 * _chance(x, y)
    return grey + _grain(x, y, 4)


# ── the face ─────────────────────────────────────────────────────────────────


def _oval(x: float, y: float, middle: tuple[float, float], half: tuple[float, float]) -> float:
    """How far out a point lies: 0 in the oval's middle, 1 on its rim."""
    u, v = (x - middle[0]) / half[0], (y - middle[1]) / half[1]
    return sqrt(u * u + v * v)


def _inside(out: float, half: float) -> float:
    """1 inside an oval, 0 outside, soft over a point's width at the rim."""
    return _clamp((1 - out) * half + 0.5)


def _eye(x: int, y: int, middle: float, grey: float) -> float:
    grey -= 26 * _soft(1.6 - _oval(x, y, (middle, 67), (12, 7)))
    white = _oval(x, y, (middle, 69), (9, 4.2))
    grey = _mix(grey, 222 - 60 * white * white, _inside(white, 4.2))
    if white < 1:
        iris = _oval(x, y, (middle + 0.5, 68.4), (4.4, 4.4))
        grey = _mix(grey, 104 - 40 * iris, _inside(iris, 4.4))
        grey = _mix(grey, 20, _inside(_oval(x, y, (middle + 0.5, 68.4), (2, 2)), 2))
        grey = _mix(grey, 245, _inside(_oval(x, y, (middle - 1, 67), (1, 1)), 1))
    lid = abs(_oval(x, y, (middle, 69.5), (10, 5.6)) - 1)
    if y < 69:
        grey = _mix(grey, 54, _clamp(1.3 - 7 * lid))
    brow = _oval(x, y, (middle, 57 + 0.02 * (x - middle) * (x - middle)), (11, 1.7))
    return _mix(grey, 92 + 30 * _rough(x / 1.5, y / 3), 0.8 * _inside(brow, 1.7))


def _skin(x: int, y: int) -> float:
    """The face's own light: from the upper left, falling off to the rim."""
    out = _oval(x, y, (96, 74), (39, 52))
    height = sqrt(max(0.0, 1 - out * out))
    light = 0.6 * height - 0.36 * (x - 96) / 39 - 0.16 * (y - 74) / 52
    grey = 104 + 126 * _clamp(0.22 + 0.86 * light)
    # The nose: a ridge with its shade on the right, and two nostrils.
    ridge = _soft((y - 60) / 34) * _soft((98 - y) / 8)
    grey += ridge * (16 / (1 + (x - 94) * (x - 94) / 9.0) - 30 / (1 + (x - 103) * (x - 103) / 10.0))
    for side in (-6, 6):
        grey -= 70 * _inside(_oval(x, y, (96 + side, 93), (3, 1.7)), 1.7)
    cheek = _oval(x, y, (72, 88), (13, 10))
    grey -= 16 * _soft(1 - cheek)
    mouth = 107 - 0.018 * (x - 95) * (x - 95)
    lips = _oval(x, y, (95, mouth), (13, 3.8))
    grey = _mix(grey, 142 - 18 * _soft((y - mouth) / 3), _inside(lips, 3.8))
    if lips < 1:
        grey -= 50 * _clamp(1.2 - abs(y - mouth))
    return grey


def _face(x: int, y: int) -> float:
    grey = 92 + 0.42 * (144 - y) + 26 / (1 + ((x - 40) * (x - 40) + (y - 40) * (y - 40)) / 1600)
    strands = 40 + 52 * _rough(x / 2.1 + y / 30, y / 26) + 26 / (1 + (x - 70) * (x - 70) / 420)
    grey = _mix(grey, strands, _inside(_oval(x, y, (96, 66), (53, 60)), 50))
    if y > 66:
        grey = _mix(grey, strands, _clamp(50.5 - abs(x - 96) + 3 * _rough(y / 9, 4)))
    if y > 104:
        neck = _clamp(19.5 - abs(x - 95) + 0.05 * (y - 120) * (y - 120) * _clamp(y - 120))
        grey = _mix(grey, 138 - 0.9 * (x - 80) + 0.6 * (y - 124), neck)
    collar = 134 - 0.09 * abs(x - 96) + 0.004 * (x - 96) * (x - 96)
    if y > collar and abs(x - 96) < 84:
        # A knitted jumper: rows of stitches.
        stitch = 1 if (x + (2 if y % 4 < 2 else 0)) % 4 < 2 else 0
        grey = 70 + 46 * stitch + 24 * _rough(x / 9, y / 5)
    grey = _mix(grey, _skin(x, y), _inside(_oval(x, y, (96, 74), (39, 52)), 45))
    if y < 62:
        fringe = 33 + 0.0065 * (x - 116) * (x - 116) + 3 * _rough(x / 4, 8)
        grey = _mix(grey, strands, _clamp(fringe - y + 0.5) * _inside(_oval(x, y, (96, 66), (53, 60)), 50))
    for middle in (79, 113):
        grey = _eye(x, y, middle, grey)
    return grey + _grain(x, y, 4)


# ── the letters ──────────────────────────────────────────────────────────────


def _letters(x: int, y: int) -> float:
    for text, dot, left, top in LINES:
        column, row = (x - left) // dot, (y - top) // dot
        if 0 <= row < 7 and 0 <= column < 6 * len(text) and column % 6 < 5:
            glyph = GLYPHS[text[column // 6]]
            if int(glyph[2 * row : 2 * row + 2], 16) >> (4 - column % 6) & 1:
                return INK
    return PAPER


DRAWN: dict[str, Callable[[int, int], float]] = {"lake": _lake, "face": _face, "letters": _letters}
NAMES = (*DRAWN, *EXAMPLES)


@cache
def picture(name: str) -> Picture:
    """One of the page's pictures, by its name."""
    if name in EXAMPLES:
        return Picture(SIDE, SIDE, EXAMPLES[name], PREVIOUS.get(name, 0))
    if name not in DRAWN:
        raise ValueError(f"no picture is called {name!r}")
    draw = DRAWN[name]
    greys = (floor(min(WHITE, max(0, draw(x, y))) + 0.5) for y in range(HEIGHT) for x in range(WIDTH))
    return Picture(WIDTH, HEIGHT, tuple(greys))
