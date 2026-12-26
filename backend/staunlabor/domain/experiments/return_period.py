"""The hundred-year flood: one chance in a hundred every year, not an appointment. The page ``hundredflood``.

A hundred houses stand on a hundred rivers of their own, each safe up to its river's ``T``-year flood: the flow that is reached in any
one year with the chance ``1/T``. Years pass, each by itself, and some houses stand in water.

* :func:`outlook` — the chances of no, one and more floods in ``n`` years. If every year has the same chance, none at all has
  ``(1 − 1/T)ⁿ`` (Wikipedia, "Return period", "100-year flood").
* :func:`street` — the hundred houses, drawn.
* :func:`record` — where the number comes from: some years of measured yearly maxima, the distribution of Gumbel laid through them
  by their mean and spread, and the ``T``-year flow read off it, far beyond what was measured.
* :func:`band` — how widely such readings scatter.

**The river** is the Rhine at Basel: a generalised extreme value distribution of the yearly maxima with the three numbers of the Swiss
Federal Office for the Environment for 1870 to 2015 (its station report of 7 November 2017, the stationary variant). ``drift`` moves
the whole distribution by so many m³/s a year, as the report's variant ``mul`` does, while the house keeps its height.

**Ours:** that the hundred rivers are alike and know nothing of one another, the height of the houses, the dice. **Left out:** what
water does at a given flow, dykes, houses on one river (they flood together), years that hang together, and several floods in a year.
Gumbel's curve has no third number for the shape, the river has one; readings from long records therefore end about two per cent high.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from functools import lru_cache

#: The yearly maxima of the Rhine at Basel, 1870 to 2015: the place and the scale of their distribution, m³/s, and its shape.
PLACE, SCALE, SHAPE = 2583.24, 586.87, -0.0525
#: The bounds: the flood the house is safe up to, years; the years looked at; the drift, m³/s a year; the years measured.
PERIOD = (10, 1000)
YEARS = (1, 100)
DRIFT = (0.0, 10.0)
MEASURED = (10, 150)
HOUSES = 100
#: Euler's constant, in the mean of Gumbel's distribution.
EULER_GAMMA = 0.5772156649015329
#: So many records stand behind a band, and the band holds the middle 95 of 100.
RECORDS = 1000
#: A flow rarer than this is given as this rare, years.
RAREST = 1_000_000

#: The records' and the band's dice are not the street's.
_RECORD_DICE = 1_000_003
_BAND_DICE = 2_015


@dataclass(frozen=True)
class Setup:
    """The page's start: the flood the houses are safe up to, the years looked at, the river's drift, the years measured, the dice."""

    period: int = 100
    years: int = 30
    drift: float = 0.0
    measured: int = 21
    seed: int = 3


@dataclass(frozen=True)
class Outlook:
    """The houses' height as a flow, m³/s; the chances of no, one, and two or more floods; and how rare that flow is in the last year."""

    level: float
    never: float
    once: float
    more: float
    last_period: float


@dataclass(frozen=True)
class Record:
    """The measured yearly maxima, their mean and their standard deviation, m³/s; the flow read off them; and how rare that flow is in
    truth, years."""

    flows: tuple[float, ...]
    mean: float
    spread: float
    estimate: float
    period: float


def _dice(seed: int) -> Callable[[], float]:
    """Mulberry32: draws between 0 and 1, neither included, the same here and in the browser."""
    state = seed & 0xFFFFFFFF

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        return ((t ^ (t >> 14)) + 0.5) / 4294967296

    return draw


def _checked(setup: Setup) -> None:
    if not (
        PERIOD[0] <= setup.period <= PERIOD[1]
        and YEARS[0] <= setup.years <= YEARS[1]
        and DRIFT[0] <= setup.drift <= DRIFT[1]
        and MEASURED[0] <= setup.measured <= MEASURED[1]
    ):
        raise ValueError(
            f"a flood of {PERIOD[0]} to {PERIOD[1]} years, {YEARS[0]} to {YEARS[1]} years, a drift from 0 to {DRIFT[1]:g} m³/s a year, "
            f"{MEASURED[0]} to {MEASURED[1]} years measured"
        )


def _flow(share: float) -> float:
    """The flow that this share of the years stays below, m³/s."""
    return PLACE + SCALE / SHAPE * ((-math.log(share)) ** -SHAPE - 1)


def level(period: float) -> float:
    """The flow of the ``T``-year flood, m³/s: ``μ + σ/ξ·((−ln(1 − 1/T))^(−ξ) − 1)``."""
    if not period > 1:
        raise ValueError("a period of more than one year")
    return _flow(1 - 1 / period)


def _chance(flow: float) -> float:
    """The chance that a year's maximum reaches this flow, m³/s."""
    room = max(0.0, 1 + SHAPE * (flow - PLACE) / SCALE)
    return -math.expm1(-(room ** (-1 / SHAPE)))


def _yearly(setup: Setup) -> list[float]:
    """The chance of a flood in every year; the first is ``1/T``, whatever the drift."""
    _checked(setup)
    height = level(setup.period)
    return [_chance(height - setup.drift * year) for year in range(setup.years)]


def outlook(setup: Setup) -> Outlook:
    """What the coming years hold for one house."""
    chances = _yearly(setup)
    never, once = 1.0, 0.0
    for chance in chances:
        never, once = never * (1 - chance), once * (1 - chance) + never * chance
    return Outlook(level(setup.period), never, once, max(0.0, 1 - never - once), 1 / chances[-1])


def street(setup: Setup) -> tuple[tuple[int, ...], ...]:
    """The years, counted from 1, in which each of the hundred houses was flooded."""
    draw = _dice(setup.seed)
    floods: list[list[int]] = [[] for _ in range(HOUSES)]
    for year, chance in enumerate(_yearly(setup), 1):
        for house in floods:
            if draw() < chance:
                house.append(year)
    return tuple(map(tuple, floods))


def _read_off(flows: tuple[float, ...], period: int) -> tuple[float, float, float]:
    """These flows' mean and standard deviation, and the ``T``-year flow of the Gumbel distribution that has the same, m³/s."""
    mean = math.fsum(flows) / len(flows)
    spread = math.sqrt(math.fsum((flow - mean) ** 2 for flow in flows) / (len(flows) - 1))
    beta = spread * math.sqrt(6) / math.pi
    return mean, spread, mean - beta * (EULER_GAMMA + math.log(-math.log(1 - 1 / period)))


def record(setup: Setup) -> Record:
    """Some years measured on the river as it is, without a drift, and what they say of the ``T``-year flood."""
    _checked(setup)
    draw = _dice(setup.seed + _RECORD_DICE)
    flows = tuple(_flow(draw()) for _ in range(setup.measured))
    mean, spread, estimate = _read_off(flows, setup.period)
    return Record(flows, mean, spread, estimate, 1 / max(1 / RAREST, _chance(estimate)))


@lru_cache(maxsize=16)
def band(period: int, measured: int) -> tuple[float, float]:
    """Between which flows, m³/s, the middle 95 of 100 readings lie, each from as many measured years."""
    _checked(Setup(period=period, measured=measured))
    draw = _dice(_BAND_DICE)
    found = sorted(_read_off(tuple(_flow(draw()) for _ in range(measured)), period)[2] for _ in range(RECORDS))
    cut = RECORDS // 40
    return found[cut], found[-cut - 1]
