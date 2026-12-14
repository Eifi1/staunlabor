"""The blind spot, checked: the angle the dot is seen at where the page says
it vanishes, that distance for the page's dot, the spot's width at the
cross's level, the nearest and the farthest distance at which the whole dot
is gone, and the bank card's size in pixels by CSS's inch.

What is measured is what the page computes through its port
(``simulate/blindspot.ts``): the figures it prints, :func:`figures`, the
angles it draws, :func:`angle_deg`, the top view's verdict, :func:`covered`,
and the rectangle it starts the measuring with. The expected values are the
sources' numbers, worked here by hand (a tangent as sine over cosine, the
chord of an ellipse, a card's sides in inches), and the range's ends found by
bisecting the engine's verdict, never through its closed forms for them.

The sources were fetched on 2026-12-13: the abstract of Rohrschneider's paper
from PubMed (PMID 15326148), Wikipedia's articles as rendered, and the W3C's
CSS Values and Units Module Level 3 as published.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import blind_spot as engine

_DISC = Source(
    cite="K. Rohrschneider, “Determination of the location of the fovea on the fundus”, Invest. Ophthalmol. Vis. "
    "Sci. 45 (2004) 3257, abstract, Results (as PubMed gives it, PMID 15326148)",
    url="https://doi.org/10.1167/iovs.03-1157",
    quote="The distance between the optic disc and the fovea differed vertically more than horizontally (-1.5 +/- "
    "0.9 degrees [-3.65 to +0.65 degrees ] vs. 15.5 +/- 1.1 degrees [13.0-17.9 degrees ]).",
)
_SIZE = Source(
    cite="Wikipedia, “Blind spot (vision)”, introduction, after MIL-STD-1472F (1999)",
    url="https://en.wikipedia.org/wiki/Blind_spot_(vision)",
    quote="The blind spot in humans is located about 12–15° temporally and 1.5° below the horizontal and is roughly "
    "7.5° high and 5.5° wide.",
)
_CARD = Source(
    cite="Wikipedia, “ISO/IEC 7810”, §ID-1",
    url="https://en.wikipedia.org/wiki/ISO/IEC_7810",
    quote="The ID-1 format specifies a size of 85.60 by 53.98 millimetres",
)
_INCH = Source(
    cite="W3C, “CSS Values and Units Module Level 3”, §5.2 Absolute Lengths, the table of absolute lengths",
    url="https://www.w3.org/TR/css-values-3/#absolute-lengths",
    quote="1in = 2.54cm = 96px",
)
_ANCHOR = Source(
    cite="W3C, “CSS Values and Units Module Level 3”, §5.2 Absolute Lengths, note",
    url="https://www.w3.org/TR/css-values-3/#absolute-lengths",
    quote="If the anchor unit is the pixel unit, the physical units might not match their physical measurements.",
)

#: The sources' numbers, written out here: the disc's middle from the point
#: fixed, across and below, degrees; the spot's width and height, degrees;
#: the card's sides, mm; CSS's inch, mm and px.
_ACROSS_DEG = 15.5
_BELOW_DEG = 1.5
_WIDTH_DEG = 5.5
_HEIGHT_DEG = 7.5
_CARD_LONG_MM = 85.60
_CARD_SHORT_MM = 53.98
_INCH_MM = 25.4
_INCH_PX = 96.0

#: The page's card as it starts: the dot 80 mm beside the cross, 6 mm across,
#: the right eye open.
_PAGE = engine.BlindSpot()

#: Bisection steps for the range's ends: 120 halvings shrink a bracket of
#: 100 mm far below a float's resolution.
_HALVINGS = 120


def _tan(deg: float) -> float:
    """A tangent written as the sine over the cosine."""
    rad = deg * math.pi / 180
    return math.sin(rad) / math.cos(rad)


def _half_chord_deg() -> float:
    """The spot an ellipse ``5.5°`` wide and ``7.5°`` high, its middle ``1.5°``
    below the cross's level; at that level its half width is
    ``a·√(1 − (y/b)²)`` with ``a = 2.75°``, ``b = 3.75°``, ``y = 1.5°``."""
    a, b = _WIDTH_DEG / 2, _HEIGHT_DEG / 2
    return a * math.sqrt(1 - (_BELOW_DEG / b) ** 2)


def _vanish_mm(separation_mm: float) -> float:
    """The eye where the dot's middle is ``15.5°`` to the side: ``s/tan 15.5°``."""
    return separation_mm / _tan(_ACROSS_DEG)


def _near_by_hand_mm(b: engine.BlindSpot) -> float:
    """The nearest distance: the dot's outer edge, ``s + r`` beside the cross,
    on the spot's outer edge, ``15.5° + c``."""
    return (b.separation_mm + b.dot_mm / 2) / _tan(_ACROSS_DEG + _half_chord_deg())


def _far_by_hand_mm(b: engine.BlindSpot) -> float:
    """The farthest: the dot's inner edge, ``s − r``, on the spot's inner edge, ``15.5° − c``."""
    return (b.separation_mm - b.dot_mm / 2) / _tan(_ACROSS_DEG - _half_chord_deg())


def _edge_mm(b: engine.BlindSpot, inside_mm: float, outside_mm: float) -> float:
    """Where the engine's verdict turns from "gone" to anything else, bisected
    between a distance with the dot gone and one with it not."""
    for _ in range(_HALVINGS):
        middle = (inside_mm + outside_mm) / 2
        if engine.covered(b, middle) == "gone":
            inside_mm = middle
        else:
            outside_mm = middle
    return (inside_mm + outside_mm) / 2


def _measured_near_mm(b: engine.BlindSpot) -> float:
    vanish = engine.figures(b).vanish_mm
    return _edge_mm(b, vanish, vanish / 2)


def _measured_far_mm(b: engine.BlindSpot) -> float:
    vanish = engine.figures(b).vanish_mm
    return _edge_mm(b, vanish, vanish * 2)


def _measured_width_deg(b: engine.BlindSpot) -> float:
    """The spot's width as the page's dot finds it: at the nearest distance
    its outer edge is on the spot's outer edge, at the farthest its inner edge
    on the inner one; the angle between the two."""
    shown = engine.figures(b)
    r = b.dot_mm / 2
    if shown.near_mm is None or shown.far_mm is None:
        raise ValueError("the page's dot is too wide ever to vanish")
    outer = engine.angle_deg(b.separation_mm + r, shown.near_mm)
    inner = engine.angle_deg(b.separation_mm - r, shown.far_mm)
    return outer - inner


def _card_short_px() -> float:
    """The card's short side in pixels at CSS's inch: ``53.98 mm · 96/25.4``."""
    return _CARD_SHORT_MM / _INCH_MM * _INCH_PX


def _setting(b: engine.BlindSpot, distance_mm: float | None = None) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the card's separation and dot, the
    open eye, and, for a moment, the eye's distance in the view from above."""
    setting: dict[str, float | str] = {"separation_mm": b.separation_mm, "dot_mm": b.dot_mm, "eye": b.eye}
    if distance_mm is not None:
        setting["distance_mm"] = distance_mm
    return setting


CASES: tuple[Case, ...] = (
    Case(
        key="position",
        unit="°",
        expected=lambda: _ACROSS_DEG,
        measured=lambda: engine.angle_deg(_PAGE.separation_mm, engine.figures(_PAGE).vanish_mm),
        # An arctangent of a tangent: rounding only.
        tolerance=1e-12,
        sources=(_DISC,),
        setting=_setting(_PAGE, _vanish_mm(_PAGE.separation_mm)),
    ),
    Case(
        key="distance",
        unit="mm",
        expected=lambda: _vanish_mm(_PAGE.separation_mm),
        measured=lambda: engine.figures(_PAGE).vanish_mm,
        # A tangent as the sine over the cosine: rounding only.
        tolerance=1e-12,
        sources=(_DISC,),
        derived=True,
        setting=_setting(_PAGE, _vanish_mm(_PAGE.separation_mm)),
    ),
    Case(
        key="width",
        unit="°",
        expected=lambda: 2 * _half_chord_deg(),
        measured=lambda: _measured_width_deg(_PAGE),
        # Arctangents of tangents: rounding only.
        tolerance=1e-12,
        sources=(_SIZE, _DISC),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="near",
        unit="mm",
        expected=lambda: _near_by_hand_mm(_PAGE),
        measured=lambda: _measured_near_mm(_PAGE),
        # The verdict bisected to a float's resolution: rounding only.
        tolerance=1e-12,
        sources=(_DISC, _SIZE),
        derived=True,
        setting=_setting(_PAGE, _near_by_hand_mm(_PAGE)),
    ),
    Case(
        key="far",
        unit="mm",
        expected=lambda: _far_by_hand_mm(_PAGE),
        measured=lambda: _measured_far_mm(_PAGE),
        # The verdict bisected to a float's resolution: rounding only.
        tolerance=1e-12,
        sources=(_DISC, _SIZE),
        derived=True,
        setting=_setting(_PAGE, _far_by_hand_mm(_PAGE)),
    ),
    Case(
        key="card",
        unit="px",
        expected=_card_short_px,
        measured=lambda: engine.card_short_px(engine.guessed_card_px()),
        # Two quotients by another route: rounding only.
        tolerance=1e-12,
        sources=(_CARD, _INCH, _ANCHOR),
        derived=True,
        setting={**_setting(_PAGE), "card_px": _CARD_LONG_MM / _INCH_MM * _INCH_PX},
    ),
)
