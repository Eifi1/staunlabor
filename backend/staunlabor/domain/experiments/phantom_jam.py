"""Where a jam comes from when nothing blocks the road (the page ``jam``): cars on
a ring road, one lane, nobody overtakes; each brakes only for the one ahead.

From K. Nagel and M. Schreckenberg, "A cellular automaton model for freeway
traffic" (*J. Physique I* 2 (1992) 2221); M. Schreckenberg, A. Schadschneider, K.
Nagel and N. Ito, "Discrete stochastic models for traffic flow" (1994,
arXiv:cond-mat/9412045), for the one exact flow with chance; B. Eisenblätter and
others, "Jamming transition in a cellular automaton model for traffic flow" (1997,
arXiv:cond-mat/9706041), for the flow without chance; D. Chowdhury, L. Santen and
A. Schadschneider's review (2000, arXiv:cond-mat/0007053) for the speed at which
a jam runs backwards; Y. Sugiyama and others, "Traffic jams without bottlenecks"
(*New J. Phys.* 10 (2008) 033001), for real cars on a ring.

**The road** (:class:`Road`). A ring of 120 cells of 7.5 m, one car's room in a
jam, and steps of one second, both as Nagel and Schreckenberg choose them: a car
that moves one cell a second drives 27 km/h, and five are 135 km/h.

**A second** (:func:`step`), all cars at once: (1) a car below its top speed drives
one cell a second faster; (2) no car goes further than the free cells ahead; (3)
with the chance ``dawdle`` a car that moves drives one cell a second slower; (4)
all move. ``brakes`` names a car that stops for this one second whatever is ahead:
the page's "one brakes".

**The long run** (:func:`long_run`). Means over many seconds, from the same start
and seed; the first ten minutes are left out. Without chance the mean speed is
known (:func:`calm_speed_kmh`), and up to :func:`calm_cars` everybody drives at the
top speed. With chance the flow is exact only for a top speed of one cell
(:func:`exact_per_hour`).

**The jam** (:func:`jam_kmh`). Only its first car can leave, and does so with the
chance ``1 − dawdle`` in each second; so its front goes back that many cells a second.

**What it leaves out.** Overtaking and second lanes, slip roads, lorries, drivers
who look further than the car ahead, and how hard a car can brake: here any car
stops within a second. The ring is short, and where its flow is largest depends on
its length too, as Nagel and Schreckenberg found.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The length of a cell, metres, and of a step, seconds.
CELL_M = 7.5
STEP_S = 1.0
#: One cell a step, km/h.
KMH_PER_CELL = CELL_M / STEP_S * 3.6
#: The ring's cells: 900 m.
CELLS = 120

LEAST_CARS = 5
MOST_CARS = 60
MOST_DAWDLE = 0.5
#: The most cells a second: Nagel and Schreckenberg's top speed.
MOST_TOP = 5

#: The seconds left out of the long run's means, and those the means are taken over.
WARM_S = 600
RUN_S = 6000
#: The seconds behind each point of the flow's curve, and the cars between two points.
CURVE_S = 1500
CURVE_CARS = 3

#: The seed of the page's run: the year of Nagel and Schreckenberg's paper.
EXHIBIT_SEED = 1992

#: Mulberry32's step, added to the state for every draw, and the 32 bits kept.
_STEP = 0x6D2B79F5
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Road:
    #: N: the cars on the ring.
    cars: int = 20
    #: p: the chance that a car dawdles in a second.
    dawdle: float = 0.3
    #: The top speed, cells a second.
    top: int = 5

    def __post_init__(self) -> None:
        if not _whole(self.cars) or not LEAST_CARS <= self.cars <= MOST_CARS:
            raise ValueError(f"the cars are {LEAST_CARS} to {MOST_CARS}, whole")
        if not (math.isfinite(self.dawdle) and 0 <= self.dawdle <= MOST_DAWDLE):
            raise ValueError(f"the chance to dawdle is naught to {MOST_DAWDLE:g}")
        if not _whole(self.top) or not 1 <= self.top <= MOST_TOP:
            raise ValueError(f"the top speed is 1 to {MOST_TOP} cells a second, whole")


@dataclass(frozen=True)
class Traffic:
    """The ring after ``second`` seconds: each car's cell and the cells it drove in
    the last second, in the order of the cars; the next one is always ahead."""

    second: int
    places: tuple[int, ...]
    speeds: tuple[int, ...]


def _whole(value: object) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return (t ^ (t >> 14)) / 4294967296


def _gaps(places: tuple[int, ...]) -> list[int]:
    """The free cells ahead of each car."""
    return [(ahead - place - 1) % CELLS for place, ahead in zip(places, (*places[1:], places[0]), strict=True)]


def start(road: Road) -> Traffic:
    """The cars spread as evenly as the cells allow, each as fast as its gap lets it."""
    places = tuple(k * CELLS // road.cars for k in range(road.cars))
    return Traffic(0, places, tuple(min(road.top, gap) for gap in _gaps(places)))


def step(road: Road, traffic: Traffic, seed: int, brakes: int | None = None) -> Traffic:
    """One second on, by the four rules. Every car has a draw of its own in every
    second, so a run is the same whether the page shows it fast or slowly."""
    if len(traffic.places) != road.cars:
        raise ValueError("the traffic is another road's")
    if not _whole(seed) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    first = traffic.second * MOST_CARS
    speeds = []
    for k, (speed, gap) in enumerate(zip(traffic.speeds, _gaps(traffic.places), strict=True)):
        faster = min(speed + 1, road.top, gap)
        if faster > 0 and _draw(seed, first + k) < road.dawdle:
            faster -= 1
        speeds.append(0 if k == brakes else faster)
    places = tuple((place + speed) % CELLS for place, speed in zip(traffic.places, speeds, strict=True))
    return Traffic(traffic.second + 1, places, tuple(speeds))


@dataclass(frozen=True)
class LongRun:
    """Means over many seconds."""

    speed_kmh: float
    #: The cars that stand.
    standing: float
    #: The cars that pass a point of the road in an hour.
    per_hour: float


def long_run(road: Road, seconds: int = RUN_S) -> LongRun:
    """The means over ``seconds`` after the first ten minutes, from the page's seed."""
    if not _whole(seconds) or not 1 <= seconds <= RUN_S:
        raise ValueError(f"the means are taken over 1 to {RUN_S} seconds, whole")
    traffic = start(road)
    driven = stood = 0
    for second in range(WARM_S + seconds):
        traffic = step(road, traffic, EXHIBIT_SEED)
        if second >= WARM_S:
            driven += sum(traffic.speeds)
            stood += traffic.speeds.count(0)
    speed = driven / (seconds * road.cars)
    return LongRun(speed * KMH_PER_CELL, stood / seconds, road.cars / CELLS * speed / STEP_S * 3600)


def flow_curve(dawdle: float, top: int) -> tuple[tuple[int, float], ...]:
    """The cars an hour over the cars on the ring, by shorter runs: the trick's curve."""
    return tuple(
        (cars, long_run(Road(cars, dawdle, top), CURVE_S).per_hour)
        for cars in range(CURVE_CARS, MOST_CARS + 1, CURVE_CARS)
        if cars >= LEAST_CARS
    )


def calm_cars(top: int) -> int:
    """The most cars that all reach the top speed where nobody dawdles: each needs its
    own cell and ``top`` free ones ahead."""
    return CELLS // (Road(top=top).top + 1)


def calm_speed_kmh(cars: int, top: int) -> float:
    """The mean speed in the long run where nobody dawdles: the top speed, or all the
    free cells, shared out."""
    road = Road(cars, 0.0, top)
    return min(road.top, (CELLS - road.cars) / road.cars) * KMH_PER_CELL


def exact_per_hour(density: float, dawdle: float) -> float:
    """The cars an hour at a top speed of one cell a second on an endless road, with
    ``density`` cars a cell: ``(1 − √(1 − 4·(1 − p)·ρ·(1 − ρ)))/2`` a second."""
    if not (0 <= density <= 1 and 0 <= dawdle <= 1):
        raise ValueError("the density and the chance are shares")
    return (1 - math.sqrt(1 - 4 * (1 - dawdle) * density * (1 - density))) / 2 * 3600


def jam_kmh(dawdle: float) -> float:
    """How fast the front of a jam runs backwards."""
    return (1 - Road(dawdle=dawdle).dawdle) * KMH_PER_CELL
