"""The honeycomb: cells that all hold the same, and how much wall each way of
drawing them takes (the page ``honeycomb``).

**The walls** (:func:`wall_mm`). Seen from above a comb is a plane cut into cells
of equal area, here :data:`CELL_MM2` each (chosen: about 5.4 mm across for a
hexagon). In a comb without gaps every wall belongs to two cells, so a cell pays
for half its outline. A regular polygon with ``N`` corners has the outline
``2·√(N·tan(π/N)·A)`` (Hales: "4πN is the ratio of the circumference squared to
the area of a regular N-gon", ``πN = N·tan(π/N)``); only triangle, square and
hexagon fill the plane. Round cells have the shortest outline of all, but they
share no wall and leave gaps: a round cell pays for the whole of it.

**The family between** (:class:`Comb` with ``kind="walls"``). A cell ``w`` wide
with two upright walls and a pointed roof and floor, each bent out by ``r``,
fills the plane in rows offset by half a cell. Its area is ``w·(h + r)``, so at a
fixed area the upright is ``h = A/w − r``, and a cell pays

    ``L = A/w − r + 2·√(w²/4 + r²)``.

``r = 0`` is a wall of bricks, ``h = 0`` a cell standing on its point, and
``w = √(2A/√3)``, ``r = w/(2√3)`` the regular hexagon. ``∂L/∂r = 0`` gives
``r = w/(2√3)`` at every width: three walls meeting at 120°, as soap films do
(Plateau's laws). This formula is derived here.

**Giving way** (:func:`relax`). Width and bend run down the slope of ``L``,
:data:`RATE_MM_S` times the slope a second. It is a way downhill that ends at the
hexagon from every start of the family; its clock is the page's own and it is no
model of wax or of bees.

**The least** (:data:`BEST_MM`). That no other way of cutting the plane into
equal areas, curved walls and mixed shapes included, does with less than
``⁴√12·√A`` a cell was proved by Thomas C. Hales in 1999 ("The Honeycomb
Conjecture", arXiv:math/9906042). The engine states it; it proves nothing.

**The bottom** (:func:`bottom_mm2`). A cell of a real comb ends in three rhombi.
Push the middle of a flat hexagonal bottom of side ``s`` out by ``x`` and every
second corner in by as much: the cell holds the same, the six side walls lose
``3·s·x`` and the three rhombi have ``3√3·s·√(x² + s²/4)``. This is counted for
two cells together, the one in front and the one behind that share the bottom: a
cell pays for half of it, as it does for every wall. The sum is least at ``x = s/√8``, where the rhombi's blunt angle is
``arccos(−1/3) = 109.47°``. Derived here as well; the angle is the sources'.

**Wax and honey** (:data:`HONEY_KG`). 6.66 to 8.80 kg of honey for a kilogram of
wax: Whitcomb's experiment of 1946 as Wikipedia's "Beeswax" gives it from
Coggshall and Morse; the same article says the amount "has not been accurately
determined".

**What it leaves out.** The walls' thickness, which is taken as the same for
every shape, their thickened rims and rounded corners; the slope of the cells;
the comb's edge; strength. And how bees do it, which is disputed: wax that flows
(Pirk et al. 2004, Karihaloo et al. 2013) against bees that shape every wall
(Bauer and Bienefeld 2013, Gallo and Chittka 2018).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: What every cell holds, seen from above (mm²), and how many cells the page counts.
CELL_MM2 = 25.0
CELLS = 100
#: Triangles, squares, touching circles, and the family with two upright walls.
KINDS = ("triangle", "square", "round", "walls")
#: The family's width, from narrow to wide (mm), and how far a bottom is raised at most.
WIDTH_LEAST = 3.0
WIDTH_MOST = 9.0
RAISE_MOST = 3.0
#: Honey a kilogram of wax costs (kg), from and to: Whitcomb 1946.
HONEY_KG = (6.66, 8.80)
#: How fast the corners give way: mm a second at a slope of 1; and the step.
RATE_MM_S = 4.0
STEP_S = 1 / 240
#: The regular hexagon in the family, and the wall it costs a cell.
BEST_WIDTH_MM = math.sqrt(2 * CELL_MM2 / math.sqrt(3))
BEST_RISE_MM = BEST_WIDTH_MM / math.sqrt(12)
BEST_MM = 12**0.25 * math.sqrt(CELL_MM2)
#: Its side: the side of the bottom too.
SIDE_MM = BEST_WIDTH_MM / math.sqrt(3)


@dataclass(frozen=True)
class Comb:
    #: How the plane is cut: one of :data:`KINDS`.
    kind: str = "square"
    #: w: across a cell between its upright walls, and r: how far roof and floor
    #: are bent out; read for ``walls`` alone.
    width_mm: float = 5.0
    rise_mm: float = 0.0
    #: x: how far the middle of the hexagonal bottom is raised.
    raise_mm: float = 0.0

    def __post_init__(self) -> None:
        if self.kind not in KINDS:
            raise ValueError("the cells are triangles, squares, round or walls of the family")
        if not (math.isfinite(self.width_mm) and WIDTH_LEAST <= self.width_mm <= WIDTH_MOST):
            raise ValueError(f"a cell is {WIDTH_LEAST:g} to {WIDTH_MOST:g} mm wide")
        # A hair of room: a cell on its point is typed or slid to, rounded.
        if not (math.isfinite(self.rise_mm) and 0 <= self.rise_mm <= CELL_MM2 / self.width_mm * (1 + 1e-9)):
            raise ValueError("the bend is from naught to where the upright walls are gone")
        if not (math.isfinite(self.raise_mm) and 0 <= self.raise_mm <= RAISE_MOST):
            raise ValueError(f"the bottom is raised by naught to {RAISE_MOST:g} mm")


def outline_mm(corners: int) -> float:
    """``2·√(N·tan(π/N)·A)``: once round a regular polygon that holds a cell."""
    if corners < 3:
        raise ValueError("a polygon has three corners or more")
    return 2 * math.sqrt(corners * math.tan(math.pi / corners) * CELL_MM2)


def upright_mm(width_mm: float, rise_mm: float) -> float:
    """``h = A/w − r``: the upright wall that keeps the cell's area."""
    return max(0.0, CELL_MM2 / width_mm - rise_mm)


def slant_mm(width_mm: float, rise_mm: float) -> float:
    """``√(w²/4 + r²)``: one of the two slanted walls a cell pays for."""
    return math.sqrt(width_mm**2 / 4 + rise_mm**2)


def wall_mm(c: Comb) -> float:
    """The wall a cell pays for: half its outline where walls are shared, the
    whole of it where the cells are round."""
    if c.kind == "triangle":
        return outline_mm(3) / 2
    if c.kind == "square":
        return outline_mm(4) / 2
    if c.kind == "round":
        return 2 * math.sqrt(math.pi * CELL_MM2)
    return upright_mm(c.width_mm, c.rise_mm) + 2 * slant_mm(c.width_mm, c.rise_mm)


def corners_deg(c: Comb) -> tuple[float, float] | None:
    """The cell's angle at its peak and at its other corners; None where it is round."""
    if c.kind == "round":
        return None
    if c.kind == "triangle":
        return (60.0, 60.0)
    if c.kind == "square":
        return (90.0, 90.0)
    peak = 2 * math.degrees(math.atan2(c.width_mm / 2, c.rise_mm))
    return (peak, 180 - peak / 2)


def relax(width_mm: float, rise_mm: float, steps: int) -> tuple[float, float]:
    """``steps`` steps of :data:`STEP_S` down the slope of the wall's length, by
    Euler's rule, kept inside the family."""
    w, r = width_mm, rise_mm
    for _ in range(steps):
        s = slant_mm(w, r)
        across, up = w / (2 * s) - CELL_MM2 / w**2, 2 * r / s - 1
        w = min(WIDTH_MOST, max(WIDTH_LEAST, w - RATE_MM_S * STEP_S * across))
        r = min(CELL_MM2 / w, max(0.0, r - RATE_MM_S * STEP_S * up))
    return w, r


def bottom_mm2(raise_mm: float) -> float:
    """``3√3·s·√(x² + s²/4) − 3·s·x``: the three rhombi less what the side walls
    lose; the flat bottom at ``x = 0``."""
    # From the flat bottom up, so that it is flat to the last bit at naught.
    longer = math.sqrt(raise_mm**2 + SIDE_MM**2 / 4) - SIDE_MM / 2
    return CELL_MM2 + 3 * SIDE_MM * (math.sqrt(3) * longer - raise_mm)


def tip_deg(raise_mm: float) -> float:
    """The rhombi's blunt angle, where the three of them meet: 120° when flat."""
    return 2 * math.degrees(math.atan2(math.sqrt(3) * SIDE_MM / 2, math.sqrt(raise_mm**2 + SIDE_MM**2 / 4)))


@dataclass(frozen=True)
class HoneycombFigures:
    #: The wall a cell pays for, and all :data:`CELLS` of them together.
    wall_mm: float
    total_m: float
    #: How much more than the hexagons, as a share of theirs.
    more: float
    #: The honey for that more, for each kilogram of wax in the hexagons' walls.
    honey_low_kg: float
    honey_high_kg: float
    #: The upright and the two slanted walls; None outside the family.
    upright_mm: float | None
    slants_mm: float | None
    #: The angle at the peak and at the other corners; None for round cells.
    peak_deg: float | None
    side_deg: float | None
    #: The bottom: its cost in wall, the share saved against a flat one, its blunt angle.
    bottom_mm2: float
    bottom_saved: float
    tip_deg: float


def figures(c: Comb) -> HoneycombFigures:
    """The page's numbers for ``c``."""
    wall = wall_mm(c)
    # None is less (Hales); the hexagon's own rounding must not read as "less".
    more = max(0.0, wall / BEST_MM - 1)
    family = c.kind == "walls"
    angles = corners_deg(c)
    bottom = bottom_mm2(c.raise_mm)
    return HoneycombFigures(
        wall_mm=wall,
        total_m=wall * CELLS / 1000,
        more=more,
        honey_low_kg=more * HONEY_KG[0],
        honey_high_kg=more * HONEY_KG[1],
        upright_mm=upright_mm(c.width_mm, c.rise_mm) if family else None,
        slants_mm=2 * slant_mm(c.width_mm, c.rise_mm) if family else None,
        peak_deg=angles[0] if angles else None,
        side_deg=angles[1] if angles else None,
        bottom_mm2=bottom,
        bottom_saved=1 - bottom / CELL_MM2,
        tip_deg=tip_deg(c.raise_mm),
    )
