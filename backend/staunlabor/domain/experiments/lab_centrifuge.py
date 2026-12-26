"""Heavier than on Earth (the page ``centrifuge``): a tube of blood in a swing-out centrifuge beside the same tube in a rack, and
how fast the red cells leave the plasma in each.

**The pull** (:func:`figures`). On a circle of radius ``r`` a tube is pulled outwards ``ω²·r/g`` times as strongly as on Earth
(Wikipedia, "Centrifuge", the relative centrifugal force). The bucket swings out until Earth's pull and this one together point
along the tube, so the cells feel ``√(1 + RCF²)``: 1 while the rotor stands.

**One cell** (:func:`pace_mm_s`). Stokes's law for a sphere of the red cell's volume, 90 µm³, with the flat shape's correction, in
plasma at 24 °C: the numbers of Zhbanov and Yang (PLoS ONE 10, 2015, e0129337). Red cells stick together in plasma; a clump of
``N`` cells is taken as a sphere of ``N`` times the volume, as they do, and sinks ``N^(2/3)`` times as fast.

**The crowd**. Sinking cells push plasma up between them, and each is slowed by ``(1 − φ)^n`` at the share ``φ`` of the volume that
is cells, Richardson and Zaki's law with ``n = 4.65``, as in the same paper. What piles up at the bottom is Kynch's kinematic wave
(G. J. Kynch, Trans. Faraday Soc. 48, 1952), solved in closed form: a plane of constant ``φ`` rises from the bottom at the steady
speed ``(1 − φ)^(n−1)·((n + 1)·φ − 1)`` (in units of the lone clump's), and the clear plasma's lower edge falls at ``(1 − φ₀)^n``
until it meets the fan of these planes, then more and more slowly. This needs ``φ₀ ≥ 2/(n + 1) = 0.354``, hence the bound on the
haematocrit. The solution knows one variable only, the path a lone clump would have sunk: pull times time.

**Left out**: that the pull grows from the tube's top to its bottom (it is taken at the middle), starting and braking, clumps that
grow or break, the glass's wall, and the cells' softness: the law is one for hard spheres, which no longer move beyond some
0.64, and is only continued above. White cells and platelets are not in the model. No route: the page asks the port
(``simulate/centrifuge.ts``).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

GRAVITY_M_S2 = 9.80665
TUBE_MM = 80.0
#: Zhbanov and Yang's averages: densities, the plasma's viscosity at 24 °C, a red cell's volume and its shape's drag, edge first.
CELL_KG_M3 = 1095.0
PLASMA_KG_M3 = 1045.0
VISCOSITY_PA_S = 1.65e-3
CELL_UM3 = 90.0
SHAPE_DRAG = 1.111
CROWDING = 4.65
HALVINGS = 60
BOUNDS: dict[str, tuple[float, float]] = {
    "rpm": (0.0, 4500.0),
    "radius_cm": (10.0, 20.0),
    "haematocrit_pct": (36.0, 55.0),
    "cells": (1.0, 20.0),
}


@dataclass(frozen=True)
class Setup:
    """The rotor's turns a minute, the tube's middle from the axle, the cells' share of the blood, and the cells in a clump."""

    rpm: float = 3000.0
    radius_cm: float = 14.0
    haematocrit_pct: float = 45.0
    cells: float = 15.0

    def __post_init__(self) -> None:
        for name, (low, high) in BOUNDS.items():
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class CentrifugeFigures:
    """The pull in g, what the cells feel with Earth's, how far the tube swings out, the clump's speed alone and in the crowd,
    the plasma there is, and the seconds until half of it is clear, spun and in the rack."""

    rcf: float
    pull: float
    tilt_deg: float
    alone_um_s: float
    crowd_um_s: float
    plasma_mm: float
    half_s: float
    rack_half_s: float


def pace_mm_s(cells: float, pull: float) -> float:
    """How fast a clump of ``cells`` sinks alone where everything weighs ``pull`` times as much as on Earth, mm/s."""
    radius_m = 1e-6 * (3 * CELL_UM3 * cells / (4 * math.pi)) ** (1 / 3)
    heavier = CELL_KG_M3 - PLASMA_KG_M3
    return 1000 * 2 / 9 * heavier * pull * GRAVITY_M_S2 * radius_m**2 / (VISCOSITY_PA_S * SHAPE_DRAG)


def _rise(share: float) -> float:
    """How fast the plane with this share of cells rises from the bottom, in the lone clump's speed."""
    return (1 - share) ** (CROWDING - 1) * ((CROWDING + 1) * share - 1)


def _meeting_mm(share: float, cells_mm: float) -> float:
    """The lone clump's path when the plasma's edge meets the plane with this share: by then all the cells have passed it."""
    return cells_mm / (CROWDING * share**2 * (1 - share) ** (CROWDING - 1))


def edge_mm(path_mm: float, haematocrit_pct: float) -> float:
    """The height of the plasma's lower edge over the tube's bottom once a lone clump would have sunk ``path_mm``."""
    if not path_mm >= 0:
        raise ValueError("cells only sink")
    start = haematocrit_pct / 100
    cells_mm = start * TUBE_MM
    if path_mm <= _meeting_mm(start, cells_mm):
        return TUBE_MM - (1 - start) ** CROWDING * path_mm
    low, high = start, 1.0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if middle < 1 and _meeting_mm(middle, cells_mm) < path_mm:
            low = middle
        else:
            high = middle
    return _rise(low) * path_mm


def share_at(height_mm: float, path_mm: float, haematocrit_pct: float) -> float:
    """The cells' share of the volume at a height over the bottom."""
    if height_mm > edge_mm(path_mm, haematocrit_pct):
        return 0.0
    start = haematocrit_pct / 100
    if height_mm >= _rise(start) * path_mm:
        return start
    low, high = start, 1.0
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if _rise(middle) * path_mm > height_mm:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def clear_pct(path_mm: float, haematocrit_pct: float) -> float:
    """How much of the plasma stands clear above the cells, %."""
    return 100 * (TUBE_MM - edge_mm(path_mm, haematocrit_pct)) / (TUBE_MM * (1 - haematocrit_pct / 100))


def _half_path_mm(haematocrit_pct: float) -> float:
    """The lone clump's path at which half of the plasma is clear."""
    start = haematocrit_pct / 100
    cells_mm = start * TUBE_MM
    clear = TUBE_MM * (1 - start) / 2
    straight = clear / (1 - start) ** CROWDING
    if straight <= _meeting_mm(start, cells_mm):
        return straight
    # The edge's height at the meeting, cells·((n + 1)·φ − 1)/(n·φ²), solved for φ.
    height = TUBE_MM - clear
    half = cells_mm * (CROWDING + 1)
    share = (half + math.sqrt(half**2 - 4 * CROWDING * height * cells_mm)) / (2 * CROWDING * height)
    return _meeting_mm(share, cells_mm)


def figures(setup: Setup) -> CentrifugeFigures:
    """The page's numbers for ``setup``."""
    turning = 2 * math.pi * setup.rpm / 60
    rcf = turning**2 * setup.radius_cm / 100 / GRAVITY_M_S2
    pull = math.hypot(1.0, rcf)
    alone = pace_mm_s(setup.cells, pull)
    half = _half_path_mm(setup.haematocrit_pct)
    start = setup.haematocrit_pct / 100
    return CentrifugeFigures(
        rcf=rcf,
        pull=pull,
        tilt_deg=math.degrees(math.atan(rcf)),
        alone_um_s=1000 * alone,
        crowd_um_s=1000 * alone * (1 - start) ** CROWDING,
        plasma_mm=TUBE_MM * (1 - start),
        half_s=half / alone,
        rack_half_s=half / pace_mm_s(setup.cells, 1.0),
    )
