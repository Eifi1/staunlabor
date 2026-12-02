"""Rollers of constant width, checked: the outline's length against Barbier's
theorem, its area against the Reuleaux triangle's, the board's height against
the width, a turn's way along the ground, and the centre's rise and fall
against the polar equation of a Reuleaux polygon.

What is measured is what the page draws through its port
(``simulate/rollers.ts``): the outline, summed over short chords and by the
shoelace formula, and the roller set under the board, push by push. The
expected values are worked here from the sources' formulas: ``π·w``,
``½(π − √3)·w²``, the width itself, and MathWorld's ``r(θ)`` for a Reuleaux
polygon of unit circumradius, scanned round and scaled to the page's width;
never from the engine's own support function.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rollers as engine

_BARBIER = Source(
    cite="Wikipedia, “Barbier's theorem”, lead",
    url="https://en.wikipedia.org/wiki/Barbier%27s_theorem",
    quote="In geometry, Barbier's theorem states that every curve of constant width has perimeter π times its "
    "width, regardless of its precise shape.",
)
_BARBIER_EXAMPLES = Source(
    cite="Wikipedia, “Barbier's theorem”, §Examples",
    url="https://en.wikipedia.org/wiki/Barbier%27s_theorem",
    quote="A Reuleaux triangle of width w consists of three arcs of circles of radius w. Each of these arcs has "
    "central angle π/3, so the perimeter of the Reuleaux triangle of width w is equal to half the perimeter of a "
    "circle of radius w and therefore is equal to πw. A similar analysis of other simple examples such as "
    "Reuleaux polygons gives the same answer.",
)
_AREA = Source(
    cite="Wikipedia, “Reuleaux triangle”, §Mathematical properties, Extremal measures",
    url="https://en.wikipedia.org/wiki/Reuleaux_triangle",
    quote="By the Blaschke–Lebesgue theorem, the Reuleaux triangle has the smallest possible area of any curve of "
    "given constant width. This area is ½(π − √3)s² ≈ 0.705s², where s is the constant width.",
)
_AREA_MATHWORLD = Source(
    cite="E. W. Weisstein, “Reuleaux Triangle”, MathWorld, Eqs. (1)–(4)",
    url="https://mathworld.wolfram.com/ReuleauxTriangle.html",
    quote="Let the arc radius be r. Since each meniscus-shaped portion of the Reuleaux triangle is a circular "
    "segment with opening angle θ = π/3, A_s = ½r²(θ − sin θ) = (π/6 − √3/4)r². But the area of the central "
    "equilateral triangle with a = r is A_t = ¼√3 r², so the total area is then A = 3A_s + A_t = ½(π − √3)r².",
)
_WIDTH = Source(
    cite="Wikipedia, “Reuleaux triangle”, §Mathematical properties",
    url="https://en.wikipedia.org/wiki/Reuleaux_triangle",
    quote="The most basic property of the Reuleaux triangle is that it has constant width, meaning that for every "
    "pair of parallel supporting lines (two lines of the same slope that both touch the shape without crossing "
    "through it) the two lines have the same Euclidean distance from each other, regardless of the orientation "
    "of these lines.",
)
_ROLLERS = Source(
    cite="Wikipedia, “Curve of constant width”, §Applications",
    url="https://en.wikipedia.org/wiki/Curve_of_constant_width",
    quote="Because of the ability of curves of constant width to roll between parallel lines, any cylinder with a "
    'curve of constant width as its cross-section can act as a "roller", supporting a level plane and keeping it '
    "flat as it rolls along any level surface. However, the center of the roller moves up and down as it rolls, "
    "so this construction would not work for wheels in this shape attached to fixed axles.",
)
_NO_SLIP = Source(
    cite="E. W. Weisstein, “Roulette”, MathWorld",
    url="https://mathworld.wolfram.com/Roulette.html",
    quote="When ρ is piecewise continuously differentiable, the arc lengths of wheel and road between "
    "corresponding contact points are equal as a consequence of no slipping.",
)
_POLAR = Source(
    cite="E. W. Weisstein, “Reuleaux Polygon”, MathWorld (citing J. M., Wolfram Community, 2019)",
    url="https://mathworld.wolfram.com/ReuleauxPolygon.html",
    quote="For the regular construction, let n ≥ 3 be odd and place the vertices of a regular polygon of unit "
    "circumradius at angles 2πk/n, for k = 0, ..., n − 1. The Reuleaux polygon is the intersection of the closed "
    "disks centered at these vertices with radius w = 2cos(π/(2n)), the longest chord between vertices. In polar "
    "coordinates, put δ = θ − π − (2π/n)⌊n(θ − π)/(2π) + 1/2⌋. Then the boundary has radial coordinate "
    "r(θ) = √(w² − sin²δ) − cos δ.",
)

#: The page's roller: a Reuleaux triangle 20 cm wide; and its pentagon.
_TRIANGLE = engine.Roller()
_PENTAGON = engine.Roller(shape="pentagon")

#: Points of the outline the chords and the shoelace run through: 10,000 per arc.
_OUTLINE_POINTS = 30000
#: Pushes of the board over one turn of the roller the page is read at; and
#: directions MathWorld's r(θ) is scanned at, a multiple of 2n for n = 3 and 5,
#: so the corners and the arcs' middles are among them.
_PUSHES = 6000
_DIRECTIONS = 60000

_M_TO_CM = 100.0


def _perimeter_drawn_cm(r: engine.Roller) -> float:
    """The outline the page draws, its length summed over short chords: no
    arc formula, only the points."""
    points = engine.outline(r, _OUTLINE_POINTS)
    count = len(points)
    return sum(math.dist(points[i], points[(i + 1) % count]) for i in range(count)) * _M_TO_CM


def _area_drawn_cm2(r: engine.Roller) -> float:
    """The outline the page draws, its area by the shoelace formula."""
    points = engine.outline(r, _OUTLINE_POINTS)
    count = len(points)
    twice = sum(
        points[i][0] * points[(i + 1) % count][1] - points[(i + 1) % count][0] * points[i][1] for i in range(count)
    )
    return twice / 2 * _M_TO_CM**2


def _turn(r: engine.Roller) -> list[engine.Pose]:
    """The roller under the board, pushed through one whole turn: 2π·w."""
    full = 2 * math.pi * r.width_m
    return [engine.pose(r, full * i / _PUSHES) for i in range(_PUSHES + 1)]


def _board_furthest_cm(r: engine.Roller) -> float:
    """The board's height over the turn, at the place it strays furthest from the width."""
    heights = [p.board_m * _M_TO_CM for p in _turn(r)]
    return max(heights, key=lambda h: abs(h - r.width_m * _M_TO_CM))


def _advance_cm(r: engine.Roller) -> float:
    """How far the roller's centre has come along the ground after one turn."""
    poses = _turn(r)
    return (poses[-1].centre_x_m - poses[0].centre_x_m) * _M_TO_CM


def _bob_engine_cm(r: engine.Roller) -> float:
    """The centre's height over the turn, highest less lowest."""
    heights = [p.centre_m for p in _turn(r)]
    return (max(heights) - min(heights)) * _M_TO_CM


def _bob_hand_cm(r: engine.Roller, n: int) -> float:
    """MathWorld's r(θ) for the Reuleaux polygon of unit circumradius, scanned
    round: rolling, the centre stands as high above the ground as the outline
    reaches from it straight down, so it rises and falls by the farthest
    reach less the nearest. Scaled from MathWorld's width 2·cos(π/(2n)) to
    the roller's."""
    w = 2 * math.cos(math.pi / (2 * n))
    reach = []
    for i in range(_DIRECTIONS):
        theta = 2 * math.pi * i / _DIRECTIONS
        delta = theta - math.pi - 2 * math.pi / n * math.floor(n * (theta - math.pi) / (2 * math.pi) + 0.5)
        reach.append(math.sqrt(w * w - math.sin(delta) ** 2) - math.cos(delta))
    return (max(reach) - min(reach)) * r.width_m / w * _M_TO_CM


def _setting(r: engine.Roller) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the roller and its width."""
    return {"shape": r.shape, "width_m": r.width_m}


CASES: tuple[Case, ...] = (
    Case(
        key="perimeter",
        unit="cm",
        expected=lambda: math.pi * _TRIANGLE.width_m * _M_TO_CM,
        measured=lambda: _perimeter_drawn_cm(_TRIANGLE),
        # Each chord falls short of its arc by w·Δφ³/24: 5·10⁻¹⁰ of the length.
        tolerance=1e-9,
        sources=(_BARBIER, _BARBIER_EXAMPLES),
        setting=_setting(_TRIANGLE),
    ),
    Case(
        key="area",
        unit="cm²",
        expected=lambda: (math.pi - math.sqrt(3)) / 2 * (_TRIANGLE.width_m * _M_TO_CM) ** 2,
        measured=lambda: _area_drawn_cm2(_TRIANGLE),
        # The polygon misses a sliver of each arc, w²·Δφ³/12 a chord: 4·10⁻⁹ of the area.
        tolerance=1e-8,
        sources=(_AREA, _AREA_MATHWORLD),
        setting=_setting(_TRIANGLE),
    ),
    Case(
        key="level",
        unit="cm",
        expected=lambda: _TRIANGLE.width_m * _M_TO_CM,
        measured=lambda: _board_furthest_cm(_TRIANGLE),
        # Two heights that cancel to a last bit.
        tolerance=1e-12,
        sources=(_WIDTH, _ROLLERS),
        setting=_setting(_TRIANGLE),
    ),
    Case(
        key="turn",
        unit="cm",
        expected=lambda: math.pi * _PENTAGON.width_m * _M_TO_CM,
        measured=lambda: _advance_cm(_PENTAGON),
        # A sum of ten arcs and two offsets: a few last bits.
        tolerance=1e-12,
        sources=(_BARBIER, _BARBIER_EXAMPLES, _NO_SLIP),
        derived=True,
        setting=_setting(_PENTAGON),
    ),
    Case(
        key="centre",
        unit="cm",
        expected=lambda: _bob_hand_cm(_TRIANGLE, 3),
        measured=lambda: _bob_engine_cm(_TRIANGLE),
        # Both find the extremes exactly among their places; the difference of
        # two heights some three times the bob: a few last bits of it.
        tolerance=1e-12,
        sources=(_POLAR, _ROLLERS),
        derived=True,
        setting=_setting(_TRIANGLE),
    ),
    Case(
        key="pentagon",
        unit="cm",
        expected=lambda: _bob_hand_cm(_PENTAGON, 5),
        measured=lambda: _bob_engine_cm(_PENTAGON),
        tolerance=1e-12,
        sources=(_POLAR, _ROLLERS),
        derived=True,
        setting=_setting(_PENTAGON),
    ),
)
