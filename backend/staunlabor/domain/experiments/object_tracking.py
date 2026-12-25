"""How many balls one can follow (the page ``trackballs``): a few of many like balls light up, then all
look the same and move; which ones were they?

**What was measured.** Z. W. Pylyshyn, R. W. Storm, "Tracking multiple independent targets", *Spatial
Vision* 3 (1988) 179–197 (10.1163/156856888X00122): up to five of ten like things could be followed.
G. A. Alvarez, S. L. Franconeri, "How many objects can you track?", *Journal of Vision* 7 (2007) 14
(10.1167/7.13.14): up to eight when slow, a single one when fast, so there is no fixed number. A. O. Holcombe,
W.-Y. Chen, "Splitting attention reduces temporal resolution …", *Journal of Vision* 13 (2013) 12
(10.1167/13.1.12): what counts is how soon another ball stands where the followed one stood; at most 7 times
a second with one target, 4 with two, 2.6 with three (:data:`MEASURED_HZ`). All three read as abstracts.

**The model** is the simplest one those last numbers fit, a single look going round. It rests ``look_ms`` on
each of the ``targets`` balls in turn, keeps of each only the place where it last saw it, and on coming back
takes the ball nearest to that place. After ``N·τ`` a target has moved on by ``v·N·τ``; if another ball is
nearer to the old place by then, that one is followed from there on, unnoticed. For balls one behind the
other at an even distance the next is nearer once they have moved half of it, so they may follow each other at most
``1/(2·N·τ)`` times a second (:class:`Figures`). The page's 70 ms are set by the first measured number, 7 a second;
the other two are the model's own.

**The field** (:func:`tracks`): like balls, a diameter the unit of length, in a frame of ``WIDTH`` by ``HEIGHT``.
They keep their speed, go straight, and turn back at the frame and before each other, at a distance ``APART``: the
part of a ball's way that leads to the other is turned round. Only + − × ÷ and √ are used, so that the
browser's port meets every ball at the same place to the last digit; a sine that differs in its last digit
would not survive so many turns.

**The visitor's run**: which balls he names, and from how many of them were right how many he can have
followed (:func:`followed`), if he guessed the rest (J. Hulleman's correction, *Vision Research* 45, 2005).

**What it leaves out,** and the page says so. Whether attention goes round or follows several balls at once is
open: Pylyshyn and Storm took their result as evidence against a look that goes round, Holcombe and Chen's
fits one. Nor are here: the way a ball is going (the model remembers places only), the eyes' own movements, the two halves of the
field of view, how far from the gaze a ball is, tiring, practice, and people's differences.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

from staunlabor.domain.experiments.stroop_effect import draw

#: Holcombe and Chen (2013): how many times a second another ball may take a target's place, with one, two
#: and three targets.
MEASURED_HZ = (7.0, 4.0, 2.6)
#: The frame, and how near two balls come, in ball diameters.
WIDTH = 18.0
HEIGHT = 12.0
APART = 1.6
#: How long the balls move, and the clock's step, ms.
MOVING_MS = 8000
STEP_MS = 10
#: The most targets and balls, and the fewest balls that are none.
MOST_TARGETS = 8
MOST_BALLS = 16
FEWEST_OTHERS = 2
#: The page's runs for a mean.
RUNS = 40

_MASK = 0xFFFFFFFF
#: How far from the frame a ball's middle stays: its radius.
_RIM = 0.5
#: Tries for a ball's first place, and for its way, before the next draw.
_PLACE_TRIES = 200


@dataclass(frozen=True)
class Setup:
    #: How many balls there are, and N: how many of them are to be followed.
    balls: int = 10
    targets: int = 4
    #: v: how fast every ball goes, diameters a second.
    speed: float = 4.0
    #: τ: how long the model's look rests on one ball, ms.
    look_ms: int = 70

    def __post_init__(self) -> None:
        if not _whole(self.targets) or not 1 <= self.targets <= MOST_TARGETS:
            raise ValueError("1 to 8 balls are to be followed")
        if not _whole(self.balls) or not self.targets + FEWEST_OTHERS <= self.balls <= MOST_BALLS:
            raise ValueError("there are at least two balls more than are to be followed, and at most 16")
        if not (math.isfinite(self.speed) and 0.5 <= self.speed <= 20):
            raise ValueError("the balls go 0.5 to 20 diameters a second")
        if not _whole(self.look_ms) or not 20 <= self.look_ms <= 300 or self.look_ms % STEP_MS:
            raise ValueError("a look takes 20 to 300 ms, in steps of 10")


@dataclass(frozen=True)
class Look:
    """What the model did at one moment: which of its balls it looked for, and which one it took for it."""

    ms: int
    target: int
    ball: int


@dataclass(frozen=True)
class Figures:
    #: N·τ: how long until the look is back at the same ball, ms, and how far that has gone by then, diameters.
    round_ms: int
    gone: float
    #: How many times a second the next ball may take a target's place before the model loses it.
    limit_hz: float


def _whole(x: object) -> bool:
    return isinstance(x, int) and not isinstance(x, bool)


def _checked(seed: int) -> int:
    if not _whole(seed) or not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number of 32 bits")
    return seed


# ── the balls ────────────────────────────────────────────────────────────────


def _begin(s: Setup, seed: int) -> list[list[float]]:
    """Where the balls start, clear of each other, and which way: x, y and the way's two parts, its length 1."""
    at = 0

    def drawn(low: float, high: float) -> float:
        nonlocal at
        at += 1
        return low + (high - low) * draw(seed, at)

    balls: list[list[float]] = []
    while len(balls) < s.balls:
        for _ in range(_PLACE_TRIES):
            x, y = drawn(_RIM, WIDTH - _RIM), drawn(_RIM, HEIGHT - _RIM)
            if all((x - b[0]) * (x - b[0]) + (y - b[1]) * (y - b[1]) > APART * APART for b in balls):
                break
        # A way all round alike: a point in the disc, put on its rim.
        while True:
            u, w = drawn(-1.0, 1.0), drawn(-1.0, 1.0)
            r = math.sqrt(u * u + w * w)
            if 0.1 < r <= 1:
                break
        balls.append([x, y, u / r, w / r])
    return balls


def _part(a: list[float], b: list[float]) -> None:
    """Two balls nearer than ``APART``: each turns round the part of its way that leads to the other."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    near = dx * dx + dy * dy
    if near >= APART * APART or near == 0:
        return
    r = math.sqrt(near)
    dx, dy = dx / r, dy / r
    for ball, way in ((a, 1.0), (b, -1.0)):
        towards = (ball[2] * dx + ball[3] * dy) * way
        if towards > 0:
            ball[2] -= 2 * towards * way * dx
            ball[3] -= 2 * towards * way * dy


def _turn(ball: list[float], k: int, size: float) -> None:
    """At the frame a ball turns back into the field."""
    if ball[k] < _RIM:
        ball[k + 2] = abs(ball[k + 2])
    elif ball[k] > size - _RIM:
        ball[k + 2] = -abs(ball[k + 2])


def tracks(s: Setup, seed: int) -> list[list[tuple[float, float]]]:
    """Where every ball is at every step of the clock, the start included. The first ``targets`` balls are the
    ones to be followed."""
    balls = _begin(s, _checked(seed))
    stride = s.speed * STEP_MS / 1000
    out = [[(b[0], b[1]) for b in balls]]
    for _ in range(MOVING_MS // STEP_MS):
        for i, a in enumerate(balls):
            for b in balls[i + 1 :]:
                _part(a, b)
        for ball in balls:
            _turn(ball, 0, WIDTH)
            _turn(ball, 1, HEIGHT)
            ball[0] += stride * ball[2]
            ball[1] += stride * ball[3]
        out.append([(b[0], b[1]) for b in balls])
    return out


# ── the model ────────────────────────────────────────────────────────────────


def looks(s: Setup, track: Sequence[Sequence[tuple[float, float]]]) -> list[Look]:
    """The model's looks, one after another: for each target in turn the ball nearest to where it was last seen."""
    seen = list(track[0][: s.targets])
    out = []
    for k in range(MOVING_MS // s.look_ms):
        ms = (k + 1) * s.look_ms
        target = k % s.targets
        x, y = seen[target]
        now = track[ms // STEP_MS]
        apart = [(bx - x) * (bx - x) + (by - y) * (by - y) for bx, by in now]
        ball = apart.index(min(apart))
        seen[target] = now[ball]
        out.append(Look(ms=ms, target=target, ball=ball))
    return out


def held(s: Setup, row: Sequence[Look]) -> int:
    """How many of the balls the model follows at the end are targets, each counted once."""
    last = {look.target: look.ball for look in row}
    return len({last.get(k, k) for k in range(s.targets)} & set(range(s.targets)))


def means(s: Setup) -> list[float]:
    """The targets the model still has at the end, a mean over :data:`RUNS` fields: for one target, two and so on,
    as many as the field has room for. The balls go the same ways whichever are to be followed."""
    rows = [Setup(s.balls, n, s.speed, s.look_ms) for n in range(1, min(MOST_TARGETS, s.balls - FEWEST_OTHERS) + 1)]
    fields = [tracks(s, seed) for seed in range(1, RUNS + 1)]
    return [sum(held(row, looks(row, track)) for track in fields) / RUNS for row in rows]


def figures(s: Setup) -> Figures:
    """The page's numbers for ``s``. The limit is that of balls one behind the other at an even distance: they
    have gone half of it after one round, so v/d = 1/(2·N·τ)."""
    round_ms = s.targets * s.look_ms
    return Figures(round_ms=round_ms, gone=s.speed * round_ms / 1000, limit_hz=1000 / (2 * round_ms))


# ── the visitor's run ────────────────────────────────────────────────────────


def followed(balls: int, targets: int, right: int) -> float:
    """How many targets someone followed who named as many balls as there are targets, ``right`` of them rightly, if he
    guessed the others: K = (n·c − N²)/(n + c − 2N), and naught if that is less."""
    if not 0 <= right <= targets < balls:
        raise ValueError("of the balls some are targets, and of those some were named")
    # No better than blind guesses; past them the sum below the line is above naught.
    if balls * right <= targets * targets:
        return 0.0
    return (balls * right - targets * targets) / (balls + right - 2 * targets)
