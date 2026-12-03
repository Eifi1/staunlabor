"""The Pulfrich pendulum, checked: which way the bob is seen to go round with
the glass on either eye, the delay a glass that lets a tenth of the light
through brings, the depth where the lines of sight cross with the bob in the
middle, the small-delay law (depth as the speed times the delay), and no
depth where the bob turns at the end of its swing.

What is measured is what the page computes through its port
(``simulate/pulfrich.ts``): the bob seen, :func:`seen_m` and :func:`depth_m`,
the way its path runs, :func:`sense`, and the figures it prints,
:func:`figures`. The expected values are the sources' statements, or worked
here by hand from them (the two lines of sight intersected by Cramer's rule,
the small-delay law), never through the engine's crossing.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pulfrich as engine

_LEFT = Source(
    cite="Wikipedia, “Pulfrich effect”, §Demonstration",
    url="https://en.wikipedia.org/wiki/Pulfrich_effect",
    quote="Conversely, if the left eye is covered, the pendulum would appear to be revolving clockwise-from-top, "
    "appearing closer as it swings toward the left and farther as it swings toward the right.",
)
_RIGHT = Source(
    cite="Wikipedia, “Pulfrich effect”, §Demonstration",
    url="https://en.wikipedia.org/wiki/Pulfrich_effect",
    quote="When a neutral density filter (a darkened lens—typically gray) is placed in front of, say, the right eye, "
    "the pendulum seems to take on an elliptical orbit, appearing closer as it swings toward the right and farther "
    "as it swings toward the left, so that if it were to theoretically be viewed from above, it would appear to be "
    "revolving counterclockwise.",
)
_DELAY = Source(
    cite="Wikipedia, “Pulfrich effect”, §Explanation, after Lit (1949) and Rogers & Anstis (1972)",
    url="https://en.wikipedia.org/wiki/Pulfrich_effect",
    quote="The Pulfrich effect has typically been measured under full field conditions with dark targets on a bright "
    "background, and yields about a 15 ms delay for a factor of ten difference in average retinal illuminance.",
)
_DISPARITY = Source(
    cite="Wikipedia, “Pulfrich effect”, §Explanation",
    url="https://en.wikipedia.org/wiki/Pulfrich_effect",
    quote="The widely accepted explanation of the apparent depth is that a reduction in retinal illumination "
    "(relative to the fellow eye) yields a corresponding delay in signal transmission, imparting instantaneous "
    "spatial disparity in moving objects.",
)
_PLAN = Source(
    cite="Wikipedia, “Pulfrich effect”, the figure “Pulfrich effect pendulum”",
    url="https://en.wikipedia.org/wiki/Pulfrich_effect",
    quote="Plan view of a pendulum swinging in a plane (solid black) that appears to swing in an ellipse (dashed "
    "black) when one eye views it through a neutral-density filter – A denotes the actual position of the bob, A′ "
    "its previous position (as perceived by the darkened eye) and A* its apparent position; similarly for B and C.",
)
_CATCH_UP = Source(
    cite="Wikipedia, “Pulfrich effect”, §Demonstration",
    url="https://en.wikipedia.org/wiki/Pulfrich_effect",
    quote="If the movement stops, the eye looking through the dark lens (which could be either eye depending on the "
    'direction the camera is moving) will "catch up" and the effect will disappear.',
)
_DENSITY = Source(
    cite="Wikipedia, “Neutral-density filter”",
    url="https://en.wikipedia.org/wiki/Neutral-density_filter",
    quote="For an ND filter with optical density d, the fraction of the optical power transmitted through the filter "
    "can be calculated as Fractional transmittance ≡ I/I_0 = 10^{-d}",
)
_EYES = Source(
    cite="N. A. Dodgson, “Variation and extrema of human interpupillary distance”, Proc. SPIE 5291 (2004) 36, abstract",
    url="https://doi.org/10.1117/12.529999",
    quote="The key results are that mean adult IPD is around 63 mm",
)
_PERIOD = Source(
    cite="Wikipedia, “Pendulum”, §Period of oscillation, Eq. (1)",
    url="https://en.wikipedia.org/wiki/Pendulum",
    quote="If the amplitude is limited to small swings, the period T of a simple pendulum, the time taken for a "
    "complete cycle, is: T ≈ 2π√(L/g)",
)

#: The sources' numbers, written out here: 15 ms for a factor of ten in the
#: light; eyes 63 mm apart; standard gravity, m/s².
_MS_PER_TENFOLD = 15.0
_EYES_M = 0.063
_G = 9.80665

#: The page's pendulum as it starts: 1 m long, swinging 20 cm out, 2 m away,
#: a glass of density 1 on the left eye.
_PAGE = engine.Pulfrich()
#: The same with the glass on the right eye.
_RIGHT_EYE = engine.Pulfrich(eye="right")
#: A light glass, a tenth of the page's density: about 79 % of the light through.
_LIGHT = engine.Pulfrich(density=0.1)


def _way(p: engine.Pulfrich) -> float:
    """The way the page's path seen runs, from above: +1 anticlockwise, −1 clockwise, 0 neither."""
    return {"anticlockwise": 1.0, "clockwise": -1.0, "none": 0.0}[engine.sense(p)]


def _tenfold_delay_ms() -> float:
    """A tenth of the light is ``10^{-d}`` with ``d = 1``: the source's factor
    of ten, and its delay."""
    density = -math.log10(1 / 10)
    return _MS_PER_TENFOLD * density


def _middle_depth_m(p: engine.Pulfrich) -> float:
    """The bare right eye sees the bob in the middle, ``x = 0``; the left eye,
    15 ms late, where it was then, ``A·sin(−ω·Δt)``, ``ω = √(g/L)``. The two
    lines of sight, from ``(∓b/2, 0)`` through those places at ``z = D``,
    intersected by Cramer's rule; how far behind the plane they meet."""
    omega = math.sqrt(_G / p.length_m)
    late_s = _MS_PER_TENFOLD / 1000 * p.density
    left_x = p.amplitude_m * math.sin(-omega * late_s)
    right_x = 0.0
    # Left line (−b/2, 0) + s·(left_x + b/2, D); right line (b/2, 0) + u·(right_x − b/2, D):
    #   s·(left_x + b/2) − u·(right_x − b/2) = b,   s·D − u·D = 0.
    a11, a12, c1 = left_x + _EYES_M / 2, -(right_x - _EYES_M / 2), _EYES_M
    a21, a22, c2 = p.distance_m, -p.distance_m, 0.0
    det = a11 * a22 - a12 * a21
    s = (c1 * a22 - a12 * c2) / det
    return s * p.distance_m - p.distance_m


def _small_delay_m(p: engine.Pulfrich) -> float:
    """The small-delay law: the pictures ``v·Δt`` apart with ``v = A·√(g/L)``,
    the bob's speed in the middle, and a depth of ``D·v·Δt/b`` either way,
    the oval's half depth, as long as ``v·Δt`` is small against ``b``."""
    speed = p.amplitude_m * math.sqrt(_G / p.length_m)
    late_s = _MS_PER_TENFOLD / 1000 * p.density
    return p.distance_m * speed * late_s / _EYES_M


def _half_depth_m(p: engine.Pulfrich) -> float:
    shown = engine.figures(p)
    return (shown.farthest_m + shown.nearest_m) / 2


def _end_s(p: engine.Pulfrich) -> float:
    """The bob stands at the right end a quarter period after the middle; the
    late eye's picture is the same place again ``Δt/2`` after that, as the bob
    swings back the way it came."""
    period = 2 * math.pi * math.sqrt(p.length_m / _G)
    return period / 4 + _MS_PER_TENFOLD / 1000 * p.density / 2


def _setting(p: engine.Pulfrich, t_s: float | None = None) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the pendulum, the glass and its eye,
    and, for a moment, the time the swing is held at."""
    setting: dict[str, float | str] = {
        "length_m": p.length_m,
        "amplitude_m": p.amplitude_m,
        "distance_m": p.distance_m,
        "density": p.density,
        "eye": p.eye,
    }
    if t_s is not None:
        setting["t_s"] = t_s
    return setting


CASES: tuple[Case, ...] = (
    Case(
        key="clockwise",
        unit="",
        expected=lambda: -1.0,
        measured=lambda: _way(_PAGE),
        tolerance=0.0,
        sources=(_LEFT,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="anticlockwise",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: _way(_RIGHT_EYE),
        tolerance=0.0,
        sources=(_RIGHT,),
        setting=_setting(_RIGHT_EYE),
    ),
    Case(
        key="delay",
        unit="ms",
        expected=_tenfold_delay_ms,
        measured=lambda: engine.figures(_PAGE).delay_s * 1000,
        # 0.015·1·1000 against 15·1: a last bit at most.
        tolerance=1e-12,
        sources=(_DELAY, _DENSITY),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="middle",
        unit="m",
        expected=lambda: _middle_depth_m(_PAGE),
        measured=lambda: engine.depth_m(_PAGE, 0.0),
        # The same lines met by another route: rounding only.
        tolerance=1e-12,
        sources=(_PLAN, _DELAY, _EYES, _PERIOD),
        derived=True,
        setting=_setting(_PAGE, 0.0),
    ),
    Case(
        key="small_delay",
        unit="m",
        expected=lambda: _small_delay_m(_LIGHT),
        measured=lambda: _half_depth_m(_LIGHT),
        # Left out by the law: the shift's share of the eyes' distance squared,
        # (0.94 mm / 63 mm)² ≈ 2·10⁻⁴, and sin(ωΔt/2) against ωΔt/2, 10⁻⁶.
        tolerance=1e-3,
        sources=(_DISPARITY, _PLAN, _DELAY, _EYES),
        derived=True,
        setting=_setting(_LIGHT),
    ),
    Case(
        key="ends",
        unit="m",
        expected=lambda: 0.0,
        measured=lambda: engine.depth_m(_PAGE, _end_s(_PAGE)),
        # Two sines of one angle, mirrored: naught to rounding, of 2 m.
        tolerance=1e-12,
        sources=(_CATCH_UP, _PERIOD),
        derived=True,
        setting=_setting(_PAGE, _end_s(_PAGE)),
    ),
)
