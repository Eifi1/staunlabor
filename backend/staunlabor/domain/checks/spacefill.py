"""Which solids fill space, checked: the crack beside five tetrahedra and the surfaces of two solids that fill space against the
sources; and, worked out from the sources' angles, the dodecahedra's crack and two rings that close.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import space_filling as engine

_WHEEL = Source(
    cite="J. Lagarias, “Packing Space with Regular Tetrahedra”, slides, ICERM, 20 April 2015, p. 38",
    url="https://dept.math.lsa.umich.edu/~lagarias/TALK-SLIDES/icerm-clay2015apr.pdf",
    quote="Five regular tetrahedra sharing a common edge fill space nearly perfectly around that edge. The uncovered dihedral "
    "angle is: 0.020433... of the full dihedral angle.",
)
_DODECAHEDRON = Source(
    cite="Wikipedia, “Regular dodecahedron”",
    url="https://en.wikipedia.org/wiki/Regular_dodecahedron",
    quote="The dihedral angle of a regular dodecahedron between every two adjacent pentagonal faces is 2 arctan(φ), approximately "
    "116.565°.",
)
_ANGLES = Source(
    cite="Wikipedia, “Table of polyhedron dihedral angles”, rows Tetrahedron and Octahedron",
    url="https://en.wikipedia.org/wiki/Table_of_polyhedron_dihedral_angles",
    quote="Tetrahedron […] arccos(1/3) 70.529° […] Octahedron […] arccos(−1/3) 109.471°",
)
_MIXED = Source(
    cite="Wikipedia, “Tetrahedron”, Space-filling tetrahedra",
    url="https://en.wikipedia.org/wiki/Tetrahedron",
    quote="The tetrahedral-octahedral honeycomb fills space with alternating regular tetrahedron cells and regular octahedron cells "
    "in a ratio of 2:1.",
)
_TRUNCATED = Source(
    cite="Wikipedia, “Truncated octahedron”",
    url="https://en.wikipedia.org/wiki/Truncated_octahedron",
    quote="The angle between square and hexagonal faces is arccos(−1/√3) ≈ 125.26°, and the angle between two adjacent hexagonal "
    "faces is arccos(−1/3) ≈ 109.47°.",
)
_THREE = Source(
    cite="Wikipedia, “Bitruncated cubic honeycomb”",
    url="https://en.wikipedia.org/wiki/Bitruncated_cubic_honeycomb",
    quote="It is also edge-transitive, with 2 hexagons and one square on each edge, and vertex-transitive.",
)
_FCC = Source(
    cite="P. Ziherl, R. D. Kamien, “Maximizing Entropy by Minimizing Area”, 2001, arXiv:cond-mat/0103171, section D",
    url="https://arxiv.org/abs/cond-mat/0103171",
    quote="The more efficient area-minimizing lattices have smaller values of γ_X: γ_FCC = 2^(5/6) 3 = 5.345, γ_BCC = 5.306, and "
    "γ_A15 = 5.288.",
)
_LEAST = Source(
    cite="T. Hales, L. Song, “The Truncated Octahedral Conjecture”, preprint, 2026, arXiv:2609.00997, theorem 1.1",
    url="https://arxiv.org/abs/2609.00997",
    quote="Every parallelohedron Z ⊂ R³ satisfies ι₃(Z) ≥ ι₃(Z_{p,3}) = 3(1 + 2√3)/4^(2/3). Equality holds if and only if Z is an "
    "Archimedean truncated octahedron.",
)


def _setting(kit: str, build: str = "ring") -> dict[str, float | str]:
    return {"kit": kit, "count": len(engine.KITS[kit].ring), "pull": 0.0, "build": build}


def _figures(kit: str) -> engine.Figures:
    return engine.figures(engine.Setup(kit, len(engine.KITS[kit].ring)))


CASES: tuple[Case, ...] = (
    Case(
        key="tetrahedra",
        unit="",
        expected=lambda: 0.020433,
        measured=lambda: _figures("tetrahedron").left_deg / 360,
        # The source breaks its decimals off after the sixth.
        tolerance=5e-5,
        sources=(_WHEEL,),
        setting=_setting("tetrahedron"),
    ),
    Case(
        key="dodecahedra",
        unit="°",
        expected=lambda: 360 - 3 * 2 * math.degrees(math.atan((1 + math.sqrt(5)) / 2)),
        measured=lambda: _figures("dodecahedron").left_deg,
        tolerance=1e-6,
        sources=(_DODECAHEDRON,),
        derived=True,
        setting=_setting("dodecahedron"),
    ),
    Case(
        key="mixed",
        unit="°",
        expected=lambda: 2 * math.degrees(math.acos(1 / 3)) + 2 * math.degrees(math.acos(-1 / 3)),
        measured=lambda: _figures("mixed").filled_deg,
        tolerance=1e-6,
        sources=(_ANGLES, _MIXED),
        derived=True,
        setting=_setting("mixed"),
    ),
    Case(
        key="truncated",
        unit="°",
        expected=lambda: math.degrees(math.acos(-1 / 3)) + 2 * math.degrees(math.acos(-1 / math.sqrt(3))),
        measured=lambda: _figures("truncated").filled_deg,
        tolerance=1e-6,
        sources=(_TRUNCATED, _THREE),
        derived=True,
        setting=_setting("truncated"),
    ),
    Case(
        key="rhombic",
        unit="",
        expected=lambda: 5.345,
        measured=lambda: engine.surface("rhombic"),
        # The source gives three decimals.
        tolerance=1e-4,
        sources=(_FCC,),
        setting=_setting("rhombic", "block"),
    ),
    Case(
        key="least",
        unit="",
        expected=lambda: 3 * (1 + 2 * math.sqrt(3)) / 4 ** (2 / 3),
        measured=lambda: engine.surface("truncated"),
        tolerance=1e-6,
        sources=(_LEAST,),
        setting=_setting("truncated", "block"),
    ),
)
