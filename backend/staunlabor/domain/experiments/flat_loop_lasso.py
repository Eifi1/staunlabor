"""The lasso lies flat in the air (the page ``trickroping``): a rope that runs through an eye at its own end is spun by a hand going
round in a small circle, and the loop stays open and level. The trick ropers' first trick, the "flat loop".

The model is C. G. Tully and K. T. McDonald's ("Spinning Lasso", Princeton, 2009): a round, level loop of radius ``r`` turns at ``ω``
under the hand; the rest of the rope, the spoke, runs straight from the hand to the eye, tilted by ``θ``. The spinning rope pulls
itself taut with ``T = μ·ω²·r²``; the spoke carries the loop and the eye, ``T·cos θ = (2π + sin θ)·μ·r·g``; the rope slides through
the eye without friction, so both pulls are the same rope's. With the rope's whole length, ``S = 2π·r + r/sin θ``, which the note
leaves open, both follow from the hand's speed. Below ``ω² = 64·g/S`` no loop holds; above it there are two sizes: at the larger the
loop stays, and from the smaller it falls shut or grows.

**The page's own.** How the loop gets there: its share ``q`` of the rope changes by ``dq/dt = (q/τ)·(T_loop − T_spoke)/(T_loop +
T_spoke)``. The sign is the model's; the pace, ``τ`` = 0.5 s, is assumed.

Left out: the air, the hand's small circle itself (the hand stands over the loop's middle) and with it what drives the loop; friction
in the eye; the spoke's own weight, apart from the loop's tilt; the rope's stiffness and twist; an eye lighter or heavier than ``μ·r·
sin θ``, which keeps the loop round. The other shapes a spun lasso takes (Brun, Ribe and Audoly, 2014) are not this model's.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

GRAVITY = 9.81
#: The pace at which the loop opens or closes, s: assumed.
PACE_S = 0.5
#: A loop with less of the rope than this counts as shut.
SHUT_SHARE = 0.1
#: The longest step of the time loop, s.
STEP_S = 0.005
#: With this share of the rope in the loop the spoke would lie level.
_LEVEL_SHARE = math.tau / (math.tau + 1)


def _within(name: str, value: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(value) and lowest <= value <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Lasso:
    """The rope's length, m, and mass, g/m, the hand's turns a second, and the share of the rope that is in the loop at the start."""

    rope_m: float = 4.6
    gram_per_m: float = 60.0
    hand_hz: float = 2.0
    start_share: float = 0.6

    def __post_init__(self) -> None:
        _within("rope_m", self.rope_m, 1, 8)
        _within("gram_per_m", self.gram_per_m, 5, 500)
        _within("hand_hz", self.hand_hz, 0.5, 3.5)
        _within("start_share", self.start_share, 0.15, 0.86)


@dataclass(frozen=True)
class Balance:
    """The slowest hand that keeps a loop of this rope open, turns a second, and the loop's share of the rope there; at the lasso's
    own speed the share below which the loop falls shut and the share it opens to, both nought if the hand is too slow."""

    least_hz: float
    least_share: float
    tipping_share: float
    open_share: float


@dataclass(frozen=True)
class Loop:
    """The loop with a share of the rope in it: its radius, m, the spoke's length, m, and tilt from the upright, degrees, how far the
    loop hangs below the hand, m, the rope's speed, m/s, the pull in the spinning loop and the one the spoke needs to carry it, N,
    and by how much a loop in balance tilts from the level, degrees."""

    radius_m: float
    spoke_m: float
    angle_deg: float
    drop_m: float
    speed_m_s: float
    spin_n: float
    carry_n: float
    tilt_deg: float


def _sine(share: float) -> float:
    """``sin θ = r/L``: the loop's radius over the spoke's length."""
    return share / (math.tau * (1 - share))


def _halved(low: float, high: float, is_low: Callable[[float], bool]) -> float:
    """Where ``is_low`` turns false between ``low`` and ``high``."""
    for _ in range(80):
        middle = (low + high) / 2
        if is_low(middle):
            low = middle
        else:
            high = middle
    return (low + high) / 2


def balance_hz(rope_m: float, share: float) -> float:
    """The hand's speed at which the two pulls are equal with ``share`` of the rope in the loop, turns a second."""
    _within("rope_m", rope_m, 1, 8)
    if not 0 < share < _LEVEL_SHARE:
        raise ValueError("share must be above 0 and leave the spoke sloping")
    sine = _sine(share)
    radius = share * rope_m / math.tau
    return math.sqrt(GRAVITY * (math.tau + sine) / (radius * math.sqrt(1 - sine**2))) / math.tau


def _least_share() -> float:
    """The share that asks for the slowest hand: where ``(2π + s)·(2π + 1/s)/√(1 − s²)`` is least, ``s = sin θ``."""
    sine = _halved(0.1, 0.9, lambda s: 1 / (math.tau + s) - 1 / (s * (math.tau * s + 1)) + s / (1 - s**2) < 0)
    return math.tau * sine / (1 + math.tau * sine)


def balance(lasso: Lasso) -> Balance:
    """The slowest hand for ``lasso``'s rope and the two loops its hand's speed can hold."""
    best = _least_share()
    least = balance_hz(lasso.rope_m, best)
    tipping = opened = 0.0
    if lasso.hand_hz >= least:
        tipping = _halved(1e-6, best, lambda q: balance_hz(lasso.rope_m, q) > lasso.hand_hz)
        opened = _halved(best, _LEVEL_SHARE - 1e-9, lambda q: balance_hz(lasso.rope_m, q) < lasso.hand_hz)
    return Balance(least_hz=least, least_share=best, tipping_share=tipping, open_share=opened)


def loop(lasso: Lasso, share: float) -> Loop:
    """The loop of ``lasso`` with ``share`` of the rope in it."""
    if not 0 < share < _LEVEL_SHARE:
        raise ValueError("share must be above 0 and leave the spoke sloping")
    sine = _sine(share)
    cosine = math.sqrt(1 - sine**2)
    radius, spoke = share * lasso.rope_m / math.tau, (1 - share) * lasso.rope_m
    speed = math.tau * lasso.hand_hz * radius
    density = lasso.gram_per_m / 1000
    # Tully and McDonald's (18), over the loop's weight: the eye weighs sin θ/2π of it, the spoke 1/(2π·sin θ).
    eye, rest = sine / math.tau, 1 / (math.tau * sine)
    held = (math.tau + sine) / cosine * (3 / 4 + eye + rest / 3) - (1 + eye + rest / 2) * sine / cosine
    return Loop(
        radius_m=radius,
        spoke_m=spoke,
        angle_deg=math.degrees(math.asin(sine)),
        drop_m=spoke * cosine,
        speed_m_s=speed,
        spin_n=density * speed**2,
        carry_n=density * GRAVITY * radius * (math.tau + sine) / cosine,
        tilt_deg=math.degrees(1 / held),
    )


def _rate(lasso: Lasso, share: float) -> float:
    """``dq/dt``, 1/s."""
    sine = _sine(share)
    radius = share * lasso.rope_m / math.tau
    # The spinning loop's pull over the one the spoke needs; with a level spoke no pull would carry the loop.
    ratio = (math.tau * lasso.hand_hz) ** 2 * radius * math.sqrt(max(0.0, 1 - sine**2)) / (GRAVITY * (math.tau + sine))
    return share / PACE_S * (ratio - 1) / (ratio + 1)


def advance(lasso: Lasso, share: float, seconds: float) -> float:
    """The loop's share of the rope ``seconds`` later, by Runge and Kutta's fourth-order steps; a loop once shut stays shut."""
    if not (math.isfinite(seconds) and 0 <= seconds <= 60):
        raise ValueError("seconds must be 0 to 60")
    count = math.ceil(seconds / STEP_S)
    for _ in range(count):
        if share <= SHUT_SHARE:
            return SHUT_SHARE
        h = seconds / count
        k1 = _rate(lasso, share)
        k2 = _rate(lasso, share + h / 2 * k1)
        k3 = _rate(lasso, share + h / 2 * k2)
        k4 = _rate(lasso, share + h * k3)
        share = min(share + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4), _LEVEL_SHARE - 1e-6)
    return max(share, SHUT_SHARE)
