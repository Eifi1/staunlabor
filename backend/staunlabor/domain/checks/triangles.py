"""One shadow for every triangle, checked: the plane held parallel to the wall
cuts the light by the intercept theorem; the long, thin triangle's pose with its
tip by the lamp against Grunert's quartic, as Haralick and his co-authors give
it, solved here by hand; the right-angled triangle's two poses counted from the
same quartic; the equilateral triangle's tilted poses worked by hand from the
law of cosines; and on the thin triangle's side the cross-ratio kept and the
midpoint not.

The plan's references were written from memory. Coxeter's *Projective Geometry*
and Hilbert and Cohn-Vossen were not read (no copy online but loans); Grunert's
paper (*Archiv der Mathematik und Physik* 1, 1841, 238–248) was not found online
and is quoted as Haralick, Lee, Ottenberg and Nölle (1994) give it, from their
own copy of the paper (haralick.org); the coefficients of the quartic are read
from its page 334. Gao and co-authors' classification (2003) is behind a
paywall; Wikipedia's "Perspective-n-Point" names it.

What is measured is what the page shows: the plane's cut and the held triangle's
corners as :func:`figures` lays it in, at the poses "Find the pose" sets
(:func:`poses`). The expected values are the sources' formulas worked by hand
from the page's lamp and triangles, written out again here, never the engine's:
the hand's quartic is a different equation from the page's (in ``v = s₃/s₁``,
not in the angle ``φ`` the page walks), found by a scan of its own.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import central_projection as engine

_URL_PNP = "https://en.wikipedia.org/wiki/Perspective-n-Point"
_URL_HARALICK = "https://doi.org/10.1007/BF02028352"
_URL_CROSS = "https://en.wikipedia.org/wiki/Cross-ratio"
_URL_ZENTRAL = "https://de.wikipedia.org/wiki/Zentralprojektion"

_P3P = Source(
    cite="Wikipedia, “Perspective-n-Point”, §P3P",
    url=_URL_PNP,
    quote="However, with just three point correspondences, P3P yields up to four real, geometrically feasible "
    "solutions. … Let P be the center of projection for the camera, A, B, and C be 3D world points with "
    "corresponding images points u, v, and w. Let X = |PA|, Y = |PB|, Z = |PC|, α = ∠BPC, β = ∠APC, γ = ∠APB, "
    "p = 2cos α, q = 2cos β, r = 2cos γ, a′ = |AB|, b′ = |BC|, c′ = |AC|. This forms triangles PBC, PAC, and PAB "
    "from which we obtain a sufficient equation system for P3P: Y² + Z² − YZp − b′² = 0, "
    "Z² + X² − XZq − c′² = 0, X² + Y² − XYr − a′² = 0.",
)
_HARALICK_PROBLEM = Source(
    cite="R. M. Haralick, C.-N. Lee, K. Ottenberg, M. Nölle, “Review and analysis of solutions of the three point "
    "perspective pose estimation problem”, Int. J. Computer Vision 13 (3), 331–356 (1994), §1 and §2",
    url=_URL_HARALICK,
    quote="Given the perspective projection of three points constituting the vertices of a known triangle in 3D "
    "space, it is possible to determine the position of each of the vertices. There may be as many as four "
    "possible solutions for point positions in front of the center of perspectivity and four corresponding "
    "solutions whose point positions are behind the center of perspectivity. … Let the known side lengths of the "
    "triangle be a = ‖p₂ − p₃‖, b = ‖p₁ − p₃‖, c = ‖p₁ − p₂‖. We take the origin of the camera coordinate frame "
    "to be the center of perspectivity and the image projection plane to be a distance f in front of the center "
    "of perspectivity. … By the perspective equations, uᵢ = f xᵢ/zᵢ, vᵢ = f yᵢ/zᵢ. … Let the angles at the "
    "center of perspectivity opposite sides a, b, c be α, β, and γ.",
)
_GRUNERT = Source(
    cite="Haralick, Lee, Ottenberg & Nölle (1994), §3 “Grunert’s Solution”, eqs. (1)–(9), after J. A. Grunert, "
    "“Das Pothenotische Problem in erweiterter Gestalt nebst über seine Anwendungen in der Geodäsie”, Grunerts "
    "Archiv für Mathematik und Physik 1, 238–248 (1841)",
    url=_URL_HARALICK,
    quote="Grunert proceeded in the following way. By the law of cosines, s₂² + s₃² − 2s₂s₃ cos α = a² (1) "
    "s₁² + s₃² − 2s₁s₃ cos β = b² (2) s₁² + s₂² − 2s₁s₂ cos γ = c² (3) Let s₂ = us₁ and s₃ = vs₁. (4) … "
    "s₁² = b²/(1 + v² − 2v cos β) … (5) … u = ((−1 + (a² − c²)/b²) v² − 2((a² − c²)/b²) cos β v + 1 + "
    "(a² − c²)/b²)/(2(cos γ − v cos α)) (8) This expression for u can then be substituted back into the equation "
    "(6) to obtain a fourth order polynomial in v. A₄v⁴ + A₃v³ + A₂v² + A₁v + A₀ = 0 (9) where "
    "A₄ = ((a² − c²)/b² − 1)² − (4c²/b²) cos²α, "
    "A₃ = 4[((a² − c²)/b²)(1 − (a² − c²)/b²) cos β − (1 − (a² + c²)/b²) cos α cos γ + 2(c²/b²) cos²α cos β], "
    "A₂ = 2[((a² − c²)/b²)² − 1 + 2((a² − c²)/b²)² cos²β + 2((b² − c²)/b²) cos²α − 4((a² + c²)/b²) cos α cos β "
    "cos γ + 2((b² − a²)/b²) cos²γ], "
    "A₁ = 4[−((a² − c²)/b²)(1 + (a² − c²)/b²) cos β + (2a²/b²) cos²γ cos β − (1 − ((a² + c²)/b²)) cos α cos γ], "
    "A₀ = (1 + (a² − c²)/b²)² − (4a²/b²) cos²γ. This fourth order polynomial equation can have as many as four "
    "real roots. By equation (8), to every solution for v there will be a corresponding solution for u. Then "
    "having values for u and v it is an easy matter to determine a value for s₁ from equation (5). The values "
    "for s₂ and s₃ are immediately determined from equation (4). Most of the time it gives two solutions "
    "(Wolfe et al. 1991).",
)
_INTERCEPT = Source(
    cite="Wikipedia, “Intercept theorem”, §Formulation of the theorem and §Extensions and conclusions",
    url="https://en.wikipedia.org/wiki/Intercept_theorem",
    quote="The ratio of the two segments on the same ray starting at S equals the ratio of the segments on the "
    "parallels: |SA|/|SB| = |SC|/|SD| = |AC|/|BD| … If there are more than two rays starting at S or more than two "
    "lines intersecting at S, then each parallel contains more than one line segment and the ratio of two line "
    "segments on one parallel equals the ratio of the according line segments on the other parallel.",
)
_CROSS = Source(
    cite="Wikipedia, “Cross-ratio”, introduction and §Projective geometry",
    url=_URL_CROSS,
    quote="Given four points A, B, C, D on a line, their cross ratio is defined as (A,B;C,D) = (AC·BD)/(BC·AD) "
    "where an orientation of the line determines the sign of each distance … if L and L′ are two lines not "
    "passing through Q then the perspective transformation from L to L′ with the center Q is a projective "
    "transformation that takes the quadruple {Pᵢ} of points on L into the quadruple {Pᵢ′} of points on L′. "
    "Therefore, the invariance of the cross-ratio under projective automorphisms of the line implies (in fact, is "
    "equivalent to) the independence of the cross-ratio of the four collinear points {Pᵢ} on the lines {Lᵢ} from "
    "the choice of the line that contains them.",
)
_ZENTRAL = Source(
    cite="Wikipedia (de), „Zentralprojektion“, §Bezeichnungen und §Projektionsformeln",
    url=_URL_ZENTRAL,
    quote="Allerdings lassen sich Längen aus einer Zentralprojektion oder auch nur Verhältnisse von Längen nicht "
    "ablesen. Denn im Gegensatz zur Parallelprojektion, die verhältnistreu ist, bleibt bei einer "
    "Zentralprojektion nur das Doppelverhältnis (Verhältnis von Verhältnissen) invariant. … Zentralprojektion in "
    "dem System (H; e₁, e₂, n₀) auf die x̄-ȳ-Ebene: p̄ = (x̄, ȳ, z̄) → (x̄/(1 − z̄/d), ȳ/(1 − z̄/d))",
)

#: The page's wall and triangles, written out again from the page's words, not
#: taken from the engine: the wall's triangles 40 cm a side, the lamp 2 m from
#: the wall; the long, thin triangle 15, 60 and 60 cm, the right-angled one 50,
#: 40 and 30 cm, the equilateral one 40 cm.
_SIDE_M = 0.40
_LAMP_M = 2.0
_THIN = (0.15, 0.60, 0.60)
_RIGHT = (0.50, 0.40, 0.30)
#: The plane at the start: parallel to the wall, 1 m from the lamp.
_HALFWAY_M = 1.0
#: The hand's scan of the quartic: v = s₃/s₁ from naught to 50 in steps of 10⁻³.
_V_MOST = 50.0
_V_STEPS = 50_000


def _r_m() -> float:
    """From the middle of the wall's triangle to a corner, ``R = s/√3``."""
    return _SIDE_M / math.sqrt(3.0)


def _ell_m() -> float:
    """From the lamp to each corner of the wall's triangle, ``√(H² + R²)``."""
    return math.sqrt(_LAMP_M**2 + _r_m() ** 2)


def _cos_spread() -> float:
    """The angle at the lamp between the light to two corners, alike for every
    pair: the corners ``√3·R`` apart, so ``cos θ = (2ℓ² − 3R²)/(2ℓ²)``, the
    law of cosines."""
    return (2 * _ell_m() ** 2 - 3 * _r_m() ** 2) / (2 * _ell_m() ** 2)


def _grunert(sides: tuple[float, float, float]) -> list[tuple[float, float, float]]:
    """The source's quartic (9) with α = β = γ = θ, its real roots ``v > 0`` by a
    scan and halving, then ``u`` by (8), ``s₁`` by (5), ``s₂ = u·s₁``,
    ``s₃ = v·s₁`` (4); those with every ``s`` positive and short of the wall."""
    a, b, c = sides
    ca = cb = cg = _cos_spread()
    k1 = (a * a - c * c) / (b * b)
    k2 = (a * a + c * c) / (b * b)
    a4 = (k1 - 1) ** 2 - 4 * c * c / (b * b) * ca * ca
    a3 = 4 * (k1 * (1 - k1) * cb - (1 - k2) * ca * cg + 2 * c * c / (b * b) * ca * ca * cb)
    a2 = 2 * (
        k1**2
        - 1
        + 2 * k1**2 * cb * cb
        + 2 * (b * b - c * c) / (b * b) * ca * ca
        - 4 * k2 * ca * cb * cg
        + 2 * (b * b - a * a) / (b * b) * cg * cg
    )
    a1 = 4 * (-k1 * (1 + k1) * cb + 2 * a * a / (b * b) * cg * cg * cb - (1 - k2) * ca * cg)
    a0 = (1 + k1) ** 2 - 4 * a * a / (b * b) * cg * cg

    def quartic(v: float) -> float:
        return (((a4 * v + a3) * v + a2) * v + a1) * v + a0

    roots = []
    lo_v, lo_q = 0.0, quartic(0.0)
    for k in range(1, _V_STEPS + 1):
        hi_v = _V_MOST * k / _V_STEPS
        hi_q = quartic(hi_v)
        if (hi_q > 0) != (lo_q > 0):
            lo, hi = lo_v, hi_v
            for _ in range(200):
                mid = (lo + hi) / 2
                if (quartic(mid) > 0) == (lo_q > 0):
                    lo = mid
                else:
                    hi = mid
            roots.append((lo + hi) / 2)
        lo_v, lo_q = hi_v, hi_q
    out = []
    for v in roots:
        u = ((-1 + k1) * v * v - 2 * k1 * cb * v + 1 + k1) / (2 * (cg - v * ca))
        s1 = math.sqrt(b * b / (1 + v * v - 2 * v * cb))
        along = (s1, u * s1, v * s1)
        if min(along) > 0 and max(along) <= _ell_m():
            out.append(along)
    return out


def _tip_near_lamp() -> tuple[float, float, float]:
    """The thin triangle's pose with its tip, A, nearest the lamp, by hand."""
    return min(_grunert(_THIN), key=lambda along: along[0])


def _setting(triangle: str, pose: int | None = None) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the lamp 2 m from the wall and the
    triangle; held flat halfway, or in the pose "Find the pose" names ``pose``
    (the flattest first)."""
    out: dict[str, float | str] = {"triangle": triangle, "lamp_m": _LAMP_M}
    if pose is None:
        out.update({"tilt_deg": 0.0, "turn_deg": 0.0, "distance_m": _HALFWAY_M})
    else:
        out["pose"] = float(pose)
    return out


def _at(triangle: str, pose: int | None = None) -> engine.TrianglesFigures:
    if pose is None:
        return engine.figures(engine.Setup(lamp_m=_LAMP_M, triangle=triangle, distance_m=_HALFWAY_M))
    p = engine.poses(_LAMP_M, triangle)[pose]
    setup = engine.Setup(
        lamp_m=_LAMP_M, triangle=triangle, tilt_deg=p.tilt_deg, turn_deg=p.turn_deg, distance_m=p.distance_m
    )
    return engine.figures(setup)


def _cut_side() -> float:
    found = _at("thin").cut_m
    assert found is not None, "the plane meets all three lights"
    return found[0]


def _side(name: str) -> float:
    found = _at("thin", 1).side
    assert found is not None, "every point of the side throws a shadow"
    return getattr(found, name)


CASES: tuple[Case, ...] = (
    Case(
        key="parallel",
        unit="m",
        # |AC|/|BD| = |SA|/|SB|: 0.40 m · 1 m/2 m = 0.20 m.
        expected=lambda: _SIDE_M * _HALFWAY_M / _LAMP_M,
        measured=_cut_side,
        tolerance=1e-12,
        sources=(_INTERCEPT, _HARALICK_PROBLEM),
        setting=_setting("thin"),
    ),
    Case(
        key="grunert",
        unit="m",
        # The quartic's root v = 4.75, then u = 4.75 and s₁ = 0.15894 m.
        expected=lambda: _tip_near_lamp()[0],
        measured=lambda: min(_at("thin", 1).distances_m),
        # The hand halves its bracket to the last bit and the page its own: the
        # two land 6·10⁻¹⁵ apart.
        tolerance=1e-12,
        sources=(_GRUNERT, _P3P, _HARALICK_PROBLEM),
        setting=_setting("thin", 1),
    ),
    Case(
        key="two_poses",
        unit="",
        # Two real roots of the quartic with every s positive and short of the wall.
        expected=lambda: float(len(_grunert(_RIGHT))),
        measured=lambda: float(len(engine.poses(_LAMP_M, "right"))),
        tolerance=1e-12,
        sources=(_GRUNERT, _P3P),
        setting=_setting("right", 0),
    ),
    Case(
        key="four_poses",
        unit="m",
        # Two corners on the wall, s₂ = s₃ = ℓ: (3) gives s₁² − 2ℓ·cos θ·s₁ − ℓ²(1 − 2cos θ) = 0,
        # s₁ = ℓ or s₁ = (2cos θ − 1)·ℓ = 0.96053 · 2.01329 m = 1.93382 m.
        expected=lambda: (2 * _cos_spread() - 1) * _ell_m(),
        measured=lambda: min(_at("equilateral", 2).distances_m),
        tolerance=1e-12,
        sources=(_P3P, _HARALICK_PROBLEM),
        setting=_setting("equilateral", 2),
        derived=True,
    ),
    Case(
        key="cross_ratio",
        unit="",
        # (A, B; M, Q) with A at 0, B at 1, M at 1/2, Q at 1/4: (0.5 · −0.75)/(−0.5 · 0.25) = 3.
        expected=lambda: (0.5 * (0.25 - 1.0)) / ((0.5 - 1.0) * 0.25),
        measured=lambda: _side("cross_wall"),
        tolerance=1e-12,
        sources=(_CROSS, _ZENTRAL),
        setting=_setting("thin", 1),
    ),
    Case(
        key="midpoint",
        unit="",
        # The depths z = s·H/ℓ alike on the three lights: z_B/(z_A + z_B) = s_B/(s_A + s_B)
        # = 0.75498/(0.15894 + 0.75498) = 0.82609.
        expected=lambda: _tip_near_lamp()[1] / (_tip_near_lamp()[0] + _tip_near_lamp()[1]),
        measured=lambda: _side("mid_share"),
        tolerance=1e-12,
        sources=(_ZENTRAL, _HARALICK_PROBLEM, _GRUNERT),
        setting=_setting("thin", 1),
        derived=True,
    ),
)
