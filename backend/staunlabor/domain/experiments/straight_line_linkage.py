"""Straight out of nothing but circles: rods on pins, a pen, and the line it draws.

The exhibit (the page ``linkage``). A rod that turns about a pin can only draw circles. Two
mechanisms make something straight of them, in one plane, with nothing that slides:

**Watt's** (1784; :func:`joints` with ``watt``): two equal rods ``R`` on two fixed pins, their free
ends joined by a short rod ``c``, the pen in its middle. The pins stand so that, when the long rods
are parallel, the short one is square to them (Kempe, *How to Draw a Straight Line*, 1877, p. 8). The
two ends' arcs bend opposite ways and the pen between them goes nearly straight. How nearly:
``x ≈ y⁵/(4·c·R³)`` at the height ``y`` (derived here, :func:`fifth_cm`; Chebyshev had reckoned "the
deviation as of the fifth degree", Ferguson 1962). Its whole way is a figure of eight, Watt's curve.

**Peaucellier's** (1864; ``peaucellier``): two long rods ``a`` from a fixed pin O to two opposite
corners of a rhombus of four short rods ``b``. The other two corners, C and the pen P, stay on one
line through O, and by Pythagoras ``OC·OP = a² − b²`` whatever the pose (Kempe, p. 15). A crank ``r``
about a second fixed pin Q, ``e`` from O, leads C on a circle. With ``e = r`` that circle goes through
O and the pen draws an exact straight line, ``(a² − b²)/(2r)`` from O; otherwise it draws a circle of
radius ``(a² − b²)·r/|e² − r²|``, the larger the nearer ``e`` is to ``r`` (Kempe, pp. 26 f.).

**The drive** is one angle, ``turn``, 0 where the mechanism stands in its middle; 360 degrees are one
round of the pen: Watt's figure of eight once, Peaucellier's line up, down and back.

**The exhibit's lengths** are assumed: Watt's rods 20 cm and 10 cm; Peaucellier's 25 cm and 10 cm,
crank and pins 10 cm. **Left out**: play in the pins, the rods' own width and bending, friction, the
weight. Rods cross freely, as if each lay in a layer of its own.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

Point = tuple[float, float]

KINDS = ("watt", "peaucellier")
#: The lengths a reader can set, cm: the least and the most.
BEAM_CM = (10.0, 30.0)
COUPLER_CM = (4.0, 20.0)
LONG_CM = (22.0, 27.0)
SHORT_CM = (9.0, 12.0)
PIN_CM = (9.0, 11.0)
#: The crank stays as it is: only its difference from the pins' distance matters to the lesson.
CRANK_CM = 10.0
#: What counts as straight here: the pen at most this far off the line, mm. The page's own measure.
SLACK_MM = 1.0
#: The step in which the pen's way is searched for the first place too far off the line, degrees.
SEARCH_DEG = 0.5


@dataclass(frozen=True)
class Setup:
    linkage: str = "watt"
    #: Watt's: R, the two long rods, and c, the short rod with the pen.
    beam_cm: float = 20.0
    coupler_cm: float = 10.0
    #: Peaucellier's: a and b, the cell's rods, and e, between the two fixed pins.
    long_cm: float = 25.0
    short_cm: float = 10.0
    pin_cm: float = 10.0

    def __post_init__(self) -> None:
        if self.linkage not in KINDS:
            raise ValueError("the linkage is Watt's or Peaucellier's")
        for name, value, (least, most) in (
            ("the long rods of Watt's linkage", self.beam_cm, BEAM_CM),
            ("the short rod of Watt's linkage", self.coupler_cm, COUPLER_CM),
            ("the long rods of the cell", self.long_cm, LONG_CM),
            ("the short rods of the cell", self.short_cm, SHORT_CM),
            ("the distance of the pins", self.pin_cm, PIN_CM),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name}: {least:g} to {most:g} cm")


def _turn(turn_deg: float) -> float:
    if not math.isfinite(turn_deg):
        raise ValueError("the drive's angle is a number")
    return math.radians(turn_deg)


def power_cm2(s: Setup) -> float:
    """``k² = a² − b²``: what ``OC·OP`` always comes to."""
    return s.long_cm**2 - s.short_cm**2


def line_cm(s: Setup) -> float:
    """Where the upright line stands that the pen is held against: through Watt's middle, and through
    the point of the pen's way nearest to O, ``k²/(e + r)``."""
    return 0.0 if s.linkage == "watt" else power_cm2(s) / (s.pin_cm + CRANK_CM)


def _watt(s: Setup, turn_deg: float) -> tuple[Point, ...]:
    """The left pin, its rod's end, the right rod's end, the right pin, the pen.

    The left rod's angle swings between the two poses in which the short rod and the right one lie in
    one line, ``R·cos α − h·sin α = R − h`` with ``h = c/2``; there the short rod goes over to its
    other side, so one round of ``turn`` runs through the whole curve.
    """
    r, h = s.beam_cm, s.coupler_cm / 2
    lean = math.atan2(h, r)
    swing = math.acos((r - h) / math.hypot(r, h))
    phase = _turn(turn_deg) + math.asin(lean / swing)
    alpha = swing * math.sin(phase) - lean
    left, right = (-r, h), (r, -h)
    x, y = -r + r * math.cos(alpha), h + r * math.sin(alpha)
    # The other end: 2h from this one and R from the right pin.
    dx, dy = right[0] - x, right[1] - y
    d = math.hypot(dx, dy)
    along = (d * d + 4 * h * h - r * r) / (2 * d)
    aside = math.copysign(math.sqrt(max(0.0, 4 * h * h - along * along)), math.cos(phase))
    u, v = x + (along * dx + aside * dy) / d, y + (along * dy - aside * dx) / d
    return (left, (x, y), (u, v), right, ((x + u) / 2, (y + v) / 2))


def _cell(s: Setup, turn_deg: float) -> tuple[Point, ...]:
    """O, Q, C, the rhombus's two corners on the long rods (left of the way from O to P first), the pen.

    The crank swings between the two poses in which the cell is folded flat, ``OC = a − b``.
    """
    a, b, e, r = s.long_cm, s.short_cm, s.pin_cm, CRANK_CM
    most = math.acos(((a - b) ** 2 - e * e - r * r) / (2 * e * r))
    psi = most * math.sin(_turn(turn_deg))
    x, y = e + r * math.cos(psi), r * math.sin(psi)
    near = math.hypot(x, y)
    far = power_cm2(s) / near
    ux, uy = x / near, y / near
    middle = (near + far) / 2
    aside = math.sqrt(max(0.0, a * a - middle * middle))
    return (
        (0.0, 0.0),
        (e, 0.0),
        (x, y),
        (middle * ux - aside * uy, middle * uy + aside * ux),
        (middle * ux + aside * uy, middle * uy - aside * ux),
        (far * ux, far * uy),
    )


def joints(s: Setup, turn_deg: float) -> tuple[Point, ...]:
    """Every pin's place, cm, the pen last."""
    return _watt(s, turn_deg) if s.linkage == "watt" else _cell(s, turn_deg)


def off_mm(s: Setup, turn_deg: float) -> float:
    """How far the pen is off the line, mm, positive to the right."""
    return (joints(s, turn_deg)[-1][0] - line_cm(s)) * 10


def _edge_cm(s: Setup, way: int) -> float:
    """The pen's height where, coming from the middle up (``way`` 1) or down (-1), it first is
    ``SLACK_MM`` off the line; the end of its way if it never is."""
    end = 90.0 if s.linkage == "peaucellier" else 180.0
    inside, turn = 0.0, 0.0
    while turn < end:
        turn += SEARCH_DEG
        if abs(off_mm(s, way * turn)) > SLACK_MM:
            break
        inside = turn
    else:
        return joints(s, way * end)[-1][1]
    for _ in range(50):
        half = (inside + turn) / 2
        if abs(off_mm(s, way * half)) > SLACK_MM:
            turn = half
        else:
            inside = half
    return joints(s, way * inside)[-1][1]


def straight_cm(s: Setup) -> float:
    """How long the pen's way stays within a millimetre of the line, through the middle."""
    return _edge_cm(s, 1) - _edge_cm(s, -1)


def radius_cm(s: Setup) -> float | None:
    """The radius of the circle Peaucellier's pen draws, ``k²·r/|e² − r²|``; None where it is a
    straight line (``e = r``), and for Watt's, which draws no circle."""
    apart = abs(s.pin_cm**2 - CRANK_CM**2)
    if s.linkage == "watt" or apart < 1e-9:
        return None
    return power_cm2(s) * CRANK_CM / apart


def fifth_cm(s: Setup, height_cm: float) -> float:
    """``x ≈ y⁵/(4·c·R³)``: Watt's deviation near the middle.

    Derived: with both ends about ``y`` up, each arc has gone ``y²/(2R)`` sideways, one to the left and
    one to the right, so the short rod leans by ``y²/R`` in all and stands shorter by
    ``(y²/R)²/(2c)``. By that much the two ends' heights differ, and so, by ``y/R`` of it, their ways
    sideways; the pen has half of that.
    """
    return height_cm**5 / (4 * s.coupler_cm * s.beam_cm**3)


@dataclass(frozen=True)
class Figures:
    #: The pen's height above the middle, cm, and how far it is off the line, mm.
    height_cm: float
    off_mm: float
    #: How long its way stays within a millimetre of the line, cm.
    straight_cm: float
    #: The circle Peaucellier's pen draws, cm; None for a straight line and for Watt's.
    radius_cm: float | None
    #: OC and OP, cm; None for Watt's.
    near_cm: float | None
    far_cm: float | None


def figures(s: Setup, turn_deg: float) -> Figures:
    """The page's numbers for the linkage ``turn_deg`` into its round."""
    at = joints(s, turn_deg)
    cell = s.linkage == "peaucellier"
    return Figures(
        height_cm=at[-1][1],
        off_mm=off_mm(s, turn_deg),
        straight_cm=straight_cm(s),
        radius_cm=radius_cm(s),
        near_cm=math.hypot(*at[2]) if cell else None,
        far_cm=math.hypot(*at[-1]) if cell else None,
    )
