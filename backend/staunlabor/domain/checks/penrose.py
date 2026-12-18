"""Kites and darts, checked: the kites per dart after five cuts of the sun and of
the star against the substitution matrix's power with Fibonacci's numbers;
after seven cuts against the golden ratio, by way of de Bruijn's rhombs
(derived); the kite's area over the dart's against the golden ratio; the
seven ways tiles meet at a vertex; and every dart's notch filled by two kites.

The plan's references were written from memory: Penrose's own 1974 paper
(*Bull. Inst. Math. Appl.* 10, 266ff) and Gardner's column of January 1977
(*Scientific American* 236, 110–121) could not be read; Wikipedia's article
cites Gardner's reprint (1997) for every statement quoted here, and the quotes
are Wikipedia's. De Bruijn (1981) was read in the scan of the Proceedings,
Austin's columns for the American Mathematical Society (2005) in the Internet
Archive's copies (the society's site refuses automated reads). Grünbaum and
Shephard's *Tilings and Patterns* was not read.

There is no time loop: the page draws the browser port (``simulate/penrose.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine the port copies: its cuts, counted (:func:`figures`), its tiles'
areas (:func:`tile_area`), and its vertices (:func:`corner_patterns`,
:func:`notches_filled`). The expected values are worked by hand from the
sources' formulas: Fibonacci's numbers added up here, never the engine's
matrix.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import penrose as engine

_URL_WIKI = "https://en.wikipedia.org/wiki/Penrose_tiling"
_CITE_WIKI = "Wikipedia, “Penrose tiling” (revision of 29 October 2026)"

_MATRIX = Source(
    cite=f"{_CITE_WIKI}, §Robinson triangle decompositions",
    url=_URL_WIKI,
    quote="The number of kites and darts in the n-th iteration of the construction is determined by the n-th power "
    "of the substitution matrix: (2 1; 1 1)^n = (F_{2n+1} F_{2n}; F_{2n} F_{2n−1}), where F_n is the n-th Fibonacci "
    "number. The ratio of numbers of kites to darts in any sufficiently large P2 Penrose tiling pattern therefore "
    "approximates to the golden ratio φ.",
)
_KITE_RULE = Source(
    cite=f"{_CITE_WIKI}, §Robinson triangle decompositions",
    url=_URL_WIKI,
    quote="The matching rules force a particular substitution: the two A_L tiles in a φA_L tile must form a kite, "
    "and thus a kite decomposes into two kites and a two half-darts, and a dart decomposes into a kite and two "
    "half-darts.",
)
_SUN_STAR = Source(
    cite=f"{_CITE_WIKI}, §Golden ratio and local pentagonal symmetry",
    url=_URL_WIKI,
    quote="There are only two Penrose tilings (of each type) with global pentagonal symmetry: for the P2 tiling by "
    "kites and darts, the center point is either a “sun” or “star” vertex.",
)
_AREAS = Source(
    cite=f"{_CITE_WIKI}, §Golden ratio and local pentagonal symmetry",
    url=_URL_WIKI,
    quote="Several properties and common features of the Penrose tilings involve the golden ratio φ = (1+√5)/2 "
    "(approximately 1.618). … In both the P2 and P3 tilings, the ratio of the area of the larger Robinson triangle "
    "to the smaller one is φ:1, hence so are the ratios of the areas of the kite to the dart, and of the thick "
    "rhomb to the thin rhomb.",
)
_TILES = Source(
    cite=f"{_CITE_WIKI}, §Kite and dart tiling (P2)",
    url=_URL_WIKI,
    quote="The kite is a quadrilateral whose four interior angles are 72, 72, 72, and 144 degrees. … The dart is a "
    "non-convex quadrilateral whose four interior angles are 36, 72, 36, and 216 degrees.",
)
_SEVEN = Source(
    cite=f"{_CITE_WIKI}, §Kite and dart tiling (P2), after Gardner 1997, pp. 10–11",
    url=_URL_WIKI,
    quote="In fact, there are only seven possible ways for the tiles to meet at a vertex; two of these figures – "
    "namely, the “star” (top left) and the “sun” (top right) – have 5-fold dihedral symmetry (by rotations and "
    "reflections), while the remainder have a single axis of reflection (vertical in the image).",
)
_ACE = Source(
    cite=f"{_CITE_WIKI}, §Kite and dart tiling (P2), after Gardner 1997, p. 8",
    url=_URL_WIKI,
    quote="These rules often force the placement of certain tiles: for example, the concave vertex of any dart is "
    "necessarily filled by two kites. The corresponding figure (center of the top row in the lower image on the "
    "left) is called an “ace” by Conway; although it looks like an enlarged kite, it does not tile in the same way.",
)
_DE_BRUIJN = Source(
    cite="N. G. de Bruijn, “Algebraic theory of Penrose’s non-periodic tilings of the plane. I”, Indagationes "
    "Mathematicae (Proceedings) 84 (1), 39–52, 1981, §2, p. 43",
    url="https://doi.org/10.1016/1385-7258(81)90016-0",
    quote="From an AR-pattern we get a kite-and-dart pattern as indicated in figure 4 (where all angles are multiples "
    "of 36°). The thick rhombus becomes a dart plus two half kites, the thin rhombus becomes two half kites.",
)
_AUSTIN = Source(
    cite="D. Austin, “Penrose Tilings Tied up in Ribbons”, Feature Column, American Mathematical Society, December "
    "2005, §The pentagrid method",
    url="https://www.ams.org/featurecolumn/archive/ribbons.html",
    quote="However, we will see that the ratio of the number of thick rhombs to the number of thin rhombs is equal to "
    "the golden ratio τ ≈ 1.618... . In other words, it takes about 60% more thick rhombs than thin ones to "
    "construct a Penrose tiling.",
)

#: The sun is ten half kites, the star ten half darts.
_HALVES = 10


def _fibonacci(n: int) -> int:
    """``F_n``: 1, 1, 2, 3, 5 … from ``F_1 = F_2 = 1``, added up."""
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a


def _kites_per_dart(start: str, n: int) -> float:
    """The source's ``Mⁿ`` applied to the start, ten half kites (the sun) or ten
    half darts (the star): ``10·F₂ₙ₊₁ : 10·F₂ₙ`` and ``10·F₂ₙ : 10·F₂ₙ₋₁``."""
    if start == "sun":
        return (_HALVES * _fibonacci(2 * n + 1)) / (_HALVES * _fibonacci(2 * n))
    return (_HALVES * _fibonacci(2 * n)) / (_HALVES * _fibonacci(2 * n - 1))


def _golden() -> float:
    """``φ = (1 + √5)/2``."""
    return (1 + math.sqrt(5)) / 2


def _from_rhombs() -> float:
    """De Bruijn's rhombs into kites and darts: a thick one gives a dart and a
    kite (two halves), a thin one a kite (two halves); with Austin's
    ``thick : thin = τ``, kites per dart ``(τ + 1)/τ = 1 + 1/τ``."""
    tau = _golden()
    return (tau + 1) / tau


def _setting(start: str, steps: int) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the start and the cuts."""
    return {"start": start, "steps": float(steps)}


CASES: tuple[Case, ...] = (
    Case(
        key="sun_five",
        unit="",
        # M⁵·(10, 0) = (10·F₁₁, 10·F₁₀) = (890, 550): 89/55 = 1.6181818.
        expected=lambda: _kites_per_dart("sun", 5),
        measured=lambda: engine.figures("sun", 5).kites_per_dart or 0.0,
        # Whole numbers on both sides: one half tile more or less would move
        # the ratio by 1/550, 2·10⁻³; what is left is rounding.
        tolerance=1e-9,
        sources=(_MATRIX, _KITE_RULE, _SUN_STAR),
        setting=_setting("sun", 5),
    ),
    Case(
        key="star_five",
        unit="",
        # M⁵·(0, 10) = (10·F₁₀, 10·F₉) = (550, 340): 55/34 = 1.6176471, below φ.
        expected=lambda: _kites_per_dart("star", 5),
        measured=lambda: engine.figures("star", 5).kites_per_dart or 0.0,
        # As above: one half tile is 1/340 of the darts.
        tolerance=1e-9,
        sources=(_MATRIX, _KITE_RULE, _SUN_STAR),
        setting=_setting("star", 5),
    ),
    Case(
        key="golden",
        unit="",
        # 1 + 1/τ = τ = 1.6180340; the sun cut seven times, 6100 : 3770.
        expected=_from_rhombs,
        measured=lambda: engine.figures("sun", engine.MOST_STEPS).kites_per_dart or 0.0,
        # Seven cuts leave F₁₅/F₁₄ − φ = ψ¹⁴/F₁₄ (Binet's formula, ψ = −1/φ):
        # 3.1·10⁻⁶ above φ, 1.9·10⁻⁶ of it; one half tile more or less in
        # 3770 would move the ratio by 2·10⁻⁴ of it.
        tolerance=1e-5,
        sources=(_DE_BRUIJN, _AUSTIN, _MATRIX),
        derived=True,
        setting=_setting("sun", engine.MOST_STEPS),
    ),
    Case(
        key="area",
        unit="",
        # φ = 1.6180340: the kite 0.58779, the dart 0.36327 with long sides of 1.
        expected=_golden,
        measured=lambda: engine.tile_area(engine.KITE) / engine.tile_area(engine.DART),
        # Exact points; the areas by the shoelace in floating point.
        tolerance=1e-12,
        sources=(_AREAS, _TILES),
        setting=_setting("sun", 0),
    ),
    Case(
        key="seven",
        unit="",
        # The sun cut five times: 681 inner vertices, seven ways.
        expected=lambda: 7.0,
        measured=lambda: float(engine.corner_patterns("sun", 5)),
        # A count: a wrong cut would show an eighth way, a rhomb's.
        tolerance=1e-9,
        sources=(_SEVEN, _KITE_RULE),
        setting=_setting("sun", 5),
    ),
    Case(
        key="ace",
        unit="",
        # The sun cut five times: 265 notches inside, 265 with two kites.
        expected=lambda: 1.0,
        measured=lambda: _filled_share("sun", 5),
        # A share of whole numbers: one notch with a kite's tail would make it
        # 264/265, 4·10⁻³ off.
        tolerance=1e-9,
        sources=(_ACE, _TILES),
        setting=_setting("sun", 5),
    ),
)


def _filled_share(start: str, steps: int) -> float:
    notches, filled = engine.notches_filled(start, steps)
    return filled / notches
