"""How long is a coast? (the page ``coastline``): a pair of dividers walks round an island, and the shorter its stride, the
longer the coast.

**The walk** (:func:`walk`). "We shall suppose that measurements are made by walking a pair of dividers along a map so as to
count the number of equal sides of length G of an open polygon whose corners lie on the curve" (B. B. Mandelbrot, "How long is
the coast of Britain?", Science 156 (1967), 636–638, in the author's reprint). From where one leg stands, the other is set on
the first place further along the coast that is a full stride away; what is left at the end, less than a stride, is added
as a straight line. So ``L = n·G + r``.

**The law** (:func:`law`). Richardson's formula as Mandelbrot has it, ``L(G) = F·G^(1 − D)``: a straight line where both axes
are logarithmic. Least squares through the eleven strides of :data:`RULERS`, ``ln L`` against ``ln G``, give its slope ``1 − D``.

**The coasts.** Great Britain's main island from Natural Earth's map (``coastline_outline.py``), its west coast alone from
Land's End to the north-eastern corner, Koch's snowflake over a triangle of 540 km after five steps, and a disc of 500 km. The
last two are the page's choice: each about as large as the island, some 200,000 km².

Left out: the smaller islands, the tides, the mouths of rivers beyond the map's own, everything smaller than the map's points
(about 1 km), and the earth's curve, which the projection's note covers. The law is fitted to 10 to 320 km; the page
carries it further only where it says so.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache

from staunlabor.domain.experiments.coastline_outline import BRITAIN_KM, NORTH_EAST

Point = tuple[float, float]

SHAPES = ("britain", "west", "snowflake", "circle")
#: The stride's bounds on the page, km: below 10 km the map's own coarseness begins to show.
RULER_KM = (10.0, 400.0)
#: Where the walk begins, in hundredths of the ring's points.
START = (0.0, 95.0)
#: The strides the law is fitted through, km.
RULERS = (10.0, 15.0, 20.0, 30.0, 40.0, 60.0, 80.0, 120.0, 160.0, 240.0, 320.0)
#: The snowflake's triangle, km, and how often its sides are broken.
SIDE_KM = 540.0
STAGE = 5
#: The disc, km across, and the corners it is drawn with.
ACROSS_KM = 500.0
CORNERS = 720
#: A place counts as a stride away if only rounding is missing, and a rest below this many km is none.
SLACK = 1e-9
NAUGHT_KM = 1e-6


@dataclass(frozen=True)
class Setup:
    """The coast, the dividers' stride and where the walk begins (the west coast always begins at Land's End)."""

    shape: str = "britain"
    ruler_km: float = 100.0
    start: float = 0.0

    def __post_init__(self) -> None:
        if self.shape not in SHAPES:
            raise ValueError(f"the coast is one of {', '.join(SHAPES)}")
        if not RULER_KM[0] <= self.ruler_km <= RULER_KM[1]:
            raise ValueError(f"the stride is {RULER_KM[0]:g} to {RULER_KM[1]:g} km")
        if not START[0] <= self.start <= START[1]:
            raise ValueError(f"the walk begins at {START[0]:g} to {START[1]:g} per cent of the way")


@dataclass(frozen=True)
class Figures:
    """What the page shows: the strides, the rest, their sum, and the law through the eleven strides."""

    steps: int
    rest_km: float
    length_km: float
    #: The length at each of :data:`RULERS`, km.
    lengths_km: tuple[float, ...]
    dimension: float
    #: The law's length at a stride of 1 km: Richardson's ``F``.
    factor_km: float
    #: By how much the length grows when the stride is halved, by the law, per cent.
    halving_pct: float


def koch_side(a: Point, b: Point, stage: int) -> list[Point]:
    """A side from ``a`` to ``b`` broken ``stage`` times, its bumps on the left; without its last point."""
    if stage == 0:
        return [a]
    third = ((b[0] - a[0]) / 3, (b[1] - a[1]) / 3)
    c = (a[0] + third[0], a[1] + third[1])
    e = (a[0] + 2 * third[0], a[1] + 2 * third[1])
    high = math.sqrt(3) / 2
    d = (c[0] + third[0] / 2 - high * third[1], c[1] + third[1] / 2 + high * third[0])
    return [p for q, r in ((a, c), (c, d), (d, e), (e, b)) for p in koch_side(q, r, stage - 1)]


@lru_cache(maxsize=len(SHAPES))
def coast(shape: str) -> tuple[Point, ...]:
    """The coast's points in order, km; a ring's first point is not repeated."""
    if shape == "circle":
        turns = (2 * math.pi * i / CORNERS for i in range(CORNERS))
        return tuple((ACROSS_KM / 2 * math.sin(a), ACROSS_KM / 2 * math.cos(a)) for a in turns)
    if shape == "snowflake":
        out = SIDE_KM / math.sqrt(3)
        tips = [(out * math.sin(a), out * math.cos(a)) for a in (0.0, 2 * math.pi / 3, 4 * math.pi / 3)]
        return tuple(p for i in range(3) for p in koch_side(tips[i], tips[(i + 1) % 3], STAGE))
    ring = tuple(zip(BRITAIN_KM[::2], BRITAIN_KM[1::2], strict=True))
    return ring[: NORTH_EAST + 1] if shape == "west" else ring


def way(shape: str, start: float) -> tuple[Point, ...]:
    """The whole way of the walk: a ring from its starting point round to it again, the west coast as it is."""
    points = coast(shape)
    if shape == "west":
        return points
    first = int(start * len(points) / 100)
    return points[first:] + points[: first + 1]


def walk(points: tuple[Point, ...], ruler_km: float) -> list[Point]:
    """Where the dividers' legs stand, from the way's first point to its last."""
    x, y = points[0]
    legs = [points[0]]
    least = ruler_km * (1 - SLACK)
    before = points[0]
    for end in points[1:]:
        # The other leg comes down on this piece of coast as often as its far end is a stride away.
        while math.hypot(end[0] - x, end[1] - y) >= least:
            ux, uy = end[0] - before[0], end[1] - before[1]
            vx, vy = before[0] - x, before[1] - y
            a = ux * ux + uy * uy
            b = ux * vx + uy * vy
            c = vx * vx + vy * vy - ruler_km * ruler_km
            t = min(1.0, (math.sqrt(max(0.0, b * b - a * c)) - b) / a)
            x, y = before[0] + t * ux, before[1] + t * uy
            before = (x, y)
            legs.append(before)
        before = end
    last = points[-1]
    if math.hypot(last[0] - x, last[1] - y) > NAUGHT_KM:
        legs.append(last)
    return legs


def _measured(points: tuple[Point, ...], ruler_km: float) -> tuple[int, float]:
    """The full strides and the rest, km."""
    legs = walk(points, ruler_km)
    rest = math.hypot(legs[-1][0] - legs[-2][0], legs[-1][1] - legs[-2][1])
    if rest >= ruler_km * (1 - 2 * SLACK):
        return len(legs) - 1, 0.0
    return len(legs) - 2, rest


def law(lengths_km: tuple[float, ...]) -> tuple[float, float]:
    """Richardson's ``D`` and ``F`` through the lengths at :data:`RULERS`: least squares in the logarithms."""
    xs = [math.log(ruler) for ruler in RULERS]
    ys = [math.log(length) for length in lengths_km]
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    slope = sum((x - mx) * (y - my) for x, y in zip(xs, ys, strict=True)) / sum((x - mx) ** 2 for x in xs)
    return 1 - slope, math.exp(my - slope * mx)


def figures(setup: Setup) -> Figures:
    points = way(setup.shape, setup.start)
    steps, rest = _measured(points, setup.ruler_km)
    lengths = []
    for ruler in RULERS:
        n, r = _measured(points, ruler)
        lengths.append(n * ruler + r)
    dimension, factor = law(tuple(lengths))
    return Figures(
        steps=steps,
        rest_km=rest,
        length_km=steps * setup.ruler_km + rest,
        lengths_km=tuple(lengths),
        dimension=dimension,
        factor_km=factor,
        halving_pct=100 * (2 ** (dimension - 1) - 1),
    )
