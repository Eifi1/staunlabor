"""The cube through the cube, checked: the cube seen along its diagonal, a
regular hexagon of side √(2/3); the largest square in it, Wallis's √6 − √2;
Nieuwland's square through four points three quarters along the edges,
3√2/4; and Steininger and Yurkevich's published passages for the tetrahedron,
the octahedron and the dodecahedron, against their own definition worked by
hand and the Nieuwland numbers their table states.

The task's references were written from memory. Wikipedia's "Prince Rupert's
cube" holds (read from its wikitext); Jerrard, Wetzel and Yuan's "Platonic
passages" (*Math. Mag.* 90 (2017), 87–98, DOI 10.4169/math.mag.90.2.87) is
behind a paywall and was not read: its lower bounds for the five solids are
quoted as Steininger and Yurkevich's Table 1 gives them. Their *Math. Comp.*
paper and Bezdek, Guan, Hujter and Joós's *Monthly* paper were read from their
arXiv sources; the 2025 preprint (arXiv 2508.18475) holds as the task gives it.

What is measured is what the page shows: :func:`figures` at the passages its
buttons set (:func:`wallis`, :func:`nieuwland`, :func:`published`). The
expected values are the sources' formulas by hand: for the published passages
the definition itself, the corners projected with the source's ``M(θ, φ)``,
the shadow wrapped as a gift (not the engine's monotone chain), and the largest
copy halved for by a plain containment test (not the engine's closed form).
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rupert as engine

_URL_WIKI = "https://en.wikipedia.org/wiki/Prince_Rupert%27s_cube"
_URL_SY = "https://arxiv.org/abs/2112.13754"
_URL_BGHJ = "https://arxiv.org/abs/2111.03817"
_CITE_SY = (
    "J. Steininger, S. Yurkevich, “An algorithmic approach to Rupert's problem”, Math. Comp. 92 (2023), "
    "1905–1929, DOI 10.1090/mcom/3831 (arXiv 2112.13754v2)"
)

_HEXAGON = Source(
    cite=f"{_CITE_SY}, §1",
    url=_URL_SY,
    quote="An elegant and simple way to see why this assertion is true is presented in Figure 1; indeed, it is easy "
    "to verify that the projection of the unit cube in the direction of a main diagonal yields a regular hexagon of "
    "side length √(2/3) and the unit square (a different projection of the cube) fits inside that hexagon.",
)
_WALLIS_WIKI = Source(
    cite="Wikipedia, “Prince Rupert's cube”, §History",
    url=_URL_WIKI,
    quote="Wallis assumed that the hole would be parallel to a space diagonal of the cube. The projection of the "
    "cube onto a plane perpendicular to this diagonal is a regular hexagon, and the best hole parallel to the "
    "diagonal can be found by drawing the largest possible square that can be inscribed into this hexagon.",
)
_WALLIS_SY = Source(
    cite=f"{_CITE_SY}, §1, footnote 1",
    url=_URL_SY,
    quote="The side length of the blue square in Figure 1 is at most √6 − √2 ≈ 1.0353.",
)
_NIEUWLAND_WIKI = Source(
    cite="Wikipedia, “Prince Rupert's cube”, §Solution",
    url=_URL_WIKI,
    quote="Place two points on two adjacent edges of a unit cube, each at a distance of 3/4 from the point where the "
    "two edges meet, and two more points symmetrically on the opposite face of the cube. Then these four points form "
    "a square with side length 3√2/4 ≈ 1.0606601. … Extruding the square in both directions perpendicularly to "
    "itself forms the hole through which a cube larger than the original one, up to side length (3√2)/4, may pass.",
)
_NIEUWLAND_BGHJ = Source(
    cite="A. Bezdek, Z. Guan, M. Hujter, A. Joós, “Cubes and boxes have Rupert's passages in every nontrivial "
    "direction”, Amer. Math. Monthly 128 (2021), 534–542 (arXiv 2111.03817), §1",
    url=_URL_BGHJ,
    quote="On Figure 1b the four points marked by dots partition their edges in the ratio 1 : 3. Repeated use of "
    "Pythagorean theorem reveals that these four points form a square of edge length 3√2/4 = 1.06… allowing to cut "
    "a suitable perpendicular passage.",
)
_DEFINITION = Source(
    cite=f"{_CITE_SY}, §2, the projection and the definition of the Nieuwland number",
    url=_URL_SY,
    quote="M_{θ,φ} := ( −sin(θ) cos(θ) 0 ; −cos(θ)cos(φ) −sin(θ)cos(φ) sin(φ) ). … The Nieuwland number ν = ν(P) "
    "of a polyhedron P is the supremum over all μ ∈ ℝ for which there exist x, y ∈ ℝ, α, θ₁, θ₂ ∈ [0, 2π) and "
    "φ₁, φ₂ ∈ [0, π] such that (T_{x,y} ∘ R_α ∘ M_{θ₁,φ₁})(μP) ⊂ M_{θ₂,φ₂}(P)°.",
)
_TABLE = Source(
    cite=f"{_CITE_SY}, §5 (appendix), Table 3 (solutions) and Table 4 (coordinates)",
    url=_URL_SY,
    quote="Nr. | Name of solid | x | y | α | θ₁ | φ₁ | θ₂ | φ₂ | μ(v, P) … 1. | Tetrahedron | 0.1788244 | -0.0976062 | "
    "1.0372426 | 5.3278439 | 1.5713832 | 3.9444529 | 0.9501339 | 1.014473 … 3. | Octahedron | 0 | 0 | 3.1415873 | "
    "5.4977985 | 1.9105975 | 6.2808288 | 1.5701448 | 1.060640 … 4. | Dodecahedron | 0 | 0 | 1.0378047 | 0.8553414 | "
    "2.108091 | 4.918788 | 2.0545287 | 1.010818 … 1. Tetrahedron: (±1, ±1, ±1) with an even number of “−” signs … "
    "3. Octahedron: all permutations of (0, 0, ±1) … 4. Dodecahedron: (±1, ±1, ±1) and all even permutations of "
    "(0, ±Φ⁻¹, ±Φ)",
)
_LOWER = Source(
    cite=f"{_CITE_SY}, §4.2, Table 1",
    url=_URL_SY,
    quote="Name of solid | Old best μ | New best μ | Improvement … Tetrahedron | 1.004 235 | 1.014 473 | 3.42 … "
    "Octahedron | 1.060 660 | 1.060 640 | -- … Dodecahedron | 1.005 882 | 1.010 818 | 1.84 … The old best lower "
    "bounds for the Nieuwland numbers are taken from [JeWeYu17] and [ChYaZa18].",
)

#: The golden ratio, written out again.
_PHI = (1 + math.sqrt(5)) / 2

#: The source's corners, written out again from its Table 4.
_CORNERS = {
    "tetrahedron": [(1, 1, 1), (1, -1, -1), (-1, 1, -1), (-1, -1, 1)],
    "octahedron": [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)],
    "dodecahedron": [(x, y, z) for x in (1, -1) for y in (1, -1) for z in (1, -1)]
    + [(0, a / _PHI, b * _PHI) for a in (1, -1) for b in (1, -1)]
    + [(a / _PHI, b * _PHI, 0) for a in (1, -1) for b in (1, -1)]
    + [(b * _PHI, 0, a / _PHI) for a in (1, -1) for b in (1, -1)],
}

#: The source's Table 3 rows, written out again: x, y, α, θ₁, φ₁, θ₂, φ₂.
_ROWS = {
    "tetrahedron": (0.1788244, -0.0976062, 1.0372426, 5.3278439, 1.5713832, 3.9444529, 0.9501339),
    "octahedron": (0.0, 0.0, 3.1415873, 5.4977985, 1.9105975, 6.2808288, 1.5701448),
    "dodecahedron": (0.0, 0.0, 1.0378047, 0.8553414, 2.108091, 4.918788, 2.0545287),
}


def _seen(corners: list[tuple[float, float, float]], theta: float, phi: float) -> list[tuple[float, float]]:
    """The source's ``M_{θ,φ}`` applied to every corner."""
    return [
        (
            -math.sin(theta) * x + math.cos(theta) * y,
            -math.cos(theta) * math.cos(phi) * x - math.sin(theta) * math.cos(phi) * y + math.sin(phi) * z,
        )
        for x, y, z in corners
    ]


def _wrapped(points: list[tuple[float, float]]) -> list[tuple[float, float]]:
    """The outline by gift wrapping, anticlockwise: from the leftmost point,
    each next point the one every other lies to the left of."""
    start = min(points)
    out, here = [], start
    while True:
        out.append(here)
        best = points[0] if points[0] != here else points[1]
        for p in points:
            turn = (best[0] - here[0]) * (p[1] - here[1]) - (best[1] - here[1]) * (p[0] - here[0])
            if turn < 0 or (turn == 0 and math.dist(here, p) > math.dist(here, best)):
                best = p
        here = best
        if here == start or len(out) > len(points):
            return out


def _inside(point: tuple[float, float], outline: list[tuple[float, float]]) -> bool:
    """Strictly left of every side of the anticlockwise outline."""
    for k, a in enumerate(outline):
        b = outline[(k + 1) % len(outline)]
        if (b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0]) <= 0:
            return False
    return True


def _by_definition(solid: str) -> float:
    """The largest ``μ`` for which every corner of ``T_{x,y} R_α M_{θ₁,φ₁}(μP)``
    lies inside the shadow ``M_{θ₂,φ₂}(P)``, halved for 60 times between ½ and 2."""
    x, y, alpha, t1, p1, t2, p2 = _ROWS[solid]
    corners = _CORNERS[solid]
    outline = _wrapped(_seen(corners, t2, p2))
    copy = _seen(corners, t1, p1)

    def fits(mu: float) -> bool:
        return all(
            _inside(
                (
                    mu * (math.cos(alpha) * a - math.sin(alpha) * b) + x,
                    mu * (math.sin(alpha) * a + math.cos(alpha) * b) + y,
                ),
                outline,
            )
            for a, b in copy
        )

    lo, hi = 0.5, 2.0
    for _ in range(60):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if fits(mid) else (lo, mid)
    return lo


def _published_scale(solid: str) -> float:
    """The page's largest copy at the source's passage, as its button sets it."""
    return engine.figures(engine.published(solid)).scale


def _setting(p: engine.Passage) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the solid, both views, the turn and the shift."""
    return {
        "solid": p.solid,
        "theta_deg": p.theta_deg,
        "phi_deg": p.phi_deg,
        "copy_theta_deg": p.copy_theta_deg,
        "copy_phi_deg": p.copy_phi_deg,
        "turn_deg": p.turn_deg,
        "shift_x": p.shift_x,
        "shift_y": p.shift_y,
    }


def _hexagon_side() -> float:
    """The page's shadow along the diagonal: its first side, as a share of the edge."""
    outline = engine.figures(engine.wallis()).outer
    return math.dist(outline[0], outline[1]) / engine.edge_length("cube")


CASES: tuple[Case, ...] = (
    Case(
        key="hexagon",
        unit="",
        # √(2/3) = 0.81650 of the edge.
        expected=lambda: math.sqrt(2 / 3),
        measured=_hexagon_side,
        # The shadow's corners lie on a grid of 2⁻⁴⁰: a part in 10¹² at most.
        tolerance=1e-9,
        sources=(_HEXAGON, _WALLIS_WIKI),
        setting=_setting(engine.wallis()),
    ),
    Case(
        key="wallis",
        unit="",
        # √6 − √2 = 1.03528: the largest square in the hexagon, 3.5 % larger than the cube.
        expected=lambda: math.sqrt(6) - math.sqrt(2),
        measured=lambda: engine.figures(engine.wallis()).best_scale,
        tolerance=1e-9,
        sources=(_WALLIS_WIKI, _WALLIS_SY),
        setting=_setting(engine.wallis()),
    ),
    Case(
        key="nieuwland",
        unit="",
        # √((3/4)² + (3/4)²) = 3√2/4 = 1.06066: the square's side, Pythagoras on two edges' three quarters.
        expected=lambda: math.sqrt((3 / 4) ** 2 + (3 / 4) ** 2),
        measured=lambda: engine.figures(engine.nieuwland()).best_scale,
        tolerance=1e-9,
        sources=(_NIEUWLAND_WIKI, _NIEUWLAND_BGHJ),
        setting=_setting(engine.nieuwland()),
    ),
    Case(
        key="tetrahedron",
        unit="",
        # The definition by hand at the table's row: 1.0144731, the table's 1.014473.
        expected=lambda: _by_definition("tetrahedron"),
        measured=lambda: _published_scale("tetrahedron"),
        # Halved 60 times and the grid's part in 10¹²: rounding only.
        tolerance=1e-9,
        sources=(_DEFINITION, _TABLE, _LOWER),
        setting=_setting(engine.published("tetrahedron")),
    ),
    Case(
        key="octahedron",
        unit="",
        # The definition by hand at the table's row: 1.0606409, the table's 1.060640.
        expected=lambda: _by_definition("octahedron"),
        measured=lambda: _published_scale("octahedron"),
        tolerance=1e-9,
        sources=(_DEFINITION, _TABLE, _LOWER),
        setting=_setting(engine.published("octahedron")),
    ),
    Case(
        key="dodecahedron",
        unit="",
        # The definition by hand at the table's row: 1.0108181, the table's 1.010818.
        expected=lambda: _by_definition("dodecahedron"),
        measured=lambda: _published_scale("dodecahedron"),
        tolerance=1e-9,
        sources=(_DEFINITION, _TABLE, _LOWER),
        setting=_setting(engine.published("dodecahedron")),
    ),
)
