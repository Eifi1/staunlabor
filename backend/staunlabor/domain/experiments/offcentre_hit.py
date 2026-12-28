"""The hit that turns (the page ``airhockeyspin``): a body floating on air is struck by a hammer, once in its middle and once beside it.

**The body.** 50 g and 90 mm wide, at rest on a cushion of air: a disc with a light, straight ledge across its middle, or a slender bar. The
hammer meets the ledge or the bar at right angles, ``b`` beside the centre. The ledge is there because a bare round disc, struck without
friction, is always pushed towards its centre and does not turn.

**The push.** An impulse ``J`` gives the centre ``v = J/m``, wherever it acts, and the turning ``ω = J·b/I`` (Wikipedia "Center of
percussion"; A. K. Singal, arXiv 1708.05062, section 3.1, whose rod struck at its end has three times as much energy in turning as in
flight). ``I`` is ``m·R²/2`` for the disc, ``m·L²/12`` for the bar.

**The hammer.** Where it is struck, the body answers like a loose lump of ``m_eff = 1/(1/m + b²/I)`` (H. Föll, University of Kiel). With
Newton's coefficient of restitution ``e`` a hammer of mass ``M`` and speed ``u`` hands over ``J = (1 + e)·u/(1/M + 1/m + b²/I)``: less, the
farther out it strikes. So there are two ways to compare: the same **push**, for which the hammer beside the centre must come faster, and
the same **swing**, which gives less push there. A light hammer that does not bounce is the bullet that sticks in a block.

**Left out:** friction and the drag of the air, how long the blow lasts, bending; after its one blow the hammer is taken away, though a heavy
one would run after the body. The hammer is a point that does not turn.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

SHAPES = ("disc", "bar")
#: The same impulse on both bodies, or the same hammer at the same speed.
WAYS = ("push", "swing")
#: The body's mass, g, and its width, mm: chosen, the size of a puck for an air hockey table.
MASS_G = 50.0
WIDE_MM = 90.0
#: How far the bodies fly in view, mm.
TRACK_MM = 600.0


def _within(name: str, v: float, lowest: float, highest: float) -> None:
    if not (math.isfinite(v) and lowest <= v <= highest):
        raise ValueError(f"{name} must be {lowest:g} to {highest:g}")


@dataclass(frozen=True)
class Setup:
    #: ``"disc"`` or ``"bar"``.
    shape: str = "disc"
    #: ``"push"`` or ``"swing"``: what is the same for both bodies.
    way: str = "push"
    #: How far beside the centre the second hammer strikes, mm.
    offset_mm: float = 30.0
    hammer_g: float = 100.0
    #: The hammer's speed for the blow in the middle, cm/s.
    speed_cm_s: float = 75.0
    #: The coefficient of restitution between hammer and body.
    bounce: float = 0.6

    def __post_init__(self) -> None:
        if self.shape not in SHAPES:
            raise ValueError(f"shape must be one of {', '.join(SHAPES)}")
        if self.way not in WAYS:
            raise ValueError(f"way must be one of {', '.join(WAYS)}")
        _within("offset_mm", self.offset_mm, 0, WIDE_MM / 2)
        _within("hammer_g", self.hammer_g, 2, 500)
        _within("speed_cm_s", self.speed_cm_s, 20, 200)
        _within("bounce", self.bounce, 0, 1)


@dataclass(frozen=True)
class Blow:
    """One body after its blow."""

    #: The speed the hammer comes with, cm/s.
    hammer_cm_s: float
    #: The impulse it hands over, mN·s.
    push_mns: float
    #: How heavy the body is to the hammer at this place, g.
    answers_g: float
    #: The speed of the body's centre, and of the place that was struck, cm/s.
    flight_cm_s: float
    spot_cm_s: float
    #: How long the centre takes for ``TRACK_MM``, s, and how often the body turns on the way.
    track_s: float
    turns: float
    #: Where the hammer's energy is afterwards, mJ: in the flight, in the turning, still in the hammer, and lost as heat and sound.
    flight_mj: float
    spin_mj: float
    kept_mj: float
    heat_mj: float


def blow(s: Setup, offset_mm: float) -> Blow:
    """The body of ``s`` struck ``offset_mm`` beside its centre."""
    _within("offset_mm", offset_mm, 0, WIDE_MM / 2)
    # In g, m and s: energies come out in mJ, impulses in mN·s.
    m, hammer, b, wide = MASS_G, s.hammer_g, offset_mm / 1000, WIDE_MM / 1000
    inertia = m * wide**2 / (8 if s.shape == "disc" else 12)
    answers = 1 / (1 / m + b * b / inertia)
    middle = s.speed_cm_s / 100
    # The same push needs a faster hammer beside the centre: there the body gives way more easily.
    u = middle if s.way == "swing" else middle * (1 / hammer + 1 / answers) / (1 / hammer + 1 / m)
    push = (1 + s.bounce) * u / (1 / hammer + 1 / answers)
    v, omega = push / m, push * b / inertia
    return Blow(
        hammer_cm_s=100 * u,
        push_mns=push,
        answers_g=answers,
        flight_cm_s=100 * v,
        spot_cm_s=100 * (v + omega * b),
        track_s=TRACK_MM / 1000 / v,
        turns=omega * TRACK_MM / 1000 / v / (2 * math.pi),
        flight_mj=m * v * v / 2,
        spin_mj=inertia * omega**2 / 2,
        kept_mj=hammer * (u - push / hammer) ** 2 / 2,
        heat_mj=(1 - s.bounce**2) * u * u / (1 / hammer + 1 / answers) / 2,
    )
