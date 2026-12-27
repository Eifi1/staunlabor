"""The butterfly's wing (the page ``butterflyeffect``): two weathers of Lorenz's toy air whose starts differ by 0.1, 0.01, … or
0.000000000001, the time until nothing about them is alike, and what stays alike all the same.

**The air** (:func:`_step`). E. N. Lorenz, "Deterministic Nonperiodic Flow", *J. Atmos. Sci.* 20, 130 (1963), eqs. 25 to 27: a layer
of fluid heated from below, cut down to three numbers,

    x' = σ·(y − x),   y' = x·(r − z) − y,   z' = x·y − b·z,

``x`` how strongly it turns over (the sign says which way round), ``y`` the difference of temperature between the rising and the
sinking side, ``z`` how far the layers are from an even fall of temperature. As in the paper ``σ = 10``, ``b = 8/3``, steps of 0.01;
``r``, the heating, is Lorenz's 28 for the restless air and this page's own 13 for the calm one. Time has no unit: one round about
a wing takes some 0.7 of it.

**Two starts** (:func:`pair`). A twin starts ``10⁻ⁿ`` beside the first in ``x``. The two count as parted once they are
:data:`APART` from each other, this page's choice: less than half the 24 between the middles of the wings.

**What a digit buys** (:func:`precision`). The gap grows like ``e^{λt}`` with ``λ`` near 0.906 (:func:`growth_rate`, Benettin's way),
so each further digit of the start puts the parting off by the same time, ``ln 10/λ``.

**What stays** (:func:`climate`). Over a long time both weathers turn over as often and spend their time at the same strengths:
Lorenz's own point in 1972, that small disturbances "neither increase nor decrease the frequency" of weather events but "modify the
sequences in which they occur".

**What it leaves out.** Nearly all of the atmosphere: three numbers have no places, no fine eddies whose errors grow within hours and
spread to the large ones, which is why in the real air a digit more does not buy the same time each time. The step's own error grows
as any other does, so a long path is not *the* solution of the equations; the two are compared with each other, by one rule.

The step is written out rather than ``numerics.rk4`` for its cost (three numbers, a cheap right-hand side, over a million steps).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache
from typing import Literal, get_args

Air = Literal["calm", "wild"]
AIRS: tuple[Air, ...] = get_args(Air)
#: ``σ`` and ``b``, and the heating ``r`` of the two airs.
SIGMA = 10.0
B = 8 / 3
HEATS: dict[Air, float] = {"calm": 13.0, "wild": 28.0}
#: The step, and how many go into a unit of time.
STEP = 0.01
STEPS = 100
#: How long the page follows the two, units of time.
DURATION = 50
#: So far from each other the two have parted.
APART = 10.0
#: In which digit after the point the starts differ, and the numbered weathers; number 0 is the start of Lorenz's paper.
DIGITS = (1, 12)
WEATHERS = (0, 99)
#: Weather ``k`` is Lorenz's path after so long, and so much later for each number.
LEAD = 20
LATER = 3
#: The weather the page starts with, which the long run follows too, and its twin's digit.
START_WEATHER = 5
START_DIGIT = 3
#: How many weathers the parting time is averaged over.
MANY = 25
#: The long runs, units of time, and the twin's distance for the growth.
GROWTH_UNITS = 2000
CLIMATE_UNITS = 1000
TWIN = 1e-8
#: The histogram of ``x``: from minus to plus :data:`REACH`, in bins so wide.
REACH = 20
BIN = 2

State = tuple[float, float, float]


@dataclass(frozen=True)
class Setup:
    air: Air = "wild"
    #: The starts differ by one in this digit after the point.
    digit: int = START_DIGIT
    weather: int = START_WEATHER
    #: The moment looked at, units of time.
    t: float = 0.0

    def __post_init__(self) -> None:
        if self.air not in AIRS:
            raise ValueError(f"the air is one of {', '.join(AIRS)}")
        for name, value, (low, high) in (
            ("digit", self.digit, DIGITS),
            ("weather", self.weather, WEATHERS),
            ("t", self.t, (0, DURATION)),
        ):
            if not low <= value <= high:
                raise ValueError(f"{name} must be {low} to {high}")
        if self.digit != int(self.digit) or self.weather != int(self.weather):
            raise ValueError("digit and weather are whole numbers")


def _step(s: State, r: float) -> State:
    """A hundredth on, by Runge and Kutta's fourth-order rule."""
    x, y, z = s
    h = STEP / 2
    a1, b1, c1 = SIGMA * (y - x), x * (r - z) - y, x * y - B * z
    u, v, w = x + h * a1, y + h * b1, z + h * c1
    a2, b2, c2 = SIGMA * (v - u), u * (r - w) - v, u * v - B * w
    u, v, w = x + h * a2, y + h * b2, z + h * c2
    a3, b3, c3 = SIGMA * (v - u), u * (r - w) - v, u * v - B * w
    u, v, w = x + STEP * a3, y + STEP * b3, z + STEP * c3
    a4, b4, c4 = SIGMA * (v - u), u * (r - w) - v, u * v - B * w
    k = STEP / 6
    return (
        x + k * (a1 + 2 * a2 + 2 * a3 + a4),
        y + k * (b1 + 2 * b2 + 2 * b3 + b4),
        z + k * (c1 + 2 * c2 + 2 * c3 + c4),
    )


def _start(weather: int) -> State:
    """The weather's first moment: Lorenz's own, or his path some time later, when it is on the wings."""
    s: State = (0.0, 1.0, 0.0)
    for _ in range((LEAD + LATER * weather) * STEPS if weather else 0):
        s = _step(s, HEATS["wild"])
    return s


def _beside(s: State, digit: int) -> State:
    """The twin's start. The power as a product and one division: the same to the last bit in a browser."""
    ten = 1.0
    for _ in range(digit):
        ten *= 10
    return (s[0] + 1 / ten, s[1], s[2])


def _gap(a: State, b: State) -> float:
    u, v, w = a[0] - b[0], a[1] - b[1], a[2] - b[2]
    return math.sqrt(u * u + v * v + w * w)


@dataclass(frozen=True)
class Pair:
    """Both paths, a state every step."""

    first: tuple[State, ...]
    twin: tuple[State, ...]
    #: When they were first :data:`APART` from each other, units of time; none if they never were.
    parted: float | None


def pair(setup: Setup) -> Pair:
    """The weather and its twin, from the start to the end."""
    r = HEATS[setup.air]
    a = _start(setup.weather)
    b = _beside(a, setup.digit)
    first, twin = [a], [b]
    parted = None
    for i in range(1, DURATION * STEPS + 1):
        a, b = _step(a, r), _step(b, r)
        first.append(a)
        twin.append(b)
        if parted is None and _gap(a, b) >= APART:
            parted = i / STEPS
    return Pair(tuple(first), tuple(twin), parted)


def _reversals(path: tuple[State, ...], upto: int) -> int:
    """How often the air has turned round to the other way."""
    return sum(path[i][0] * path[i - 1][0] < 0 for i in range(1, upto + 1))


@dataclass(frozen=True)
class WingFigures:
    """The page's numbers at one moment."""

    #: The first weather's turning over and layering, and the twin's turning over.
    x: float
    z: float
    twin_x: float
    #: How far the two are from each other.
    gap: float
    parted: float | None
    #: How often each has turned round so far.
    reversals: int
    twin_reversals: int
    #: The heating, and from which one on steady turning is unstable.
    heat: float
    limit_heat: float
    #: Steady turning, either way round: the middles of the wings, plus or minus so much ``x``, at a height of ``heat − 1``.
    middle: float


def figures(setup: Setup, seen: Pair) -> WingFigures:
    """The numbers of ``seen``, the run of ``setup``, at its moment (to a step)."""
    # Rounded half up, as a browser rounds.
    at = math.floor(setup.t * STEPS + 0.5)
    first, twin = seen.first[at], seen.twin[at]
    return WingFigures(
        x=first[0],
        z=first[2],
        twin_x=twin[0],
        gap=_gap(first, twin),
        parted=seen.parted,
        reversals=_reversals(seen.first, at),
        twin_reversals=_reversals(seen.twin, at),
        heat=HEATS[setup.air],
        limit_heat=SIGMA * (SIGMA + B + 3) / (SIGMA - B - 1),
        middle=math.sqrt(B * (HEATS[setup.air] - 1)),
    )


@lru_cache(maxsize=1)
def growth_rate() -> float:
    """``λ``, how fast a small gap grows in the restless air, per unit of time: a twin kept :data:`TWIN` away, its growth added up
    in logarithms (Benettin's way)."""
    r = HEATS["wild"]
    a = _start(START_WEATHER)
    b = (a[0] + TWIN, a[1], a[2])
    grown = 0.0
    for _ in range(GROWTH_UNITS * STEPS):
        a, b = _step(a, r), _step(b, r)
        gap = _gap(a, b)
        grown += math.log(gap / TWIN)
        k = TWIN / gap
        b = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k)
    return grown / GROWTH_UNITS


@dataclass(frozen=True)
class Precision:
    """Starts that differ in one digit: when they part, over :data:`MANY` weathers, units of time."""

    digit: int
    mean: float
    least: float
    most: float


@lru_cache(maxsize=1)
def precision() -> tuple[Precision, ...]:
    """The parting time in the restless air for every digit."""
    r = HEATS["wild"]
    digits = range(DIGITS[0], DIGITS[1] + 1)
    times: list[list[float]] = [[] for _ in digits]
    for weather in range(1, MANY + 1):
        a = _start(weather)
        path = [a]
        for _ in range(DURATION * STEPS):
            a = _step(a, r)
            path.append(a)
        for kept, digit in zip(times, digits, strict=True):
            b, i = _beside(path[0], digit), 0
            while i < DURATION * STEPS and _gap(path[i], b) < APART:
                b = _step(b, r)
                i += 1
            kept.append(i / STEPS)
    return tuple(
        Precision(digit, sum(kept) / MANY, min(kept), max(kept)) for digit, kept in zip(digits, times, strict=True)
    )


@dataclass(frozen=True)
class Climate:
    """One weather over a long time."""

    #: The share of its time in each bin of ``x``, from the left, per cent.
    shares: tuple[float, ...]
    #: How often it turned round, and the share of its time turning one way (``x`` above naught), per cent.
    reversals: int
    right_percent: float


@lru_cache(maxsize=1)
def climate() -> tuple[Climate, Climate]:
    """The page's first weather and its twin, each over :data:`CLIMATE_UNITS`."""
    r = HEATS["wild"]
    start = _start(START_WEATHER)

    def long(s: State) -> Climate:
        count = [0] * (2 * REACH // BIN)
        turned = right = 0
        for _ in range(CLIMATE_UNITS * STEPS):
            was = s[0]
            s = _step(s, r)
            turned += s[0] * was < 0
            right += s[0] > 0
            # What little lies beyond the reach goes into the last bin.
            count[min(len(count) - 1, max(0, math.floor((s[0] + REACH) / BIN)))] += 1
        total = CLIMATE_UNITS * STEPS
        return Climate(tuple(100 * n / total for n in count), turned, 100 * right / total)

    return long(start), long(_beside(start, START_DIGIT))
