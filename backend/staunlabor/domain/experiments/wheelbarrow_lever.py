"""The wheelbarrow (the page ``wheelbarrow``): what the hands carry and what the wheel, wherever the load lies, and what the hands must do
to bring the wheel over a kerb, pushing or pulling.

The exhibit is a barrow seen from the side. The load slides along the bed, from right over the axle towards the hands; the hands hold
the handles up, the legs are off the ground.

**On level ground** the barrow is a lever that turns about the axle, load and hands on the same side of it (OpenStax, *College Physics
2e*, 9.5, example 9.3): with the common centre of gravity ``a`` behind the axle and the hands ``L`` behind it, ``Y·L = m·g·a``, and the
wheel stands on the ground with what is left. Nothing has to be pushed: a wheel that rolls freely on hard ground.

**At a kerb** of height ``h`` before a wheel of radius ``r`` the wheel has just left the lower ground and touches the kerb's edge only.
It turns freely, so the edge's force goes through the axle, and from the edge up to the axle the line leans by ``α`` from the vertical,
``tan α = √(2rh − h²)/(r − h)``. So the hands' level force ``X`` and their upward force ``Y`` obey

    X = (m·g − Y)·tan α        (the forces on the barrow add up to naught)
    m·g·a = Y·L ± X·H          (the moments about the axle, + pushing, − pulling)

with the handles ``H`` above the axle: a push up there tips the barrow forwards over its wheel, a pull tips it back. With the load
over the axle and the handles as high as the axle, ``X = m·g·√(2rh − h²)/(r − h)``, problem 7.2.1 of *Understanding Physics*.

**The best place** (``best_m``). All pairs (X, Y) that will do lie on the line ``X = (m·g − Y)·tan α``; its nearest point to naught is
``Y = m·g·sin²α``, a force of ``m·g·sin α`` at right angles to the line from the edge to the axle. The moments then give the place, one
for pushing and one for pulling; beyond the bed's end the end is taken. On level ground ``α`` is naught, and the place is over the axle.

**The page's start** (:class:`Barrow`) is ours: 60 kg, 40 cm and 1.25 m, a wheel of 20 cm radius, handles 60 cm above the ground, a
kerb of 5 cm. ``a`` is the place of the common centre of gravity of load and barrow, as in OpenStax's example.

**What it leaves out.** The rolling resistance on soft ground, a tyre that gives way at the edge, a run-up, the balance to the sides. A
high load, whose centre of gravity moves forwards or back as the barrow tips. What the forces do to a body: whether pulling or pushing
strains more is a matter of the back and the arms, not of these newtons alone.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G = 9.80665
#: What the visitor does: walk on level ground, push the wheel over the kerb, or turn round and pull it over; each with the sense in
#: which the level force at the handles turns the barrow about the axle.
WAYS: dict[str, float] = {"level": 0.0, "push": 1.0, "pull": -1.0}
#: The bounds: the mass, the centre of gravity behind the axle (0.9 m is the bed's end), the hands behind the axle, the wheel's radius,
#: the handles' height above the ground, the kerb.
TOTAL_KG = (1.0, 300.0)
LOAD_M = (0.0, 0.9)
HANDS_M = (1.0, 2.0)
WHEEL_M = (0.1, 0.4)
HANDLE_M = (0.1, 1.0)
KERB_M = (0.0, 0.2)


@dataclass(frozen=True)
class Barrow:
    #: m: load and barrow together.
    total_kg: float = 60.0
    #: a: how far behind the axle their common centre of gravity lies.
    load_m: float = 0.4
    #: L: how far behind the axle the hands hold.
    hands_m: float = 1.25
    #: r: the wheel's radius.
    wheel_m: float = 0.2
    #: The handles above the ground.
    handle_m: float = 0.6
    #: h: the kerb.
    kerb_m: float = 0.05
    #: One of :data:`WAYS`.
    way: str = "level"

    def __post_init__(self) -> None:
        for name, (least, most) in (
            ("total_kg", TOTAL_KG),
            ("load_m", LOAD_M),
            ("hands_m", HANDS_M),
            ("wheel_m", WHEEL_M),
            ("handle_m", HANDLE_M),
            ("kerb_m", KERB_M),
        ):
            if not least <= getattr(self, name) <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")
        if self.way not in WAYS:
            raise ValueError(f"the barrow goes one of these ways: {', '.join(WAYS)}")
        # A hair more than half: 0.08 m is half of 0.16 m, whatever the rounding.
        if self.kerb_m > self.wheel_m / 2 + 1e-9:
            raise ValueError("the kerb must be at most half the wheel's radius")


@dataclass(frozen=True)
class BarrowFigures:
    weight_n: float
    #: Y: the hands' force upwards; negative where they must hold the handles down.
    up_n: float
    #: X: their level force, forwards pushing, backwards pulling; never negative.
    along_n: float
    #: Both together.
    hand_n: float
    #: What the ground, or the kerb's edge, bears.
    wheel_n: float
    #: α: how far the edge's force leans from the vertical; naught on level ground.
    lean_deg: float
    #: Where the load would ask least of the hands, and how much that is.
    best_m: float
    best_n: float


def _hands(barrow: Barrow, load_m: float, tan: float) -> tuple[float, float]:
    """The hands' upward and level force with the centre of gravity at ``load_m``."""
    weight = barrow.total_kg * G
    lever = WAYS[barrow.way] * (barrow.handle_m - barrow.wheel_m) * tan
    if barrow.hands_m - lever <= 0:
        raise ValueError("no push at handles so high and so near brings the wheel over this kerb")
    up = weight * (load_m - lever) / (barrow.hands_m - lever)
    return up, (weight - up) * tan


def figures(barrow: Barrow) -> BarrowFigures:
    """The page's numbers for ``barrow``."""
    r, h = barrow.wheel_m, 0.0 if barrow.way == "level" else barrow.kerb_m
    tan = math.sqrt(2 * r * h - h**2) / (r - h)
    sin2 = 1 - (1 - h / r) ** 2
    weight = barrow.total_kg * G
    up, along = _hands(barrow, barrow.load_m, tan)
    lever = WAYS[barrow.way] * (barrow.handle_m - r) * tan
    best = min(LOAD_M[1], max(LOAD_M[0], lever + sin2 * (barrow.hands_m - lever)))
    best_up, best_along = _hands(barrow, best, tan)
    return BarrowFigures(
        weight_n=weight,
        up_n=up,
        along_n=along,
        hand_n=math.sqrt(up**2 + along**2),
        wheel_n=(weight - up) * math.sqrt(1 + tan**2),
        lean_deg=math.degrees(math.atan(tan)),
        best_m=best,
        best_n=math.sqrt(best_up**2 + best_along**2),
    )
