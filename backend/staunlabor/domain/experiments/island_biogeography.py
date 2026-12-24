"""How many kinds live on an island (the page ``islands``): new ones arrive, others vanish, and where the two
balance the number stays, though the kinds change.

R. H. MacArthur and E. O. Wilson, "An Equilibrium Theory of Insular Zoogeography", *Evolution* 17, 373 (1963), read
in full: the rate at which new kinds arrive falls with the number already there and is naught when all
:data:`POOL` of the mainland are; the rate at which kinds vanish rises with it; the crossing is the number the
island settles at. A larger island lowers the second curve, a farther one the first.

**The model** (:func:`figures`, :func:`live`) is the simplest of that family, its curves straight (N. Gotelli and
G. Graves, *Null Models in Ecology*, chapter 8, figure 8.7: kinds that do not mind each other): a kind that is absent
arrives at ``i`` a year, a kind that is present vanishes at ``e``, each on its own. Then ``S* = i·P/(i + e)``, the way
there goes as ``1 − e^(−(i + e)·t)``, nine tenths of it take ``ln 10/(i + e)`` (their equation 13a), and the number goes
on scattering by the root of ``S*(1 − S*/P)``, the crossing's rate over ``i + e`` (their 17a).

**The page's numbers are chosen, not measured.** ``i`` falls with the distance as in their equation 3, ``e^(−d/D)``, by
``D`` = :data:`REACH_KM`; the angle under which an island is seen is left out. ``e`` falls with the root of the area,
which no source states so: the root is what gives twice the kinds on ten times the area at the page's start, the rule P. J.
Darlington read off the Antilles' reptiles and amphibians in 1957. :data:`ARRIVE_PER_YEAR` and :data:`VANISH_PER_YEAR`
then make nine tenths take some thirty years there, MacArthur and Wilson's guess for the birds of Krakatau.

**A year** (:func:`live`) is one throw for every kind, with the exact chances of the two-way chain over a year, so the
mean over many islands is the closed form at any step; a kind that arrives and vanishes within a year is not seen.
The dice are Mulberry32's from a seed.

**Measured** (:data:`GALAPAGOS`): the plants of thirty Galápagos islands, M. P. Johnson and P. H. Raven, *Science* 179, 893
(1973), as the R package ``faraway`` prints them (the paper itself was not read; the package ``GLMsData`` has the
same areas and numbers for 29 of them). :func:`fit` lays ``S = c·A^z`` through the logarithms by least squares.

Left out: that some kinds travel and last better than others (the real curves are hollow), that near islands save kinds
from vanishing (the rescue effect), that large ones catch more (the target effect), habitats, new kinds that arise on
the island itself, and people.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The kinds of the mainland.
POOL = 100
#: The chance a year that an absent kind arrives right off the coast, and that a kind vanishes from 1 km².
ARRIVE_PER_YEAR = 0.05
VANISH_PER_YEAR = 0.18
#: The distance over which the arrivals fall to 1/e, and the power of the area by which the losses fall.
REACH_KM = 50.0
AREA_POWER = 0.5

SMALLEST_KM2, LARGEST_KM2 = 0.1, 10_000.0
FARTHEST_KM = 300.0
MOST_YEARS = 2_000
#: The page's first dice: the year of MacArthur and Wilson's paper.
EXHIBIT_SEED = 1963

#: The Galápagos: area, km², and kinds of plants, from Baltra to Wolf, in the package's order.
GALAPAGOS = (
    (25.09, 58),
    (1.24, 31),
    (0.21, 3),
    (0.1, 25),
    (0.05, 2),
    (0.34, 18),
    (0.08, 24),
    (2.33, 10),
    (0.03, 8),
    (0.18, 2),
    (58.27, 97),
    (634.49, 93),
    (0.57, 58),
    (0.78, 5),
    (17.35, 40),
    (4669.32, 347),
    (129.49, 51),
    (0.01, 2),
    (59.56, 104),
    (17.95, 108),
    (0.23, 12),
    (4.89, 70),
    (551.62, 280),
    (572.33, 237),
    (903.82, 444),
    (24.08, 62),
    (170.92, 285),
    (1.84, 44),
    (1.24, 16),
    (2.85, 21),
)

_MASK = 0xFFFFFFFF
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Island:
    area_km2: float = 10.0
    #: From the mainland's coast.
    distance_km: float = 50.0

    def __post_init__(self) -> None:
        if not SMALLEST_KM2 <= self.area_km2 <= LARGEST_KM2:
            raise ValueError(f"an island has {SMALLEST_KM2} to {LARGEST_KM2:.0f} km²")
        if not 0 <= self.distance_km <= FARTHEST_KM:
            raise ValueError(f"an island lies 0 to {FARTHEST_KM:.0f} km off")


@dataclass(frozen=True)
class IslandFigures:
    #: A year: the chance that an absent kind arrives, and that a present one vanishes.
    arrive: float
    vanish: float
    #: The number of kinds the island settles at …
    balance: float
    #: … how many new ones arrive there in a year, as many as vanish …
    turnover: float
    #: … and by how much the number scatters about it.
    scatter: float
    #: Years to nine tenths of the way.
    ninety_years: float
    #: How many times as many kinds an island ten times as large settles at.
    tenfold: float


@dataclass(frozen=True)
class Run:
    """An island's story, year by year from 0."""

    seed: int
    #: Which kinds live there now, by number, and which arrived and vanished in the last year.
    living: tuple[int, ...]
    arrived: tuple[int, ...]
    vanished: tuple[int, ...]
    #: The number of kinds in every year, and the mean over many such islands.
    counts: tuple[int, ...]
    means: tuple[float, ...]


@dataclass(frozen=True)
class Fit:
    """``S = c·A^z`` through the logarithms."""

    c: float
    z: float


def _rates(area_km2: float, distance_km: float) -> tuple[float, float]:
    """``i`` and ``e``, a year."""
    return ARRIVE_PER_YEAR * math.exp(-distance_km / REACH_KM), VANISH_PER_YEAR / area_km2**AREA_POWER


def figures(island: Island) -> IslandFigures:
    """What the island settles at, how fast, and how much it goes on changing."""
    arrive, vanish = _rates(island.area_km2, island.distance_km)
    share = arrive / (arrive + vanish)
    more, fewer = _rates(10 * island.area_km2, island.distance_km)
    return IslandFigures(
        arrive=arrive,
        vanish=vanish,
        balance=POOL * share,
        turnover=POOL * share * vanish,
        scatter=math.sqrt(POOL * share * (1 - share)),
        ninety_years=math.log(10) / (arrive + vanish),
        tenfold=more / (more + fewer) / share,
    )


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def begin(seed: int) -> Run:
    """Year 0: nobody lives there."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    return Run(seed, (), (), (), (0,), (0.0,))


def live(island: Island, run: Run, years: int) -> Run:
    """The run gone on by ``years`` on ``island``, up to ``MOST_YEARS``: one throw a year for every kind."""
    if years < 0:
        raise ValueError("years go forward")
    arrive, vanish = _rates(island.area_km2, island.distance_km)
    both = arrive + vanish
    # Of the two-way chain's way to its balance, a year goes this part.
    gone = 1 - math.exp(-both)
    comes, goes = arrive / both * gone, vanish / both * gone
    living, arrived, vanished = set(run.living), run.arrived, run.vanished
    counts, means = list(run.counts), list(run.means)
    for _ in range(min(years, MOST_YEARS + 1 - len(counts))):
        first = (len(counts) - 1) * POOL
        thrown = [_draw(run.seed, first + kind) for kind in range(POOL)]
        arrived = tuple(k for k in range(POOL) if k not in living and thrown[k] < comes)
        vanished = tuple(k for k in range(POOL) if k in living and thrown[k] < goes)
        living = (living | set(arrived)) - set(vanished)
        counts.append(len(living))
        means.append(means[-1] + (POOL * arrive / both - means[-1]) * gone)
    return Run(run.seed, tuple(sorted(living)), arrived, vanished, tuple(counts), tuple(means))


def fit(points: tuple[tuple[float, int], ...]) -> Fit:
    """The straight line through ``(log A, log S)`` with the least squares."""
    if len(points) < 2:
        raise ValueError("a line needs two islands")
    x = [math.log(area) for area, _ in points]
    y = [math.log(kinds) for _, kinds in points]
    mid_x, mid_y = sum(x) / len(x), sum(y) / len(y)
    spread = sum((a - mid_x) ** 2 for a in x)
    z = sum((a - mid_x) * (b - mid_y) for a, b in zip(x, y, strict=True)) / spread
    return Fit(c=math.exp(mid_y - z * mid_x), z=z)
