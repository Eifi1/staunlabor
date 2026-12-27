"""Trapped electrons (the page ``flashmemory``): one memory cell of a flash chip, its electrons brought onto an insulated
island through a wall of silicon dioxide, left there without current, and taken off again.

**The cell.** The island (the floating gate) is a square of ``size_nm`` on a wall ``wall_nm`` thick; above it, behind a second
layer, lies the plate the voltage is put on. Two capacitors, then: the wall below and the layer above, both of silicon
dioxide's permittivity 3.9. The share of the plate's voltage that falls on the wall is ``top/(top + wall)``. ``n`` electrons
shift the voltage at which the cell's transistor switches by ``n·e/C_top`` (Spinelli, Compagnoni and Lacaita 2017, eq. 1), and by
themselves put ``n·e/(C_top + C_wall)`` on the wall.

**The tunnelling** (:func:`wait_s`). Fowler and Nordheim's current through a barrier made a triangle by the voltage,
``J = A·E²·exp(−B/E)``, with the barrier of 2.9 eV and the mass of 0.5 electron masses that Islamov et al. fitted to thermal
oxide (arXiv:1604.03353). Under 2.9 V the barrier is a trapezium: Schuegraf and Hu's two corrections, as Gehring's thesis has them
(eqs. 3.119 to 3.121). An electron's mean wait is ``e/(J·area)``, and a run is the sum of these waits, one electron after another.

**Chosen here, not from a source:** the layer above counts as 5.3 nm over the island's footprint (in a real cell it is thicker and
wraps the island's sides), which puts 0.6 of the voltage on a wall of 8 nm; and a full island shifts the switching voltage by 3 V.
The electrons that follow, 110 at 30 nm and 988 at 90 nm, are held to a patent's numbers by the checks.

**Left out:** the damage every writing does to the wall, through which real cells lose their charge far sooner than this model's;
warmth; the scatter, each electron leaving at its own chance moment; the steps in which a chip really writes; the neighbours; and
the newer cells (most 3D NAND) that hold their electrons in a layer of silicon nitride instead of on an island. The erased
island is taken as neutral. At the last few electrons, where the voltage goes to naught, Schuegraf and Hu's current does not, so
they leave a little too soon.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import accumulate
from typing import Literal

#: As, Js, kg, F/m.
CHARGE = 1.602176634e-19
PLANCK = 6.62607015e-34
ELECTRON_KG = 9.1093837e-31
VACUUM = 8.8541878e-12
#: Silicon dioxide: its permittivity, the barrier, eV, and the electron's mass in it, electron masses.
PERMITTIVITY = 3.9
BARRIER_EV = 2.9
MASS = 0.5
#: Chosen: the layer above the island over its footprint, nm, and the shift a full island makes, V.
TOP_NM = 5.3
WINDOW_V = 3.0
YEAR_S = 365.25 * 86400
#: The settings' ends: the wall, nm, the island's side, nm, the voltage, V, and the bits in a cell.
WALL_NM = (3.0, 10.0)
SIZE_NM = (20.0, 90.0)
VOLTS = (12.0, 20.0)
BITS = (1, 4)

Phase = Literal["write", "rest", "erase"]


@dataclass(frozen=True)
class Cell:
    wall_nm: float = 8.0
    size_nm: float = 30.0
    #: What is put on the plate to write, and the other way round to erase, V.
    volts: float = 16.0
    #: How many bits one cell holds: two to that power levels.
    bits: int = 2

    def __post_init__(self) -> None:
        if not (WALL_NM[0] <= self.wall_nm <= WALL_NM[1]):
            raise ValueError("the wall is 3 to 10 nm thick")
        if not (SIZE_NM[0] <= self.size_nm <= SIZE_NM[1]):
            raise ValueError("the island is 20 to 90 nm wide")
        if not (VOLTS[0] <= self.volts <= VOLTS[1]):
            raise ValueError("the voltage is 12 to 20 V")
        if self.bits not in range(BITS[0], BITS[1] + 1):
            raise ValueError("a cell holds 1 to 4 bits")


def _farad(cell: Cell, thick_nm: float) -> float:
    return PERMITTIVITY * VACUUM * cell.size_nm**2 / thick_nm * 1e-9


def _coupling(cell: Cell) -> float:
    """The share of the plate's voltage that falls on the wall."""
    return cell.wall_nm / (cell.wall_nm + TOP_NM)


def _full(cell: Cell) -> int:
    """How many electrons shift the switching voltage by the whole window."""
    return round(WINDOW_V * _farad(cell, TOP_NM) / CHARGE)


def wait_s(wall_nm: float, size_nm: float, volts: float) -> float:
    """How long it takes on average until one electron is through the wall, with so many volts on the wall, s."""
    if not (math.isfinite(volts) and volts > 0):
        raise ValueError("the voltage on the wall is above naught")
    field = volts / (wall_nm * 1e-9)
    left = math.sqrt(max(0.0, 1 - volts / BARRIER_EV))
    joule = BARRIER_EV * CHARGE
    before = CHARGE**3 / (8 * math.pi * PLANCK * joule * (1 - left) ** 2)
    steep = 8 * math.pi * math.sqrt(2 * MASS * ELECTRON_KG * joule**3) / (3 * PLANCK * CHARGE)
    current = before * field**2 * math.exp(-steep * (1 - left**3) / field)
    return CHARGE / (current * (size_nm * 1e-9) ** 2)


def _wall_v(cell: Cell, phase: Phase, held: int) -> float:
    """The voltage on the wall while ``held`` electrons sit on the island, in the direction they are to go, V."""
    own = held * CHARGE / (_farad(cell, TOP_NM) + _farad(cell, cell.wall_nm))
    if phase == "rest":
        return own
    put = _coupling(cell) * cell.volts
    return put - own if phase == "write" else put + own


def crossings(cell: Cell, phase: Phase, start: int) -> tuple[float, ...]:
    """When each electron is through, s from the phase's start: onto the island until it is full, or off it until it is empty."""
    if phase not in ("write", "rest", "erase"):
        raise ValueError("the cell is written, left at rest or erased")
    full = _full(cell)
    if not 0 <= start <= full:
        raise ValueError(f"the island holds 0 to {full} electrons")
    held = range(start, full) if phase == "write" else range(start, 0, -1)
    return tuple(accumulate(wait_s(cell.wall_nm, cell.size_nm, _wall_v(cell, phase, n)) for n in held))


@dataclass(frozen=True)
class FlashmemoryFigures:
    #: The electrons on a full island, and from one level to the next.
    electrons: int
    step_electrons: float
    #: What one electron shifts the switching voltage by, mV.
    shift_mv: float
    #: The voltage on the wall as writing begins, and at rest with a full island, V.
    write_v: float
    rest_v: float
    #: How long until the first electron is in, and until the first is out again at rest, s.
    in_s: float
    out_s: float
    #: How long writing and erasing take, s.
    write_s: float
    erase_s: float
    #: How many electrons ten years at rest leave.
    kept: int
    #: When the fullest level is read as the one below: more than half a step has gone, s.
    misread_s: float


def figures(cell: Cell) -> FlashmemoryFigures:
    full = _full(cell)
    step = full / (2**cell.bits - 1)
    write, rest = crossings(cell, "write", 0), crossings(cell, "rest", full)
    return FlashmemoryFigures(
        electrons=full,
        step_electrons=step,
        shift_mv=1000 * CHARGE / _farad(cell, TOP_NM),
        write_v=_wall_v(cell, "write", 0),
        rest_v=_wall_v(cell, "rest", full),
        in_s=write[0],
        out_s=rest[0],
        write_s=write[-1],
        erase_s=crossings(cell, "erase", full)[-1],
        kept=full - sum(1 for t in rest if t <= 10 * YEAR_S),
        misread_s=rest[math.floor(step / 2)],
    )
