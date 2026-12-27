"""The waiting-time paradox at a bus stop: why one waits longer than half the interval (the page ``buswait``).

Buses pass a stop, on average one every ``m`` minutes. Whoever goes there without a timetable expects to wait ``m/2``. That
is right only for buses like clockwork. As soon as the gaps differ, more people come during a long gap than during a short
one, and they wait longer too: over many gaps ``X`` the mean wait is ``E[X²]/(2·E[X]) = m/2·(1 + s²)``, with ``s = σ/m`` the
spread of the gaps (German Wikipedia, "Wartezeitparadoxon"; N. Masuda and M. A. Porter, *Front. Young Minds* 2021,
doi:10.3389/frym.2020.582433; N. Masuda and T. Hiraoka, *Northeast J. Complex Syst.* 2020, doi:10.22191/nejcs/vol2/iss1/1,
who translate Torahiko Terada's essay of 1922 on the trams of Tokyo). Buses at quite random moments have ``s = 1``: then the
mean wait is the whole mean gap.

**The gaps** (:func:`gap`), chosen here so that one slider leads from the clock to chance and beyond, each drawn on its own.
``s ≤ 1``: a fixed part ``1 − s`` and a random one, exponential with the mean ``s``. ``s > 1``: a bus comes together with the
one before, with the chance ``1 − q``, or else after an exponential gap of the mean ``1/q``, where ``q = 2/(1 + s²)``. Both
have the mean 1 and the spread ``s``. The mean wait hangs on these two alone; the other shares (:func:`long_run`) hang on the
shape as well.

**The stop** (:func:`fresh`, :func:`advance`). People come at random moments, :data:`PEOPLE` in a mean gap, and all of them
get on the next bus. It goes from event to event, so nothing hangs on how finely the time is cut. Drawn with Mulberry32; every
time is in mean gaps, and :func:`figures` turns them into minutes.

**What it leaves out.** Full buses, people who read the timetable or walk on, and that gaps in real traffic hang on one
another: a late bus finds more people waiting and grows later. That real buses keep to a timetable: in Jake VanderPlas's
reckoning from the arrivals in Seattle (2018) people waited longer than half the gap, but less than a whole one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: What the page may set: the mean gap, minutes; the gaps' spread, in mean gaps.
EVERY_MIN = (2.0, 30.0)
SPREAD = (0.0, 1.5)
MOST_SEED = 9999
#: How many people come in a mean gap.
PEOPLE = 3
#: The time kept for the drawing, in mean gaps.
WINDOW = 8.0

_MASK = 0xFFFFFFFF
_DRAW = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    #: The mean time between two buses, minutes.
    every_min: float = 10.0
    #: The standard deviation of the gaps over their mean.
    spread: float = 1.0
    #: Which day is drawn.
    seed: int = 2

    def __post_init__(self) -> None:
        if not EVERY_MIN[0] <= self.every_min <= EVERY_MIN[1]:
            raise ValueError(f"a bus comes every {EVERY_MIN[0]:g} to {EVERY_MIN[1]:g} minutes on average")
        if not SPREAD[0] <= self.spread <= SPREAD[1]:
            raise ValueError(f"the gaps spread by {SPREAD[0]:g} to {SPREAD[1]:g} times their mean")
        if isinstance(self.seed, bool) or not isinstance(self.seed, int) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError(f"the seed is a whole number from 0 to {MOST_SEED}")


@dataclass(frozen=True)
class Trip:
    """A bus that has come: when, how long after the one before, and who got on, by the moments they came to the stop."""

    bus: float
    gap: float
    people: tuple[float, ...]
    #: When the visitor came, if this was the visitor's bus.
    mine: float | None


@dataclass(frozen=True)
class Stop:
    time: float
    #: Mulberry32's state.
    state: int
    last_bus: float
    next_bus: float
    next_person: float
    #: Who stands there, by the moments they came; when the visitor came, if waiting.
    waiting: tuple[float, ...]
    mine: float | None
    #: The buses of the last :data:`WINDOW`.
    trips: tuple[Trip, ...]
    #: So far: the buses and the sum of the gaps before them, the people who got on and the sum of their waits, the visitor's.
    buses: int
    gaps: float
    people: int
    waits: float
    my_rides: int
    my_waits: float


def _draw(state: int) -> tuple[int, float]:
    """Mulberry32: the next state and a draw in ``[0, 1)``."""
    state = (state + _DRAW) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return state, ((t ^ (t >> 14)) & _MASK) / 4294967296


def _apart(spread: float) -> float:
    """``q``: beyond pure chance, the share of the buses that do not come together with the one before."""
    return 2 / (1 + spread * spread)


def gap(spread: float, u: float) -> float:
    """The gap that a draw ``u`` in ``[0, 1)`` stands for, in mean gaps."""
    if spread <= 1:
        return 1 - spread - spread * math.log(1 - u)
    q = _apart(spread)
    # The first of all draws, a share of 1 − q, are the buses that come together.
    return -math.log((1 - u) / q) / q if u > 1 - q else 0.0


def fresh(setup: Setup) -> Stop:
    """A bus has just left, and nobody stands there."""
    state, u = _draw(setup.seed)
    state, v = _draw(state)
    return Stop(
        time=0.0,
        state=state,
        last_bus=0.0,
        next_bus=gap(setup.spread, u),
        next_person=-math.log(1 - v) / PEOPLE,
        waiting=(),
        mine=None,
        trips=(),
        buses=0,
        gaps=0.0,
        people=0,
        waits=0.0,
        my_rides=0,
        my_waits=0.0,
    )


def join(stop: Stop) -> Stop:
    """The visitor comes to the stop now; who already waits there goes on waiting."""
    return stop if stop.mine is not None else replace(stop, mine=stop.time)


def advance(stop: Stop, setup: Setup, span: float) -> Stop:
    """The stop ``span`` mean gaps later, event by event."""
    end = stop.time + span
    state, last, bus, person = stop.state, stop.last_bus, stop.next_bus, stop.next_person
    waiting, mine, trips = list(stop.waiting), stop.mine, list(stop.trips)
    buses, gaps, people, waits = stop.buses, stop.gaps, stop.people, stop.waits
    rides, my_waits = stop.my_rides, stop.my_waits
    while min(bus, person) <= end:
        if person < bus:
            waiting.append(person)
            state, u = _draw(state)
            person -= math.log(1 - u) / PEOPLE
            continue
        buses += 1
        gaps += bus - last
        people += len(waiting)
        waits += sum(bus - came for came in waiting)
        if mine is not None:
            rides += 1
            my_waits += bus - mine
        trips.append(Trip(bus, bus - last, tuple(waiting), mine))
        waiting, mine, last = [], None, bus
        state, u = _draw(state)
        bus += gap(setup.spread, u)
    kept = tuple(trip for trip in trips if trip.bus > end - WINDOW)
    return Stop(end, state, last, bus, person, tuple(waiting), mine, kept, buses, gaps, people, waits, rides, my_waits)


@dataclass(frozen=True)
class LongRun:
    """What the drawn days come to in the end, in mean gaps and as shares."""

    wait: float
    #: Of the gaps, how many are longer than the mean one; of the people, how many come during such a gap.
    long_gaps: float
    long_people: float
    #: Of the people, how many wait longer than the mean gap.
    over: float


def long_run(spread: float) -> LongRun:
    """The means of very many days, in closed form."""
    wait = (1 + spread * spread) / 2
    if spread == 0:
        return LongRun(wait, 0.0, 0.0, 0.0)
    if spread <= 1:
        return LongRun(wait, math.exp(-1), (1 + spread) * math.exp(-1), spread * math.exp(-1))
    q = _apart(spread)
    return LongRun(wait, q * math.exp(-q), (1 + q) * math.exp(-q), math.exp(-q))


@dataclass(frozen=True)
class Figures:
    #: Half the mean gap, and what one waits on average in the long run, minutes; how much more that is, %.
    half_min: float
    wait_min: float
    extra_percent: float
    #: The shares of :class:`LongRun`, %.
    long_gaps_percent: float
    long_people_percent: float
    over_percent: float
    #: So far at this stop, minutes: the mean gap, the mean wait, the visitor's; None before the first.
    mean_gap_min: float | None
    mean_wait_min: float | None
    my_wait_min: float | None


def figures(stop: Stop, setup: Setup) -> Figures:
    """The accounts of this moment beside those of the long run."""
    m, run = setup.every_min, long_run(setup.spread)
    return Figures(
        half_min=m / 2,
        wait_min=m * run.wait,
        extra_percent=100 * (2 * run.wait - 1),
        long_gaps_percent=100 * run.long_gaps,
        long_people_percent=100 * run.long_people,
        over_percent=100 * run.over,
        mean_gap_min=m * stop.gaps / stop.buses if stop.buses else None,
        mean_wait_min=m * stop.waits / stop.people if stop.people else None,
        my_wait_min=m * stop.my_waits / stop.my_rides if stop.my_rides else None,
    )
