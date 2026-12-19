"""Thrown or made up? (the page ``runs``): how a row of coin tosses written by a
person gives itself away against one really thrown, by its longest run and by
how often it switches from heads to tails.

The exhibit is a classic of chance, not a museum's: the teaching experiment of
T. Varga that Révész tells (*Strong theorems on coin tossing*, ICM Helsinki
1978, p. 749). Half a class throws a coin two hundred times, the other half
writes down a row "like a coin"; the teacher sorts the slips back by one
thing, a run longer than five, which the writers were afraid of. Schilling
(*The longest run of heads*, College Math. J. 21, 1990) worked out why.

**The longest run.** Schilling's recursion: ``A_n(x)``, the rows of ``n``
tosses whose heads never run longer than ``x``, begin with T, HT, HHT … or
``x`` heads and a T, each followed by such a row, so ``A_n(x) = Σ_{j=0}^{x}
A_{n−1−j}(x)`` for ``n > x`` and ``2^n`` otherwise (his (1)). The longest run
of *either* face in ``n`` tosses is decided by the ``n − 1`` neighbouring
pairs alone, each the same (S) or different (D): a run of ``x`` is ``x − 1``
S in a row, so its distribution is that of the heads in one toss fewer,
shifted by one (his (2), ``F'_n(x) = F_{n−1}(x − 1)``). Weighted with the
chances instead of counted, the same partition holds for pairs that are the
same with any chance ``p`` (his (3)–(4), summed over the heads): ``Q_m(x) =
Σ_{j=0}^{x} p^j·(1 − p)·Q_{m−1−j}(x)``, ``Q_m = 1`` for ``m ≤ x``
(:func:`longest_below`). The typical longest run grows as ``log₂ n``: 6.98 on
average in a hundred tosses, 7.98 in two hundred (Schilling: "about eight").

**The switches.** A thrown coin's neighbouring pairs differ with one half
each, independently of one another, so the switches in ``n`` tosses are
binomial, ``C(n − 1, s)/2^{n−1}``: 49.5 in a hundred on average (derived from
Schilling's S and D). People switch more often: the share of switches among
the pairs, Falk and Konold's ``P(A) = (r − 1)/(n − 1)`` (*Psychological
Review* 104, 1997, p. 302), is "about .6" in the rows they write (their Table
1). Bar-Hillel and Wagenaar's review (*Adv. Appl. Math.* 12, 1991, its
abstract): "they produce series with higher than expected alternation rates".

**A person** on the page is a row that switches with the chance ``a``
(:data:`PEOPLE_SWITCH`, 0.6) at every pair, at random otherwise: its switches
binomial with ``a``, its longest run the partition's with ``p = 1 − a``
(derived). That person still writes a run of six in 45.6 % of rows of a
hundred; the people Révész and Schilling saw wrote fewer, so they avoid long
runs beyond switching more often, which this person does not model.

**One row** is thrown by a generator of this module's own, Mulberry32 (the
birthday paradox's, written again here so a change there unchecks nothing
here): toss ``i`` of the row from ``seed`` is heads if draw ``i`` is below one
half. Row ``r`` of many is the row of the seed ``seed + r`` (:func:`tally`).

**What it leaves out.** A real coin's own bias and a thrower's (a coin tends to
land the way it started, slightly); a person's other habits (keeping heads
and tails even, avoiding patterns of more than two); the rows people actually
write, which the page leaves to the reader. Nothing the reader writes is
kept: the page measures it where it stands.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The faces a row is written with.
HEADS = "H"
TAILS = "T"
#: The page's rows: a hundred tosses, thrown from the seed of the year of
#: Schilling's paper.
EXHIBIT_TOSSES = 100
EXHIBIT_SEED = 1990
#: The longest row the engine measures, and the page's own range of lengths.
MOST_TOSSES = 1000
PAGE_TOSSES = (4, 200)
#: A person's share of switches (Falk & Konold 1997, "about .6"), and the
#: shares the engine takes for one.
PEOPLE_SWITCH = 0.6
SWITCH_RANGE = (0.25, 0.75)
#: Varga's rule: a run longer than five, so six or more, says "thrown".
RULE_RUN = 6
#: The rows thrown at a press, and the most thrown together.
ROWS_A_PRESS = 1000
MOST_ROWS = 10_000
#: Where a distribution of the longest run stops: what is left past it is
#: below this, and drawn as nothing.
TAIL = 1e-15

#: Schilling's two rows of 200 (1990, p. 196), as printed: the first thrown,
#: its longest run eight heads, twice; the second made up, its longest five.
SCHILLING_THROWN = (
    "THHHHTTTTHHHHTHHHHHHHHTTTHHTTHHHHHTTTTTTHHTHHTHHHT"
    "TTHTTHHHHTHTTTHTTTHHTTTTHHHHHHTTTHHTTHHHTHHHHHTTTT"
    "THTTTHHTTHTTHHTTTHHTTTHHTHHTHHTTTTTHHTHHHHHHTHTHTT"
    "HTHTTHHHTTHHTHTHHHHHHHHTTHTTHHHTHHTTHTTTTTTHHHTHHH"
)
SCHILLING_MADE_UP = (
    "THTHTTTHTTTTTHTHTTTHTTHHHTHHTHTHTHTTTTHHTTHHTTHHHT"
    "HHHTTHHHTTTHHHTHHHHTTTHTHTHHHHTHTTTHHHTHHTHTTTHHTH"
    "HHTHHHHTTHTHHTHHHTTTHTHHHTHHTTTHHHTTTTHHHTHTHHHHTH"
    "TTHHTTTTHTHTHTTHTHHTTHTTTHTTTTHHHHTHTHHHTTHHHHHTHH"
)

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Measures:
    """What the page reads off a row."""

    tosses: int
    heads: int
    #: The longest run of either face, and where the first of that length starts (from 0).
    longest: int
    start: int
    #: How often a toss differs from the one before.
    switches: int


@dataclass(frozen=True)
class Standing:
    """Where a row stands among thrown ones of its length."""

    #: The chance that a thrown row's longest run is longer than this row's.
    longer: float
    #: The chance that a thrown row switches as often as this one, or more.
    as_many: float


@dataclass(frozen=True)
class Tally:
    """Many thrown rows of one length, counted by their measures."""

    rows: int
    #: Rows by their longest run, from 0 to the length.
    longest: tuple[int, ...]
    #: Rows by their switches, from 0 to one less than the length.
    switches: tuple[int, ...]


def _whole(value: int, low: int, high: int, what: str) -> None:
    if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
        raise ValueError(f"{what} is a whole number from {low} to {high}")


def _tosses(n: int) -> None:
    _whole(n, 0, MOST_TOSSES, "a row's length")


def _switch(switch: float) -> None:
    low, high = SWITCH_RANGE
    if not low <= switch <= high:
        raise ValueError(f"a share of switches is {low} to {high}")


def _seeded(seed: int) -> None:
    _whole(seed, 0, _MASK, "a seed")


def _none_over(m: int, x: int, same: float) -> float:
    """The chance that ``m`` pairs, each the same with ``same``, hold no run of
    more than ``x`` the same. Schilling's partition, the row begun by ``j``
    the same and one different, ``Q_k = Σ_{j=0}^{x} p^j·(1 − p)·Q_{k−1−j}``,
    less ``p`` times itself one pair shorter, leaves one term (derived):
    ``Q_k = Q_{k−1} − (1 − p)·p^{x+1}·Q_{k−x−2}``, from ``Q_{x+1} = 1 −
    p^{x+1}``. One subtraction a pair instead of ``x + 1`` terms: a thousand
    tosses at a share of 0.25 took ten seconds the long way."""
    if m <= x:
        return 1.0
    q = [1.0] * (m + 1)
    top = same ** (x + 1)
    q[x + 1] = 1.0 - top
    far = (1.0 - same) * top
    for k in range(x + 2, m + 1):
        q[k] = q[k - 1] - far * q[k - x - 2]
    return q[m]


def longest_below(n: int, x: int, switch: float = 0.5) -> float:
    """The chance that the longest run of either face in ``n`` tosses is ``x``
    or shorter, the tosses switching with ``switch`` at every pair."""
    _tosses(n)
    _whole(x, 0, MOST_TOSSES, "a run")
    _switch(switch)
    if n == 0 or x >= n:
        return 1.0
    if x == 0:
        return 0.0
    return _none_over(n - 1, x - 1, 1.0 - switch)


def longest_chances(n: int, switch: float = 0.5) -> tuple[float, ...]:
    """The chance of each longest run, 0 to ``n``, in ``n`` tosses switching
    with ``switch``; nothing past the run where less than :data:`TAIL` is left."""
    _tosses(n)
    _switch(switch)
    out = [0.0] * (n + 1)
    below = 0.0
    for x in range(n + 1):
        cdf = longest_below(n, x, switch)
        out[x] = cdf - below
        below = cdf
        if 1.0 - cdf < TAIL:
            break
    return tuple(out)


def mean_longest(n: int, switch: float = 0.5) -> float:
    """The longest run in ``n`` tosses on average."""
    total = 0.0
    for x, p in enumerate(longest_chances(n, switch)):
        total += x * p
    return total


def switch_chances(n: int, switch: float = 0.5) -> tuple[float, ...]:
    """The chance of each number of switches, 0 to ``n − 1``, in ``n`` tosses:
    binomial, built from its likeliest count outwards (every term is then
    within the floats, which ``(1 − a)^{n−1}`` alone is not) and divided by
    the sum."""
    _tosses(n)
    _switch(switch)
    m = max(n - 1, 0)
    mode = min(m, math.floor((m + 1) * switch))
    weights = [0.0] * (m + 1)
    weights[mode] = 1.0
    odds = switch / (1.0 - switch)
    for s in range(mode, m):
        weights[s + 1] = weights[s] * (m - s) / (s + 1) * odds
    for s in range(mode, 0, -1):
        weights[s - 1] = weights[s] * s / (m - s + 1) / odds
    total = 0.0
    for w in weights:
        total += w
    return tuple(w / total for w in weights)


def measure(row: str) -> Measures:
    """The row's length, heads, longest run (and where it starts) and switches."""
    if not isinstance(row, str) or len(row) > MOST_TOSSES or any(c not in (HEADS, TAILS) for c in row):
        raise ValueError(f"a row is up to {MOST_TOSSES} tosses, each {HEADS} or {TAILS}")
    longest = start = switches = 0
    run = 0
    for i, face in enumerate(row):
        if i > 0 and face != row[i - 1]:
            switches += 1
            run = 0
        run += 1
        if run > longest:
            longest, start = run, i - run + 1
    return Measures(tosses=len(row), heads=row.count(HEADS), longest=longest, start=start, switches=switches)


def standing(n: int, longest: int, switches: int) -> Standing:
    """Where a row of ``n`` tosses with this longest run and these switches
    stands among thrown rows of ``n``."""
    _tosses(n)
    _whole(longest, 0, n, "a run")
    _whole(switches, 0, max(n - 1, 0), "the switches")
    chances = switch_chances(n)
    as_many = 0.0
    for s in range(len(chances) - 1, switches - 1, -1):
        as_many += chances[s]
    return Standing(longer=1.0 - longest_below(n, longest), as_many=as_many)


def _draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in ``[0, 1)``: its
    state is the seed plus ``index + 1`` steps."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
    return ((t ^ (t >> 14)) & _MASK) / 4294967296


def throw(seed: int, n: int) -> str:
    """The first ``n`` tosses of the row thrown from ``seed``: heads where the
    draw is below one half."""
    _seeded(seed)
    _tosses(n)
    return "".join(HEADS if _draw(seed, i) < 0.5 else TAILS for i in range(n))


def tally(seed: int, count: int, n: int) -> Tally:
    """``count`` rows of ``n`` tosses, the rows of the seeds ``seed``,
    ``seed + 1`` …, counted by their longest run and their switches."""
    _seeded(seed)
    _whole(count, 0, MOST_ROWS, "the rows")
    _tosses(n)
    longest = [0] * (n + 1)
    switches = [0] * max(n, 1)
    for r in range(count):
        m = measure(throw((seed + r) & _MASK, n))
        longest[m.longest] += 1
        switches[m.switches] += 1
    return Tally(rows=count, longest=tuple(longest), switches=tuple(switches))
