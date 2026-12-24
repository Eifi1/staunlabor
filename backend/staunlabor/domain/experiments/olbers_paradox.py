"""Why the night is black: how far one has to see before every line of sight ends on something, among the trunks of a
forest and among the stars of the sky, and how far starlight has had time to come.

The page (``nightdark``) lets the reader look into a forest that grows deeper, until trunks stand in every direction,
and then into a sky whose light has been under way for longer and longer.

**The free line of sight** (:func:`free_view`). Things of cross-section ``σ``, scattered at random, ``n`` to a volume,
stop a straight line after ``ℓ = 1/(n·σ)`` on average (Wikipedia, "Mean free path"). A star is met as a disc, ``σ =
π·R²``. In a forest one looks out level, so the trunks count per area and by their breadth ``d``: ``ℓ = 1/(n·d)``, the
same reasoning with one dimension less.

**The share covered** (:func:`covered`): ``1 − e^(−x)`` with ``x = r/ℓ`` for all that stands nearer than ``r``, the
Beer-Lambert law of the same article.

**The shells** (:func:`shells`). In shells of equal thickness round the eye the number of stars grows as the square of
the distance and each one's area in the sky falls as its square: every shell offers the same area, and what the nearer
ones hide of it is the only difference.

**The stars** (:func:`suns_per_m3`). Three ways to strew them, evenly and without end, all as large as the sun:

* ``mean``: the mass of all stars per volume today, 2.97·10⁸ suns' masses per cubic megaparsec (S. P. Driver et al.,
  "Galaxy And Mass Assembly (GAMA): Data Release 4", MNRAS 2022, arXiv:2203.08539), put into suns;
* ``near``: 0.14 stars per cubic parsec, as round the sun (Wikipedia, "Stellar density"), as if that went on for ever;
* ``kelvin``: a thousand million suns in a ball of 3.09·10¹⁶ km, Lord Kelvin's reckoning of 1901 (*Baltimore Lectures*,
  1904, lecture XVI and appendix D).

**The time.** Light comes a light year in a year, so ``r`` in light years is the time it has been under way. The age of
the universe is 13.787 thousand million years (Planck 2018, by Wikipedia's "Age of the universe").

**The light** (:func:`figures`, ``suns``). A star's disc is as bright at any distance, so the covered share of the sky
shines as the sun's face does; the whole sky has room for ``4·(AU/R)²`` suns.

**The pictures.** :func:`trunks` draws a forest of a seed (Mulberry32), 60° wide, trunk by trunk from the nearest, and
keeps of each what is not hidden; :func:`star_field` a patch of sky, whose stars are drawn far too large (a radius of
24 on 400 × 230 at one free line of sight), which changes their number and not the share they cover. Both wrap round
their edges, so the share is as ``1 − e^(−x)`` has it on average.

**What it leaves out.** That stars gather in galaxies and galaxies in clusters, which leaves more gaps; that they are
of many sizes, giants and dwarfs; that each burns for a limited time; that space expands, which reddens and thins the
light (P. S. Wesson, ApJ 367, 399, 1991: by a factor of about 3 to 4 for most models, at 510 nm); dust; and that light
from the edge comes from places now farther off than the time it took.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass
from functools import cache
from typing import Literal

Place = Literal["forest", "sky"]
Stars = Literal["mean", "near", "kelvin"]
PLACES: tuple[Place, ...] = ("forest", "sky")
STARS: tuple[Stars, ...] = ("mean", "near", "kelvin")

#: The sun's radius and its distance, m; a parsec and a light year, m.
SUN_M = 6.957e8
AU_M = 1.495978707e11
PARSEC_M = 3.0856775814913673e16
LIGHT_YEAR_M = 9.4607304725808e15
#: Suns' masses in stars per cubic megaparsec; stars per cubic parsec round the sun; Kelvin's suns and his ball, km.
MEAN_PER_MPC3 = 2.97e8
NEAR_PER_PC3 = 0.14
KELVIN_SUNS = 1e9
KELVIN_KM = 3.09e16
#: The age of the universe, years.
AGE_YR = 13.787e9

#: The sliders' ends: trees per hectare, trunks in cm, the forest's depth in m, the light's time in years.
TREES_HA = (100.0, 1500.0)
TRUNK_CM = (10.0, 80.0)
DEPTH_M = (5.0, 300.0)
YEARS = (1e9, 1e26)
#: The largest seed.
MOST_SEED = 2**32 - 1

#: The forest's picture: how wide one looks, rad.
VIEW_RAD = math.pi / 3
#: The patch of sky, in units of the drawing, and a star's radius there at one free line of sight.
PATCH = (400.0, 230.0)
STAR_AT_ONE = 24.0
#: How many free lines of sight the patch is drawn to; farther out it is drawn full (0.7 % would be left).
PATCH_REACH = 5.0
#: The points the patch's share is counted on lie this far apart.
GRID = 5

_STEP = 0x6D2B79F5
_WORD = 0xFFFFFFFF


@dataclass(frozen=True)
class Setup:
    """Where one looks, and how far."""

    place: Place = "forest"
    trees_ha: float = 500.0
    trunk_cm: float = 30.0
    depth_m: float = 40.0
    stars: Stars = "mean"
    #: How long light has been under way, years.
    years: float = AGE_YR
    seed: int = 267

    def __post_init__(self) -> None:
        if self.place not in PLACES:
            raise ValueError("one looks into the forest or into the sky")
        if self.stars not in STARS:
            raise ValueError("the stars stand as on average, as round the sun or as Kelvin had them")
        if not TREES_HA[0] <= self.trees_ha <= TREES_HA[1]:
            raise ValueError("a forest has 100 to 1500 trees per hectare")
        if not TRUNK_CM[0] <= self.trunk_cm <= TRUNK_CM[1]:
            raise ValueError("a trunk is 10 to 80 cm across")
        if not DEPTH_M[0] <= self.depth_m <= DEPTH_M[1]:
            raise ValueError("the forest is 5 to 300 m deep")
        if not YEARS[0] <= self.years <= YEARS[1]:
            raise ValueError("light is under way for 10⁹ to 10²⁶ years")
        if isinstance(self.seed, bool) or not isinstance(self.seed, int) or not 0 <= self.seed <= MOST_SEED:
            raise ValueError("a seed is a whole number below 2³²")


@dataclass(frozen=True)
class Figures:
    """The page's numbers. Lengths are metres in the forest and light years in the sky."""

    #: The free line of sight, and how far one sees.
    free: float
    reach: float
    #: How many free lines of sight that is.
    lengths: float
    #: The share of all directions that end on something.
    covered: float
    #: The same share counted in the picture that is drawn.
    drawn: float
    #: Where 99 % of all lines of sight have ended.
    closed: float
    #: The sky only, naught in the forest: the free line of sight over the way light has come since the beginning,
    #: and the light of the whole sky in suns.
    ages: float
    suns: float


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32: numbers from 0 up to 1."""
    state = seed
    while True:
        state = (state + _STEP) & _WORD
        t = ((state ^ (state >> 15)) * (state | 1)) & _WORD
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _WORD)) & _WORD
        yield ((t ^ (t >> 14)) & _WORD) / 2**32


def suns_per_m3(stars: Stars) -> float:
    """How many suns there are to a cubic metre."""
    if stars == "mean":
        return MEAN_PER_MPC3 / (1e6 * PARSEC_M) ** 3
    if stars == "near":
        return NEAR_PER_PC3 / PARSEC_M**3
    return KELVIN_SUNS / (4 / 3 * math.pi * (KELVIN_KM * 1000) ** 3)


def free_view(s: Setup) -> float:
    """The mean way of a line of sight to the first trunk, m, or to the first star, light years."""
    if s.place == "forest":
        return 1e6 / (s.trees_ha * s.trunk_cm)
    return 1 / (suns_per_m3(s.stars) * math.pi * SUN_M**2) / LIGHT_YEAR_M


def covered(lengths: float) -> float:
    """The share of all lines of sight that have ended after ``lengths`` free lines of sight."""
    return -math.expm1(-lengths)


def shells(count: int, thickness: float) -> list[tuple[float, float]]:
    """For each shell, from the nearest, in shares of the whole sky: what its stars would cover if none hid another,
    and what they newly cover."""
    return [(thickness, covered(k * thickness) - covered((k - 1) * thickness)) for k in range(1, count + 1)]


def trunks(s: Setup) -> list[tuple[float, float, float]]:
    """What one sees of the trunks: from, to (rad, across the picture) and how far off, m, the nearest first."""
    draws = _draws(s.seed)
    gaps = [(0.0, VIEW_RAD)]
    seen: list[tuple[float, float, float]] = []
    total = 0.0
    while gaps:
        total -= math.log(1 - next(draws))
        r = math.sqrt(2e4 * total / (s.trees_ha * VIEW_RAD))
        middle = next(draws) * VIEW_RAD
        if r > s.depth_m:
            break
        half = min(s.trunk_cm / 100 / r, VIEW_RAD) / 2
        for shift in (-VIEW_RAD, 0.0, VIEW_RAD):
            low, high = middle - half + shift, middle + half + shift
            if high <= 0 or low >= VIEW_RAD:
                continue
            left: list[tuple[float, float]] = []
            for a, b in gaps:
                if high <= a or low >= b:
                    left.append((a, b))
                    continue
                seen.append((max(a, low), min(b, high), r))
                if a < low:
                    left.append((a, low))
                if high < b:
                    left.append((high, b))
            gaps = left
    return seen


@cache
def star_field(seed: int) -> tuple[tuple[float, float, float], ...]:
    """The patch's stars, the nearest first: how far off, in free lines of sight, and where."""
    draws = _draws(seed)
    per_cube = PATCH[0] * PATCH[1] / (3 * math.pi * STAR_AT_ONE**2)
    stars: list[tuple[float, float, float]] = []
    total = 0.0
    while True:
        total -= math.log(1 - next(draws))
        far = math.cbrt(total / per_cube)
        if far > PATCH_REACH:
            return tuple(stars)
        stars.append((far, next(draws) * PATCH[0], next(draws) * PATCH[1]))


@cache
def patch_ends(seed: int) -> tuple[float, ...]:
    """For each point of a net over the patch how far off the first star in its way is, in free lines of sight."""
    columns, rows = int(PATCH[0] / GRID), int(PATCH[1] / GRID)
    ends = [math.inf] * (columns * rows)
    for far, x, y in star_field(seed):
        radius = STAR_AT_ONE / far
        reach = math.ceil(radius / GRID)
        for i in range(-min(reach, columns // 2), min(reach, columns // 2) + 1):
            for j in range(-min(reach, rows // 2), min(reach, rows // 2) + 1):
                column, row = math.floor(x / GRID) + i, math.floor(y / GRID) + j
                if ((column + 0.5) * GRID - x) ** 2 + ((row + 0.5) * GRID - y) ** 2 > radius**2:
                    continue
                at = (row % rows) * columns + column % columns
                if far < ends[at]:
                    ends[at] = far
    return tuple(ends)


def _drawn(s: Setup, lengths: float) -> float:
    if s.place == "forest":
        return sum(b - a for a, b, _ in trunks(s)) / VIEW_RAD
    if lengths >= PATCH_REACH:
        return 1.0
    ends = patch_ends(s.seed)
    return sum(1 for far in ends if far <= lengths) / len(ends)


def figures(s: Setup) -> Figures:
    """The page's numbers."""
    sky = s.place == "sky"
    free = free_view(s)
    reach = s.years if sky else s.depth_m
    lengths = reach / free
    share = covered(lengths)
    return Figures(
        free=free,
        reach=reach,
        lengths=lengths,
        covered=share,
        drawn=_drawn(s, lengths),
        closed=free * math.log(100),
        ages=free / AGE_YR if sky else 0.0,
        suns=share * 4 * (AU_M / SUN_M) ** 2 if sky else 0.0,
    )
