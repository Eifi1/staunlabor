"""Saturn's rings (the page ``saturnrings``): why they cannot be one disc, how thin they are, and why.

**Each piece on its own path.** A loose piece ``r`` from Saturn's middle goes round at ``v = √(GM/r)``: the inner ones faster. A disc in
one piece would turn with one period for all of it, the outer edge fastest; as Keeler (1895) did, it is given the period of its middle
radius (:func:`speed_km_s`, :func:`turned_deg`). He looked along the ring: of the speed only ``v·cos B`` lies in the line of sight, with
``B`` the angle at which one looks down on the ring.

**Thin.** The main rings are some 10 m thick in most places and 273,560 km across. A model as wide as ``W`` is ``H·W/(2·r_out)`` thick; it
is as thin as a sheet of paper (0.1 mm) where ``W = 2·r_out·0.1 mm/H``.

**Thin is slow.** A piece whose path is tilted by ``i`` goes ``H/2 = r·i`` up and down each round and crosses the middle plane with
``Ω·H/2``, ``Ω`` the angle it turns in a second (Longaretti, arXiv:1606.00759, section 2.2.1): about a millimetre a second.

**Knocks** (:func:`height_share`). Two equal pieces with paths tilted alike to opposite sides meet at both crossings of the plane. The
knock leaves of their speed against each other the share ``ε``, 0.45 in the mean for ice balls of a centimetre that met at 6 to 22 cm/s
(Heißelmann, Blum, Fraser and Wolling, arXiv:0908.3424), and so of their height. :data:`TILT_DEG` is a start chosen here, not one that is
known: from there two pieces would first meet at some 650 m/s, for which nobody measured the 0.45. The count is a sum by way of example.

**Left out**: Saturn's flattening (a quarter of a per cent in the periods), the moons' pull, the pieces' own pull on one another; the
sliding past each other of neighbouring tracks, which stirs the pieces and keeps the rings from getting thinner still; sideways and
glancing knocks; where the rings come from. No route: the page asks the port (``simulate/saturnrings.ts``).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Kind = Literal["pieces", "disc"]

#: Saturn: GM, m³/s², its radius at the equator, km, and the hours it takes to turn once (NASA's Saturn Fact Sheet).
GM = 3.7931e16
SATURN_KM = 60_268.0
SATURN_H = 10.656
#: Nearest to the Earth, km (the same).
NEAREST_KM = 1.2055e9
#: The main rings, C to A, from and to (NASA's Saturnian Rings Fact Sheet), and the radius in their middle, km.
INNER_KM = 74_658.0
OUTER_KM = 136_780.0
MIDDLE_KM = (INNER_KM + OUTER_KM) / 2
#: A sheet of office paper; Wikipedia, "Paper", has 0.07 to 0.18 mm.
PAPER_MM = 0.1
#: ε: what a knock leaves of the speed of two balls of ice against each other.
BOUNCE = 0.45
#: The tilt from which the knocks are counted, degrees: a choice.
TILT_DEG = 1.0
#: The page's clock runs so far.
LAST_H = 48.0

RADIUS_KM = (75_000.0, 136_500.0)
LOOK_DEG = (0.0, 90.0)
#: From the C ring's 5 m to the A ring's 30 m.
THICK_M = (5.0, 30.0)
MODEL_KM = (0.1, 3.0)


@dataclass(frozen=True)
class Setup:
    #: "pieces": every one on its own path; "disc": the ring turns in one piece.
    kind: Kind = "pieces"
    #: r: the marked piece's distance from Saturn's middle.
    radius_km: float = 110_000.0
    #: B: how steeply one looks down on the ring: 0 on its edge, 90 from above the pole.
    look_deg: float = 27.0
    #: H: the ring's thickness.
    thick_m: float = 10.0
    #: W: how wide the model is.
    model_km: float = 1.0

    def __post_init__(self) -> None:
        if self.kind not in ("pieces", "disc"):
            raise ValueError("the ring is of pieces or one disc")
        if not RADIUS_KM[0] <= self.radius_km <= RADIUS_KM[1]:
            raise ValueError("the piece goes round 75,000 to 136,500 km from the middle")
        if not LOOK_DEG[0] <= self.look_deg <= LOOK_DEG[1]:
            raise ValueError("one looks down at 0 to 90 degrees")
        if not THICK_M[0] <= self.thick_m <= THICK_M[1]:
            raise ValueError("the ring is 5 to 30 m thick")
        if not MODEL_KM[0] <= self.model_km <= MODEL_KM[1]:
            raise ValueError("the model is 0.1 to 3 km wide")


@dataclass(frozen=True)
class RingFigures:
    #: The marked piece: its speed, what of it lies in the line of sight at the ring's far left and right, and its round.
    speed_km_s: float
    sight_km_s: float
    round_h: float
    #: The two edges' speeds, and by how many rounds the inner one is ahead when the clock stops.
    inner_km_s: float
    outer_km_s: float
    ahead_rounds: float
    #: Saturn's own equator in the line of sight.
    ball_km_s: float
    #: How high the ring looks where it is widest open, km, as wide as it is 273,560.
    opening_km: float
    #: The model's thickness, and how wide a model as thin as paper is.
    model_mm: float
    paper_km: float
    #: From so far a sheet's edge looks as thin as the ring does from the Earth at its nearest.
    sheet_from_km: float
    #: A loose piece at the marked place: its speed through the middle plane.
    bob_mm_s: float
    #: Head-on knocks that take a loose piece there from ``TILT_DEG`` to within the ring.
    knocks: int


def _rate(kind: Kind, radius_km: float) -> float:
    """Ω, radians a second: a piece's own, or the disc's, which is that of its middle radius."""
    return math.sqrt(GM / (1000 * (MIDDLE_KM if kind == "disc" else radius_km)) ** 3)


def speed_km_s(kind: Kind, radius_km: float) -> float:
    return radius_km * _rate(kind, radius_km)


def turned_deg(kind: Kind, radius_km: float, hours: float) -> float:
    """How far round a place in the ring has come."""
    return math.degrees(3600 * hours * _rate(kind, radius_km))


def height_share(deg: float) -> float:
    """Of the height it started with, how high a piece is after so many degrees of its way: a knock at each crossing of the plane."""
    return BOUNCE ** math.floor(deg / 180) * abs(math.sin(math.radians(deg)))


def _knocks(radius_km: float, thick_m: float) -> int:
    start = 1000 * radius_km * math.sin(math.radians(TILT_DEG))
    count = 0
    while start * height_share(180 * count + 90) > thick_m / 2:
        count += 1
    return count


def figures(setup: Setup) -> RingFigures:
    kind, radius = setup.kind, setup.radius_km
    look = math.radians(setup.look_deg)
    speed = speed_km_s(kind, radius)
    return RingFigures(
        speed_km_s=speed,
        sight_km_s=speed * math.cos(look),
        round_h=360 / turned_deg(kind, radius, 1),
        inner_km_s=speed_km_s(kind, INNER_KM),
        outer_km_s=speed_km_s(kind, OUTER_KM),
        ahead_rounds=(turned_deg(kind, INNER_KM, LAST_H) - turned_deg(kind, OUTER_KM, LAST_H)) / 360,
        ball_km_s=2 * math.pi * SATURN_KM / (3600 * SATURN_H) * math.cos(look),
        opening_km=2 * OUTER_KM * math.sin(look),
        model_mm=1000 * setup.thick_m * setup.model_km / (2 * OUTER_KM),
        paper_km=2 * OUTER_KM * PAPER_MM / (1000 * setup.thick_m),
        sheet_from_km=NEAREST_KM * PAPER_MM / (1000 * setup.thick_m),
        bob_mm_s=1000 * _rate("pieces", radius) * setup.thick_m / 2,
        knocks=_knocks(radius, setup.thick_m),
    )
