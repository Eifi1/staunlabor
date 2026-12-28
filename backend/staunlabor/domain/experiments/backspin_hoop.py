"""The hoop that comes back (the page ``backspinhoop``): a hoop thrown forwards and turning backwards slides away over the floor,
stops, and rolls home by itself, if it was turned fast enough.

The model: a rigid round body on a level floor, ``v`` its speed forwards and ``w = R·ω`` the speed its rim turns backwards at. The
lowest point moves over the floor at ``v + w``; as long as it does, sliding friction ``μ·m·g`` points backwards. It takes ``μ·g·t``
off ``v`` and ``μ·g·t/k`` off ``w``, ``k = I/(m·R²)`` the share that says how far out the mass sits: 1 for a hoop, 1/2 for a full
disc, 2/5 for a full ball (Wikipedia, "List of moments of inertia"). When the two are equal and opposite it rolls, at
``(v₀ − k·w₀)/(1 + k)``: below nought it comes back. C. Singh, "When physical intuition fails" (arXiv:1602.06637), has these
equations for a spinning wheel put down at rest, D. G. Alciatore's proof TP 4.1 has them for a ball; the throw with both is an
exercise of P. J. Emigh et al., "Learning Introductory Physics with Activities" (Oregon State University), without its answer.
All closed forms, no time loop.

Left out: the drag of rolling, which would stop a hoop that comes home slowly before it is there; air, a bounce as it lands, a hoop
that leans and turns a bend, a tube's thickness, a friction that changes with speed. The speed, the spin and the radius are the
page's own choice; the friction is rounded from the 0.296 that F. Akbar et al. (arXiv:1902.03573) measured for PVC on wood.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The body's radius: a gymnast's hoop of 80 cm, inside the 60 to 90 cm of Special Olympics' rules.
RADIUS_M = 0.4
_G = 9.80665


def _within(name: str, value: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(value) and lowest <= value <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Throw:
    """The speed forwards, m/s, the turns backwards per second, the sliding friction, and the body: its moment of inertia as a share
    of ``m·R²``."""

    speed_m_s: float = 3.0
    spin_per_s: float = 2.0
    friction: float = 0.3
    inertia: float = 1.0

    def __post_init__(self) -> None:
        _within("speed_m_s", self.speed_m_s, 0, 5)
        _within("spin_per_s", self.spin_per_s, 0, 5)
        _within("friction", self.friction, 0.1, 0.6)
        _within("inertia", self.inertia, 0.4, 1)


@dataclass(frozen=True)
class Outcome:
    """What comes of the throw: the rim's speed from the spin, m/s; when, s, and where, m, it stops slipping, and the speed it then
    rolls at, m/s, backwards negative; the turns per second from which on it would come back; and, if it comes back, its farthest
    place, m, when it is home again, s, and how fast it is there, m/s (all three ``None`` if not, or if it was not thrown)."""

    rim_m_s: float
    grips_s: float
    grips_m: float
    roll_m_s: float
    needed_per_s: float
    out_m: float | None
    home_s: float | None
    home_m_s: float | None


@dataclass(frozen=True)
class Moment:
    """The body at one moment: its place, m from the throw, its speed, m/s, the speed its rim turns backwards at, m/s, and how far it
    has turned backwards, turns."""

    x_m: float
    speed_m_s: float
    rim_m_s: float
    turns: float


def outcome(d: Throw) -> Outcome:
    """The page's numbers for ``d``."""
    v, k = d.speed_m_s, d.inertia
    rim = math.tau * RADIUS_M * d.spin_per_s
    slows = d.friction * _G
    grips_s = (v + rim) / (slows * (1 + 1 / k))
    grips_m = v * grips_s - slows * grips_s**2 / 2
    roll = (v - k * rim) / (1 + k)
    out = home = passes = None
    if roll < 0 < v:
        out = v**2 / (2 * slows)
        # Spun hard enough, it is home before it has stopped slipping: then as fast as it was thrown.
        home, passes = (2 * v / slows, -v) if grips_m <= 0 else (grips_s - grips_m / roll, roll)
    return Outcome(
        rim_m_s=rim,
        grips_s=grips_s,
        grips_m=grips_m,
        roll_m_s=roll,
        needed_per_s=v / (k * math.tau * RADIUS_M),
        out_m=out,
        home_s=home,
        home_m_s=passes,
    )


def moment(d: Throw, t_s: float) -> Moment:
    """The body ``t_s`` seconds after the throw; it rolls on for ever, past the place of the throw too."""
    if not (math.isfinite(t_s) and t_s >= 0):
        raise ValueError("t_s must be nought or more")
    end = outcome(d)
    slips = min(t_s, end.grips_s)
    rolls = t_s - slips
    slows = d.friction * _G
    speed = d.speed_m_s - slows * slips
    rim = end.rim_m_s - slows / d.inertia * slips
    x = d.speed_m_s * slips - slows * slips**2 / 2 + end.roll_m_s * rolls
    way = (end.rim_m_s + rim) / 2 * slips - end.roll_m_s * rolls
    return Moment(x_m=x, speed_m_s=speed, rim_m_s=rim, turns=way / (math.tau * RADIUS_M))
