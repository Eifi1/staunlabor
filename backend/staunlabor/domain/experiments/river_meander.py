"""Why a river winds (the page ``meander``): a kinematic model of a river's
plan, its centre line moved sideways by its own bends.

**The exhibit.** A small bend in an almost straight river grows, moves
downstream, calls up the next one, and in the end the loops close and cut
themselves off. The model is the one Howard and Knutson simulated ("Sufficient
conditions for river meandering: a simulation approach", Water Resources
Research 20, 1984, 1659-1667; only its abstract was read), in the form Zoltan
Sylvester's open program ``meanderpy`` gives it, whose source was read:

* the *nominal* rate of the bank is proportional to the curvature,
  ``R0 = k·W·C`` (:data:`ERODE_M_YR` ``k``, the width ``W``);
* the *actual* rate is a weighted sum of the local rate and those upstream,
  ``R1 = -R0 + 2.5·(R0 averaged upstream with e^(-ξ/ℓ))``, the memory
  ``ℓ = D/(2·C_f)`` from the depth ``D`` and the friction factor ``C_f``;
* it is slowed by ``S^(-2/3)`` as the sinuosity ``S`` grows;
* where two reaches come nearer than two widths, the loop between them is cut
  off.

**The insight.** For a slight bend of wavelength ``λ = 2π/q`` these rules can
be solved (derived here, no source read states it): it grows as ``e^(σt)``,
``σ = k·W·q²·(2.5/(1 + q²ℓ²) - 1)``. Bends closer than ``2πℓ/√1.5`` fade,
wider ones grow, and those of ``2πℓ/√(√2.5 - 1) = 8.24·ℓ`` grow fastest: 2248 m
for the page's river, 11.2 of its widths.

**What it leaves out.** The water itself (no flow is computed, the rule stands
for it), floods, unlike banks, a valley's edge, islands, the silting up of the
cut-off arms, and the short cuts a flood makes across a wide loop. Howard and
Knutson let the nominal rate fall again in bends tighter than three widths;
Sylvester and others (Geology 47, 2019) find the highest rates in the tightest
bends, and the model follows them. The river's piece is closed to a ring: what
leaves it downstream comes in again upstream.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

__all__ = [
    "Figures",
    "River",
    "Setup",
    "figures",
    "growth_curve",
    "run",
    "start",
]

#: How the river begins: one small bend, slightly crooked all along, or even bends.
STARTS = ("one", "crooked", "even")
#: meanderpy's example river: "kl = 60.0/(365*24*60*60.0)", the rate constant, m a year.
ERODE_M_YR = 60.0
#: The weights of the bend here and of the bends upstream (meanderpy's ``omega`` and ``gamma``).
HERE = -1.0
UPSTREAM = 2.5
#: ``C_f``: the bed's friction factor (meanderpy's example: "Cfs = 0.011").
FRICTION = 0.011
#: Two reaches nearer than this many widths, centre line to centre line, join (``crdist = 2 * W``).
NECK_WIDTHS = 2.0
#: The piece of the valley that is computed, m, closed to a ring.
VALLEY_M = 12_000.0
#: The points' spacing along the river, m (meanderpy's ``deltas``), and the step, years.
SPACING_M = 50.0
STEP_YR = 0.04
#: The page's river runs this long, years: nine loops cut off, and a belt of 31 widths where real ones have 15 to 18.
MOST_YR = 300.0
#: After this many steps the necks are looked at and the points spread evenly again.
TIDY_STEPS = 5
#: Two points this many neck widths apart along the river may meet; nearer ones are one bend.
LOOP_NECKS = 3.0
#: From this sinuosity on a river is called meandering (Leopold and Wolman's limit, as Wikipedia has it).
MEANDERING = 1.5
#: The small bend's half length, m.
BEND_M = 600.0
#: The crooked river's even waves: the fewest and the most along the valley.
CROOKED_WAVES = (3, 24)

NARROWEST_M, WIDEST_M = 100.0, 300.0
SHALLOWEST_M, DEEPEST_M = 5.0, 10.0
SMALLEST_M, LARGEST_M = 5.0, 400.0
FEWEST_BENDS, MOST_BENDS = 3, 15


@dataclass(frozen=True)
class Setup:
    #: One small bend, slightly crooked, or even bends.
    start: str = "one"
    #: How far the river first strays from the straight line, m.
    size_m: float = 100.0
    #: The even bends along the valley, for the start of that name.
    bends: int = 5
    width_m: float = 200.0
    depth_m: float = 6.0

    def __post_init__(self) -> None:
        if self.start not in STARTS:
            raise ValueError("the river starts with one bend, crooked or in even bends")
        if not SMALLEST_M <= self.size_m <= LARGEST_M:
            raise ValueError("the first bend is 5 to 400 m high")
        if self.bends != int(self.bends) or not FEWEST_BENDS <= self.bends <= MOST_BENDS:
            raise ValueError("there are 3 to 15 even bends")
        if not NARROWEST_M <= self.width_m <= WIDEST_M:
            raise ValueError("the river is 100 to 300 m wide")
        if not SHALLOWEST_M <= self.depth_m <= DEEPEST_M:
            raise ValueError("the river is 5 to 10 m deep")


@dataclass(frozen=True)
class River:
    #: The centre line's points, downstream; after the last comes the first, one valley further on.
    x: tuple[float, ...]
    y: tuple[float, ...]
    steps: int = 0
    #: The loops cut off so far, each its points and the step it was cut at.
    cut: tuple[tuple[tuple[float, ...], tuple[float, ...], int], ...] = ()


def memory_m(setup: Setup) -> float:
    """``ℓ = D/(2·C_f)``: how far down the river a bend is still felt, to 1/e."""
    return setup.depth_m / (2 * FRICTION)


def _fastest_m(setup: Setup) -> float:
    """``2πℓ/√(√Γ - 1)``: the bends that grow fastest, one left and one right, m."""
    return 2 * math.pi * memory_m(setup) / math.sqrt(math.sqrt(UPSTREAM) - 1)


def _shortest_m(setup: Setup) -> float:
    """``2πℓ/√(Γ - 1)``: closer bends than these fade."""
    return 2 * math.pi * memory_m(setup) / math.sqrt(UPSTREAM + HERE)


def _growth(setup: Setup, wave_m: float) -> float:
    """``σ``: how fast slight bends of this wavelength grow, a year."""
    q = 2 * math.pi / wave_m
    felt = UPSTREAM / (1 + (q * memory_m(setup)) ** 2)
    return ERODE_M_YR * setup.width_m * q * q * (felt + HERE)


def _percent(setup: Setup, wave_m: float) -> float:
    """The same from one year to the next, per cent: ``e^σ - 1``."""
    return 100 * (math.exp(_growth(setup, wave_m)) - 1)


def _drift(setup: Setup, wave_m: float) -> float:
    """How fast slight bends of this wavelength move down the valley, m a year."""
    ql = 2 * math.pi / wave_m * memory_m(setup)
    return ERODE_M_YR * setup.width_m * UPSTREAM * ql * ql / (1 + ql * ql) / memory_m(setup)


def growth_curve(setup: Setup, waves_m: tuple[float, ...]) -> tuple[float, ...]:
    """The growth of slight bends, in per cent a year, for each wavelength: the page's chart."""
    return tuple(_percent(setup, wave) for wave in waves_m)


def _first_line(setup: Setup, x: float) -> float:
    """The river's first line over the valley, m aside of straight."""
    turn = 2 * math.pi * x / VALLEY_M
    if setup.start == "even":
        return setup.size_m * math.sin(setup.bends * turn)
    if setup.start == "one":
        u = (x - VALLEY_M / 4) / BEND_M
        return setup.size_m * (1 - u * u) ** 3 if abs(u) < 1 else 0.0
    first, last = CROOKED_WAVES
    # Phases that never repeat, the same for every visitor; together the waves stray by about their size.
    waves = (math.sin(n * turn + 2.4 * n * n) for n in range(first, last + 1))
    return setup.size_m * sum(waves) / math.sqrt((last - first + 1) / 2) / 2


def start(setup: Setup) -> River:
    """The river before the first year."""
    n = round(VALLEY_M / SPACING_M)
    x = tuple(k * VALLEY_M / n for k in range(n))
    return _spread(River(x, tuple(_first_line(setup, at) for at in x)))


def _gaps(x: tuple[float, ...], y: tuple[float, ...]) -> list[float]:
    """From each point to the one before it, m; the first one's is one valley back."""
    out = []
    px, py = x[-1] - VALLEY_M, y[-1]
    for at, aside in zip(x, y, strict=True):
        out.append(math.sqrt((at - px) ** 2 + (aside - py) ** 2))
        px, py = at, aside
    return out


def _spread(river: River) -> River:
    """The points spread evenly along the river again, on a smooth line through the old ones."""
    x, y = river.x, river.y
    n = len(x)
    gaps = _gaps(x, y)
    after = [gaps[(i + 1) % n] for i in range(n)]
    tx, ty = [], []
    for i in range(n):
        a, b = gaps[i], after[i]
        bx = x[i] - (x[i - 1] if i else x[-1] - VALLEY_M)
        fx = (x[i + 1] if i < n - 1 else x[0] + VALLEY_M) - x[i]
        by, fy = y[i] - y[i - 1], y[(i + 1) % n] - y[i]
        # The slope at the point of the parabola through it and its neighbours.
        tx.append((bx / a * b + fx / b * a) / (a + b))
        ty.append((by / a * b + fy / b * a) / (a + b))
    total = sum(gaps)
    count = round(total / SPACING_M)
    out_x, out_y = [], []
    i, passed = 0, 0.0
    for k in range(count):
        at = k * total / count
        while i < n - 1 and passed + after[i] <= at:
            passed += after[i]
            i += 1
        h = after[i]
        u = (at - passed) / h
        j = (i + 1) % n
        end_x = x[j] if j else x[0] + VALLEY_M
        # Hermite's cubic between the two points and their slopes.
        p, q = (1 + 2 * u) * (1 - u) ** 2, u * u * (3 - 2 * u)
        r, s = u * (1 - u) ** 2 * h, u * u * (u - 1) * h
        out_x.append(p * x[i] + q * end_x + r * tx[i] + s * tx[j])
        out_y.append(p * y[i] + q * y[j] + r * ty[i] + s * ty[j])
    return River(tuple(out_x), tuple(out_y), river.steps, river.cut)


def _bends(river: River, gaps: list[float]) -> tuple[list[float], list[float], list[float]]:
    """The curvature at each point, 1/m, left bends positive, and the direction downstream there."""
    x, y = river.x, river.y
    n = len(x)
    curve, dx, dy = [], [], []
    for i in range(n):
        ax = x[i] - (x[i - 1] if i else x[-1] - VALLEY_M)
        bx = (x[i + 1] if i < n - 1 else x[0] + VALLEY_M) - x[i]
        ay, by = y[i] - y[i - 1], y[(i + 1) % n] - y[i]
        cx, cy = ax + bx, ay + by
        chord = math.sqrt(cx * cx + cy * cy)
        # One over the radius of the circle through three points.
        curve.append(2 * (ax * by - ay * bx) / (gaps[i] * gaps[(i + 1) % n] * chord))
        dx.append(cx / chord)
        dy.append(cy / chord)
    return curve, dx, dy


def _felt(curve: list[float], gaps: list[float], memory: float) -> list[float]:
    """The curvature averaged upstream with ``e^(-ξ/ℓ)``, all round the ring."""
    keep = [math.exp(-gap / memory) for gap in gaps]
    value, whole = 0.0, 1.0
    for i, k in enumerate(keep):
        value = k * value + (1 - k) * (curve[i] + curve[i - 1]) / 2
        whole *= k
    # What one trip round leaves is what the next one starts with.
    value /= 1 - whole
    out = []
    for i, k in enumerate(keep):
        value = k * value + (1 - k) * (curve[i] + curve[i - 1]) / 2
        out.append(value)
    return out


def _neck(river: River, width: float, longest: float) -> tuple[int, int] | None:
    """The first two points, as their numbers down the river, whose reaches have come within two widths."""
    n = len(river.x)
    x = river.x + tuple(at + VALLEY_M for at in river.x)
    y = river.y + river.y
    near = NECK_WIDTHS * width
    apart = math.ceil(LOOP_NECKS * near / SPACING_M)
    for i in range(n):
        j = i + apart
        while j < i + n - apart:
            gap = math.sqrt((x[j] - x[i]) ** 2 + (y[j] - y[i]) ** 2)
            if gap < near:
                return i, j
            # No point nearer along the river than what is missing can be the one.
            j += max(1, math.floor((gap - near) / longest))
    return None


def _cut(river: River, i: int, j: int) -> River:
    """The loop from ``i`` to ``j`` left behind, the river straight across its neck."""
    n = len(river.x)
    x = river.x + tuple(at + VALLEY_M for at in river.x)
    y = river.y + river.y
    back = VALLEY_M if j >= n else 0.0
    loop = (x[i : j + 1], y[i : j + 1], river.steps)
    return River(tuple(at - back for at in x[j : i + n + 1]), y[j : i + n + 1], river.steps, (*river.cut, loop))


def _tidy(setup: Setup, river: River) -> River:
    """Every loop whose neck has closed cut off, and the points spread again."""
    neck = _neck(river, setup.width_m, max(_gaps(river.x, river.y)))
    while neck:
        river = _spread(_cut(river, *neck))
        neck = _neck(river, setup.width_m, max(_gaps(river.x, river.y)))
    return _spread(river)


def _step(setup: Setup, river: River) -> River:
    """One step on: every point aside by its own bend and those upstream."""
    gaps = _gaps(river.x, river.y)
    curve, dx, dy = _bends(river, gaps)
    felt = _felt(curve, gaps, memory_m(setup))
    slower = (sum(gaps) / VALLEY_M) ** (-2 / 3)
    reach = ERODE_M_YR * setup.width_m * slower * STEP_YR
    x, y = [], []
    for i, here in enumerate(curve):
        # To the right of a left bend: its outer bank.
        aside = reach * (HERE * here + UPSTREAM * felt[i])
        x.append(river.x[i] + aside * dy[i])
        y.append(river.y[i] - aside * dx[i])
    moved = River(tuple(x), tuple(y), river.steps + 1, river.cut)
    return moved if moved.steps % TIDY_STEPS else _tidy(setup, moved)


def run(setup: Setup, river: River, steps: int) -> River:
    """``steps`` steps on."""
    if steps != int(steps) or not 0 <= steps <= MOST_YR / STEP_YR:
        raise ValueError("the river runs a whole number of steps, 300 years at the most")
    for _ in range(int(steps)):
        river = _step(setup, river)
    return river


@dataclass(frozen=True)
class Figures:
    years: float
    #: The river's length over the valley's.
    sinuosity: float
    length_km: float
    #: From the farthest right to the farthest left of its line, m.
    belt_m: float
    cut_offs: int
    #: ℓ: how far downstream a bend is felt, m.
    memory_m: float
    #: The bends that grow fastest, m and in widths, and how fast, per cent a year.
    fastest_m: float
    fastest_widths: float
    growth_percent: float
    #: Bends closer than this fade, m.
    shortest_m: float
    #: How fast the fastest growing bends move down the valley, m a year.
    drift_m_yr: float
    #: The even bends' wavelength, m, and how fast they grow while slight, per cent a year; none for the other starts.
    even_m: float | None
    even_percent: float | None


def figures(setup: Setup, river: River) -> Figures:
    """The page's numbers for the river as it lies."""
    length = sum(_gaps(river.x, river.y))
    fastest = _fastest_m(setup)
    even = VALLEY_M / setup.bends if setup.start == "even" else None
    return Figures(
        years=river.steps * STEP_YR,
        sinuosity=length / VALLEY_M,
        length_km=length / 1000,
        belt_m=max(river.y) - min(river.y),
        cut_offs=len(river.cut),
        memory_m=memory_m(setup),
        fastest_m=fastest,
        fastest_widths=fastest / setup.width_m,
        growth_percent=_percent(setup, fastest),
        shortest_m=_shortest_m(setup),
        drift_m_yr=_drift(setup, fastest),
        even_m=even,
        even_percent=None if even is None else _percent(setup, even),
    )
