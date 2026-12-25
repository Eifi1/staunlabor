"""The hat that never repeats (the page ``hattile``): one single shape covers the
floor, and no shift lays the pattern onto itself.

The exhibit is a floor of "hats", the thirteen-cornered tile David Smith found
in November 2022, and a copy of that floor on foil. The floor grows round its
first hats step by step; the foil slides over it, and the page counts how many
of its hats fall exactly on hats.

**The sources.** D. Smith, J. S. Myers, C. S. Kaplan and C. Goodman-Strauss,
"An aperiodic monotile", *Combinatorial Theory* 4 (1), 2024 (arXiv:2303.10798,
read as its TeX source), and by the same four "A chiral aperiodic monotile",
*Combinatorial Theory* 4 (2), 2024 (arXiv:2305.17743). The proof that no floor
of hats repeats is theirs; nothing here proves it.

**The tile.** A hat is eight kites (60°, 90°, 120°, 90°) of the grid that cuts
every regular hexagon into six; its sides are 1, 2 and √3 long. Every corner of
the grid is ``x + y·ζ`` with whole ``x`` and ``y``, ``ζ = e^(iπ/3)``, so a hat's
place is five whole numbers and nothing is rounded: turned by a multiple of 60°,
mirrored or not, and moved by ``(x, y)``. A point is turned by
``(x, y) → (−y, x + y)`` and mirrored by ``(x, y) → (x + y, −y)``.

**The growth** (:func:`patch`). The paper's four clusters, H (four hats, one of
them mirrored), T (one), P (two) and F (two), join into larger H, T, P and F:
an H of three H, a T, three P and three F, a T of an H, a P of two F, two H and a
P, an F of three F, two H and a P. The larger clusters are not scaled copies, so
where the parts lie changes with every step. :data:`PLACES` lists it for four
steps, each part relative to the first; it was worked out from the paper's
construction (its §2; the order of the parts as in Kaplan's program *hatviz*,
BSD 3-Clause, Copyright (c) 2023 Craig S. Kaplan) in exact fractions, and the
unit test holds what it must give: no kite covered twice, no hole, the counts.
A step lays new hats round the old ones, which stay where they are.

**The numbers.** The floor has 4, 25, 169, 1156, 7921 hats (the squares of 2, 5,
13, 34, 89, every other Fibonacci number), and of them 1, 3, 22, 147, 1009
mirrored: a step makes the floor nearly ``φ⁴ = (7 + 3√5)/2 = 6.854`` times
larger, ``φ`` the golden ratio. The paper's second set of
rules (its §2, clusters H₇ and H₈) gives the share: a pair of a mirrored hat and
a neighbour becomes a pair and five hats, a single hat a pair and six hats; so
plain hats per mirrored one tend to ``φ⁴`` as well (derived). ``φ⁴`` is no
fraction of whole numbers, and a floor built of equal cells would have one.

**The shift** (:func:`fit`). A copy moved without turning can only match if the
move takes the kite grid to itself: whole numbers of columns, 3 apart, and of
rows, 2√3 apart, odd columns half a row higher. Of the copy's hats those are
counted that lie wholly on the floor below, and of them those that fall on a hat
of the same turn and hand.

**What it leaves out.** The proof. Laying by hand, with its dead ends. Copies
that are turned as well. The floor beyond the patch: what is counted here holds
for these hats, and no count on a patch can show that a floor never repeats.
The hat's relatives (the turtle, the spectre) are only told of.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import cache

#: A corner of the grid, ``x + y·ζ``, ``ζ = e^(iπ/3)``; the length 1 is the hat's short side.
Point = tuple[int, int]
#: Where a hat lies: turns by 60°, mirrored (1) or not (0) before that, and moved by ``x`` and ``y``.
Place = tuple[int, int, int, int]

#: The hat's thirteen corners, in order round it.
OUTLINE: tuple[Point, ...] = (
    (0, 0),
    (-1, -1),
    (0, -2),
    (2, -2),
    (2, -1),
    (4, -2),
    (5, -1),
    (4, 0),
    (3, 0),
    (2, 2),
    (0, 3),
    (0, 2),
    (-1, 2),
)
#: One grid point inside each of the hat's eight kites, and in no other kite.
KITES: tuple[Point, ...] = ((0, -1), (0, 1), (1, -1), (1, 0), (1, 2), (2, 1), (3, -1), (4, -1))

#: The hats of the four clusters the growth starts from.
CLUSTERS: dict[str, tuple[Place, ...]] = {
    "H": ((0, 0, 0, 0), (0, 0, -6, 6), (4, 0, -4, 2), (4, 1, -2, 4)),
    "T": ((0, 0, 0, 0),),
    "P": ((0, 0, 0, 0), (5, 0, -4, 2)),
    "F": ((0, 0, 0, 0), (5, 0, -4, 2)),
}
#: What each cluster is joined of at every step, the first part the one the others are placed by.
PARTS: dict[str, str] = {"H": "HHHTPFPFPF", "T": "H", "P": "FHPHF", "F": "FHPHFF"}
#: Where the parts lie, step by step: turns by 60°, ``x`` and ``y``.
PLACES: tuple[dict[str, tuple[tuple[int, int, int], ...]], ...] = (
    {
        "H": (
            (0, 0, 0),
            (0, -8, 10),
            (4, -14, 4),
            (5, -10, 8),
            (0, -8, -2),
            (0, 2, -4),
            (2, 0, 6),
            (2, -8, 16),
            (1, -16, 14),
            (4, -18, 6),
        ),
        "T": ((0, 0, 0),),
        "P": ((0, 0, 0), (0, -2, 4), (2, -2, 10), (1, 2, 14), (3, -4, 20)),
        "F": ((0, 0, 0), (0, -2, 4), (2, -2, 10), (1, 2, 14), (1, 6, 12), (3, -4, 20)),
    },
    {
        "H": (
            (0, 0, 0),
            (0, -18, 24),
            (4, -38, 10),
            (5, -22, 14),
            (5, -30, -6),
            (5, -6, -12),
            (1, 8, 8),
            (1, -10, 32),
            (0, -40, 26),
            (3, -50, 28),
        ),
        "T": ((0, 0, 0),),
        "P": ((0, 0, 0), (1, -12, 18), (2, -20, 34), (2, -40, 56), (3, -56, 64)),
        "F": ((0, 0, 0), (1, -12, 18), (2, -20, 34), (2, -40, 56), (1, -22, 50), (3, -56, 64)),
    },
    {
        "H": (
            (0, 0, 0),
            (0, -46, 62),
            (4, -100, 26),
            (5, -56, 34),
            (4, -90, -6),
            (4, -28, -22),
            (0, 22, 10),
            (0, -24, 72),
            (5, -114, 66),
            (2, -122, 76),
        ),
        "T": ((0, 0, 0),),
        "P": ((0, 0, 0), (2, -50, 28), (2, -82, 50), (3, -150, 54), (3, -172, 44)),
        "F": ((0, 0, 0), (2, -50, 28), (2, -82, 50), (3, -150, 54), (1, -122, 76), (3, -172, 44)),
    },
    {
        "H": (
            (0, 0, 0),
            (0, -120, 162),
            (4, -262, 68),
            (5, -146, 88),
            (3, -238, -4),
            (3, -76, -46),
            (5, 48, 24),
            (5, -72, 186),
            (4, -310, 182),
            (1, -308, 190),
        ),
        "T": ((0, 0, 0),),
        "P": ((0, 0, 0), (3, -76, -46), (2, -124, -70), (4, -144, -240), (3, -120, -312)),
        "F": ((0, 0, 0), (3, -76, -46), (2, -124, -70), (4, -144, -240), (1, -190, -118), (3, -120, -312)),
    },
)
#: The most steps: 7921 hats.
MOST_STEPS = len(PLACES)
#: The copy's farthest moves either way: columns, 3 apart, and rows, 2√3 apart, in the hat's short sides.
MOST_COLUMNS = 40
MOST_ROWS = 40


def _whole(name: str, value: int, lowest: int, highest: int) -> None:
    if isinstance(value, bool) or not isinstance(value, int) or not lowest <= value <= highest:
        raise ValueError(f"the {name} are a whole number from {lowest} to {highest}")


def _turned(p: Point, turns: int) -> Point:
    x, y = p
    for _ in range(turns % 6):
        x, y = -y, x + y
    return x, y


def moved(place: Place, p: Point) -> Point:
    """The hat's own point ``p`` where the hat lies at ``place``."""
    turns, mirrored, x, y = place
    a, b = _turned((p[0] + p[1], -p[1]) if mirrored else p, turns)
    return a + x, b + y


@cache
def _cluster(kind: str, steps: int) -> tuple[Place, ...]:
    if steps == 0:
        return CLUSTERS[kind]
    out: list[Place] = []
    for part, (turns, x, y) in zip(PARTS[kind], PLACES[steps - 1][kind], strict=True):
        for place in _cluster(part, steps - 1):
            a, b = _turned(place[2:], turns)
            out.append(((turns + place[0]) % 6, place[1], a + x, b + y))
    return tuple(out)


def patch(steps: int) -> tuple[Place, ...]:
    """The floor after ``steps`` steps: the cluster H, grown. The hats of the step before come first, unmoved."""
    _whole("steps", steps, 0, MOST_STEPS)
    return _cluster("H", steps)


@dataclass(frozen=True)
class Count:
    hats: int
    mirrored: int
    plain: int
    #: Plain hats per mirrored one.
    ratio: float


def count(steps: int) -> Count:
    """The floor's hats, plain and mirrored."""
    hats = patch(steps)
    mirrored = sum(place[1] for place in hats)
    return Count(len(hats), mirrored, len(hats) - mirrored, (len(hats) - mirrored) / mirrored)


@cache
def _covered(steps: int) -> tuple[frozenset[Place], frozenset[Point]]:
    """The floor's hats, and the kites they cover, to look up."""
    hats = patch(steps)
    return frozenset(hats), frozenset(moved(place, p) for place in hats for p in KITES)


def shift(columns: int, rows: int) -> Point:
    """The copy's move on the grid: ``3·columns`` to the right, ``√3·(2·rows + (columns odd))`` up."""
    _whole("columns", columns, -MOST_COLUMNS, MOST_COLUMNS)
    _whole("rows", rows, -MOST_ROWS, MOST_ROWS)
    up = rows - columns // 2
    return 2 * columns - 2 * up, 2 * columns + 4 * up


@dataclass(frozen=True)
class Floor:
    """The page's start, and what it asks: the steps grown, and the copy's move in columns and rows."""

    steps: int = 2
    columns: int = 0
    rows: int = 0


@dataclass(frozen=True)
class Fit:
    #: How far the copy is moved, in the hat's short sides.
    length: float
    #: The copy's hats that lie wholly on the floor, and those of them that fall on a hat.
    inside: int
    matched: int
    #: ``matched/inside``; none if no hat of the copy lies wholly on the floor.
    share: float | None


def fit(floor: Floor) -> Fit:
    """A copy of the floor moved over it: how many of its hats fall exactly on hats."""
    x, y = shift(floor.columns, floor.rows)
    hats = patch(floor.steps)
    places, kites = _covered(floor.steps)
    inside = matched = 0
    for place in hats:
        there = (place[0], place[1], place[2] + x, place[3] + y)
        if there in places:
            matched += 1
            inside += 1
        elif all(moved(there, p) in kites for p in KITES):
            inside += 1
    return Fit(math.sqrt(x * x + x * y + y * y), inside, matched, matched / inside if inside else None)
