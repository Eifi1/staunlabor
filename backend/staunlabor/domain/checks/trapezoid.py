"""The trapezoid window, checked: how tall the tall end still appears turned
straight away (central projection), the slant the eye gives the window seen
square-on, a believed window that swings rather than turns, how far it swings,
and the true turn at which it turns back.

What is measured is what the page computes through its port
(``simulate/trapezoid.ts``): the picture, :func:`picture`, and the believed
turn worked out from it, :func:`believed_at_rad`; the swing and the turning
point as the believed turn's own extremes, found here by a golden-section
search over the engine's values. The expected values are the sources'
statements, or worked here by hand from them (similar triangles, the ends
slid along their lines of sight, the tangent from a point outside a circle),
never through the engine's closed forms in :func:`figures`.

The sources were fetched on 2026-12-10: Wikipedia's articles from their
wikitext, the Exploratorium's exhibit page and Project LITE's sheet (which
cites Ames, *Psychological Monographs* 65 (7), 1951) as published.
"""

from __future__ import annotations

import math
from collections.abc import Callable

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ames_window as engine

_PINHOLE = Source(
    cite="Wikipedia, “Pinhole camera model”, §Formulation and §Rotated image and the virtual image plane",
    url="https://en.wikipedia.org/wiki/Pinhole_camera_model",
    quote="In both cases, the resulting mapping from 3D coordinates to 2D image coordinates is given by the "
    "expression above, but without the negation, thus (y_1, y_2) = (f / x_3) (x_1, x_2)",
)
_SMALLER = Source(
    cite="Wikipedia, “Perspective (graphical)”, introduction",
    url="https://en.wikipedia.org/wiki/Perspective_(graphical)",
    quote="The most characteristic features of linear perspective are that objects appear smaller as their distance "
    "from the observer increases",
)
_RECTANGULAR = Source(
    cite="Exploratorium, “Trapezoidal Window”, exhibit page, “What’s going on?”",
    url="https://annex.exploratorium.edu/exhibits/trapezoidal_window/trap_window.html",
    quote="When you look at a rectangular window that is angled away from you, the farther edge of the window "
    "appears smaller, and so the whole window appears to be trapezoidal. From past experience, your brain assumes "
    "that all windows are rectangular and that the shorter edge is always the edge farthest away.",
)
_OSCILLATES = Source(
    cite="Wikipedia, “Ames window”, introduction",
    url="https://en.wikipedia.org/wiki/Ames_window",
    quote="It is therefore not perceived to be rotating continuously in one section but instead is misperceived to "
    "be oscillating.",
)
_ONE_EYE = Source(
    cite="Project LITE, Boston University (K. Brecher, R. Puno), “Rotating Trapezoidal Window”, after Ames, "
    "Psychological Monographs 65 (7) (1951)",
    url="https://www.bu.edu/lite/inkjet-science/pdfs/ProjectLITEAmesWindow.pdf",
    quote="When rotated slowly in one direction - and viewed either monocularly from a short distance or "
    "binocularly from a large distance - the window appears to oscillate rather than rotate about its axis.",
)
_LESS_THAN_HALF = Source(
    cite="Wikipedia, “Ames window”, introduction",
    url="https://en.wikipedia.org/wiki/Ames_window",
    quote="When the rotation of the window is observed, the window appears to rotate through less than 180 degrees, "
    "though the exact amount of travel that is perceived varies with the dimensions of the trapezoid.",
)
_STOPS = Source(
    cite="Wikipedia, “Ames window”, introduction",
    url="https://en.wikipedia.org/wiki/Ames_window",
    quote="It seems that the rotation stops momentarily and reverses its direction.",
)

#: The page's window as it starts: 60 cm wide, 40 and 20 cm high at its ends,
#: its thread 1.2 m from the eye.
_PAGE = engine.Trapezoid()

#: Points of one turn for counting how often the believed window goes round:
#: a tenth of a degree apart, far finer than its steepest turn needs.
_COUNT_STEPS = 3600
#: Golden-section steps: the bracket shrinks to 10⁻²¹ of itself, below what
#: floats resolve; the believed turn's top is flat, so its place is known to
#: about the square root of a float's precision, its height to the last bit.
_GOLDEN_STEPS = 120


def _by_hand(w: engine.Trapezoid) -> tuple[float, float, float, float]:
    """The window's half width, its two heights, and how far the eye is, m:
    the numbers each case works with, read off the build."""
    return w.width_m / 2, w.tall_m, w.taper * w.tall_m, w.distance_m


def _far_ratio(w: engine.Trapezoid) -> float:
    """Turned straight away, the tall end stands ``D + w/2`` from the eye and the
    short end ``D − w/2``; on the pane ``f`` before the eye each is ``f·h/z``
    tall (similar triangles, the source's ``y = f·x/x₃``)."""
    half, tall, short, distance = _by_hand(w)
    f = 1.0
    return (f * tall / (distance + half)) / (f * short / (distance - half))


def _square_on_deg(w: engine.Trapezoid) -> float:
    """Seen square-on, both ends ``D`` away, the tall end at ``(w/2, D)`` on the
    right. A rectangle with this picture has its ends where they appear
    equally tall: the short end slid along its line of sight ``h₁/h₂`` times as
    far, to ``(−w/2, D)·h₁/h₂``. The slant from square-on between the two."""
    half, tall, short, distance = _by_hand(w)
    near = (half, distance)
    far = (-half * tall / short, distance * tall / short)
    return math.degrees(math.atan2(far[1] - near[1], near[0] - far[0]))


def _tangent(w: engine.Trapezoid) -> tuple[float, float]:
    """The tangent from a point outside a circle. The ends slid to equal height
    put the believed tall end in the direction ``(sin α, cos α + D/D₀)``: a point
    running round a circle of radius 1, seen from a point ``D/D₀`` from its
    middle, with ``D₀ = (w/2)·(h₁ + h₂)/(h₁ − h₂)``. From outside it is seen only
    between the two tangents, ``arcsin(D₀/D)`` either side, and it turns back
    where it touches them, where the radius stands square on the line of
    sight: ``cos α = −D₀/D``. The swing's width and that turn, degrees."""
    half, tall, short, distance = _by_hand(w)
    inner = half * (tall + short) / (tall - short)
    return 2 * math.degrees(math.asin(inner / distance)), math.degrees(math.acos(-inner / distance))


def _picture_ratio(w: engine.Trapezoid, turn_rad: float) -> float:
    """How many times taller the tall end appears than the short end, in the engine's picture."""
    seen = engine.picture(w, turn_rad)
    return seen.tall_h / seen.short_h


def _believed_deg(w: engine.Trapezoid) -> Callable[[float], float]:
    return lambda turn_deg: math.degrees(engine.believed_at_rad(w, math.radians(turn_deg)))


def _golden_top(f: Callable[[float], float], lo: float, hi: float) -> float:
    """Where ``f``, rising then falling between ``lo`` and ``hi``, is highest:
    the golden-section search, which needs no slope."""
    ratio = (math.sqrt(5) - 1) / 2
    a, b = hi - ratio * (hi - lo), lo + ratio * (hi - lo)
    fa, fb = f(a), f(b)
    for _ in range(_GOLDEN_STEPS):
        if fa < fb:
            lo, a, fa = a, b, fb
            b = lo + ratio * (hi - lo)
            fb = f(b)
        else:
            hi, b, fb = b, a, fa
            a = hi - ratio * (hi - lo)
            fa = f(a)
    return (lo + hi) / 2


def _turns(w: engine.Trapezoid) -> float:
    """How many times the believed window goes round while the true one goes
    round once: its turn followed a tenth of a degree at a time, each step
    taken the short way round."""
    believed = _believed_deg(w)
    total, last = 0.0, believed(0.0)
    for j in range(1, _COUNT_STEPS + 1):
        now = believed(360 * j / _COUNT_STEPS)
        total += (now - last + 180) % 360 - 180
        last = now
    return total / 360


def _measured_swing_deg(w: engine.Trapezoid) -> float:
    """The believed turn's highest value, the tall end past the side and going
    back, and its lowest, coming round the other way: between them, its swing."""
    believed = _believed_deg(w)
    top = believed(_golden_top(believed, 90.0, 180.0))
    bottom = believed(_golden_top(lambda turn: -believed(turn), 180.0, 270.0))
    return top - bottom


def _measured_reversal_deg(w: engine.Trapezoid) -> float:
    """The true turn at which the believed one stops and goes back."""
    return _golden_top(_believed_deg(w), 90.0, 180.0)


def _setting(w: engine.Trapezoid, turn_deg: float | None = None) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the window and the eye's distance and,
    for a moment, the turn the window is held at."""
    setting: dict[str, float | str] = {
        "width_m": w.width_m,
        "tall_m": w.tall_m,
        "taper": w.taper,
        "distance_m": w.distance_m,
        "rpm": w.rpm,
    }
    if turn_deg is not None:
        setting["turn_deg"] = turn_deg
    return setting


CASES: tuple[Case, ...] = (
    Case(
        key="farthest",
        unit="",
        expected=lambda: _far_ratio(_PAGE),
        measured=lambda: _picture_ratio(_PAGE, math.pi),
        # The same two quotients: rounding only.
        tolerance=1e-12,
        sources=(_PINHOLE, _SMALLER),
        derived=True,
        setting=_setting(_PAGE, 180.0),
    ),
    Case(
        key="slant",
        unit="°",
        expected=lambda: _square_on_deg(_PAGE),
        measured=lambda: 90.0 - _believed_deg(_PAGE)(90.0),
        # The same slant by another route: rounding only.
        tolerance=1e-12,
        sources=(_RECTANGULAR,),
        derived=True,
        setting=_setting(_PAGE, 90.0),
    ),
    Case(
        key="oscillates",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: _turns(_PAGE),
        # Whole turns: none, to the rounding of 3600 small steps.
        tolerance=1e-9,
        sources=(_OSCILLATES, _ONE_EYE),
        setting=_setting(_PAGE),
    ),
    Case(
        key="swing",
        unit="°",
        expected=lambda: _tangent(_PAGE)[0],
        measured=lambda: _measured_swing_deg(_PAGE),
        # The extremes' heights, found to the last bits of a flat top.
        tolerance=1e-9,
        sources=(_LESS_THAN_HALF, _RECTANGULAR),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="reversal",
        unit="°",
        expected=lambda: _tangent(_PAGE)[1],
        measured=lambda: _measured_reversal_deg(_PAGE),
        # A flat top's place: known to about the square root of a float's
        # precision, some 10⁻⁸ of the angle.
        tolerance=1e-6,
        sources=(_STOPS, _RECTANGULAR),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
