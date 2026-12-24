"""The honeycomb, checked: the hexagons' wall against Hales' bound, the
triangles' against his isoperimetric constant for a polygon, the bent bricks'
corner against Plateau's 120°, the honey for the squares' extra wax against
Whitcomb's experiment (derived), the blunt angle of the bottom against the
tetrahedral angle, and the bottom's wall against half a rhombic dodecahedron
(derived).

The task's references were written from memory. Hales was read at arXiv
(math/9906042v2), Gallo and Chittka (2018) at the publisher's, Darwin at
Project Gutenberg. Fejes Tóth's "What the bees know and what they do not know"
(*Bull. Amer. Math. Soc.* 70, 1964) stood behind a bot challenge and was not
read: his better bottom, "less than 0.35%", is quoted from Gallo and Chittka
(Wikipedia's "Honeycomb" says .035 %). Of Karihaloo (2013), Pirk (2004) and
Bauer and Bienefeld (2013) only the abstracts were read.

The expected values are the sources' formulas worked by hand, never the
engine's own. There is no route: what is measured is the engine's
:func:`figures`, which the browser port (``simulate/honeycomb.ts``) is held to.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import honeycomb_cells as engine

_HALES = "https://arxiv.org/abs/math/9906042"

_BOUND = Source(
    cite="T. C. Hales, “The Honeycomb Conjecture”, arXiv:math/9906042v2, abstract",
    url=_HALES,
    quote="This article gives a proof of the classical honeycomb conjecture: any partition of the plane into regions of "
    "equal area has perimeter at least that of the regular hexagonal honeycomb tiling.",
)
_POLYGON = Source(
    cite="T. C. Hales, “The Honeycomb Conjecture”, arXiv:math/9906042v2, §2",
    url=_HALES,
    quote="Let πN = N tan(π/N) be the isoperimetric constant for a regular N-gon. That is, 4πN is the ratio of the "
    "circumference squared to the area of a regular N-gon. The particularly important case, the perimeter "
    "2√π6 = 2 ⁴√12 of a regular hexagon with unit area, will be used frequently.",
)
_PLATEAU = Source(
    cite="Wikipedia, “Plateau's laws”, §Description",
    url="https://en.wikipedia.org/wiki/Plateau%27s_laws",
    quote="Soap films always meet in threes along an edge called a Plateau border, and they do so at an angle of "
    "arccos(−1/2) = 120°.",
)
_WHITCOMB = Source(
    cite="Wikipedia, “Beeswax”, §Production (from Coggshall and Morse, 1984)",
    url="https://en.wikipedia.org/wiki/Beeswax",
    quote="The amount of honey used by bees to produce wax has not been accurately determined, but according to "
    "Whitcomb's 1946 experiment, 6.66 to 8.80 kg (14.7 to 19.4 lb) of honey yields one kilogram (2.2 lb) of wax.",
)
_ENDS = Source(
    cite="Wikipedia, “Honeycomb”, §Geometry",
    url="https://en.wikipedia.org/wiki/Honeycomb",
    quote="The ends are trihedral (i.e., composed of three planes) sections of rhombic dodecahedra, with the dihedral "
    "angles of all adjacent surfaces measuring 120°, the angle that minimizes surface area for a given volume. (The "
    "angle formed by the edges at the pyramidal apex, known as the tetrahedral angle, is approximately 109° 28' 16\" "
    "(= arccos(−1/3))",
)
_DODECAHEDRON = Source(
    cite="Wikipedia, “Rhombic dodecahedron”, §Other properties",
    url="https://en.wikipedia.org/wiki/Rhombic_dodecahedron",
    quote="Denoting by a the edge length of a rhombic dodecahedron, the surface area A and the volume V of a rhombic "
    "dodecahedron with edge length a are: A = 8√2 a² ≈ 11.314 a²",
)

#: The page's cell and count, written out again.
_AREA = 25.0
_CELLS = 100
#: A regular hexagon of 25 mm²: its side from ``A = (3√3/2)·s²``, its width and roof.
_SIDE = math.sqrt(2 * _AREA / (3 * math.sqrt(3)))
_HEXAGON = {"width_mm": math.sqrt(3) * _SIDE, "rise_mm": _SIDE / 2}


def _polygons_m(corners: int) -> float:
    """Hales' ``4πN = circumference²/area``, half a circumference a cell, in metres."""
    return _CELLS * math.sqrt(4 * corners * math.tan(math.pi / corners) * _AREA) / 2 / 1000


def _dodecahedron_bottom() -> float:
    """Three of the twelve faces of a dodecahedron as wide as the cell, less the six
    triangles its side walls lose: ``2√2·a² − s·a``, ``a = 3s/(2√2)``."""
    a = 3 * _SIDE / (2 * math.sqrt(2))
    return 3 * 8 * math.sqrt(2) * a**2 / 12 - _SIDE * a


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: its squares over a flat bottom, and what the case changes."""
    out: dict[str, float | str] = {"kind": "square", "width_mm": 5.0, "rise_mm": 0.0, "raise_mm": 0.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="hexagons",
        unit="m",
        # 100 cells · ⁴√12 · 5 mm = 930.6 mm: half of 2·⁴√12 a cell.
        expected=lambda: _CELLS * 12**0.25 * math.sqrt(_AREA) / 1000,
        measured=lambda: engine.figures(engine.Comb(kind="walls", **_HEXAGON)).total_m,
        tolerance=1e-9,
        sources=(_BOUND, _POLYGON),
        setting=_setting(kind="walls", **_HEXAGON),
    ),
    Case(
        key="triangles",
        unit="m",
        # √(4 · 3 · tan 60° · 25 mm²)/2 = 11.398 mm a cell.
        expected=lambda: _polygons_m(3),
        measured=lambda: engine.figures(engine.Comb(kind="triangle")).total_m,
        tolerance=1e-9,
        sources=(_POLYGON,),
        setting=_setting(kind="triangle"),
    ),
    Case(
        key="corner",
        unit="°",
        # Bricks 5 mm wide, bent by 5/(2√3) = 1.443 mm: every corner arccos(−1/2).
        expected=lambda: math.degrees(math.acos(-1 / 2)),
        measured=lambda: engine.figures(engine.Comb(kind="walls", rise_mm=5 / (2 * math.sqrt(3)))).peak_deg or 0.0,
        tolerance=1e-9,
        sources=(_PLATEAU,),
        setting=_setting(kind="walls", rise_mm=5 / (2 * math.sqrt(3))),
    ),
    Case(
        key="honey",
        unit="kg",
        # Squares over hexagons: 2/⁴√12 − 1 = 7.46 % more wax, at 8.80 kg of honey a kilogram.
        expected=lambda: (_polygons_m(4) / _polygons_m(6) - 1) * 8.80,
        measured=lambda: engine.figures(engine.Comb()).honey_high_kg,
        tolerance=1e-9,
        sources=(_POLYGON, _WHITCOMB),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="tip",
        unit="°",
        # The middle raised by s/√8 = 1.097 mm: arccos(−1/3) = 109.47°.
        expected=lambda: math.degrees(math.acos(-1 / 3)),
        measured=lambda: engine.figures(engine.Comb(raise_mm=_SIDE / math.sqrt(8))).tip_deg,
        tolerance=1e-9,
        sources=(_ENDS,),
        setting=_setting(kind="walls", raise_mm=_SIDE / math.sqrt(8), **_HEXAGON),
    ),
    Case(
        key="bottom",
        unit="mm²",
        # Three rhombi of 10.21 mm², less 10.21 mm² off the side walls: 20.41 mm² against 25 flat.
        expected=_dodecahedron_bottom,
        measured=lambda: engine.figures(engine.Comb(raise_mm=_SIDE / math.sqrt(8))).bottom_mm2,
        tolerance=1e-9,
        sources=(_ENDS, _DODECAHEDRON),
        derived=True,
        setting=_setting(kind="walls", raise_mm=_SIDE / math.sqrt(8), **_HEXAGON),
    ),
)
