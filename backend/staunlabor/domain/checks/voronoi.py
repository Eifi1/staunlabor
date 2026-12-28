"""Whose field is this, checked: the Broad Street pump's cell as others have worked it out, the line and the corner between London's pumps, the
square grid and the hexagons it is measured by, and two wells centred to their rest.

Read on 2026-12-28: Wikipedia, "Voronoi diagram", "Lloyd's algorithm", "List of second moments of area"; the R package HistData's page on Snow's
map and its data ``Snow.pumps`` and ``Snow.polygons``; E. Agrell and B. Allen (arXiv:2202.09605, Table I); P. M. Gruber's proof of Fejes Tóth's
theorem.

What is measured is the engine's (:mod:`voronoi_cells`), which the browser port (``simulate/voronoi.ts``) is held to. The expected values are
worked by hand from the sources' numbers, never by the engine's code.
"""

from __future__ import annotations

import itertools
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import voronoi_cells as engine

_BISECTOR = Source(
    cite="Wikipedia, “Voronoi diagram”, The simplest case",
    url="https://en.wikipedia.org/wiki/Voronoi_diagram",
    quote="For one other site p_j, the points that are closer to p_k than to p_j, or equally distant, form a closed half-space, whose "
    "boundary is the perpendicular bisector of line segment p_j p_k.",
)
_CORNER = Source(
    cite="Wikipedia, “Voronoi diagram”, The simplest case",
    url="https://en.wikipedia.org/wiki/Voronoi_diagram",
    quote="The vertices of the diagram, where three or more of these boundaries meet, are the points that have three or more equally distant "
    "nearest sites.",
)
_HISTDATA_URL = "https://github.com/friendly/HistData/blob/master/man/Snow.Rd"
_POLYGONS = Source(
    cite="M. Friendly and others, R package HistData, “John Snow's Map and Data on the 1854 London Cholera Outbreak” (Snow.polygons)",
    url=_HISTDATA_URL,
    quote="Their boundaries define the area that is closest to each pump relative to all other pumps. They are mathematically defined by the "
    "perpendicular bisectors of the lines between all pumps.",
)
_UNITS = Source(
    cite="M. Friendly and others, R package HistData, “John Snow's Map and Data on the 1854 London Cholera Outbreak” (Snow.pumps)",
    url=_HISTDATA_URL,
    quote="The (x, y) coordinate units are 100 meters, with an arbitrary origin.",
)
_RECTANGLE = Source(
    cite="Wikipedia, “Second moment of area”, Rectangle with centroid at the origin",
    url="https://en.wikipedia.org/wiki/Second_moment_of_area",
    quote="J_z = I_x + I_y = b h³/12 + h b³/12 = (b h/12)(b² + h²)",
)
_CENTRED = Source(
    cite="Wikipedia, “Lloyd's algorithm”, Algorithm description",
    url="https://en.wikipedia.org/wiki/Lloyd%27s_algorithm",
    quote="Each site is then moved to the centroid of its Voronoi cell.",
)
_TABLE = Source(
    cite="E. Agrell, B. Allen, “On the best lattice quantizers”, arXiv:2202.09605, Table I (dimension 2: 0.080187537)",
    url="https://arxiv.org/abs/2202.09605",
    quote="TABLE I: The best known lattice quantizers. Columns 2–3 list the smallest normalized second moments (NSM) G previously reported in "
    "dimension n",
)
_BOUND = Source(
    cite="P. M. Gruber, “A short analytic proof of Fejes Tóth's theorem on sums of moments”, Theorem",
    url="https://www.dmg.tuwien.ac.at/gruber/gruber_arbeiten/short1.pdf",
    quote="where Hn is a regular hexagon in IE² of area |H|/n and center at the origin o.",
)


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {
        "start": s.start,
        "count": s.count,
        "seed": s.seed,
        "rounds": s.rounds,
        "house_x": s.house_x,
        "house_y": s.house_y,
    }


#: The Broad Street pump, 7, and its neighbours 6 and 8, from the map's corner, m (Snow.pumps).
_SEVEN = (657.13596, 742.717)
_SIX = (286.44161, 845.354)
_EIGHT = (466.09697, 312.8647)
#: Cell 7's corners in HistData's Snow.polygons, in 100 m.
_CELL = (
    (10.159911, 10.22511),
    (11.753629, 9.516815),
    (14.289421, 10.156058),
    (16.556099, 13.694337),
    (15.052111, 14.265117),
    (11.791529, 14.729307),
    (11.210959, 14.021183),
)

_LONDON = engine.Setup("london")
_BORDER = engine.Setup("london", house_x=(_SEVEN[0] + _SIX[0]) / 2, house_y=(_SEVEN[1] + _SIX[1]) / 2)
#: Where the cells of 6, 7 and 8 meet: the first of the corners above.
_MEET = engine.Setup("london", house_x=100 * (_CELL[0][0] - 6), house_y=100 * (_CELL[0][1] - 4.3))
_GRID = engine.Setup("grid")
_TWO = engine.Setup("scattered", count=2, rounds=60.0)


def _shoelace() -> float:
    ring = [*_CELL, _CELL[0]]
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in itertools.pairwise(ring))) / 2


def _circumradius() -> float:
    a, b, c = math.dist(_SEVEN, _SIX), math.dist(_SEVEN, _EIGHT), math.dist(_SIX, _EIGHT)
    half = (a + b + c) / 2
    return a * b * c / (4 * math.sqrt(half * (half - a) * (half - b) * (half - c)))


def _house(s: engine.Setup) -> engine.Household:
    return engine.household(engine.wells(s), (s.house_x, s.house_y))


CASES: tuple[Case, ...] = (
    Case(
        key="broad",
        unit="ha",
        # The coordinates' unit is 100 m, so an area of one is a hectare.
        expected=_shoelace,
        measured=lambda: engine.figures(engine.wells(_LONDON)).areas_ha[6],
        tolerance=1e-6,
        sources=(_POLYGONS, _UNITS),
        setting=_setting(_LONDON),
    ),
    Case(
        key="border",
        unit="m",
        expected=lambda: math.dist(_SEVEN, _SIX) / 2,
        measured=lambda: _house(_BORDER).far_m,
        tolerance=1e-6,
        sources=(_BISECTOR, _UNITS),
        setting=_setting(_BORDER),
        derived=True,
    ),
    Case(
        key="corner",
        unit="m",
        # The circle through three pumps has the radius a·b·c/(4·K), K the triangle's area by Heron.
        expected=_circumradius,
        measured=lambda: _house(_MEET).near_m,
        tolerance=1e-6,
        sources=(_CORNER, _UNITS),
        setting=_setting(_MEET),
        derived=True,
    ),
    Case(
        key="square",
        unit="m",
        # Both ways b²/12 for a square of side b = 1500/4 m: together b²/6.
        expected=lambda: 375 / math.sqrt(6),
        measured=lambda: engine.figures(engine.wells(_GRID)).typical_m,
        tolerance=1e-9,
        sources=(_RECTANGLE,),
        setting=_setting(_GRID),
        derived=True,
    ),
    Case(
        key="hexagon",
        unit="m",
        # The table's number is per dimension: twice it, times a sixteenth of the land.
        expected=lambda: math.sqrt(2 * 0.080187537 * 1500**2 / 16),
        measured=lambda: engine.figures(engine.wells(_GRID)).hexagon_m,
        tolerance=1e-8,
        sources=(_TABLE, _BOUND),
        setting=_setting(_GRID),
    ),
    Case(
        key="halves",
        unit="m",
        # Two halves of 750 m by 1500 m, each with its well in the middle.
        expected=lambda: math.sqrt((750**2 + 1500**2) / 12),
        measured=lambda: engine.figures(engine.after(engine.course(engine.wells(_TWO)), _TWO.rounds)).typical_m,
        tolerance=1e-6,
        sources=(_CENTRED, _RECTANGLE),
        setting=_setting(_TWO),
        derived=True,
    ),
)
