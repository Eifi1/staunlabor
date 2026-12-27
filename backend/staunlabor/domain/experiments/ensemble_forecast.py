"""Fifty weathers for tomorrow: a toy atmosphere forecast fifty times over from starts that
hardly differ (the page ``forecast``).

A weather service never knows the weather's present state exactly. The European Centre
therefore computes its forecast 51 times, 50 of them "with slight perturbations of initial
conditions and of the models" (ECMWF, "Fact Sheet: Ensemble weather forecasting", 2020), and
reads a probability off how many of them agree.

**The atmosphere** (:func:`_step`). E. N. Lorenz and K. A. Emanuel, "Optimal Sites for
Supplementary Weather Observations: Simulation with a Small Model", *J. Atmos. Sci.* 55, 399
(1998), eq. 1: 40 places round a circle of latitude, each with one number of the weather,

    dX_j/dt = (X_{j+1} − X_{j−2})·X_{j−1} − X_j + F,

the neighbours' winds carrying it on, a loss, and a drive ``F``. A unit of time is taken as five
days, a step of their Runge–Kutta scheme as six hours. With ``F = 8`` an error doubles in 2.1
days, the paper says; below ``F = 4`` the weather is a regular wave and no error grows.

**The forecast** (:func:`ensemble`). Nature is one run of the model. What is measured of it is
nature plus an error at every place, normally distributed; the fifty runs start from the
measurement plus an error of the same size each. So seen from the measurement, nature is
one run among the others. The error's size is given in per cent of the usual spread, the
standard deviation of the weather over a long time (:func:`climate`). At one place "rain" is a
number above :data:`RAIN`, a mark of this page's own choice, which makes it wet a third of
the time.

**How far one sees** (:func:`figures`): until the fifty runs, over all 40 places, spread half as
wide as the weather usually does. Half is this page's choice.

**Over many starts**, for the text: how the spread grows from four errors, each half the one before
(:func:`growth`), and how often it rained after a forecast of so many per cent (:func:`told`).

**What it leaves out.** Everything of the real atmosphere but the one thing, that it is chaotic:
height, latitude, seasons, land and sea, storms small enough to grow within hours; and the
model's own errors, since here nature obeys the forecaster's equations exactly.

Sums that feed the run are added one after the other, never by ``sum()``: Python's rounds
otherwise than a browser's loop, and this model doubles the last bit's difference too.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from functools import lru_cache

SITES = 40
MEMBERS = 50
#: A step of the model's time and what it stands for: 0.05 units, six hours, a unit being five days.
STEP = 0.05
UNIT_DAYS = 5
STEPS_A_DAY = 4
#: How far ahead the page looks.
DAYS = 15
#: Steps let go before nature's weather counts: 90 days, as in the paper.
SPIN = 360
#: From here on it "rains" at the place: this page's choice.
RAIN = 4.0
#: The share of the usual spread up to which a forecast is said to see.
HALF = 0.5
#: The long run the usual weather is taken from, in steps (1000 days), its own start, and the twin's distance.
LONG = 4000
LONG_SEED = 1
TWIN = 1e-6
#: An error that grows by less than this factor's logarithm in a unit is said not to double.
SLOW = 0.05
#: Over many starts: the drive and the errors, per cent; how many starts and runs each; the steps between two starts.
MANY_DRIVE = 8.0
MANY_ERRORS = (20.0, 10.0, 5.0, 2.5)
MANY_STARTS = 24
MANY_MEMBERS = 8
APART = 40
#: The day ahead whose forecasts are held against what came, at which error, and over how many starts.
TOLD_DAY = 5
TOLD_ERROR = 10.0
TOLD_STARTS = 60
#: The bounds of an outlook.
ERRORS = (1.0, 30.0)
DRIVES = (3.0, 10.0)
SEEDS = (1, 999)

State = list[float]


@dataclass(frozen=True)
class Outlook:
    #: The error of the start, per cent of the usual spread.
    error: float = 10.0
    #: ``F``: what drives the weather.
    drive: float = 8.0
    #: Which day's weather is forecast.
    seed: int = 124

    def __post_init__(self) -> None:
        def within(value: float, ends: tuple[float, float], what: str) -> None:
            if not ends[0] <= value <= ends[1]:
                raise ValueError(f"{what} is {ends[0]:g} to {ends[1]:g}")

        within(self.error, ERRORS, "the start's error, per cent,")
        within(self.drive, DRIVES, "the drive")
        within(self.seed, SEEDS, "the weather's number")


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32, the site's generator: numbers from 0 to 1, the same in the browser."""
    state = seed & 0xFFFFFFFF

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        x = state
        x = ((x ^ (x >> 15)) * (x | 1)) & 0xFFFFFFFF
        x ^= (x + (((x ^ (x >> 7)) * (x | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return ((x ^ (x >> 14)) & 0xFFFFFFFF) / 2**32

    return draw


def _blurred(x: State, size: float, draw: Callable[[], float]) -> State:
    """``x`` with an error of the spread ``size`` at every place: a bell curve, twelve even draws added up."""
    return [v + size * (sum(draw() for _ in range(12)) - 6) for v in x]


def _rate(x: State, drive: float) -> State:
    """``dX/dt``; an index below naught counts from the circle's end, as Python's does."""
    return [(x[j + 1 - SITES] - x[j - 2]) * x[j - 1] - x[j] + drive for j in range(SITES)]


def _step(x: State, drive: float) -> State:
    """Six hours on, by Runge and Kutta's fourth-order rule."""
    a = _rate(x, drive)
    b = _rate([v + STEP / 2 * r for v, r in zip(x, a, strict=True)], drive)
    c = _rate([v + STEP / 2 * r for v, r in zip(x, b, strict=True)], drive)
    d = _rate([v + STEP * r for v, r in zip(x, c, strict=True)], drive)
    return [v + STEP / 6 * (p + 2 * q + 2 * r + s) for v, p, q, r, s in zip(x, a, b, c, d, strict=True)]


def _settled(drive: float, draw: Callable[[], float]) -> State:
    """A weather of the model's own: from a start at random, 90 days on."""
    x = [drive + draw() for _ in range(SITES)]
    for _ in range(SPIN):
        x = _step(x, drive)
    return x


@dataclass(frozen=True)
class Climate:
    """The usual weather under one drive, over 1000 days and all places."""

    mean: float
    #: The usual spread ``σ``, the standard deviation.
    spread: float
    #: How long a small error takes to double, on average; none where it does not grow.
    doubling_days: float | None
    #: How often it rains, per cent.
    wet_percent: float


@lru_cache(maxsize=32)
def climate(drive: float) -> Climate:
    """Benettin's way for the doubling: a twin kept a millionth away, its growth added up in logarithms."""
    x = _settled(drive, _mulberry(LONG_SEED))
    twin = [x[0] + TWIN, *x[1:]]
    grown = total = squares = 0.0
    wet = 0
    # The twin needs a while to turn into the direction that grows fastest: the same 90 days.
    for i in range(SPIN + LONG):
        x, twin = _step(x, drive), _step(twin, drive)
        gap = 0.0
        for v, w in zip(x, twin, strict=True):
            gap += (w - v) * (w - v)
        gap = math.sqrt(gap)
        twin = [v + (w - v) * (TWIN / gap) for v, w in zip(x, twin, strict=True)]
        if i >= SPIN:
            grown += math.log(gap / TWIN)
            for v in x:
                total += v
                squares += v * v
                wet += v > RAIN
    count = LONG * SITES
    mean = total / count
    exponent = grown / (LONG * STEP)
    return Climate(
        mean=mean,
        spread=math.sqrt(squares / count - mean * mean),
        doubling_days=UNIT_DAYS * math.log(2) / exponent if exponent > SLOW else None,
        wet_percent=100 * wet / count,
    )


def _spread(runs: list[State]) -> float:
    """How far the runs lie apart: the standard deviation among them, its square averaged over all places."""
    n = len(runs)
    squares = 0.0
    for values in zip(*runs, strict=True):
        mean = sum(values) / n
        squares += sum((v - mean) * (v - mean) for v in values)
    return math.sqrt(squares / (n - 1) / SITES)


@dataclass(frozen=True)
class Ensemble:
    """Every six hours, from the start to the last day."""

    #: What came at the place, and what each of the fifty runs says of it.
    nature: tuple[float, ...]
    runs: tuple[tuple[float, ...], ...]
    #: The spread of the fifty over all places.
    spread: tuple[float, ...]


def ensemble(outlook: Outlook) -> Ensemble:
    """Nature and the fifty runs from a start that is measured, not known."""
    size = outlook.error / 100 * climate(outlook.drive).spread
    draw = _mulberry(outlook.seed)
    nature = _settled(outlook.drive, draw)
    measured = _blurred(nature, size, draw)
    runs = [_blurred(measured, size, draw) for _ in range(MEMBERS)]
    came, said, spread = [nature[0]], [tuple(run[0] for run in runs)], [_spread(runs)]
    for _ in range(DAYS * STEPS_A_DAY):
        nature = _step(nature, outlook.drive)
        runs = [_step(run, outlook.drive) for run in runs]
        came.append(nature[0])
        said.append(tuple(run[0] for run in runs))
        spread.append(_spread(runs))
    return Ensemble(tuple(came), tuple(said), tuple(spread))


def _sees_days(spread: tuple[float, ...] | list[float], usual: float) -> float | None:
    """Until when the runs spread less than half as wide as usual, days; none if they do to the end."""
    for i, value in enumerate(spread):
        if value >= HALF * usual:
            return i / STEPS_A_DAY
    return None


@dataclass(frozen=True)
class ForecastFigures:
    """The page's numbers on one day ahead."""

    #: How many of the fifty say rain, and that as a probability.
    wet_runs: int
    wet_percent: float
    #: Whether it did rain.
    rained: bool
    #: The spread over all places, per cent of the usual one.
    spread_percent: float
    sees_days: float | None
    doubling_days: float | None
    #: How often it rains in the long run, per cent.
    usual_wet_percent: float


def figures(outlook: Outlook, seen: Ensemble, day: float) -> ForecastFigures:
    """The page's numbers for the forecast ``seen`` of ``outlook``, ``day`` days ahead (to six hours)."""
    usual = climate(outlook.drive)
    # Rounded half up, as a browser rounds.
    at = min(DAYS * STEPS_A_DAY, max(0, math.floor(day * STEPS_A_DAY + 0.5)))
    wet = sum(value > RAIN for value in seen.runs[at])
    return ForecastFigures(
        wet_runs=wet,
        wet_percent=100 * wet / MEMBERS,
        rained=seen.nature[at] > RAIN,
        spread_percent=100 * seen.spread[at] / usual.spread,
        sees_days=_sees_days(seen.spread, usual.spread),
        doubling_days=usual.doubling_days,
        usual_wet_percent=usual.wet_percent,
    )


@dataclass(frozen=True)
class Growth:
    """One error of the start, followed from many starts at the page's drive."""

    error: float
    #: The spread every six hours, per cent of the usual one, and how far one sees.
    spread_percent: tuple[float, ...]
    sees_days: float | None


@lru_cache(maxsize=1)
def growth() -> tuple[Growth, ...]:
    """The spread's growth from each of :data:`MANY_ERRORS`, its square averaged over the starts."""
    usual = climate(MANY_DRIVE).spread
    draw = _mulberry(LONG_SEED + 1)
    nature = _settled(MANY_DRIVE, draw)
    squares = [[0.0] * (DAYS * STEPS_A_DAY + 1) for _ in MANY_ERRORS]
    for _ in range(MANY_STARTS):
        for line, error in zip(squares, MANY_ERRORS, strict=True):
            runs = [_blurred(nature, error / 100 * usual, draw) for _ in range(MANY_MEMBERS)]
            for i in range(len(line)):
                line[i] += _spread(runs) ** 2
                runs = [_step(run, MANY_DRIVE) for run in runs]
        for _ in range(APART):
            nature = _step(nature, MANY_DRIVE)
    lines = [[math.sqrt(s / MANY_STARTS) for s in line] for line in squares]
    return tuple(
        Growth(error, tuple(100 * v / usual for v in line), _sees_days(line, usual))
        for error, line in zip(MANY_ERRORS, lines, strict=True)
    )


@dataclass(frozen=True)
class Told:
    """Forecasts of rain that said nearly the same, over many starts and all places."""

    #: How many there were, what they said on average and how often it then rained, both per cent.
    count: int
    said_percent: float
    came_percent: float


@lru_cache(maxsize=1)
def told() -> tuple[Told, ...]:
    """The forecasts :data:`TOLD_DAY` days ahead in ten groups: naught to under 10 % for rain, 10 to under 20 and
    so on, the last 90 to 100."""
    size = TOLD_ERROR / 100 * climate(MANY_DRIVE).spread
    draw = _mulberry(LONG_SEED + 2)
    nature = _settled(MANY_DRIVE, draw)
    count, said, came = [0] * 10, [0] * 10, [0] * 10
    for _ in range(TOLD_STARTS):
        measured = _blurred(nature, size, draw)
        runs = [_blurred(measured, size, draw) for _ in range(MEMBERS)]
        for _ in range(TOLD_DAY * STEPS_A_DAY):
            nature = _step(nature, MANY_DRIVE)
            runs = [_step(run, MANY_DRIVE) for run in runs]
        for j in range(SITES):
            wet = sum(run[j] > RAIN for run in runs)
            group = min(9, wet * 10 // MEMBERS)
            count[group] += 1
            said[group] += wet
            came[group] += nature[j] > RAIN
        for _ in range(APART - TOLD_DAY * STEPS_A_DAY):
            nature = _step(nature, MANY_DRIVE)
    return tuple(Told(n, 100 * s / MEMBERS / n, 100 * c / n) for n, s, c in zip(count, said, came, strict=True) if n)
