"""The black pen drawn apart by water: paper chromatography as a chance walk.

The exhibit (the page ``chromatography``) is a strip of paper with a stroke of a
felt-tip pen across it and its foot in water. The water climbs, the dyes ride with
it, each held back by the paper in its own measure, and the black stroke comes
apart into its dyes.

**The water** (:func:`front_mm`) climbs as the root of the time, the Lucas–Washburn
law, ``h = √(W·t)``. The paper is Whatman's grade 1 for chromatography, whose
"linear flow rate (water) is 130 mm/30 min" (Espinosa et al., *Talanta Open* 6,
100142, 2022), so ``W = 130²/30 mm²/min``. The stroke stands 15 mm above the water;
the water that has passed it is what carries the dyes, :attr:`Figures.way_mm`.

**One dye** (:func:`retardation`). ``k`` compares the time a dye is held by the paper
with the time it is in the water; ``R = 1/(1 + k)`` is the share of its time in the
water (English Wikipedia, "Retardation factor"), and the spot's middle has gone
``R`` times as far as the water. ``hold`` multiplies every ``k``: another paper or
another liquid.

**The chance walk** (:func:`spot`, :func:`drawn`). As Martin and Synge did for the
column, the way is cut into short pieces ("theoretical plates"), here ``step_mm``
long. At every piece each molecule is either in the water, with chance ``R``, and is
carried on by one piece, or on the paper and stays. After ``n`` pieces the riding ones
are binomially spread: the middle at ``R·n`` pieces, the variance ``n·R·(1 − R)``. The
stroke's own width, four standard deviations, adds its variance. A spot is counted
four standard deviations wide, as LibreTexts counts a peak.

**Two dyes apart** (:func:`resolution`): their distance over the mean of their widths
(LibreTexts, *Instrumental Analysis* 26.4). The distance grows as the way, the
widths as its root, so the resolution grows as the root. Two bell curves cut where
both are equally many standard deviations away have a share ``Φ(−2·Rs)`` of each on
the wrong side (derived; 0.13 % at 1.5, LibreTexts' figure).

**What is invented**: the pens. No readable table of retardation factors of real pen
dyes on paper in water was found, so the dyes' values here are chosen, and so is the
length of a piece, half a millimetre.

**What it leaves out**: why a dye clings to paper in water (Chemguide: no easy
explanation found); pieces that do not all count the same, since the water slows
down as it climbs; diffusion while the strip stands; the stroke's dye used up only
bit by bit, tails behind a spot, evaporation, the paper's grain and gravity.
"""

from __future__ import annotations

import itertools
import math
from collections.abc import Callable
from dataclasses import dataclass

#: The paper's flow rate: so many mm in so many minutes.
FLOW_MM = 130.0
FLOW_MIN = 30.0
#: The strip above the water, and the stroke's height on it, in mm.
PAPER_MM = 160.0
START_MM = 15.0
#: Each dye's share of time in the water on the page's paper: invented.
DYES: dict[str, float] = {
    "blue": 0.7,
    "red": 0.5,
    "yellow": 0.3,
    "turquoise": 0.8,
    "violet": 0.6,
    "orange": 0.35,
}
#: What each pen is mixed of, the farthest travelled first: invented.
PENS: dict[str, tuple[str, ...]] = {
    "black": ("blue", "red", "yellow"),
    "other": ("turquoise", "violet", "orange"),
    "green": ("blue", "yellow"),
    "red": ("red",),
}
#: The bounds: minutes, the factor on the hold, a piece and the stroke in mm.
TIME = (0.0, 40.0)
HOLD = (0.1, 10.0)
STEP = (0.2, 2.0)
STROKE = (0.0, 10.0)
#: From this resolution on two dyes count as apart.
APART = 1.5
#: How many molecules of each dye are drawn by lot, and the page's seed.
MOLECULES = 150
EXHIBIT_SEED = 1906
_MASK = 0xFFFFFFFF
#: Seeds between one dye's first molecule and the next dye's.
_LANE = 1000


@dataclass(frozen=True)
class Strip:
    """The pen, the minutes in the water, how hard the paper holds, a piece's
    length and the stroke's width."""

    pen: str = "black"
    time_min: float = 0.0
    hold: float = 1.0
    step_mm: float = 0.5
    stroke_mm: float = 2.0


@dataclass(frozen=True)
class Spot:
    """One dye on the strip, measured from the stroke."""

    dye: str
    #: Its share of time in the water.
    rf: float
    #: Where its middle is, and how wide it is (four standard deviations), in mm.
    way_mm: float
    width_mm: float


@dataclass(frozen=True)
class Figures:
    """What the page shows of a strip."""

    #: The water above its surface, and past the stroke, in mm.
    front_mm: float
    way_mm: float
    #: The pieces of way the water has gone past the stroke.
    pieces: float
    spots: tuple[Spot, ...]
    #: The two neighbours least apart: their distance and mean width in mm, the
    #: resolution and the share of each on the wrong side. None for a single dye.
    gap_mm: float | None
    width_mm: float | None
    resolution: float | None
    astray: float | None
    #: The water's way past the stroke, and the minutes, until all are apart.
    apart_mm: float | None
    apart_min: float | None


def _within(value: float, bounds: tuple[float, float], what: str) -> None:
    if not bounds[0] <= value <= bounds[1]:
        raise ValueError(what)


def check(s: Strip) -> None:
    """Refuse a strip out of the page's bounds."""
    if s.pen not in PENS:
        raise ValueError("the pen is one of the page's")
    _within(s.time_min, TIME, "the strip stands 0 to 40 minutes in the water")
    _within(s.hold, HOLD, "the paper's hold is 0.1 to 10 times the page's")
    _within(s.step_mm, STEP, "a piece of way is 0.2 to 2 mm")
    _within(s.stroke_mm, STROKE, "the stroke is 0 to 10 mm wide")


def front_mm(time_min: float) -> float:
    """How high the water stands in the paper: ``√(W·t)``."""
    return FLOW_MM * math.sqrt(time_min / FLOW_MIN)


def minutes_to(height_mm: float) -> float:
    """When the water is that high."""
    return FLOW_MIN * (height_mm / FLOW_MM) ** 2


def retardation(rf: float, hold: float) -> float:
    """``1/(1 + k)`` with the dye's ``k = (1 − rf)/rf`` times ``hold``."""
    return 1 / (1 + hold * (1 - rf) / rf)


def _sigma(rf: float, way_mm: float, s: Strip) -> float:
    """The spread of a dye: the stroke's variance and the chance walk's."""
    return math.sqrt((s.stroke_mm / 4) ** 2 + s.step_mm * way_mm * rf * (1 - rf))


def spot(dye: str, way_mm: float, s: Strip) -> Spot:
    """A dye after the water has gone ``way_mm`` past the stroke."""
    rf = retardation(DYES[dye], s.hold)
    return Spot(dye=dye, rf=rf, way_mm=rf * way_mm, width_mm=4 * _sigma(rf, way_mm, s))


def resolution(gap_mm: float, first_mm: float, second_mm: float) -> float:
    """The distance of two spots over the mean of their widths; nought where they
    lie on each other."""
    return 0.0 if gap_mm == 0 else 2 * gap_mm / (first_mm + second_mm)


def astray(rs: float) -> float:
    """The share of a bell curve more than ``2·Rs`` standard deviations to one side:
    a half less the curve's area from the middle, by Simpson's rule in 200 strips."""
    z = min(2 * rs, 8.0)
    h = z / 200
    total = 1 + math.exp(-z * z / 2)
    for i in range(1, 200):
        x = i * h
        total += (4 if i % 2 else 2) * math.exp(-x * x / 2)
    return max(0.0, 0.5 - total * h / 3 / math.sqrt(2 * math.pi))


def _pair(first: str, second: str, way_mm: float, s: Strip) -> tuple[float, float, float]:
    """Two neighbours' distance, mean width and resolution."""
    a, b = spot(first, way_mm, s), spot(second, way_mm, s)
    gap = a.way_mm - b.way_mm
    return gap, (a.width_mm + b.width_mm) / 2, resolution(gap, a.width_mm, b.width_mm)


def _apart(first: str, second: str, s: Strip) -> float:
    """The way of the water at which two neighbours reach :data:`APART`, by halving:
    the resolution only grows with the way."""
    low, high = 0.0, 1.0
    while _pair(first, second, high, s)[2] < APART:
        high *= 2
    for _ in range(60):
        middle = (low + high) / 2
        if _pair(first, second, middle, s)[2] < APART:
            low = middle
        else:
            high = middle
    return high


def figures(s: Strip) -> Figures:
    """The water, the spots and how well the two closest are apart."""
    check(s)
    front = front_mm(s.time_min)
    way = max(0.0, front - START_MM)
    dyes = PENS[s.pen]
    spots = tuple(spot(dye, way, s) for dye in dyes)
    neighbours = tuple(itertools.pairwise(dyes))
    if not neighbours:
        return Figures(front, way, way / s.step_mm, spots, None, None, None, None, None, None)
    gap, width, rs = min((_pair(a, b, way, s) for a, b in neighbours), key=lambda pair: pair[2])
    apart = max(_apart(a, b, s) for a, b in neighbours)
    return Figures(
        front_mm=front,
        way_mm=way,
        pieces=way / s.step_mm,
        spots=spots,
        gap_mm=gap,
        width_mm=width,
        resolution=rs,
        astray=astray(rs),
        apart_mm=apart,
        apart_min=minutes_to(START_MM + apart),
    )


def _draws(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: a function that gives the next draw in [0, 1)."""
    state = seed & _MASK

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = (((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t) & _MASK
        return (t ^ (t >> 14)) / 4294967296

    return draw


def drawn(s: Strip, lane: int, seed: int) -> tuple[tuple[float, float], ...]:
    """:data:`MOLECULES` molecules of the pen's dye number ``lane``, each walked by
    lot over the whole pieces the water has gone: ``(up, across)``, mm from the
    stroke's middle and a place across from 0 to 1. Each has draws of its own (three
    for its place in the stroke, then one a piece), so a longer way continues the
    shorter one."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed < 2**32:
        raise ValueError("a seed is a whole number of 32 bits")
    check(s)
    rf = retardation(DYES[PENS[s.pen][lane]], s.hold)
    pieces = math.floor(max(0.0, front_mm(s.time_min) - START_MM) / s.step_mm + 1e-9)
    out: list[tuple[float, float]] = []
    for m in range(MOLECULES):
        draw = _draws(seed + _LANE * lane + m)
        across = draw()
        inside = math.sqrt(-2 * math.log(1 - draw())) * math.cos(2 * math.pi * draw())
        rides = sum(1 for _ in range(pieces) if draw() < rf)
        out.append((s.stroke_mm / 4 * inside + s.step_mm * rides, across))
    return tuple(out)
