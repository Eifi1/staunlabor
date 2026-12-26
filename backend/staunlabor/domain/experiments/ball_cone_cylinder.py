"""Ball, cone and cylinder (the page ``archimedes``): three solids cut at the same place, and what their slices weigh together.

All three are of one material and as long as one another; the ball's radius is ``RADIUS_CM``. A share ``u`` runs from 0 at one end
to 1 at the other; a slice counts by its area, in shares of the cylinder's slice there. The ball may be stretched along its axis
into a spheroid, and the other two with it: ``u`` stays, so every share stays.

**Side by side** (``slices``). The cylinder just holds the ball; the double cone is two cones tip to tip in the same cylinder. The
ball's slice is ``4u(1 − u)`` of the cylinder's and the double cone's ``(1 − 2u)²``: together always 1. That is the argument of
Wikipedia, "Cavalieri's principle" (Spheres), there for the upper half and for what the cone leaves of the cylinder.

**On the lever** (``lever``). Archimedes, *The Method*, Proposition 2: one cone, its tip at the ball's pole, as long
as the ball, its base twice as wide as the ball; and a cylinder as wide as that base. Now the
ball's slice is ``u(1 − u)`` of the cylinder's and the cone's ``u²``, together ``u``. Hung at the far end of the lever, one length
from the pivot, they balance the cylinder's slice where it is, ``u`` of a length from the pivot. The stretched ball is his
Proposition 3.

**The volumes** up to the cut are those shares summed along the axis, in closed form. Whole, side by side, ball, double cone and
cylinder are as 2 to 1 to 3; on the lever ball, cone and cylinder as 1 to 2 to 6.

Left out: the proof. That equal slices make equal volumes, or that a solid may be weighed slice by slice, is taken as given here, as
Archimedes did when he looked for the result; his proof in *On the Sphere and Cylinder* went another way.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

__all__ = ["CUT_PCT", "RADIUS_CM", "STRETCH_PCT", "Figures", "Setup", "figures", "shares"]

#: The ball's radius across its axis, centimetres.
RADIUS_CM = 10.0
#: Where the cut can lie, per cent of the length.
CUT_PCT = (0.0, 100.0)
#: How long the ball can be, per cent of its width: 100 is round.
STRETCH_PCT = (40.0, 200.0)


@dataclass(frozen=True)
class Setup:
    """Side by side (``slices``) or on the ``lever``; where the cut lies; how long the ball is for its width."""

    way: str = "slices"
    cut_pct: float = 30.0
    stretch_pct: float = 100.0

    def __post_init__(self) -> None:
        if self.way not in ("slices", "lever"):
            raise ValueError("the way is slices or lever")
        if not CUT_PCT[0] <= self.cut_pct <= CUT_PCT[1]:
            raise ValueError("the cut lies at 0 to 100 per cent of the length")
        if not STRETCH_PCT[0] <= self.stretch_pct <= STRETCH_PCT[1]:
            raise ValueError("the ball is 40 to 200 per cent as long as it is wide")


@dataclass(frozen=True)
class Figures:
    """The solids' length and how far along it the cut lies; the slices of the ball and of the cone (or double cone), per cent of the
    cylinder's slice; and the three volumes up to the cut."""

    length_cm: float
    along_cm: float
    ball_pct: float
    cone_pct: float
    ball_cm3: float
    cone_cm3: float
    cylinder_cm3: float


def shares(way: str, cut_pct: float) -> tuple[float, float]:
    """The slices of the ball and of the cone (or double cone) there, per cent of the cylinder's slice."""
    if way == "slices":
        return cut_pct * (100 - cut_pct) / 25, (100 - 2 * cut_pct) ** 2 / 100
    return cut_pct * (100 - cut_pct) / 100, cut_pct**2 / 100


def figures(s: Setup) -> Figures:
    """The slices at the cut and the volumes up to it."""
    length = 2 * RADIUS_CM * s.stretch_pct / 100
    u = s.cut_pct / 100
    if s.way == "slices":
        wide = RADIUS_CM
        ball, cone = 2 * u**2 - 4 * u**3 / 3, u - 2 * u**2 + 4 * u**3 / 3
    else:
        wide = 2 * RADIUS_CM
        ball, cone = u**2 / 2 - u**3 / 3, u**3 / 3
    whole = math.pi * wide**2 * length
    ball_pct, cone_pct = shares(s.way, s.cut_pct)
    return Figures(
        length_cm=length,
        along_cm=u * length,
        ball_pct=ball_pct,
        cone_pct=cone_pct,
        ball_cm3=ball * whole,
        cone_cm3=cone * whole,
        cylinder_cm3=u * whole,
    )
