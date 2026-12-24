"""Caraway and mint, mirrored, checked: the angle between two bonds, the number of ways a
tetrahedron lies on itself, the molecule without a hand, and three values derived from the
sources: at most two of four neighbours fit, how far apart the two then are, and the triple
product that tells left from right.

The page draws the browser port (``simulate/mirrormolecule.ts``), held to this engine by
``engine-cases.json``. The expected values come from the sources' numbers, never the engine's.
"""

from __future__ import annotations

import math
from collections import Counter

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mirror_molecules as engine

_ANGLE = Source(
    cite="English Wikipedia, “Tetrahedral molecular geometry”",
    url="https://en.wikipedia.org/wiki/Tetrahedral_molecular_geometry",
    quote="In a tetrahedral molecular geometry, a central atom is located at the center with four substituents that "
    "are located at the corners of a tetrahedron. The bond angles are arccos(−1/3) = 109.4712206...° ≈ 109.5° when "
    "all four substituents are the same, as in methane",
)
_CUBE = Source(
    cite="English Wikipedia, “Tetrahedral molecular geometry”, section on the bond angle",
    url="https://en.wikipedia.org/wiki/Tetrahedral_molecular_geometry",
    quote="If the edge length of the cube is chosen as 2 units, then the two bonds OA and OB correspond to the vectors "
    "a = (1, –1, 1) and b = (1, 1, –1), and the bond angle θ is the angle between these two vectors.",
)
_TURNS = Source(
    cite="English Wikipedia, “Tetrahedral symmetry”",
    url="https://en.wikipedia.org/wiki/Tetrahedral_symmetry",
    quote="A regular tetrahedron has 12 rotational (or orientation-preserving) symmetries, and a symmetry order of 24 "
    "including transformations that combine a reflection and a rotation.",
)
_EVEN = Source(
    cite="English Wikipedia, “Tetrahedral symmetry”, section on chiral tetrahedral symmetry",
    url="https://en.wikipedia.org/wiki/Tetrahedral_symmetry",
    quote="This group is isomorphic to A4, the alternating group on 4 elements; in fact it is the group of even "
    "permutations of the four 3-fold axes",
)
_GLYCINE = Source(
    cite="English Wikipedia, “Glycine”",
    url="https://en.wikipedia.org/wiki/Glycine",
    quote="Because of its minimal side chain, it is the only common amino acid that is not chiral, meaning it is "
    "superimposable on its mirror image.",
)
_RANKS = Source(
    cite="English Wikipedia, “Cahn–Ingold–Prelog priority rules”",
    url="https://en.wikipedia.org/wiki/Cahn%E2%80%93Ingold%E2%80%93Prelog_priority_rules",
    quote="the molecule is oriented in space so that the group with the lowest priority is pointed away from the "
    "observer. … An arc drawn clockwise, has the rectus (R) assignment. An arc drawn counterclockwise, has the "
    "sinister (S) assignment.",
)


def _setting(molecule: str, right: str, grip: int = 0) -> dict[str, float | str]:
    turn, tilt, roll = engine.GRIPS[grip]
    return {"molecule": molecule, "right": right, "turn_deg": turn, "tilt_deg": tilt, "roll_deg": roll}


def _bond_angle() -> float:
    a, b = engine.CORNERS[0], engine.CORNERS[1]
    return math.degrees(math.acos(sum(x * y for x, y in zip(a, b, strict=True))))


def _once() -> float:
    """How many ways the tetrahedron lies on itself come up exactly once among the twelve grips: the corner each
    turned corner lands on tells one way from another, so a grip taken twice or left out makes fewer."""
    ways: Counter[tuple[int, ...]] = Counter()
    for grip in engine.GRIPS:
        gaps = [[math.dist(engine.turned(p, *grip), q) for q in engine.CORNERS] for p in engine.CORNERS]
        if all(min(row) < 1e-9 for row in gaps):
            ways[tuple(row.index(min(row)) for row in gaps)] += 1
    return float(sum(times == 1 for times in ways.values()))


def _most(molecule: str) -> float:
    """The most neighbours that fit in any of the twelve grips."""
    return float(max(number for number, grips in enumerate(engine.tally(molecule, "mirror")) if grips))


def _mint_hand() -> float:
    found = engine.figures(engine.Setup()).right_hand
    assert found is not None
    return found


CASES: tuple[Case, ...] = (
    Case(
        key="angle",
        unit="°",
        expected=lambda: math.degrees(math.acos(-1 / 3)),
        measured=_bond_angle,
        tolerance=1e-6,
        sources=(_ANGLE,),
        setting=_setting("carvone", "copy"),
    ),
    Case(
        key="grips",
        unit="",
        expected=lambda: 12.0,
        measured=_once,
        tolerance=1e-6,
        sources=(_TURNS,),
        setting=_setting("carvone", "copy", 1),
    ),
    Case(
        key="glycine",
        unit="",
        expected=lambda: 4.0,
        measured=lambda: float(engine.figures(engine.Setup("glycine", "mirror", *engine.GRIPS[10])).fits),
        tolerance=1e-6,
        sources=(_GLYCINE,),
        setting=_setting("glycine", "mirror", 10),
    ),
    Case(
        key="two",
        unit="",
        # An odd order of four things: one swap leaves 4 − 2 in place, a round of all four none.
        expected=lambda: 4.0 - 2.0,
        measured=lambda: _most("carvone"),
        tolerance=1e-6,
        sources=(_TURNS, _EVEN),
        setting=_setting("carvone", "mirror"),
        derived=True,
    ),
    Case(
        key="apart",
        unit="",
        # Two balls swapped, each a tetrahedron's edge away: √(2 − 2·(−1/3)) bond lengths; two in place.
        expected=lambda: math.sqrt(2 * (2 + 2 / 3) / 4),
        measured=lambda: engine.figures(engine.Setup()).apart,
        tolerance=1e-6,
        sources=(_ANGLE,),
        setting=_setting("carvone", "mirror"),
        derived=True,
    ),
    Case(
        key="hand",
        unit="",
        # (1, −1, 1), (1, 1, −1) and (−1, 1, 1), each √3 long: ±4/(3√3), below naught for R.
        expected=lambda: -4 / math.sqrt(3) ** 3,
        measured=_mint_hand,
        tolerance=1e-6,
        sources=(_RANKS, _CUBE),
        setting=_setting("carvone", "mirror"),
        derived=True,
    ),
)
