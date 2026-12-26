"""The arm that reckons backwards (the page ``robotarm``): which angles take a robot arm of two links to a cup on the table?

Seen from above, as a SCARA robot works: two links that turn about two upright axes, the shoulder in the middle of the table and the
elbow. **Forwards** the angles give the hand's place (:func:`_places`); the page lets the visitor try it that way. **Backwards** the
place gives the angles: the two links and the way from shoulder to cup are a triangle with three known sides, so the law of cosines
gives the elbow's angle, and the cup's direction less the triangle's corner gives the shoulder's (:func:`_reckoned`). Both formulas are
those of Lynch and Park, "Modern Robotics" (2017), chapter 6, and of the class notes CS 4733 of Columbia University. The triangle
can lie on either side of that way: two solutions inside the ring the arm can reach, one on its rims, none outside.

**At the rims** the determinant of the Jacobian matrix, ``a·b·sin θ₂``, is naught (the same class notes): the arm, straight or folded
back, cannot move further out or in. Close to them the elbow turns by ``r/(a·b·sin θ₂)`` for each bit of way outwards, without limit.

Out of reach the arm points at the cup, stretched or folded, which is the page's own choice. Angles are in degrees, anticlockwise from
the table's right-hand side for the shoulder, from the upper link's own direction for the elbow; lengths in centimetres.

**Assumed**: the links' lengths and that both joints turn all the way round. **Left out**: joints that stop, the links' thickness and
weight, motors that give, more joints (a hand that is also to be turned), and how the arm knows where the cup stands.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Who = Literal["you", "arm"]
Side = Literal["left", "right"]
Place = Literal["inside", "stretched", "folded", "far", "near", "centre"]

#: Who sets the joints, and on which side of the way from shoulder to cup the elbow lies when the arm does.
WHOS: tuple[Who, ...] = ("you", "arm")
SIDES: tuple[Side, ...] = ("left", "right")
#: What the sliders reach: a link's length, cm, the cup's place on the table, cm, a joint's angle, degrees.
LINK_CM = (20.0, 45.0)
TABLE_CM = (-90.0, 90.0)
TURN_DEG = (-180.0, 180.0)
#: So close to a rim, as a share of the furthest reach's square, the cup counts as on it: rounding, no more.
ON_RIM = 1e-12


@dataclass(frozen=True)
class Setup:
    """The two links, cm, the cup's place seen from the shoulder, cm, who sets the joints, the elbow's side, the visitor's angles, °."""

    upper_cm: float = 40.0
    fore_cm: float = 30.0
    x_cm: float = 30.0
    y_cm: float = 40.0
    who: Who = "you"
    side: Side = "left"
    shoulder_deg: float = 0.0
    elbow_deg: float = 30.0

    def __post_init__(self) -> None:
        if self.who not in WHOS:
            raise ValueError("who is one of " + ", ".join(WHOS))
        if self.side not in SIDES:
            raise ValueError("side is one of " + ", ".join(SIDES))
        bounds = {
            "upper_cm": LINK_CM,
            "fore_cm": LINK_CM,
            "x_cm": TABLE_CM,
            "y_cm": TABLE_CM,
            "shoulder_deg": TURN_DEG,
            "elbow_deg": TURN_DEG,
        }
        for name, (low, high) in bounds.items():
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")


@dataclass(frozen=True)
class Pose:
    shoulder_deg: float
    elbow_deg: float


@dataclass(frozen=True)
class Figures:
    #: From the shoulder to the cup, cm, and the ring the hand can reach, cm.
    distance_cm: float
    inner_cm: float
    outer_cm: float
    place: Place
    #: What is missing to the ring, cm.
    gap_cm: float
    #: Both answers; the same one twice on the rims and out of reach.
    left: Pose
    right: Pose
    #: How far the elbow turns for the next centimetre outwards, at this rate, degrees a cm; none on the rims and out of reach.
    turn_deg_cm: float | None
    #: The arm as it stands: its angles, the elbow's and the hand's place, cm, and how far the hand is from the cup, cm.
    pose: Pose
    elbow_x_cm: float
    elbow_y_cm: float
    hand_x_cm: float
    hand_y_cm: float
    miss_cm: float


def _wrapped(deg: float) -> float:
    """The same direction between −180 and 180 degrees."""
    if deg > 180:
        return deg - 360
    return deg + 360 if deg <= -180 else deg


def _places(setup: Setup, pose: Pose) -> tuple[float, float, float, float]:
    """Forwards: the elbow's place and the hand's, cm."""
    first = math.radians(pose.shoulder_deg)
    second = first + math.radians(pose.elbow_deg)
    x, y = setup.upper_cm * math.cos(first), setup.upper_cm * math.sin(first)
    return x, y, x + setup.fore_cm * math.cos(second), y + setup.fore_cm * math.sin(second)


def _place(setup: Setup) -> Place:
    """Where the cup stands to the ring; in squares, which are exact for the sliders' steps."""
    square = setup.x_cm**2 + setup.y_cm**2
    outer = (setup.upper_cm + setup.fore_cm) ** 2
    inner = (setup.upper_cm - setup.fore_cm) ** 2
    near = ON_RIM * outer
    if inner <= near and square <= near:
        return "centre"
    if abs(square - outer) <= near:
        return "stretched"
    if abs(square - inner) <= near:
        return "folded"
    if square > outer:
        return "far"
    return "near" if square < inner else "inside"


def _bend(setup: Setup, place: Place) -> float:
    """The elbow's angle without its sign, radians, by the law of cosines."""
    if place in ("stretched", "far"):
        return 0.0
    if place != "inside":
        return math.pi
    a, b = setup.upper_cm, setup.fore_cm
    return math.acos((setup.x_cm**2 + setup.y_cm**2 - a * a - b * b) / (2 * a * b))


def _reckoned(setup: Setup, place: Place) -> tuple[Pose, Pose]:
    """Backwards: the angles that take the hand to the cup, or point it there; the elbow left of the way, and right of it."""
    bend = _bend(setup, place)
    direction = math.atan2(setup.y_cm, setup.x_cm)
    if place != "inside":
        # Straight or folded there is one answer; folded back past the shoulder, the upper link points away from the cup.
        away = bend > 0 and setup.fore_cm > setup.upper_cm
        only = Pose(_wrapped(math.degrees(direction) + (180 if away else 0)), math.degrees(bend))
        return only, only
    corner = math.atan2(setup.fore_cm * math.sin(bend), setup.upper_cm + setup.fore_cm * math.cos(bend))
    left = Pose(_wrapped(math.degrees(direction + corner)), -math.degrees(bend))
    return left, Pose(_wrapped(math.degrees(direction - corner)), math.degrees(bend))


def figures(setup: Setup) -> Figures:
    """The page's numbers."""
    place = _place(setup)
    left, right = _reckoned(setup, place)
    distance = math.hypot(setup.x_cm, setup.y_cm)
    inner, outer = abs(setup.upper_cm - setup.fore_cm), setup.upper_cm + setup.fore_cm
    twist = setup.upper_cm * setup.fore_cm * math.sin(math.radians(right.elbow_deg))
    reckoned = left if setup.side == "left" else right
    pose = Pose(setup.shoulder_deg, setup.elbow_deg) if setup.who == "you" else reckoned
    elbow_x, elbow_y, hand_x, hand_y = _places(setup, pose)
    return Figures(
        distance_cm=distance,
        inner_cm=inner,
        outer_cm=outer,
        place=place,
        gap_cm={"far": distance - outer, "near": inner - distance}.get(place, 0.0),
        left=left,
        right=right,
        turn_deg_cm=math.degrees(distance / twist) if place == "inside" else None,
        pose=pose,
        elbow_x_cm=elbow_x,
        elbow_y_cm=elbow_y,
        hand_x_cm=hand_x,
        hand_y_cm=hand_y,
        miss_cm=math.hypot(hand_x - setup.x_cm, hand_y - setup.y_cm),
    )
