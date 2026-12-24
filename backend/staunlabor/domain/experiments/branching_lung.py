"""Half a tennis court in the chest (the page ``lung``): a tube that divides in
two, twenty-three times over, and the surface that hangs at its ends.

The windpipe divides into two bronchi, each of these again, and after some 23
divisions the air stands in a few hundred million little chambers, the alveoli,
with the blood behind their walls. Weibel measured casts of the human lung and
gave it as a table, one row a generation, every tube of a generation alike
(*Morphometry of the human lung*, 1963); what he looked back on in 2009 ("What
makes a good lung?", Swiss Medical Weekly 139, 375-386) is this page's main
source: 23 generations, a surface of 130 ± 12 m² in a chest's few litres.

**The tree** (:func:`tube`). Generation ``z`` has ``2^z`` tubes, each ``h`` times
as wide as the one before: ``d_z = 1.8 cm · h^z``. The windpipe is 12 cm long,
every later tube three times as long as it is wide (Sapoval and Filoche 2013:
"only of the order of 3"). From one generation to the next the walls together
grow ``2h²`` times, the air in the tubes ``2h³`` times, the cross-section ``2h²``
times.

**The shrink factor** (:func:`branch_cost`). A tube costs what drives the air
through it (Poiseuille, ``Q²/r⁴`` a metre) and what its volume costs, ``r²`` a
metre. The cheapest tube carries ``Q ∝ r³`` (Murray 1926; Hess 1914), so two
equal daughters of a cheapest tube are cheapest at ``h = 2^(−1/3) = 0.794``. There
``2h³ = 1``: every generation holds as much air as the last, and ``2h² = 2^(1/3)``:
its walls are a quarter larger. Weibel found 0.79 on the average in 1962; a later
look at the same data gave about 0.85, the smaller airways wider than cheapest.

**The ends** (:func:`surface_m2`). The air of the alveoli, 480 million of
4.2 million µm³ (Ochs and others 2004), 2.0 L in all, is shared out equally over
the tree's ends, as balls: ``S = (36π)^(1/3)·V^(2/3)·N^(1/3)``. Eight times as
many pieces, twice the surface: three divisions double it, as they double the
tubes' walls. With ``alveoli`` each end is cut into the 57 that 480 million come to
over 2²³ ends, 60 m². That is no lower limit for real alveoli of that size and number:
a closed ball has the least surface for what it holds, but alveoli are open towards
the duct (Ochs counts them by their openings), and an open cup can have less wall.

**The air's way** (:func:`turn`). ``Q`` spread over all the tubes of a generation
runs ``u = Q/A``. Oxygen also spreads by itself, ``D = 0.21 cm²/s`` in air; the
Péclet number ``l·u/D`` compares the two along one tube. From the first
generation where it is under 1, oxygen gets on faster by itself.

**Weibel's table** (:data:`TABLE_MM`, :func:`table_tube`), for comparison, as two
later papers reprint it: generations 0 to 16 to a tenth of a millimetre, 17 to
23 with the alveoli on each tube (298 million in all).

**What it leaves out.** Real lungs do not divide evenly: a branch has a wider and a
narrower daughter, and paths end after different numbers of divisions. The first
generations are shorter than here, so the tubes of this model hold more than a
real windpipe's tree. Alveoli do not hang at the last ends like grapes; they line
the last eight or nine generations. Breathing in and out, the lung's stretching,
the lining that keeps alveoli open, the blood: none of it is here.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The windpipe: across and along, cm (Weibel 1963, as Florens and others 2011 give it).
TRACHEA_CM = 1.8
TRACHEA_LONG_CM = 12.0
#: How many times as long as wide a later tube is (Sapoval and Filoche 2013).
LONG = 3.0
#: The shrink factor of the cheapest tree, 2^(-1/3) (Hess and Murray).
CHEAPEST = 2 ** (-1 / 3)
#: The divisions of the human airway tree, on the average (Weibel 2009).
MOST_DEPTH = 23

#: The alveoli of a human lung and the mean size of one, µm³ (Ochs and others 2004).
ALVEOLI = 480e6
ALVEOLUS_UM3 = 4.2e6
#: The air they hold, L, and how many of them each of 2^23 ends comes to.
SACS_L = ALVEOLI * ALVEOLUS_UM3 * 1e-15
PER_END = ALVEOLI / 2**MOST_DEPTH
#: Weibel's table 1 of 2009: the surface measured, m², and the lung then, L, filled to 60 % of its capacity.
MEASURED_M2 = 130.0
LUNG_L = 4.34
#: A tennis court with the doubles alleys, m.
COURT_M = (23.77, 10.97)

#: Oxygen spreading in air at 25 °C, cm²/s.
SPREAD_CM2_S = 0.21
#: The air drawn in at rest, mL/s: half a litre in two seconds.
REST_ML_S = 250.0

#: Weibel's table: each generation's tube across and along, mm.
TABLE_MM = (
    (18.0, 120.0),
    (12.21, 47.8),
    (8.3, 19.1),
    (5.6, 7.6),
    (4.5, 12.7),
    (3.5, 10.7),
    (2.8, 9.0),
    (2.3, 7.6),
    (1.9, 6.4),
    (1.5, 5.4),
    (1.3, 4.6),
    (1.1, 3.9),
    (1.0, 3.3),
    (0.8, 2.7),
    (0.7, 2.3),
    (0.7, 2.0),
    (0.6, 1.7),
    (0.543, 1.4),
    (0.504, 1.2),
    (0.474, 1.0),
    (0.451, 0.8),
    (0.434, 0.7),
    (0.424, 0.6),
    (0.419, 0.5),
)
#: The alveoli on each tube of the generations 17 to 23 in the same table.
TABLE_ALVEOLI = (5, 8, 12, 20, 20, 20, 17)


@dataclass(frozen=True)
class Lung:
    #: h: how wide a tube is against the one it comes from.
    shrink: float = CHEAPEST
    #: How many times the tube has divided.
    depth: int = 5
    #: Whether each end is cut into alveoli, or one smooth ball.
    alveoli: bool = False
    #: Q: the air through the windpipe, mL/s.
    flow_ml_s: float = REST_ML_S

    def __post_init__(self) -> None:
        if not (math.isfinite(self.shrink) and 0.65 <= self.shrink <= 0.9):
            raise ValueError("a tube is 0.65 to 0.9 times as wide as the one before")
        if isinstance(self.depth, bool) or not isinstance(self.depth, int) or not 1 <= self.depth <= MOST_DEPTH:
            raise ValueError(f"the tube divides 1 to {MOST_DEPTH} whole times")
        if not (math.isfinite(self.flow_ml_s) and 50 <= self.flow_ml_s <= 5000):
            raise ValueError("the air runs at 50 to 5000 mL/s")


@dataclass(frozen=True)
class Tube:
    """One generation: its tubes' number and size, and the air running through all of them."""

    count: int
    across_cm: float
    long_cm: float
    #: All its tubes together: the cross-section, the walls, the air inside.
    section_cm2: float
    wall_cm2: float
    holds_ml: float
    #: u, and the Péclet number of oxygen along one tube.
    speed_cm_s: float
    peclet: float


def _tube(z: int, across: float, long: float, flow_ml_s: float) -> Tube:
    count = 2**z
    section = count * math.pi * across**2 / 4
    speed = flow_ml_s / section
    return Tube(
        count=count,
        across_cm=across,
        long_cm=long,
        section_cm2=section,
        wall_cm2=count * math.pi * across * long,
        holds_ml=section * long,
        speed_cm_s=speed,
        peclet=long * speed / SPREAD_CM2_S,
    )


def _generation(z: int) -> None:
    if isinstance(z, bool) or not isinstance(z, int) or not 0 <= z <= MOST_DEPTH:
        raise ValueError(f"the generations are 0, the windpipe, to {MOST_DEPTH}")


def tube(lung: Lung, z: int) -> Tube:
    """Generation ``z`` of the model's tree: ``d_z = d₀·h^z``, three times as long as wide."""
    _generation(z)
    across = TRACHEA_CM * lung.shrink**z
    return _tube(z, across, TRACHEA_LONG_CM if z == 0 else LONG * across, lung.flow_ml_s)


def table_tube(z: int, flow_ml_s: float) -> Tube:
    """Generation ``z`` of Weibel's table, with the same air through it."""
    _generation(z)
    across, long = TABLE_MM[z]
    return _tube(z, across / 10, long / 10, flow_ml_s)


def branch_cost(shrink: float) -> float:
    """What two equal daughters of a cheapest tube cost, in flow and in volume, against
    the least they can: ``(h⁻⁴/2 + 4h²)``, a metre of each, over its value at 2^(−1/3)."""

    def cost(h: float) -> float:
        # The mother: Q = r = 1, its flow costs 1 and its volume 2 (the optimum of 1/r⁴ + 2r²).
        # A daughter has Q = ½: ¼/h⁴ + 2h², and there are two.
        return 2 * (0.25 / h**4 + 2 * h**2)

    if not (math.isfinite(shrink) and 0 < shrink <= 1):
        raise ValueError("a daughter is no wider than its mother")
    return cost(shrink) / cost(CHEAPEST)


def surface_m2(pieces: float) -> float:
    """``(36π)^(1/3)·V^(2/3)·N^(1/3)``: the walls of the alveoli's air in ``pieces`` equal balls."""
    if not (math.isfinite(pieces) and pieces >= 1):
        raise ValueError("the air is in one piece or more")
    return (36 * math.pi) ** (1 / 3) * (SACS_L / 1000) ** (2 / 3) * pieces ** (1 / 3)


def turn(lung: Lung) -> int | None:
    """The first generation in which oxygen spreads faster than the air runs; None if the tree ends before."""
    return next((z for z in range(lung.depth + 1) if tube(lung, z).peclet < 1), None)


def table_turn(flow_ml_s: float) -> int | None:
    """The same in Weibel's table; None if the air runs faster to the last generation."""
    return next((z for z in range(MOST_DEPTH + 1) if table_tube(z, flow_ml_s).peclet < 1), None)


@dataclass(frozen=True)
class LungFigures:
    #: 2^depth, and the pieces the alveoli's air is in.
    ends: int
    pieces: float
    #: One piece across, mm.
    piece_mm: float
    #: All their walls, m², and the share of a tennis court that is.
    surface_m2: float
    court: float
    #: The tubes, windpipe included: the air they hold, L, and their walls, m².
    tubes_l: float
    tubes_m2: float
    #: Whether the tubes and the alveoli's air are no more than that lung held.
    fits: bool
    #: The last tubes: across, mm, and the air's speed in them, mm/s.
    last_mm: float
    last_mm_s: float
    #: The same generation's speed in Weibel's table, mm/s, and the Péclet number here.
    table_mm_s: float
    last_peclet: float
    #: What dividing at this shrink factor costs against the cheapest.
    cost: float
    #: Where spreading overtakes the stream, here and in Weibel's table.
    turn: int | None
    table_turn: int | None


def figures(lung: Lung) -> LungFigures:
    """The page's numbers for ``lung``."""
    tubes = [tube(lung, z) for z in range(lung.depth + 1)]
    ends = tubes[-1].count
    pieces = ends * (PER_END if lung.alveoli else 1.0)
    surface = surface_m2(pieces)
    holds = sum(g.holds_ml for g in tubes) / 1000
    return LungFigures(
        ends=ends,
        pieces=pieces,
        piece_mm=(6 * SACS_L * 1e6 / pieces / math.pi) ** (1 / 3),
        surface_m2=surface,
        court=surface / (COURT_M[0] * COURT_M[1]),
        tubes_l=holds,
        tubes_m2=sum(g.wall_cm2 for g in tubes) / 1e4,
        fits=holds + SACS_L <= LUNG_L,
        last_mm=tubes[-1].across_cm * 10,
        last_mm_s=tubes[-1].speed_cm_s * 10,
        table_mm_s=table_tube(lung.depth, lung.flow_ml_s).speed_cm_s * 10,
        last_peclet=tubes[-1].peclet,
        cost=branch_cost(lung.shrink),
        turn=turn(lung),
        table_turn=table_turn(lung.flow_ml_s),
    )
