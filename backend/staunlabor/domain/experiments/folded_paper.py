"""A sheet of paper carries a book (the page ``corrugated``): an A4 sheet across a gap, flat or folded into a zigzag, a weight on its middle.

**The section.** The sheet, 210 mm wide and ``t`` thick, is folded into ``n`` equal walls, each ``s = 210 mm / n`` wide and leaning at ``theta``
to the table: ``h = s sin(theta)`` high. The folds run along the span. A wall is a tilted rectangle, so all of them together have the second
moment of area ``I = n s t (h² + t² cos²(theta)) / 12`` about the middle line; flat (``theta = 0``) that is the plain ``b t³ / 12`` of Wikipedia's
"Second moment of area". For a given height it does not depend on how many walls there are.

**The sag.** Wikipedia's "Deflection (engineering)": ``5 q L⁴ / (384 E I)`` under the sheet's own weight, ``F L³ / (48 E I)`` under a load in the
middle. The article asks for sags under a tenth of the span; past that the page says that the sheet sags through.

**What ends it**, whichever comes first: the sag reaches a tenth of the span; the stress at the top edge reaches paper's compressive strength; or
the thin walls buckle. For the last each wall is a long plate, hinged at its two folds and bent in its own plane, ``sigma = 23.9 pi² E / (12 (1 -
nu²)) (t/s)²`` (Frank and Helwig 1995 for the 23.9), with paper's two stiffnesses taken as one, the root of their product, as the corrugated
board literature does (Garbowski and others 2021).

**The paper.** Stiffness, Poisson's ratios and density of a copy paper of 65 g/m² (Yokoyama, Nakai and Inagaki 2009), used here for every
weight of paper, the stiff direction along the folds; the compressive strength is the mean of five packaging papers' (Materials 16, 4544, 2023),
since no source read has a copy paper's.

**Left out**: that a zigzag spreads and flattens under a load unless something holds its ends; the reserve a buckled wall still has; that a real
crease is weaker than the paper beside it and never quite straight; that paper creeps and softens in damp air; that a lying book spreads its
weight, which is gentler than all of it in the middle.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

G = 9.80665
#: An A4 sheet, the side across the folds, m.
WIDTH_M = 0.21
#: The other side, along the folds, m.
LENGTH_M = 0.297
#: Copy paper: density, kg/m³; Young's modulus along and across the machine's direction, Pa; the two Poisson's ratios.
DENSITY = 765.0
E_ALONG = 6.6e9
E_ACROSS = 2.6e9
POISSON = (0.378, 0.129)
#: What paper takes when it is squeezed in its plane, Pa.
CRUSH_PA = 19.7e6
#: The buckling coefficient of a long plate bent in its own plane, its edges hinged.
K_BENDING = 23.9
#: The sag at which the page calls it off, as a share of the span.
SAG_SHARE = 0.1

WALLS = (6, 80)
ANGLE_DEG = (0.0, 80.0)
SPAN_MM = (100.0, 280.0)
LOAD_G = (0.0, 2000.0)
GRAMMAGE = (60.0, 160.0)


@dataclass(frozen=True)
class Setup:
    """The folded sheet: its walls, how steeply they lean, the gap, the load in the middle, and what a square metre of the paper weighs, g."""

    walls: int = 20
    angle_deg: float = 60.0
    span_mm: float = 200.0
    load_g: float = 500.0
    grammage: float = 80.0

    def __post_init__(self) -> None:
        if self.walls != int(self.walls) or not WALLS[0] <= self.walls <= WALLS[1]:
            raise ValueError("the sheet is folded into 6 to 80 whole walls")
        if not ANGLE_DEG[0] <= self.angle_deg <= ANGLE_DEG[1]:
            raise ValueError("the walls lean at 0 to 80 degrees")
        if not SPAN_MM[0] <= self.span_mm <= SPAN_MM[1]:
            raise ValueError("the gap is 100 to 280 mm wide")
        if not LOAD_G[0] <= self.load_g <= LOAD_G[1]:
            raise ValueError("the load is 0 to 2000 g")
        if not GRAMMAGE[0] <= self.grammage <= GRAMMAGE[1]:
            raise ValueError("the paper weighs 60 to 160 g a square metre")


@dataclass(frozen=True)
class FoldedFigures:
    """The section, the sag, and what the sheet carries."""

    thick_mm: float
    wall_mm: float
    #: The wall that buckles just when its edge is crushed: narrower ones waste height, wider ones buckle first.
    best_wall_mm: float
    height_mm: float
    #: How wide the folded sheet still is.
    deck_mm: float
    inertia_mm4: float
    #: How many times as stiff as the same sheet laid flat.
    stiffer: float
    sheet_g: float
    own_sag_mm: float
    load_sag_mm: float
    #: The stress at which the walls buckle, and the one at the top edge under the load.
    buckle_mpa: float
    #: None where the sheet has sagged through: the formulas end there.
    stress_mpa: float | None
    #: The load in the middle at which the sheet sags through, is crushed, or buckles (None: flat, there is no wall to buckle).
    sag_g: float
    crush_g: float
    buckle_g: float | None
    #: The least of the three, which of them it is, and how many times the sheet's own weight.
    carries_g: float
    limit: str
    times: float
    holds: bool


def buckling_pa(thick_m: float, wall_m: float) -> float:
    """The stress at a wall's edge at which it buckles."""
    stiff = math.sqrt(E_ALONG * E_ACROSS) / (1 - POISSON[0] * POISSON[1])
    return K_BENDING * math.pi**2 * stiff / 12 * (thick_m / wall_m) ** 2


def figures(setup: Setup) -> FoldedFigures:
    thick = setup.grammage / 1000 / DENSITY
    wall = WIDTH_M / setup.walls
    lean = math.radians(setup.angle_deg)
    height = wall * math.sin(lean)
    span = setup.span_mm / 1000
    inertia = WIDTH_M * thick * (height**2 + (thick * math.cos(lean)) ** 2) / 12
    stiff = E_ALONG * inertia
    own = setup.grammage / 1000 * WIDTH_M * G
    own_sag = 5 * own * span**4 / (384 * stiff)
    per_newton = span**3 / (48 * stiff)
    own_moment = own * span**2 / 8
    edge = (height + thick * math.cos(lean)) / 2
    buckle = buckling_pa(thick, wall)

    def grams(newton: float) -> float:
        return max(0.0, newton) / G * 1000

    def grams_to(moment: float) -> float:
        return grams(4 * (moment - own_moment) / span)

    sag_g = grams((SAG_SHARE * span - own_sag) / per_newton)
    crush_g = grams_to(CRUSH_PA * inertia / edge)
    buckle_g = grams_to(buckle * inertia / (height / 2)) if height > 0 else None
    ends = [(sag_g, "sag"), (crush_g, "crush")] + ([] if buckle_g is None else [(buckle_g, "buckle")])
    carries, limit = min(ends, key=lambda end: end[0])
    load = setup.load_g / 1000 * G
    stands = own_sag + load * per_newton <= SAG_SHARE * span
    sheet_g = setup.grammage * WIDTH_M * LENGTH_M
    return FoldedFigures(
        thick_mm=1000 * thick,
        wall_mm=1000 * wall,
        best_wall_mm=1000 * thick * math.sqrt(buckling_pa(1.0, 1.0) / CRUSH_PA),
        height_mm=1000 * height,
        deck_mm=1000 * WIDTH_M * math.cos(lean),
        inertia_mm4=1e12 * inertia,
        stiffer=inertia / (WIDTH_M * thick**3 / 12),
        sheet_g=sheet_g,
        own_sag_mm=1000 * own_sag,
        load_sag_mm=1000 * load * per_newton,
        buckle_mpa=buckle / 1e6,
        stress_mpa=(own_moment + load * span / 4) * edge / inertia / 1e6 if stands else None,
        sag_g=sag_g,
        crush_g=crush_g,
        buckle_g=buckle_g,
        carries_g=carries,
        limit=limit,
        times=carries / sheet_g,
        holds=stands and carries > 0 and setup.load_g <= carries,
    )


def best_walls(setup: Setup) -> int:
    """How many walls carry the most, everything else kept; the fewest of them if several do."""
    counts = range(WALLS[0], WALLS[1] + 1)
    return max(counts, key=lambda walls: figures(replace(setup, walls=walls)).carries_g)
