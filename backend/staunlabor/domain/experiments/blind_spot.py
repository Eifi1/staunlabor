"""The blind spot (the page ``blindspot``): one eye fixed on a cross, and at
one distance the dot beside it vanishes.

The exhibit is a card with a cross and a dot beside it. The visitor closes one
eye, looks at the cross with the other and brings the card slowly nearer: at a
certain distance the dot is gone, and a line through its place looks
unbroken. Edme Mariotte found the spot about 1660.

**Why.** Where the optic nerve leaves the eye, at the optic disc, the retina
has no receptors. In the field of view the disc's picture, the blind spot,
lies on the temple side of the point the eye fixes: its middle 15.5° to the
side and 1.5° below (Rohrschneider 2004, 104 eyes: ±1.1° and ±0.9°), the spot
about 5.5° wide and 7.5° high (Wikipedia, after MIL-STD-1472F). A dot ``s``
beside the cross, the eye ``d`` before it, is ``θ = arctan(s/d)`` to the side:
in the middle of the spot at ``d₀ = s/tan 15.5°``, about 3.6 times ``s``.

**The model.** The spot an ellipse in the field's angles, its middle at
``(θ₀, −φ₀) = (15.5°, −1.5°)``, its half axes ``a = 2.75°`` across and
``b = 3.75°`` up and down. The dot sits level with the cross, ``φ₀`` above the
spot's middle, where the ellipse is ``c = a·√(1 − (φ₀/b)²)`` wide either side
of ``θ₀``. A dot of radius ``r`` is gone while both its edges are inside:
``arctan((s − r)/d) ≥ θ₀ − c`` and ``arctan((s + r)/d) ≤ θ₀ + c``, from
``d = (s + r)/tan(θ₀ + c)`` to ``d = (s − r)/tan(θ₀ − c)``; a dot wider than
``2·s·(T₊ − T₋)/(T₊ + T₋)``, ``T± = tan(θ₀ ± c)``, never vanishes whole.

**The screen measured.** A page knows its sizes in CSS pixels only, and CSS
ties 96 of them to an inch on paper, not on a screen. So the reader holds a
bank card (ID-1, 85.60 × 53.98 mm, ISO/IEC 7810) to the screen and matches a
rectangle to it: ``w`` pixels wide, ``85.60/w`` millimetres a pixel. Without
it the page takes CSS's inch and says it is a guess. Closed forms throughout,
no time loop.

**What it leaves out.** The spread between people: Rohrschneider's ±1.1°
moves the distance by 7 to 8 %. The spot's true shape, which is no ellipse,
and its blood vessels (the angioscotomas). The dot's height: the model asks
only whether the dot's width fits the spot at the dot's own level, and the
ellipse narrows a little above and below it. The eye's turning and its own
size: the angles are taken from a point at the screen's distance, straight
in front of the cross. What the brain does: it fills the spot in from its
surroundings, which the model does not compute; it says only where the spot
is.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The disc's middle from the point fixed, horizontally and below, degrees:
#: "15.5 +/- 1.1 degrees" and "-1.5 +/- 0.9 degrees" (Rohrschneider, IOVS 45, 2004).
DISC_DEG = 15.5
DISC_BELOW_DEG = 1.5
#: The spot's size, degrees: "roughly 7.5° high and 5.5° wide" (Wikipedia, "Blind spot (vision)").
SPOT_WIDTH_DEG = 5.5
SPOT_HEIGHT_DEG = 7.5
#: A bank card, ID-1: "85.60 by 53.98 millimetres" (ISO/IEC 7810, Wikipedia).
CARD_WIDTH_MM = 85.60
CARD_HEIGHT_MM = 53.98
#: CSS's inch, mm per pixel: "1in = 2.54cm = 96px" (CSS Values and Units 3),
#: the page's guess before the card has measured the screen.
CSS_MM_PER_PX = 25.4 / 96
#: The open eye; the dot stands on its temple side, right of the cross for the right eye.
EYES = ("right", "left")


@dataclass(frozen=True)
class BlindSpot:
    #: From the cross to the dot's middle on the screen, mm.
    separation_mm: float = 80.0
    #: The dot's diameter, mm; the gap's width in a line through its place.
    dot_mm: float = 6.0
    #: The eye that looks; the other is closed.
    eye: str = "right"

    def __post_init__(self) -> None:
        if not 10 <= self.separation_mm <= 300:
            raise ValueError("the dot stands 10 to 300 mm beside the cross")
        if not 0 <= self.dot_mm <= 60:
            raise ValueError("the dot is 0 to 60 mm across")
        if self.dot_mm >= self.separation_mm:
            raise ValueError("the dot stays clear of the cross: narrower than twice its distance")
        if self.eye not in EYES:
            raise ValueError("the open eye is the right or the left")


def side(eye: str) -> int:
    """Where the dot stands from the cross on the screen: +1 right, −1 left;
    the spot lies on the temple side of the eye that looks."""
    return 1 if eye == "right" else -1


def angle_deg(offset_mm: float, distance_mm: float) -> float:
    """How far to the side a point ``offset_mm`` beside the cross is seen from
    ``distance_mm`` straight before it: ``arctan(s/d)``, degrees."""
    if distance_mm <= 0:
        raise ValueError("the eye is before the screen")
    return math.degrees(math.atan2(offset_mm, distance_mm))


def chord_half_deg() -> float:
    """How far either side of ``θ₀`` the spot reaches at the cross's level,
    ``φ₀`` above its middle: ``c = a·√(1 − (φ₀/b)²)``, degrees."""
    a, b = SPOT_WIDTH_DEG / 2, SPOT_HEIGHT_DEG / 2
    return a * math.sqrt(1 - (DISC_BELOW_DEG / b) ** 2)


def spot_edges_deg() -> tuple[float, float]:
    """The spot's inner and outer edge at the cross's level, ``θ₀ ∓ c``, degrees."""
    c = chord_half_deg()
    return DISC_DEG - c, DISC_DEG + c


def _tangents() -> tuple[float, float]:
    inner, outer = spot_edges_deg()
    return math.tan(math.radians(inner)), math.tan(math.radians(outer))


def vanish_distance_mm(separation_mm: float) -> float:
    """Where the dot's middle falls on the spot's middle: ``d₀ = s/tan θ₀``, mm."""
    return separation_mm / math.tan(math.radians(DISC_DEG))


def range_mm(b: BlindSpot) -> tuple[float, float] | None:
    """From how near to how far the whole dot is inside the spot, mm:
    ``(s + r)/tan(θ₀ + c)`` to ``(s − r)/tan(θ₀ − c)``; ``None`` for a dot too
    wide ever to fit."""
    r = b.dot_mm / 2
    inner, outer = _tangents()
    near = (b.separation_mm + r) / outer
    far = (b.separation_mm - r) / inner
    return (near, far) if near <= far else None


def largest_dot_mm(separation_mm: float) -> float:
    """The widest dot that still vanishes whole: where the range closes,
    ``2·s·(T₊ − T₋)/(T₊ + T₋)``, mm."""
    inner, outer = _tangents()
    return 2 * separation_mm * (outer - inner) / (outer + inner)


def spot_on_screen_mm(distance_mm: float) -> float:
    """How much of the screen the spot covers at the cross's level, the eye
    ``d`` before it: ``d·(T₊ − T₋)``, mm."""
    inner, outer = _tangents()
    return distance_mm * (outer - inner)


def dot_span_deg(b: BlindSpot, distance_mm: float) -> tuple[float, float]:
    """The dot's inner and outer edge, seen from ``distance_mm``, degrees."""
    r = b.dot_mm / 2
    return angle_deg(b.separation_mm - r, distance_mm), angle_deg(b.separation_mm + r, distance_mm)


def covered(b: BlindSpot, distance_mm: float) -> str:
    """What the eye at ``distance_mm`` sees of the dot: "gone" (wholly in the
    spot), "partly" (an edge of it in), or "seen"."""
    inner, outer = dot_span_deg(b, distance_mm)
    low, high = spot_edges_deg()
    if inner >= low and outer <= high:
        return "gone"
    if outer < low or inner > high:
        return "seen"
    return "partly"


def mm_per_px(card_px: float) -> float:
    """The screen measured: a rectangle matched to the card's long side at
    ``card_px`` pixels, ``85.60/w`` millimetres a pixel."""
    if card_px <= 0:
        raise ValueError("the rectangle is more than no pixels wide")
    return CARD_WIDTH_MM / card_px


def card_short_px(card_px: float) -> float:
    """The card's short side for a long side of ``card_px`` pixels: ``w·53.98/85.60``."""
    return card_px * CARD_HEIGHT_MM / CARD_WIDTH_MM


def guessed_card_px() -> float:
    """How many pixels the card's long side has by CSS's inch: the rectangle
    the page starts with, ``85.60/(25.4/96)``."""
    return CARD_WIDTH_MM / CSS_MM_PER_PX


@dataclass(frozen=True)
class BlindSpotFigures:
    #: Where the dot's middle meets the spot's, mm.
    vanish_mm: float
    #: From how near to how far the whole dot is gone, mm; ``None`` for a dot too wide.
    near_mm: float | None
    far_mm: float | None
    #: The widest dot that still vanishes whole at this separation, mm.
    largest_dot_mm: float
    #: The spot's width on the screen at ``vanish_mm``, mm.
    spot_mm: float
    #: The dot's own width, seen from ``vanish_mm``, degrees.
    dot_deg: float


def figures(b: BlindSpot) -> BlindSpotFigures:
    vanish = vanish_distance_mm(b.separation_mm)
    reach = range_mm(b)
    inner, outer = dot_span_deg(b, vanish)
    return BlindSpotFigures(
        vanish_mm=vanish,
        near_mm=reach[0] if reach else None,
        far_mm=reach[1] if reach else None,
        largest_dot_mm=largest_dot_mm(b.separation_mm),
        spot_mm=spot_on_screen_mm(vanish),
        dot_deg=outer - inner,
    )
