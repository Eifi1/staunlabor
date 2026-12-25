"""The stone dome (the page ``dome``): what its own weight does in it, ring by ring, and what iron rings would have to
hold where the stones cannot.

**The model** is the membrane of a sphere under its own weight, as the *Solution Manual* of Budapest's University of
Technology and Economics reckons it (problem 11.2) and as lecture slides on shells do (Manara University, "Membrane
Theory for Shells"). ``phi`` is the angle from the crown, ``a`` the radius. Three balances:

* *along the slope* (:func:`forces`): what lies above a ring rests on it, so ``N = W/(2*pi*a*sin(phi)**2)`` presses down
  the slope;
* *round the ring*: across the shell ``N/a + H/a = rho*g*t*cos(phi)``, so the ring is pressed with
  ``rho*g*t*a*cos(phi) - N``. High up that is a push. For an even dome it turns into a pull where
  ``cos(phi)**2 + cos(phi) = 1``, at 51.8 degrees;
* *outwards*: ``N`` leans outwards, by ``N*cos(phi)`` on each metre of a ring's edge. A ring that held it alone would be
  pulled with ``R = N*cos(phi)*a*sin(phi)`` (the manual's ring at the edge). ``R`` grows as long as the rings of stone
  are pressed and shrinks where they are pulled: their pull is its slope.

Stones on dry joints hold no pull (Heyman's assumption, as in ``arch.py``). If iron takes all of it, the rings together
are pulled with the greatest ``R`` of the dome (derived): the pull below the change, and what is left at the edge.

**The dome's thickness** runs evenly with the angle from the edge of the hole to the foot; the weight above a ring is
then a closed form (derived). A hole at the crown takes its stones away and leaves its edge with nothing to carry.

**Left out**: bending, which a thick shell and a foot held fast have; what a cracked dome does, whose pieces lean on
one another as arches do and can stand if they are thick enough; the wall, wind, frost, earthquakes, the shrinking of
concrete as it sets; stones that crush or slip; a lantern on the hole.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

__all__ = ["Dome", "Figures", "Forces", "figures", "forces"]

G0 = 9.80665
RADIUS_M = (6.0, 30.0)
FOOT_DEG = (20.0, 90.0)
HOLE_DEG = (0.0, 60.0)
#: The dome keeps at least this much between its hole and its foot, degrees.
LEAST_SPAN_DEG = 10.0
THICK_M = (0.1, 2.0)
DENSITY = (1000.0, 3000.0)
#: Halvings of the interval in which a ring's push turns into a pull.
HALVINGS = 60


@dataclass(frozen=True)
class Dome:
    """A part of a sphere from the edge of its hole down to its foot, both as angles from the crown, degrees; how thick
    it is at the two, m; and what its stone weighs, kg/m³."""

    radius_m: float = 10.0
    foot_deg: float = 90.0
    hole_deg: float = 0.0
    top_m: float = 0.5
    base_m: float = 0.5
    density: float = 2000.0

    def __post_init__(self) -> None:
        bounds = (
            (self.radius_m, RADIUS_M, "the radius is 6 to 30 m"),
            (self.foot_deg, FOOT_DEG, "the foot is 20 to 90 degrees from the crown"),
            (self.hole_deg, HOLE_DEG, "the hole's edge is 0 to 60 degrees from the crown"),
            (self.top_m, THICK_M, "the thickness is 0.1 to 2 m"),
            (self.base_m, THICK_M, "the thickness is 0.1 to 2 m"),
            (self.density, DENSITY, "the density is 1000 to 3000 kg/m³"),
        )
        for value, (low, high), words in bounds:
            if not low <= value <= high:
                raise ValueError(words)
        if self.foot_deg - self.hole_deg < LEAST_SPAN_DEG:
            raise ValueError("the foot is at least 10 degrees below the hole")


@dataclass(frozen=True)
class Forces:
    """At one ring: its thickness, m; round the ring, in kPa and as a force on each metre, kN/m, a pull
    positive; and the pull in a ring that held the push outwards alone, kN."""

    thick_m: float
    hoop_kpa: float
    hoop_kn_m: float
    outward_kn: float


@dataclass(frozen=True)
class Figures:
    """Where the rings change from pressed to pulled, degrees from the crown (None: pressed down to the foot); at the
    top edge and at the foot, round the ring, kPa; the pull a ring at the foot would have to hold, and iron rings
    together, kN; the dome's weight and that pull as a hanging load, t."""

    change_deg: float | None
    top_kpa: float
    foot_kpa: float
    foot_kn: float
    iron_kn: float
    iron_t: float
    weight_t: float


def _above(dome: Dome, phi: float) -> tuple[float, float]:
    """The thickness at ``phi`` and the integral of ``t*sin`` from the hole to there, m: the closed form."""
    edge = math.radians(dome.hole_deg)
    slope = (dome.base_m - dome.top_m) / (math.radians(dome.foot_deg) - edge)
    thick = dome.top_m + slope * (phi - edge)
    above = dome.top_m * math.cos(edge) - thick * math.cos(phi) + slope * (math.sin(phi) - math.sin(edge))
    return thick, above


def forces(dome: Dome, deg: float) -> Forces:
    """The forces in the ring ``deg`` from the crown."""
    if not dome.hole_deg <= deg <= dome.foot_deg:
        raise ValueError("the ring lies between the hole and the foot")
    phi = math.radians(deg)
    thick, above = _above(dome, phi)
    # At the closed crown both forces are half of rho*g*t*a: the limit of above/sin².
    push = thick / 2 if deg == 0 else above / math.sin(phi) ** 2
    unit = dome.density * G0 * dome.radius_m / 1000
    hoop = push - thick * math.cos(phi)
    return Forces(
        thick_m=thick,
        hoop_kpa=unit * hoop / thick,
        hoop_kn_m=unit * hoop,
        outward_kn=unit * push * math.cos(phi) * dome.radius_m * math.sin(phi),
    )


def _change(dome: Dome) -> float | None:
    """The ring neither pressed nor pulled, halved out between the top edge (pressed) and the foot."""
    if forces(dome, dome.foot_deg).hoop_kpa <= 0:
        return None
    low, high = dome.hole_deg, dome.foot_deg
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if forces(dome, middle).hoop_kpa > 0:
            high = middle
        else:
            low = middle
    return (low + high) / 2


def figures(dome: Dome) -> Figures:
    """What the page's readouts say of the dome."""
    change = _change(dome)
    foot = forces(dome, dome.foot_deg)
    iron = foot.outward_kn if change is None else forces(dome, change).outward_kn
    _, above = _above(dome, math.radians(dome.foot_deg))
    return Figures(
        change_deg=change,
        top_kpa=forces(dome, dome.hole_deg).hoop_kpa,
        foot_kpa=foot.hoop_kpa,
        foot_kn=foot.outward_kn,
        iron_kn=iron,
        iron_t=iron / G0,
        weight_t=2 * math.pi * dome.density * dome.radius_m**2 * above / 1000,
    )
