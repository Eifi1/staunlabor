"""The ball that turns back (the page ``superball``): why a super ball thrown under a table comes out again on the thrower's side.

R. L. Garwin described it in "Kinematics of an Ultraelastic Rough Ball" (American Journal of Physics 37, 88, 1969): "the ball
returns to the hand after three collisions with the floor, the underside of a table, and the floor". Only the abstract was open to
read; the bounce here is built from two sources that were: R. Cross, "Tennis physics, anyone?" (Physics Today, September
2008), and Wikipedia's "Physics of a bouncing ball".

**A bounce** (:func:`bounce`). The point of the ball that touches moves along the surface with ``s = v − R·ω`` on the floor and
``s = v + R·ω`` under the table (``v`` the ball's speed to the right, ``ω`` its topspin, seen as clockwise). The bounce turns it
round, ``s′ = −e_x·s``, with Cross's tangential coefficient of restitution ``e_x``: 1 for a perfectly rough and elastic ball, 0 for
one that leaves rolling, −1 for a perfectly smooth one, whose touching point slides on as before. Friction acts at the touching
point, so the angular momentum about it stays: ``v + (2/5)·R·ω`` on the floor, ``v − (2/5)·R·ω`` under the table, 2/5 the
solid ball's share of ``m·R²``. The two together give

``v′ = v − (2/7)·(1 + e_x)·s``,  ``R·ω′ = R·ω ± (5/7)·(1 + e_x)·s`` (plus on the floor, minus under the table).

Upwards the speed is reversed too, times ``e_y``. With ``e_x = 1`` and no spin at first, ``v`` goes 1, 3/7, −31/49, −333/343:
the ball turns under the table and leaves the third bounce with 97 % of its speed along the floor, backwards.

**The flight** (:func:`flight`). Between bounces the centre flies on a parabola and the spin stays. The ball starts at the table's
edge, over the floor and below the tabletop, and is followed to the edge it leaves by, or for :data:`MOST_BOUNCES` bounces.

**The numbers.** 0.70 m of room under the table, 1.60 m of table, a ball 5 cm across thrown from 0.45 m: all assumed.
``e_x = 0.76`` was measured on a super ball by Cross (American Journal of Physics 70, 482, 2002, abstract); "each Super Ball
bounce is 92% as high as the last" is its maker's word (R. Knerr, in Wikipedia's "Super Ball"), ``e_y = √0.92 = 0.96``. With both the ball turns back too, with
67 % of its speed along the floor.

**What it leaves out**: the air, the ball's give and the time it touches (it bounces in an instant), and slipping: one
``e_x`` holds for every bounce, though a real ball that meets the surface at a flat angle slides, and then takes less spin.
:attr:`SuperballFigures.friction` is the least friction coefficient the first three bounces ask for, the push along over the push
across. Also the table's legs, its rim, a throw out of the plane.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass
from typing import Literal

#: Gravity; the room under the table, its length, the ball's radius, the hand's height over the floor (all assumed), metres.
GRAVITY = 9.81
GAP_M = 0.70
TABLE_M = 1.60
RADIUS_M = 0.025
HAND_M = 0.45
#: The solid ball's moment of inertia over ``m·R²``.
SHARE = 2 / 5
#: The bounds: the throw's speed and its angle below the horizontal, the spin (turns a second, topspin plus), e_x and e_y.
SPEED_M_S = (4.0, 12.0)
ANGLE_DEG = (30.0, 70.0)
SPIN_S = (-20.0, 20.0)
GRIP = (-1.0, 1.0)
LIFT = (0.6, 1.0)
#: How many bounces the ball is followed for.
MOST_BOUNCES = 12

Surface = Literal["floor", "table"]


@dataclass(frozen=True)
class Throw:
    #: The speed out of the hand, m/s, and how far below the horizontal it points, degrees.
    speed_m_s: float = 8.0
    angle_deg: float = 45.0
    #: Turns a second, topspin plus.
    spin_s: float = 0.0
    #: e_x and e_y: how much of the touching point's speed along the surface, and of the ball's across it, comes back reversed.
    grip: float = 0.76
    lift: float = 0.96

    def __post_init__(self) -> None:
        bounds = (
            (self.speed_m_s, SPEED_M_S, "the ball is thrown at 4 to 12 m/s"),
            (self.angle_deg, ANGLE_DEG, "the throw points 30 to 70 degrees down"),
            (self.spin_s, SPIN_S, "the ball spins at most 20 times a second"),
            (self.grip, GRIP, "the grip is from -1 to 1"),
            (self.lift, LIFT, "the lift is from 0.6 to 1"),
        )
        for value, (low, high), message in bounds:
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


@dataclass(frozen=True)
class Leg:
    """One flight, from the hand or a bounce to the next: where it starts, and with which speeds."""

    #: What the ball has just left.
    start: Literal["hand", "floor", "table"]
    t_s: float
    x_m: float
    y_m: float
    #: Along the floor and upwards, m/s; the edge's speed from the spin, R·ω, m/s, topspin plus.
    v_m_s: float
    up_m_s: float
    edge_m_s: float


def bounce(v: float, edge: float, grip: float, surface: Surface) -> tuple[float, float]:
    """The speed along the surface and the edge's speed ``R·ω`` after a bounce: the touching point's speed turned round, times
    ``grip``, the angular momentum about that point as before."""
    side = 1 if surface == "floor" else -1
    slip = v - side * edge
    turned = (1 + grip) * slip / (1 + SHARE)
    return v - SHARE * turned, edge + side * turned


def _next_hit(y: float, up: float) -> tuple[float, Surface]:
    """The time to the next bounce, and off what: the tabletop where the ball gets up to it, the floor otherwise."""
    ceiling, floor = GAP_M - RADIUS_M, RADIUS_M
    reach = up * up - 2 * GRAVITY * (ceiling - y)
    if up > 0 and reach >= 0:
        return (up - math.sqrt(reach)) / GRAVITY, "table"
    return (up + math.sqrt(max(0.0, up * up + 2 * GRAVITY * (y - floor)))) / GRAVITY, "floor"


def flight(throw: Throw) -> tuple[tuple[Leg, ...], float]:
    """Every leg from the hand on, and when the ball leaves by an edge (or, still under the table, when it is followed no more)."""
    angle = math.radians(throw.angle_deg)
    along, down = throw.speed_m_s * math.cos(angle), throw.speed_m_s * math.sin(angle)
    legs = [Leg("hand", 0.0, 0.0, HAND_M, along, -down, 2 * math.pi * RADIUS_M * throw.spin_s)]
    while True:
        leg = legs[-1]
        wait, surface = _next_hit(leg.y_m, leg.up_m_s)
        x = leg.x_m + leg.v_m_s * wait
        if not 0 <= x <= TABLE_M:
            edge = TABLE_M if x > TABLE_M else 0.0
            return tuple(legs), leg.t_s + (edge - leg.x_m) / leg.v_m_s
        if len(legs) > MOST_BOUNCES:
            return tuple(legs), leg.t_s + wait
        v, spin = bounce(leg.v_m_s, leg.edge_m_s, throw.grip, surface)
        up = -throw.lift * (leg.up_m_s - GRAVITY * wait)
        y = RADIUS_M if surface == "floor" else GAP_M - RADIUS_M
        legs.append(Leg(surface, leg.t_s + wait, x, y, v, up, spin))


def height(leg: Leg, t_s: float) -> float:
    """How high the ball's centre is at ``t_s`` on ``leg``."""
    since = t_s - leg.t_s
    return leg.y_m + leg.up_m_s * since - GRAVITY * since * since / 2


@dataclass(frozen=True)
class Place:
    #: The ball's centre, metres from the table's edge and over the floor, and how far it has turned, radians, topspin plus.
    x_m: float
    y_m: float
    turn_rad: float
    #: How many bounces it has behind it.
    bounces: int


def place(throw: Throw, t_s: float) -> Place:
    """Where the ball is ``t_s`` after the throw; before it in the hand, after the end where it was followed to."""
    if not math.isfinite(t_s):
        raise ValueError("the time is a number")
    legs, end_s = flight(throw)
    now = min(max(t_s, 0.0), end_s)
    turn, at = 0.0, 0
    while at + 1 < len(legs) and legs[at + 1].t_s <= now:
        turn += legs[at].edge_m_s / RADIUS_M * (legs[at + 1].t_s - legs[at].t_s)
        at += 1
    leg = legs[at]
    since = now - leg.t_s
    return Place(leg.x_m + leg.v_m_s * since, height(leg, now), turn + leg.edge_m_s / RADIUS_M * since, at)


@dataclass(frozen=True)
class SuperballFigures:
    #: Where the ball comes out: on the thrower's side, on the far one, or nowhere within the bounces followed.
    outcome: Literal["back", "through", "stays"]
    bounces: int
    end_s: float
    end_height_m: float
    #: The farthest under the table it gets.
    deepest_m: float
    #: The speed along the floor at the end over the one at the start: minus where it goes back.
    along: float
    #: The spin at the end, turns a second, topspin (as seen going to the right) plus.
    end_spin_s: float
    #: The share of the ball's energy left: flight, spin and height.
    kept: float
    #: The least friction coefficient with which the first three bounces can go as reckoned.
    friction: float


def _energy(leg: Leg) -> float:
    """Of flight, spin and height, for each kilogram."""
    return (leg.v_m_s**2 + leg.up_m_s**2 + SHARE * leg.edge_m_s**2) / 2 + GRAVITY * leg.y_m


def figures(throw: Throw) -> SuperballFigures:
    """The page's numbers for one throw."""
    legs, end_s = flight(throw)
    first, last = legs[0], legs[-1]
    end_x = last.x_m + last.v_m_s * (end_s - last.t_s)
    outcome: Literal["back", "through", "stays"] = "stays"
    if len(legs) <= MOST_BOUNCES:
        outcome = "back" if last.v_m_s < 0 else "through"
    asked = []
    for before, after in itertools.pairwise(legs):
        arriving = abs(before.up_m_s - GRAVITY * (after.t_s - before.t_s))
        asked.append(abs(after.v_m_s - before.v_m_s) / (arriving + abs(after.up_m_s)))
    return SuperballFigures(
        outcome=outcome,
        bounces=len(legs) - 1,
        end_s=end_s,
        end_height_m=height(last, end_s),
        deepest_m=max(end_x, *(leg.x_m for leg in legs)),
        along=last.v_m_s / first.v_m_s,
        end_spin_s=last.edge_m_s / (2 * math.pi * RADIUS_M),
        kept=_energy(last) / _energy(first),
        friction=max(asked[:3], default=0.0),
    )
