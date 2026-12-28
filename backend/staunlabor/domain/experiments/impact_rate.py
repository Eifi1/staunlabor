"""How often a body from space strikes the earth, and how large the largest is after a while (the page ``impactodds``).

**From size to energy** (:func:`energy_kt`): a ball of stone of 2600 kg/m³ at 17 km/s, ``E = π·ρ·D³·v²/12``, the numbers under the tables of
Wikipedia's "Impact event". Every body here is alike but for its size; real ones are heavier or lighter, faster or slower.

**From energy to the mean wait** (:func:`mean_years`), somewhere on the earth, for that energy or more. Two laws from others:

* small ones, from the flashes that satellites saw: ``N = 3.7·E^(−0.9)`` a year, ``E`` in kilotons of TNT (Brown and others, Nature 420, 2002, as
  Borovička, Spurný and Brown quote them, arXiv:1502.03307, for 0.1 to 10 kt; a newer analysis has more hits above 6 m, so the wait there may be shorter);
* large ones, from the asteroids that telescopes count: ``T = 109·E^0.78`` years, ``E`` in megatons (G. S. Collins, H. J. Melosh, R. A. Marcus,
  Meteoritics & Planetary Science 40, 2005, eq. 3).

**The two are joined where they cross**, at 164 kt (:data:`JOIN_KT`), a body of 15 m: that is ours. The table of Wikipedia (:data:`TABLE`) stands
beside them on the page and is not used.

**Chance** (:func:`figures`): hits that know nothing of one another, so none in ``t`` years has the chance ``e^(−t/T)``.

**The largest so far** (:func:`history`) follows from the same rule, without drawing every small one (derived). A hit larger than the largest
comes after a wait with the mean ``T`` of the largest, and how much rarer the new one is, ``T'/T``, is one over an even draw.

**What it leaves out.** Any asteroid we know by name: this is a mean over ages, no forecast. The dust and everything under a metre. Comets, but
for the few in the counts. What the hit does: most of the small ones burst in the air (the pages ``meteor`` and ``crater`` have that). And the
law is carried on: nobody has counted hits of 10 km. At 50 km the draws are cut off (:data:`LARGEST_M`).
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: The body: stone, kg/m³, and its speed, m/s.
DENSITY = 2600.0
SPEED_M_S = 17000.0
#: Joules in a kiloton of TNT.
KT_J = 4.18e12

#: Hits a year over E kilotons, and years between hits over E megatons.
FLASHES = (3.7, -0.9)
COUNTS = (109.0, 0.78)
#: Where the two laws give the same wait, kilotons.
JOIN_KT = (COUNTS[0] * FLASHES[0] / 1000 ** COUNTS[1]) ** (1 / (-FLASHES[1] - COUNTS[1]))

#: What the page can set: the body, m, the time, years, and the draw.
SIZE_M = (2.0, 10_000.0)
YEARS = (1.0, 1e8)
MOST_SEED = 0xFFFFFFFF
#: No draw is larger than this, m.
LARGEST_M = 50_000.0

#: Wikipedia's two tables, "Impact event": diameter, m, and years between two such hits.
TABLE = (
    (4.0, 1.3),
    (7.0, 4.6),
    (10.0, 10.0),
    (15.0, 27.0),
    (20.0, 60.0),
    (30.0, 185.0),
    (50.0, 764.0),
    (70.0, 1900.0),
    (85.0, 3300.0),
    (100.0, 5200.0),
    (130.0, 11000.0),
    (150.0, 16000.0),
    (200.0, 36000.0),
    (250.0, 59000.0),
    (300.0, 73000.0),
    (400.0, 100000.0),
    (700.0, 190000.0),
    (1000.0, 440000.0),
)

_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Watch:
    """The body one asks about, the years one waits, and which draw of the hits."""

    size_m: float = 60.0
    years: float = 80.0
    seed: int = 1908

    def __post_init__(self) -> None:
        if not SIZE_M[0] <= self.size_m <= SIZE_M[1]:
            raise ValueError("the body is 2 m to 10 km across")
        if not YEARS[0] <= self.years <= YEARS[1]:
            raise ValueError("one waits 1 to 100 million years")
        if not isinstance(self.seed, int) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError("the seed is a whole number from 0 to 4294967295")


@dataclass(frozen=True)
class Odds:
    #: What the body carries, megatons of TNT.
    energy_mt: float
    #: The mean time between two hits at least this large, years.
    mean_years: float
    #: The chance of at least one in the years waited.
    chance: float
    #: Of a hundred earths, how many are hit in that time, rounded.
    of_hundred: int


@dataclass(frozen=True)
class Hit:
    """A hit larger than all before it: when it came, years, and its size, m."""

    year: float
    size_m: float


def energy_kt(size_m: float) -> float:
    """The energy of motion of a ball of stone, kilotons of TNT."""
    return math.pi * DENSITY * size_m**3 * SPEED_M_S**2 / 12 / KT_J


def flashes_years(kt: float) -> float:
    """The mean wait by the satellites' flashes."""
    return 1 / (FLASHES[0] * kt ** FLASHES[1])


def counts_years(kt: float) -> float:
    """The mean wait by the counted asteroids."""
    return COUNTS[0] * (kt / 1000) ** COUNTS[1]


def mean_years(size_m: float) -> float:
    """The mean time between two hits of at least this size, anywhere on the earth: the flashes' law up to the crossing, the counts' from there."""
    kt = energy_kt(size_m)
    return flashes_years(kt) if kt < JOIN_KT else counts_years(kt)


def size_for(years: float) -> float:
    """The size that comes once in ``years`` on average, m: :func:`mean_years` turned round, and no more than :data:`LARGEST_M`."""
    if years < flashes_years(JOIN_KT):
        kt = (years * FLASHES[0]) ** (-1 / FLASHES[1])
    else:
        kt = 1000 * (years / COUNTS[0]) ** (1 / COUNTS[1])
    return min(LARGEST_M, math.cbrt(12 * kt * KT_J / (math.pi * DENSITY * SPEED_M_S**2)))


def figures(watch: Watch) -> Odds:
    mean = mean_years(watch.size_m)
    chance = -math.expm1(-watch.years / mean)
    return Odds(
        energy_mt=energy_kt(watch.size_m) / 1000,
        mean_years=mean,
        chance=chance,
        of_hundred=math.floor(100 * chance + 0.5),
    )


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: the next draw in ``[0, 1)``."""
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return draw


def history(seed: int) -> list[Hit]:
    """The largest hit of the first year, and every later one that beats all before it, up to 100 million years.

    The largest in ``t`` years is rarer than once in ``T`` years with the chance ``1 − e^(−t/T)``; so the first year's has ``T = 1/(−ln u)``.
    """
    draw = _mulberry(seed)
    even = lambda: 1 - draw()  # noqa: E731 - in (0, 1], so that its logarithm exists
    year = YEARS[0]
    rare = year / max(-math.log(even()), 1e-12)
    hits = [Hit(year, size_for(rare))]
    while hits[-1].size_m < LARGEST_M:
        year -= rare * math.log(even())
        if year > YEARS[1]:
            break
        rare /= even()
        hits.append(Hit(year, size_for(rare)))
    return hits


#: The wood that fell at the Tunguska, km², and the earth's mean radius, km.
FELLED_KM2 = 2150.0
EARTH_KM = 6371.0


def one_place_years(size_m: float) -> float:
    """How often a hit at least this large lays waste one given place, if each fells as much as the Tunguska's: the earth is larger by 4πR²/A."""
    return mean_years(size_m) * 4 * math.pi * EARTH_KM**2 / FELLED_KM2
