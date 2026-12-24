"""The clicks of a Geiger counter (the page ``geiger``): do they come at random, though they come in bunches?

Particles reach the counter independently of each other at a mean rate ``r`` (H. Bateman's note in E. Rutherford,
H. Geiger, Phil. Mag. 20, 698, 1910: the chance of one in a short time ``dt`` is ``λ·dt``, whatever came before).
So the gaps between them follow ``e^(−r·t)``, in which the shortest gap is the likeliest, and the number in a
fixed time follows ``xⁿ·e^(−x)/n!``; that number scatters by its root.

After each click the counter is blind for its dead time ``τ``, and a particle that comes then is lost without making
the blindness longer (Wikipedia, "Dead time": non-paralyzable). The mean gap is then ``1/r + τ``.

* :func:`minute`: one minute of particles, drawn from a seed (Mulberry32, bit for bit the browser's), sorted into
  clicks and lost ones; :func:`evenly` lays as many clicks out at equal gaps, to compare with;
* :func:`so_far` reads a minute, with its gaps sorted by length (:func:`gap_counts`); :func:`gap_shares` is what chance
  makes of the gaps;
* :func:`figures`: the closed forms; the scatter with a dead time is the one of a long count, ``√N/(1 + r·τ)``;
* :data:`RUTHERFORD`: how often Rutherford and Geiger counted 0, 1, 2 … particles in an eighth of a minute, read off
  their table on p. 701, beside :func:`intervals`, what chance makes of 2608 such intervals, and
  :func:`scatter_ratio`, the counts' variance over their mean, 1 for chance.

**Left out**: a source that decays while one counts, a dead time that grows when another particle falls into it (in very
strong radiation a tube can then show too little), pulses the tube makes by itself, and the tube's physics. The page's
dead times are some thousand times a real tube's 50 to 100 µs, so that they can be seen; only ``r·τ`` matters.
"""

from __future__ import annotations

import itertools
import math
from collections.abc import Iterator, Sequence
from dataclasses import dataclass

#: The bounds and the page's start: particles a second, the dead time in ms, the first minute's seed.
SLOWEST_S = 0.5
FASTEST_S = 20.0
LONGEST_DEAD_MS = 200.0
RATE_S = 2.0
SEED = 1910
MINUTE_S = 60.0
#: The gaps' chart: classes a quarter of the mean gap wide, 16 of them to four mean gaps, and one for all longer.
CLASS = 0.25
CLASSES = 16
#: A gap on a class's edge belongs to the upper class, whatever the last binary digit says.
EDGE = 1e-9
#: Counts for one per cent of scatter: ``1/√N = 0.01``.
ONE_PER_CENT = 10_000
#: Rutherford and Geiger 1910, table on p. 701, the sum of the four parts: intervals with 0, 1, 2 … 14 particles.
RUTHERFORD = (57, 203, 383, 525, 532, 408, 273, 139, 45, 27, 10, 4, 0, 1, 1)
#: The length of one of their intervals, s.
INTERVAL_S = 7.5
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Counter:
    """What the reader sets: particles a second at the counter, and its dead time, ms."""

    rate_s: float = RATE_S
    dead_ms: float = 0.0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.rate_s) and SLOWEST_S <= self.rate_s <= FASTEST_S):
            raise ValueError(f"the particles a second are {SLOWEST_S:g} to {FASTEST_S:g}")
        if not (math.isfinite(self.dead_ms) and 0 <= self.dead_ms <= LONGEST_DEAD_MS):
            raise ValueError(f"a dead time in milliseconds is 0 to {LONGEST_DEAD_MS:g}")


@dataclass(frozen=True)
class Minute:
    """One minute: when the counter clicked and when a particle came unseen, s."""

    clicks: tuple[float, ...]
    lost: tuple[float, ...]


@dataclass(frozen=True)
class SoFar:
    """A minute read up to a moment: the clicks, the shortest gap and the longest pause with its start, s; ``None``
    before the second click."""

    clicks: int
    lost: int
    shortest_s: float | None
    longest_s: float | None
    longest_from_s: float | None
    #: The gaps sorted by their length (:func:`gap_counts`).
    counts: tuple[int, ...]


@dataclass(frozen=True)
class GeigerFigures:
    """The closed forms: clicks a second, their mean gap, the part of the particles lost, a minute's clicks and their
    scatter, the parts of the gaps under half and over twice the mean, and the time for one per cent, s."""

    clicks_s: float
    mean_gap_s: float
    lost_share: float
    a_minute: float
    scatter: float
    short_share: float
    long_share: float
    one_per_cent_s: float


def _draws(seed: int) -> Iterator[float]:
    """Mulberry32 from ``seed``, draws in ``[0, 1)``: the browser's bit for bit."""
    state = seed
    while True:
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
        yield ((t ^ (t >> 14)) & _MASK) / 4294967296


def minute(counter: Counter, seed: int = SEED) -> Minute:
    """A minute from ``seed``: each particle's wait after the one before is ``−ln(1 − u)/r``; one that comes within the
    dead time after a click is lost."""
    if isinstance(seed, bool) or not isinstance(seed, int) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")
    clicks: list[float] = []
    lost: list[float] = []
    now = 0.0
    alive = 0.0
    for u in _draws(seed):
        now -= math.log(1 - u) / counter.rate_s
        if now > MINUTE_S:
            break
        if now < alive:
            lost.append(now)
        else:
            clicks.append(now)
            alive = now + counter.dead_ms / 1000
    return Minute(tuple(clicks), tuple(lost))


def evenly(counter: Counter) -> Minute:
    """As many clicks a second as the counter gives on average, at equal gaps, none lost."""
    gap = _mean_gap_s(counter)
    return Minute(tuple((k + 1) * gap for k in range(math.floor(MINUTE_S / gap + EDGE))), ())


def so_far(run: Minute, until_s: float, counter: Counter) -> SoFar:
    """What has come from ``counter`` by ``until_s``."""
    clicks = [t for t in run.clicks if t <= until_s]
    lost = sum(1 for t in run.lost if t <= until_s)
    counts = gap_counts(clicks, counter)
    if len(clicks) < 2:
        return SoFar(len(clicks), lost, None, None, None, counts)
    gaps = [b - a for a, b in itertools.pairwise(clicks)]
    longest = max(gaps)
    return SoFar(len(clicks), lost, min(gaps), longest, clicks[gaps.index(longest)], counts)


def gap_counts(clicks: Sequence[float], counter: Counter) -> tuple[int, ...]:
    """The gaps between the clicks, sorted by their length in mean gaps; the last class takes all from four on."""
    counts = [0] * (CLASSES + 1)
    gap = _mean_gap_s(counter)
    for a, b in itertools.pairwise(clicks):
        counts[min(CLASSES, math.floor((b - a) / gap / CLASS + EDGE))] += 1
    return tuple(counts)


def gap_shares(counter: Counter) -> list[float]:
    """The part of the gaps chance puts into each class of :func:`gap_counts`."""
    longer = [_longer(counter, k * CLASS) for k in range(CLASSES + 1)]
    return [a - b for a, b in itertools.pairwise(longer)] + [longer[-1]]


def figures(counter: Counter) -> GeigerFigures:
    """The counter in closed form."""
    gap = _mean_gap_s(counter)
    blind = counter.rate_s * counter.dead_ms / 1000
    a_minute = MINUTE_S / gap
    shares = gap_shares(counter)
    return GeigerFigures(
        clicks_s=1 / gap,
        mean_gap_s=gap,
        lost_share=blind / (1 + blind),
        a_minute=a_minute,
        scatter=math.sqrt(a_minute) / (1 + blind),
        short_share=sum(shares[: round(0.5 / CLASS)]),
        long_share=sum(shares[round(2 / CLASS) :]),
        one_per_cent_s=ONE_PER_CENT * gap,
    )


def intervals(counts: Sequence[int]) -> list[float]:
    """How many of the counted intervals chance gives 0, 1, 2 … particles, at the counts' own mean ``x``:
    ``K·xⁿ·e^(−x)/n!``."""
    many, mean = sum(counts), _mean(counts)
    term = many * math.exp(-mean)
    out = [term]
    for n in range(1, len(counts)):
        term *= mean / n
        out.append(term)
    return out


def scatter_ratio(counts: Sequence[int]) -> float:
    """The counts' variance over their mean: 1 for chance, more if particles came in bunches of their own, less if they
    kept a distance."""
    mean = _mean(counts)
    return sum(k * (n - mean) ** 2 for n, k in enumerate(counts)) / sum(counts) / mean


def _mean(counts: Sequence[int]) -> float:
    return sum(n * k for n, k in enumerate(counts)) / sum(counts)


def _mean_gap_s(counter: Counter) -> float:
    return 1 / counter.rate_s + counter.dead_ms / 1000


def _longer(counter: Counter, mean_gaps: float) -> float:
    """The part of the gaps longer than so many mean gaps."""
    beyond = mean_gaps * _mean_gap_s(counter) - counter.dead_ms / 1000
    return math.exp(-counter.rate_s * max(0.0, beyond))
