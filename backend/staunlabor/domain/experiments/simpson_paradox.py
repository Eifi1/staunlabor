"""Better, and yet worse (the page ``simpson``): Simpson's paradox, one side ahead in every part and behind in the whole.

Two sides, A and B, each with easy and hard cases. What a side reaches altogether is the mean of its two rates, weighted by how
many of its cases are of each kind (the law of total probability; Stanford Encyclopedia of Philosophy, "Simpson's Paradox").
Only the shares count, not how many cases there are, so a side is given by two rates and its share of hard cases, all in per cent.

The start is the kidney stones of Charig, Webb, Payne and Wickham (BMJ 292, 1986, 879) with stone size as Julious and Mullee
(BMJ 309, 1994, 1480) split them; the numbers by size are read from Wikipedia, "Simpson's paradox". The second example is the
University of California, Berkeley, 1973 (Bickel, Hammel, O'Connell, Science 187, 1975, 398): the six largest departments, with
the counts of R's data set ``UCBAdmissions``. The third is two baseball players' seasons, as Wikipedia gives them.

**Left out:** chance (a rate of 55 in 80 is itself uncertain), every other difference between the cases, and the question which
of the two figures answers what one wants to know: that depends on how the kinds come about, which no table says.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass, fields

#: The bounds of a rate and of a share of hard cases, per cent: a side always has some cases of each kind, or it had no rate there.
RATES = (0.0, 100.0)
SHARES = (1.0, 99.0)
#: Closer than this many percentage points two rates are the same.
SAME = 1e-9


@dataclass(frozen=True)
class Mix:
    """Both sides: how many of 100 easy and of 100 hard cases succeed, and how many of 100 cases are hard."""

    easy_a: float = 93.103
    hard_a: float = 73.004
    share_a: float = 75.143
    easy_b: float = 86.667
    hard_b: float = 68.75
    share_b: float = 22.857

    def __post_init__(self) -> None:
        for field in fields(self):
            low, high = SHARES if field.name.startswith("share") else RATES
            value = getattr(self, field.name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{field.name} is {low:g} to {high:g} per cent")


#: The real ones, to three decimals of a per cent. Stones: A open surgery, B keyhole surgery, hard the large stones. Berkeley: A the
#: women, B the men, easy the departments A and B, hard C to F. Baseball: A Justice, B Jeter, easy the season of 1996, hard 1995.
EXAMPLES = {
    "stones": Mix(),
    "berkeley": Mix(79.699, 26.498, 92.752, 62.455, 25.498, 48.532),
    "baseball": Mix(32.143, 25.304, 74.592, 31.443, 25.0, 7.619),
}

#: Department, men who applied and who were admitted, women who applied and who were admitted (R, ``UCBAdmissions``).
DEPARTMENTS = (
    ("A", 825, 512, 108, 89),
    ("B", 560, 353, 25, 17),
    ("C", 325, 120, 593, 202),
    ("D", 417, 138, 375, 131),
    ("E", 191, 53, 393, 94),
    ("F", 373, 22, 341, 24),
)


@dataclass(frozen=True)
class Outcome:
    """What comes out, per cent; who is ahead: 1 for A, −1 for B, 0 for neither."""

    total_a: float
    total_b: float
    #: Both sides with one and the same mix, halfway between their own.
    same_a: float
    same_b: float
    #: B's share of hard cases at which both would be level altogether; ``None`` if there is none.
    level_share: float | None
    easy: int
    hard: int
    all: int
    #: ``reversed``: one side ahead with both kinds, the other altogether; ``level``: ahead with both, but no more than level
    #: altogether; ``agree``: ahead with both and altogether; ``split``: no side ahead with both kinds.
    verdict: str


@dataclass(frozen=True)
class Department:
    """A department's rates, and how much of all men's and all women's applications went there; per cent."""

    name: str
    men: float
    women: float
    men_share: float
    women_share: float


@dataclass(frozen=True)
class Admissions:
    """The six departments; all together; and both sexes spread over the departments as all applicants were."""

    departments: tuple[Department, ...]
    men: float
    women: float
    same_men: float
    same_women: float


def weighted(rates: Sequence[float], weights: Sequence[float]) -> float:
    """The mean of the rates, each counted as often as its weight says."""
    return sum(rate * weight for rate, weight in zip(rates, weights, strict=True)) / sum(weights)


def ahead(a: float, b: float) -> int:
    """1 if A is ahead, −1 if B is, 0 if they are the same."""
    if abs(a - b) <= SAME:
        return 0
    return 1 if a > b else -1


def _level_share(mix: Mix, total_a: float) -> float | None:
    fall = mix.easy_b - mix.hard_b
    if abs(fall) <= SAME:
        return None
    share = 100 * (mix.easy_b - total_a) / fall
    return share if 0 <= share <= 100 else None


def _verdict(easy: int, hard: int, whole: int) -> str:
    if easy == 0 or easy != hard:
        return "split"
    if whole == easy:
        return "agree"
    return "level" if whole == 0 else "reversed"


def outcome(mix: Mix) -> Outcome:
    """Both sides put together, compared kind by kind, altogether and with the same mix."""
    a, b = (mix.easy_a, mix.hard_a), (mix.easy_b, mix.hard_b)
    total_a = weighted(a, (100 - mix.share_a, mix.share_a))
    total_b = weighted(b, (100 - mix.share_b, mix.share_b))
    common = (mix.share_a + mix.share_b) / 2
    easy, hard, whole = ahead(a[0], b[0]), ahead(a[1], b[1]), ahead(total_a, total_b)
    return Outcome(
        total_a=total_a,
        total_b=total_b,
        same_a=weighted(a, (100 - common, common)),
        same_b=weighted(b, (100 - common, common)),
        level_share=_level_share(mix, total_a),
        easy=easy,
        hard=hard,
        all=whole,
        verdict=_verdict(easy, hard, whole),
    )


def admissions() -> Admissions:
    """Berkeley's six departments, all together, and with the same spread over the departments for both sexes."""
    men, women = [row[1] for row in DEPARTMENTS], [row[3] for row in DEPARTMENTS]
    men_rates = [100 * row[2] / row[1] for row in DEPARTMENTS]
    women_rates = [100 * row[4] / row[3] for row in DEPARTMENTS]
    everyone = [m + w for m, w in zip(men, women, strict=True)]
    return Admissions(
        departments=tuple(
            Department(row[0], men_rates[i], women_rates[i], 100 * men[i] / sum(men), 100 * women[i] / sum(women))
            for i, row in enumerate(DEPARTMENTS)
        ),
        men=weighted(men_rates, men),
        women=weighted(women_rates, women),
        same_men=weighted(men_rates, everyone),
        same_women=weighted(women_rates, everyone),
    )
