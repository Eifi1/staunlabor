"""How many are calling out there? Frank Drake's product of seven factors, first
with one guess for each, then with the whole range in which each could lie.

**The product** (:func:`civilizations`). ``N = R∗·fp·ne·fl·fi·fc·L``: how many
civilizations in the Milky Way send signals one could notice now. The stars
formed a year, the share of them with planets, the habitable planets of such a
star, the shares of these with life, with intelligence, with signals, and the
years the signals last (Wikipedia, "Drake equation"). The page starts with the
lowest guesses of the meeting at Green Bank in 1961, as that article lists them:
N = 20; its highest give 50 million.

**The ranges** (:data:`RANGES`, :func:`life_power`). A. Sandberg, E. Drexler and
T. Ord, *Dissolving the Fermi Paradox* (arXiv:1806.02404, 2018), a preprint,
table 1: six factors are log-uniform, every power of ten in the range as
credible as the next; for life they take a rate ``r`` of beginnings a planet, log-normal
about 1 with a standard deviation of 50 powers of ten, and ``fl = 1 − e^(−r)``.
Here that deviation is the reader's, ``spread``, from 0 to 50. These ranges are
the authors' judgement of what is known, not a measurement, and so is
everything drawn from them.

**The chance of an answer** (:func:`share_below`). In powers of ten the product
is a sum. The sum of the six uniform ones has a distribution in closed form
(inclusion and exclusion over their widths, :func:`_six_below`); the seventh is
integrated over by Simpson's rule. The paper drew at random; this is the same
model without the chance in it. It gives the paper's 52 % below one, its median
0.32 and its mean of 27 million within rounding; for less than 10⁻¹⁰ it gives
39 % where the paper says "nearly 38 %".

**The draws** (:func:`draw`). Seven factors by the seeded generator the other
exhibits use (Mulberry32) and Box and Muller's normal numbers; every draw has a
generator of its own, so the thousandth needs none before it.

**What it leaves out.** Any dependence between the factors (life that travels,
bursts that sterilise a region); what is learnt from having heard nothing, which
the paper treats after this; distance and the reach of telescopes; galaxies
other than ours, but for the threshold 10⁻¹⁰, which is the paper's. N is an
expected number: one below one means that a galaxy like ours has on average less
than one civilization, not that it has a part of one.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import astuple, dataclass
from itertools import product

#: The lowest and highest power of ten of the six factors drawn log-uniformly, in the
#: product's order without life: R∗, fp, ne, fi, fc, L (Sandberg et al. 2018, table 1).
RANGES = ((0, 2), (-1, 0), (-1, 0), (-3, 0), (-2, 0), (2, 10))
#: The place of life's share among the seven.
LIFE = 3
#: The spread of life's rate in the paper, powers of ten; the slider's ends.
SPREAD = 50.0
SPREADS = (0.0, 50.0)
#: Below this N the paper calls us alone in the observable universe, as a power of ten.
UNIVERSE_POWER = -10.0
#: The columns the draws fall into, up to 10^16, and how many powers of ten one is
#: wide, by the spread up to which it is used.
COLUMNS = 32
TOP_POWER = 16
WIDTHS = ((4.0, 1), (15.0, 2), (50.0, 4))
#: The most draws the page makes.
MOST_DRAWS = 10_000

#: How far out the normal curve is followed, in standard deviations, and Simpson's steps.
REACH = 8.0
STEPS = 2000
#: A quantile is halved down to this many powers of ten.
FINE = 1e-7
#: Below this power 1 − e^(−r) is r to the last digit.
SMALL_POWER = -17.0


@dataclass(frozen=True)
class Guess:
    """One number for each factor; the start is Green Bank's lowest of 1961."""

    #: R∗: stars formed a year.
    rate: float = 1.0
    #: fp: the share of the stars with planets.
    planets: float = 0.2
    #: ne: habitable planets of such a star.
    habitable: float = 1.0
    #: fl, fi, fc: the shares with life, with intelligence, with signals.
    life: float = 1.0
    mind: float = 1.0
    signal: float = 0.1
    #: L: how many years the signals last.
    years: float = 1000.0

    def __post_init__(self) -> None:
        for (name, (low, high)), value in zip(BOUNDS.items(), astuple(self), strict=True):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


#: The sliders' ends: the paper's ranges, wider for the habitable planets (Green Bank
#: said up to five) and for life down to one planet in a hundred million.
BOUNDS = {
    "rate": (1.0, 100.0),
    "planets": (0.1, 1.0),
    "habitable": (0.1, 10.0),
    "life": (1e-8, 1.0),
    "mind": (0.001, 1.0),
    "signal": (0.01, 1.0),
    "years": (100.0, 1e10),
}


@dataclass(frozen=True)
class Odds:
    """What the ranges say of N at one spread."""

    #: The credence that N is below one, and below 10^-10.
    below_one: float
    below_universe: float
    #: The middle N, the mean one, and the powers of ten that cut off a tenth on either side.
    median: float
    mean: float
    low_power: float
    high_power: float


def civilizations(guess: Guess) -> float:
    """``N = R∗·fp·ne·fl·fi·fc·L`` for one guess each."""
    return math.prod(astuple(guess))


def _check(spread: float) -> None:
    low, high = SPREADS
    if not (math.isfinite(spread) and low <= spread <= high):
        raise ValueError(f"the spread is {low:g} to {high:g} powers of ten")


def _knots() -> tuple[tuple[int, int], ...]:
    """Every sum some of the six widths make, with how often, odd counts of widths negative."""
    counts: dict[int, int] = {}
    widths = [high - low for low, high in RANGES]
    for taken in product((0, 1), repeat=len(widths)):
        at = sum(w for w, on in zip(widths, taken, strict=True) if on)
        counts[at] = counts.get(at, 0) + (-1) ** sum(taken)
    return tuple(sorted((at, n) for at, n in counts.items() if n))


KNOTS = _knots()
FLOOR = sum(low for low, _ in RANGES)
CEILING = sum(high for _, high in RANGES)
#: 6!·∏ widths, what the closed form is divided by.
VOLUME = math.factorial(len(RANGES)) * math.prod(high - low for low, high in RANGES)


def _six_below(power: float) -> float:
    """The chance that the six log-uniform factors' powers of ten add up to less than ``power``."""
    if power <= FLOOR:
        return 0.0
    if power >= CEILING:
        return 1.0
    above = power - FLOOR
    total = 0.0
    for at, n in KNOTS:
        if above > at:
            cube = (above - at) ** 3
            total += n * cube * cube
    return total / VOLUME


def life_power(z: float, spread: float) -> float:
    """``log₁₀ fl``, ``fl = 1 − e^(−r)``, at ``z`` standard deviations: ``r = 10^(spread·z)``."""
    power = spread * z
    if power < SMALL_POWER:
        return power
    # A rate of a million is certainty already; 10^400 would be no float.
    return math.log10(-math.expm1(-(10 ** min(power, 6.0))))


def _lives(spread: float) -> tuple[tuple[float, float], ...]:
    """Simpson's nodes over the normal curve: each one's weight, and life's power of ten there."""
    step = 2 * REACH / STEPS
    nodes = []
    for i in range(STEPS + 1):
        z = -REACH + i * step
        part = 1 if i in (0, STEPS) else 4 if i % 2 else 2
        nodes.append((part * math.exp(-z * z / 2), life_power(z, spread)))
    whole = math.fsum(weight for weight, _ in nodes)
    return tuple((weight / whole, power) for weight, power in nodes)


def _below(power: float, lives: tuple[tuple[float, float], ...]) -> float:
    return sum(weight * _six_below(power - life) for weight, life in lives)


def _quantile(share: float, lives: tuple[tuple[float, float], ...], spread: float) -> float:
    low, high = FLOOR - REACH * spread - 1, float(CEILING)
    while high - low > FINE:
        middle = (low + high) / 2
        if _below(middle, lives) < share:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def odds(spread: float) -> Odds:
    """What the ranges say of N, life's rate uncertain by ``spread`` powers of ten."""
    _check(spread)
    lives = _lives(spread)
    # The mean of a log-uniform factor from a to b is (b − a)/ln(b/a); the means multiply.
    others = math.prod((10.0**high - 10.0**low) / ((high - low) * math.log(10)) for low, high in RANGES)
    return Odds(
        below_one=_below(0.0, lives),
        below_universe=_below(UNIVERSE_POWER, lives),
        median=10 ** _quantile(0.5, lives, spread),
        mean=others * sum(weight * 10**life for weight, life in lives),
        low_power=_quantile(0.1, lives, spread),
        high_power=_quantile(0.9, lives, spread),
    )


def column_width(spread: float) -> int:
    """How many powers of ten a column is wide at ``spread``: N = 1 is always between two."""
    _check(spread)
    return next(width for most, width in WIDTHS if spread <= most)


def expected(spread: float) -> tuple[float, ...]:
    """The share of all draws in each column; what is below the first one counts in it."""
    width = column_width(spread)
    lives = _lives(spread)
    edges = [_below(TOP_POWER - (COLUMNS - i) * width, lives) for i in range(1, COLUMNS)]
    return tuple(b - a for a, b in zip([0.0, *edges], [*edges, 1.0], strict=True))


def _uniforms(state: int) -> Iterator[float]:
    """Mulberry32 from ``state``: draws in [0, 1), as the browser makes them."""
    while True:
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        yield (t ^ (t >> 14)) / 4294967296


def draw(seed: int, index: int, spread: float) -> tuple[float, ...]:
    """Draw number ``index`` of ``seed``: the seven factors as powers of ten, in the product's order."""
    if min(seed, index) < 0:
        raise ValueError("seed and number of a draw are naught or more")
    chance = _uniforms((seed * MOST_DRAWS + index) & 0xFFFFFFFF)
    powers = [low + (high - low) * next(chance) for low, high in RANGES]
    # Box and Muller; 1 − u is never naught.
    z = math.sqrt(-2 * math.log(1 - next(chance))) * math.cos(2 * math.pi * next(chance))
    powers.insert(LIFE, life_power(z, spread))
    return tuple(powers)


def tally(seed: int, count: int, spread: float) -> tuple[int, ...]:
    """How many of the first ``count`` draws fall into each column."""
    width = column_width(spread)
    if not 0 <= count <= MOST_DRAWS:
        raise ValueError(f"the page makes at most {MOST_DRAWS} draws")
    columns = [0] * COLUMNS
    for index in range(count):
        at = math.floor((sum(draw(seed, index, spread)) - TOP_POWER) / width) + COLUMNS
        columns[min(COLUMNS - 1, max(0, at))] += 1
    return tuple(columns)
