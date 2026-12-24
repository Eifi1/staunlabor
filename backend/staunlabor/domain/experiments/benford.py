"""The one comes first most often (the page ``benford``): why about three in ten
numbers of a list met in the world start with a 1 and fewer than one in twenty
with a 9, which lists do and which do not, and how far a list may stray from
the law before chance no longer explains it.

A classic, not a museum's exhibit. Newcomb (*Am. J. Math.* 4, 1881, 39–40)
saw "how much faster the first pages wear out than the last ones" in a table
of logarithms and concluded that "all mantissæ of their logarithms are equally
probable"; Benford (*Proc. Am. Phil. Soc.* 78, 1938, 551–572) counted 20,229
numbers from twenty sources; Hill (*Statistical Science* 10, 1995, 354–363)
showed that the law is the only one a change of unit leaves alone, and the
one a mixture of many lists tends to.

**The law.** A number's significand is its digits with the point after the
first, ``1 ≤ s < 10``. Its first digit is ``d`` where ``d ≤ s < d + 1``, so if
``log₁₀ s`` is spread evenly over ``[0, 1)``, the first digit is ``d`` with
``P(d) = log₁₀(1 + 1/d)`` (Newcomb's table, Benford's (1), Hill's (1)): 30.1 %
ones, 4.6 % nines. The second digit ``b`` follows any first ``a`` where
``a + b/10 ≤ s < a + (b + 1)/10``, so ``P(b) = Σ_{a=1}^{9} log₁₀(1 + 1/(10a +
b))`` (Newcomb's table, Hill's (2)): 12.0 % noughts, 8.5 % nines.

**The digits of a number** are read from its decimal form at fifteen
significant digits, as a person reads them, not from its logarithm: a float's
logarithm puts 1000 or 2.0000000000000004 on the wrong side of a band's edge
now and then. A list's digits are counted after a change of unit, every number
times ``c`` (the page's 1 to 10: a decade further on, the digits repeat).

**The lists** (:mod:`benford_lists` for those from sources): the 237 countries'
populations of mid-2023 (UN, *World Population Prospects 2024*); the 355
constants of CODATA 2022; Benford's twenty tables, as shares he printed with
their counts, so they take no change of unit and have no second digit; the
powers of two ``2⁰ … 2^{n−1}``, held exactly in floats up to ``2^{1023}``; the
house numbers ``1 … N`` of a street, whose share of ones swings between 1/9 and
5/9 as the street grows (Hill); and a stick of a metre broken ``k`` times, a
random share of it kept each time: its length is the product of ``k`` shares,
each ``1 − u`` from a draw ``u`` of Mulberry32 (the birthday paradox's, written
again here so a change there unchecks nothing here), fifty draws set aside for
each stick, so a further break only shortens each stick.

**A stick's exact law** (derived): ``−ln`` of a share is exponential with mean
one, so ``Y = −ln L`` of ``k`` breaks is gamma distributed, ``P(Y > y) =
e^{−y} Σ_{i<k} yⁱ/i!``. Times ``c``, ``log₁₀ s = frac(log₁₀ c − Y/ln 10)``, and
a band ``[log₁₀ lo, log₁₀ hi)`` of it is ``Y/ln 10`` in ``(log₁₀ c − log₁₀ hi +
j, log₁₀ c − log₁₀ lo + j]`` for a whole ``j``: summed over ``j``, one break
gives each first digit 1/9 at ``c = 1``, and every break more brings the
chances nearer the law, whatever ``c``.

**The test.** Pearson's ``χ² = N·Σ (p̂_d − P(d))²/P(d)`` with eight degrees of
freedom for the first digit and nine for the second (Benford's tables taken as
his shares times his count), and its chance by the regularized upper
incomplete gamma function ``Q(f/2, χ²/2)``: a series below ``f/2 + 1``, a
continued fraction above (Numerical Recipes' ``gser`` and ``gcf``), ``Γ``
exactly, since ``f/2`` is whole or a half. The 5 % limit is where that chance
is 0.05, by bisection: 15.51 and 16.92 (Wikipedia's table).

**What it leaves out.** A list's own floor and ceiling (a census that counts
towns from 2500 people, Raimi's example in Wikipedia); rounding, which Benford
was suspected of (Hill, after Diaconis and Freedman); the tests made for small
lists (Kolmogorov–Smirnov, Cho and Gaines' distance); and the use against
fraud, which tests a list against the law the page shows but whose verdict
the page leaves to the reader.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.benford_lists import BENFORD_AVERAGE, BENFORD_TABLE, CONSTANTS, COUNTRIES

Data = Literal["countries", "constants", "benford", "powers", "houses", "stick"]
DATA: tuple[Data, ...] = ("countries", "constants", "benford", "powers", "houses", "stick")
#: Benford's groups, A to T, and his table's mean row.
GROUPS: tuple[str, ...] = (*BENFORD_TABLE, "mean")
#: The first digits and the second's.
FIRST: tuple[int, ...] = tuple(range(1, 10))
SECOND: tuple[int, ...] = tuple(range(10))
#: Sticks broken at once, and the most breaks, powers and houses the engine takes.
PIECES = 1000
MOST_BREAKS = 50
MOST_POWERS = 1000
MOST_HOUSES = 10_000
#: A change of unit the engine takes: from a millionth to a million.
FACTOR_RANGE = (1e-6, 1e6)
#: The level of the χ² test.
LEVEL = 0.05
#: Where the stick's sum over the decades stops: what is left is below this.
_TAIL = 1e-18
_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Setup:
    """What the page shows: the list, the digit's place, the change of unit,
    Benford's group, the powers of two, the street's houses, the stick's
    breaks and the sticks' seed (Newcomb's year)."""

    data: Data = "countries"
    position: int = 1
    factor: float = 1.0
    group: str = "mean"
    powers: int = 96
    houses: int = 200
    breaks: int = 1
    seed: int = 1881


@dataclass(frozen=True)
class Tally:
    """A list's digits against the law. ``counts`` is ``None`` for Benford's
    tables (he printed shares), the test's figures ``None`` for his mean row
    and for an empty list; ``exact`` is the broken stick's own law."""

    digits: tuple[int, ...]
    numbers: int
    counts: tuple[int, ...] | None
    shares: tuple[float, ...]
    law: tuple[float, ...]
    exact: tuple[float, ...] | None
    chi2: float | None
    freedom: int
    p: float | None
    limit: float


def _whole(value: int, low: int, high: int, what: str) -> None:
    if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
        raise ValueError(f"{what} is a whole number from {low} to {high}")


def _position(position: int) -> tuple[int, ...]:
    if position not in (1, 2) or isinstance(position, bool):
        raise ValueError("the place is the first digit (1) or the second (2)")
    return FIRST if position == 1 else SECOND


def _factor(factor: float) -> None:
    low, high = FACTOR_RANGE
    if not low <= factor <= high:
        raise ValueError(f"a change of unit is a factor from {low:g} to {high:g}")


def first_law(d: int) -> float:
    """The chance of a first digit ``d``: ``log₁₀(1 + 1/d)``."""
    _whole(d, 1, 9, "a first digit")
    return math.log10(1.0 + 1.0 / d)


def second_law(b: int) -> float:
    """The chance of a second digit ``b``: ``Σ_{a=1}^{9} log₁₀(1 + 1/(10a + b))``."""
    _whole(b, 0, 9, "a second digit")
    total = 0.0
    for a in FIRST:
        total += math.log10(1.0 + 1.0 / (10 * a + b))
    return total


def law(position: int = 1) -> tuple[float, ...]:
    """The law's chance of every digit of the place."""
    digits = _position(position)
    return tuple(first_law(d) if position == 1 else second_law(d) for d in digits)


def significand(x: float) -> float:
    """``|x|`` with its point after the first digit, ``1 ≤ s < 10``, as its
    fifteen significant digits write it."""
    if not math.isfinite(x) or x == 0:
        raise ValueError("a number with digits is finite and not naught")
    return float(f"{abs(x):.14e}"[:16])


def digit(x: float, position: int = 1) -> int:
    """The first or the second significant digit of ``x``."""
    _position(position)
    if not math.isfinite(x) or x == 0:
        raise ValueError("a number with digits is finite and not naught")
    text = f"{abs(x):.14e}"
    return int(text[0] if position == 1 else text[2])


def counts(values: tuple[float, ...], position: int = 1, factor: float = 1.0) -> tuple[int, ...]:
    """How many of ``values`` times ``factor`` have each digit of the place;
    noughts have no digit and are left out."""
    digits = _position(position)
    _factor(factor)
    out = [0] * 10
    for v in values:
        if v != 0:
            out[digit(v * factor, position)] += 1
    return tuple(out[d] for d in digits)


def powers(n: int) -> tuple[float, ...]:
    """The powers of two ``2⁰ … 2^{n−1}``, exact in floats."""
    _whole(n, 1, MOST_POWERS, "the powers")
    return tuple(2.0**k for k in range(n))


def houses(n: int) -> tuple[float, ...]:
    """The house numbers ``1 … n``."""
    _whole(n, 1, MOST_HOUSES, "the houses")
    return tuple(float(k) for k in range(1, n + 1))


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``: its
    state is the seed plus ``index + 1`` steps."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def pieces(seed: int, breaks: int, count: int = PIECES) -> tuple[float, ...]:
    """``count`` sticks of a metre, each broken ``breaks`` times: at its
    ``j``-th break stick ``r`` keeps the share ``1 − u`` of the seed's draw
    ``r·MOST_BREAKS + j``, so its length, m, is never naught, and a break more
    only shortens every stick."""
    _whole(seed, 0, _MASK, "a seed")
    _whole(breaks, 1, MOST_BREAKS, "the breaks")
    _whole(count, 1, 10 * PIECES, "the sticks")
    out = []
    for r in range(count):
        length = 1.0
        for j in range(breaks):
            length *= 1.0 - _draw(seed, r * MOST_BREAKS + j)
        out.append(length)
    return tuple(out)


def _gamma_tail(k: int, y: float) -> float:
    """``P(Y > y)`` for ``Y`` the sum of ``k`` exponentials of mean one."""
    if y <= 0:
        return 1.0
    term = total = 1.0
    for i in range(1, k):
        term *= y / i
        total += term
    return math.exp(-y) * total


def _band(k: int, shift: float, lo: float, hi: float) -> float:
    """The chance that ``frac(shift − Y/ln 10)`` lies in ``[lo, hi)``."""
    ln10 = math.log(10.0)
    total = 0.0
    j = math.floor(lo - shift) + 1
    while True:
        near = _gamma_tail(k, max(0.0, shift - hi + j) * ln10)
        total += near - _gamma_tail(k, (shift - lo + j) * ln10)
        if near < _TAIL:
            return total
        j += 1


def broken_law(breaks: int, factor: float = 1.0, position: int = 1) -> tuple[float, ...]:
    """The exact chance of every digit of the place of a stick of a metre broken
    ``breaks`` times, its length times ``factor`` (derived; the module's
    docstring)."""
    digits = _position(position)
    _whole(breaks, 1, MOST_BREAKS, "the breaks")
    _factor(factor)
    shift = math.log10(factor) % 1.0
    out = []
    for d in digits:
        if position == 1:
            out.append(_band(breaks, shift, math.log10(d), math.log10(d + 1)))
        else:
            total = 0.0
            for a in FIRST:
                total += _band(breaks, shift, math.log10(a + d / 10), math.log10(a + (d + 1) / 10))
            out.append(total)
    return tuple(out)


def _log_gamma(s: float) -> float:
    """``ln Γ(s)`` for ``s`` whole or a half, exactly as a sum of logarithms."""
    if s == round(s):
        return sum(math.log(i) for i in range(1, round(s)))
    return 0.5 * math.log(math.pi) + sum(math.log(i + 0.5) for i in range(round(s - 0.5)))


def p_value(chi2: float, freedom: int) -> float:
    """The chance that χ² with ``freedom`` degrees of freedom is ``chi2`` or
    more: ``Q(f/2, χ²/2)``."""
    _whole(freedom, 1, 100, "the degrees of freedom")
    if not chi2 >= 0 or not math.isfinite(chi2):
        raise ValueError("χ² is naught or more")
    s, x = freedom / 2, chi2 / 2
    if x == 0:
        return 1.0
    front = math.exp(-x + s * math.log(x) - _log_gamma(s))
    if x < s + 1:
        term = total = 1.0 / s
        a = s
        for _ in range(1000):
            a += 1
            term *= x / a
            total += term
            if abs(term) < abs(total) * 1e-16:
                break
        return 1.0 - front * total
    tiny = 1e-300
    b = x + 1 - s
    c = 1 / tiny
    d = 1 / b
    h = d
    for i in range(1, 1000):
        an = -i * (i - s)
        b += 2
        d = an * d + b
        d = d if abs(d) > tiny else tiny
        c = b + an / c
        c = c if abs(c) > tiny else tiny
        d = 1 / d
        h *= d * c
        if abs(d * c - 1) < 1e-15:
            break
    return front * h


def limit(freedom: int, level: float = LEVEL) -> float:
    """The χ² that ``freedom`` degrees of freedom reach by chance with
    ``level``, by bisection on :func:`p_value`."""
    if not 0 < level < 1:
        raise ValueError("a level is between naught and one")
    low, high = 0.0, 1000.0
    for _ in range(100):
        mid = (low + high) / 2
        if p_value(mid, freedom) > level:
            low = mid
        else:
            high = mid
    return (low + high) / 2


def chi_square(shares: tuple[float, ...], numbers: int, position: int = 1) -> float:
    """Pearson's ``N·Σ (p̂ − P)²/P`` of ``numbers`` numbers whose digits have
    these ``shares``."""
    expected = law(position)
    if len(shares) != len(expected):
        raise ValueError("a share for every digit of the place")
    _whole(numbers, 0, 10**9, "the numbers")
    total = 0.0
    for p, q in zip(shares, expected, strict=True):
        total += (p - q) ** 2 / q
    return numbers * total


def values(setup: Setup) -> tuple[float, ...]:
    """The numbers of a list (not of Benford's tables, which are shares)."""
    if setup.data == "countries":
        return COUNTRIES
    if setup.data == "constants":
        return CONSTANTS
    if setup.data == "powers":
        return powers(setup.powers)
    if setup.data == "houses":
        return houses(setup.houses)
    if setup.data == "stick":
        return pieces(setup.seed, setup.breaks)
    raise ValueError(f"no numbers for the list {setup.data!r}")


def _benford(setup: Setup) -> Tally:
    if setup.position != 1:
        raise ValueError("Benford's tables count first digits only")
    if setup.group not in GROUPS:
        raise ValueError(f"Benford's group is one of {', '.join(GROUPS)}")
    printed, numbers = BENFORD_AVERAGE if setup.group == "mean" else BENFORD_TABLE[setup.group]
    shares = tuple(p / 100 for p in printed)
    chi2 = None if setup.group == "mean" else chi_square(shares, numbers)
    freedom = len(FIRST) - 1
    return Tally(
        digits=FIRST,
        numbers=numbers,
        counts=None,
        shares=shares,
        law=law(1),
        exact=None,
        chi2=chi2,
        freedom=freedom,
        p=None if chi2 is None else p_value(chi2, freedom),
        limit=limit(freedom),
    )


def tally(setup: Setup) -> Tally:
    """The list's digits of the place, counted, against the law, with the test."""
    if setup.data not in DATA:
        raise ValueError(f"a list is one of {', '.join(DATA)}")
    if setup.data == "benford":
        return _benford(setup)
    digits = _position(setup.position)
    found = counts(values(setup), setup.position, setup.factor)
    numbers = sum(found)
    shares = tuple(c / numbers for c in found) if numbers else tuple(0.0 for _ in found)
    chi2 = chi_square(shares, numbers, setup.position) if numbers else None
    freedom = len(digits) - 1
    exact = broken_law(setup.breaks, setup.factor, setup.position) if setup.data == "stick" else None
    return Tally(
        digits=digits,
        numbers=numbers,
        counts=found,
        shares=shares,
        law=law(setup.position),
        exact=exact,
        chi2=chi2,
        freedom=freedom,
        p=None if chi2 is None else p_value(chi2, freedom),
        limit=limit(freedom),
    )
