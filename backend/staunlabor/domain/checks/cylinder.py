"""One wire, two shapes, checked: the wire behind the square's corner as the
meeting of two lines of sight, Sugihara's construction, worked by hand as the
crossing of two lines in space; the front eye's picture of the wire on the
square's side and the back eye's on the circle, by the pinhole formula of
Wikipedia's "3D projection"; the wire's distance from the axis the same with
the eye points three times as far (derived, the intercept theorem); the corner
seen from the side, by that article's camera transform; and the wire's length
against its arc-length integral by Simpson's rule (derived).

The task's references were written from memory. Sugihara's "Ambiguous
cylinders: a new class of impossible objects" (*Computer Aided Drafting, Design
and Manufacturing* 25, 2015) was not found online; his construction is quoted
from his "Thickness design for ambiguous cylinder illusion" (*Japan Journal of
Industrial and Applied Mathematics* 35, 2018), read from the author's copy at
Meiji University, which reviews it. There is no Wikipedia article on the
ambiguous cylinder illusion; "3D projection" stands for the perspective.

There is no time loop: the page draws the browser port
(``simulate/cylinder.ts``), held to this engine by ``engine-cases.json``; what
is measured here is the engine's wire and picture, the points the page draws.
The expected values are the sources' constructions worked by hand: lines
crossed by their closest points, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import two_views as engine

_URL_SUGIHARA = "https://meiji.repo.nii.ac.jp/record/73/files/jjiam_35_391.pdf"
_CITE_SUGIHARA = (
    "K. Sugihara, “Thickness design for ambiguous cylinder illusion”, Japan Journal of Industrial and Applied "
    "Mathematics 35, 391–409 (2018), doi:10.1007/s13160-017-0263-y, §2 (the author's copy)"
)
_URL_PROJECTION = "https://en.wikipedia.org/wiki/3D_projection"

_GOAL = Source(
    cite=_CITE_SUGIHARA,
    url=_URL_SUGIHARA,
    quote="Let A and B be two curves on H. … Our goal is to construct a space curve, say C(x), that coincides with "
    "A(x) when it is seen from E1, and coincides with B(x) when seen from E2.",
)
_MEET = Source(
    cite=_CITE_SUGIHARA,
    url=_URL_SUGIHARA,
    quote="For any fixed x, 0 ≤ x ≤ 1, the four points E1, E2, A(x), and B(x) are on a common plane because the line "
    "E1E2 and the line A(x)B(x) are parallel. Hence, the line E1A(x) and the line E2B(x) intersect. Let the point of "
    "intersection be denoted by C(x). Note that the point C(x) coincides with A(x) when it is seen from E1 and "
    "coincides with B(x) when seen from E2.",
)
_PINHOLE = Source(
    cite="Wikipedia, “3D projection”, §Diagram",
    url=_URL_PROJECTION,
    quote="To determine which screen x-coordinate corresponds to a point at Ax, Az multiply the point coordinates "
    "by: Bx = Ax · Bz/Az where Bx is the screen x coordinate, Ax is the model x coordinate, Bz is the focal "
    "length—the axial distance from the camera center to the image plane, Az is the subject distance. Because the "
    "camera is in 3D, the same works for the screen y coordinate, substituting y for x in the above diagram and "
    "equation.",
)
_CAMERA = Source(
    cite="Wikipedia, “3D projection”, §Perspective projection",
    url=_URL_PROJECTION,
    quote="Alternatively, without using matrices (let us replace ax − cx with x and so on, and abbreviate cos(θα) "
    "to cosα and sin(θα) to sinα): dx = cosy (sinz y + cosz x) − siny z, dy = sinx (cosy z + siny (sinz y + "
    "cosz x)) + cosx (cosz y − sinz x), dz = cosx (cosy z + siny (sinz y + cosz x)) − sinx (cosz y − sinz x). This "
    "transformed point can then be projected onto the 2D plane using the formula (here, x/y is used as the "
    "projection plane; literature also may use x/z): bx = (ez/dz) dx + ex, by = (ez/dz) dy + ey.",
)
_INTERCEPT = Source(
    cite="Wikipedia, “Intercept theorem”, §Formulation of the theorem",
    url="https://en.wikipedia.org/wiki/Intercept_theorem",
    quote="The ratio of the two segments on the same ray starting at S equals the ratio of the segments on the "
    "parallels: |SA|/|SB| = |SC|/|SD| = |AC|/|BD|",
)
_ARC = Source(
    cite="Wikipedia, “Arc length”, §General approach",
    url="https://en.wikipedia.org/wiki/Arc_length",
    quote="More generally, for curves that are not necessarily in the plane, let f: [a, b] → ℝⁿ be continuously "
    "differentiable (i.e., the derivative is a continuous function) function. The length of the curve is given by "
    "the formula L(f) = ∫ₐᵇ |f′(t)| dt where |f′(t)| is the Euclidean norm of the tangent vector f′(t) to the "
    "curve.",
)

#: The page's wire, written out again by hand: a square 30 cm wide in front, a
#: circle 30 cm across behind, the eye points 1 m either side of the middle.
_HALF = 0.15
_D = 1.0
_PAGE = engine.Wire()
#: The wire's points are 0.5° apart: 30° is the 60th, 45° the 90th, 90° the 180th.
_AT_30, _AT_45, _AT_90 = 60, 90, 180

Vec3 = tuple[float, float, float]


def _meet(e1: Vec3, a: Vec3, e2: Vec3, b: Vec3) -> Vec3:
    """Where the line from ``e1`` through ``a`` meets the line from ``e2``
    through ``b``: the first's point nearest the second, by the two lines'
    normal equations (they cross, so nearest is on both)."""
    u = tuple(a[i] - e1[i] for i in range(3))
    v = tuple(b[i] - e2[i] for i in range(3))
    w = tuple(e1[i] - e2[i] for i in range(3))

    def dot(p: tuple[float, ...], q: tuple[float, ...]) -> float:
        return sum(p[i] * q[i] for i in range(3))

    uu, uv, vv, uw, vw = dot(u, u), dot(u, v), dot(v, v), dot(u, w), dot(v, w)
    s = (uv * vw - vv * uw) / (uu * vv - uv * uv)
    return (e1[0] + s * u[0], e1[1] + s * u[1], e1[2] + s * u[2])


def _front_eye(d: float = _D) -> Vec3:
    return (0.0, 0.0, -d)


def _back_eye(d: float = _D) -> Vec3:
    return (0.0, 0.0, d)


def _corner(d: float = _D) -> Vec3:
    """The wire behind the square's upper right corner: the front eye's line
    through the corner meets the back eye's through the circle at 45°."""
    on_circle = _HALF / math.sqrt(2)
    return _meet(_front_eye(d), (_HALF, _HALF, 0.0), _back_eye(d), (on_circle, on_circle, 0.0))


def _on_side() -> Vec3:
    """The wire at 30°: the front eye's line through the square's right side,
    ``(a, a·tan 30°)``, meets the back eye's through the circle at 30°."""
    phi = math.radians(30)
    side = (_HALF, _HALF * math.tan(phi), 0.0)
    circle = (_HALF * math.cos(phi), _HALF * math.sin(phi), 0.0)
    return _meet(_front_eye(), side, _back_eye(), circle)


def _star_tip() -> Vec3:
    """A star 30 cm wide in front, a circle 20 cm across behind: the front eye's
    line through the star's tip, ``0.15 m/cos 18°`` up, meets the back eye's
    through the top of the circle, 0.10 m up."""
    tip = (0.0, _HALF / math.cos(math.radians(18)), 0.0)
    return _meet(_front_eye(), tip, _back_eye(), (0.0, 0.10, 0.0))


def _camera(a: Vec3, c: Vec3, theta: Vec3, e: Vec3) -> tuple[float, float]:
    """The source's camera transform without matrices, then its projection."""
    x, y, z = a[0] - c[0], a[1] - c[1], a[2] - c[2]
    sx, sy, sz = (math.sin(t) for t in theta)
    cx, cy, cz = (math.cos(t) for t in theta)
    dx = cy * (sz * y + cz * x) - sy * z
    dy = sx * (cy * z + sy * (sz * y + cz * x)) + cx * (cz * y - sz * x)
    dz = cx * (cy * z + sy * (sz * y + cz * x)) - sx * (cz * y - sz * x)
    return (e[2] / dz * dx + e[0], e[2] / dz * dy + e[1])


def _length_by_simpson(pieces: int = 2000) -> float:
    """The page's wire's length, ``∫|p′(φ)| dφ``: eight alike pieces between a
    side's middle and a corner, on each of which, with ``c = cos φ``,
    ``s = sin φ``, the square ``a/c`` and the circle ``R``,
    ``r = 2aR/(Rc + a)``, ``r′ = 2aR²s/(Rc + a)²``, ``z′ = −2aRDs/(Rc + a)²``,
    ``|p′|² = r² + r′² + z′²``; Simpson's rule on ``pieces`` strips."""
    a, big_r = _HALF, _HALF

    def speed(phi: float) -> float:
        c, s = math.cos(phi), math.sin(phi)
        q = big_r * c + a
        r = 2 * a * big_r / q
        dr = 2 * a * big_r * big_r * s / (q * q)
        dz = -2 * a * big_r * _D * s / (q * q)
        return math.sqrt(r * r + dr * dr + dz * dz)

    h = (math.pi / 4) / pieces
    total = speed(0.0) + speed(math.pi / 4)
    total += sum((4 if k % 2 else 2) * speed(k * h) for k in range(1, pieces))
    return 8 * total * h / 3


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's square and circle, 30 cm
    each, the eye points 1 m from the middle, seen from the front eye, level;
    and what the case changes."""
    out: dict[str, float | str] = {
        "front": "square",
        "back": "circle",
        "front_m": 0.3,
        "back_m": 0.3,
        "eye_m": _D,
        "around_deg": 0.0,
        "up_deg": 0.0,
    }
    out.update(values)
    return out


_STAR = engine.Wire(front="star", back_m=0.20)
_FAR = engine.Wire(eye_m=3.0)

CASES: tuple[Case, ...] = (
    Case(
        key="corner",
        unit="m",
        # The two lines meet at z = −(√2 − 1)² m = −0.17157 m: 17.2 cm towards the front eye.
        expected=lambda: _corner()[2],
        measured=lambda: engine.wire(_PAGE)[_AT_45][2],
        # The crossing of two lines by another hand.
        tolerance=1e-12,
        sources=(_MEET,),
        setting=_setting(around_deg=90.0),
    ),
    Case(
        key="front",
        unit="m",
        # Seen from the front eye, the wire at 30° is on the square's right side, 0.15 m from the middle.
        expected=lambda: _on_side()[0] * _D / (_on_side()[2] + _D),
        measured=lambda: engine.picture(_PAGE, 0.0, 0.0)[_AT_30][0],
        tolerance=1e-12,
        sources=(_GOAL, _PINHOLE),
        setting=_setting(),
    ),
    Case(
        key="back",
        unit="m",
        # Seen from the back eye, the wire behind the star's tip is on the 20 cm circle, 0.10 m up.
        expected=lambda: _star_tip()[1] * _D / (_D - _star_tip()[2]),
        measured=lambda: engine.picture(_STAR, 180.0, 0.0)[_AT_90][1],
        tolerance=1e-12,
        sources=(_GOAL, _PINHOLE),
        setting=_setting(front="star", back_m=0.2, around_deg=180.0),
    ),
    Case(
        key="harmonic",
        unit="m",
        # 2 · 0.21213 · 0.15/(0.21213 + 0.15) = 0.17574 m from the axis, as with the eye points 1 m out.
        expected=lambda: 2 * (_HALF * math.sqrt(2)) * _HALF / (_HALF * math.sqrt(2) + _HALF),
        measured=lambda: math.hypot(engine.wire(_FAR)[_AT_45][0], engine.wire(_FAR)[_AT_45][1]),
        tolerance=1e-12,
        sources=(_INTERCEPT, _MEET),
        derived=True,
        setting=_setting(eye_m=3.0, around_deg=90.0),
    ),
    Case(
        key="side",
        unit="m",
        # From the right, 1 m out, turned −90°: the corner 0.19592 m left of the middle, its depth seen.
        expected=lambda: _camera(_corner(), (_D, 0.0, 0.0), (0.0, -math.pi / 2, 0.0), (0.0, 0.0, _D))[0],
        measured=lambda: engine.picture(_PAGE, 90.0, 0.0)[_AT_45][0],
        tolerance=1e-12,
        sources=(_CAMERA, _MEET),
        setting=_setting(around_deg=90.0),
    ),
    Case(
        key="length",
        unit="m",
        # 1.78589 m by Simpson's rule; the page's 720 chords of 0.5° fall 7·10⁻⁶ short of it.
        expected=_length_by_simpson,
        measured=lambda: engine.figures(_PAGE).length_m,
        tolerance=1e-5,
        sources=(_ARC, _INTERCEPT),
        derived=True,
        setting=_setting(around_deg=60.0),
    ),
)
