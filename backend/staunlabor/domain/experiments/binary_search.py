"""A million in twenty questions (the page ``halving``): a whole number from 1 to ``n``,
found by asking whether it is greater than another one, each answer a yes or a no.

**What is left** (:class:`Span`) is a run of whole numbers, ``low`` to ``high``. "Greater
than ``m``?" cuts it in two, ``low … m`` and ``m + 1 … high``, and the answer keeps one of
them (:func:`answered`); with one number left the search is over. "Binary search begins by
comparing an element in the middle of the array with the target value" (English
Wikipedia, "Binary search"); a list of ``n`` names in the order of the alphabet is the same
search, asking whether the name comes after the one that is looked at.

**Where to cut** (:func:`middle`): the lower part gets a ``share`` of what is left in per
cent, rounded down, one number at least; 50 is halving, an odd run's lower half the
smaller one.

**How many questions** (:func:`effort`). The questions of a fixed share are the levels of
a tree with the ``n`` numbers as its leaves. Its depth is the most it can take, its
leaves' mean depth the average over all numbers, each as likely as the next. Both are
counted through the runs' lengths, exactly.

**None can do with fewer** (:func:`least`): ``q`` answers can come out in ``2^q`` ways, and
each way can point to one number only, so ``2^q ≥ n``. The page also plays this argument:
an answerer who has settled on no number (:func:`dodged`) always says what leaves the
larger part, and no way of asking pins it down in fewer than ``least(n)`` questions.

**One after the other** (:func:`one_by_one`): ``(n + 1)/2`` looks on average, in a list in any order.

**One lie** (:func:`with_a_lie`). If one of the answers may be untrue, Pelc's theorem gives
the fewest questions, as Osthus and Watkinson state it (arXiv:0705.1220): the smallest
``q`` with ``n ≤ 2^q/(q + 1)`` for an even ``n``, ``n ≤ (2^q − q + 1)/(q + 1)`` for an odd one. The
questions there may be any with a yes or a no, "is it one of these?", not only "greater?".
Pelc's own article (1987) is behind a refusal and was not read.

**What it leaves out.** The look that also sees "that is it" (it saves about one look on
average); names that are not equally often looked for; and guessing the place from the
name itself, as one opens a dictionary near its end for a Z (interpolation search).
"""

from __future__ import annotations

from dataclasses import dataclass

LEAST_NUMBERS = 2
MOST_NUMBERS = 10_000_000_000
#: The lower part's share of what is left, per cent: a half at most, the rest is its mirror image.
LEAST_SHARE = 5
MOST_SHARE = 50


@dataclass(frozen=True)
class Task:
    """The page's start: a number from 1 to so many, and where the page cuts."""

    numbers: int = 1_000_000
    share: int = MOST_SHARE

    def __post_init__(self) -> None:
        _check(self.numbers, self.share)


@dataclass(frozen=True)
class Span:
    """The numbers still possible, both ends included."""

    low: int
    high: int

    @property
    def size(self) -> int:
        return self.high - self.low + 1


@dataclass(frozen=True)
class Effort:
    """The questions a way of cutting takes: at most, and on average over all numbers."""

    most: int
    average: float


def _check(numbers: int, share: int = MOST_SHARE) -> None:
    if not LEAST_NUMBERS <= numbers <= MOST_NUMBERS:
        raise ValueError(f"the numbers are {LEAST_NUMBERS} to {MOST_NUMBERS}")
    if not LEAST_SHARE <= share <= MOST_SHARE:
        raise ValueError(f"the lower part gets {LEAST_SHARE} to {MOST_SHARE} per cent")


# ── one question ─────────────────────────────────────────────────────────────


def _lower(size: int, share: int) -> int:
    """How many of ``size`` numbers the lower part gets."""
    return max(1, size * share // 100)


def middle(span: Span, share: int = MOST_SHARE) -> int:
    """The ``m`` of the next question, "greater than ``m``?"."""
    if span.size < 2:
        raise ValueError("one number is left: there is nothing to ask")
    return span.low + _lower(span.size, share) - 1


def answered(span: Span, cut: int, greater: bool) -> Span:
    """What is left after "greater than ``cut``?"."""
    if not span.low <= cut < span.high:
        raise ValueError("the question has to cut what is left in two")
    return Span(cut + 1, span.high) if greater else Span(span.low, cut)


def dodged(span: Span, cut: int) -> bool:
    """The answer that leaves the larger part; no, where both are alike."""
    return span.high - cut > cut - span.low + 1


# ── the whole search ─────────────────────────────────────────────────────────


def least(numbers: int) -> int:
    """The fewest questions that are sure to find one of so many: ``⌈log₂ n⌉``."""
    return (numbers - 1).bit_length()


def effort(numbers: int, share: int = MOST_SHARE) -> Effort:
    _check(numbers, share)
    # For each length of a run its depth and the sum of its numbers' depths.
    known: dict[int, tuple[int, int]] = {1: (0, 0)}

    def of(size: int) -> tuple[int, int]:
        if size not in known:
            low = _lower(size, share)
            (deep_a, sum_a), (deep_b, sum_b) = of(low), of(size - low)
            known[size] = (1 + max(deep_a, deep_b), size + sum_a + sum_b)
        return known[size]

    most, total = of(numbers)
    return Effort(most, total / numbers)


def one_by_one(numbers: int) -> float:
    """Looks on average, one entry after another until it is found."""
    _check(numbers)
    return (numbers + 1) / 2


def with_a_lie(numbers: int) -> int:
    """The fewest questions if at most one answer may be a lie (Pelc 1987)."""
    _check(numbers)
    q = 1
    while numbers * (q + 1) > 2**q - (q - 1 if numbers % 2 else 0):
        q += 1
    return q
