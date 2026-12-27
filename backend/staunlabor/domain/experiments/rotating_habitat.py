"""Weight made by turning (the page ``spinhabitat``): a ring in space, turning, and a ball let go or thrown in it.

Far from any planet nothing falls. In a turning ring the floor pushes whoever stands on it round the circle, and that
push feels like weight. A ball let go is pushed by nothing: it flies straight on, and the floor comes to meet it.

**The weight** (:func:`gravity_ms2`). ``a = Ω²·ρ`` at the distance ``ρ`` from the axis (Wikipedia, "Rotating wheel
space station": ``a = -ω²r``), so the head, nearer to the axis, weighs less than the feet by the share ``H/R``
(Wikipedia, "Artificial gravity": the centrifugal force "is directly proportional to the distance from the axis").

**The ball** (:func:`outside`). Seen from outside it leaves the hand with the hand's own speed ``Ω·(R − h)`` and the
throw's, and keeps both: a straight line, until it is ``R`` from the axis (:func:`lands_s`, a quadratic equation).
Turned back by the ring's own turning it is what the people in the ring see (:func:`riding`): a curve, the one the
centrifugal and the Coriolis force draw. The unit test and a check case step those two forces and get the same place.

**A ball let go** (:func:`drop_offset_m`, derived; no source read has the formula). It flies ``√(R² − (R−h)²)`` and
meets the floor at ``R·φ`` with ``cos φ = 1 − h/R``; in that time the feet have gone ``R·tan φ`` along the floor. So it
lands ``R·(tan φ − φ)`` behind them, against the turning, **and the turning's speed is not in it**: only a larger ring
brings the ball nearer to the feet. T. W. Hall's slides (ESA workshop, 2019) label the paths of dropped particles by
``h/R_f`` alone.

**How fast is too fast** (:data:`PROPOSALS_RPM`). Five proposals of comfort limits as T. W. Hall's SpinCalc lists them
(Hill and Schnitzer 1962, Gilruth 1969, Gordon and Gervais 1969, Stone 1973, Cramer 1985): at most 4, 6, 6, 6 and 3
turns a minute. They have further limits (radius, rim speed, weight), which are not counted here. The authors disagree,
the experiments behind them were made on the ground, and people have got used to faster turning.

**The page's ring** (:class:`Setup`), chosen here: 10 m from the axis to the floor, 9.5 turns a minute, a ball let go
1.5 m up. A person is taken as 1.75 m tall.

**What it leaves out.** The air, which turns with the ring and would carry the ball a little; anything between the
floor and the axis (the ring is open to its middle); the ball's size and its bounce; the ring's wobble when people walk;
what a turning head feels, for which there are only the proposals' limits.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: Standard gravity, m/s².
G0 = 9.80665
#: A person's height, chosen here.
PERSON_M = 1.75
#: The most turns a minute five proposals allow, as SpinCalc lists them, in their years' order.
PROPOSALS_RPM = (4.0, 6.0, 6.0, 6.0, 3.0)
#: The sliders' ends: axis to floor, m; turns a minute; the hand above the floor, m; the throw, m/s.
RADIUS_M = (8.0, 1000.0)
RPM = (0.5, 15.0)
HEIGHT_M = (0.5, 5.0)
SPEED_M_S = (0.0, 25.0)
#: A ball longer in the air than this is not followed to the floor, s: thrown back almost as fast as the hand goes round
#: it only drifts.
LONGEST_S = 300.0
#: Slower than this, seen from outside, the ball stands still, m/s: rounding, not a drift. Then it never lands.
STILL_M_S = 1e-9

Throw = Literal["drop", "up", "with", "against"]
THROWS: tuple[Throw, ...] = ("drop", "up", "with", "against")


@dataclass(frozen=True)
class Setup:
    #: R: from the axis to the floor.
    radius_m: float = 10.0
    #: Turns a minute.
    rpm: float = 9.5
    #: h: the hand above the floor.
    height_m: float = 1.5
    #: Let go, or thrown up, with the turning or against it, as the thrower sees it.
    throw: Throw = "drop"
    #: How fast it is thrown, against the hand; not used by a ball let go.
    speed_m_s: float = 3.0

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the ring's radius, m,", self.radius_m, RADIUS_M),
            ("the turns a minute", self.rpm, RPM),
            ("the hand's height, m,", self.height_m, HEIGHT_M),
            ("the throw's speed, m/s,", self.speed_m_s, SPEED_M_S),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} must be {low:g} to {high:g}")
        if self.throw not in THROWS:
            raise ValueError("a ball is let go or thrown up, with or against the turning")


def rate(rpm: float) -> float:
    """``Ω = 2π·n/60``, rad/s."""
    return 2 * math.pi * rpm / 60


def gravity_ms2(rpm: float, from_axis_m: float) -> float:
    """``a = Ω²·ρ``: how hard the floor must push to keep somebody ``ρ`` from the axis going round."""
    return rate(rpm) ** 2 * from_axis_m


def velocity(s: Setup) -> tuple[float, float]:
    """The ball's velocity as it leaves the hand, seen from outside: along the turning and up, m/s."""
    hand = rate(s.rpm) * (s.radius_m - s.height_m)
    if s.throw == "up":
        return hand, s.speed_m_s
    if s.throw == "with":
        return hand + s.speed_m_s, 0.0
    if s.throw == "against":
        return hand - s.speed_m_s, 0.0
    return hand, 0.0


def lands_s(s: Setup) -> float | None:
    """When the ball is ``R`` from the axis: the later root of ``|p₀ + v₀·t|² = R²``; ``None`` if that takes longer
    than :data:`LONGEST_S` or never comes."""
    along, up = velocity(s)
    inside = s.radius_m - s.height_m
    fast = along**2 + up**2
    left = s.height_m * (2 * s.radius_m - s.height_m)
    # As a product, so that a ball all but at rest divides by nothing.
    way = inside * up + math.sqrt((inside * up) ** 2 + fast * left)
    return way / fast if way < LONGEST_S * fast else None


def outside(s: Setup, t: float) -> tuple[float, float]:
    """The ball at ``t`` seen from outside: metres along the turning and up from where the feet stood at the throw."""
    along, up = velocity(s)
    return along * t, s.height_m + up * t


def riding(s: Setup, t: float) -> tuple[float, float]:
    """The same place as the people in the ring see it, from the feet: turned back round the axis by ``Ω·t``."""
    x, y = outside(s, t)
    turned = rate(s.rpm) * t
    down = s.radius_m - y
    return (
        x * math.cos(turned) - down * math.sin(turned),
        s.radius_m - (x * math.sin(turned) + down * math.cos(turned)),
    )


def offset_m(s: Setup) -> float | None:
    """How far from the feet the ball lands, along the floor the shorter way, with the turning positive; ``None``
    where :func:`lands_s` is."""
    t = lands_s(s)
    if t is None:
        return None
    x, y = riding(s, t)
    return s.radius_m * math.atan2(x, s.radius_m - y)


def drop_offset_m(radius_m: float, height_m: float) -> float:
    """``R·(tan φ − φ)``, ``cos φ = 1 − h/R``: how far behind the feet a ball let go lands, whatever the turning."""
    tangent = math.sqrt(height_m * (2 * radius_m - height_m)) / (radius_m - height_m)
    return radius_m * (tangent - math.atan(tangent))


@dataclass(frozen=True)
class HabitatFigures:
    #: The weight at the floor, m/s² and as a share of the Earth's; at the head of a person standing.
    feet_ms2: float
    feet_g: float
    head_g: float
    #: How much less the head weighs than the feet, as a share.
    head_less: float
    #: How fast the floor moves.
    rim_m_s: float
    #: How fast the hand moves: thrown back as fast, the ball stands still seen from outside.
    hand_m_s: float
    #: When and where the ball lands; ``None`` where it does not, or only after :data:`LONGEST_S`.
    lands_s: float | None
    offset_m: float | None
    #: Whether it stands still seen from outside, and so never lands.
    still: bool
    #: How far behind the feet a ball only let go from this height lands.
    drop_m: float
    #: The turns a minute that give the Earth's weight in this ring, and the ring that gives it at these turns.
    one_g_rpm: float
    one_g_radius_m: float
    #: How many of the five proposals allow this turning.
    allowed_by: int


def figures(s: Setup) -> HabitatFigures:
    """The page's numbers."""
    feet = gravity_ms2(s.rpm, s.radius_m)
    head = gravity_ms2(s.rpm, s.radius_m - PERSON_M)
    turn = rate(s.rpm)
    return HabitatFigures(
        feet_ms2=feet,
        feet_g=feet / G0,
        head_g=head / G0,
        head_less=1 - head / feet,
        rim_m_s=turn * s.radius_m,
        hand_m_s=turn * (s.radius_m - s.height_m),
        lands_s=lands_s(s),
        offset_m=offset_m(s),
        still=math.hypot(*velocity(s)) < STILL_M_S,
        drop_m=drop_offset_m(s.radius_m, s.height_m),
        one_g_rpm=math.sqrt(G0 / s.radius_m) * 60 / (2 * math.pi),
        one_g_radius_m=G0 / turn**2,
        allowed_by=sum(s.rpm <= most for most in PROPOSALS_RPM),
    )
