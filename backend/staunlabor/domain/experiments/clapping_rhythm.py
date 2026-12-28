"""Applause that finds one beat, and loses it again: a hall in which everyone claps at a pace of her own and heeds the
sound of all the others.

The exhibit is Néda and others' account of rhythmic applause ("Physics of the rhythmic applause", Phys. Rev. E 61, 6987,
2000, read in full as arXiv cond-mat/0006423; and their letter in Nature 403, 849, 2000, as cond-mat/0003001). They
recorded audiences in Romania and Hungary and had 73 pupils clap alone: people clap fast after a good performance, or
about half as fast when they want to clap together, and the slow paces lie much closer to one another. Their model is
Kuramoto's, taken over here.

**The model.** Each clapper is a hand on a dial that claps at the top. It turns at the clapper's own pace and is hurried
or held back towards the others: ``dθ/dt = s·ω + K·r·sin(ψ − θ)``, where ``r`` and ``ψ`` are the length and the
direction of the mean of all hands (Wikipedia, "Kuramoto model"). The own paces are drawn from a bell curve. ``s`` is the
share of the fast pace at which all clap at present: 1, or a half. So halving the pace halves the spread of the paces
too, and with it the least heed that gives a common beat, ``K_c = 2/(π·g(0)) = √(8/π)·s·σ``. Everything is counted in
claps a second here: the heed is ``K/2π``, by how much a clapper a quarter of a beat off is hurried.

**The steady state** (:func:`steady`), of a crowd without end: ``r = r·K·∫ cos²θ·g(K·r·sin θ) dθ``, solved by halving.

**The evening** (:func:`share_at`) is imposed, as in the paper's own simulation: fast, then all at half the pace, then
slowly faster until it is as fast as before, and round again. *When* an audience changes its pace the model does not say.

Stepped by the classical Runge–Kutta method, 50 times a second.

Left out: that a clap is a short bang and not a pull that lasts, that one hears one's neighbours best, the time sound
takes across the hall, that nobody keeps a pace exactly, and that the pupils' slow paces were closer together still than
half the fast ones' spread. The paper's equation (4), ``K_c = √(2/π³)·D``, is the same limit counted in turns a second
with ``D`` in radians a second; its simulation's 0.8 is in radians a second.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: One step of the reckoning, s.
STEP_S = 0.02
#: The chart's stretch, s, and the time over which the noise is averaged, s: the paper's "approximately 3s".
KEPT_S = 10.0
MEAN_S = 3.0
#: The slow pace as a share of the fast one: the paper's "period doubling".
HALF = 0.5
#: The evening: fast, then half as fast, then slowly faster again, s.
FAST_S = 6.0
SLOW_S = 12.0
HURRY_S = 16.0
#: Nobody's own pace is further from the mean than so many times the spread.
WIDEST = 3.0
#: The integral's points and the halvings of the steady state.
POINTS = 256
HALVINGS = 45

COUNT = (10, 1000)
RATE_HZ = (1.0, 5.0)
SPREAD_PCT = (5.0, 30.0)
HEED_HZ = (0.0, 1.5)
MODES = ("evening", "fast", "half")
#: The page's audience.
EXHIBIT_SEED = 1
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Hall:
    """The audience: how many, the mean fast pace in claps a second, the spread of the paces (one standard deviation, in
    per cent of the mean), the heed for the others in claps a second, and the pace asked for."""

    count: int = 1000
    rate_hz: float = 4.0
    spread_pct: float = 14.5
    heed_hz: float = 0.65
    mode: str = "evening"

    def __post_init__(self) -> None:
        if not (isinstance(self.count, int) and COUNT[0] <= self.count <= COUNT[1]):
            raise ValueError("the hall holds 10 to 1000 people")
        if not RATE_HZ[0] <= self.rate_hz <= RATE_HZ[1]:
            raise ValueError("the fast pace is 1 to 5 claps a second")
        if not SPREAD_PCT[0] <= self.spread_pct <= SPREAD_PCT[1]:
            raise ValueError("the paces spread by 5 to 30 per cent")
        if not HEED_HZ[0] <= self.heed_hz <= HEED_HZ[1]:
            raise ValueError("the heed is naught to 1.5 claps a second")
        if self.mode not in MODES:
            raise ValueError("the pace is fast, half or the evening's")


@dataclass(frozen=True)
class Run:
    """The hall at one moment: the steps so far, how far each one's own pace is from the mean in spreads, each hand's
    angle, the angle of a hand at the mean pace, and for the last ten seconds the claps and the agreement of each step."""

    steps: int
    offsets: tuple[float, ...]
    angles: tuple[float, ...]
    beat: float
    claps: tuple[int, ...]
    orders: tuple[float, ...]


@dataclass(frozen=True)
class ApplauseFigures:
    """The page's numbers: the mean pace asked for now, claps a second; the agreement ``r`` over the last three seconds;
    the claps a second and person in them; the spread of the paces now, the least heed for a common beat at this pace and
    at the fast one, claps a second; the agreement an endless crowd settles at; and the pace up to which a beat holds."""

    pace_hz: float
    order: float
    claps_hz: float
    spread_hz: float
    limit_hz: float
    fast_limit_hz: float
    settles: float
    holds_to_hz: float


def share_at(mode: str, time_s: float) -> float:
    """Which share of the fast pace is clapped ``time_s`` into the run."""
    if mode == "fast":
        return 1.0
    if mode == "half":
        return HALF
    now = time_s % (FAST_S + SLOW_S + HURRY_S)
    if now < FAST_S:
        return 1.0
    return HALF + (1 - HALF) * max(0.0, now - FAST_S - SLOW_S) / HURRY_S


def _mulberry(seed: int) -> Callable[[], float]:
    """Mulberry32 from ``seed``: the next draw in ``[0, 1)``."""
    state = seed

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = ((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t
        return ((t ^ (t >> 14)) & _MASK) / 4294967296

    return draw


def begin(count: int, seed: int) -> Run:
    """Everyone somewhere in a clap, with a pace of her own from the bell curve (Box and Muller's way)."""
    if not 0 <= seed <= _MASK:
        raise ValueError("a seed is a whole number from 0 to 2³² − 1")
    draw = _mulberry(seed)
    offsets, angles = [], []
    for _ in range(count):
        far = math.sqrt(-2 * math.log(1 - draw())) * math.cos(2 * math.pi * draw())
        offsets.append(max(-WIDEST, min(WIDEST, far)))
        angles.append(2 * math.pi * draw())
    return Run(0, tuple(offsets), tuple(angles), 0.0, (), ())


def _mean(angles: list[float]) -> tuple[float, float]:
    """The mean of all hands, across and up: ``r·cos ψ`` and ``r·sin ψ``."""
    return sum(map(math.cos, angles)) / len(angles), sum(map(math.sin, angles)) / len(angles)


def _turning(angles: list[float], own: list[float], pull: float) -> list[float]:
    """How fast each hand turns, rad/s: ``K·r·sin(ψ − θ)`` written out, so that no angle ``ψ`` is needed."""
    across, up = _mean(angles)
    return [w + pull * (up * math.cos(a) - across * math.sin(a)) for w, a in zip(own, angles, strict=True)]


def _stepped(angles: list[float], own: list[float], pull: float) -> list[float]:
    """All hands one step on, by Runge and Kutta."""
    h = STEP_S
    k1 = _turning(angles, own, pull)
    k2 = _turning([a + h / 2 * k for a, k in zip(angles, k1, strict=True)], own, pull)
    k3 = _turning([a + h / 2 * k for a, k in zip(angles, k2, strict=True)], own, pull)
    k4 = _turning([a + h * k for a, k in zip(angles, k3, strict=True)], own, pull)
    return [a + h / 6 * (p + 2 * q + 2 * r + s) for a, p, q, r, s in zip(angles, k1, k2, k3, k4, strict=True)]


def advance(run: Run, hall: Hall, steps: int) -> Run:
    """The hall ``steps`` steps later. A hand that passes the top claps."""
    if len(run.angles) != hall.count:
        raise ValueError("another hall's run")
    if not (isinstance(steps, int) and steps >= 0):
        raise ValueError("time goes forwards, in whole steps")
    turn, mean = 2 * math.pi, 2 * math.pi * hall.rate_hz
    full = [mean * (1 + hall.spread_pct / 100 * far) for far in run.offsets]
    angles, beat = list(run.angles), run.beat
    claps, orders = list(run.claps), list(run.orders)
    for step in range(run.steps, run.steps + steps):
        share = share_at(hall.mode, (step + 0.5) * STEP_S)
        moved = _stepped(angles, [share * w for w in full], turn * hall.heed_hz)
        claps.append(sum(a >= turn for a in moved))
        angles = [a - turn * math.floor(a / turn) for a in moved]
        beat = (beat + share * mean * STEP_S) % turn
        orders.append(math.hypot(*_mean(angles)))
    kept = round(KEPT_S / STEP_S)
    return Run(run.steps + steps, run.offsets, tuple(angles), beat, tuple(claps[-kept:]), tuple(orders[-kept:]))


def steady(ratio: float) -> float:
    """The agreement an endless crowd settles at, where the heed is ``ratio`` times the spread of the paces: the ``r``
    with ``1 = ratio·∫ cos²θ·φ(ratio·r·sin θ) dθ``, ``φ`` the bell curve; naught where there is none."""

    def excess(r: float) -> float:
        total = 0.0
        for k in range(POINTS):
            angle = math.pi * (k / POINTS - 0.5)
            total += math.cos(angle) ** 2 * math.exp(-((ratio * r * math.sin(angle)) ** 2) / 2)
        return ratio * total * math.pi / POINTS / math.sqrt(2 * math.pi) - 1

    low, high = 0.0, 1.0
    if excess(low) <= 0:
        return 0.0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if excess(middle) > 0:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def figures(run: Run, hall: Hall) -> ApplauseFigures:
    """The page's numbers for this moment."""
    share = share_at(hall.mode, run.steps * STEP_S)
    fast = hall.rate_hz * hall.spread_pct / 100
    limit = math.sqrt(8 / math.pi)
    last = round(MEAN_S / STEP_S)
    claps, orders = run.claps[-last:], run.orders[-last:]
    lasted = max(1, len(claps))
    return ApplauseFigures(
        pace_hz=share * hall.rate_hz,
        order=sum(orders) / lasted,
        claps_hz=sum(claps) / (lasted * STEP_S * hall.count),
        spread_hz=share * fast,
        limit_hz=limit * share * fast,
        fast_limit_hz=limit * fast,
        settles=steady(hall.heed_hz / (share * fast)),
        holds_to_hz=hall.rate_hz * hall.heed_hz / (limit * fast),
    )
