"""Folded, and open in one pull (the page ``origami``): a map whose cross creases stand at a slant, so that all its creases move at
once, against the common map with right-angled creases, which opens one way after the other.

**The fold.** Straight creases run along the sheet and part it into ``strips``; zigzag creases run across and part it into
``columns``. Every panel is a parallelogram whose sides ``a`` (along) and ``b`` (across) meet at the ``slant``. The panels stay flat
and the creases are hinges (rigid origami). Z. Y. Wei and others, *Geometric Mechanics of Periodic Pleated Origami* (arXiv:1211.6396,
equations 1 to 3), give the folded cell by one angle: with ``theta`` the angle between the panels at a straight crease and ``beta`` at
a zigzag one, ``xi = sin(slant) sin(theta/2)``, ``zeta = cos(slant)/sqrt(1 - xi**2)``, and the cell is ``2 a zeta`` long, ``2 b xi``
wide and ``a zeta tan(slant) cos(theta/2)`` high. At right angles that is naught over naught where the sheet lies open, so here the
same lengths are written with both angles, which is derived: ``tan(beta/2) = cos(slant) tan(theta/2)``, ``xi`` as above,
``zeta**2 = cos(slant)**2 + sin(slant)**2 sin(beta/2)**2`` and the height ``a sin(slant) cos(beta/2)``.

**The pull.** One number for the whole motion, the page's own measure: the mean of the two angles, as a share of a flat crease. From
it both angles follow in closed form (:func:`_halves`), at right angles too, where first the strips open and then the columns.

**The packet.** Wholly closed, the columns lie ``a cos(slant)`` further along each: the packet is ``b`` and the sheet's length times
``cos(slant)`` long, however finely the sheet is folded. The sheet is an A3 page.

**Left out**: the thickness in the motion (panels lie in each other's place; the stack's height counts them all), bending, the force
and the springiness of the creases, the wholly flat sheet's other ways to fold, and the straight-edged margin of a real map: the
sheet's short sides are cut along the zigzag. At right angles all strips are opened together, though each crease could go alone.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: An A3 page, mm: along the straight creases and across them.
LENGTH_MM = 420.0
WIDTH_MM = 297.0

#: The page's sliders: per cent, degrees, panels, and a sheet's thickness in mm.
PULL_PCT = (0.0, 100.0)
SLANT_DEG = (45.0, 90.0)
PANELS = (2, 15)
SHEET_MM = (0.01, 1.0)


@dataclass(frozen=True)
class Fold:
    """How far the sheet is pulled open, per cent; the creases' slant, degrees; panels along and across; the sheet's thickness, mm."""

    pull_pct: float = 50.0
    slant_deg: float = 84.0
    columns: int = 7
    strips: int = 5
    sheet_mm: float = 0.1

    def __post_init__(self) -> None:
        if not PULL_PCT[0] <= self.pull_pct <= PULL_PCT[1]:
            raise ValueError("the sheet is pulled open by 0 to 100 per cent")
        if not SLANT_DEG[0] <= self.slant_deg <= SLANT_DEG[1]:
            raise ValueError("the creases meet at 45 to 90 degrees")
        for panels in (self.columns, self.strips):
            if panels != int(panels) or not PANELS[0] <= panels <= PANELS[1]:
                raise ValueError("the sheet is parted into 2 to 15 whole panels each way")
        if not SHEET_MM[0] <= self.sheet_mm <= SHEET_MM[1]:
            raise ValueError("the sheet is 0.01 to 1 mm thick")


@dataclass(frozen=True)
class OrigamiFigures:
    """What the page reads off: the panels' sides and the angles at the two kinds of crease; one panel's reach along, across and up,
    and how far a zigzag crease runs along; the folded sheet's outer size; each way's share of its open length; how much wider the
    sheet gets with each per cent of length (none where that has no value); the closed packet and what it saves."""

    along_mm: float
    across_mm: float
    strip_deg: float
    column_deg: float
    reach_mm: float
    step_mm: float
    rise_mm: float
    shift_mm: float
    length_mm: float
    width_mm: float
    length_share: float
    width_share: float
    widening: float | None
    packet_mm: float
    packet_high_mm: float
    slip_mm: float
    smaller: float
    layers: int
    stack_mm: float


def _halves(pull_pct: float, slant_deg: float) -> tuple[float, float]:
    """Half the angle at a straight and at a zigzag crease, radians. With ``k = tan(beta/2)/tan(theta/2)`` the sines of the halves'
    difference and sum are as ``1 - k`` to ``1 + k``; the sum is the pull."""
    both = math.pi * pull_pct / 100
    k = math.cos(math.radians(slant_deg)) if slant_deg < SLANT_DEG[1] else 0.0
    if k == 0.0:
        # One way after the other, exactly.
        return min(both, math.pi / 2), max(0.0, both - math.pi / 2)
    apart = math.asin((1 - k) / (1 + k) * math.sin(both))
    return (both + apart) / 2, (both - apart) / 2


def figures(fold: Fold) -> OrigamiFigures:
    """Everything the page shows of one fold."""
    slant = math.radians(fold.slant_deg)
    right = fold.slant_deg == SLANT_DEG[1]
    cos, sin = (0.0, 1.0) if right else (math.cos(slant), math.sin(slant))
    strip, column = _halves(fold.pull_pct, fold.slant_deg)
    along = LENGTH_MM / fold.columns
    across = WIDTH_MM / fold.strips / sin
    xi = sin * math.sin(strip)
    zeta = math.hypot(cos, sin * math.sin(column))
    shift = across * math.hypot(cos, sin * math.cos(strip))
    slip = LENGTH_MM * cos
    packet = slip + across
    layers = fold.columns * fold.strips
    return OrigamiFigures(
        along_mm=along,
        across_mm=across,
        strip_deg=math.degrees(2 * strip),
        column_deg=math.degrees(2 * column),
        reach_mm=along * zeta,
        step_mm=across * xi,
        rise_mm=along * sin * math.cos(column),
        shift_mm=shift,
        length_mm=LENGTH_MM * zeta + shift,
        width_mm=fold.strips * across * xi,
        length_share=zeta,
        width_share=math.sin(strip),
        widening=None if right or fold.pull_pct == 0 else 1 / xi**2 - 1,
        packet_mm=packet,
        packet_high_mm=along * sin,
        slip_mm=slip,
        smaller=LENGTH_MM * WIDTH_MM / (packet * along * sin),
        layers=layers,
        stack_mm=layers * fold.sheet_mm,
    )
