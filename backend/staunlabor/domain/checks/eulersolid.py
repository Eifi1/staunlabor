"""Corners minus edges plus faces, checked: the balance of a solid cut and built upon and of a ring, the football's corners and
pentagons and the dome's twelve special corners against the sources; and the icosahedron's edges, worked out from the formula alone.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import euler_polyhedron as engine

_EULER = Source(
    cite="Wikipedia, “Euler characteristic”, Polyhedra",
    url="https://en.wikipedia.org/wiki/Euler_characteristic",
    quote="Any three-dimensional convex polyhedron's surface has an Euler characteristic of χ = 2.",
)
_RING = Source(
    cite="Wikipedia, “Euler characteristic”, Polyhedra",
    url="https://en.wikipedia.org/wiki/Euler_characteristic",
    quote="the surfaces of toroidal polyhedra all have Euler characteristic 0, like the torus.",
)
_FOOTBALL = Source(
    cite="Wikipedia, “Truncated icosahedron”",
    url="https://en.wikipedia.org/wiki/Truncated_icosahedron",
    quote="It has 32 faces in total (12 pentagons and 20 hexagons), 90 edges, and 60 vertices.",
)
_PATTERN = Source(
    cite="V. Braungardt, D. Kotschick, “The classification of football patterns”, 2006, arXiv:math/0606193, introduction",
    url="https://arxiv.org/abs/math/0606193",
    quote="If one requires that there are exactly three faces meeting at each vertex, then Euler’s formula implies that the pattern "
    "consists of 12 pentagons and 20 hexagons.",
)
_DOME = Source(
    cite="Wikipedia, “Geodesic polyhedron”",
    url="https://en.wikipedia.org/wiki/Geodesic_polyhedron",
    quote="They usually have icosahedral symmetry, such that they have 6 triangles at a vertex, except 12 vertices which have 5 "
    "triangles.",
)
_REGULAR = Source(
    cite="Wikipedia, “Platonic solid”, Topological proof",
    url="https://en.wikipedia.org/wiki/Platonic_solid",
    quote="Simple algebraic manipulation then gives 1/q + 1/p = 1/2 + 1/E.",
)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"solid": s.solid, "cuts": s.cuts, "roofs": s.roofs}


_WORKED = engine.Setup("dodecahedron", 7, 5)
_HOLED = engine.Setup("ring", 0, 0)
_BALL = engine.Setup("icosahedron", 12, 0)
_KIS = engine.Setup("dodecahedron", 0, 12)
_PLAIN = engine.Setup("icosahedron", 0, 0)

CASES: tuple[Case, ...] = (
    Case(
        key="convex",
        unit="",
        expected=lambda: 2.0,
        measured=lambda: float(engine.figures(_WORKED).balance),
        tolerance=1e-6,
        sources=(_EULER,),
        setting=_setting(_WORKED),
    ),
    Case(
        key="ring",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: float(engine.figures(_HOLED).balance),
        tolerance=1e-6,
        sources=(_RING,),
        setting=_setting(_HOLED),
    ),
    Case(
        key="corners",
        unit="",
        expected=lambda: 60.0,
        measured=lambda: float(engine.figures(_BALL).corners),
        tolerance=1e-6,
        sources=(_FOOTBALL,),
        setting=_setting(_BALL),
    ),
    Case(
        key="pentagons",
        unit="",
        expected=lambda: 12.0,
        measured=lambda: float(engine.figures(_BALL).pentagons),
        tolerance=1e-6,
        sources=(_PATTERN,),
        setting=_setting(_BALL),
    ),
    Case(
        key="dome",
        unit="",
        expected=lambda: 12.0,
        measured=lambda: float(engine.figures(_KIS).fives),
        tolerance=1e-6,
        sources=(_DOME,),
        setting=_setting(_KIS),
    ),
    Case(
        key="regular",
        unit="",
        expected=lambda: 1 / (1 / 3 + 1 / 5 - 1 / 2),
        measured=lambda: float(engine.figures(_PLAIN).edges),
        tolerance=1e-6,
        sources=(_REGULAR,),
        derived=True,
        setting=_setting(_PLAIN),
    ),
)
