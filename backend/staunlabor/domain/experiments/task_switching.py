"""Two things at once (the page ``twotasks``): a digit and two questions about it, asked alone and in turn, and why the second of two
decisions waits.

**The visitor's own run** (:func:`session`, :func:`compare`). A digit from 1 to 9 without the 5 is judged smaller or larger than five, or odd
or even. The two questions come alone, a block each, then in turn, two cards of one and two of the other (the alternating runs of Rogers and
Monsell, AABBAABB, as English Wikipedia's "Task switching (psychology)" describes them), then alone again in the reverse order, so
that a steady gain by practice falls on both sides alike. Two differences of middle times come out: a new question against the same one
within the mixed block (the switch cost), and the same one within the mixed block against the question alone (the mixing cost). How far each
would wander if the same few cards were drawn again is the percentile bootstrap, as at :mod:`stroop_effect`, whose draws and middle
this module takes over.

**The model** (:class:`Pair`, :func:`figures`). Two cards, the second ``delay`` after the first. Each is seen, decided on and answered by a
press; seeing and pressing may overlap with anything, deciding is done for one card at a time: the central bottleneck, as Sigman and Dehaene
state it (PLoS Biology 3, 2005, e37). Between the two decisions stands the change to the other question, as Hirsch, Nolden, Declerck
and Koch read their measurement (Advances in Cognitive Psychology 14, 2018, 62-74: "shifting occurs after response selection for T1 and
before response selection for T2"). So the second decision begins at the later of ``see + decide + switch`` and ``delay + see``.

**What was measured** (:data:`ALONE_MS`, :data:`STAYED_MS`, :data:`CHANGED_MS`): Hirsch and others' mean scores of 32 people, times corrected
for mistakes, for digits judged odd or even and letters judged vowel or consonant.

**What is assumed.** The start's times of :class:`Pair` are round numbers of the page's own, but for the change's 80 ms, near the 81 ms Hirsch
and others found for the second of two tasks. The bottleneck is one reading; another shares one limited capacity between both.

**What it leaves out.** Scatter and mistakes; that the first answer too is slower where a second is to come, which was measured and
which this model does not have; the cost of keeping two questions ready; that the change's cost stays however long one can prepare (Hirsch
and others' 81 ms are the mean over delays of 100 and 600 ms, about the same at both; here nothing is left at 600); practice. Nothing here says anything about a person.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.stroop_effect import draw, median

#: Hirsch and others 2018: a task alone, the same task again within a mixed block, and a change there; ms, corrected for mistakes.
ALONE_MS = 733.0
STAYED_MS = 800.0
CHANGED_MS = 836.0

#: The digits judged: five is neither smaller nor larger than itself.
DIGITS = (1, 2, 3, 4, 6, 7, 8, 9)
MIDDLE = 5
#: The counted cards of the mixed block the page offers; as many are counted alone.
COUNTS = (16, 32)
#: The bootstrap's draws, and the fewest right answers in a heap it needs.
RESAMPLES = 1000
FEWEST = 3
#: The seed of the page's first run: the year of Jersild's study.
EXHIBIT_SEED = 1927

_MASK = 0xFFFFFFFF
#: Between the seeds of a run's blocks.
_BLOCK = 1_000_003


@dataclass(frozen=True)
class Card:
    """One card: its digit, the question (0 smaller or larger, 1 odd or even), the block, and what it counts as: ``alone``, ``same`` or
    ``new``, or ``first`` where a block begins and nothing is counted; and its right key."""

    digit: int
    question: int
    block: int
    kind: str
    #: 0 the left one, 1 the right one.
    key: int


@dataclass(frozen=True)
class Answer:
    kind: str
    right: bool
    ms: float


@dataclass(frozen=True)
class Heap:
    """Right and wrong answers of one kind, and the right ones' middle time, ms."""

    right: int
    wrong: int
    ms: float | None


@dataclass(frozen=True)
class Difference:
    """A difference of two middle times and the middle 95 % of its bootstrap, ms."""

    ms: float
    low_ms: float
    high_ms: float


@dataclass(frozen=True)
class Comparison:
    """A run's three heaps, and what a new question and a mixed block cost; ``None`` where a heap has too few right answers."""

    alone: Heap
    same: Heap
    new: Heap
    switching: Difference | None
    mixing: Difference | None


@dataclass(frozen=True)
class Costs:
    """What Hirsch and others found, ms."""

    mixing_ms: float
    switch_ms: float


@dataclass(frozen=True)
class Pair:
    """Two cards: the second ``delay_ms`` after the first; seeing, deciding and pressing take each of them alike long, and between the two
    decisions stands the change to the other question."""

    delay_ms: float = 0.0
    see_ms: float = 200.0
    decide_ms: float = 300.0
    switch_ms: float = 80.0
    press_ms: float = 200.0

    def __post_init__(self) -> None:
        bounds = {
            "delay_ms": (0, 1000, "the second card comes naught to 1000 ms after the first"),
            "see_ms": (50, 400, "seeing takes 50 to 400 ms"),
            "decide_ms": (100, 800, "deciding takes 100 to 800 ms"),
            "switch_ms": (0, 400, "the change takes naught to 400 ms"),
            "press_ms": (50, 400, "pressing takes 50 to 400 ms"),
        }
        for name, (low, high, says) in bounds.items():
            value = getattr(self, name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(says)


@dataclass(frozen=True)
class TwotasksFigures:
    #: One card alone, from its sight to the press, ms; the first of two takes as long.
    alone_ms: float
    #: When the second decision begins, from the first card on.
    second_from_ms: float
    #: The second answer, from its own card on, and how long its decision waited.
    second_ms: float
    wait_ms: float
    #: Both done, from the first card on; the same if the second card came only with the first answer.
    both_ms: float
    in_turn_ms: float
    #: The least delay at which nothing waits.
    free_ms: float


def published() -> Costs:
    """The two costs in Hirsch and others' means."""
    return Costs(mixing_ms=STAYED_MS - ALONE_MS, switch_ms=CHANGED_MS - STAYED_MS)


# ── the cards ────────────────────────────────────────────────────────────────


def _checked(seed: int) -> int:
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    return seed


def digits(seed: int, count: int) -> tuple[int, ...]:
    """``count`` digits, the eight shuffled anew for every eight, none twice in a row."""
    out: list[int] = []
    at = 0
    while len(out) < count:
        bag = list(DIGITS)
        for i in range(len(bag) - 1, 0, -1):
            j = math.floor(draw(seed, at) * (i + 1))
            bag[i], bag[j] = bag[j], bag[i]
            at += 1
        if out and bag[0] == out[-1]:
            bag[0], bag[1] = bag[1], bag[0]
        out.extend(bag)
    return tuple(out[:count])


def answer_to(digit: int, question: int) -> int:
    """The right key: 0 (left) for smaller and for odd, 1 (right) for larger and for even."""
    return int(digit > MIDDLE) if question == 0 else int(digit % 2 == 0)


def session(seed: int, count: int) -> tuple[Card, ...]:
    """A run: each question alone, both in turn, each alone again in the reverse order. Every block's first card is not counted; of the rest
    the mixed block has ``count`` and the four others together as many."""
    _checked(seed)
    if isinstance(count, bool) or count not in COUNTS:
        raise ValueError("a run has 16 or 32 mixed cards")
    cards = []
    for block, size in enumerate((count // 4, count // 4, count, count // 4, count // 4)):
        mixed = block == 2
        for i, digit in enumerate(digits((seed + block * _BLOCK) & _MASK, size + 1)):
            question = i // 2 % 2 if mixed else (0, 1, 0, 1, 0)[block]
            kind = "first" if i == 0 else "alone" if not mixed else "same" if i % 2 else "new"
            cards.append(Card(digit, question, block, kind, answer_to(digit, question)))
    return tuple(cards)


# ── the heaps ────────────────────────────────────────────────────────────────


def _difference(more: Sequence[float], less: Sequence[float], seed: int) -> Difference | None:
    if min(len(more), len(less)) < FEWEST:
        return None
    found, at = [], 0
    for _ in range(RESAMPLES):
        middles = []
        for heap in (more, less):
            middles.append(median([heap[math.floor(draw(seed, at + i) * len(heap))] for i in range(len(heap))]))
            at += len(heap)
        found.append(middles[0] - middles[1])
    found.sort()
    out = RESAMPLES // 40
    return Difference(ms=median(more) - median(less), low_ms=found[out], high_ms=found[RESAMPLES - 1 - out])


def compare(answers: Sequence[Answer], seed: int) -> Comparison:
    """The run's three heaps and its two costs; only right answers' times count."""
    _checked(seed)
    times = {kind: [a.ms for a in answers if a.kind == kind and a.right] for kind in ("alone", "same", "new")}
    heaps = {
        kind: Heap(
            right=len(row),
            wrong=sum(a.kind == kind and not a.right for a in answers),
            ms=median(row) if row else None,
        )
        for kind, row in times.items()
    }
    return Comparison(
        **heaps,
        switching=_difference(times["new"], times["same"], seed),
        mixing=_difference(times["same"], times["alone"], (seed + 1) & _MASK),
    )


# ── the two decisions ────────────────────────────────────────────────────────


def second_ms(p: Pair, delay_ms: float) -> float:
    """The second answer's time from its own card on, if that comes ``delay_ms`` after the first."""
    begins = max(p.see_ms + p.decide_ms + p.switch_ms, delay_ms + p.see_ms)
    return begins + p.decide_ms + p.press_ms - delay_ms


def figures(p: Pair) -> TwotasksFigures:
    """The model's numbers for the page."""
    alone = p.see_ms + p.decide_ms + p.press_ms
    second = second_ms(p, p.delay_ms)
    return TwotasksFigures(
        alone_ms=alone,
        second_from_ms=p.delay_ms + second - p.decide_ms - p.press_ms,
        second_ms=second,
        wait_ms=second - alone,
        both_ms=p.delay_ms + second,
        in_turn_ms=alone + second_ms(p, alone),
        free_ms=p.decide_ms + p.switch_ms,
    )
