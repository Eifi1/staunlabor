"""The head that flies over the disc (the page ``harddisk``): how long a hard disk looks for a piece of data, and how near its
head must fly to read it.

**Looking** has two parts. The arm swings the head to the right circle, a *track*, and settles there; then the head waits
until the disc has brought the piece round, on average half a turn. Only then does it read. The page fetches 100 MB that lie in
one piece or in many, scattered evenly over the part of the disc in use, and adds the averages up.

One drive stands behind every number: a Samsung SpinPoint F3 HD103SJ, 1 TB, which H. Wong measured from outside by timing
reads ("Discovering Hard Disk Physical Geometry through Microbenchmarking", 2019): the longest swing 17.3 ms, 19 % of the tracks
within one turn, 854 134 tracks, up to 2937 blocks of 512 bytes on one, 91 mm across at the outside. The swing's *form* is
Ruemmler and Wilkes' (IEEE Computer, 1994): a settling time and the square root of the way for a short one, a straight line for a
long one. Where the two parts meet (12 % of the way) and the 0.8 ms of the shortest swing are read off Wong's plot.

**The tracks** hold blocks in proportion to nothing measured but the outermost and the mean: a straight line from 2937 through
the mean of all, 2287, to 1637 at the inside. Wong's plot bends a little, and his table has 1546 there.

**The height** weakens what the head reads by Wallace's rule, ``exp(−2π·h/λ)``, λ being two bits. It was found for magnetisation
lying in the layer; for today's upright one it is an approximation (US 7,852,581 B2).

**Left out**: the queue, in which a drive sorts what it is asked for; its memory; the controller's own time; the change
from one surface to another; and the air under the head, whose flight is not worked out here.

Standard library only; ``ValueError`` on what makes no sense. The browser port is ``simulate/harddisk.ts``.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

from staunlabor.domain.experiments.stroop_effect import draw

#: One turn at 7200 a minute, ms.
TURN_MS = 60_000 / 7200
#: The blocks of a drive of 1 TB and its tracks, over all surfaces; the most blocks on one track.
BLOCKS = 1_953_525_168
TRACKS = 854_134
OUTER_BLOCKS = 2937
BLOCK_BYTES = 512
#: The outermost track's distance from the middle and the innermost's, mm (Wong, from photographs).
OUTER_MM = 45.5
INNER_MM = 17.5
#: The shortest swing, which is all settling; the longest; and the share of the way reached in just one turn.
SETTLE_MS = 0.8
LONGEST_MS = 17.3
ONE_TURN_WAY = 0.19
#: Where the square root ends and the straight line begins, as a share of the longest way.
BEND = 0.12
#: What is fetched, bytes, and the most pieces it may lie in.
AMOUNT_BYTES = 100_000_000
MOST_PIECES = 20_000
#: The head's height, nm: the settings' ends.
LOWEST_NM = 1.0
HIGHEST_NM = 50.0

_MEAN_BLOCKS = BLOCKS / TRACKS
#: How many blocks a track loses over the whole way in.
_FEWER = 2 * (OUTER_BLOCKS - _MEAN_BLOCKS)
#: The straight line of the long swings: ms for the whole way, and where it would begin.
_SLOPE = (LONGEST_MS - TURN_MS) / (1 - ONE_TURN_WAY)
_START = LONGEST_MS - _SLOPE
_ROOT = (_START + _SLOPE * BEND - SETTLE_MS) / math.sqrt(BEND)
#: A bit's length on the outermost track, nm.
BIT_NM = 2 * math.pi * OUTER_MM * 1e6 / (OUTER_BLOCKS * BLOCK_BYTES * 8)
#: Simpson's rule over the distances: so many steps to each part.
_STEPS = 40
#: The chance's seed.
SEED = 595


@dataclass(frozen=True, slots=True)
class Setup:
    """How many pieces the 100 MB lie in, over how much of the disc's room they are scattered (from the outside in, %), and
    how high the head flies, nm."""

    pieces: int = 1000
    used_percent: float = 100.0
    height_nm: float = 3.0

    def __post_init__(self) -> None:
        if not (self.pieces == math.floor(self.pieces) and 1 <= self.pieces <= MOST_PIECES):
            raise ValueError("whole pieces, 1 to 20000")
        if not 1 <= self.used_percent <= 100:
            raise ValueError("1 to 100 percent of the disc")
        if not LOWEST_NM <= self.height_nm <= HIGHEST_NM:
            raise ValueError("a height of 1 to 50 nm")


@dataclass(frozen=True, slots=True)
class DiskFigures:
    """On average for one piece: the swing, the wait, both together, and the reading, ms; then for all: the share of the time
    that is searching, the time, the time in one piece, s, and the pieces at which searching and reading take the same; and
    what is left of the signal at the head's height (1: touching)."""

    swing_ms: float
    wait_ms: float
    find_ms: float
    read_ms: float
    searching: float
    total_s: float
    together_s: float
    even_pieces: float
    signal: float


@dataclass(frozen=True, slots=True)
class Fetch:
    """One piece fetched: how far from the disc's middle the head is before and after, mm, and its three times, ms."""

    from_mm: float
    to_mm: float
    swing_ms: float
    wait_ms: float
    read_ms: float


def swing_ms(way: float) -> float:
    """How long the arm takes for a share ``way`` of the longest way, settling included, ms."""
    if not 0 <= way <= 1:
        raise ValueError("a way of 0 to 1")
    if way == 0:
        return 0.0
    return SETTLE_MS + _ROOT * math.sqrt(way) if way < BEND else _START + _SLOPE * way


def way_to(share: float) -> float:
    """How far in the head stands when ``share`` of the disc's blocks lie outside it (0 to 1)."""
    if not 0 <= share <= 1:
        raise ValueError("a share of 0 to 1")
    root = math.sqrt(OUTER_BLOCKS**2 - 2 * _FEWER * share * _MEAN_BLOCKS)
    return 2 * share * _MEAN_BLOCKS / (OUTER_BLOCKS + root)


def _simpson(f: Callable[[float], float], low: float, high: float) -> float:
    h = (high - low) / _STEPS
    inner = sum((4 if k % 2 else 2) * f(low + k * h) for k in range(1, _STEPS))
    return h / 3 * (f(low) + inner + f(high))


def _mean_swing(widest: float) -> float:
    """The mean swing between two blocks drawn from all those up to ``widest``, ms."""
    held = OUTER_BLOCKS * widest - _FEWER * widest**2 / 2

    def pairs(d: float) -> float:
        """How likely two blocks lie ``d`` apart: the product of the two tracks' blocks, summed over the way."""
        a, b, room = OUTER_BLOCKS, _FEWER, widest - d
        c = a - b * d
        return 2 * (a * c * room - b * (a + c) * room**2 / 2 + b * b * room**3 / 3) / held**2

    near = min(BEND, widest)
    # Over the root of the distance, so that the swing's steep start is smooth.
    short = _simpson(lambda u: 2 * u * pairs(u * u) * (SETTLE_MS + _ROOT * u), 0.0, math.sqrt(near))
    return short + _simpson(lambda d: pairs(d) * (_START + _SLOPE * d), near, widest)


def figures(setup: Setup) -> DiskFigures:
    """The averages for one piece, and what they come to for the whole 100 MB."""
    share = setup.used_percent / 100
    widest = way_to(share)
    swing, wait = _mean_swing(widest), TURN_MS / 2
    find = swing + wait
    # A turn for every full track, and settling on the next one.
    tracks = AMOUNT_BYTES / BLOCK_BYTES / (share * _MEAN_BLOCKS / widest)
    reading = tracks * (TURN_MS + SETTLE_MS)
    total = setup.pieces * find + reading
    return DiskFigures(
        swing_ms=swing,
        wait_ms=wait,
        find_ms=find,
        read_ms=reading / setup.pieces,
        searching=setup.pieces * find / total,
        total_s=total / 1000,
        together_s=(find + reading) / 1000,
        even_pieces=reading / find,
        signal=math.exp(-math.pi * setup.height_nm / BIT_NM),
    )


def fetch(setup: Setup, number: int) -> Fetch:
    """The piece ``number`` (from 0) of the play: scattered by chance, the same at every visit."""
    if not (number == math.floor(number) and 0 <= number <= 1_000_000):
        raise ValueError("a piece's number, naught or more")
    share = setup.used_percent / 100
    before = way_to(share * draw(SEED, 2 * number))
    after = way_to(share * draw(SEED, 2 * number + 2))
    tracks = AMOUNT_BYTES / BLOCK_BYTES / setup.pieces / (OUTER_BLOCKS - _FEWER * after)
    return Fetch(
        from_mm=OUTER_MM - before * (OUTER_MM - INNER_MM),
        to_mm=OUTER_MM - after * (OUTER_MM - INNER_MM),
        swing_ms=swing_ms(abs(after - before)),
        wait_ms=TURN_MS * draw(SEED, 2 * number + 3),
        read_ms=tracks * (TURN_MS + SETTLE_MS),
    )
