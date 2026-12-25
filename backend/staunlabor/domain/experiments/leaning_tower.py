"""The leaning tower of Pisa: a rigid tower on ground that gives, the weight that turns it over against the ground that
holds it back, and how far its centre still is from the edge of its base.

**The tower and the ground** after J. B. Burland, M. Jamiolkowski and C. Viggiani, "The Stabilisation of the Leaning
Tower of Pisa", *Soils and Foundations* 43(5), 2003, 63-80
(https://www.jstage.jst.go.jp/article/sandf1995/43/5/43_5_63/_article): 141.8 MN on a foundation 19.6 m across, the
centre of gravity 22.6 m up, the foundation leaning "at about 5½°" in the early 1990s. Their "inverted pendulum" is the
model here: a lean ``a`` turns the tower over with ``M_o = W*h*sin a``, and an elastic ground under a round plate turns
it back with ``k*a``, ``k = E' * D**3 / 6``, ``E' = E/(1 - nu**2)``. "The stability of the equilibrium may be
characterised by a safety factor FS = M_s/M_o", for small angles ``k/(W*h)``; with their 2.85 MN/m² it is 1.12.

**Derived here.** A ground that is a little softer on one side leaves a tower without weight out of plumb by ``a0``; the
ground turns back only what is beyond it, so the tower rests where ``FS*(a - a0) = sin a``. ``a0`` = 0.58° is chosen so
that the page's tower leans 5.5°. A tower built to a part of its height has that part of the weight and its centre at
that part of the height, so ``FS`` falls with the square of the height. The tower tips over the edge of its base where
``tan a = D/(2h)``. The ground's push is reckoned as spread in a straight line across the round base,
``W/A * (1 ± 8e/D)`` with ``e = h*sin a``: past ``e = D/8`` the north edge would have to be pulled down, and no figure
is given.

**The soil taken out** on the north side is not modelled: the turn it gave is set by the reader and taken off the lean.

**Left out:** time (creep, clay that hardens under the load, the water table), ground that gives more easily the more it
bears, the masons' corrections that bent the axis, the strength of the walls, wind and earthquakes.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: Burland, Jamiolkowski, Viggiani 2003: the weight, MN, the centre's height, m.
WEIGHT_MN = 141.8
CENTRE_M = 22.6
#: The finished tower from the foundation's floor (Wikipedia, "Leaning Tower of Pisa"), m.
FULL_M = 58.36
#: The bounds of :class:`Tower`.
HEIGHT_M = (20.0, 70.0)
WIDTH_M = (14.0, 30.0)
GROUND_MPA = (1.0, 10.0)
FLAW_DEG = (0.0, 2.0)
EASED_ARCSEC = (0.0, 3600.0)
#: The lean is halved in this often between the ground's own slant and the edge.
HALVINGS = 60
#: The foundation's lean through the years, degrees to the south, as Burland and others deduced it (their Fig. 6 and the
#: text beside it); the last is 1990's less the 1800 arc seconds that the soil taken out gave until 2001.
HISTORY = (
    (1173.0, 0.0),
    (1272.0, -0.2),
    (1278.0, 0.6),
    (1360.0, 1.6),
    (1817.0, 4.9),
    (1990.0, 5.5),
    (2001.0, 5.0),
)


@dataclass(frozen=True)
class Tower:
    """The tower's height from the foundation's floor and the foundation's width, m; the ground's stiffness
    ``E/(1 - nu²)``, MPa; how far out of plumb the ground alone would set it, degrees; and the turn back that soil taken
    out on the north side gave, arc seconds."""

    height_m: float = FULL_M
    width_m: float = 19.6
    ground_mpa: float = 2.85
    flaw_deg: float = 0.58
    eased_arcsec: float = 0.0

    def __post_init__(self) -> None:
        bounds = (
            (self.height_m, HEIGHT_M, "the tower is 20 to 70 m high"),
            (self.width_m, WIDTH_M, "the foundation is 14 to 30 m wide"),
            (self.ground_mpa, GROUND_MPA, "the ground's stiffness is 1 to 10 MPa"),
            (self.flaw_deg, FLAW_DEG, "the ground alone sets the tower 0 to 2 degrees out of plumb"),
            (self.eased_arcsec, EASED_ARCSEC, "the soil taken out turns it back by 0 to 3600 arc seconds"),
        )
        for value, (low, high), words in bounds:
            if not low <= value <= high:
                raise ValueError(words)


@dataclass(frozen=True)
class Figures:
    """Whether the tower stands, or falls because the ground gives faster than it holds, or because its centre passes the
    edge first; its weight, MN; the ground's holding over the weight's turning, degree for degree; the height at which
    they are equal, m; the lean that brings the centre over the edge, degrees. For a tower that stands (else None): its
    lean without and with the soil taken out, degrees; how far its centre is out from the base's middle and the edge
    from it, m; the turning moment, MNm; and the ground's push at the north and south edges, kPa (None once the north
    edge lifts)."""

    outcome: Literal["stands", "ground", "edge"]
    weight_mn: float
    safety: float
    critical_m: float
    edge_deg: float
    lean_deg: float | None
    now_deg: float | None
    offset_m: float | None
    room_m: float | None
    moment_mnm: float | None
    north_kpa: float | None
    south_kpa: float | None


def _rest(tower: Tower, safety: float, edge: float) -> float | None:
    """The lean at which the tower comes to rest, rad: ``FS*(a - a0) = sin a``; None if its centre passes the edge
    first. For ``FS > 1`` the left side grows faster than the right, so there is one such lean."""
    flaw = math.radians(tower.flaw_deg)
    if flaw == 0:
        return 0.0
    if safety * (edge - flaw) <= math.sin(edge):
        return None
    low, high = flaw, edge
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if safety * (middle - flaw) > math.sin(middle):
            high = middle
        else:
            low = middle
    return (low + high) / 2


def figures(tower: Tower) -> Figures:
    """What the page's readouts say of the tower."""
    part = tower.height_m / FULL_M
    weight, centre = WEIGHT_MN * part, CENTRE_M * part
    whole = tower.ground_mpa * tower.width_m**3 / 6 / (WEIGHT_MN * CENTRE_M)
    safety = whole / part**2
    edge = math.atan(tower.width_m / 2 / centre)
    rest = _rest(tower, safety, edge) if safety > 1 else None
    fallen = Figures(
        outcome="edge" if safety > 1 else "ground",
        weight_mn=weight,
        safety=safety,
        critical_m=FULL_M * math.sqrt(whole),
        edge_deg=math.degrees(edge),
        lean_deg=None,
        now_deg=None,
        offset_m=None,
        room_m=None,
        moment_mnm=None,
        north_kpa=None,
        south_kpa=None,
    )
    if rest is None:
        return fallen
    lean = math.degrees(rest)
    now = max(0.0, lean - tower.eased_arcsec / 3600)
    offset = centre * math.sin(math.radians(now))
    mean = 1000 * weight / (math.pi * tower.width_m**2 / 4)
    uneven = 8 * offset / tower.width_m
    return Figures(
        outcome="stands",
        weight_mn=weight,
        safety=safety,
        critical_m=fallen.critical_m,
        edge_deg=fallen.edge_deg,
        lean_deg=lean,
        now_deg=now,
        offset_m=offset,
        room_m=tower.width_m / 2 * math.cos(math.radians(now)),
        moment_mnm=weight * offset,
        north_kpa=mean * (1 - uneven) if uneven <= 1 else None,
        south_kpa=mean * (1 + uneven) if uneven <= 1 else None,
    )
