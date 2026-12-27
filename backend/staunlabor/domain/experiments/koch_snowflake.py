"""The island with an endless shore (the page ``kochisland``): every step sets a bump on every straight piece of the shore, and the
shore grows by the same factor each time while the island stays in its place.

**One step** keeps the first and the last ``1/k`` of a straight piece and sets over the gap between them two more pieces of the same
length as a tent, each leaning by ``bend``. So ``k = 2 + 2 cos(bend)``: 3 at Koch's 60° (Wikipedia, "Koch
snowflake", has the same with the tent's angle at the top, ``k = 2 + 2 sin(a/2)``). From an equilateral triangle of side ``s``:

* after ``n`` steps there are ``3 · 4^n`` pieces of ``s/k^n``: a shore of ``3 s (4/k)^n``, at 60° a third more each time;
* a step adds to each piece of length ``l`` a tent of area ``l² sin(bend) cos(bend)/k²``. The new area shrinks by ``4/k²`` a step, so
  its sum ends: at 60° at 8/5 of the triangle;
* each of the shore's three sides is in the end ``4`` copies of itself, each ``k`` times smaller: its dimension, and the shore's, is ``ln 4/ln k``;
* no bump leaves the circle through the triangle's corners, as long as the tents lean 60° or less; steeper ones reach a little further.

**The plant** (:func:`plant`) is drawn by a rule of the same kind, Lindenmayer's: letters are replaced by words again and again, and the
word is drawn letter by letter. Rule and angle are Wikipedia's "fractal plant" ("L-system", example 7).

The triangle's side is 20 mm, the page's choice: it fits on a stamp. The size of an atom is Wikipedia's ("Atom"): ten carbon atoms
span a nanometre. Left out: bumps to the inside, random ones, other first figures. The real shore is the page ``coastline``.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass
from itertools import pairwise

Point = tuple[float, float]
Stroke = tuple[float, float, float, float]

STEPS = (0, 80)
BEND_DEG = (0.0, 75.0)
ZOOM = (0, 20)
#: The triangle's side, mm.
SIDE_MM = 20.0
#: A carbon atom's width, mm.
ATOM_MM = 1e-7
#: The plant's rules and by how much its branches turn, degrees.
PLANT_RULES = {"X": "F+[[X]-X]-F[-FX]+X", "F": "FF"}
PLANT_DEG = 25.0


@dataclass(frozen=True)
class Setup:
    """How often bumps were set on, how steeply a bump rises, degrees, and how often the lens has enlarged the topmost tip, each time
    by as much as a step makes the pieces smaller."""

    steps: int = 0
    bend_deg: float = 60.0
    zoom: int = 1

    def __post_init__(self) -> None:
        if self.steps not in range(STEPS[0], STEPS[1] + 1):
            raise ValueError("0 to 80 steps are done")
        if not BEND_DEG[0] <= self.bend_deg <= BEND_DEG[1]:
            raise ValueError("a bump rises by 0 to 75 degrees")
        if self.zoom not in range(ZOOM[0], ZOOM[1] + 1):
            raise ValueError("the lens enlarges 0 to 20 times")


@dataclass(frozen=True)
class Figures:
    #: So many times smaller are a step's new pieces, and so many of them there are.
    shrink: float
    pieces: float
    piece_mm: float
    edge_mm: float
    #: What a step adds to the shore, per cent.
    growth_pct: float
    area_mm2: float
    #: The area after steps without end.
    area_limit_mm2: float
    #: Across the smallest circle about the triangle's middle that holds every step.
    room_mm: float
    dimension: float
    #: How wide the lens's cut is.
    lens_mm: float
    #: The first step whose pieces are no longer than an atom is wide, and the shore's length then.
    atom_step: int
    atom_edge_mm: float


def _shrink(bend_deg: float) -> float:
    return 2 + 2 * math.cos(math.radians(bend_deg))


def figures(setup: Setup) -> Figures:
    k = _shrink(setup.bend_deg)
    bend = math.radians(setup.bend_deg)

    def edge(steps: int) -> float:
        return 3 * SIDE_MM * (4 / k) ** steps

    triangle = math.sqrt(3) / 4 * SIDE_MM**2
    first = 3 * SIDE_MM**2 * math.sin(bend) * math.cos(bend) / k**2
    left = 4 / k**2
    atom_step = 0
    while SIDE_MM / k**atom_step > ATOM_MM:
        atom_step += 1
    middle = SIDE_MM / (2 * math.sqrt(3))
    return Figures(
        shrink=k,
        pieces=3 * 4.0**setup.steps,
        piece_mm=SIDE_MM / k**setup.steps,
        edge_mm=edge(setup.steps),
        growth_pct=100 * (4 / k - 1),
        area_mm2=triangle + first * (1 - left**setup.steps) / (1 - left),
        area_limit_mm2=triangle + first / (1 - left),
        room_mm=2 * max(2 * middle, middle + SIDE_MM / 2 * math.tan(bend / 2)),
        dimension=math.log(4) / math.log(k),
        lens_mm=SIDE_MM / k**setup.zoom,
        atom_step=atom_step,
        atom_edge_mm=edge(atom_step),
    )


def side(steps: int, bend_deg: float, grown: float) -> tuple[Point, ...]:
    """One side of the triangle, from (0, 0) to (1, 0), after so many steps, its bumps upwards; of the last step's only the share
    ``grown`` of their height stands."""
    k = _shrink(bend_deg)
    high = math.sin(math.radians(bend_deg)) / k
    points = [0j, 1 + 0j]
    for step in range(1, steps + 1):
        tip = complex(0.5, high * (grown if step == steps else 1))
        bent = [points[0]]
        for a, b in pairwise(points):
            bent += [a + (b - a) / k, a + (b - a) * tip, b - (b - a) / k, b]
        points = bent
    return tuple((p.real, p.imag) for p in points)


def plant(rounds: int) -> tuple[Stroke, ...]:
    """The plant's strokes, each 1 long, from its foot at (0, 0): from where to where. ``F`` draws, ``+`` turns left and ``-`` right,
    ``[`` keeps the place and ``]`` goes back to it."""
    word = "-X"
    for _ in range(rounds):
        word = "".join(PLANT_RULES.get(letter, letter) for letter in word)
    at, way = 0j, 1j
    turn = cmath.exp(1j * math.radians(PLANT_DEG))
    kept: list[tuple[complex, complex]] = []
    strokes = []
    for letter in word:
        if letter == "F":
            strokes.append((at.real, at.imag, (at + way).real, (at + way).imag))
            at += way
        elif letter == "+":
            way *= turn
        elif letter == "-":
            way /= turn
        elif letter == "[":
            kept.append((at, way))
        elif letter == "]":
            at, way = kept.pop()
    return tuple(strokes)
