"""The sunflower's spirals: a head of florets, each one turned by the same angle
from the one before, the spirals the eye counts on it, and how that angle comes
about.

**The head** (Vogel's model of 1979, as Prusinkiewicz and Lindenmayer, *The
Algorithmic Beauty of Plants*, eq. 4.1, and English Wikipedia's "Fermat's spiral"
give it): floret ``n`` stands at ``r = c·√n`` and ``θ = n·α``. The square root
gives every floret the same area, ``π·c²``. Lengths are in units of ``c``. The
golden angle ``360°·(1 − 1/φ) = 180°·(3 − √5) = 137.5078°`` (Wikipedia, "Golden
angle") fills the head evenly; the model does not say why a plant has it.

**The spirals** (:func:`figures`). Florets ``n`` and ``n − m`` belong to the same of
``m`` spirals, whatever ``m`` is; the eye follows the sets whose neighbours stand
closest. So at the rim of a head of ``N`` florets the two sets are the two ``m``
with the least distance from floret ``N`` to floret ``N − m``, the second not on the
first one's ray. A second set more than twice as far apart is not seen as spirals:
between the arms of the first stand gaps. Swinton, Ochu and the MSI Turing's
Sunflower Consortium (2016) say it of real heads: such counts are a subjective
visual process, their theory a lattice's.

**The room** (:func:`nearest`). The smallest distance between any two florets of the
head, as a share of the honeycomb's ``√(2π/√3)·c``, the most that florets of this
area could keep on a plane. For a given ``m`` the squared distance
``2n − m − 2·√(n(n − m))·cos β``, ``β`` the turn between the two, is convex in ``n`` and
least at ``n = (m/2)·(1 + 1/|sin β|)``, so one pass over ``m`` finds it.

**The angle by itself** (:func:`settle`), after Douady and Couder (J. theor. Biol.
178, 255, 1996, "The Simulation"): elements appear one per period on a circle, each
where the repulsion ``Σ 1/d³`` of the earlier ones is least, and move outward, by the
factor ``e^G`` a period. With ``G`` falling from 1 to 0.01 "in a characteristic time of
six plastochrones" they found 137.47° and the spirals (13, 21). How ``G`` falls is our
reading: ``G = 0.01 + 0.99·e^(−k/6)``.

**What it leaves out**: florets of different size, a bulging head, the order in which
a real head grows (its outermost florets are the oldest: ``n`` counts against their
age), and everything a real head gets wrong; :data:`COUNTED` keeps how often that is.

Pure functions over floats, the standard library only.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

__all__ = [
    "COUNTED",
    "GOLDEN_DEG",
    "HONEYCOMB",
    "LUCAS_DEG",
    "MOST_FLORETS",
    "Head",
    "HeadFigures",
    "Nearest",
    "Spirals",
    "apart",
    "figures",
    "nearest",
    "settle",
]

#: The golden angle, ``180°·(3 − √5)``, and the one that gives the Lucas numbers
#: 11, 18, 29, 47 (Douady and Couder's 99.502°): ``360°/(3 + 1/φ)``.
GOLDEN_DEG = 180 * (3 - math.sqrt(5))
LUCAS_DEG = 360 / (3 + 2 / (1 + math.sqrt(5)))
#: How far apart florets of the area ``π·c²`` stand at best, in ``c``: a honeycomb.
HONEYCOMB = math.sqrt(2 * math.pi / math.sqrt(3))
LEAST_FLORETS = 10
MOST_FLORETS = 1_500
#: A second set of spirals is seen if its florets are at most so many times as far apart.
SEEN = 2.0

#: Counted on real heads: Swinton et al. 2016, Table 1, the authors' own counts,
#: 768 in all: a Fibonacci number, twice one, a Lucas number, one of the series
#: 1, 4, 5, 9, one less than a Fibonacci number, one more, any other.
COUNTED = (565, 25, 41, 1, 49, 17, 70)

#: Douady and Couder's run: ``G`` at the start and at the end, the periods it falls in.
_G_START, _G_END, _FALLS_IN = 1.0, 0.01, 6.0
#: Earlier elements that still push, places tried on the circle, and how finely the best is found.
_PUSHING, _PLACES, _FINE = 50, 360, 1e-7
#: A place is better only by more than this, so the first of two equal ones is taken.
_BETTER = 1 - 1e-9


@dataclass(frozen=True)
class Head:
    """A head: the turn from floret to floret and how many there are."""

    angle_deg: float = GOLDEN_DEG
    florets: int = 500

    def __post_init__(self) -> None:
        if not 90 <= self.angle_deg <= 180:
            raise ValueError("florets are turned by 90 to 180 degrees")
        if not LEAST_FLORETS <= self.florets <= MOST_FLORETS or self.florets != int(self.florets):
            raise ValueError(f"a head has {LEAST_FLORETS} to {MOST_FLORETS} florets")


@dataclass(frozen=True)
class Spirals:
    """One set of spirals at the rim: how many, how far each step along one turns
    (part of a full turn, positive anticlockwise on the way out, 0 a straight
    spoke) and how far apart its florets are, in ``c``."""

    count: int
    turn: float
    apart: float


@dataclass(frozen=True)
class Nearest:
    """The two florets closest together: their distance in ``c``, the outer one's
    number, and how many numbers further in the other stands."""

    apart: float
    floret: int
    back: int


@dataclass(frozen=True)
class HeadFigures:
    nearest: Nearest
    #: The nearest two's distance as a share of the honeycomb's.
    room: float
    first: Spirals
    #: None where only one set is seen, gaps between its arms.
    second: Spirals | None


def _turn(m: int, angle_deg: float) -> tuple[int, float]:
    """The whole turns nearest to ``m`` steps, and what is left over, −½ to ½ of a turn."""
    turns = m * angle_deg / 360
    whole = math.floor(turns + 0.5)
    return whole, turns - whole


def apart(n: int, m: int, angle_deg: float) -> float:
    """How far floret ``n`` stands from floret ``n − m``, in ``c`` (the law of cosines)."""
    if not 1 <= m < n:
        raise ValueError("the other floret stands further in")
    _, left = _turn(m, angle_deg)
    return math.sqrt(2 * n - m - 2 * math.sqrt(n * (n - m)) * math.cos(2 * math.pi * left))


def nearest(head: Head) -> Nearest:
    """The two florets of the head that stand closest together."""
    best: Nearest | None = None
    for m in range(1, head.florets):
        turn = 2 * math.pi * _turn(m, head.angle_deg)[1]
        n = m + 1
        if math.cos(turn) > 0:
            # Where the distance is least, were florets counted in fractions.
            at = m / 2 * (1 + 1 / max(abs(math.sin(turn)), 1e-12))
            n = min(head.florets, max(n, math.floor(at)))
        for floret in (n, min(head.florets, n + 1)):
            d = apart(floret, m, head.angle_deg)
            if best is None or d < best.apart:
                best = Nearest(d, floret, m)
    if best is None:  # pragma: no cover - a head has ten florets at least
        raise ValueError("a head needs two florets")
    return best


def _spirals(head: Head) -> tuple[Spirals, Spirals | None]:
    """The two sets of spirals the eye follows at the rim."""
    sets = sorted((apart(head.florets, m, head.angle_deg), m) for m in range(1, head.florets))
    d, m = sets[0]
    whole, left = _turn(m, head.angle_deg)
    first = Spirals(m, left, d)
    for far, k in sets[1:]:
        if far > SEEN * d:
            break
        turns, rest = _turn(k, head.angle_deg)
        # Every second floret of the same arm is no other set.
        if turns * m != whole * k:
            return first, Spirals(k, rest, far)
    return first, None


def figures(head: Head) -> HeadFigures:
    """What the page shows of a head."""
    tight = nearest(head)
    first, second = _spirals(head)
    return HeadFigures(tight, tight.apart / HONEYCOMB, first, second)


def settle(count: int) -> list[float]:
    """The turns, in degrees, from each of ``count`` elements to the next, every one
    put where the earlier ones push it least, ``G`` falling from 1 to 0.01."""
    if not 2 <= count <= 200:
        raise ValueError("2 to 200 elements are followed")
    places: list[tuple[float, float]] = [(0.0, 0.0)]
    turns: list[float] = []
    for k in range(1, count):
        g = _G_END + (_G_START - _G_END) * math.exp(-k / _FALLS_IN)
        places = [(out + g, at) for out, at in places[-_PUSHING:]]
        last = places[-1][1]
        pushing = [(math.exp(out), at) for out, at in places]
        at = _calmest(pushing, last)
        turns.append(math.degrees(at - last) % 360)
        places.append((0.0, at))
    return turns


def _calmest(pushing: list[tuple[float, float]], last: float) -> float:
    """The place on the circle where ``Σ 1/d³`` is least: the best of 360, then
    closed in on by halves."""

    def push(at: float) -> float:
        total = 0.0
        for r, other in pushing:
            d2 = 1 + r * r - 2 * r * math.cos(at - other)
            total += 1 / (d2 * math.sqrt(d2))
        return total

    width = 2 * math.pi / _PLACES
    best, least = last + width, push(last + width)
    for i in range(2, _PLACES):
        here = push(last + i * width)
        if here < least * _BETTER:
            best, least = last + i * width, here
    while width > _FINE:
        width /= 2
        for at in (best - width, best + width):
            here = push(at)
            if here < least:
                best, least = at, here
    return best
