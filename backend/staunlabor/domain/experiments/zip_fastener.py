"""The zip (the page ``zipper``): two rows of teeth that no pull across parts, and a slider that opens them with a finger, one tooth at a time.

**What is modelled.** Each row is a tape with teeth at the pitch ``P``. A tooth is ``t`` thick; on one face it has a knob of the height ``h``, on
the other a hollow that takes the next tooth's knob ("a rounded recess on one side and a corresponding projection on the opposite side", G.
Sundback, US patent 1,219,881, 1917). The knobs sit ``w`` in front of the tape's edge. Between two neighbours of one row stands one tooth of the
other, so in a straight row it has the play ``s = P − 2t``.

*Locked.* In a straight row neither neighbour has left first: on one side a tooth's own knob must come free, on the other the neighbour's, so it
needs the play ``2h`` and is held while ``2h > s``. To free all teeth at once the row would have to be longer by the share ``(2h − s)/P``.

*Opened* (:func:`opening_mm`). On a bend of the radius ``R`` the tape keeps its length, and the teeth stand on the outer side: at the knobs the
row is longer by the share ``w/R``, and the opening between two neighbours is ``P·(1 + w/R) − t``. A tooth with its knob, ``t + h``, gets through
when ``R ≤ P·w/(h − s)``; two neighbours then stand at the angle ``(h − s)/w`` to each other, so the pitch counts only through the play. One knob
is counted: beside the slider a tooth passes the neighbour on one side first and the one on the other side after it. Were both to be passed at
once, ``2h`` would stand for ``h``. The knob is always higher than the play (:data:`KNOB_MM`): a lower one would need no bend at the slider.
Derived; no source read has the formula.

*The slider* (:func:`figures`). Its walls stand at the angle ``α`` to the closed row. A pull ``S`` across on each tape presses the tapes on the
walls, and with friction ``μ = tan φ`` closing takes ``2·S·tan(α + φ)`` along the zip; let go, the pull drives the slider open with
``2·S·tan(α − φ)`` if the walls are steeper than the friction angle. Derived from the wedge (Wikipedia, "Wedge", "Inclined plane").

*Strength.* What a chain must hold across and how hard its slider may run at most are not worked out but looked up: the table of the US
government's purchase description A-A-55634 (1998), in pounds.

**From the sources:** ten teeth to an inch (Wikipedia, "Zipper": Sundbäck's "ten or eleven (around every 2.5 mm)"), taken as one row's pitch; the
two tables. **Ours, and said so on the page:** the tooth's thickness, knob and reach, the slider's bend and angle, the friction coefficient.

**Left out.** The teeth give (Wikipedia has them snap over one another like jaws), the tape stretches, the knob is round, the friction of tooth on
tooth, the third dimension; how much weaker a row is beside a missing tooth. The table's forces belong to no particular tooth of this model.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: From one tooth of a row to the next, mm: ten to an inch; a tooth's thickness, mm (ours).
PITCH_MM = 2.54
TOOTH_MM = 1.2
#: The teeth drawn, in each row; the one that can be missing, counted from the closed end over both rows.
ROW = 16
MISSING = 14
#: The zip whose teeth are to be freed all at once, mm.
WHOLE_MM = 200.0
#: The slider on the tape: metal on cloth (ours).
FRICTION = 0.2
#: One pound-force, N.
LBF_N = 4.4482216152605

SIZES = ("3", "5", "8", "10")
KINDS = ("brass", "coil")
MISSINGS = ("none", "one")
#: A-A-55634, Table V, in lbf by size (3-4, 5-7, 8, 10): the least a chain must hold across (A), the most its slider may take (F).
HOLDS_LBF = {"brass": (70.0, 130.0, 190.0, 225.0), "coil": (80.0, 175.0, 200.0, 250.0)}
RUNS_LBF = {"brass": (1.5, 2.5, 3.5, 4.5), "coil": (2.0, 2.0, 2.5, 3.5)}

BEND_MM = (5.0, 60.0)
KNOB_MM = (0.15, 1.0)
REACH_MM = (2.0, 5.0)
ANGLE_DEG = (10.0, 35.0)
SIDE_N = (0.0, 60.0)
CLOSED_MM = (0.0, 40.0)


@dataclass(frozen=True)
class Setup:
    """The radius the slider bends the tapes to, the knob's height and how far in front of the tape's edge it sits, all mm; the slider's angle,
    degrees; the pull across on each tape, N; how much is closed, mm; the size, what the teeth are of, and whether one is missing."""

    bend_mm: float = 8.0
    knob_mm: float = 0.5
    reach_mm: float = 3.0
    angle_deg: float = 25.0
    side_n: float = 20.0
    closed_mm: float = 20.0
    size: str = "5"
    kind: str = "brass"
    missing: str = "none"

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the bend, mm,", self.bend_mm, BEND_MM),
            ("the knob, mm,", self.knob_mm, KNOB_MM),
            ("the reach, mm,", self.reach_mm, REACH_MM),
            ("the angle, degrees,", self.angle_deg, ANGLE_DEG),
            ("the pull across, N,", self.side_n, SIDE_N),
            ("the closed part, mm,", self.closed_mm, CLOSED_MM),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")
        for name, word, words in (
            ("size", self.size, SIZES),
            ("kind", self.kind, KINDS),
            ("missing", self.missing, MISSINGS),
        ):
            if word not in words:
                raise ValueError(f"the {name} must be one of {', '.join(words)}")


@dataclass(frozen=True)
class ZipFigures:
    #: The opening between two neighbours of a row on the bend, at the knobs, and what a tooth with its knob needs, mm.
    opening_mm: float
    needed_mm: float
    #: Whether a tooth gets through; the widest bend that lets one through, mm.
    passes: bool
    widest_mm: float
    #: The angle between two neighbours on the bend, and the least that frees a tooth, degrees.
    tilt_deg: float
    needed_tilt_deg: float
    #: By how much a straight row of 20 cm would have to stretch to let all its teeth go at once, mm.
    whole_mm: float
    #: Knobs in their hollows, and as many as there are with the zip closed.
    hooks: int
    all_hooks: int
    #: What the chain must hold across, how hard its slider may run, N, and how many times the one the other is.
    holds_n: float
    runs_n: float
    times: float
    #: What closing takes against the pull across, and what this pull drives the slider open with, N.
    close_n: float
    drift_n: float


@dataclass(frozen=True)
class Place:
    """A point of a tape's edge: where it lies along the zip and outwards from the closed row's edge, mm, and how far the tape is turned there,
    degrees."""

    along_mm: float
    out_mm: float
    turn_deg: float


@dataclass(frozen=True)
class Tooth:
    """A tooth of the upper row (``row`` 0) or the lower one (1): its number from the closed end over both rows, and its place."""

    number: int
    row: int
    place: Place


def opening_mm(bend_mm: float, reach_mm: float) -> float:
    """``P·(1 + w/R) − t``: the opening between two neighbours of a row at their knobs."""
    return PITCH_MM * (1 + reach_mm / bend_mm) - TOOTH_MM


def _hooks(setup: Setup, closed_mm: float) -> int:
    """The pairs of facing teeth, one after the other, that are both closed and both there."""
    closed = [k for k in range(2 * ROW) if k * PITCH_MM / 2 <= closed_mm]
    gone = MISSING if setup.missing == "one" else -1
    return sum(1 for k in closed[1:] if gone not in (k, k - 1))


def figures(setup: Setup) -> ZipFigures:
    """The page's numbers."""
    play = PITCH_MM - 2 * TOOTH_MM
    lift = setup.knob_mm - play
    opening, needed = opening_mm(setup.bend_mm, setup.reach_mm), TOOTH_MM + setup.knob_mm
    size = SIZES.index(setup.size)
    holds, runs = HOLDS_LBF[setup.kind][size] * LBF_N, RUNS_LBF[setup.kind][size] * LBF_N
    slope, rub = math.radians(setup.angle_deg), math.atan(FRICTION)
    return ZipFigures(
        opening_mm=opening,
        needed_mm=needed,
        passes=opening >= needed,
        widest_mm=PITCH_MM * setup.reach_mm / lift,
        tilt_deg=math.degrees(PITCH_MM / setup.bend_mm),
        needed_tilt_deg=math.degrees(lift / setup.reach_mm),
        whole_mm=WHOLE_MM * (2 * setup.knob_mm - play) / PITCH_MM,
        hooks=_hooks(setup, setup.closed_mm),
        all_hooks=_hooks(setup, ROW * PITCH_MM),
        holds_n=holds,
        runs_n=runs,
        times=holds / runs,
        close_n=2 * setup.side_n * math.tan(slope + rub),
        drift_n=2 * setup.side_n * max(0.0, math.tan(slope - rub)),
    )


def place(setup: Setup, tape_mm: float) -> Place:
    """The point ``tape_mm`` along a tape: on the straight closed row, on the slider's bend, or where the tape runs on straight behind it."""
    slope = math.radians(setup.angle_deg)
    way = tape_mm - setup.closed_mm
    turn = min(slope, max(0.0, way) / setup.bend_mm)
    on = max(0.0, way - setup.bend_mm * slope)
    return Place(
        along_mm=setup.closed_mm + min(0.0, way) + setup.bend_mm * math.sin(turn) + on * math.cos(slope),
        out_mm=setup.bend_mm * (1 - math.cos(turn)) + on * math.sin(slope),
        turn_deg=math.degrees(turn),
    )


def teeth(setup: Setup) -> list[Tooth]:
    """Every tooth that is there, the two rows by turns."""
    gone = MISSING if setup.missing == "one" else -1
    return [Tooth(number=k, row=k % 2, place=place(setup, k * PITCH_MM / 2)) for k in range(2 * ROW) if k != gone]
