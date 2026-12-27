"""The shadow of a four-dimensional cube, checked: the count of its edges and the volume of its shadow in sunlight, looked at cell
first, against the sources; and, worked out from them, cube in cube, the frustum a cell throws after a quarter turn, the turn at
which its shadow is flat, and the largest shadow of all, a rhombic dodecahedron.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import hypercube as engine

_COUNT = Source(
    cite="Wikipedia, “Hypercube”, Faces",
    url="https://en.wikipedia.org/wiki/Hypercube",
    quote="For example, the boundary of a 4-cube (n = 4) contains 8 cubes (3-cubes), 24 squares (2-cubes), 32 line segments "
    "(1-cubes) and 16 vertices (0-cubes).",
)
_CELL_FIRST = Source(
    cite="Wikipedia, “Tesseract”, Projections",
    url="https://en.wikipedia.org/wiki/Tesseract",
    quote="The cell-first parallel projection of the tesseract into three-dimensional space has a cubical envelope. The nearest "
    "and farthest cells are projected onto the cube, and the remaining six cells are projected onto the six square faces of the "
    "cube.",
)
_CORNER_FIRST = Source(
    cite="Wikipedia, “Tesseract”, Projections",
    url="https://en.wikipedia.org/wiki/Tesseract",
    quote="The vertex-first parallel projection of the tesseract into three-dimensional space has a rhombic dodecahedral "
    "envelope. […] This projection is also the one with maximal volume.",
)
_DODECAHEDRON = Source(
    cite="Wikipedia, “Rhombic dodecahedron”, Other properties",
    url="https://en.wikipedia.org/wiki/Rhombic_dodecahedron",
    quote="Denoting by a the edge length of a rhombic dodecahedron, the surface area A and the volume V of a rhombic dodecahedron "
    "with edge length a are: […] V = (16√3/9) a³ ≈ 3.079 a³.",
)
_SIMILAR = Source(
    cite="Wikipedia, “Pinhole camera model”",
    url="https://en.wikipedia.org/wiki/Pinhole_camera_model",
    quote="In this figure we see two similar triangles, both having parts of the projection line (green) as their hypotenuses.",
)
_SCHLEGEL = Source(
    cite="Wikipedia, “Schlegel diagram”, caption",
    url="https://en.wikipedia.org/wiki/Schlegel_diagram",
    quote="A tesseract projected into 3-space as a Schlegel diagram. There are 8 cubic cells visible: the outer cell into which "
    "the others are projected, one below each of the six exterior faces, and one in the center.",
)
_FRUSTUM = Source(
    cite="Wikipedia, “Frustum”, Volume",
    url="https://en.wikipedia.org/wiki/Frustum",
    quote="V = h/3 (a² + ab + b²), where a and b are the base and top side lengths, and h is the height.",
)
_HESSE = Source(
    cite="Wikipedia, “Hesse normal form”",
    url="https://en.wikipedia.org/wiki/Hesse_normal_form",
    quote="The distance d ≥ 0 is the shortest distance from the origin O to the plane or line.",
)

_LAMP = 1.5


def _setting(pose: tuple[float, float, float], light: str) -> dict[str, float | str]:
    return {"turn_deg": pose[0], "second_deg": pose[1], "third_deg": pose[2], "lamp": _LAMP, "light": light}


def _figures(pose: tuple[float, float, float], light: str) -> engine.Figures:
    return engine.figures(engine.Setup(*pose, lamp=_LAMP, light=light))


def _nested() -> float:
    """B's shadow over A's: B's middle is half an edge under the centre, A's half an edge above it."""
    return ((_LAMP - 0.5) / (_LAMP + 0.5)) ** 3


def _frustum() -> float:
    """After a quarter turn A leads from the large cube's side (1.5 edges) to the small one's (0.75)."""
    large, small = _LAMP / (_LAMP - 0.5), _LAMP / (_LAMP + 0.5)
    height = (large - small) / 2
    return height / 3 * (large**2 + large * small + small**2)


def _dodecahedron() -> float:
    """Every edge stands equally steep to the light, so its shadow is √(1 − ¼) long."""
    return 16 * math.sqrt(3) / 9 * math.sqrt(1 - 0.25) ** 3


_CELL = engine.POSES["cell"]
_CORNER = engine.POSES["corner"]
_QUARTER = (90.0, 0.0, 0.0)
#: The lamp in A's space: 1.5·cos α = ½.
_FLAT = (math.degrees(math.acos(1 / 3)), 0.0, 0.0)

CASES: tuple[Case, ...] = (
    Case(
        key="edges",
        unit="",
        expected=lambda: 2 ** (4 - 1) * math.comb(4, 1),
        measured=lambda: float(len(engine.EDGES)),
        tolerance=1e-6,
        sources=(_COUNT,),
        setting=_setting(_CELL, "lamp"),
    ),
    Case(
        key="nested",
        unit="",
        expected=_nested,
        measured=lambda: abs(_figures(_CELL, "lamp").cell_b) / _figures(_CELL, "lamp").cell_a,
        tolerance=1e-6,
        sources=(_SIMILAR, _SCHLEGEL),
        derived=True,
        setting=_setting(_CELL, "lamp"),
    ),
    Case(
        key="frustum",
        unit="",
        expected=_frustum,
        measured=lambda: abs(_figures(_QUARTER, "lamp").cell_a),
        tolerance=1e-6,
        sources=(_SCHLEGEL, _FRUSTUM),
        derived=True,
        setting=_setting(_QUARTER, "lamp"),
    ),
    Case(
        key="flat",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: abs(_figures(_FLAT, "lamp").cell_a),
        tolerance=1e-6,
        sources=(_HESSE,),
        derived=True,
        setting=_setting(_FLAT, "lamp"),
    ),
    Case(
        key="cellfirst",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: _figures(_CELL, "sun").whole,
        tolerance=1e-6,
        sources=(_CELL_FIRST,),
        setting=_setting(_CELL, "sun"),
    ),
    Case(
        key="cornerfirst",
        unit="",
        expected=_dodecahedron,
        measured=lambda: _figures(_CORNER, "sun").whole,
        tolerance=1e-6,
        sources=(_CORNER_FIRST, _DODECAHEDRON),
        derived=True,
        setting=_setting(_CORNER, "sun"),
    ),
)
