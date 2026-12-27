"""The triangle nobody drew, checked: two support ratios Takiura printed for his figures; how far the discs may be turned
before the edges are 15 minutes of arc out of line, and, with the wedge opened, before Kellman and Shipley's inequality
fails; the widest wedge they allow; and the drawn share of a bent side.

Read on 2026-12-25: Takiura's paper from Tohoku University's repository; the chapter of Kellman, Guttman and Wickens, the
review of Kellman, Garrigan and Shipley and Shipley and Kellman's paper from Kellman's laboratory; Wikipedia. Not read: the
two papers the rules come from, Kellman and Shipley (1991) and Shipley and Kellman's on the support ratio (1992).
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import illusory_contours as engine

_TAKIURA = "T. Takiura, “Effects of Support Ratio on the Perception of Illusory Contours …”, Tohoku Psychol. Folia 72, 26 (2013)"
_CHAPTER = (
    "P. J. Kellman, S. E. Guttman, T. D. Wickens, “Geometric and neural models of object perception”, in: From Fragments to "
    "Objects (Elsevier, 2001)"
)
_CHAPTER_URL = "https://kellmanlab.psych.ucla.edu/files/kellman_guttman_wickens_2001.pdf"

_RATIO = Source(
    cite=_TAKIURA,
    url="https://tohoku.repo.nii.ac.jp/record/1593/files/0040-8743-2013-72-26.pdf",
    quote="the diameter of an inducing element of the stimulus was fixed at 1.40 deg, and the separation length between "
    "the centers of the two nearest inducing elements was set at 1.75, 3.50, and 7.00 deg, at which the support ratios "
    "were 0.80, 0.40, and 0.20, respectively.",
)
_TOLERANCE = Source(
    cite="T. F. Shipley, P. J. Kellman, “Perception of Partly Occluded Objects and Illusory Figures: Evidence for an "
    "Identity Hypothesis”, J. Exp. Psychol. Hum. Percept. Perform. 18, 106 (1992), experiment 1",
    url="https://kellmanlab.psych.ucla.edu/files/shipley_kellman_1992_jep.pdf",
    quote="Strength of unit formation dropped rapidly with misalignment. Interpolation appears weak or nonexistent beyond "
    "about 15 min of arc misalignment.",
)
_RELATABLE = Source(
    cite="P. J. Kellman, P. Garrigan, T. F. Shipley, “Object Interpolation in Three Dimensions”, Psychol. Rev. 112, 586 "
    "(2005), fig. 3",
    url="https://kellmanlab.psych.ucla.edu/wp-content/uploads/sites/357/2025/09/kellman_garrigan_shipley_2005.pdf",
    quote="Two edges (E1 and E2) are relatable if and only if the two perpendiculars R and r (chosen so that R ≥ r) "
    "extending from the ends (tangent discontinuities) of E1 and E2 meet and the angle between R and r, θ, is bounded by "
    "the relationship 0 ≤ R cosθ ≤ r.",
)
_BEND = Source(
    cite=_CHAPTER,
    url=_CHAPTER_URL,
    quote="Another constraint expressed in the notion of relatability is the limitation that interpolated contours cannot "
    "bend through more than 90˚",
)
_WEDGE = Source(
    cite="Wikipedia, “Illusory contour”",
    url="https://en.wikipedia.org/wiki/Illusory_contour",
    quote="a 60° segment was removed from three circles in such a way that the human perception system expects the shape "
    "of an equilateral triangle … When the right angle is reduced or enlarged, the sides of the square are deformed "
    "inwards or outwards",
)
_SUPPORT = Source(
    cite=_CHAPTER,
    url=_CHAPTER_URL,
    quote="interpolation strength increases linearly with support ratio — the ratio of physically-specified segments to "
    "total edge length (physically-specified segments plus gap).",
)

#: The page's triangle, written out again by hand: the side, the discs' radius, the eye's distance, cm; the wide wedge.
_SIDE = 8.0
_RADIUS = 2.4
_AWAY = 60.0
_WIDE_DEG = 100.0


def _setting(**values: float) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "side_cm": 8.0,
        "share": 0.6,
        "notch_deg": 60.0,
        "turn_deg": 0.0,
        "distance_cm": 60.0,
    }
    out.update(values)
    return out


def _excess(turn: float) -> float:
    """``R cos(theta) - r`` for the wide wedge turned by ``turn``, from where the two perpendiculars cross."""
    lean = math.radians(_WIDE_DEG - 60) / 2
    a, b = lean + turn, lean - turn
    px, py = _RADIUS * math.cos(a), _RADIUS * math.sin(a)
    qx, qy = _SIDE - _RADIUS * math.cos(b), _RADIUS * math.sin(b)
    # Down from P at right angles to its edge, (sin a, -cos a), and from Q, (-sin b, -cos b), until they meet.
    cross = -math.sin(a) * math.cos(b) - math.cos(a) * math.sin(b)
    from_p = (-(qx - px) * math.cos(b) + (qy - py) * math.sin(b)) / cross
    from_q = (-(qx - px) * math.cos(a) - (qy - py) * math.sin(a)) / cross
    return max(from_p, from_q) * math.cos(a + b) - min(from_p, from_q)


def _leeway_deg() -> float:
    """The turn at which the inequality's right side becomes an equality, by halving."""
    low, high = 0.0, math.radians(15)
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if _excess(middle) <= 0 else (low, middle)
    return math.degrees(low)


def _bent() -> float:
    """The drawn share with an arc that touches both edges: its radius from the tangents, its length from the bend."""
    lean = math.radians(_WIDE_DEG - 60) / 2
    arc = 2 * lean * (_SIDE / 2 / math.cos(lean) - _RADIUS) / math.tan(lean)
    return 2 * _RADIUS / (2 * _RADIUS + arc)


CASES: tuple[Case, ...] = (
    Case(
        key="large",
        unit="",
        expected=lambda: 0.80,
        measured=lambda: engine.figures(engine.Discs(side_cm=1.75, share=1.40 / 1.75, distance_cm=57.3)).support or 0.0,
        tolerance=1e-6,
        sources=(_RATIO,),
        setting=_setting(side_cm=1.75, share=0.8, distance_cm=57.3),
    ),
    Case(
        key="small",
        unit="",
        expected=lambda: 0.20,
        measured=lambda: engine.figures(engine.Discs(side_cm=7.0, share=1.40 / 7.00, distance_cm=57.3)).support or 0.0,
        tolerance=1e-6,
        sources=(_RATIO,),
        setting=_setting(side_cm=7.0, share=0.2, distance_cm=57.3),
    ),
    Case(
        key="tolerance",
        unit="°",
        # arcsin(60·tan(0.25°)/8) = 1.875°.
        expected=lambda: math.degrees(math.asin(_AWAY * math.tan(math.radians(0.25)) / _SIDE)),
        measured=lambda: engine.figures(engine.Discs()).limit_deg or 0.0,
        tolerance=1e-6,
        derived=True,
        sources=(_TOLERANCE,),
        setting=_setting(),
    ),
    Case(
        key="leeway",
        unit="°",
        # 8.88°, found by halving on the source's own inequality.
        expected=_leeway_deg,
        measured=lambda: engine.figures(engine.Discs(notch_deg=100.0)).free_deg or 0.0,
        tolerance=1e-6,
        derived=True,
        sources=(_RELATABLE,),
        setting=_setting(notch_deg=100.0),
    ),
    Case(
        key="widest",
        unit="°",
        # 60° and half of 90° more on either edge: 150°, where the page's edges bend by the full 90°.
        expected=lambda: 90.0,
        measured=lambda: engine.figures(engine.Discs(notch_deg=150.0)).bend_deg,
        tolerance=1e-6,
        derived=True,
        sources=(_BEND, _WEDGE),
        setting=_setting(notch_deg=150.0),
    ),
    Case(
        key="bent",
        unit="",
        # The arc is 3.56 cm: 4.8/(4.8 + 3.56) = 0.574.
        expected=_bent,
        measured=lambda: engine.figures(engine.Discs(notch_deg=100.0)).support or 0.0,
        tolerance=1e-6,
        derived=True,
        sources=(_SUPPORT, _RELATABLE),
        setting=_setting(notch_deg=100.0),
    ),
)
