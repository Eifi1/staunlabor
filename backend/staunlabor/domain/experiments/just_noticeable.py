"""A gram more or less: how big a difference must be before it is noticed.

Weber's law says that what counts is the share, not the amount: ``ΔI = k·I``.

**The model** (:func:`chance`). Every look and every lift scatters. The impression of
a size ``I`` is spread around it by ``σ(I) = √((w·I)² + s²)``: a part that grows with
the size (``w``, the spread as a share of it) and a part that is always there
(``s``). Of two sizes the one whose impression is larger is called the larger, so the
answer is right with the chance ``Φ(ΔI/√(σ(I)² + σ(I + ΔI)²))``. Without ``s`` that
is the error rate DeWind and Brannon (2012, equation 1) fitted to comparisons of
dots and of lines; the constant part is added here, because Weber's law fails for
light things (the lifting study below). The noticeable difference is the one that is
told rightly 75 times in 100 (:func:`noticeable`, in closed form).

**The numbers.** Lines: ``w`` = 0.07, the mean of DeWind and Brannon's twenty
subjects. Weights: in the lifting study of Hiramatsu and colleagues (PLoS ONE
10 (2015) e0138506), nine subjects, 85 of 100 were right at 6 % more on 112 g and at 29 %
more on 10 g; the two spreads of :class:`Hand` are fitted to those two figures
(:func:`fitted`) and rounded. Above 112 g the model is carried on, not measured there.

**The visitor's own run** (:func:`pair`, :func:`course`). Two lines, one a little
longer; short and long pairs mixed, the long ones four times as long. Two right
answers in a row make the next difference of that length smaller, a wrong one makes
it larger: Levitt's (1971) rule, which hovers where 71 of 100 are right. From all
answers of one length the most likely ``w`` and the span of those that fit nearly as
well are read (:func:`fit`), a slip of the finger now and then allowed for, and
:func:`evidence` weighs "the same share for both lengths" against "the same amount".

**Fechner's step** (:func:`ladder`): each weight just noticeably heavier than the last,
counted; without the constant part the count is a logarithm.

**What it leaves out.** That the hand and the eye also misjudge in one direction (the
second of two weights, the bigger of two boxes); practice and tiredness; the upper
end of the senses, where the law often fails as well. Nothing here says anything
about a person.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.crowd_guess import normal_cdf

#: Noticed: right in this share of the comparisons, half way between guessing and never wrong.
NOTICED = 0.75
#: The spread of one look at a line, as a share of its length (DeWind and Brannon 2012).
LINE_SPREAD = 0.07
#: The lifting study: standard weights, g, and the shares more at which `LIFTED_RIGHT` were right.
LIGHT_G = 10.0
LIGHT_SHARE = 0.29
HEAVY_G = 112.0
HEAVY_SHARE = 0.06
LIFTED_RIGHT = 0.85
#: How many people lifted there (only the text says it).
LIFTED_BY = 9

#: The two lengths of the visitor's lines, in the drawing's units, and how far a pair strays from them.
SHORT = 60.0
LONG = 240.0
ROVE = 0.1
#: The differences a run steps through, as shares: each 1/√2 of the last.
STEPS = tuple(0.24 * 2 ** (-k / 2) for k in range(10))
#: Pairs before the counted ones, and the counted pairs the page offers.
PRACTICE = 2
COUNTS = (40, 80)
#: Pairs in which the finger slips, whatever the eye saw: assumed, as a share.
SLIP = 0.02
#: The spreads tried on a visitor's answers: `GRID_LAST` + 1 of them, `GRID_PER_FOUR` for a factor of four.
GRID_LEAST = 0.004
GRID_PER_FOUR = 64
GRID_LAST = 256
#: How much less likely (as a logarithm) a spread may be and still belong to the span: 95 %.
SPAN = 1.92
#: So many times better one reading must fit to be called decided.
DECIDED = 20.0
#: The seed of the page's first run.
EXHIBIT_SEED = 1834

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
#: Likelihoods so close are taken for equal, so that rounding picks no winner among them.
_ALIKE = 1e-9
#: Draws set aside for one pair.
_DRAWS = 4


@dataclass(frozen=True)
class Hand:
    """Two weights and the hand that compares them."""

    #: The lighter weight and how much more the other weighs, g.
    weight_g: float = 100.0
    more_g: float = 5.0
    #: w: one lift's spread as a share of the weight.
    spread: float = 0.036
    #: s: the spread that is always there, g.
    floor_g: float = 1.9

    def __post_init__(self) -> None:
        if not (math.isfinite(self.weight_g) and 1 <= self.weight_g <= 5000):
            raise ValueError("the weight is 1 to 5000 g")
        if not (math.isfinite(self.more_g) and 0.1 <= self.more_g <= 1000):
            raise ValueError("the difference is 0.1 to 1000 g")
        if not (math.isfinite(self.spread) and 0.005 <= self.spread <= 0.3):
            raise ValueError("one lift's spread is 0.005 to 0.3 of the weight")
        if not (math.isfinite(self.floor_g) and 0 <= self.floor_g <= 20):
            raise ValueError("the constant spread is naught to 20 g")


@dataclass(frozen=True)
class WeberFigures:
    #: The share of right answers at the chosen difference.
    right: float
    #: The noticeable difference at this weight, g, and as a share of it.
    noticeable_g: float
    noticeable_share: float
    #: What that share comes down to for heavy things: Weber's fraction.
    fraction: float
    #: The spread of one lift of the lighter and the heavier weight, g.
    spread_g: float
    spread_more_g: float
    #: How many just noticeable steps lead from this weight to ten times as much.
    tenfold: int


@dataclass(frozen=True)
class Pair:
    """Two lines, one above the other, in the drawing's units: whether the upper is the longer, both
    lengths, and how far each is moved sideways, −1 to 1 of the room there is."""

    long: bool
    upper_longer: bool
    upper: float
    lower: float
    upper_at: float
    lower_at: float


@dataclass(frozen=True)
class Answer:
    """One counted answer: which length it was, the step of :data:`STEPS`, and whether it was right."""

    long: bool
    step: int
    right: bool


@dataclass(frozen=True)
class Fit:
    """One length's answers: how many, how many right, the noticeable share that fits best and the ends of
    those that fit nearly as well; ``None`` where the answers do not say."""

    count: int
    right: int
    share: float | None
    low: float | None
    high: float | None


@dataclass(frozen=True)
class Found:
    short: Fit
    long: Fit
    #: How many times better "the same share" fits than "the same amount", as a natural logarithm.
    for_share: float


# ── the model ────────────────────────────────────────────────────────────────


def normal_point(share: float) -> float:
    """Φ⁻¹: how many spreads out ``share`` lies to the left; by halving."""
    if not 0.001 <= share <= 0.999:
        raise ValueError("a share between 0.001 and 0.999")
    low, high = -4.0, 4.0
    for _ in range(60):
        middle = (low + high) / 2
        if normal_cdf(middle) < share:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def scatter(size: float, spread: float, floor: float) -> float:
    """``σ(I) = √((w·I)² + s²)``: how far one impression of ``size`` strays."""
    return math.sqrt((spread * size) ** 2 + floor**2)


def chance(size: float, more: float, spread: float, floor: float) -> float:
    """``Φ(ΔI/√(σ(I)² + σ(I + ΔI)²))``: how often the larger of the two is named rightly."""
    both = math.sqrt(scatter(size, spread, floor) ** 2 + scatter(size + more, spread, floor) ** 2)
    return normal_cdf(more / both)


def noticeable(size: float, spread: float, floor: float, share: float = NOTICED) -> float:
    """The difference told rightly in ``share`` of the comparisons: :func:`chance` solved for it, a
    quadratic."""
    z = normal_point(share)
    if z <= 0:
        raise ValueError("a share above one half")
    zw = (z * spread) ** 2
    if zw >= 1:
        raise ValueError("so wide a spread never gets there")
    half = zw * size
    rest = 2 * z**2 * scatter(size, spread, floor) ** 2
    return (half + math.sqrt(half**2 + (1 - zw) * rest)) / (1 - zw)


def fitted() -> tuple[float, float]:
    """The two spreads, w and s in g, that meet both of the lifting study's figures."""
    z = normal_point(LIFTED_RIGHT)
    rows = []
    for size, share in ((LIGHT_G, LIGHT_SHARE), (HEAVY_G, HEAVY_SHARE)):
        # w²·(I² + (I + ΔI)²) + 2·s² = (ΔI/z)²
        rows.append((size**2 * (1 + (1 + share) ** 2), (size * share / z) ** 2))
    (a, p), (b, q) = rows
    square = (q - p) / (b - a)
    return math.sqrt(square), math.sqrt((p - square * a) / 2)


def figures(h: Hand) -> WeberFigures:
    """The model's numbers for the page."""
    step = noticeable(h.weight_g, h.spread, h.floor_g)
    return WeberFigures(
        right=chance(h.weight_g, h.more_g, h.spread, h.floor_g),
        noticeable_g=step,
        noticeable_share=step / h.weight_g,
        fraction=noticeable(1.0, h.spread, 0.0),
        spread_g=scatter(h.weight_g, h.spread, h.floor_g),
        spread_more_g=scatter(h.weight_g + h.more_g, h.spread, h.floor_g),
        tenfold=len(ladder(h.weight_g, 10 * h.weight_g, h.spread, h.floor_g)) - 1,
    )


def ladder(first: float, last: float, spread: float, floor: float) -> tuple[float, ...]:
    """Fechner's steps: from ``first`` on each size just noticeably larger than the one before, up to
    ``last``."""
    if not 0 < first < last <= 1000 * first:
        raise ValueError("the steps lead from a size to one up to a thousand times as large")
    if spread < 0.005:
        raise ValueError("the steps would never end")
    steps = [first]
    while (ahead := steps[-1] + noticeable(steps[-1], spread, floor)) <= last:
        steps.append(ahead)
    return tuple(steps)


# ── the visitor's run ────────────────────────────────────────────────────────


def _checked(seed: int) -> int:
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    return seed


def draw(seed: int, index: int) -> float:
    """Mulberry32's draw ``index`` (from 0) from ``seed``, in [0, 1)."""
    state = (seed + (index + 1) * _STEP) & _MASK
    t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
    t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
    return (t ^ (t >> 14)) / 4294967296


def course(seed: int, count: int) -> tuple[bool, ...]:
    """Which of a run's pairs are long, the practice ones first: a short and a long one in every two, in
    drawn order, so that neither length has the fresher eye."""
    _checked(seed)
    if isinstance(count, bool) or not isinstance(count, int) or not 2 <= count <= 200 or count % 2:
        raise ValueError("a run has 2 to 200 pairs, in twos")
    out: list[bool] = []
    for i in range((PRACTICE + count) // 2):
        first = draw(seed, i) < 0.5
        out += [first, not first]
    return tuple(out)


def step_after(answers: Sequence[Answer], long: bool) -> int:
    """The next pair's step for one length: two right in a row, one on; one wrong, one back."""
    step, streak = 0, 0
    for answer in answers:
        if answer.long != long:
            continue
        if not answer.right:
            step, streak = max(step - 1, 0), 0
        elif streak:
            step, streak = min(step + 1, len(STEPS) - 1), 0
        else:
            streak = 1
    return step


def pair(seed: int, index: int, long: bool, step: int) -> Pair:
    """Pair ``index`` (from 0) of a run at ``step`` of :data:`STEPS`."""
    _checked(seed)
    if not 0 <= step < len(STEPS):
        raise ValueError("no such step")
    # Past the draws of the course.
    at = 1000 + index * _DRAWS
    size = (LONG if long else SHORT) * (1 - ROVE + 2 * ROVE * draw(seed, at))
    longer = size * (1 + STEPS[step])
    upper_longer = draw(seed, at + 1) < 0.5
    return Pair(
        long=long,
        upper_longer=upper_longer,
        upper=longer if upper_longer else size,
        lower=size if upper_longer else longer,
        upper_at=2 * draw(seed, at + 2) - 1,
        lower_at=2 * draw(seed, at + 3) - 1,
    )


def expected_right(spread: float, step: int) -> float:
    """The share of right answers at a step, slips counted in: a slip hits by luck every other time."""
    return SLIP / 2 + (1 - SLIP) * chance(1.0, STEPS[step], spread, 0.0)


def take(spread: float, seed: int, count: int) -> tuple[Answer, ...]:
    """The model takes the run in the visitor's place."""
    answers: list[Answer] = []
    for i, long in enumerate(course(seed, count)[PRACTICE:]):
        step = step_after(answers, long)
        right = draw(seed ^ _STEP, i) < expected_right(spread, step)
        answers.append(Answer(long=long, step=step, right=right))
    return tuple(answers)


# ── what the answers say ─────────────────────────────────────────────────────


def grid_spread(index: int) -> float:
    return GRID_LEAST * 4 ** (index / GRID_PER_FOUR)


def _likely(answers: Sequence[Answer], long: bool) -> list[float]:
    """For every spread of the grid the logarithm of how likely it makes one length's answers."""
    tally = [[0, 0] for _ in STEPS]
    for answer in answers:
        if answer.long == long:
            tally[answer.step][answer.right] += 1
    out = []
    for i in range(GRID_LAST + 1):
        total = 0.0
        for step, (wrong, right) in enumerate(tally):
            if wrong or right:
                p = expected_right(grid_spread(i), step)
                total += right * math.log(p) + wrong * math.log(1 - p)
        out.append(total)
    return out


def _fit(answers: Sequence[Answer], long: bool, likely: Sequence[float]) -> Fit:
    mine = [a.right for a in answers if a.long == long]
    top = max(likely) - _ALIKE
    best = GRID_LAST if likely[-1] >= top else next(i for i, value in enumerate(likely) if value >= top)
    near = [i for i, value in enumerate(likely) if value >= likely[best] - SPAN]

    def share(index: int) -> float | None:
        # At the grid's ends the answers set no bound: all right, or no better than guessing.
        return noticeable(1.0, grid_spread(index), 0.0) if 0 < index < GRID_LAST else None

    return Fit(count=len(mine), right=sum(mine), share=share(best), low=share(near[0]), high=share(near[-1]))


def compare(answers: Sequence[Answer]) -> Found:
    """The noticeable share at each length, and whether one share or one amount fits both better."""
    short, long = _likely(answers, False), _likely(answers, True)
    same_share = max(a + b for a, b in zip(short, long, strict=True))
    # The same amount is a quarter of the share on a line four times as long.
    same_amount = max(short[i] + long[i - GRID_PER_FOUR] for i in range(GRID_PER_FOUR, GRID_LAST + 1))
    return Found(short=_fit(answers, False, short), long=_fit(answers, True, long), for_share=same_share - same_amount)
