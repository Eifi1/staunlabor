"""It says red and it is blue: a colour word printed in another colour, and the
time it takes to name the colour and not the word.

John Ridley Stroop (*Studies of interference in serial verbal reactions*, 1935)
had colours named as squares and as the print of words that name another
colour. For 100 of them his subjects took 63.3 s and 110.3 s, 74 % longer
(:data:`SQUARES_S`, :data:`CLASH_S`). The other way round, reading the words, the
colour of the print cost only 2.3 s, a difference he called not reliable.

**The visitor's own run** (:func:`session`, :func:`compare`). A shuffled row of
words, half of them in their own colour and half in another, each colour as
often; the middle time of each heap, and how far the difference would wander if
the same few trials were drawn again: the percentile bootstrap (English Wikipedia,
"Bootstrapping (statistics)"), here :data:`RESAMPLES` draws from each heap and the
middle 95 % of the differences of the medians.

**The model** (:class:`Reader`). Evidence for an answer is a walk between two
barriers: at the upper one the right answer is given, at the lower one the
wrong. Every 5 ms the walk goes one step up or down; how strongly it leans
upwards is the evidence's drift. Two sources pull at it, the colour always up,
the word up when it fits and down when it clashes, and attention moves from the
word to the colour: the word has the share ``w(t) = w₀·e^(−t/T)``, the colour
``1 − w(t)``. That is the revised diffusion model for conflict tasks of Lee and
Sewell (2024, equations 3 and 4), a diffusion there and a walk of whole steps
here, with one rate of the shift for both kinds of word where they allow two.

:func:`arrivals` follows the whole distribution of the walk, so the model's
times and mistakes are exact and not drawn; :func:`walk` draws single trials.

**What is assumed.** The start's numbers of :class:`Reader`: Lee and Sewell
fitted two other tasks with two keys (flanker and Simon), not this one, so the
leans, the shift, the barrier and the time for seeing and pressing are chosen
here such that the times come out at some six to nine tenths of a second.
The model tells the direction of the effect and what it hangs on, not its size.

**What it leaves out.** Speech; the four keys (here a trial is right or
wrong, not one of four); practice, tiredness and slowing after a mistake; the
scatter of seeing and pressing; that the word also costs time when it names no
colour. Nothing here says anything about a person.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: Stroop 1935, experiment 2: seconds for 100 colours, as squares and as the
#: print of words that name another colour.
SQUARES_S = 63.3
CLASH_S = 110.3
#: His experiment 1: seconds more for reading 100 words in another colour.
READING_MORE_S = 2.3

#: The answers of a trial: four colours, or four shapes.
CHOICES = 4
#: Trials before the counted ones.
PRACTICE = 4
#: The counted trials the page offers.
COUNTS = (24, 48)
#: One step of the walk, ms, and the most steps a trial is followed.
STEP_MS = 5.0
MOST_STEPS = 6000
#: Walks left out once so few are still on their way.
LEFT = 1e-9
#: The bootstrap's draws, and the fewest right answers in each heap it needs.
RESAMPLES = 1000
FEWEST = 3
#: The seed of the page's first run.
EXHIBIT_SEED = 1935

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5
#: Between the seeds of a run's trials.
_TRIAL = 1_000_003


@dataclass(frozen=True)
class Reader:
    #: The word's and the colour's lean, 0 (none) to 1 (every step that way).
    word: float = 0.3
    colour: float = 0.2
    #: w₀: the word's share of the attention as the trial starts.
    first: float = 0.8
    #: T: the time in which that share falls to 1/e, ms.
    shift_ms: float = 80.0
    #: The barrier: steps of evidence either way before an answer.
    barrier: int = 15
    #: Seeing and pressing, ms.
    rest_ms: float = 300.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.word) and 0 <= self.word <= 0.6):
            raise ValueError("the word's lean is naught to 0.6")
        if not (math.isfinite(self.colour) and 0.05 <= self.colour <= 0.6):
            raise ValueError("the colour's lean is 0.05 to 0.6")
        if not (math.isfinite(self.first) and 0 <= self.first <= 1):
            raise ValueError("the word's first share is naught to 1")
        if not (math.isfinite(self.shift_ms) and 10 <= self.shift_ms <= 400):
            raise ValueError("the attention shifts within 10 to 400 ms")
        if isinstance(self.barrier, bool) or not isinstance(self.barrier, int) or not 5 <= self.barrier <= 25:
            raise ValueError("the barrier is 5 to 25 whole steps away")
        if not (math.isfinite(self.rest_ms) and 0 <= self.rest_ms <= 1000):
            raise ValueError("seeing and pressing take naught to 1000 ms")


@dataclass(frozen=True)
class Trial:
    """One card: which word it says and which colour (or shape) it is, 0 to 3."""

    word: int
    ink: int


@dataclass(frozen=True)
class Answer:
    """One counted answer: whether the word fitted, whether it was right, its time, ms."""

    fits: bool
    right: bool
    ms: float


@dataclass(frozen=True)
class Heap:
    """The model's trials of one kind: the mean, middle, fast and slow tenth's times of the right
    answers, ms, and the share of wrong ones."""

    mean_ms: float
    median_ms: float
    fast_ms: float
    slow_ms: float
    wrong: float


@dataclass(frozen=True)
class Comparison:
    """A run's two heaps: right and wrong answers, middle times, ms, their difference and the middle
    95 % of its bootstrap; ``None`` where a heap has too few right answers."""

    fits_right: int
    fits_wrong: int
    clash_right: int
    clash_wrong: int
    fits_ms: float | None
    clash_ms: float | None
    difference_ms: float | None
    low_ms: float | None
    high_ms: float | None


@dataclass(frozen=True)
class StroopFigures:
    fits: Heap
    clash: Heap
    #: The clash's mean time over the fitting words', ms.
    delay_ms: float
    #: The same by the rule of thumb ``2·w₀·word·T/colour``.
    rule_ms: float
    #: Until when a clashing word pulls harder than the colour, ms; naught where it never does.
    turn_ms: float


def increase_pct() -> float:
    """Stroop's own result: how much longer 100 colours took as the print of other colours' names."""
    return 100 * (CLASH_S - SQUARES_S) / SQUARES_S


# ── the draws ────────────────────────────────────────────────────────────────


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


# ── the cards ────────────────────────────────────────────────────────────────


def deck(seed: int, count: int) -> tuple[Trial, ...]:
    """``count`` cards, half fitting and half clashing, each colour as often in both, shuffled
    (Fisher–Yates)."""
    _checked(seed)
    if isinstance(count, bool) or not isinstance(count, int) or not 8 <= count <= 96 or count % 8:
        raise ValueError("a run has 8 to 96 cards, in eights")
    cards = []
    for i in range(count // 2):
        ink = i % CHOICES
        cards.append(Trial(ink, ink))
        cards.append(Trial((ink + 1 + math.floor(draw(seed, i) * (CHOICES - 1))) % CHOICES, ink))
    for i in range(count - 1, 0, -1):
        j = math.floor(draw(seed, count + i) * (i + 1))
        cards[i], cards[j] = cards[j], cards[i]
    return tuple(cards)


def session(seed: int, count: int) -> tuple[Trial, ...]:
    """A run as the page shows it: :data:`PRACTICE` cards that do not count, then ``count`` that do."""
    return deck((_checked(seed) + 1) & _MASK, 8)[:PRACTICE] + deck(seed, count)


# ── the two heaps ────────────────────────────────────────────────────────────


def median(times: Sequence[float]) -> float:
    """The middle one, or the mean of the middle two."""
    if not times:
        raise ValueError("the middle of no times")
    row = sorted(times)
    half = len(row) // 2
    return row[half] if len(row) % 2 else (row[half - 1] + row[half]) / 2


def _spread(fits: Sequence[float], clash: Sequence[float], seed: int) -> tuple[float, float]:
    found, at = [], 0
    for _ in range(RESAMPLES):
        middles = []
        for heap in (fits, clash):
            middles.append(median([heap[math.floor(draw(seed, at + i) * len(heap))] for i in range(len(heap))]))
            at += len(heap)
        found.append(middles[1] - middles[0])
    found.sort()
    out = RESAMPLES // 40
    return found[out], found[RESAMPLES - 1 - out]


def compare(answers: Sequence[Answer], seed: int = EXHIBIT_SEED) -> Comparison:
    """The run's two heaps and how sure their difference is; only right answers' times count."""
    _checked(seed)
    fits = [a.ms for a in answers if a.fits and a.right]
    clash = [a.ms for a in answers if not a.fits and a.right]
    enough = min(len(fits), len(clash)) >= FEWEST
    low, high = _spread(fits, clash, seed) if enough else (None, None)
    return Comparison(
        fits_right=len(fits),
        fits_wrong=sum(a.fits and not a.right for a in answers),
        clash_right=len(clash),
        clash_wrong=sum(not a.fits and not a.right for a in answers),
        fits_ms=median(fits) if fits else None,
        clash_ms=median(clash) if clash else None,
        difference_ms=median(clash) - median(fits) if enough else None,
        low_ms=low,
        high_ms=high,
    )


# ── the model ────────────────────────────────────────────────────────────────


def share(r: Reader, t_ms: float) -> float:
    """``w(t) = w₀·e^(−t/T)``: the word's share of the attention ``t_ms`` into the trial."""
    return r.first * math.exp(-t_ms / r.shift_ms)


def lean(r: Reader, fits: bool, t_ms: float) -> float:
    """``±w·word + (1 − w)·colour``: how strongly the walk leans to the right answer."""
    w = share(r, t_ms)
    return (w if fits else -w) * r.word + (1 - w) * r.colour


def arrivals(r: Reader, fits: bool) -> tuple[list[float], list[float]]:
    """The share of the trials that reach the right and the wrong barrier at each step, from the
    first on: the walk's whole distribution, carried on step by step."""
    size = 2 * r.barrier + 1
    row = [0.0] * size
    row[r.barrier] = 1.0
    right: list[float] = []
    wrong: list[float] = []
    left = 1.0
    for k in range(MOST_STEPS):
        up = (1 + lean(r, fits, k * STEP_MS)) / 2
        down = 1 - up
        # The barriers' own places stay empty: who arrives there is counted and gone.
        ahead = [0.0] * size
        for i in range(1, size - 1):
            ahead[i + 1] += row[i] * up
            ahead[i - 1] += row[i] * down
        right.append(ahead[size - 1])
        wrong.append(ahead[0])
        left -= ahead[size - 1] + ahead[0]
        ahead[size - 1] = ahead[0] = 0.0
        row = ahead
        if left < LEFT:
            break
    return right, wrong


def _quantile(right: Sequence[float], total: float, part: float) -> int:
    """The first step (from 1) by which ``part`` of the right answers are given."""
    so_far = 0.0
    for k, p in enumerate(right):
        so_far += p
        if so_far >= part * total:
            return k + 1
    return len(right)


def heap(r: Reader, fits: bool) -> Heap:
    """The model's trials of one kind, exactly."""
    right, wrong = arrivals(r, fits)
    total = sum(right)
    mean = sum((k + 1) * p for k, p in enumerate(right)) / total
    return Heap(
        mean_ms=r.rest_ms + STEP_MS * mean,
        median_ms=r.rest_ms + STEP_MS * _quantile(right, total, 0.5),
        fast_ms=r.rest_ms + STEP_MS * _quantile(right, total, 0.1),
        slow_ms=r.rest_ms + STEP_MS * _quantile(right, total, 0.9),
        wrong=sum(wrong) / (total + sum(wrong)),
    )


def walk(r: Reader, fits: bool, seed: int) -> tuple[int, ...]:
    """One trial drawn: where the evidence stands after every step, from 0 to a barrier."""
    _checked(seed)
    at, path = 0, [0]
    for k in range(MOST_STEPS):
        at += 1 if draw(seed, k) < (1 + lean(r, fits, k * STEP_MS)) / 2 else -1
        path.append(at)
        if abs(at) == r.barrier:
            break
    return tuple(path)


def take(r: Reader, seed: int, count: int) -> tuple[Answer, ...]:
    """The model sits the test: the answers of :func:`deck`'s cards, one drawn walk each."""
    out = []
    for i, card in enumerate(deck(seed, count)):
        fits = card.word == card.ink
        path = walk(r, fits, (seed + (i + 1) * _TRIAL) & _MASK)
        out.append(Answer(fits=fits, right=path[-1] > 0, ms=r.rest_ms + STEP_MS * (len(path) - 1)))
    return tuple(out)


def middle_path(r: Reader, fits: bool) -> tuple[float, ...]:
    """Where the evidence of many trials would stand on average if no barrier stopped any, step by
    step from 0 until it is past the right answer's barrier."""
    at, path = 0.0, [0.0]
    for k in range(MOST_STEPS):
        at += lean(r, fits, k * STEP_MS)
        path.append(at)
        if at >= r.barrier:
            break
    return tuple(path)


def turn_ms(r: Reader) -> float:
    """``T·ln(w₀·(word + colour)/colour)``: until then a clashing word pulls harder than the colour."""
    ratio = r.first * (r.word + r.colour) / r.colour
    return r.shift_ms * math.log(ratio) if ratio > 1 else 0.0


def rule_ms(r: Reader) -> float:
    """``2·w₀·word·T/colour``: what the word pushed forward or back, made up at the colour's pace.
    It holds while the barrier is far: no mistakes, and the word long let go at the answer."""
    return 2 * r.first * r.word * r.shift_ms / r.colour


def figures(r: Reader) -> StroopFigures:
    """The model's numbers for the page."""
    fits, clash = heap(r, True), heap(r, False)
    return StroopFigures(
        fits=fits, clash=clash, delay_ms=clash.mean_ms - fits.mean_ms, rule_ms=rule_ms(r), turn_ms=turn_ms(r)
    )
