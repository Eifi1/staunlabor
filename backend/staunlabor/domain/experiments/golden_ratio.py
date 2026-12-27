"""The golden ratio, measured (the page ``goldenratio``): how often two lengths of a thing stand in it, and whether that means
anything. A pentagram, the Parthenon's front, and sticks of random length, all under the same ruler.

**The ratio.** A line is cut in the golden ratio when the whole is to the longer part as the longer part is to the shorter
(Euclid's "extreme and mean ratio"): ``φ = (1 + √5)/2 = 1.618…`` (Wikipedia, "Golden ratio").

**The hunt** (:func:`figures`). Every length of the thing is divided into every other, the longer by the shorter. A pair hits if
its ratio lies within a tolerance of the one looked for. Markowsky (*College Mathematics Journal* 23, 2, 1992, told after a
review and Livio's book, the paper itself was not read) allows 2 %.

**The pentagram** (:func:`pentagram`). Five corners on a circle, every second one joined. The lengths are measured between the
points computed, not written down as powers of ``φ``: the whole line, its part up to the far cut, up to the near cut, and the
middle between the cuts. Each is to the next as ``φ`` to 1, up to rounding.

**The Parthenon** (:data:`LEVELS_FT`, :data:`WIDTHS_FT`). Five heights on the front and four widths, in feet, from two sources that do
not agree on their rounding: Trachtenberg and Hyman's 45 feet 1 inch and 101 feet 3.75 inches, as Livio's "The Golden Ratio" (2002)
quotes them, and Wilson's "The Parthenon at Athens, Greece and at Nashville, Tennessee" (65 feet in all, columns 34 feet high and
six across, eight feet between them, the lowest step 111 feet wide). The three steps are the 65 feet less the 59 that Livio has
from the top step to the apex. Every distance between two heights counts, so there are 14 lengths and 91 pairs.
Most are rounded to whole feet: below a tolerance of about 1 % the rounding decides what hits, and the page draws no result from there.

**The sticks** (:func:`lengths`), drawn by lot between naught and a metre, every length alike (Mulberry32, 32-bit steps a browser
repeats bit for bit). For two such lengths the ratio of the longer to the shorter exceeds ``r`` with the chance ``1/r``. So a pair
hits ``z`` within the share ``t`` with ``1/(z(1 − t)) − 1/(z(1 + t)) = 2t/(z(1 − t²))``: this module's own step. The mean number of
hits is the pairs times that, whether or not the pairs share a stick.

**What it leaves out.** The Parthenon's lengths are neither drawn by lot nor free of one another, so the mean for sticks is a
yardstick there, no test. Nothing is said of what its architects intended, nor of what people find beautiful.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from itertools import combinations
from typing import Literal

Thing = Literal["pentagram", "parthenon", "sticks"]
Target = Literal["root2", "threehalves", "phi", "root3", "two"]

THINGS: tuple[Thing, ...] = ("pentagram", "parthenon", "sticks")
#: The ratios one can look for.
TARGETS: dict[Target, float] = {
    "root2": math.sqrt(2),
    "threehalves": 1.5,
    "phi": (1 + math.sqrt(5)) / 2,
    "root3": math.sqrt(3),
    "two": 2.0,
}

#: A foot, m.
FOOT_M = 0.3048
#: The front's heights above the ground, feet: the ground, the top step (65 − 59), the columns' top (34 more), the top of the
#: beams they carry (45 feet 1 inch above the top step), and the gable's apex.
LEVELS_FT = (0.0, 6.0, 40.0, 6 + 45 + 1 / 12, 65.0)
#: Its widths, feet: the lowest step, the top step (101 feet 3.75 inches), a column, the gap between two columns.
WIDTHS_FT = (111.0, 101 + 3.75 / 12, 6.0, 8.0)

STICKS_MIN = 2
STICKS_MAX = 20
TOLERANCE_MIN = 0.01
TOLERANCE_MAX = 10.0
SEED_MAX = 9999
_MASK = 0xFFFFFFFF

Point = tuple[float, float]


@dataclass(frozen=True)
class Setup:
    """What is measured, how many sticks and which draw of them, the ratio looked for, the tolerance in percent, and the two
    lengths shown, by their places in :func:`lengths`."""

    thing: Thing = "pentagram"
    sticks: int = 14
    seed: int = 2
    target: Target = "phi"
    tolerance_pct: float = 2.0
    first: int = 0
    second: int = 1

    def __post_init__(self) -> None:
        if self.thing not in THINGS:
            raise ValueError("one measures the pentagram, the Parthenon or the sticks")
        if self.target not in TARGETS:
            raise ValueError("the ratio looked for is one of the page's five")
        if not (isinstance(self.sticks, int) and STICKS_MIN <= self.sticks <= STICKS_MAX):
            raise ValueError("there are 2 to 20 sticks")
        if not (isinstance(self.seed, int) and 0 <= self.seed <= SEED_MAX):
            raise ValueError("the draw is numbered 0 to 9999")
        if not TOLERANCE_MIN <= self.tolerance_pct <= TOLERANCE_MAX:
            raise ValueError("the tolerance is 0.01 to 10 percent")


@dataclass(frozen=True)
class RatioFigures:
    """The lengths; the ratio of every pair, longer to shorter, in the order (0, 1), (0, 2) … (1, 2) …; the pairs that hit; the
    shown pair's ratio and how far it lies from the one looked for; the hits sticks drawn by lot would give on average."""

    lengths: list[float]
    ratios: list[float]
    hits: list[tuple[int, int]]
    ratio: float
    off_pct: float
    expected: float


def pentagram() -> tuple[list[Point], Point, Point]:
    """The five corners, the first on top and on clockwise, of a pentagram whose lines are 1 long, and the two points where the line
    from the first corner to the third is cut: the one near the first corner and the far one."""
    radius = 0.5 / math.sin(math.radians(72))
    turns = [math.radians(72 * k) for k in range(5)]
    corners = [(radius * math.sin(a), -radius * math.cos(a)) for a in turns]
    return corners, _crossing(corners, 4), _crossing(corners, 3)


def _crossing(corners: Sequence[Point], other: int) -> Point:
    """Where the line from corner 0 to corner 2 meets the one from corner 1 to ``other``."""
    (ax, ay), (bx, by), (cx, cy), (dx, dy) = corners[0], corners[2], corners[1], corners[other]
    ux, uy, vx, vy = bx - ax, by - ay, dx - cx, dy - cy
    along = ((cx - ax) * vy - (cy - ay) * vx) / (ux * vy - uy * vx)
    return ax + along * ux, ay + along * uy


def lengths(thing: Thing, sticks: int, seed: int) -> list[float]:
    """The lengths of ``thing``: the pentagram's in units of its line, the Parthenon's and the sticks' in metres."""
    if thing == "pentagram":
        corners, near, far = pentagram()
        start = corners[0]
        return [math.dist(start, corners[2]), math.dist(start, far), math.dist(start, near), math.dist(near, far)]
    if thing == "parthenon":
        heights = [high - low for low, high in combinations(LEVELS_FT, 2)]
        return [FOOT_M * feet for feet in (*WIDTHS_FT, *heights)]
    return _drawn(sticks, seed)


def _drawn(sticks: int, seed: int) -> list[float]:
    """``sticks`` lengths above 0 and up to 1, every one alike, by Mulberry32."""
    state = seed
    drawn: list[float] = []
    for _ in range(sticks):
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (1 | state)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & _MASK)) & _MASK) ^ t
        drawn.append(1 - ((t ^ (t >> 14)) & _MASK) / 2**32)
    return drawn


def chance(target: Target, tolerance_pct: float) -> float:
    """The chance that two sticks drawn by lot hit ``target``."""
    share = tolerance_pct / 100
    return 2 * share / (TARGETS[target] * (1 - share * share))


def figures(s: Setup) -> RatioFigures:
    """The page's numbers for ``s``."""
    found = lengths(s.thing, s.sticks, s.seed)
    if not (0 <= s.first < len(found) and 0 <= s.second < len(found) and s.first != s.second):
        raise ValueError("the two lengths shown are two of the thing's")
    pairs = list(combinations(range(len(found)), 2))
    ratios = [_ratio(found[i], found[j]) for i, j in pairs]
    looked_for = TARGETS[s.target]
    shown = _ratio(found[s.first], found[s.second])
    return RatioFigures(
        lengths=found,
        ratios=ratios,
        hits=[pair for pair, r in zip(pairs, ratios, strict=True) if _off(r, looked_for) <= s.tolerance_pct],
        ratio=shown,
        off_pct=100 * (shown / looked_for - 1),
        expected=len(pairs) * chance(s.target, s.tolerance_pct),
    )


def _ratio(a: float, b: float) -> float:
    return max(a, b) / min(a, b)


def _off(ratio: float, looked_for: float) -> float:
    """How far apart the two are, percent of the one looked for."""
    return 100 * abs(ratio / looked_for - 1)
