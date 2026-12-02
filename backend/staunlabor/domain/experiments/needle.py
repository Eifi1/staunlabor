"""Buffon's needle: needles dropped on a floor of parallel lines, and π out of how many cross one.

The exhibit is a floor ruled with parallel lines and a box of needles. Drop
them, count the needles that lie across a line, and twice the needles over
the crossings is close to π, the more needles the closer.

**Why π.** A needle of length ``l`` on lines ``d`` apart (``l ≤ d``) crosses
one with the chance ``P = 2l/(πd)``: its centre must lie within ``(l/2)·sin θ``
of a line, ``θ`` its angle to the lines, and the average of ``sin θ`` over all
directions is ``2/π``. Turned round, ``π ≈ 2l·N/(d·C)`` from ``N`` needles and
``C`` crossings. A longer needle (``l > d``) can cross several lines; the share
of needles crossing at least one is then Buffon's long-needle formula, and the
crossings counted one by one still average ``2l/(πd)`` per needle (Barbier,
"Buffon's noodle"), so the same estimate holds for any length when every
crossing is counted.

**How wide it scatters.** ``C`` is a sum of ``N`` independent needles' counts,
so it scatters by ``s·√N`` around ``N·m``, with ``m = 2l/(πd)`` and ``s²`` the
variance of one needle's count: ``P(1 − P)`` for a short needle, and for a long
one the integral over the angle of the count's square, worked out here in
closed form band by band (a needle whose span across the lines is ``x`` crosses
``⌊x⌋`` lines, or one more with the chance ``x − ⌊x⌋``). The estimate scatters
by the same share, ``π·s/(m·√N)`` to first order: a tenth as wide for a
hundred times the needles. For few needles it scatters wider, and more above
π than below, which the first order leaves out.

**How it is computed.** Lengths in line spacings: the lines at every whole
``y``, the needle ``λ = l/d`` long. Each needle draws its centre on a floor of
:data:`FLOOR_WIDTH` × :data:`FLOOR_STRIPS` spacings and its direction from a
seeded generator, Mulberry32, whose 32-bit integer steps a browser repeats bit
for bit, so a seed is the same throw in the engine, the tests and the page.
The direction takes **no π**: a point is drawn in the square from −1 to 1 and
kept once it lies inside the circle of radius one, and the needle points
where it lies (the way to draw a direction that Siegrist's notes ask for and
Szyszkowicz proposes). A needle's crossings are the whole numbers between its
two ends' heights. The centres along the lines only place the needle in the
drawing.

**What it leaves out.** Needles that bounce, roll or land on each other; a
floor whose lines have a width, or whose strips are not all alike; a hand that
does not throw at random (Lazzarini's 1901 run, the page's story, is suspected
of exactly that). The drawing clips the needles at the floor's edge; the count
does not.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

#: The exhibit's needles: as long as the lines are apart.
EXHIBIT_RATIO = 1.0
#: The page's first throw: the year Buffon's solution was printed.
EXHIBIT_SEED = 1777
#: The shortest and longest needle the page offers, in line spacings.
SHORTEST = 0.2
LONGEST = 3.0
#: The most needles on the floor at once.
MOST_NEEDLES = 100_000
#: The floor the centres fall on, in line spacings: nine wide, six strips tall.
FLOOR_WIDTH = 9
FLOOR_STRIPS = 6

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Needle:
    """Where one needle lies: its centre (``x`` along the lines, ``y`` across
    them, in spacings) and the unit vector it points along."""

    x: float
    y: float
    dx: float
    dy: float


@dataclass(frozen=True)
class Drop:
    """Needles of one length dropped from one seed, and their count."""

    needles: tuple[Needle, ...]
    #: Each needle's crossings, in the order they fell.
    crossings: tuple[int, ...]
    #: The needles that cross at least one line, and all crossings.
    hits: int
    total: int


@dataclass(frozen=True)
class Figures:
    """What a needle of one length does on average."""

    #: The chance it crosses at least one line.
    share: float
    #: Its crossings on average, ``2λ/π``, and their variance.
    mean: float
    variance: float
    #: The estimate's spread from one needle, ``π·s/m``; ``N`` needles scatter
    #: by this over ``√N``.
    spread_one: float


def _ratio(ratio: float) -> None:
    if not 0 < ratio <= LONGEST:
        raise ValueError(f"a needle is longer than nothing and at most {LONGEST} line spacings")


def _count(needles: int) -> None:
    if not 1 <= needles <= MOST_NEEDLES:
        raise ValueError(f"a throw is 1 to {MOST_NEEDLES} needles")


def _seeded(seed: int) -> None:
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``: draws in ``[0, 1)``, one after the other."""
    state = seed
    while True:
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296


def uniforms(seed: int, count: int) -> tuple[float, ...]:
    """The first ``count`` draws from ``seed``: the generator the page repeats."""
    _seeded(seed)
    if not 0 <= count <= 10 * MOST_NEEDLES:
        raise ValueError("too many draws")
    draws = _draws(seed)
    return tuple(next(draws) for _ in range(count))


def needles(count: int, seed: int) -> tuple[Needle, ...]:
    """``count`` needles from ``seed``: a centre (two draws), then pairs of
    draws until the point they make lies inside the unit circle, which gives
    the direction. The same needles for every length."""
    _count(count)
    _seeded(seed)
    draws = _draws(seed)
    out = []
    for _ in range(count):
        x = next(draws) * FLOOR_WIDTH
        y = next(draws) * FLOOR_STRIPS
        while True:
            a = 2 * next(draws) - 1
            b = 2 * next(draws) - 1
            s = a * a + b * b
            if 0 < s < 1:
                break
        r = math.sqrt(s)
        out.append(Needle(x=x, y=y, dx=a / r, dy=b / r))
    return tuple(out)


def crossings(needle: Needle, ratio: float) -> int:
    """The lines a needle ``ratio`` spacings long crosses: the whole numbers
    between its two ends' heights."""
    half = 0.5 * ratio * abs(needle.dy)
    return math.floor(needle.y + half) - math.ceil(needle.y - half) + 1


def drop(ratio: float, count: int, seed: int) -> Drop:
    """``count`` needles ``ratio`` spacings long from ``seed``."""
    _ratio(ratio)
    laid = needles(count, seed)
    counts = tuple(crossings(n, ratio) for n in laid)
    return Drop(needles=laid, crossings=counts, hits=sum(1 for c in counts if c > 0), total=sum(counts))


def estimate(ratio: float, count: int, crossed: int) -> float:
    """π as the needles say it: ``2λN/C``."""
    _ratio(ratio)
    if count < 1 or crossed < 1:
        raise ValueError("an estimate needs needles and at least one crossing")
    return 2 * ratio * count / crossed


def share(ratio: float) -> float:
    """The chance a needle crosses at least one line: ``2λ/π`` up to one
    spacing, and for a longer one ``2λ/π − (2/π)(√(λ² − 1) + arcsin(1/λ)) + 1``,
    Buffon's long-needle formula."""
    _ratio(ratio)
    if ratio <= 1:
        return 2 * ratio / math.pi
    return 2 * ratio / math.pi - 2 / math.pi * (math.sqrt(ratio * ratio - 1) + math.asin(1 / ratio)) + 1


def mean(ratio: float) -> float:
    """A needle's crossings on average, ``2λ/π``, for any length."""
    _ratio(ratio)
    return 2 * ratio / math.pi


def variance(ratio: float) -> float:
    """The variance of one needle's crossings. A needle at the angle ``θ``
    spans ``x = λ·sin θ`` across the lines and crosses ``m = ⌊x⌋`` of them, or
    ``m + 1`` with the chance ``x − m``, so its square averages
    ``(2m + 1)·x − m(m + 1)``; that integrated over ``θ`` band by band, where
    ``m`` stands still, from ``arcsin(m/λ)`` to ``arcsin((m + 1)/λ)``."""
    _ratio(ratio)
    edges = [math.asin(min(1.0, k / ratio)) for k in range(math.floor(ratio) + 2)]
    square = 0.0
    for m in range(math.floor(ratio) + 1):
        lo, hi = edges[m], edges[m + 1]
        square += (2 * m + 1) * ratio * (math.cos(lo) - math.cos(hi)) - m * (m + 1) * (hi - lo)
    square *= 2 / math.pi
    return square - mean(ratio) ** 2


def spread(ratio: float, count: int) -> float:
    """How far ``count`` needles' estimate lies from π, one standard
    deviation, to first order: ``π·s/(m·√N)``."""
    _count(count)
    return figures(ratio).spread_one / math.sqrt(count)


def figures(ratio: float) -> Figures:
    m, v = mean(ratio), variance(ratio)
    return Figures(share=share(ratio), mean=m, variance=v, spread_one=math.pi * math.sqrt(v) / m)
