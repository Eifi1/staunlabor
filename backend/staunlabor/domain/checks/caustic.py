"""The heart in the coffee cup, checked: the sun's curve against the nephroid
and its length, the lamp's against the cardioid, the point of the sun's
curve against a round mirror's focal length, and the point after a second
reflection against the mirror equation.

What is measured is what the page draws and states: the engine's ``trace`` of
one ray, the point of the curve it touches, and the curve's ``figures``. The
expected values come from the sources' own curves and formulas, in their own
frames, moved into the page's cup here by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import caustic as engine

_NEPHROID = Source(
    cite="Wikipedia, “Nephroid”, §“Nephroid as caustic of one half of a circle”",
    url="https://en.wikipedia.org/wiki/Nephroid",
    quote="If in the plane parallel light rays meet a reflecting half of a circle (see diagram), then the reflected "
    "rays are tangent to a nephroid. … The circle may have the origin as midpoint (as in the previous section) and "
    "its radius is 4. The circle has the parametric representation k(φ) = 4(cos φ, sin φ). … Hence the reflected "
    "ray is part of the line with equation cos 2φ·x + sin 2φ·y = 4 cos φ, which is tangent to the nephroid of the "
    "previous section at point P: (3 cos φ + cos 3φ, 3 sin φ + sin 3φ)",
)
_NEPHROID_LENGTH = Source(
    cite="Wikipedia, “Nephroid”, §“Metric properties” and §“Orientation”",
    url="https://en.wikipedia.org/wiki/Nephroid",
    quote="If the cusps are on the y-axis the parametric representation is x = 3a cos φ + a cos 3φ, "
    "y = 3a sin φ + a sin 3φ. … For the nephroid above the arclength is L = 24a",
)
_CARDIOID = Source(
    cite="Wikipedia, “Cardioid”, §“Cardioid as caustic of a circle”, with its figure",
    url="https://en.wikipedia.org/wiki/Cardioid",
    quote="Cardioid as caustic of a circle with light source (right) on the perimeter … "
    "If in the plane there is a light source at a point Z on the perimeter of a circle which is reflecting "
    "any ray, then the reflected rays within the circle are tangents of a cardioid. … As in the previous section "
    "the circle may have midpoint (1,0) and radius 3. … which is tangent of the cardioid with polar equation "
    "r = 2(1 + cos φ)",
)
_FOCAL = Source(
    cite="Wikipedia, “Focal length”, §“In optics”",
    url="https://en.wikipedia.org/wiki/Focal_length",
    quote="For a spherically curved mirror in air, the magnitude of the focal length is equal to the radius of "
    "curvature of the mirror divided by two.",
)
_MIRROR = Source(
    cite="Wikipedia, “Curved mirror”, §“Mirror equation, magnification, and focal length”",
    url="https://en.wikipedia.org/wiki/Curved_mirror",
    quote="The Gaussian mirror equation, also known as the mirror and lens equation, relates the object distance "
    "d_o and image distance d_i to the focal length f: 1/d_o + 1/d_i = 1/f. The sign convention used here is that "
    "the focal length is positive for concave mirrors and negative for convex ones, and d_o and d_i are positive "
    "when the object and image are in front of the mirror, respectively.",
)

#: The nephroid's frame: the light from below, travelling up (``+y``), on a
#: circle of radius 4 about the origin.
_NEPHROID_FROM_DEG = 270.0
_NEPHROID_RADIUS = 4.0
#: The ray that meets the wall at φ = 60° in that frame: half the radius off
#: the middle line, at 30° from the wall's normal.
_PHI_DEG = 60.0
#: The cardioid's frame: a circle of radius 3 about (1, 0), the lamp on it at
#: (4, 0), to the right.
_CARDIOID_FROM_DEG = 0.0
_CARDIOID_RADIUS = 3.0
_CARDIOID_MIDDLE = (1.0, 0.0)


def _nephroid_hand() -> float:
    """The source's point P for φ = 60°, its distance from the circle's middle,
    in the circle's radius: |(3 cos φ + cos 3φ, 3 sin φ + sin 3φ)|/4."""
    phi = math.radians(_PHI_DEG)
    x = 3 * math.cos(phi) + math.cos(3 * phi)
    y = 3 * math.sin(phi) + math.sin(3 * phi)
    return math.hypot(x, y) / _NEPHROID_RADIUS


def _nephroid_ray() -> engine.RayPath:
    """The ray meeting the wall at φ = 60°: the light travels up, so it meets
    the wall at 90° − φ from the normal, to the right of the middle line, which
    the engine counts as below zero (its side is the light's way turned left)."""
    setup = engine.Caustic(light="sun", from_deg=_NEPHROID_FROM_DEG)
    return engine.trace(setup, -math.radians(90.0 - _PHI_DEG))


def _nephroid_traced() -> float:
    path = _nephroid_ray()
    phi = math.radians(_PHI_DEG)
    hit = path.walls[0]
    assert math.hypot(hit[0] - math.cos(phi), hit[1] - math.sin(phi)) < 1e-12, "the ray meets the wall at φ"
    return math.hypot(*path.touches[0])


def _cusp_hand() -> float:
    """The middle rays are paraxial: they meet at the focus, R/2 before the
    wall, so R − R/2 = R/2 from the middle."""
    radius = 1.0
    return radius - radius / 2


def _length_hand() -> float:
    """The sun lights one half of the circle: half the nephroid, 24a/2, with
    a = 1 for the source's circle of radius 4, so a = R/4 in the cup's."""
    a = 1.0 / _NEPHROID_RADIUS
    return 24 * a / 2


def _cardioid_hand() -> float:
    """The cardioid's cusp, r = 0 at φ = π: the origin, 1 from the circle's
    middle (1, 0) of radius 3, so R/3 from the middle, away from the lamp."""
    phi = math.pi
    r = 2 * (1 + math.cos(phi))
    cusp = (r * math.cos(phi), r * math.sin(phi))
    return math.hypot(cusp[0] - _CARDIOID_MIDDLE[0], cusp[1] - _CARDIOID_MIDDLE[1]) / _CARDIOID_RADIUS


def _twice_hand() -> float:
    """The middle rays after a second reflection: off the far wall they meet
    at its focus f = R/2; the near wall sees that point d_o = 3R/2 before it,
    and 1/d_o + 1/d_i = 1/f puts its image d_i = 3R/4 before the near wall:
    R/4 from the middle, on the light's side (below zero)."""
    radius = 1.0
    f = radius / 2
    d_o = 2 * radius - f
    d_i = 1 / (1 / f - 1 / d_o)
    return -(radius - d_i)


def _setting(light: str, from_deg: float, reflections: int = 1) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the light, where it comes from (the
    lamp on the rim) and the reflections."""
    return {"light": light, "from_deg": from_deg, "distance": 1.0, "reflections": reflections}


CASES: tuple[Case, ...] = (
    Case(
        key="nephroid",
        unit="R",
        expected=_nephroid_hand,
        measured=_nephroid_traced,
        # The source's point by its formula, the engine's by Coddington's
        # equation along the traced ray: rounding.
        tolerance=1e-12,
        sources=(_NEPHROID,),
        setting=_setting("sun", _NEPHROID_FROM_DEG),
    ),
    Case(
        key="cusp",
        unit="R",
        expected=_cusp_hand,
        measured=lambda: engine.figures(engine.Caustic(light="sun")).meet[0],
        tolerance=1e-12,
        sources=(_FOCAL,),
        setting=_setting("sun", 180.0),
    ),
    Case(
        key="length",
        unit="R",
        expected=_length_hand,
        measured=lambda: engine.figures(engine.Caustic(light="sun")).length[0],
        # The page measures the curve as 2000 straight pieces: they cut its
        # bends short by 4·10⁻⁷ of it.
        tolerance=1e-6,
        sources=(_NEPHROID_LENGTH, _NEPHROID),
        derived=True,
        setting=_setting("sun", 180.0),
    ),
    Case(
        key="cardioid",
        unit="R",
        expected=_cardioid_hand,
        measured=lambda: engine.figures(engine.Caustic(light="lamp", from_deg=_CARDIOID_FROM_DEG)).meet[0],
        tolerance=1e-12,
        sources=(_CARDIOID,),
        setting=_setting("lamp", _CARDIOID_FROM_DEG),
    ),
    Case(
        key="twice",
        unit="R",
        expected=_twice_hand,
        measured=lambda: engine.figures(engine.Caustic(light="sun", reflections=2)).meet[1],
        tolerance=1e-12,
        sources=(_FOCAL, _MIRROR),
        derived=True,
        setting=_setting("sun", 180.0, 2),
    ),
)
