"""After the best comes the middling: the best of a test do less well in the next one, the worst better.

The exhibit (the page ``regression``): a crowd takes a test, the best tenth is praised, the worst
scolded, and all take it again. The praised lose, the scolded gain, and in this model the words did
nothing unless the visitor gives them an effect. D. Kahneman told it of a flight school (his
autobiography, nobelprize.org): an instructor had praised cadets and seen them do worse, screamed at
others and seen them do better.

**The crowd.** Everybody's score in points is a skill that stays and a luck that is drawn anew for each
test (English Wikipedia, "Regression toward the mean": "one might consider exam scores as a combination
of skill and luck")::

    X₁ = 50 + 10·(√r·S + √(1 − r)·U₁),    X₂ = 50 + 10·(√r·S + √(1 − r)·U₂)

with ``S``, ``U₁``, ``U₂`` standard normal and independent. So both tests have the mean 50 and the spread
10, and ``r``, the skill's share of the variance, is the correlation of the two. That the crowd is
normal, the 50, the 10 and the start ``r`` = 0.5 are this page's choice.

**What to expect.** For a pair so distributed the second score's mean, given the first, is
``50 + r·(x₁ − 50)`` (the article's theorem). The best share ``p`` of a large crowd lies in the mean
``i = φ(α)/p`` spreads above the middle, ``α`` the point only ``p`` lie beyond (the truncated normal
distribution's mean); so it falls by ``10·(1 − r)·i``, and the worst rises by as much. One who scored
``x₁`` does less well the next time with the chance ``Φ(z·√((1 − r)/(1 + r)))``, ``z = (x₁ − 50)/10``
(derived here: ``X₂`` given ``x₁`` scatters by ``10·√(1 − r²)`` about its mean).

**Words with an effect, and the lot.** Praise and blame may each move the second score by up to
:data:`MOST_EFFECT` points, the same for everyone spoken to. By lot only half of each group is
spoken to; the two halves' second scores then differ by the word's effect and by chance, the chance's
spread being ``10·√(1 − r²·i·(i − α))·√(1/n₁ + 1/n₂)`` (derived: the variance of a truncated normal and
of two independent means).

**Backwards.** Picked by the second test, the best had done less well in the first: :func:`backwards`,
without any words. A cause cannot work backwards.

**Galton.** F. Galton, "Regression towards Mediocrity in Hereditary Stature", J. Anthropol. Inst. 15
(1886) 246–263 (galton.org), Table I: 928 grown children of 205 pairs of parents, in inches, the women's
heights times 1.08, the pair's the mean of both. He gives the children two thirds of the parents'
deviation and, read the other way, the parents one third of the child's. :func:`galton` takes both
slopes by least squares from his table; its open ends ("above", "below") are set one step beyond the last
column or row, this module's choice.

**How it is computed.** Mulberry32 from a seed, normals by Marsaglia's polar method (both as in
``crowd_guess``, written again here so that a change there unchecks nothing here), three to a person;
the lot from a stream of its own. A browser repeats the draws bit for bit.

**What it leaves out.** Practice, tiredness, effort and anything else that changes between the tests;
words that work differently on each; scores that are not normal. Heights are no test: what stands in
luck's place there is everything the parents' heights do not say.
"""

from __future__ import annotations

import math
from collections.abc import Iterator, Sequence
from dataclasses import dataclass

#: The points' mean and spread, both tests: the page's choice.
MEAN = 50.0
SPREAD = 10.0
#: The crowds and the shares picked at either end which the page offers.
CROWDS: tuple[int, ...] = (100, 1000)
SHARES: tuple[float, ...] = (0.05, 0.1, 0.25)
#: The most a word may move a score, points.
MOST_EFFECT = 5.0
EXHIBIT_SEED = 1886

#: Galton's Table I. The headings, inches; the open ends one step beyond (this module's choice).
CHILD_IN: tuple[float, ...] = (61.2, 62.2, 63.2, 64.2, 65.2, 66.2, 67.2, 68.2, 69.2, 70.2, 71.2, 72.2, 73.2, 74.2)
PARENT_IN: tuple[float, ...] = (73.5, 72.5, 71.5, 70.5, 69.5, 68.5, 67.5, 66.5, 65.5, 64.5, 63.5)
#: The children of parents of each height, a row for each of :data:`PARENT_IN`.
CHILDREN: tuple[tuple[int, ...], ...] = (
    (0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 3, 0),
    (0, 0, 0, 0, 0, 0, 0, 1, 2, 1, 2, 7, 2, 4),
    (0, 0, 0, 0, 1, 3, 4, 3, 5, 10, 4, 9, 2, 2),
    (1, 0, 1, 0, 1, 1, 3, 12, 18, 14, 7, 4, 3, 3),
    (0, 0, 1, 16, 4, 17, 27, 20, 33, 25, 20, 11, 4, 5),
    (1, 0, 7, 11, 16, 25, 31, 34, 48, 21, 18, 4, 3, 0),
    (0, 3, 5, 14, 15, 36, 38, 28, 38, 19, 11, 4, 0, 0),
    (0, 3, 3, 5, 2, 17, 17, 14, 13, 4, 0, 0, 0, 0),
    (1, 0, 9, 5, 7, 11, 11, 7, 7, 5, 2, 1, 0, 0),
    (1, 1, 4, 4, 1, 5, 5, 0, 2, 0, 0, 0, 0, 0),
    (1, 0, 2, 4, 1, 2, 2, 1, 1, 0, 0, 0, 0, 0),
)
#: What Galton says: the middle of the population, inches, and the two slopes.
GALTON_MIDDLE_IN = 68.25
#: "All Female heights have been multiplied by 1.08" (Table I).
GALTON_WOMEN = 1.08
GALTON_CHILD = 2 / 3
GALTON_PARENT = 1 / 3

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
#: The lot's stream starts half the seeds away from the crowd's.
_LOT = 0x80000000
#: ``ln √(2π)``, and where ``Φ`` is 0 or 1 to the last bit that matters here.
_LN_ROOT_TWO_PI = 0.91893853320467274178
_REACH = 8.0
#: Halvings of −8 … 8 until a double no longer changes.
_HALVINGS = 60


@dataclass(frozen=True)
class Crowd:
    """What the page starts with, and every setting it has."""

    people: int = 100
    #: The share picked at either end.
    share: float = 0.1
    #: ``r``: the skill's share of the scores' variance, the two tests' correlation.
    skill: float = 0.5
    #: What praise and blame add to the second score, points.
    praise: float = 0.0
    blame: float = 0.0
    #: Only half of each group, by lot, is spoken to.
    lot: bool = False
    seed: int = EXHIBIT_SEED


@dataclass(frozen=True)
class Tests:
    """Everybody's two scores, and who is picked: the best from the top, the worst from the bottom."""

    first: tuple[float, ...]
    second: tuple[float, ...]
    best: tuple[int, ...]
    worst: tuple[int, ...]
    #: Who of the two groups is spoken to.
    praised: tuple[int, ...]
    scolded: tuple[int, ...]


@dataclass(frozen=True)
class Group:
    """One group's mean scores, and how many of it moved towards the middle (the best down, the worst up)."""

    first: float
    second: float
    change: float
    back: int
    #: By lot: the means of the second scores with a word and without, their difference.
    told: float | None
    left: float | None
    difference: float | None


@dataclass(frozen=True)
class Figures:
    best: Group
    worst: Group
    #: How many are picked at either end.
    picked: int
    #: The whole crowd's spread in the first and the second test.
    spread_first: float
    spread_second: float
    #: For a large crowd: how far the best lie above the middle in the first test, and how far a group
    #: moves towards it with no words, points.
    ahead: float
    falls: float
    #: By lot: the spread of the two halves' difference by chance alone.
    doubt: float | None


@dataclass(frozen=True)
class Slopes:
    """Galton's table by least squares: inches a child per inch of its parents, and the other way."""

    child: float
    parent: float
    children: int
    mean_child_in: float
    mean_parent_in: float


def _check(c: Crowd) -> None:
    if c.people not in CROWDS:
        raise ValueError(f"a crowd is one of {CROWDS}")
    if c.share not in SHARES:
        raise ValueError(f"the share picked is one of {SHARES}")
    _skilled(c.skill)
    if not (abs(c.praise) <= MOST_EFFECT and abs(c.blame) <= MOST_EFFECT):
        raise ValueError(f"a word moves a score by at most {MOST_EFFECT:g} points")
    if not 0 <= c.seed <= _MASK or c.seed != int(c.seed):
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")


def _skilled(skill: float) -> None:
    if not 0 <= skill <= 1:
        raise ValueError("the skill's share lies between 0 and 1")


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``: draws in ``[0, 1)`` that a browser repeats bit for bit."""
    state = seed
    while True:
        state = (state + _STEP) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296


def _normals(seed: int) -> Iterator[float]:
    """Standard normals from ``seed`` by Marsaglia's polar method, both of a pair in turn."""
    draws = _draws(seed)
    while True:
        u = 2 * next(draws) - 1
        v = 2 * next(draws) - 1
        s = u * u + v * v
        if 0 < s < 1:
            f = math.sqrt(-2 * math.log(s) / s)
            yield u * f
            yield v * f


def _scores(c: Crowd) -> tuple[list[float], list[float]]:
    """Everybody's two scores without any words."""
    normals = _normals(c.seed)
    steady, chance = math.sqrt(c.skill), math.sqrt(1 - c.skill)
    first, second = [], []
    for _ in range(c.people):
        s, one, two = next(normals), next(normals), next(normals)
        first.append(MEAN + SPREAD * (steady * s + chance * one))
        second.append(MEAN + SPREAD * (steady * s + chance * two))
    return first, second


def _ends(scores: Sequence[float], share: float) -> tuple[list[int], list[int]]:
    """The best ``share`` from the top and the worst from the bottom; a tie to the one who came first."""
    count = round(len(scores) * share)
    order = sorted(range(len(scores)), key=lambda i: (-scores[i], i))
    return order[:count], order[::-1][:count]


def tests(c: Crowd) -> Tests:
    """The crowd's two tests, with the words the best and the worst hear between them."""
    _check(c)
    first, second = _scores(c)
    best, worst = _ends(first, c.share)
    praised, scolded = best, worst
    if c.lot:
        lots = _draws((c.seed + _LOT) & _MASK)

        def half(group: list[int]) -> list[int]:
            drawn = [(next(lots), i) for i in group]
            return [i for _, i in sorted(drawn)[: len(group) // 2]]

        praised, scolded = half(best), half(worst)
    for i in praised:
        second[i] += c.praise
    for i in scolded:
        second[i] += c.blame
    return Tests(tuple(first), tuple(second), tuple(best), tuple(worst), tuple(praised), tuple(scolded))


def _mean(values: Sequence[float]) -> float:
    total = 0.0
    for v in values:
        total += v
    return total / len(values)


def _spread(values: Sequence[float]) -> float:
    middle = _mean(values)
    return math.sqrt(_mean([(v - middle) * (v - middle) for v in values]))


def _group(run: Tests, members: Sequence[int], spoken: Sequence[int], down: bool) -> Group:
    first = _mean([run.first[i] for i in members])
    second = _mean([run.second[i] for i in members])
    back = sum(1 for i in members if (run.second[i] < run.first[i] if down else run.second[i] > run.first[i]))
    told = left = difference = None
    if len(spoken) < len(members):
        told = _mean([run.second[i] for i in spoken])
        left = _mean([run.second[i] for i in members if i not in spoken])
        difference = told - left
    return Group(first, second, second - first, back, told, left, difference)


def normal_cdf(x: float) -> float:
    """``Φ(x)`` by Marsaglia's series, summed until a term no longer changes the sum."""
    if x <= -_REACH:
        return 0.0
    if x >= _REACH:
        return 1.0
    q = x * x
    term = total = x
    previous = 0.0
    i = 1.0
    while total != previous:
        previous = total
        i += 2
        term *= q / i
        total = previous + term
    return 0.5 + total * math.exp(-0.5 * q - _LN_ROOT_TWO_PI)


def threshold(share: float) -> float:
    """``α``: how many spreads above the middle only ``share`` of a large crowd lies, by halving."""
    if not 0 < share < 1:
        raise ValueError("a share lies between 0 and 1")
    low, high = -_REACH, _REACH
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        if normal_cdf(middle) < 1 - share:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def ahead(share: float) -> float:
    """``i = φ(α)/p``: how many spreads the best ``share`` lies above the middle in the mean."""
    alpha = threshold(share)
    return math.exp(-0.5 * alpha * alpha - _LN_ROOT_TWO_PI) / share


def doubt(c: Crowd) -> float:
    """By how much the second scores of a group's two halves differ by chance alone (one spread), points."""
    _check(c)
    i = ahead(c.share)
    picked = round(c.people * c.share)
    told = picked // 2
    within = 1 - c.skill * c.skill * i * (i - threshold(c.share))
    return SPREAD * math.sqrt(within) * math.sqrt(1 / told + 1 / (picked - told))


def figures(c: Crowd) -> Figures:
    """What the page's tiles and its line say."""
    run = tests(c)
    i = ahead(c.share)
    return Figures(
        best=_group(run, run.best, run.praised, True),
        worst=_group(run, run.worst, run.scolded, False),
        picked=len(run.best),
        spread_first=_spread(run.first),
        spread_second=_spread(run.second),
        ahead=SPREAD * i,
        falls=SPREAD * (1 - c.skill) * i,
        doubt=doubt(c) if c.lot else None,
    )


def backwards(c: Crowd) -> tuple[float, float]:
    """Without words, the best of the second test: their mean in the first and in the second."""
    _check(c)
    first, second = _scores(c)
    best, _ = _ends(second, c.share)
    return _mean([first[i] for i in best]), _mean([second[i] for i in best])


def foreseen(score: float, skill: float, mean: float = MEAN) -> float:
    """The second score to expect after ``score``, in the mean: ``mean + r·(score − mean)``."""
    _skilled(skill)
    if not math.isfinite(score):
        raise ValueError("a score is a finite number")
    return mean + skill * (score - mean)


def less(score: float, skill: float) -> float:
    """The chance to score less the next time after ``score``: ``Φ(z·√((1 − r)/(1 + r)))``; none if all is
    skill, for then the second score is the first."""
    _skilled(skill)
    if not math.isfinite(score):
        raise ValueError("a score is a finite number")
    if skill == 1:
        return 0.0
    return normal_cdf((score - MEAN) / SPREAD * math.sqrt((1 - skill) / (1 + skill)))


def galton() -> Slopes:
    """Both slopes of Galton's Table I, by least squares over its 928 children."""
    n = sum(sum(row) for row in CHILDREN)
    cells = [(p, k, m) for p, row in zip(PARENT_IN, CHILDREN, strict=True) for k, m in zip(CHILD_IN, row, strict=True)]
    parent = sum(p * m for p, _, m in cells) / n
    child = sum(k * m for _, k, m in cells) / n
    both = sum((p - parent) * (k - child) * m for p, k, m in cells)
    return Slopes(
        child=both / sum((p - parent) ** 2 * m for p, _, m in cells),
        parent=both / sum((k - child) ** 2 * m for _, k, m in cells),
        children=n,
        mean_child_in=child,
        mean_parent_in=parent,
    )


def galton_rows() -> tuple[tuple[float, float, int], ...]:
    """Every row of the table with both its ends closed: the parents, their children's mean, how many."""
    rows = []
    for p, row in list(zip(PARENT_IN, CHILDREN, strict=True))[1:-1]:
        n = sum(row)
        rows.append((p, sum(k * m for k, m in zip(CHILD_IN, row, strict=True)) / n, n))
    return tuple(rows)
