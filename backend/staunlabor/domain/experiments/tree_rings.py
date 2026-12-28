"""The calendar in the wood (the page ``treerings``): old woods are slid along one another, ring against ring, until their patterns
agree; each fixed one carries the calendar further back.

**The match** (:func:`scan`). Baillie and Pilcher, "A Simple Crossdating Program for Tree-Ring Research", Tree-Ring Bulletin 33 (1973),
7-14. Every ring width becomes the natural logarithm of its percentage of the mean of the five widths around it (:func:`_indices`),
which takes out the slow trend of a tree growing old. At every position the two rows are correlated, ``r``, and
``t = r·√(N − 2)/√(1 − r²)`` for the ``N`` years compared weighs in how long the overlap is. Their program reports ``t`` over 3.5. It
sets negative ``t`` to naught and takes the means over the whole rows; here ``t`` keeps its sign and the means are the overlap's, as in
the paper's formula.

**The woods** (:func:`grow`) are grown by the computer, so the truth is known. Five of them, each reaching back into the next by the same
number of years. A ring's width is an ageing tree's, times the exponential of chance: one part the year's weather, the same in every
wood, one part the tree's own. ``share`` is the weather's share of the variance, and so the correlation of two single woods at the right
position. The calendar is the mean of the woods fixed so far (:func:`calendar`).

**Chance** (:func:`tail`, :func:`any_of`). How often a wrong position reaches such a ``t``: from Student's distribution, one side.
Dividing by the running mean of five ties neighbouring years together, by −0.3, −0.35, 0.1 and 0.05 one to four years apart, so the
``t`` of wrong positions spreads ``√(1 + 2·Σρ²)`` = 1.20 times as wide as the tables say (:data:`SPREAD`; derived, with Bartlett's
formula, to first order in the widths' scatter). Then over all positions, ``1 − (1 − p)ᵐ``, as if they were independent.

**What it leaves out.** Weather that lasts for years, sapwood and bark (every wood here ends with its last ring), missing and double
rings, trees of another region or species, insects and storms, the comparison by eye, and that a real calendar rests on many trees for
every year. How radiocarbon dates a wood is the page ``carbon``'s.
"""

from __future__ import annotations

import math
from collections.abc import Callable, Iterable
from dataclasses import dataclass

#: How many woods there are, the living tree among them, and the year of its last ring.
WOODS = 5
LAST_YEAR = 2025
#: The page's bounds: a wood's rings, the years two neighbours share, the weather's share, per cent, and the seed.
RINGS = (60, 160)
OVERLAP = (30, 100)
SHARE_PCT = (0, 90)
SEED = (1, 999)
#: Every wood reaches at least so many years beyond the one before.
REACH = 20
#: The fewest years of overlap tried; two at each end have no five widths around them.
LEAST = 30
EDGE = 2
#: From this t on the program of 1973 reports a match.
NOTABLE_T = 3.5
#: A ring's width, mm: of an old tree, what a sapling's has more, and over how many years that fades; the scatter of its logarithm.
OLD_MM = 0.8
YOUNG_MM = 2.2
FADES_YEARS = 50.0
SCATTER = 0.3
#: How much wider than Student's distribution the t of wrong positions spreads: √(1 + 2·(0.3² + 0.35² + 0.1² + 0.05²)).
SPREAD = math.sqrt(1.45)
#: The steps of Simpson's rule for the tail.
STEPS = 400
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Setup:
    """The woods; all four values are the page's own choice."""

    #: The rings of every wood.
    rings: int = 120
    #: The years each wood shares with the one before.
    overlap: int = 60
    #: 100·ρ: the weather's share of the variance, per cent.
    share_pct: int = 60
    #: Which trees chance grew.
    seed: int = 7

    def __post_init__(self) -> None:
        bounds = {"rings": RINGS, "overlap": OVERLAP, "share_pct": SHARE_PCT, "seed": SEED}
        for name, (low, high) in bounds.items():
            value = getattr(self, name)
            if isinstance(value, bool) or not isinstance(value, int):
                raise ValueError(f"{name} must be a whole number")
            if not low <= value <= high:
                raise ValueError(f"{name} must be {low} to {high}")
        if self.overlap > self.rings - REACH:
            raise ValueError("overlap must be 20 or more below rings")


def _normals(seed: int) -> Callable[[], float]:
    """Normally distributed numbers from the site's generator, Mulberry32, by Box and Muller's way."""
    state = seed & _MASK

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
        return ((t ^ (t >> 14)) & _MASK) / 4_294_967_296

    def normal() -> float:
        far = math.sqrt(-2 * math.log(1 - draw()))
        return far * math.cos(2 * math.pi * draw())

    return normal


def true_lag(s: Setup, wood: int) -> int:
    """How many years before the living tree's last ring the wood's last ring grew."""
    return wood * (s.rings - s.overlap)


def grow(s: Setup) -> tuple[tuple[float, ...], ...]:
    """Every wood's ring widths, mm, counted from its last ring inwards."""
    normal = _normals(s.seed)
    weather = [normal() for _ in range(true_lag(s, WOODS - 1) + s.rings)]
    common, own = math.sqrt(s.share_pct / 100), math.sqrt(1 - s.share_pct / 100)
    woods = []
    for wood in range(WOODS):
        years = weather[true_lag(s, wood) :]
        widths = []
        for ring in range(s.rings):
            aged = OLD_MM + YOUNG_MM * math.exp(-(s.rings - 1 - ring) / FADES_YEARS)
            widths.append(aged * math.exp(SCATTER * (common * years[ring] + own * normal())))
        woods.append(tuple(widths))
    return tuple(woods)


def _indices(widths: tuple[float, ...]) -> tuple[float, ...]:
    """Each width as the logarithm of its percentage of the mean of the five around it; the first is the third ring's."""
    return tuple(
        math.log(500 * widths[i] / sum(widths[i - EDGE : i + EDGE + 1])) for i in range(EDGE, len(widths) - EDGE)
    )


def _checked(s: Setup, placed: Iterable[int]) -> tuple[int, ...]:
    """The places of the woods fixed so far: the living tree at naught, each next one within the calendar before it."""
    lags = tuple(placed)
    if not 1 <= len(lags) <= WOODS or lags[0] != 0:
        raise ValueError("placed must begin with the living tree at 0 and hold 1 to 5 woods")
    for wood in range(1, len(lags)):
        if not 0 <= lags[wood] <= _reach(s, lags[:wood]) - LEAST:
            raise ValueError("every wood must overlap the calendar by 30 years or more")
    return lags


def _reach(s: Setup, placed: tuple[int, ...]) -> int:
    """How many years the calendar of the woods fixed so far has."""
    return max(placed) + s.rings


def calendar(s: Setup, placed: Iterable[int]) -> tuple[float, ...]:
    """The mean index of the woods fixed so far, year by year from the third-last ring of the living tree back."""
    lags = _checked(s, placed)
    woods = grow(s)
    held: list[list[float]] = [[] for _ in range(_reach(s, lags) - 2 * EDGE)]
    for lag, widths in zip(lags, woods, strict=False):
        for i, index in enumerate(_indices(widths)):
            held[lag + i].append(index)
    return tuple(sum(year) / len(year) for year in held)


def _correlation(xs: tuple[float, ...], ys: tuple[float, ...]) -> float:
    n = len(xs)
    x_mean, y_mean = sum(xs) / n, sum(ys) / n
    both = sum((x - x_mean) * (y - y_mean) for x, y in zip(xs, ys, strict=True))
    return both / math.sqrt(sum((x - x_mean) ** 2 for x in xs) * sum((y - y_mean) ** 2 for y in ys))


@dataclass(frozen=True)
class Match:
    """The wood in hand at one position."""

    #: How many years before the living tree's last ring its last ring lies.
    lag: int
    #: N: the years compared.
    compared: int
    #: How well the two rows go together, −1 to 1.
    r: float
    t: float


def scan(s: Setup, placed: Iterable[int]) -> tuple[Match, ...]:
    """The next wood at every position along the calendar of those fixed so far, the latest first."""
    lags = _checked(s, placed)
    if len(lags) == WOODS:
        raise ValueError("every wood is fixed")
    held = calendar(s, lags)
    wood = _indices(grow(s)[len(lags)])
    found = []
    for lag in range(_reach(s, lags) - LEAST + 1):
        beside = held[lag : lag + len(wood)]
        r = _correlation(beside, wood[: len(beside)])
        found.append(Match(lag, len(beside), r, r * math.sqrt(len(beside) - 2) / math.sqrt(1 - r * r)))
    return tuple(found)


def tail(t: float, freedom: int) -> float:
    """How often Student's t is ``t`` or more: with ``t = √ν·tan θ`` its density goes as ``cos^(ν−1) θ``."""

    def area(low: float, high: float) -> float:
        step = (high - low) / STEPS
        ends = math.cos(low) ** (freedom - 1) + math.cos(high) ** (freedom - 1)
        inner = sum((4 if k % 2 else 2) * math.cos(low + k * step) ** (freedom - 1) for k in range(1, STEPS))
        return (ends + inner) * step / 3

    beyond = area(math.atan(abs(t) / math.sqrt(freedom)), math.pi / 2) / area(0, math.pi / 2) / 2
    return beyond if t >= 0 else 1 - beyond


def any_of(p: float, tries: int) -> float:
    """How often at least one of so many independent tries comes in, each with the chance ``p``."""
    return -math.expm1(tries * math.log1p(-p))


@dataclass(frozen=True)
class RingFigures:
    """The wood in hand where it lies, against all other positions."""

    match: Match
    #: The position with the highest t.
    best: Match
    #: How many positions there are.
    positions: int
    #: How often one wrong position reaches this t, and how often any of them all does.
    chance_one: float
    chance_any: float


def figures(s: Setup, placed: Iterable[int], lag: int) -> RingFigures:
    """The page's numbers for the next wood with its last ring ``lag`` years before the living tree's."""
    found = scan(s, placed)
    if isinstance(lag, bool) or not isinstance(lag, int) or not 0 <= lag < len(found):
        raise ValueError("lag must be a whole number within the positions tried")
    here = found[lag]
    one = tail(here.t / SPREAD, here.compared - 2)
    return RingFigures(
        match=here,
        best=max(found, key=lambda match: match.t),
        positions=len(found),
        chance_one=one,
        chance_any=any_of(one, len(found)),
    )
