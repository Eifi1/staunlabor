"""Feeling out atoms (the page ``stm``): a needle glides over a copper surface without touching it, and the current
that crosses the gap tells how high the surface is under it.

**The current** (:func:`current_na`). Between two metals that do not touch, electrons lack the work function's few
electronvolts, the wall ``φ``; their wave falls off in the gap as ``e^(−κd)``, ``κ = √(2mφ)/ħ``, and the share that
crosses as ``e^(−2κd)`` (Wikipedia, "Scanning tunneling microscope"). How much current that is follows from Landauer's
formula, ``I = (2e²/h)·V·T``, with one channel and ``T = e^(−2κd)``, **the page's own estimate**: the factor before the
exponential is left at 1, so the gap itself is good to about a tenth of a nanometre; how the current *changes* with the
gap does not hang on it. ``V`` = 0.5 V. With a wall of 5 eV (copper's work function is 4.53 to 5.10 eV: Wikipedia,
"Work function") the current falls 9.9 times for each tenth of a nanometre.

**The surface** (:func:`height_nm`). Copper's densest face, (111): atoms ``a/√2`` = 0.256 nm apart in a triangular
pattern, layers ``a/√3`` = 0.209 nm high. What the needle feels of the atoms is not balls but a gentle swell, the lowest
three waves of the pattern, 0.03 nm from hollow to atom, as measured on average on Cu, Ag and Au by an instrument
that kept its current steady (OSTI 6182356, in air). The simplest theory, a round needle over the metal's own
electrons (Tersoff and Hamann), has less than a picometre here (Wikipedia), so the swell is taken from the measurement. Really the swell grows as the needle comes closer; here it is the same
everywhere. On the right lies one more layer, its atoms over the hollows of the lower one, its edge along a row. One
atom of the lower layer is missing; how deep the needle feels that, 0.1 nm, and how rounded the edge is are **assumed**.

**The two ways** (:func:`trace`). At constant height the needle keeps its height and the current is written down. At
constant current the control takes the logarithm of the current, which is a straight line in the gap, compares it with
the set value and corrects the needle's height by a share ``g`` of the error, once for each point of the picture:
``z' = z + g·ln(I/I₀)/(2κ)``. Of a difference in height ``(1 − g)ⁿ`` is left after ``n`` corrections: smaller than 1 it
creeps, between 1 and 2 it overshoots and settles, above 2 it swings up until the needle hits. That law is derived;
that too much gain makes a microscope's loop unstable and the tip crash is Alemansour and Moheimani's (arXiv:2310.18833).
Each line starts with the needle
0.1 nm too high (assumed), as if it had just landed, so that the settling is seen.

**What it leaves out.** The needle's own shape (it is one atom at the end); the voltage's effect on the wall and on
which electrons take part, so that a real picture shows where electrons are to be had as much as where atoms are; the image
charge, which lowers the wall (4.4 eV was measured on Cu(111), arXiv:1505.05127); heat, drift, shaking and noise; the
control's own delays and the scanner's resonances, which in a real instrument bring the swinging at another gain than 2;
and what happens at a touch, where the formula ends: the current given there means contact, no more.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The electron's mass and charge, ħ and h (CODATA 2022).
ELECTRON_KG = 9.1093837139e-31
CHARGE_C = 1.602176634e-19
PLANCK_J_S = 6.62607015e-34
#: The voltage between needle and copper: "a fraction of 1 V".
BIAS_V = 0.5

#: Copper's cube edge; from it the atoms' spacing on the densest face, and a layer's height.
CELL_NM = 0.3615
SPACING_NM = CELL_NM / math.sqrt(2)
LAYER_NM = CELL_NM / math.sqrt(3)
#: The swell from hollow to atom, as measured on average.
SWELL_NM = 0.03
#: Where the upper layer's edge crosses the first line, and how rounded it is (assumed).
EDGE_NM = 1.55
ROUND_NM = 0.05
#: The missing atom, counted in steps along the two rows, how deep it is felt and how wide (assumed).
HOLE = (2, 4)
HOLE_NM = 0.1
HOLE_WIDE_NM = 0.09
#: How much too high the needle comes to each line's start (assumed).
LANDING_NM = 0.1

#: The picture: points in a line, lines, and points to the nanometre.
COLUMNS = 96
LINES = 72
PER_NM = 30
#: What is left of a difference in height once it counts as corrected.
TENTH = 0.1

#: The sliders' bounds: the wall, eV; the set current, nA; the share corrected.
WALL_EV = (4.0, 6.0)
SET_NA = (0.01, 5.0)
GAIN = (0.05, 2.2)
MODES = ("current", "height")


@dataclass(frozen=True)
class Setup:
    #: What is kept steady: the current, the needle following, or the height.
    mode: str = "current"
    #: I₀: the current the control keeps; at constant height, the current over an atom of the lower layer.
    set_na: float = 1.0
    #: φ: the wall between needle and copper.
    wall_ev: float = 5.0
    #: g: the share of the error corrected at each point.
    gain: float = 0.5
    #: Where the needle is: the line and the point in it, from 0.
    line: int = 27
    column: int = 48

    def __post_init__(self) -> None:
        if self.mode not in MODES:
            raise ValueError("the needle keeps the current or its height steady")
        if not (math.isfinite(self.set_na) and SET_NA[0] <= self.set_na <= SET_NA[1]):
            raise ValueError("the set current is 0.01 to 5 nA")
        if not (math.isfinite(self.wall_ev) and WALL_EV[0] <= self.wall_ev <= WALL_EV[1]):
            raise ValueError("the wall is 4 to 6 eV")
        if not (math.isfinite(self.gain) and GAIN[0] <= self.gain <= GAIN[1]):
            raise ValueError("the control corrects 0.05 to 2.2 of the error")
        if self.line not in range(LINES) or self.column not in range(COLUMNS):
            raise ValueError("the needle is on the picture")


def kappa_per_nm(wall_ev: float) -> float:
    """``κ = √(2mφ)/ħ``: how fast the electrons' wave falls off in the gap."""
    return math.sqrt(2 * ELECTRON_KG * wall_ev * CHARGE_C) * 2 * math.pi / PLANCK_J_S * 1e-9


def current_na(gap_nm: float, wall_ev: float) -> float:
    """``I = (2e²/h)·V·e^(−2κd)``."""
    contact_na = 2 * CHARGE_C**2 / PLANCK_J_S * BIAS_V * 1e9
    return contact_na * math.exp(-2 * kappa_per_nm(wall_ev) * gap_nm)


def set_gap_nm(setup: Setup) -> float:
    """``d₀``: the gap at which the set current flows."""
    return math.log(current_na(0.0, setup.wall_ev) / setup.set_na) / (2 * kappa_per_nm(setup.wall_ev))


def _swell(x_nm: float, y_nm: float) -> float:
    """The pattern's three lowest waves, 0 over a hollow and ``SWELL_NM`` over an atom."""
    a = 2 * math.pi * x_nm / SPACING_NM
    b = 2 * math.pi * y_nm / (SPACING_NM * math.sqrt(3))
    return SWELL_NM * (math.cos(a - b) + math.cos(2 * b) + math.cos(a + b) + 1.5) / 4.5


def height_nm(x_nm: float, y_nm: float) -> float:
    """The surface as the needle feels it, from the lower layer's hollows up."""
    row, column = HOLE[1], HOLE[0]
    away_x = x_nm - (column + row / 2) * SPACING_NM
    away_y = y_nm - row * SPACING_NM * math.sqrt(3) / 2
    hole = HOLE_NM * math.exp(-(away_x**2 + away_y**2) / (2 * HOLE_WIDE_NM**2))
    lower = _swell(x_nm, y_nm) - hole
    # The upper layer's atoms stand over hollows of the lower one.
    upper = LAYER_NM + _swell(x_nm - SPACING_NM / 2, y_nm - SPACING_NM / (2 * math.sqrt(3)))
    across = (x_nm - EDGE_NM) * math.sqrt(3) / 2 - y_nm / 2
    share = 1 / (1 + math.exp(-across / ROUND_NM))
    return lower + (upper - lower) * share


@dataclass(frozen=True)
class Trace:
    """One line of the picture, point by point."""

    #: The surface, the needle's end and the current.
    surface_nm: list[float]
    needle_nm: list[float]
    current_na: list[float]
    #: How many points the needle hit the surface at.
    touches: int


def trace(setup: Setup, line: int) -> Trace:
    """The needle along ``line``, by the setup's way."""
    gap = set_gap_nm(setup)
    double = 2 * kappa_per_nm(setup.wall_ev)
    surface = [height_nm(k / PER_NM, line / PER_NM) for k in range(COLUMNS)]
    steady = setup.mode == "height"
    needle = gap + (SWELL_NM if steady else surface[0] + LANDING_NM)
    heights: list[float] = []
    currents: list[float] = []
    touches = 0
    for ground in surface:
        if needle <= ground:
            needle = ground
            touches += 1
        current = current_na(needle - ground, setup.wall_ev)
        heights.append(needle)
        currents.append(current)
        if not steady:
            needle += setup.gain * math.log(current / setup.set_na) / double
    return Trace(surface, heights, currents, touches)


def settle_steps(gain: float) -> int | None:
    """After how many corrections a tenth or less of a difference is left, ``|1 − g|ⁿ ≤ 1/10``; ``None`` where it never
    settles."""
    left = abs(1 - gain)
    if left >= 1:
        return None
    steps, rest = 1, left
    # A hair over a tenth is a tenth: 1 − 0.9 is none in floats.
    while rest > TENTH + 1e-12:
        steps += 1
        rest *= left
    return steps


@dataclass(frozen=True)
class StmFigures:
    #: κ, and by how much a gap a tenth of a nanometre wider divides the current.
    kappa_per_nm: float
    tenfold: float
    #: d₀; and here: the gap, the current, whether the needle hits.
    set_gap_nm: float
    gap_nm: float
    current_na: float
    contact: bool
    #: How many times the current over an atom is that over a hollow, and over the upper layer that over the lower, both
    #: at one height.
    atom_times: float
    layer_times: float
    #: The corrections until a tenth is left.
    settle: int | None
    #: On this line: how far the needle is off its set gap on average, ``None`` where it keeps its height; and the
    #: points it hits at.
    off_nm: float | None
    touches: int


def figures(setup: Setup) -> StmFigures:
    """The page's numbers."""
    kappa = kappa_per_nm(setup.wall_ev)
    gap = set_gap_nm(setup)
    along = trace(setup, setup.line)
    gaps = [z - s for z, s in zip(along.needle_nm, along.surface_nm, strict=True)]
    here = gaps[setup.column]
    return StmFigures(
        kappa_per_nm=kappa,
        tenfold=math.exp(2 * kappa * 0.1),
        set_gap_nm=gap,
        gap_nm=here,
        current_na=along.current_na[setup.column],
        contact=here <= 0,
        atom_times=math.exp(2 * kappa * SWELL_NM),
        layer_times=math.exp(2 * kappa * LAYER_NM),
        settle=settle_steps(setup.gain),
        off_nm=sum(abs(d - gap) for d in gaps) / COLUMNS if setup.mode == "current" else None,
        touches=along.touches,
    )
