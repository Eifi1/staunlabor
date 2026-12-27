"""A seam of liquid steel (the page ``welding``): an electric arc runs along the joint between two steel plates, and the
question is whether the pool it melts reaches the underside, stops short of it, or falls out.

**The heat** (:func:`warming`). D. Rosenthal's solution for a point source ``q`` that has travelled for ever at the speed
``v`` over a body thick without end: ``T − T₀ = q/(2πk·R)·exp(−v(ξ + R)/(2a))``, ``ξ`` ahead of the arc, ``R`` the
distance from it. The plate's underside lets no heat out here, which mirrored sources do, spaced at twice the
thickness (as A. C. Nunes and B. Coan write for NASA). The sum is taken until its terms no longer count.

**The steel** has no properties of its own in this model but effective ones: P. W. Fuerschbach and G. R. Eisler (Sandia,
2002) fitted this same solution to measured welds, and found ``k`` = 44 W/(m·K) and ``a`` = 6.2 mm²/s for HY-80, the one
steel of their table that is not stainless. Heat that melting takes and flow in the pool are in the fit, not in the
formula.

**The arc** gives ``η·U·I``, with ``η`` = 0.8 for welding under gas with a wire that melts (TWI; with a tungsten electrode it is 0.6)
and 24 V, the voltage of the measured welds the checks use (H. S. Gurev, Lehigh University 1962).

**What the pool leaves behind** (:func:`width_m`, :func:`depth_m`): all that was once at the melting point, found from the
highest temperature each line along the seam ever sees (:func:`peak`).

**When it falls out** (:func:`bears_m`). The liquid that reaches the underside hangs on its skin alone. J. J. Blecher and
others (2015) weigh the liquid against that skin. Their pool has a shape of its own; here it is a long strip: the skin
pulls up at its two edges with ``2γ`` a metre at the very most, the strip weighs ``ρ·g·d·w``, so it holds to
``w = 2γ/(ρ·g·d)``. ``γ`` is their 0.88 N/m for steel with its scale on; the clean metal's is 1.91. ``ρ`` is the 7030 kg/m³
of liquid steel in their section on process maps; their balance of forces itself takes 7200, liquid iron's, which would
make ``w`` 2 % less.

**Left out:** the wire that melts into the seam and any gap between the plates; the arc's breadth, its pressure and the
flow in the pool, which make a real pool broader and let it fall out sooner; the start and the end of the seam; losses
to the air; edges cut to a V and several passes, by which thick plates are really welded.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: HY-80 steel as fitted to welds: W/(m·K), m²/s, and its liquidus, °C, above plates at 23 °C.
CONDUCTIVITY = 44.0
DIFFUSIVITY = 6.2e-6
MELTS_C = 1503.0
PLATE_C = 23.0
#: Above it steel changes its structure, °C: the edge of the zone the heat has altered.
ALTERS_C = 727.0
#: The arc: V, and the share of its power that reaches the plate.
VOLTS = 24.0
EFFICIENCY = 0.8
#: The liquid: the pull of its skin with scale on the plate, N/m, its density, kg/m³, and gravity, m/s².
SKIN = 0.88
LIQUID = 7030.0
GRAVITY = 9.80665
#: The settings' ends: the plate, mm, the current, A, and the arc's pace, mm/s.
THINNEST_MM = 2.0
THICKEST_MM = 12.0
LEAST_A = 100.0
MOST_A = 350.0
SLOWEST_MM_S = 1.0
FASTEST_MM_S = 30.0

_GOLDEN = (math.sqrt(5) - 1) / 2
#: The nearest and the furthest behind the arc that a peak is looked for, m, and the widest and fastest looked for.
_NEAR_M = 1e-5
_FAR_M = 10.0
_WIDEST_M = 1.0
_CRAWL_M_S = 1e-4
_RUSH_M_S = 0.2


@dataclass(frozen=True)
class Setup:
    plate_mm: float = 5.0
    current_a: float = 200.0
    #: How fast the arc travels along the joint.
    speed_mm_s: float = 5.5

    def __post_init__(self) -> None:
        if not (math.isfinite(self.plate_mm) and THINNEST_MM <= self.plate_mm <= THICKEST_MM):
            raise ValueError(f"the plate is {THINNEST_MM:g} to {THICKEST_MM:g} mm thick")
        if not (math.isfinite(self.current_a) and LEAST_A <= self.current_a <= MOST_A):
            raise ValueError(f"the current is {LEAST_A:g} to {MOST_A:g} A")
        if not (math.isfinite(self.speed_mm_s) and SLOWEST_MM_S <= self.speed_mm_s <= FASTEST_MM_S):
            raise ValueError(f"the arc travels at {SLOWEST_MM_S:g} to {FASTEST_MM_S:g} mm/s")


@dataclass(frozen=True)
class Arc:
    """The setup in SI units: W into the plate, m/s, m."""

    power: float
    speed: float
    plate: float


def arc(setup: Setup) -> Arc:
    return Arc(EFFICIENCY * VOLTS * setup.current_a, setup.speed_mm_s / 1000, setup.plate_mm / 1000)


def warming(run: Arc, ahead: float, aside: float, below: float) -> float:
    """How far above the cold plate it is there, K: the arc and its mirror images above and below the plate."""
    c = run.speed / (2 * DIFFUSIVITY)
    flat = ahead * ahead + aside * aside

    def term(z: float) -> float:
        r = math.sqrt(flat + z * z)
        # Behind the arc ``ahead + r`` is a small difference of large numbers: written without it.
        path = ahead + r if ahead > 0 else (aside * aside + z * z) / (r - ahead)
        return math.exp(-c * path) / r

    total = term(below)
    n = 1
    while True:
        more = term(2 * n * run.plate - below) + term(2 * n * run.plate + below)
        total += more
        if more <= 1e-10 * total:
            return run.power / (2 * math.pi * CONDUCTIVITY) * total
        n += 1


def peak(run: Arc, aside: float, below: float) -> float:
    """The most that a line along the seam ever warms, K: the golden section over the distance behind the arc."""
    low, high = math.log(_NEAR_M), math.log(_FAR_M)

    def at(u: float) -> float:
        return warming(run, -math.exp(u), aside, below)

    left, right = high - _GOLDEN * (high - low), low + _GOLDEN * (high - low)
    one, two = at(left), at(right)
    for _ in range(34):
        if one > two:
            high, right, two = right, left, one
            left = high - _GOLDEN * (high - low)
            one = at(left)
        else:
            low, left, one = left, right, two
            right = low + _GOLDEN * (high - low)
            two = at(right)
    return max(one, two)


def _last(holds: Callable[[float], bool], low: float, high: float) -> float:
    """The furthest that it still holds, by halving."""
    for _ in range(46):
        middle = (low + high) / 2
        low, high = (middle, high) if holds(middle) else (low, middle)
    return (low + high) / 2


def width_m(run: Arc, below: float, celsius: float) -> float:
    """How broad the strip is, at a depth, that was ever as hot as that, m."""
    top = celsius - PLATE_C
    if below > 0 and peak(run, 0.0, below) < top:
        return 0.0
    return 2 * _last(lambda y: peak(run, y, below) >= top, 0.0, _WIDEST_M)


def depth_m(run: Arc) -> float:
    """How deep it melts, m: the whole plate at the most."""
    top = MELTS_C - PLATE_C
    if peak(run, 0.0, run.plate) >= top:
        return run.plate
    return _last(lambda z: peak(run, 0.0, z) >= top, 0.0, run.plate)


def bears_m(plate: float) -> float:
    """``2γ/(ρ·g·d)``: the broadest strip of liquid that its own skin holds up at the underside, m."""
    return 2 * SKIN / (LIQUID * GRAVITY * plate)


def _pace(run: Arc, aside: float) -> float:
    """The fastest pace that still melts the underside so far from the joint, m/s."""
    top = MELTS_C - PLATE_C
    return _last(lambda v: peak(Arc(run.power, v, run.plate), aside, run.plate) >= top, _CRAWL_M_S, _RUSH_M_S)


def paces(setup: Setup) -> tuple[float, float]:
    """The two paces between which the seam goes through and stays in place, mm/s: slower it falls out, faster it does
    not reach the underside."""
    run = arc(setup)
    return 1000 * _pace(run, bears_m(run.plate) / 2), 1000 * _pace(run, 0.0)


def section(setup: Setup, celsius: float, steps: int) -> list[tuple[float, float]]:
    """The cut across the seam: depth and breadth of what was once as hot as that, mm, from the top down."""
    run = arc(setup)
    top = celsius - PLATE_C
    through = peak(run, 0.0, run.plate) >= top
    deep = run.plate if through else _last(lambda z: peak(run, 0.0, z) >= top, 0.0, run.plate)
    # The strip closes like a circle at its foot: the depths stand denser there.
    depths = [deep * math.sin(math.pi / 2 * i / steps) for i in range(steps)]
    cut = [(1000 * z, 1000 * width_m(run, z, celsius)) for z in depths]
    return [*cut, (1000 * deep, 1000 * width_m(run, deep, celsius) if through else 0.0)]


def pool(setup: Setup, steps: int) -> list[tuple[float, float]]:
    """The liquid seen from above: distance ahead of the arc and breadth, mm, from the tip back to the tail."""
    run = arc(setup)
    top = MELTS_C - PLATE_C
    tip = _last(lambda x: warming(run, x, 0.0, 0.0) >= top, 0.0, _WIDEST_M)
    tail = _last(lambda x: warming(run, -x, 0.0, 0.0) >= top, 0.0, _FAR_M)
    found = [(1000 * tip, 0.0)]
    for i in range(1, steps):
        x = (tip - tail) / 2 + (tip + tail) / 2 * math.cos(math.pi * i / steps)
        half = _last(lambda y, x=x: warming(run, x, y, 0.0) >= top, 0.0, _WIDEST_M)
        found.append((1000 * x, 2000 * half))
    return [*found, (-1000 * tail, 0.0)]


@dataclass(frozen=True)
class WeldingFigures:
    #: What reaches the plate, W, and per millimetre of seam, kJ/mm.
    power_w: float
    energy_kj_mm: float
    #: How deep it melts, and how broad at the top and at the underside, mm.
    depth_mm: float
    top_mm: float
    root_mm: float
    #: The broadest strip the liquid's skin holds up at the underside, mm.
    bears_mm: float
    #: How broad the strip of altered steel is on each side of the seam, at the top, mm.
    altered_mm: float
    #: Slower than this it falls out, faster than that it does not go through, mm/s.
    least_mm_s: float
    most_mm_s: float
    #: "shallow", "good" or "falls".
    outcome: str


def figures(setup: Setup) -> WeldingFigures:
    run = arc(setup)
    least, most = paces(setup)
    top = width_m(run, 0.0, MELTS_C)
    outcome = "good" if least <= setup.speed_mm_s <= most else "falls" if setup.speed_mm_s < least else "shallow"
    return WeldingFigures(
        power_w=run.power,
        energy_kj_mm=run.power / setup.speed_mm_s / 1000,
        depth_mm=1000 * depth_m(run),
        top_mm=1000 * top,
        root_mm=1000 * width_m(run, run.plate, MELTS_C),
        bears_mm=1000 * bears_m(run.plate),
        altered_mm=500 * (width_m(run, 0.0, ALTERS_C) - top),
        least_mm_s=least,
        most_mm_s=most,
        outcome=outcome,
    )
