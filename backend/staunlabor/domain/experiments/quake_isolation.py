"""The house on cushions (the page ``baseisolation``): one earthquake under two houses, one on its foundation, the
other on soft bearings, and what each feels of it.

**The houses.** The one on its foundation is one mass on a spring, ``x'' + 2ζω·x' + ω²·x = −a``, with ``a`` the ground's
acceleration and ``x`` the lean of its top. The one on bearings is J. M. Kelly's "simple linear two-degree-of-freedom
model with linear springs and linear viscous damping" ("Linear Theory of Base Isolation", Lecture 3 of the Department
of Energy's Short Course on Seismic Base Isolation, 1992, https://www.osti.gov/servlets/purl/769476): the same house on a
slab, the slab on bearings. With ``γ`` the house's share of the whole mass, ``x`` its lean and ``y`` the slab's way
over the ground, the house's own acceleration is ``A = −ω²x − 2ζωx'``, the bearings hold with ``B = ω_b²y + 2ζ_bω_by'``
for each kilogram of the whole, and the slab has ``S = −(B + γA)/(1 − γ)``, so that ``y'' = S − a`` and ``x'' = A − S``.

**The earthquake.** None that was: a hundred and twenty sine waves with drawn beats and phases, as strong as the
Kanai–Tajimi spectrum with Clough and Penzien's cut at its slow end has them (Chen, Sun and Li, *Emergency Management
Science and Technology* 2022, 2:11, https://doi.org/10.48130/EMST-2022-0011, equations 1 and 4), swelling, lasting and
dying away in a course that is this page's own, and set to the strength asked. Hard ground has 15.6 rad/s and 0.64
there (after Housner and Jennings), a beat of 0.4 s; Mexico City's lakebed, in English Wikipedia's "1985 Mexico City
earthquake", "one cycle every 2.5 seconds". The 0.64 is kept for every ground here.

**The steps.** Between two samples the ground's acceleration is a straight line, and for that the linear equations have an
exact answer: the exponential of the matrix with the line's two numbers added to it (:func:`_propagator`). One stepper
takes both houses, each oscillator of the spectrum, and the seismograph whose pendulum of ten seconds writes the
ground's way for the drawing.

Left out: everything not linear (lead cores, sliders, cracks), the ground's up and down and its tilting, turning
houses, higher ways of swaying, the wall round the house that a slab may hit.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

#: Standard gravity, m/s²; an acceleration is told as a share of it.
G0 = 9.80665
#: The damping of the house itself, the usual assumption, and its share of the mass, the slab having the rest.
HOUSE_DAMPING = 0.05
HOUSE_SHARE = 0.7
#: The ground: its damping, and how much slower than its own beat the cut at the slow end lies.
GROUND_DAMPING = 0.64
CUT = 0.1
#: The waves: how many, from and to which frequency, Hz.
WAVES = 120
SLOWEST_HZ = 0.1
FASTEST_HZ = 15.0
#: The record: a sample every so many seconds, for so long; when the shaking is full, when it wanes, and how fast, 1/s.
STEP_S = 0.01
LENGTH_S = 40.0
FULL_FROM_S = 4.0
FULL_TO_S = 14.0
WANING = 0.2
#: The seismograph that writes the ground's way: its pendulum's period, s, and its damping.
PENDULUM_S = 10.0
PENDULUM_DAMPING = 0.7
#: The spectrum: how many periods, from and to which, s.
PERIODS = 81
SHORTEST_S = 0.1
LONGEST_S = 5.0
#: The page's ends: which quake, its strength in g, the ground's beat, the house's and the bearings', s, their damping.
SEED = (1, 9999)
STRENGTH_G = (0.05, 0.6)
GROUND_S = (0.2, 3.0)
HOUSE_S = (0.2, 1.5)
BEARING_S = (1.5, 4.0)
BEARING_DAMPING = (0.02, 0.3)
#: The site's generator (mulberry32): its step.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    """One earthquake and one house: which quake, how strong, and the beats of the ground, the house, the bearings."""

    seed: int = 8
    strength_g: float = 0.3
    ground_s: float = 0.4
    house_s: float = 0.5
    bearing_s: float = 2.5
    bearing_damping: float = 0.15

    def __post_init__(self) -> None:
        if not (SEED[0] <= self.seed <= SEED[1] and self.seed == int(self.seed)):
            raise ValueError("a quake's number is whole, 1 to 9999")
        for value, (low, high), words in (
            (self.strength_g, STRENGTH_G, "the quake's strength is 0.05 to 0.6 g"),
            (self.ground_s, GROUND_S, "the ground's beat is 0.2 to 3 s"),
            (self.house_s, HOUSE_S, "the house's beat is 0.2 to 1.5 s"),
            (self.bearing_s, BEARING_S, "the bearings' beat is 1.5 to 4 s"),
            (self.bearing_damping, BEARING_DAMPING, "the bearings' damping is 0.02 to 0.3"),
        ):
            if not low <= value <= high:
                raise ValueError(words)


@dataclass(frozen=True)
class Course:
    """The whole quake, sample by sample: accelerations in g, ways in cm."""

    #: The ground's acceleration and way.
    ground_g: list[float]
    ground_cm: list[float]
    #: The house on its foundation: its top's acceleration and lean.
    fixed_g: list[float]
    fixed_cm: list[float]
    #: The house on bearings: its top's acceleration and lean, and the slab's way over the ground.
    isolated_g: list[float]
    isolated_cm: list[float]
    slab_cm: list[float]


@dataclass(frozen=True)
class QuakeFigures:
    """What the page's tiles say: the greatest of each course, and the two beats of the house on its bearings."""

    fixed_g: float
    isolated_g: float
    #: The house on bearings over the one on its foundation.
    ratio: float
    fixed_cm: float
    isolated_cm: float
    #: The room the slab needs on either side.
    room_cm: float
    slow_s: float
    fast_s: float


@dataclass(frozen=True)
class SpectrumPoint:
    """The most an oscillator of this period gets from the quake: acceleration in g, way over the ground in cm."""

    period_s: float
    accel_g: float
    way_cm: float


def _draws(seed: int, count: int) -> list[float]:
    """``count`` numbers from 0 to 1 by mulberry32, the site's generator."""
    state, out = seed, []
    for _ in range(count):
        state = (state + _STEP) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t ^= (t + ((t ^ (t >> 7)) * (t | 61))) & 0xFFFFFFFF
        out.append((t ^ (t >> 14)) / 4294967296)
    return out


def density(omega: float, ground_s: float) -> float:
    """How strong the ground's waves of angular frequency ``omega`` are, over the rock's: Kanai–Tajimi's spectrum with
    Clough and Penzien's cut."""

    def passed(own: float) -> tuple[float, float]:
        return (2 * GROUND_DAMPING * own * omega) ** 2, (own * own - omega * omega) ** 2

    own = 2 * math.pi / ground_s
    damp, apart = passed(own)
    slow_damp, slow_apart = passed(CUT * own)
    return (own**4 + damp) / (apart + damp) * omega**4 / (slow_apart + slow_damp)


def _swell(t: float) -> float:
    """The quake's course: growing with the square of the time, full for ten seconds, waning."""
    if t < FULL_FROM_S:
        return (t / FULL_FROM_S) ** 2
    return 1.0 if t <= FULL_TO_S else math.exp(-WANING * (t - FULL_TO_S))


def ground(setup: Setup) -> list[float]:
    """The ground's acceleration, m/s², a sample every :data:`STEP_S`."""
    draws = _draws(setup.seed, 2 * WAVES)
    spread = (FASTEST_HZ / SLOWEST_HZ) ** (1 / WAVES)
    waves = []
    for k in range(WAVES):
        low = SLOWEST_HZ * spread**k
        omega = 2 * math.pi * low * spread ** draws[2 * k]
        size = math.sqrt(density(omega, setup.ground_s) * low * (spread - 1))
        waves.append((size, omega, 2 * math.pi * draws[2 * k + 1]))
    record = []
    for i in range(round(LENGTH_S / STEP_S) + 1):
        t = i * STEP_S
        record.append(_swell(t) * sum(size * math.sin(omega * t + phase) for size, omega, phase in waves))
    scale = setup.strength_g * G0 / max(abs(a) for a in record)
    return [scale * a for a in record]


def _product(a: list[list[float]], b: list[list[float]]) -> list[list[float]]:
    return [[sum(row[k] * b[k][j] for k in range(len(b))) for j in range(len(b))] for row in a]


def _propagator(matrix: list[list[float]]) -> list[list[float]]:
    """One step's exact map: ``exp`` of the step times ``matrix`` with two rows and columns more, for the push (which
    acts against the last state) and its growth over the step. By halving, the series, and squaring back."""
    n = len(matrix)
    size = n + 2
    whole = [[*(STEP_S * v for v in row), 0.0, 0.0] for row in matrix] + [[0.0] * size, [0.0] * size]
    # The ground's acceleration pushes the last coordinate's speed.
    whole[n - 1][n] = -STEP_S
    whole[n][n + 1] = 1.0
    halvings = 0
    while max(sum(abs(v) for v in row) for row in whole) / 2**halvings > 0.25:
        halvings += 1
    small = [[v / 2**halvings for v in row] for row in whole]
    out = [[1.0 if i == j else 0.0 for j in range(size)] for i in range(size)]
    term = out
    for k in range(1, 13):
        term = [[v / k for v in row] for row in _product(term, small)]
        out = [[a + b for a, b in zip(r, s, strict=True)] for r, s in zip(out, term, strict=True)]
    for _ in range(halvings):
        out = _product(out, out)
    return out[:n]


def _states(matrix: list[list[float]], push: list[float]) -> list[list[float]]:
    """Every state from rest on under the ground's acceleration ``push``, a straight line between two samples."""
    step = _propagator(matrix)
    state = [0.0] * len(matrix)
    out = [state]
    for a, b in pairwise(push):
        now = [*state, a, b - a]
        state = [sum(c * v for c, v in zip(row, now, strict=True)) for row in step]
        out.append(state)
    return out


def _oscillator(period_s: float, damping: float) -> list[list[float]]:
    omega = 2 * math.pi / period_s
    return [[0.0, 1.0], [-omega * omega, -2 * damping * omega]]


def _isolated(setup: Setup) -> list[list[float]]:
    """The house on its slab on its bearings: lean and its speed, the slab's way and its speed."""
    house, bearing = 2 * math.pi / setup.house_s, 2 * math.pi / setup.bearing_s
    rest = 1 - HOUSE_SHARE
    #: The house's acceleration and the slab's (the ground's apart), by the four numbers of the state.
    top = [-house * house, -2 * HOUSE_DAMPING * house, 0.0, 0.0]
    hold = [0.0, 0.0, bearing * bearing, 2 * setup.bearing_damping * bearing]
    slab = [-(h + HOUSE_SHARE * a) / rest for h, a in zip(hold, top, strict=True)]
    return [[0.0, 1.0, 0.0, 0.0], [a - s for a, s in zip(top, slab, strict=True)], [0.0, 0.0, 0.0, 1.0], slab]


def course(setup: Setup) -> Course:
    """The quake under both houses."""
    push = ground(setup)
    house = 2 * math.pi / setup.house_s

    def felt(x: float, v: float) -> float:
        return (-house * house * x - 2 * HOUSE_DAMPING * house * v) / G0

    fixed = _states(_oscillator(setup.house_s, HOUSE_DAMPING), push)
    isolated = _states(_isolated(setup), push)
    pendulum = _states(_oscillator(PENDULUM_S, PENDULUM_DAMPING), push)
    return Course(
        ground_g=[a / G0 for a in push],
        ground_cm=[-100 * x for x, _ in pendulum],
        fixed_g=[felt(x, v) for x, v in fixed],
        fixed_cm=[100 * x for x, _ in fixed],
        isolated_g=[felt(s[0], s[1]) for s in isolated],
        isolated_cm=[100 * s[0] for s in isolated],
        slab_cm=[100 * s[2] for s in isolated],
    )


def figures(setup: Setup, run: Course) -> QuakeFigures:
    """The greatest of each course, and the isolated house's two beats: the roots of Kelly's equation 3.10."""

    def most(values: list[float]) -> float:
        return max(abs(v) for v in values)

    house, bearing = (2 * math.pi / setup.house_s) ** 2, (2 * math.pi / setup.bearing_s) ** 2
    rest, both = 1 - HOUSE_SHARE, house + bearing
    root = math.sqrt(both * both - 4 * rest * house * bearing)
    fixed_g, isolated_g = most(run.fixed_g), most(run.isolated_g)
    return QuakeFigures(
        fixed_g=fixed_g,
        isolated_g=isolated_g,
        ratio=isolated_g / fixed_g,
        fixed_cm=most(run.fixed_cm),
        isolated_cm=most(run.isolated_cm),
        room_cm=most(run.slab_cm),
        slow_s=2 * math.pi / math.sqrt((both - root) / (2 * rest)),
        fast_s=2 * math.pi / math.sqrt((both + root) / (2 * rest)),
    )


def spectrum(ground_g: list[float], damping: float) -> list[SpectrumPoint]:
    """The quake's response spectrum: the most that simple oscillators of every period get from it."""
    push = [G0 * a for a in ground_g]
    out = []
    for i in range(PERIODS):
        period = SHORTEST_S * (LONGEST_S / SHORTEST_S) ** (i / (PERIODS - 1))
        omega = 2 * math.pi / period
        accel = way = 0.0
        for x, v in _states(_oscillator(period, damping), push):
            way = max(way, abs(x))
            accel = max(accel, abs(omega * omega * x + 2 * damping * omega * v))
        out.append(SpectrumPoint(period, accel / G0, 100 * way))
    return out
