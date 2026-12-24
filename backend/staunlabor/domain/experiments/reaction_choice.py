"""More keys, more thinking time: how long it takes to press the right one of several keys, and why
every doubling of their number costs about the same.

**The law** (:func:`bits`, :func:`time_ms`). William Edmund Hick (1952) and Ray Hyman (1953) found the
time to react a straight line over the information a signal brings, ``T = a + b·H``: for ``n`` signals
equally often ``H = log₂ n`` bits, one more for every doubling (so Sleimen-Malkoun, Temprado and
Berton 2013 write it; often it stands with ``n + 1``, "no signal" being one more thing that can be
the case). Where one signal comes more often than the others, ``H`` is Shannon's entropy
``−Σ p·log₂ p``, smaller, and the mean time falls although no lamp has gone.

**Measured** (:data:`YOUNG_MS`, :data:`OLDER_MS`). Sleimen-Malkoun et al. had 10 young and 14 older
adults reach for the button *opposite* the lamp that lit, among 1 to 16; their Table 1's mean times
are kept here. In a pilot with six young adults the slope was 31 ms a bit from 300 ms on with the button
*at* the lamp, and 68 opposite it (:data:`DIRECT`, :data:`OPPOSITE_BIT_MS`). So the cost of a doubling is no
constant of nature: it hangs on how key and lamp belong together.

**The visitor's own run** (:func:`session`, :func:`compare`). Blocks of 1, 2, 4 and 8 lamps in a drawn
order, in each two trials that do not count and 8 or 16 that do; every lamp drawn afresh, so that no
trial can be told from those before it; a drawn wait before each. The middle time of the right answers at
each number, a least-squares line through the four (:func:`fit`), and how far its slope would wander if
the same few trials were drawn again: the percentile bootstrap, :data:`RESAMPLES` draws, the middle
95 %. A press before the lamp or within :data:`ANTICIPATED_MS` of it is a false start.

**What is assumed.** The model's visitor (:func:`take`) presses at ``a + b·log₂ n`` with a scatter of
at most :data:`SCATTER_MS` either way, chosen here, and is never wrong. The waits are chosen here too.

**What it leaves out.** Why the brain takes so long: the halving of :func:`halvings` is a picture of
the logarithm, not a finding. Wrong answers and haste; practice; repeated signals; the way of the finger, which grows with the keys and is in the visitor's times; the lag of
screen and key (:data:`LAG_MS` on average in web browsers, Anwyl-Irvine et al. 2021), which lifts the
whole line and hardly turns it. Nothing here says anything about a person.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: The numbers of lamps of a run, in rising order.
COUNTS = (1, 2, 4, 8)
#: Trials of each block that do not count, and how many the page offers that do.
PRACTICE = 2
REPEATS = (8, 16)
#: The wait before a lamp lights, ms, drawn between these.
WAIT_MS = (800.0, 1800.0)
#: A press sooner after the lamp than this was on its way before it.
ANTICIPATED_MS = 100.0
#: The bootstrap's draws, and the fewest right answers at each number that a line needs.
RESAMPLES = 1000
FEWEST = 3
#: The seed of the page's first run.
EXHIBIT_SEED = 1952
#: How far the model's visitor strays from his line at most, ms.
SCATTER_MS = 150.0
#: The most lamps the model takes.
MOST_LAMPS = 16

#: Sleimen-Malkoun et al. 2013, Table 1: lamps, and the mean reaction times of the young and the
#: older adults, ms, the button opposite the lamp.
MEASURED_LAMPS = (1, 2, 4, 8, 16)
YOUNG_MS = (308.0, 384.0, 493.0, 569.0, 600.0)
OLDER_MS = (413.0, 526.0, 638.0, 808.0, 946.0)
#: Their pilot with six young adults: start, ms, and slope, ms a bit, with the button at the lamp, and
#: the slope with the button opposite.
DIRECT = (300.0, 31.0)
OPPOSITE_BIT_MS = 68.0
#: How late web browsers record a key on average, ms (Anwyl-Irvine et al. 2021).
LAG_MS = 80.0

_MASK = 0xFFFFFFFF
#: Mulberry32's step, added to the state for every draw.
_STEP = 0x6D2B79F5


@dataclass(frozen=True)
class Chooser:
    """The model: some lamps, one of them perhaps more often than the others, and the line."""

    lamps: int = 8
    #: How far one lamp is preferred: 0, all equally often, to 1, always the same.
    lean: float = 0.0
    #: a: the time with nothing to decide, ms.
    start_ms: float = 300.0
    #: b: what a bit costs, ms.
    bit_ms: float = 31.0

    def __post_init__(self) -> None:
        if isinstance(self.lamps, bool) or not isinstance(self.lamps, int) or not 1 <= self.lamps <= MOST_LAMPS:
            raise ValueError("there are 1 to 16 lamps")
        if not (math.isfinite(self.lean) and 0 <= self.lean <= 1):
            raise ValueError("one lamp is preferred by naught to 1")
        if not (math.isfinite(self.start_ms) and 100 <= self.start_ms <= 600):
            raise ValueError("a press with nothing to decide takes 100 to 600 ms")
        if not (math.isfinite(self.bit_ms) and 0 <= self.bit_ms <= 200):
            raise ValueError("a bit costs naught to 200 ms")


@dataclass(frozen=True)
class Trial:
    """One lamp to come: among how many, which (from 0), after what wait, and whether it counts."""

    lamps: int
    lamp: int
    wait_ms: float
    counts: bool


@dataclass(frozen=True)
class Answer:
    """One counted answer: among how many lamps, whether it was right, its time, ms."""

    lamps: int
    right: bool
    ms: float


@dataclass(frozen=True)
class Line:
    """The straight line ``start + slope·log₂ n`` nearest to some times, and its share of their
    scatter (R²; 1 where the times do not differ at all)."""

    start_ms: float
    bit_ms: float
    r2: float


@dataclass(frozen=True)
class Block:
    """A run's answers at one number of lamps; the middle time of the right ones."""

    lamps: int
    right: int
    wrong: int
    median_ms: float | None


@dataclass(frozen=True)
class Found:
    """What a run says: its blocks, the line through their middle times and the middle 95 % of the
    slopes of its bootstrap; ``None`` where a block has too few right answers."""

    blocks: tuple[Block, ...]
    line: Line | None
    low_ms: float | None
    high_ms: float | None


@dataclass(frozen=True)
class ChoiceFigures:
    #: How often the preferred lamp lights, and each of the others.
    favourite: float
    other: float
    #: The information of a lamp that lights, and what it would be with all equally often, bits.
    bits: float
    equal_bits: float
    #: The mean times at both, ms.
    time_ms: float
    equal_ms: float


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


# ── the run ──────────────────────────────────────────────────────────────────


def wait_ms(seed: int, index: int) -> float:
    """The drawn wait ``index`` of a run."""
    low, high = WAIT_MS
    return low + (high - low) * draw(seed, 2 * index + 1)


def session(seed: int, repeats: int) -> tuple[Trial, ...]:
    """A run as the page shows it: the four numbers of lamps in a drawn order (Fisher–Yates), each with
    :data:`PRACTICE` trials that do not count and ``repeats`` that do."""
    _checked(seed)
    if isinstance(repeats, bool) or not isinstance(repeats, int) or not FEWEST <= repeats <= 50:
        raise ValueError("a block has 3 to 50 counted trials")
    order = list(COUNTS)
    for i in range(len(order) - 1, 0, -1):
        j = math.floor(draw((seed + 1) & _MASK, i) * (i + 1))
        order[i], order[j] = order[j], order[i]
    out: list[Trial] = []
    for lamps in order:
        for k in range(PRACTICE + repeats):
            at = len(out)
            out.append(Trial(lamps, math.floor(draw(seed, 2 * at) * lamps), wait_ms(seed, at), k >= PRACTICE))
    return tuple(out)


def key_for(lamp: int, lamps: int, opposite: bool) -> int:
    """The key that answers ``lamp``: its own, or the one opposite, through the middle of them all."""
    return lamps - 1 - lamp if opposite else lamp


def median(times: Sequence[float]) -> float:
    """The middle one, or the mean of the middle two."""
    if not times:
        raise ValueError("the middle of no times")
    row = sorted(times)
    half = len(row) // 2
    return row[half] if len(row) % 2 else (row[half - 1] + row[half]) / 2


def fit(lamps: Sequence[int], times: Sequence[float]) -> Line:
    """The least-squares line through ``times`` over ``log₂`` of the numbers of lamps."""
    if len(lamps) != len(times) or len(set(lamps)) < 2 or min(lamps) < 1:
        raise ValueError("a line needs a time at two numbers of lamps or more")
    xs = [math.log2(n) for n in lamps]
    x_mean, y_mean = sum(xs) / len(xs), sum(times) / len(times)
    across = sum((x - x_mean) ** 2 for x in xs)
    slope = sum((x - x_mean) * (y - y_mean) for x, y in zip(xs, times, strict=True)) / across
    start = y_mean - slope * x_mean
    left = sum((y - start - slope * x) ** 2 for x, y in zip(xs, times, strict=True))
    whole = sum((y - y_mean) ** 2 for y in times)
    return Line(start_ms=start, bit_ms=slope, r2=1 - left / whole if whole > 0 else 1.0)


def _spread(heaps: Sequence[Sequence[float]], seed: int) -> tuple[float, float]:
    found, at = [], 0
    for _ in range(RESAMPLES):
        middles = []
        for heap in heaps:
            middles.append(median([heap[math.floor(draw(seed, at + i) * len(heap))] for i in range(len(heap))]))
            at += len(heap)
        found.append(fit(COUNTS, middles).bit_ms)
    found.sort()
    out = RESAMPLES // 40
    return found[out], found[RESAMPLES - 1 - out]


def compare(answers: Sequence[Answer], seed: int = EXHIBIT_SEED) -> Found:
    """The run's middle times, their line and how sure its slope is; only right answers' times count."""
    _checked(seed)
    heaps = [[a.ms for a in answers if a.lamps == n and a.right] for n in COUNTS]
    blocks = tuple(
        Block(
            lamps=n,
            right=len(heap),
            wrong=sum(a.lamps == n and not a.right for a in answers),
            median_ms=median(heap) if heap else None,
        )
        for n, heap in zip(COUNTS, heaps, strict=True)
    )
    if min(len(heap) for heap in heaps) < FEWEST:
        return Found(blocks, None, None, None)
    low, high = _spread(heaps, seed)
    return Found(blocks, fit(COUNTS, [median(heap) for heap in heaps]), low, high)


# ── the model ────────────────────────────────────────────────────────────────


def shares(c: Chooser) -> tuple[float, ...]:
    """How often each lamp lights, the preferred one first: ``1/n + lean·(1 − 1/n)``, the rest alike."""
    even = 1 / c.lamps
    return (even + c.lean * (1 - even), *([even * (1 - c.lean)] * (c.lamps - 1)))


def bits(parts: Sequence[float]) -> float:
    """Shannon's entropy ``−Σ p·log₂ p``, bits; what never happens adds nothing."""
    return sum(-p * math.log2(p) for p in parts if p > 0)


def time_ms(c: Chooser, information: float) -> float:
    """``a + b·H``."""
    return c.start_ms + c.bit_ms * information


def halvings(lamps: int) -> int:
    """How many yes-or-no questions leave one lamp of ``lamps``, a half going with each."""
    return math.ceil(math.log2(lamps))


def one_by_one(lamps: int) -> float:
    """How many lamps one looks at on average, one after another, until the lit one is found."""
    return (lamps + 1) / 2


def figures(c: Chooser) -> ChoiceFigures:
    """The model's numbers for the page."""
    parts = shares(c)
    information, equal = bits(parts), math.log2(c.lamps)
    return ChoiceFigures(
        favourite=parts[0],
        other=parts[-1],
        bits=information,
        equal_bits=equal,
        time_ms=time_ms(c, information),
        equal_ms=time_ms(c, equal),
    )


def take(c: Chooser, seed: int, repeats: int) -> tuple[Answer, ...]:
    """The model's visitor sits the run: his line with every lamp equally often, and a drawn scatter
    (the sum of two even draws, at most :data:`SCATTER_MS` either way)."""
    own = (_checked(seed) + 2) & _MASK
    out = []
    for i, trial in enumerate(session(seed, repeats)):
        if trial.counts:
            stray = SCATTER_MS * (draw(own, 2 * i) + draw(own, 2 * i + 1) - 1)
            out.append(Answer(trial.lamps, True, max(0.0, time_ms(c, math.log2(trial.lamps)) + stray)))
    return tuple(out)
