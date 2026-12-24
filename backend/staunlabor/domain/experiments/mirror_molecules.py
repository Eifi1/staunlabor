"""Caraway and mint, mirrored: a carbon atom with four neighbours, its image in the mirror,
and whether the two can be laid on each other by turning.

The model is the four directions van 't Hoff gave the carbon atom's bonds in 1874, from the
middle of a regular tetrahedron to its corners, ``arccos(−1/3)`` apart (Wikipedia, "Tetrahedral
molecular geometry"), and at each corner one neighbour. A neighbour is nothing but its rank by
the rules of Cahn, Ingold and Prelog: 1 to 4, two alike sharing a rank.

* **The mirror** (:func:`image`) stands upright between the two: left and right change places,
  up and down, front and back stay.
* **Turning** (:func:`turned`): about the molecule's own upright axis, then tilted towards the
  reader, then rolled in the picture's plane. That reaches every rotation and no reflection.
* **What fits** (:func:`figures`): how many balls of the right molecule lie within ``NEAR_DEG``
  of a place where the left one has a like ball; and the root mean square of the four ways to
  the like places, in bond lengths, alike neighbours paired as is best.
* **The hand** (:func:`hand`): the triple product of the directions to the neighbours 1, 2 and
  3. A rotation leaves it, a reflection turns its sign. Seen with 4 behind, 1 → 2 → 3 runs
  clockwise (R) where it is negative, the other way (S) where it is positive.
* **The twelve grips** (:data:`GRIPS`): the rotations that lay a tetrahedron on itself, which
  are the even permutations of its corners. A mirror image needs an odd one, and an odd
  permutation of four things leaves two in place or none: so at most two of four fit.

Carvone is the example: (S)-carvone smells of caraway, its image (R)-carvone of spearmint; its
centre is the ring's atom 5, whose neighbours are, by rank, the branch C(CH₃)=CH₂, the ring's
CH₂ towards C=O, its CH₂ towards the double bond, and hydrogen.

Left out: the real lengths and angles, which differ a little from neighbour to neighbour; that
two of carvone's neighbours belong to one ring, which could not be turned so freely; what
happens behind them; the nose. That the two smell different is a finding, not a result of this
model.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import permutations

__all__ = [
    "CORNERS",
    "GRIPS",
    "MOLECULES",
    "MOST_TILT_DEG",
    "MOST_TURN_DEG",
    "NEAR_DEG",
    "Figures",
    "Setup",
    "figures",
    "hand",
    "image",
    "tally",
    "turned",
]

Vec3 = tuple[float, float, float]

_WIDE = 2 * math.sqrt(2) / 3
#: The corners as unit directions, right, up and towards the reader: up, to the front, back left, back right.
CORNERS: tuple[Vec3, ...] = (
    (0.0, 1.0, 0.0),
    (0.0, -1 / 3, _WIDE),
    (-_WIDE * math.sqrt(3) / 2, -1 / 3, -_WIDE / 2),
    (_WIDE * math.sqrt(3) / 2, -1 / 3, -_WIDE / 2),
)

#: The neighbours' ranks at the four corners, in the left molecule; alike neighbours share a rank.
MOLECULES: dict[str, tuple[int, int, int, int]] = {
    # (S)-carvone, caraway: H up; C(CH₃)=CH₂, CH₂ towards C=O, CH₂ towards the double bond.
    "carvone": (4, 1, 2, 3),
    # L-alanine: H up; NH₂, COOH, CH₃.
    "alanine": (4, 1, 2, 3),
    # Glycine: H up; NH₂, COOH, H.
    "glycine": (3, 1, 2, 3),
}

#: A ball counts as lying on its like within this angle.
NEAR_DEG = 20.0
#: The sliders' ends.
MOST_TURN_DEG = 180.0
MOST_TILT_DEG = 90.0

_EVERY_ORDER = tuple(permutations(range(4)))


@dataclass(frozen=True)
class Setup:
    """The molecule on the left, what stands on the right (its mirror image or a copy), and how
    the right one is turned, °."""

    molecule: str = "carvone"
    right: str = "mirror"
    turn_deg: float = 0.0
    tilt_deg: float = 0.0
    roll_deg: float = 0.0


@dataclass(frozen=True)
class Figures:
    #: Whether each ball of the right molecule lies on a like one of the left.
    fitting: tuple[bool, ...]
    #: How many of them do.
    fits: int
    #: The root mean square of the ways to the like places, in bond lengths.
    apart: float
    #: The triple products of the left and the right molecule; none where two neighbours are alike.
    left_hand: float | None
    right_hand: float | None


def _check(setup: Setup) -> None:
    if setup.molecule not in MOLECULES:
        raise ValueError(f"the molecule is one of {', '.join(MOLECULES)}")
    if setup.right not in ("mirror", "copy"):
        raise ValueError("on the right stands the mirror image or a copy")
    if not all(abs(angle) <= MOST_TURN_DEG for angle in (setup.turn_deg, setup.roll_deg)):
        raise ValueError("turn and roll by at most 180° either way")
    if not abs(setup.tilt_deg) <= MOST_TILT_DEG:
        raise ValueError("tilt by at most 90° either way")


def _dot(a: Vec3, b: Vec3) -> float:
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def image(right: str) -> tuple[Vec3, ...]:
    """Where the right molecule's four neighbours stand before it is turned."""
    return tuple((-x if right == "mirror" else x, y, z) for x, y, z in CORNERS)


def turned(p: Vec3, turn_deg: float, tilt_deg: float, roll_deg: float) -> Vec3:
    """A direction after the turn about the upright axis, the tilt towards the reader and the roll."""
    a, b, c = (math.radians(angle) for angle in (turn_deg, tilt_deg, roll_deg))
    x, y, z = p
    x, z = x * math.cos(a) + z * math.sin(a), z * math.cos(a) - x * math.sin(a)
    y, z = y * math.cos(b) - z * math.sin(b), z * math.cos(b) + y * math.sin(b)
    return (x * math.cos(c) - y * math.sin(c), y * math.cos(c) + x * math.sin(c), z)


def _grip(order: tuple[int, ...]) -> tuple[float, float, float]:
    """The turn, tilt and roll that take each corner ``i`` to the corner ``order[i]``."""

    def entry(row: int, column: int) -> float:
        # The corners' outer products add up to 4/3 of the unit matrix.
        return 0.75 * sum(CORNERS[to][row] * CORNERS[i][column] for i, to in enumerate(order))

    # ``+ 0.0`` and the rounding of nothing: a −0 or 1e-17 would come out as −180° or 180° by chance.
    flat = [0.0 if abs(v) < 1e-12 else v for v in (entry(2, 0), entry(2, 2), entry(0, 1), entry(1, 1))]
    turn = math.atan2(-flat[0] + 0.0, flat[1])
    tilt = math.asin(max(-1.0, min(1.0, entry(2, 1))))
    roll = math.atan2(-flat[2] + 0.0, flat[3])
    return (math.degrees(turn), math.degrees(tilt), math.degrees(roll))


def _even(order: tuple[int, ...]) -> bool:
    return sum(order[i] > order[j] for i in range(4) for j in range(i + 1, 4)) % 2 == 0


#: The twelve rotations that lay a tetrahedron on itself, as turn, tilt and roll, °; the first is none.
GRIPS: tuple[tuple[float, float, float], ...] = tuple(_grip(order) for order in _EVERY_ORDER if _even(order))


def hand(ranks: tuple[int, ...], places: tuple[Vec3, ...]) -> float | None:
    """The triple product ``a·(b × c)`` of the directions to the neighbours 1, 2 and 3; none if two are alike."""
    if len(set(ranks)) < 4:
        return None
    a, b, c = (places[ranks.index(rank)] for rank in (1, 2, 3))
    across = (b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0])
    return _dot(a, across)


def figures(setup: Setup) -> Figures:
    """What of the right molecule, turned so, lies on the left one."""
    _check(setup)
    ranks = MOLECULES[setup.molecule]
    places = tuple(turned(p, setup.turn_deg, setup.tilt_deg, setup.roll_deg) for p in image(setup.right))
    near = math.cos(math.radians(NEAR_DEG))
    fitting = tuple(
        any(ranks[i] == ranks[j] and _dot(place, corner) >= near for j, corner in enumerate(CORNERS))
        for i, place in enumerate(places)
    )
    squares = min(
        sum(math.dist(places[i], CORNERS[j]) ** 2 for i, j in enumerate(order))
        for order in _EVERY_ORDER
        if all(ranks[i] == ranks[j] for i, j in enumerate(order))
    )
    return Figures(
        fitting=fitting,
        fits=sum(fitting),
        apart=math.sqrt(squares / 4),
        left_hand=hand(ranks, CORNERS),
        right_hand=hand(ranks, places),
    )


def tally(molecule: str, right: str) -> tuple[int, ...]:
    """In how many of the twelve grips none, one, two, three and four neighbours fit."""
    fits = [figures(Setup(molecule, right, *grip)).fits for grip in GRIPS]
    return tuple(fits.count(number) for number in range(5))
