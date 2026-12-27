"""The ball that turns late: a bowling ball let go with side spin, its slide over
the oiled and the dry part of the lane, and the angle it comes to the pins at
(the page ``bowlinghook``).

**The ball** is a uniform sphere, let go in the middle of the foul line at speed
``v``, aimed ``aim_deg`` to the right. Its spin carries the rim at ``w = R·ω``; the
way that spin would roll is turned to the left of the ball's way by the axis
rotation ``α``. Naught is a ball rolling straight ahead, 90° pure side spin.

**The slide** (A. P. Ivanov and N. N. Erdakova, "On a mechanical lens",
arXiv:1509.01413; the same equations in S. Ji et al., arXiv:2210.06753). The
point of contact slips at ``u``, the ball's velocity less the rim's; friction
``μ·g`` acts against it. For a uniform ball the slip's direction never changes, on
whatever lane: only its size falls, at ``(7/2)·μ·g``, so the way is a parabola on
each surface and the ball rolls after ``2u/(7μg)``. Rolling, it goes straight.

**What follows** (derived). By the time it rolls, friction has changed the
ball's velocity by ``(2/7)·u``, whatever ``μ`` was: it ends at ``(5/7)·v + (2/7)·w``, both
taken as arrows. So the whole turn, ``tan θ = 2w·sin α/(5v + 2w·cos α)``, hangs on
the throw alone; the oil settles where along the lane it happens, and whether
there is lane enough.

**The lane.** 60 ft from the foul line to the head pin, 39 boards of 2.74 cm
wide; ``μ`` 0.04 on oil and 0.2 on dry boards (both papers). The pocket: the ball's
middle 1.3 to 14.0 cm beside the lane's (Ji et al.); right of it here.

**What it leaves out, and why.** The weight block and a centre of mass beside
the middle, which make a real ball turn on and hook more: a simulation that has
both (real-world-physics-problems.com) gives 3.3° where this ball gives 2.1°. Oil
laid thicker in the middle and carried down the lane; the axis tilt; rolling
resistance; the pins themselves: the reckoning ends at the head pin's line, by the
ball's middle. Closed forms on every stretch, nothing is stepped.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.constants import G

#: A typical ball's radius, m.
RADIUS_M = 0.1085
#: From the foul line to the head pin: 60 ft; from the lane's middle to its edge: 39 boards of 2.74 cm, halved.
LANE_M = 18.288
HALF_M = 39 * 0.0274 / 2
#: Sliding friction on oil and on dry boards.
OIL = 0.04
DRY = 0.2
#: How far right of the lane's middle the ball's middle comes in, m, for the pocket.
POCKET_M = (0.013, 0.14)
#: The bounds of a throw: speed, turns a minute, axis rotation, how far the oil reaches, the aim to the right.
SPEEDS_M_S = (5.0, 11.0)
REVS_RPM = (0.0, 600.0)
ROTATIONS_DEG = (0.0, 90.0)
OILS_M = (0.0, LANE_M)
AIMS_DEG = (0.0, 5.0)

Surface = Literal["oil", "dry", "rolling"]
Outcome = Literal["pocket", "beside", "gutter"]


@dataclass(frozen=True)
class Throw:
    speed_m_s: float = 8.0
    #: The ball's own turning as it is let go, turns a minute.
    revs_rpm: float = 350.0
    #: ``α``: how far to the left of its way the ball's spin would roll it.
    rotation_deg: float = 45.0
    #: How far down the lane the oil reaches; dry from there on.
    oil_m: float = 12.2
    #: How far to the right of straight ahead the ball is sent.
    aim_deg: float = 2.75

    def __post_init__(self) -> None:
        def within(value: float, ends: tuple[float, float], what: str) -> None:
            if not ends[0] <= value <= ends[1]:
                raise ValueError(f"{what} is {ends[0]:g} to {ends[1]:g}")

        within(self.speed_m_s, SPEEDS_M_S, "the ball's speed, m/s,")
        within(self.revs_rpm, REVS_RPM, "the ball's turns a minute")
        within(self.rotation_deg, ROTATIONS_DEG, "the axis rotation, degrees,")
        within(self.oil_m, OILS_M, "the oil's length, m,")
        within(self.aim_deg, AIMS_DEG, "the aim, degrees,")


@dataclass(frozen=True)
class Place:
    """``x`` along the lane from the foul line, ``y`` to the left of its middle."""

    x_m: float
    y_m: float
    vx_m_s: float
    vy_m_s: float
    #: ``u``: how fast the point of contact slips.
    slip_m_s: float


@dataclass(frozen=True)
class Leg:
    """A stretch of the way on one surface, with a steady acceleration."""

    surface: Surface
    start_s: float
    lasts_s: float
    x_m: float
    y_m: float
    vx_m_s: float
    vy_m_s: float
    slip_m_s: float
    ax_m_s2: float
    ay_m_s2: float


def _at(leg: Leg, t: float) -> Place:
    """``leg`` after ``t`` seconds of it."""
    return Place(
        x_m=leg.x_m + leg.vx_m_s * t + leg.ax_m_s2 * t * t / 2,
        y_m=leg.y_m + leg.vy_m_s * t + leg.ay_m_s2 * t * t / 2,
        vx_m_s=leg.vx_m_s + leg.ax_m_s2 * t,
        vy_m_s=leg.vy_m_s + leg.ay_m_s2 * t,
        slip_m_s=max(0.0, leg.slip_m_s - 7 / 2 * math.hypot(leg.ax_m_s2, leg.ay_m_s2) * t),
    )


def _reaches_s(gap: float, v: float, a: float) -> float:
    """When ``v·t + a·t²/2`` first comes to ``gap``; never is infinity."""
    root = v * v + 2 * a * gap
    if root < 0:
        return math.inf
    q = v + math.copysign(math.sqrt(root), v)
    times = [2 * gap / q if q else 0.0, -q / a if a else 0.0]
    return min((t for t in times if t > 0), default=math.inf)


def _start(throw: Throw) -> tuple[Place, float, float]:
    """The ball as it is let go, and the direction friction pushes it in, all the way."""
    aim, spin = math.radians(-throw.aim_deg), math.radians(throw.rotation_deg - throw.aim_deg)
    rim = RADIUS_M * throw.revs_rpm * 2 * math.pi / 60
    vx, vy = throw.speed_m_s * math.cos(aim), throw.speed_m_s * math.sin(aim)
    ux, uy = vx - rim * math.cos(spin), vy - rim * math.sin(spin)
    slip = math.hypot(ux, uy)
    if slip < 1e-12:
        return Place(0.0, 0.0, vx, vy, 0.0), 0.0, 0.0
    return Place(0.0, 0.0, vx, vy, slip), -ux / slip, -uy / slip


def course(throw: Throw) -> tuple[Leg, ...]:
    """The ball's way, stretch by stretch, to the head pin's line or over the lane's edge."""
    now, ex, ey = _start(throw)
    legs: list[Leg] = []
    clock = 0.0
    surface: Surface = "oil" if throw.oil_m > 0 else "dry"
    while True:
        if now.slip_m_s == 0:
            surface = "rolling"
        push = {"oil": OIL * G, "dry": DRY * G, "rolling": 0.0}[surface]
        ax, ay = push * ex, push * ey
        rolls = 2 * now.slip_m_s / (7 * push) if push else math.inf
        dries = _reaches_s(throw.oil_m - now.x_m, now.vx_m_s, ax) if surface == "oil" else math.inf
        over = min(_reaches_s(end - now.y_m, now.vy_m_s, ay) for end in (-HALF_M, HALF_M))
        done = min(_reaches_s(LANE_M - now.x_m, now.vx_m_s, ax), over)
        lasts = min(rolls, dries, done)
        leg = Leg(surface, clock, lasts, now.x_m, now.y_m, now.vx_m_s, now.vy_m_s, now.slip_m_s, ax, ay)
        legs.append(leg)
        if lasts == done:
            return tuple(legs)
        clock += lasts
        now = _at(leg, lasts)
        if lasts == rolls:
            # Set, or the last bit would slip on.
            now = Place(now.x_m, now.y_m, now.vx_m_s, now.vy_m_s, 0.0)
        else:
            surface = "dry"


def place(legs: tuple[Leg, ...], t: float) -> Place:
    """Where the ball is ``t`` seconds after it was let go: past its last stretch, where that ended."""
    leg = next((k for k in reversed(legs) if k.start_s <= t), legs[0])
    return _at(leg, min(max(t - leg.start_s, 0.0), leg.lasts_s))


@dataclass(frozen=True)
class BowlinghookFigures:
    outcome: Outcome
    #: Where the ball's middle ends, to the left of the lane's (right: negative).
    side_m: float
    #: How far down the lane that is: the pins' line, or where it went over the edge.
    end_m: float
    #: The ball's direction there, to the left of the lane's.
    entry_deg: float
    #: ``u``: the slip as it is let go.
    slip_m_s: float
    #: ``θ``: how far the ball will have turned once it rolls, on any lane long enough.
    turn_deg: float
    #: How far it has turned at the end of its way, and where it left the oil (``None``: it never slid off it).
    turned_deg: float
    oil_turned_deg: float | None
    #: How far down the lane it begins to roll; ``None`` where it slides to the end.
    roll_m: float | None
    #: When that is.
    roll_s: float | None
    end_speed_m_s: float
    end_s: float


def _turned_deg(p: Place, throw: Throw) -> float:
    return math.degrees(math.atan2(p.vy_m_s, p.vx_m_s)) + throw.aim_deg


def figures(throw: Throw) -> BowlinghookFigures:
    """The page's numbers for ``throw``."""
    legs = course(throw)
    end_s = legs[-1].start_s + legs[-1].lasts_s
    end = place(legs, end_s)
    rolling = next((k for k in legs if k.surface == "rolling"), None)
    rim, alpha = RADIUS_M * throw.revs_rpm * 2 * math.pi / 60, math.radians(throw.rotation_deg)
    outcome: Outcome = "beside"
    if end.x_m < LANE_M - 1e-9:
        outcome = "gutter"
    elif POCKET_M[0] <= -end.y_m <= POCKET_M[1]:
        outcome = "pocket"
    dry = next((k for k in legs if k.surface == "dry"), None) if throw.oil_m > 0 else None
    return BowlinghookFigures(
        outcome=outcome,
        side_m=end.y_m,
        end_m=end.x_m,
        entry_deg=math.degrees(math.atan2(end.vy_m_s, end.vx_m_s)),
        slip_m_s=legs[0].slip_m_s,
        turn_deg=math.degrees(
            math.atan2(2 * rim * math.sin(alpha), 5 * throw.speed_m_s + 2 * rim * math.cos(alpha)),
        ),
        turned_deg=_turned_deg(end, throw),
        oil_turned_deg=_turned_deg(place((dry,), dry.start_s), throw) if dry else None,
        roll_m=rolling.x_m if rolling else None,
        roll_s=rolling.start_s if rolling else None,
        end_speed_m_s=math.hypot(end.vx_m_s, end.vy_m_s),
        end_s=end_s,
    )
