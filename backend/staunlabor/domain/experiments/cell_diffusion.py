"""Why cells are small (the page ``cellsize``): whether oxygen gets to a cell's middle before it is used up.

A cell of one of three shapes, a ball, an endless thread or an endless sheet, lies in stirred water with oxygen at a held
pressure. Inside, oxygen moves by diffusion alone and is used everywhere at the same rate, as long as there is any.

**The way.** In ``n`` dimensions a diffusing particle is after ``t`` on average ``sqrt(2nDt)`` away (Wikipedia, "Mean squared
displacement"), so the way over the half width ``R`` takes about ``R²/(2nD)`` (:attr:`CellFigures.way_s`): twice as wide,
four times as long. ``n`` is 3 for the ball, 2 for the thread, 1 for the sheet: the directions oxygen comes from.

**The stock.** Water with the pressure ``p₀`` holds the oxygen its tissue uses in ``τ = p₀/(aΩ)``, whatever the cell's size.

**The balance.** ``p'' + (n − 1)·p'/r = aΩ/D`` with ``p(R) = p₀``. The middle just runs dry where ``R² = 2nDτ``, that is where
the way takes as long as the stock lasts. For the ball this is Gerard's ``C₀ = A·r²/(6D)`` (Biol. Bull. 60, 245, 1931) and the
"diffusion limit" ``sqrt(6·D·p₀/(Ω·a))`` of Grimes and others (J. R. Soc. Interface 11, 20131124, 2014). A wider cell has a core
without oxygen, where ``p`` and its slope are naught; the rim around it is found by halving. It gets no thinner than
``sqrt(2Dτ)``, the sheet's.

**The numbers** are those of Grimes and others for balls of human bowel cancer cells: the use they measured (a mean over nine balls,
their limit 233 ± 22 µm), oxygen's diffusion taken as in water, 100 mmHg outside. The protein is the green fluorescent one
in the cytoplasm of a hamster cell: its diffusion in salt water over the 3.2 times greater hindrance in the cell
(Swaminathan, Hoang and Verkman, Biophys. J. 72, 1900, 1997, abstract).

**Left out**: the membrane, the still water around the cell, streaming inside it, blood; that use falls with the last of the
oxygen; that a cell burns unevenly; food and waste; everything else that keeps cells small.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Shape = Literal["ball", "thread", "sheet"]

#: Oxygen's diffusion coefficient as Grimes and others take it, and a small protein's in a cell, m²/s.
OXYGEN_M2_S = 2.0e-9
PROTEIN_M2_S = 8.7e-11 / 3.2
#: The oxygen used, m³ a kilogram and second, and what turns it into a fall of pressure, mmHg·kg/m³ (Grimes and others, 2014).
USE_M3_KG_S = 7.29e-7
HENRY_MMHG_KG_M3 = 3.0318e7
#: How many directions oxygen comes from.
WAYS: dict[Shape, int] = {"ball": 3, "thread": 2, "sheet": 1}
#: The bounds: across (from a bacterium to a football), how much is used against the measured, and the pressure outside.
DIAMETER_UM = (1.0, 220_000.0)
USE = (0.1, 10.0)
OUTSIDE_MMHG = (10.0, 760.0)
#: Halvings until the rim is as exact as a float.
HALVINGS = 100


@dataclass(frozen=True)
class Cell:
    """The page's cell; its start a ball as wide as the cancer cells measured, 14 µm."""

    shape: Shape = "ball"
    #: Across: the ball's and the thread's diameter, the sheet's thickness.
    diameter_um: float = 14.0
    #: Oxygen used, as a multiple of the measured use.
    use: float = 1.0
    outside_mmhg: float = 100.0

    def __post_init__(self) -> None:
        if self.shape not in WAYS:
            raise ValueError("a cell is a ball, a thread or a sheet")
        for value, (low, high), message in (
            (self.diameter_um, DIAMETER_UM, "a cell here is 1 µm to 22 cm across"),
            (self.use, USE, "a cell uses a tenth to ten times the measured oxygen"),
            (self.outside_mmhg, OUTSIDE_MMHG, "the pressure outside is 10 to 760 mmHg"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(message)


def _pull(cell: Cell) -> float:
    """``aΩ/D``: how strongly the use bends the pressure, mmHg/m²."""
    return cell.use * USE_M3_KG_S * HENRY_MMHG_KG_M3 / OXYGEN_M2_S


def _above_core(ways: int, r: float, core: float) -> float:
    """The pressure at ``r`` over ``aΩ/D`` where a core of radius ``core`` has none: naught at its edge, with no slope."""
    gap = r - core
    if ways == 1:
        return gap * gap / 2
    if core == 0:
        return r * r / (2 * ways)
    if ways == 2:
        return (gap * (r + core) - 2 * core * core * math.log1p(gap / core)) / 4
    return gap * gap * (r + 2 * core) / (6 * r)


def rim_um(cell: Cell) -> float:
    """How deep oxygen gets from the surface, at most to the middle."""
    ways, half = WAYS[cell.shape], cell.diameter_um * 1e-6 / 2
    given = cell.outside_mmhg / _pull(cell)
    if half * half <= 2 * ways * given:
        return cell.diameter_um / 2
    low, high = 0.0, half
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if _above_core(ways, half, half - mid) < given:
            low = mid
        else:
            high = mid
    return low * 1e6


def pressure_mmhg(cell: Cell, depth_um: float, rim: float) -> float:
    """The oxygen's pressure ``depth_um`` under the surface; ``rim`` is the cell's :func:`rim_um`."""
    half = cell.diameter_um / 2
    if not 0 <= depth_um <= half:
        raise ValueError("a depth is from the surface to the middle")
    if depth_um >= rim and rim < half:
        return 0.0
    ways = WAYS[cell.shape]
    if rim < half:
        return _pull(cell) * _above_core(ways, (half - depth_um) * 1e-6, (half - rim) * 1e-6)
    return max(0.0, cell.outside_mmhg - _pull(cell) * depth_um * (2 * half - depth_um) * 1e-12 / (2 * ways))


@dataclass(frozen=True)
class CellFigures:
    #: Oxygen's way from the surface to the middle and a protein's, s, and how long the oxygen in the cell would last.
    way_s: float
    protein_s: float
    stock_s: float
    #: The widest cell of this shape with oxygen everywhere.
    widest_um: float
    #: How deep the oxygen gets, and the share of the cell that has some.
    rim_um: float
    fed: float
    middle_mmhg: float
    #: Surface for each volume, 1/mm.
    surface_per_mm: float


def figures(cell: Cell) -> CellFigures:
    """The page's numbers for one cell."""
    ways, half_m = WAYS[cell.shape], cell.diameter_um * 1e-6 / 2
    rim = rim_um(cell)
    stock_s = cell.outside_mmhg / (cell.use * USE_M3_KG_S * HENRY_MMHG_KG_M3)
    share = 2 * rim / cell.diameter_um
    return CellFigures(
        way_s=half_m * half_m / (2 * ways * OXYGEN_M2_S),
        protein_s=half_m * half_m / (2 * ways * PROTEIN_M2_S),
        stock_s=stock_s,
        widest_um=2e6 * math.sqrt(2 * ways * OXYGEN_M2_S * stock_s),
        rim_um=rim,
        fed=1 - (1 - share) ** ways,
        middle_mmhg=pressure_mmhg(cell, cell.diameter_um / 2, rim),
        surface_per_mm=ways / (half_m * 1000),
    )
