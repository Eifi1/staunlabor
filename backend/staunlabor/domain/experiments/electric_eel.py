"""A battery made of cells (the page ``electriceel``): how an electric eel makes several
hundred volts out of cells of 0.15 V, and why it stacks them as it does.

**One cell** (:data:`CELL_V`). At rest the two faces of an electrocyte cancel. When the nerve
fires, one face turns its voltage round, and "a potential difference of about 150 mV is
generated through the electrocyte" (Yamada, Kitazumi and Shirai,
Electrochemistry 92 (2024) 022017, doi:10.5796/electrochemistry.23-68136, open access).

**The stack** (:func:`figures`). ``n`` cells in a row, ``m`` rows side by side: the voltages of
a row add up, ``U0 = n·e``; so do its resistances, and the rows share the current,
``Ri = r·n/m``. The same paper puts "a voltage of 600 V or more" at "more than 4000
electrocytes in series"; its two artificial cells, measured singly, in series and in parallel,
follow both rules to 3 %.

**The circuit.** Measured on eels lifted out of the water, voltage against current is a straight
line (K. C. Catania, "Power Transfer to a Human during an Electric Eel's Shocking Leap",
Current Biology 27 (2017) 2887, open access): a battery with an inner resistance. A 40 cm eel had
198 V and 960 Ω, and the water round it about 400 Ω at 100 µS/cm. Leaping at a target, its
current runs from the head back to the water over its own wet skin (:attr:`Eel.return_ohm`) and,
beside that, through the target (:attr:`Eel.target_ohm`); the water stays in the circuit.

**The best stacking** (:func:`_best_cells`). With ``N = n·m`` cells the outside gets the most power
where ``Ri`` is the resistance outside: ``n = √(N·Ra/r)`` cells in a row, ``N·e²/(4·r)`` watts,
whatever the water. This is the maximum power theorem and one line of algebra.

**What is reckoned or assumed.** ``n`` is the measured voltage over 0.15 V: nobody counted those
eels' cells. 35 rows on each side are Wikipedia's ("Electric eel"); a fact sheet of the University
of Western Australia says about 70. ``r`` is what is left of the measured ``Ri``, so a wrong count
of rows moves ``r``, not the eel. The start's 9.45 Ω is that of Catania's reckoned larger eel
(500 V, 450 Ω), with its 5000 Ω and 1000 Ω. The water's resistance is taken as one over its
conductivity and as the 40 cm eel's for every fish.

**What it leaves out.** Every cell fires at the same moment and gives the same; the discharge is
its peak, not a pulse with a rise and a fall; no current leaks past the cells inside the fish; the
shape of the field in the water; how a cell's voltage sinks as current flows; the two smaller
organs; what a shock does to a body.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: What one cell gives as it fires, V.
CELL_V = 0.15
#: The water round a 40 cm eel, Ω, at this conductivity, µS/cm (Catania 2017).
WATER_OHM = 400.0
WATER_US_CM = 100.0
#: One high-voltage discharge lasts about two milliseconds.
PULSE_S = 0.002
#: The most cells in a row, and the most rows.
MOST = 10_000

CONTACTS = ("water", "leap", "arm")


@dataclass(frozen=True)
class Eel:
    #: n: cells in a row, one behind the other.
    cells: int = 4000
    #: m: rows side by side, on both sides of the fish.
    columns: int = 70
    #: r: one cell's own resistance, Ω.
    cell_ohm: float = 9.45
    #: κ: the water's conductivity, µS/cm.
    water_us_cm: float = 100.0
    #: Where the current goes: all "water", a "leap" out of it, or a leap at an "arm".
    contact: str = "water"
    #: Ro: from the head back to the water, along the lifted eel, Ω.
    return_ohm: float = 5000.0
    #: Rz: the target's, Ω.
    target_ohm: float = 1000.0

    def __post_init__(self) -> None:
        if not (isinstance(self.cells, int) and 1 <= self.cells <= MOST):
            raise ValueError("a row has 1 to 10 000 cells")
        if not (isinstance(self.columns, int) and 1 <= self.columns <= MOST):
            raise ValueError("there are 1 to 10 000 rows")
        if not (math.isfinite(self.cell_ohm) and 1 <= self.cell_ohm <= 1000):
            raise ValueError("a cell has 1 to 1000 Ω")
        if not (math.isfinite(self.water_us_cm) and 10 <= self.water_us_cm <= 60_000):
            raise ValueError("the water conducts 10 to 60 000 µS/cm")
        if self.contact not in CONTACTS:
            raise ValueError("the current goes through water, leap or arm")
        if not all(math.isfinite(o) and 100 <= o <= 100_000 for o in (self.return_ohm, self.target_ohm)):
            raise ValueError("the way back and the target have 100 to 100 000 Ω")


@dataclass(frozen=True)
class EelFigures:
    #: U0: head to tail with no current, V.
    open_v: float
    #: Ri: the whole stack's own resistance, Ω.
    inner_ohm: float
    #: The water's, and all that is outside the fish, Ω.
    water_ohm: float
    outer_ohm: float
    #: I: through the fish, A.
    current_a: float
    #: Head to tail while the current flows, V.
    eel_v: float
    #: Over the way back from the head to the water, V; naught in the water.
    contact_v: float
    #: Through the target, A, and what it takes, W.
    target_a: float
    target_w: float
    #: The power outside the fish and in its own cells, W.
    outside_w: float
    inside_w: float
    #: One discharge's energy, J, inside and outside.
    pulse_j: float
    #: The same cells stacked so that the outside gets the most: how many in a row, the rows they
    #: fill (a whole number, so a few cells more or fewer), and the power.
    best_cells: int
    best_columns: int
    best_w: float


def _beyond_ohm(e: Eel) -> float:
    """What the current meets between the head and the water: nothing, the way back along
    the lifted eel, or that way and the target side by side."""
    if e.contact == "water":
        return 0.0
    if e.contact == "leap":
        return e.return_ohm
    return e.return_ohm * e.target_ohm / (e.return_ohm + e.target_ohm)


def _outer_ohm(e: Eel) -> float:
    return WATER_OHM * WATER_US_CM / e.water_us_cm + _beyond_ohm(e)


def restacked_w(e: Eel, cells: float) -> float:
    """The power outside with all the fish's cells stacked anew, ``cells`` in a row."""
    if not (math.isfinite(cells) and 0 < cells <= MOST):
        raise ValueError("a row has up to 10 000 cells")
    total = e.cells * e.columns
    outer = _outer_ohm(e)
    current = cells * CELL_V / (e.cell_ohm * cells * cells / total + outer)
    return current * current * outer


def _best_cells(e: Eel) -> int:
    """``√(N·Ra/r)``: the row that makes the inner resistance the outer one, within the bounds
    of row and rows."""
    total = e.cells * e.columns
    wanted = math.sqrt(total * _outer_ohm(e) / e.cell_ohm)
    fewest, most = math.ceil(total / MOST), min(MOST, total)
    return max(fewest, min(most, math.floor(wanted + 0.5)))


def figures(e: Eel) -> EelFigures:
    """The page's numbers for ``e`` at the peak of its discharge."""
    open_v = e.cells * CELL_V
    inner = e.cell_ohm * e.cells / e.columns
    outer = _outer_ohm(e)
    current = open_v / (inner + outer)
    contact_v = current * _beyond_ohm(e)
    target = contact_v / e.target_ohm if e.contact == "arm" else 0.0
    row = _best_cells(e)
    return EelFigures(
        open_v=open_v,
        inner_ohm=inner,
        water_ohm=WATER_OHM * WATER_US_CM / e.water_us_cm,
        outer_ohm=outer,
        current_a=current,
        eel_v=current * outer,
        contact_v=contact_v,
        target_a=target,
        target_w=target * target * e.target_ohm,
        outside_w=current * current * outer,
        inside_w=current * current * inner,
        pulse_j=current * open_v * PULSE_S,
        best_cells=row,
        best_columns=max(1, min(MOST, math.floor(e.cells * e.columns / row + 0.5))),
        best_w=restacked_w(e, row),
    )
