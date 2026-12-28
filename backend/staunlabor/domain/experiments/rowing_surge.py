"""The boat is fastest while nobody pulls (the page ``rowingboat``): a sculler on a sliding seat in a light racing boat, its speed
through one stroke, and what the unevenness costs.

**The model** is the one Anu Dudhia's "Basic Physics of Rowing" (University of Oxford) describes in words and Valery Kleshnev uses to
work up his measurements ("Temporal analysis of stroke cycle in rowing", ISBS 2007, Eqs. 4 to 7). Two masses, the crew ``m_c`` and the
hull ``m_b``. Only what comes from outside moves the two together, the pull ``F`` of the blades and the water's drag on the hull:

``(m_c + m_b)·V' = F − k·v²``

with ``V`` the speed of their common centre of mass and ``v`` the hull's. The crew's own centre of mass moves in the hull with ``w``,
towards the bow while the blades pull, towards the stern between two strokes, so that

``v = V − m_c/(m_c + m_b)·w``.

**The numbers.** ``k`` = 3.19 kg/m is Kleshnev's mean for five single sculls ("Propulsive efficiency of rowing", ISBS 1999, table 2);
14 kg the least a single scull may weigh (World Rowing); 84 kg the men scullers of his "Power in rowing" (2000), 83.7 kg; 34 strokes a
minute and 4.3 m/s a men's race of 2000 m (Leão and others, Sensors 25, 4696, 2025). The drive takes 40 % of the stroke (Labbé and
others, arXiv:1904.09338).

**The page's own choices**: the pull rises and falls as half a sine; the crew's centre of mass goes 0.5 m, about as far as the seat of
a sculler whom Loschner and Smith measured (from −0.06 to 0.45 m), and sets off and stops smoothly, as ``1 − cos``.

**The run** is the steady stroke, which ends as it began: how fast the boat goes on average is given, the pull follows from it. It is
found by turns, the drag from the hull's speed and the speed from the drag, until nothing changes any more.

**Left out:** the oars' weight and swing, waves and wind, the boat's bobbing, a drag that lags behind the speed, a deeper hull under a
heavier crew (``k`` stays), what the blades lose in the water, and what the sliding seat gives the legs.
"""

from __future__ import annotations

import math
from bisect import bisect_right
from dataclasses import astuple, dataclass
from itertools import accumulate, pairwise

#: The hull's drag over its speed squared, kg/m.
DRAG = 3.19
#: The share of the stroke in which the blades pull.
DRIVE_SHARE = 0.4
#: The steps in the drive and between two strokes.
DRIVE_STEPS = 200
GLIDE_STEPS = 300
#: The run is found when no speed changes by more than this, m/s, or after so many turns.
CLOSE_M_S = 1e-12
TURNS = 100
#: The race for which the cost is given, m.
RACE_M = 2000.0


def _within(name: str, v: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(v) and lowest <= v <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Setup:
    #: The crew's mass and the boat's, kg.
    crew_kg: float = 84.0
    hull_kg: float = 14.0
    #: How far the crew's centre of mass goes in the boat, m; naught: it sits still.
    travel_m: float = 0.5
    #: Strokes a minute.
    rate: float = 34.0
    #: The boat's mean speed, m/s.
    speed_m_s: float = 4.3

    def __post_init__(self) -> None:
        _within("crew_kg", self.crew_kg, 40, 120)
        _within("hull_kg", self.hull_kg, 10, 100)
        _within("travel_m", self.travel_m, 0, 0.7)
        _within("rate", self.rate, 16, 44)
        _within("speed_m_s", self.speed_m_s, 2.5, 6)


@dataclass(frozen=True)
class Moment:
    """The boat ``t_s`` after the blades went in."""

    t_s: float
    #: The speeds over the water: the hull's, the crew's, that of both together (their centre of mass), m/s.
    hull_m_s: float
    crew_m_s: float
    both_m_s: float
    #: How far the crew has come from the stern end of its way to the bow end, 0 to 1.
    reach: float
    #: How far the hull has come since the blades went in, m.
    way_m: float
    #: The blades' pull, N.
    pull_n: float


@dataclass(frozen=True)
class Run:
    #: One stroke, from blades in to blades in.
    moments: tuple[Moment, ...]
    #: When the blades come out, s.
    drive_s: float


def _slide(phase: float) -> tuple[float, float]:
    """The crew's smooth way from 0 to 1 while ``phase`` goes from 0 to 1, and its slope."""
    turn = 2 * math.pi * phase
    return phase - math.sin(turn) / (2 * math.pi), 1 - math.cos(turn)


def _sums(times: list[float], values: list[float]) -> list[float]:
    """The running integral of ``values`` over ``times``, by trapezes."""
    slabs = ((b - a) * (u + v) / 2 for (a, b), (u, v) in zip(pairwise(times), pairwise(values), strict=True))
    return list(accumulate(slabs, initial=0.0))


def run(s: Setup) -> Run:
    """The steady stroke of ``s``."""
    stroke = 60 / s.rate
    drive = DRIVE_SHARE * stroke
    glide = stroke - drive
    phases = [i / DRIVE_STEPS for i in range(DRIVE_STEPS)]
    back = [i / GLIDE_STEPS for i in range(GLIDE_STEPS + 1)]
    times = [drive * p for p in phases] + [drive + glide * p for p in back]
    reach = [_slide(p)[0] for p in phases] + [1 - _slide(p)[0] for p in back]
    inside = [s.travel_m / drive * _slide(p)[1] for p in phases] + [-s.travel_m / glide * _slide(p)[1] for p in back]
    # A pull of one newton second a stroke; how much it is follows from the drag.
    pull = [math.pi / (2 * drive) * math.sin(math.pi * p) for p in phases] + [0.0 for _ in back]
    pushed = _sums(times, pull)
    mass = s.crew_kg + s.hull_kg
    share = s.crew_kg / mass
    hull = [s.speed_m_s] * len(times)
    impulse = 0.0
    for _ in range(TURNS):
        braked = _sums(times, [DRAG * v * v for v in hull])
        impulse = braked[-1] / pushed[-1]
        rough = [(impulse * f - b) / mass - share * w for f, b, w in zip(pushed, braked, inside, strict=True)]
        lift = s.speed_m_s - _sums(times, rough)[-1] / stroke
        after = [v + lift for v in rough]
        change = max(abs(a - b) for a, b in zip(after, hull, strict=True))
        hull = after
        if change < CLOSE_M_S:
            break
    ways = _sums(times, hull)
    moments = tuple(
        Moment(t, v, v + w, v + share * w, r, x, impulse * f)
        for t, v, w, r, x, f in zip(times, hull, inside, reach, ways, pull, strict=True)
    )
    return Run(moments, drive)


def at(r: Run, t_s: float) -> Moment:
    """The moment ``t_s`` into the stroke, between two steps in proportion; before the start and after the end the nearest."""
    if not math.isfinite(t_s):
        raise ValueError("t_s must be a number")
    times = [m.t_s for m in r.moments]
    k = bisect_right(times, t_s)
    if k == 0 or k == len(times):
        return r.moments[0 if k == 0 else -1]
    a, b = r.moments[k - 1], r.moments[k]
    part = (t_s - a.t_s) / (b.t_s - a.t_s)
    return Moment(*(v + (w - v) * part for v, w in zip(astuple(a), astuple(b), strict=True)))


@dataclass(frozen=True)
class Figures:
    #: The hull's highest and lowest speed, m/s, and when, s after the blades went in.
    fastest_m_s: float
    fastest_s: float
    slowest_m_s: float
    slowest_s: float
    #: The same span for the crew, m/s.
    crew_fastest_m_s: float
    crew_slowest_m_s: float
    #: How far the hull's speed scatters about its mean (standard deviation), %.
    scatter_pct: float
    #: How much the crew's return at its quickest puts on the hull's speed over that of both together, m/s.
    surge_m_s: float
    #: What the water takes, W: at this speed, and at a speed held at the same mean.
    drag_w: float
    steady_w: float
    #: The share of the drag's power that the unevenness takes, %; the share of speed it costs at the same power, %.
    waste_pct: float
    loss_pct: float
    #: How much sooner a boat of even speed and the same power would end the race, s.
    race_s: float


def figures(s: Setup, r: Run) -> Figures:
    """The page's numbers of the run ``r`` of ``s``."""
    times = [m.t_s for m in r.moments]
    fastest = max(r.moments, key=lambda m: m.hull_m_s)
    slowest = min(r.moments, key=lambda m: m.hull_m_s)
    mean = s.speed_m_s
    variance = _sums(times, [(m.hull_m_s - mean) ** 2 for m in r.moments])[-1] / times[-1]
    drag = DRAG * _sums(times, [m.hull_m_s**3 for m in r.moments])[-1] / times[-1]
    steady = DRAG * mean**3
    even = math.cbrt(drag / DRAG)
    return Figures(
        fastest_m_s=fastest.hull_m_s,
        fastest_s=fastest.t_s,
        slowest_m_s=slowest.hull_m_s,
        slowest_s=slowest.t_s,
        crew_fastest_m_s=max(m.crew_m_s for m in r.moments),
        crew_slowest_m_s=min(m.crew_m_s for m in r.moments),
        scatter_pct=100 * math.sqrt(variance) / mean,
        surge_m_s=max(m.hull_m_s - m.both_m_s for m in r.moments),
        drag_w=drag,
        steady_w=steady,
        waste_pct=100 * (1 - steady / drag),
        loss_pct=100 * (1 - mean / even),
        race_s=RACE_M / mean - RACE_M / even,
    )
