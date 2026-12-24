"""The shower: a hand that turns the tap by what it feels, and water that comes late.

The exhibit (the page ``shower``) is a mixing tap, a long pipe and a shower head.
Whoever stands under it feels the water that left the tap a while ago and keeps
turning; when the hot water arrives, far too much of it is already in the pipe.

**The delay** (:func:`delay_s`). The water moves through the pipe as a plug, so it
comes ``τ`` = the pipe's volume over the flow later ("``τ = L/v``", M. M. Peet,
*Stability and Control of Functional Differential Equations*, arXiv:math/0607144,
§2.1, whose first example is a shower). The pipe is copper, 15 mm outside with a
wall of 1 mm, 0.13 litres a metre.

**The hand** (:func:`turned`). It turns the tap at a rate proportional to what is
missing at the head: ``u' = −k·(T − T*)``, and ``T(t) = u(t − τ)``. Together they are
the shower equation ``x' = −k·x(t − τ)`` of Chris Budd (*Plus*, 2021) and of Peet.
Only the product ``k·τ`` counts: up to ``1/e`` the water creeps to the wish without
ever passing it; up to ``π/2`` it swings and calms down; beyond, every swing is
larger than the last, until the tap runs against its stops (:func:`swing`).

**The hand that remembers** (``remembers``) is O. J. M. Smith's predictor of 1957 for
this pipe: it adds what it has set and not yet felt, ``T + u(t) − u(t − τ)``, and
turns by that. With the right delay the swings are gone and only the wait is left.

**The time loop** (:func:`later`). Steps of :data:`STEP_S`; the tap's positions of the
past are the water in the pipe. The hand that reacts is stepped with the trapezoidal
rule on known, past values, the one that remembers exactly over a step.

**Assumed:** 10 °C cold, 60 °C hot and 38 °C wished for, a tap whose position is the
temperature it mixes, ±1 °C that nobody minds, and the page's pipe and hand. The
start: the tap fully cold and the pipe full of cold water.

**What it leaves out.** Water that mixes on its way and warms the pipe; a skin that
feels late too; a person who learns after the first swing; pressure that drops when
someone else opens a tap; a flow that changes while the water is under way; a hand
that remembers the wrong pipe; hot and cold lines with a delay of their own.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: The pipe's bore: 15 mm outside, a wall of 1 mm.
BORE_MM = 13.0
#: The tap's two ends and the water one wishes for, °C (assumed).
COLD_C = 10.0
HOT_C = 60.0
WANTED_C = 38.0
#: As near as this the water is right (assumed).
COMFORT_C = 1.0
#: The time loop's step, and how much of the tap's past is kept: the page's 90 s and the longest delay.
STEP_S = 0.05
KEEP_S = 180.0
#: How long the figures' run goes on.
HORIZON_S = 600.0
HANDS = ("own", "reacts", "remembers")


@dataclass(frozen=True)
class Shower:
    #: The pipe from the tap to the head, and the flow through it.
    pipe_m: float = 10.0
    flow_l_min: float = 10.0
    #: Who turns: the visitor, the hand that goes by what it feels, the one that remembers what is under way.
    hand: str = "reacts"
    #: k: how much of what is missing the hand turns in a second, 1/s.
    eager: float = 0.12
    #: Where the visitor's own hand has the tap, °C.
    own_c: float = COLD_C

    def __post_init__(self) -> None:
        if not (math.isfinite(self.pipe_m) and 1 <= self.pipe_m <= 30):
            raise ValueError("the pipe is 1 to 30 m long")
        if not (math.isfinite(self.flow_l_min) and 4 <= self.flow_l_min <= 20):
            raise ValueError("4 to 20 litres flow a minute")
        if self.hand not in HANDS:
            raise ValueError(f"the hand is one of {', '.join(HANDS)}")
        if not (math.isfinite(self.eager) and 0.001 <= self.eager <= 1):
            raise ValueError("the hand turns 0.001 to 1 of what is missing a second")
        if not (math.isfinite(self.own_c) and COLD_C <= self.own_c <= HOT_C):
            raise ValueError(f"the tap mixes {COLD_C:g} to {HOT_C:g} °C")


def litres(s: Shower) -> float:
    """What the pipe holds."""
    return math.pi * (BORE_MM / 2) ** 2 * s.pipe_m / 1000


def delay_s(s: Shower) -> float:
    """τ: how long the water is under way."""
    return litres(s) / (s.flow_l_min / 60)


def mixed_at(taps: Sequence[float], back_s: float) -> float:
    """What the tap mixed ``back_s`` ago, from its positions a step apart, the last one now.
    Before the first the pipe held what the first one mixed."""
    last = len(taps) - 1
    at = last - back_s / STEP_S
    if at <= 0:
        return taps[0]
    low = min(int(at), last)
    return taps[low] + (at - low) * (taps[min(low + 1, last)] - taps[low])


def turned(s: Shower, taps: Sequence[float]) -> float:
    """The tap's position one step on."""
    if s.hand == "own":
        return s.own_c
    now, tau = taps[-1], delay_s(s)
    felt = mixed_at(taps, tau)
    if s.hand == "remembers":
        expected = felt + now - mixed_at(taps, tau)
        new = now + (WANTED_C - expected) * (1 - math.exp(-s.eager * STEP_S))
    else:
        new = now + s.eager * STEP_S * (WANTED_C - (felt + mixed_at(taps, tau - STEP_S)) / 2)
    return min(HOT_C, max(COLD_C, new))


def later(s: Shower, taps: Sequence[float], steps: int) -> list[float]:
    """The tap's past ``steps`` steps later, no longer than :data:`KEEP_S`."""
    out = list(taps)
    for _ in range(steps):
        out.append(turned(s, out))
    return out[-(round(KEEP_S / STEP_S) + 1) :]


def felt_c(s: Shower, seconds: float) -> list[float]:
    """The water at the head, step by step, from a tap fully cold."""
    taps = [COLD_C]
    for _ in range(round(seconds / STEP_S)):
        taps.append(turned(s, taps))
    back = delay_s(s) / STEP_S
    out = []
    for n in range(len(taps)):
        at = n - back
        low = max(0, math.floor(at))
        out.append(taps[0] if at <= 0 else taps[low] + (at - low) * (taps[low + 1] - taps[low]))
    return out


def _leading(turn: float) -> float:
    """The product ``k·τ`` whose slowest root turns by ``turn`` a delay: ``λτ = −ω/tan ω + iω`` in ``λ = −k·e^(−λτ)``."""
    return turn / math.sin(turn) * math.exp(-turn / math.tan(turn))


def swing(product: float) -> tuple[float, float] | None:
    """The slowest-dying part of ``x' = −k·x(t − τ)`` for ``product = k·τ``: how long a full swing
    takes, in delays, and how many times as large the next one is; ``None`` where nothing swings."""
    if product <= 1 / math.e:
        return None
    low, high = 1e-9, math.pi - 1e-3
    for _ in range(100):
        turn = (low + high) / 2
        low, high = (turn, high) if _leading(turn) < product else (low, turn)
    period = 2 * math.pi / turn
    return period, math.exp(-turn / math.tan(turn) * period)


@dataclass(frozen=True)
class ShowerFigures:
    litres: float
    delay_s: float
    #: The most eager hand that never passes the wish, 1/s.
    patient: float
    #: k·τ and what it makes of the water; ``None`` for the visitor's own hand.
    product: float | None
    regime: str | None
    #: From cold: the hottest water, the coldest after it, and when it is right for good.
    hottest_c: float | None
    coldest_c: float | None
    settled_s: float | None
    #: A full swing, and the next one's size over this one's, as long as the tap has room.
    period_s: float | None
    next_swing: float | None


def regime(s: Shower) -> str | None:
    """``creeps``, ``swings`` or ``grows``."""
    if s.hand == "own":
        return None
    product = s.eager * delay_s(s)
    if s.hand == "remembers" or product <= 1 / math.e:
        return "creeps"
    return "swings" if product < math.pi / 2 else "grows"


def figures(s: Shower) -> ShowerFigures:
    """The page's numbers for ``s``."""
    tau, way = delay_s(s), regime(s)
    patient = 1 / (math.e * tau)
    if way is None:
        return ShowerFigures(litres(s), tau, patient, None, None, None, None, None, None, None)
    felt = felt_c(s, HORIZON_S)
    top = max(range(len(felt)), key=felt.__getitem__)
    wrong = max(n for n, c in enumerate(felt) if abs(c - WANTED_C) > COMFORT_C) * STEP_S
    waves = None if way == "creeps" else swing(s.eager * tau)
    return ShowerFigures(
        litres=litres(s),
        delay_s=tau,
        patient=patient,
        product=s.eager * tau,
        regime=way,
        hottest_c=felt[top],
        coldest_c=None if waves is None else min(felt[top:]),
        settled_s=wrong if wrong < HORIZON_S - 3 * tau else None,
        period_s=None if waves is None else waves[0] * tau,
        next_swing=None if waves is None else waves[1],
    )
