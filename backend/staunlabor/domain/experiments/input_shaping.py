"""The load hangs still (the page ``craneload``): a crane's trolley sets off with its load on a rope, in one go or in two or three
pushes with a wait between them. With two equal pushes half a swing apart the load does not swing at all once the trolley is at speed.

**The model.** The load is a pendulum whose support the trolley moves, for swings small beside the rope. ``q`` is how far the load is
ahead of the trolley, ``ω = √(g/L)``: Khalid Sorensen, William Singhose and Stephen Dickerson, "A Controller Enabling Precise
Positioning and Sway Reduction in Cranes with On-Off Actuation" (IFAC 2005), Eq. (1), without its damping. A push is a jump of the
trolley's speed by ``Δv``; the load, still at the old speed, falls behind and swings: ``q = −(Δv/ω)·sin(ω·t)``. The swings of several
pushes add up.

**What is left** after the pushes is a sum of arrows, ``V = √(C² + S²)``, ``C = Σ Aᵢ·cos(ω·tᵢ)``, ``S = Σ Aᵢ·sin(ω·tᵢ)``, as a share
of one push's swing: Tarunraj Singh and William Singhose, "Tutorial on Input Shaping/Time Delay Control of Maneuvering Flexible
Structures", Eqs. (1) and (2). Two halves cancel at half a period, their Eq. (8); three pushes, a quarter, a half and a quarter, are
their ZVD shaper without damping, which forgives a wrong wait more readily.

**Left out:** friction and air (a real load comes to rest by itself, after minutes), the time the trolley's motor takes for a push, the
load's pull on the trolley, the hook as a second pendulum below the rope, hoisting on the way, wind; and that a wide swing takes a
little longer than a small one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G = 9.81
#: What each push adds, as a share of the trolley's speed in the end, by the number of pushes.
SHARES: tuple[tuple[float, ...], ...] = ((1.0,), (0.5, 0.5), (0.25, 0.5, 0.25))
#: How many swings the page shows after the last push.
SWINGS_AFTER = 2.5


def _within(name: str, v: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(v) and lowest <= v <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Setup:
    #: The rope from the trolley to the load's middle, m.
    rope_m: float = 5.5
    #: The trolley's speed in the end, m/s.
    speed_m_s: float = 1.5
    #: In how many pushes it gets there: 1, 2 or 3.
    pushes: int = 2
    #: The wait from one push to the next, s.
    wait_s: float = 1.0

    def __post_init__(self) -> None:
        _within("rope_m", self.rope_m, 2, 12)
        _within("speed_m_s", self.speed_m_s, 0.2, 2)
        if self.pushes not in (1, 2, 3):
            raise ValueError("pushes must be 1, 2 or 3")
        _within("wait_s", self.wait_s, 0, 5)


@dataclass(frozen=True)
class Moment:
    """Trolley and load ``t_s`` after the first push."""

    t_s: float
    #: How many pushes are made.
    made: int
    #: How far the trolley has come, m, and how fast it runs, m/s.
    trolley_m: float
    trolley_m_s: float
    #: How far the load is ahead of the trolley, m (behind it: below naught), and how fast it goes over the ground, m/s.
    ahead_m: float
    load_m_s: float
    #: The swing each push alone would have made, as ``ahead_m``; naught before it.
    parts_m: tuple[float, ...]


def at(s: Setup, t_s: float) -> Moment:
    """The moment ``t_s`` after the first push; before it everything stands still."""
    if not math.isfinite(t_s):
        raise ValueError("t_s must be a number")
    omega = math.sqrt(G / s.rope_m)
    made, way, speed, swing = 0, 0.0, 0.0, 0.0
    parts: list[float] = []
    for k, share in enumerate(SHARES[s.pushes - 1]):
        since = t_s - k * s.wait_s
        if since < 0:
            parts.append(0.0)
            continue
        step = share * s.speed_m_s
        made += 1
        way += step * since
        speed += step
        swing -= step * math.cos(omega * since)
        parts.append(0.0 - step / omega * math.sin(omega * since))
    return Moment(t_s, made, way, speed, sum(parts), speed + swing, tuple(parts))


@dataclass(frozen=True)
class Figures:
    #: How long the load takes to swing over and back, s, and half of it.
    period_s: float
    half_s: float
    #: How far it swings to each side after one single push to the full speed, m.
    one_go_m: float
    #: How far it swings to each side once all the pushes are made, m, as a share of that, and as the rope's lean, degrees.
    left_m: float
    share: float
    lean_deg: float
    #: When the last push is made, s, and how much later than in one go the trolley gets everywhere, s.
    last_s: float
    later_s: float
    #: How long the page's run is, s.
    end_s: float


def left_share(pushes: int, swings: float) -> float:
    """What is left of one push's swing after ``pushes`` pushes, ``swings`` whole swings from each to the next."""
    turn = 2 * math.pi * swings
    shares = SHARES[pushes - 1]
    return math.hypot(
        sum(a * math.cos(k * turn) for k, a in enumerate(shares)),
        sum(a * math.sin(k * turn) for k, a in enumerate(shares)),
    )


def figures(s: Setup) -> Figures:
    """The page's numbers of ``s``."""
    omega = math.sqrt(G / s.rope_m)
    period = 2 * math.pi / omega
    one_go = s.speed_m_s / omega
    share = left_share(s.pushes, s.wait_s / period)
    last = (s.pushes - 1) * s.wait_s
    return Figures(
        period_s=period,
        half_s=period / 2,
        one_go_m=one_go,
        left_m=share * one_go,
        share=share,
        lean_deg=math.degrees(math.asin(share * one_go / s.rope_m)),
        last_s=last,
        later_s=sum(a * k * s.wait_s for k, a in enumerate(SHARES[s.pushes - 1])),
        end_s=last + SWINGS_AFTER * period,
    )
