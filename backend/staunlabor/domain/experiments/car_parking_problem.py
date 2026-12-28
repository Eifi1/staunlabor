"""Full with a quarter still free (the page ``randomparking``): cars park along a kerb wherever they happen to stop, until no gap
takes another one. On average that is at 74.76 % of a long street; what is missing lies in gaps, each shorter than a car.

**The model** is Alfréd Rényi's car-parking problem of 1958, read in MathWorld ("Rényi's Parking Constants"), in Wikipedia
("Random sequential adsorption") and in J. Talbot, G. Tarjus, P. R. Van Tassel and P. Viot, "From Car Parking to Protein
Adsorption" (arXiv:cond-mat/9906428); his own paper was not read. All cars are of one length, which is the unit. Each picks a
spot by lot, every spot on the kerb alike; if it would overlap a parked car it drives on, else it stays for good.

**How it is drawn here.** Not try by try: near the end hundreds of tries often fail in a row. The spot is drawn among those that
still take a car, and how many drove on before it from the geometric law, with the free spots' share as the chance of each try.
Both together have the same law as trying one by one (:func:`park`; the unit test does it both ways).

**The averages.** For a long kerb the covered share after ``a`` arrivals per car length is ``∫₀^a exp(−2·∫₀^u (1−e^{−v})/v dv) du``
(Talbot's eq. 9). With ``u = s/(1−s)`` the outer range is finite and the integrand is smooth up to its end, which is Rényi's
constant (:func:`covered`; the substitution is ours). A kerb of ``L`` car lengths takes ``m·(L+1) − 1`` cars on average, but for
a term that dies out faster than any power of ``L``; at three car lengths it is 0.01 of a car, further on less.

**Beside it**, both the page's own: every car pulls right up to the last one, and bays painted on the road, each a little longer
than a car, with the car in its bay's middle.

**What it leaves out**: cars of different lengths, the room it takes to steer in, drivers who look for a good spot, cars that
leave again, driveways. Real gaps in London were not spread as this model has them (S. Rawal and G. J. Rodgers 2005, read in
their abstract only; the 500 gaps and their mean are in A. Y. Abul-Magd, arXiv:physics/0510136).

The draws are Mulberry32's, as elsewhere on the site, written again here so that a change there unchecks nothing here.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The kerb's length and a painted bay's, in car lengths.
STREET = (3, 80)
BAY = (1.0, 1.6)
WAYS = ("random", "close", "bays")
MOST_SEED = 0xFFFFFFFF
#: A gap that leaves less than this to spare, in car lengths, counts as full: some thousandths of a millimetre.
SLIVER = 1e-6

#: Told beside the model, not reckoned by it: discs dropped at random on a surface cover so much of it (Wikipedia, "Random
#: sequential adsorption"); the gaps measured in London and their mean width, cm (Abul-Magd 2005).
DISCS_COVERED = 0.547
LONDON_GAPS = 500
LONDON_MEAN_CM = 154.2

#: Steps of the integration; twice as many change the constant by less than 1e-10.
_STEPS = 200
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    """The kerb's length, how the cars park (``WAYS``), a painted bay's length, and the draw."""

    street: int = 40
    way: str = "random"
    bay: float = 1.2
    seed: int = 1958

    def __post_init__(self) -> None:
        if not isinstance(self.street, int) or not STREET[0] <= self.street <= STREET[1]:
            raise ValueError("the street is 3 to 80 car lengths long, a whole number")
        if self.way not in WAYS:
            raise ValueError("the cars park at random, close up or in bays")
        if not BAY[0] <= self.bay <= BAY[1]:
            raise ValueError("a bay is 1 to 1.6 car lengths long")
        if not isinstance(self.seed, int) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError("the seed is a whole number from 0 to 4294967295")


@dataclass(frozen=True)
class Car:
    """Where a parked car's rear stands, in car lengths from the kerb's start, and how many drove on just before it came."""

    at: float
    away: int


@dataclass(frozen=True)
class StreetFigures:
    """The street once so many cars stand there."""

    cars: int
    #: The covered share of the kerb.
    covered: float
    #: All who found no spot so far.
    away: int
    #: Places that still take a car: gaps long enough, or free bays.
    open: int
    #: The gaps between the cars and at both ends, the longest first, in car lengths.
    gaps: tuple[float, ...]
    #: How many cars such a kerb takes on average when they park at random.
    average: float


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``."""
    state = (seed + (index + 1) * _STEP) & 0xFFFFFFFF
    t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
    return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296


def _at_random(setup: Setup) -> list[Car]:
    """Car after car at a spot drawn among those left, until no gap takes another."""
    cars: list[Car] = []
    gaps = [(0.0, float(setup.street))]
    spots = setup.street - 1
    while True:
        spare = [max(0.0, length - 1) if length >= 1 + SLIVER else 0.0 for _, length in gaps]
        free = sum(spare)
        if free <= 0:
            return cars
        k = 2 * len(cars)
        # The free spots' share is each try's chance; the first car's is one.
        away = 0 if free >= spots else math.floor(math.log1p(-_draw(setup.seed, k)) / math.log1p(-free / spots))
        left = _draw(setup.seed, k + 1) * free
        i = 0
        while left >= spare[i] and i < len(gaps) - 1:
            left -= spare[i]
            i += 1
        # Rounding may carry the draw past the last spare gap: back to the last one that takes a car.
        while spare[i] <= 0:
            i -= 1
            left = spare[i]
        start, length = gaps[i]
        left = min(left, spare[i])
        cars.append(Car(at=start + left, away=away))
        gaps[i : i + 1] = [(start, left), (start + left + 1, length - 1 - left)]


def _bays(setup: Setup) -> int:
    """How many whole bays the kerb has room for."""
    return math.floor(setup.street / setup.bay + 1e-9)


def _in_bays(setup: Setup) -> list[Car]:
    """The painted bays filled in an order by lot, each car in the middle of its own."""
    left = list(range(_bays(setup)))
    cars = []
    while left:
        bay = left.pop(math.floor(_draw(setup.seed, len(cars)) * len(left)))
        cars.append(Car(at=(bay + 0.5) * setup.bay - 0.5, away=0))
    return cars


def park(setup: Setup) -> tuple[Car, ...]:
    """The cars in the order they come, until the street is full."""
    if setup.way == "random":
        return tuple(_at_random(setup))
    if setup.way == "bays":
        return tuple(_in_bays(setup))
    return tuple(Car(at=float(i), away=0) for i in range(setup.street))


def covered(arrivals: float) -> float:
    """The covered share of a long kerb after so many arrivals per car length; for ``math.inf`` Rényi's constant.

    ``g(s)`` is the inner integral less ``ln(1+u)``, which takes the outer one's ``du = (1+u)² ds`` away; both are carried on
    together by Simpson's rule over two halves of a step."""
    if not arrivals >= 0:
        raise ValueError("the arrivals per car length must be naught or more")
    end = 1.0 if math.isinf(arrivals) else arrivals / (1 + arrivals)
    h = end / _STEPS

    def slope(s: float) -> float:
        if s <= 0:
            return 0.0
        if s >= 1:
            return 1.0
        u = s / (1 - s)
        return (1 + u) * (-math.expm1(-u) / u - math.exp(-u))

    g = total = 0.0
    for i in range(_STEPS):
        first, quarter, middle, late, last = (slope((i + part / 4) * h) for part in range(5))
        half = g + h / 12 * (first + 4 * quarter + middle)
        whole = half + h / 12 * (middle + 4 * late + last)
        total += h / 6 * (math.exp(-2 * g) + 4 * math.exp(-2 * half) + math.exp(-2 * whole))
        g = whole
    return total


def figures(setup: Setup, cars: tuple[Car, ...], parked: int) -> StreetFigures:
    """The page's numbers once ``parked`` of the ``cars`` (:func:`park`'s) stand."""
    if not isinstance(parked, int) or not 0 <= parked <= len(cars):
        raise ValueError("no more cars can stand there than the street takes")
    here = cars[:parked]
    ends = [0.0, *(end for at in sorted(car.at for car in here) for end in (at, at + 1)), float(setup.street)]
    gaps = sorted((max(0.0, ends[i + 1] - ends[i]) for i in range(0, len(ends), 2)), reverse=True)
    return StreetFigures(
        cars=parked,
        covered=parked / setup.street,
        away=sum(car.away for car in here),
        open=_bays(setup) - parked if setup.way == "bays" else sum(gap >= 1 + SLIVER for gap in gaps),
        gaps=tuple(gaps),
        average=covered(math.inf) * (setup.street + 1) - 1,
    )
