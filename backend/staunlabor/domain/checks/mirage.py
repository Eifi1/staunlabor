"""The floating image, checked: the ray from the coin against the parabola's
reflective property, where it meets the axis again against the focal length a
ruler gives from the bowl's width and depth, the image of a point beside the
axis against the ray matrices, and the image of a lifted mirror against the
mirror equation.

What is measured is what the page draws: the engine's ``trace`` of one ray,
and its ``image_of`` a point from the page's fan of rays. The matrices and
the mirror equation are multiplied and solved here by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mirage as engine

_REFLECTIVE = Source(
    cite="Wikipedia, “Parabola”, lead",
    url="https://en.wikipedia.org/wiki/Parabola",
    quote="Parabolas have the property that, if they are made of material that reflects light, then light that "
    "travels parallel to the axis of symmetry of a parabola and strikes its concave side is reflected to its focus, "
    "regardless of where on the parabola the reflection occurs. Conversely, light that originates from a point "
    'source at the focus is reflected into a parallel ("collimated") beam, leaving the parabola parallel '
    "to the axis of symmetry.",
)
_CHORD = Source(
    cite="Wikipedia, “Parabola”, §“Focal length calculated from parameters of a chord”",
    url="https://en.wikipedia.org/wiki/Parabola",
    quote="Suppose a chord crosses a parabola perpendicular to its axis of symmetry. Let the length of the chord "
    "between the points where it intersects the parabola be c and the distance from the vertex of the parabola to "
    "the chord, measured along the axis of symmetry, be d. The focal length, f, of the parabola is given by "
    "f = c²/(16d).",
)
_RADIUS = Source(
    cite="Wikipedia, “Parabola”, §“Focal length and radius of curvature at the vertex”",
    url="https://en.wikipedia.org/wiki/Parabola",
    quote="The focal length of a parabola is half of its radius of curvature at its vertex.",
)
_MIRAGE = Source(
    cite="Adhya, Noé and Metcalf, “A matrix analysis of the ‘Mirage’ optical-illusion toy”, abstract, "
    "Laser Teaching Center, Stony Brook University (2006)",
    url="https://stonybrook.edu/laser/_wise/wise187/2006/abstract/abstract.txt",
    quote="The Mirage toy is composed of two identical horizontal concave mirrors, placed one on top of the other. "
    "The upper mirror has a large hole in the center allowing light rays to pass through. Light reflected from a "
    "small object standing at the center of the bottom mirror is reflected twice between the two concave mirrors "
    'before passing through the hole and forming the floating "real" image. … the mirrors have a parabolic shape that can be well '
    "approximated by a circle with radius R = 6.35 inches. The focal length is 1/2 this value, and the mirrors "
    "are exactly one focal length apart.",
)
_MATRIX = Source(
    cite="Adhya, research journal, “March 10th -> April 7th”, Laser Teaching Center, Stony Brook University (2006)",
    url="https://stonybrook.edu/laser/_wise/wise187/2006/journal/journal.txt",
    quote="When the mirror's separation are one focal length, as light emerges through the hole to the bottom mirror "
    "the sequence is drift, reflect, drift, reflect, and drift to form the real image. … If we define the result "
    "2x2 matrix to have elements A, B, C, and D, then the condition for the real image of the object to focus is "
    "when the element B=0. When B=0, then the element A is the magnification.",
)
_RTM = Source(
    cite="Wikipedia, “Ray transfer matrix analysis”, §“Free space example” and the table of matrices",
    url="https://en.wikipedia.org/wiki/Ray_transfer_matrix_analysis",
    quote="As one example, if there is free space between the two planes, the ray transfer matrix is given by: "
    "S = (1 d; 0 1), where d is the separation distance (measured along the optical axis) between the two "
    "reference planes. … Reflection from a curved mirror: (1 0; −2/R_e 1) … R = radius of curvature, R > 0 for "
    "concave, valid in the paraxial approximation",
)
_MIRROR = Source(
    cite="Wikipedia, “Curved mirror”, §“Mirror equation, magnification, and focal length”",
    url="https://en.wikipedia.org/wiki/Curved_mirror",
    quote="The Gaussian mirror equation, also known as the mirror and lens equation, relates the object distance "
    "d_o and image distance d_i to the focal length f: 1/d_o + 1/d_i = 1/f. The sign convention used here is that "
    "the focal length is positive for concave mirrors and negative for convex ones, and d_o and d_i are positive "
    "when the object and image are in front of the mirror, respectively. (They are positive when the object or "
    "image is real.)",
)

_TOY = engine.Mirage()
#: The ray from the lower vertex, from straight up: it meets the upper mirror
#: 4.3 cm out, past the hole's edge.
_ANGLE_DEG = 30.0
#: The point beside the axis, on the lower mirror.
_BESIDE_M = 0.001
#: The upper mirror lifted.
_LIFT_M = 0.01


def _ray() -> engine.Ray:
    """The ray from the lower vertex, the upper mirror's focus, as the page traces it."""
    return engine.trace(_TOY, 0.0, 0.0, math.radians(_ANGLE_DEG))


def _tilt_deg() -> float:
    """The drawn ray between the upper mirror and the lower, against straight down."""
    ray = _ray()
    dx, dy = ray.xs[2] - ray.xs[1], ray.ys[2] - ray.ys[1]
    return math.degrees(math.atan2(dx, -dy))


def _crossing_m() -> float:
    """Where the drawn ray, off the lower mirror, crosses the axis: on the
    straight line through its last two points."""
    ray = _ray()
    x2, y2, x3, y3 = ray.xs[2], ray.ys[2], ray.xs[3], ray.ys[3]
    return y2 + (0.0 - x2) * (y3 - y2) / (x3 - x2)


def _focal_by_ruler() -> float:
    """f = c²/(16d): the bowl's width across its rim, and its depth there."""
    c = 2 * engine.rim_m(_TOY)
    d = engine.bottom_y(_TOY, engine.rim_m(_TOY))
    return c * c / (16 * d)


def _times(p: list[list[float]], q: list[list[float]]) -> list[list[float]]:
    return [[sum(p[i][k] * q[k][j] for k in range(2)) for j in range(2)] for i in range(2)]


def _beside_by_matrices() -> float:
    """Drift f up, the upper mirror (R = 2f), drift f down, the lower mirror,
    drift f up: B = 0, and the point's distance from the axis times A."""
    f = _TOY.focal_m
    drift = [[1.0, f], [0.0, 1.0]]
    mirror = [[1.0, 0.0], [-2 / (2 * f), 1.0]]
    total = drift
    for step in (mirror, drift, mirror, drift):
        total = _times(step, total)
    assert abs(total[0][1]) < 1e-15, "the matrices image the vertex onto the vertex"
    return total[0][0] * _BESIDE_M


def _beside_traced() -> float:
    image = engine.image_of(_TOY, _BESIDE_M, engine.bottom_y(_TOY, _BESIDE_M))
    assert image is not None
    return image.x


def _lifted_by_mirror_equation() -> float:
    """1/d_o + 1/d_i = 1/f for the upper mirror, the vertex d = f + lift below
    it; then for the lower one, the first image as its object (behind it, below
    the lower vertex: negative)."""
    f = _TOY.focal_m
    d = f + _LIFT_M
    first = 1 / (1 / f - 1 / d)
    return 1 / (1 / f - 1 / (d - first))


def _lifted_traced() -> float:
    image = engine.image_of(engine.Mirage(lift_m=_LIFT_M), 0.0, 0.0)
    assert image is not None
    return image.y


def _setting(lift_m: float = 0.0, coin_x_m: float = 0.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the toy, the lift and where the coin lies."""
    return {
        "focal_m": _TOY.focal_m,
        "hole_m": _TOY.hole_m,
        "lift_m": lift_m,
        "coin_x_m": coin_x_m,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="parallel",
        unit="°",
        expected=lambda: 0.0,
        measured=_tilt_deg,
        # The normal, the reflection and the next hit: rounding, in degrees.
        tolerance=1e-12,
        sources=(_REFLECTIVE,),
        setting=_setting(),
    ),
    Case(
        key="focus",
        unit="m",
        expected=_focal_by_ruler,
        measured=_crossing_m,
        # Two reflections and a straight line: rounding.
        tolerance=1e-12,
        sources=(_REFLECTIVE, _CHORD, _MIRAGE),
        setting=_setting(),
    ),
    Case(
        key="turned",
        unit="m",
        expected=_beside_by_matrices,
        measured=_beside_traced,
        # The matrices hold to first order in the distance from the axis: at
        # 1 mm the point lies 3 µm above the vertex and the rays far from the
        # axis meet a little off, together some 6·10⁻⁶ of it.
        tolerance=1e-4,
        sources=(_RTM, _RADIUS, _MATRIX),
        derived=True,
        setting=_setting(coin_x_m=_BESIDE_M),
    ),
    Case(
        key="lifted",
        unit="m",
        expected=_lifted_by_mirror_equation,
        measured=_lifted_traced,
        # The mirror equation holds near the axis; the image's rays meet the
        # mirrors past the hole's edge, far from it, and bunch 0.05 mm
        # higher, 7·10⁻⁴ of it.
        tolerance=1e-3,
        sources=(_MIRROR, _MIRAGE),
        derived=True,
        setting=_setting(lift_m=_LIFT_M),
    ),
)
