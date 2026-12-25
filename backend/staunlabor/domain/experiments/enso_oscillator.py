"""The warm water that sloshes back: El Niño and La Niña as the swings of a sea
that feels its own echo (the page ``elnino``).

**The rule** is the delayed-action oscillator of M. J. Suarez and P. S. Schopf (1988)
as I. Boutle, R. H. S. Taylor and R. A. Römer write it in years and degrees ("El Niño
and the Delayed Action Oscillator", arXiv:physics/0603083, eqs. 1 and 14)::

    dT/dt = k·T − b·T³ − A·T(t − Δ) + R(t)

``T`` is how much warmer than usual the surface of the middle Pacific is. Warm water
there slackens the trade winds, which lets more of it gather (``k·T``); other losses
cap it (``b·T³``); and the same wind sends a slow wave west along the layer that parts
warm water from cold. It is thrown back at the western shore and comes home after
``Δ``, bringing cold water nearer: the echo works against what sent it.

**The numbers** are the paper's: 1.4 m/s for the Kelvin wave that returns, 0.47 m/s for
the Rossby wave that goes, 10 600 km from the region's middle to the western shore,
so 349 days; ``α = A/k = 0.7`` and ``k·Δ = 3``, which the authors picked among many pairs
that give the observed rhythm; ``b`` such that the swings reach 2 °C. That height and
the length of the cycle are therefore fitted, not foretold.

**The weather** ``R`` is a push that stays the same for a month and is drawn anew for the
next, spread 5 °C a year in the paper. Its bell curve is twelve even draws added up
here, which the browser repeats to the last bit.

**What is counted.** An El Niño begins when ``T`` passes +0.5 °C after it was below
−0.5 °C; the gap is the time from one such beginning to the next.

**What it leaves out.** The seasons, which tie the real one to the turn of the year
(the paper adds them from a table it does not print); that warm and cold differ in
strength and length; the waves' echo at the eastern shore; the width of the ocean,
which is here one number at one place; a warming climate. It forecasts nothing.
"""

from __future__ import annotations

import itertools
import math
from collections.abc import Callable
from dataclasses import dataclass

#: The two waves, m/s: west along the layer between warm and cold water, and back along the equator.
ROSSBY_M_S = 0.47
KELVIN_M_S = 1.4
#: ``k``: how fast warmth would feed itself, a year; ``b``: what caps it, 1/(°C²·year).
GROWTH = 3.14
CAP = 1.09
DAYS = 365.24
#: From here on it counts as El Niño, below minus this as La Niña, °C.
MARK_C = 0.5
#: The loop: steps a month, the years let go before the page looks, and the years it counts over.
STEPS = 20
SETTLE_YEARS = 20
COUNT_YEARS = 600
#: Gaps are sorted by their whole years, those from the last of these on together.
LONG_YEARS = 10
#: What it is warmer by at the start, and has been for ever.
START_C = 0.2
#: The bounds of a sea.
SHORES_KM = (4000.0, 16000.0)
ECHOES = (0.0, 1.0)
WEATHERS = (0.0, 10.0)
SEEDS = (1, 999)


@dataclass(frozen=True)
class Sea:
    #: From the region's middle to the western shore.
    shore_km: float = 10600.0
    #: ``α = A/k``: the echo's strength as a share of the feedback's.
    echo: float = 0.7
    #: The spread of a month's push, °C a year.
    weather: float = 5.0
    #: Which weather is drawn.
    seed: int = 8

    def __post_init__(self) -> None:
        def within(value: float, ends: tuple[float, float], what: str) -> None:
            if not ends[0] <= value <= ends[1]:
                raise ValueError(f"{what} is {ends[0]:g} to {ends[1]:g}")

        within(self.shore_km, SHORES_KM, "the way to the western shore, km,")
        within(self.echo, ECHOES, "the echo's strength")
        within(self.weather, WEATHERS, "the weather's spread, degrees a year,")
        within(self.seed, SEEDS, "the weather's number")


def delay_days(sea: Sea) -> float:
    """``Δ``: how long a wave is away, west and back."""
    return sea.shore_km * 1000 * (1 / ROSSBY_M_S + 1 / KELVIN_M_S) / 86400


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


def course(sea: Sea) -> list[float]:
    """``T`` at every step, from the first year let go to the last one counted (Heun's rule; the echo is read
    between two steps of the past)."""
    h = 1 / (12 * STEPS)
    back = delay_days(sea) / DAYS / h
    whole = math.floor(back)
    part = back - whole
    draw = _mulberry(sea.seed)
    temps = [START_C]
    echo = sea.echo * GROWTH

    def past(i: int) -> float:
        j = i - whole
        late = temps[j] if j >= 0 else START_C
        later = temps[j - 1] if j >= 1 else START_C
        return late * (1 - part) + later * part

    push = 0.0
    then = past(0)
    for i in range((SETTLE_YEARS + COUNT_YEARS) * 12 * STEPS):
        if i % STEPS == 0:
            push = sea.weather * (sum(draw() for _ in range(12)) - 6)
        now, soon = temps[i], past(i + 1)
        rate = GROWTH * now - CAP * now * now * now - echo * then + push
        guess = now + h * rate
        rate_there = GROWTH * guess - CAP * guess * guess * guess - echo * soon + push
        temps.append(now + h * (rate + rate_there) / 2)
        then = soon
    return temps


def _gaps(temps: list[float]) -> list[float]:
    """The years from each El Niño's beginning to the next one's, over the counted years."""
    begins: list[int] = []
    cold = False
    for i in range(SETTLE_YEARS * 12 * STEPS, len(temps)):
        if temps[i] < -MARK_C:
            cold = True
        elif cold and temps[i] > MARK_C:
            begins.append(i)
            cold = False
    return [(b - a) / (12 * STEPS) for a, b in itertools.pairwise(begins)]


@dataclass(frozen=True)
class ElninoFigures:
    delay_days: float
    #: How many gaps the counted years have, and the mean, the shortest and the longest of them, years.
    gaps: int
    mean_years: float | None
    shortest_years: float | None
    longest_years: float | None
    #: How many gaps last naught to one year, one to two, and so on; the last: ten years and longer.
    by_year: tuple[int, ...]
    #: How many of a hundred last 2 to 7 years.
    usual_percent: float | None
    highest_c: float
    lowest_c: float


def figures(sea: Sea) -> ElninoFigures:
    """The page's numbers for ``sea``."""
    temps = course(sea)
    gaps = _gaps(temps)
    counted = temps[SETTLE_YEARS * 12 * STEPS :]
    n = len(gaps)
    by_year = [0] * (LONG_YEARS + 1)
    for gap in gaps:
        by_year[min(LONG_YEARS, math.floor(gap))] += 1
    return ElninoFigures(
        delay_days=delay_days(sea),
        gaps=n,
        mean_years=sum(gaps) / n if n else None,
        shortest_years=min(gaps) if n else None,
        longest_years=max(gaps) if n else None,
        by_year=tuple(by_year),
        usual_percent=100 * sum(by_year[2:7]) / n if n else None,
        highest_c=max(counted),
        lowest_c=min(counted),
    )
