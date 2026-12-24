"""The body with one rest, checked: a flat plate's four rests, against Várkonyi and
Domokos's account of the theorem on plane bodies; the solid's two rests and the height
of its lowest, against Sloan's equations; a weighted disc's one low, against the lever
(derived); what a half turn of the pushes leaves over, against a plain sum over the
solid's volume (derived); and the push at which the solid turns hollow, against the
bend of its meridian taken by differences (derived).

The last is where checking found something: Sloan's note says a push of 0.17 or smaller
"should suffice" for a convex body; by its own equation the skin at the low is hollow
along the meridian from 0.0368 on (slantwise a little sooner). The page uses at most nine tenths of that.

There is no route: the page draws the browser port (``simulate/gomboc.ts``), held to this
engine by ``engine-cases.json``; what is measured here is the engine's :func:`figures`,
the numbers the page shows. The expected values are worked out here by other means,
never by the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gomboc as engine

_CITE_VD = (
    "P. L. Várkonyi, G. Domokos, “Mono-monostatic bodies: the answer to Arnold's question”, "
    "The Mathematical Intelligencer 28(4), 34–38 (2006)"
)
_URL_VD = "https://www.gomboc.eu/docs/100.pdf"
_CITE_SLOAN = "M. L. Sloan, “An Analytical Gomboc”, arXiv:2306.14914 (2023)"
_URL_SLOAN = "https://arxiv.org/abs/2306.14914"

_PLANE = Source(
    cite=_CITE_VD,
    url=_URL_VD,
    quote="In fact, in the 2D case one can prove [1] that among planar (slab-like) objects rolling along their "
    "circumference no monostatic bodies exist. … In 2D, stable and unstable equilibria always occur in pairs",
)
_EXTREMA = Source(
    cite=_CITE_VD,
    url=_URL_VD,
    quote="non-degenerate stable/unstable equilibria of the body correspond to local minima/maxima of R",
)
_TOY = Source(
    cite="Wikipedia, “Gömböc”, §History",
    url="https://en.wikipedia.org/wiki/G%C3%B6mb%C3%B6c",
    quote="A sphere weighted so that its center of mass is shifted from the geometrical center is mono-monostatic. "
    "However, it is inhomogeneous; its material density varies across its body.",
)
_SHAPE = Source(
    cite=f"{_CITE_SLOAN}, eq. 16 and 17",
    url=_URL_SLOAN,
    quote="r⁴ = 1 + 4ε sin(θ) cos(φ − 3π/2 (cos(θ) − cos³(θ)/3)) … with a single stable equilibrium point at θ = π/2, "
    "φ = π and a single unstable equilibrium point at θ = π/2, φ = 0.",
)
_CENTRE = Source(
    cite=f"{_CITE_SLOAN}, §1",
    url=_URL_SLOAN,
    quote="Since r = 0 is the center of mass of the Gomboc, we require: ∫ d³V x(r, θ, φ) = 0 … The boundary "
    "r = F(θ, φ) being single valued in θ, φ, the r integration is trivial",
)
_CONVEX = Source(
    cite=f"{_CITE_SLOAN}, §1 and §2",
    url=_URL_SLOAN,
    quote="As with all convex Gomboc shapes, the radius of curvature must be positive at each point on the Gomboc "
    "surface. … Examination of the convexity requirement for this Gomboc shape indicates that a value of ε = 0.17 or "
    "smaller should suffice.",
)

_BODY = engine.Shape()
_HALF = engine.Shape(turn=0.5)
_TOY_DISC = engine.Shape(figure="slice", oval=0.0, egg=0.0, weight=0.3)
_OVAL = engine.Shape(figure="slice", oval=0.1, egg=0.0)
#: The page's drawing: a ball 50 mm in radius.
_MM = 50.0


def _r4(eps: float, turn: float, theta: float, phi: float) -> float:
    """The source's ``r⁴``, the winding ``turn`` times his."""
    c = math.cos(theta)
    return 1 + 4 * eps * math.sin(theta) * math.cos(phi - turn * 1.5 * math.pi * (c - c**3 / 3))


def _hollow_from(turn: float) -> float:
    """The push at which the meridian through the low (``φ = π``) stops bulging
    there, ``r² + 2r'² − r·r'' = 0``: derivatives by differences, the push by halving."""

    def bulge(eps: float) -> float:
        h = 1e-3
        a, b, c = (_r4(eps, turn, math.pi / 2 + d, math.pi) ** 0.25 for d in (-h, 0.0, h))
        return b * b + 2 * ((c - a) / (2 * h)) ** 2 - b * (a - 2 * b + c) / (h * h)

    low, high = 0.0, 0.2
    for _ in range(50):
        mid = (low + high) / 2
        low, high = (mid, high) if bulge(mid) > 0 else (low, mid)
    return low


def _sum_over_volume(eps: float, turn: float) -> float:
    """The centre of mass along ``φ = 0``: ``∫x dV/∫dV``, cell by cell over the directions."""
    n = 180
    moment = volume = 0.0
    for i in range(n):
        theta = math.pi * (i + 0.5) / n
        for j in range(n):
            phi = 2 * math.pi * (j + 0.5) / n
            f = _r4(eps, turn, theta, phi)
            volume += math.sin(theta) * f**0.75 / 3
            moment += math.sin(theta) ** 2 * math.cos(phi) * f / 4
    return moment / volume


def _setting(**values: float | str) -> dict[str, float | str]:
    out: dict[str, float | str] = {
        "figure": "body",
        "oval": 0.1,
        "egg": 0.03,
        "weight": 0.0,
        "turn": 1.0,
        "depth": 0.9,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="plane",
        unit="",
        # Two lows and two highs: an oval has the least a homogeneous flat plate can have.
        expected=lambda: 4.0,
        measured=lambda: float(engine.figures(_OVAL).lows + engine.figures(_OVAL).highs),
        tolerance=0.0,
        sources=(_PLANE, _EXTREMA),
        setting=_setting(figure="slice", egg=0.0),
    ),
    Case(
        key="toy",
        unit="mm",
        # A point mass of 0.3 of the whole on the rim: the centre 15 mm off the middle, 35 mm over the table.
        expected=lambda: _MM * (1 - 0.3),
        measured=lambda: engine.figures(_TOY_DISC).lowest_mm,
        tolerance=1e-9,
        sources=(_TOY,),
        derived=True,
        setting=_setting(figure="slice", oval=0.0, egg=0.0, weight=0.3),
    ),
    Case(
        key="two",
        unit="",
        # One stable and one unstable equilibrium, and no saddle.
        expected=lambda: 2.0,
        measured=lambda: float(
            sum((engine.figures(_BODY).lows, engine.figures(_BODY).highs, engine.figures(_BODY).saddles))
        ),
        tolerance=0.0,
        sources=(_SHAPE, _EXTREMA),
        setting=_setting(),
    ),
    Case(
        key="low",
        unit="mm",
        # ε = 0.9/(5 + (3π/2)²) = 0.03308, and at θ = π/2, φ = π the source's r is (1 − 4ε)^(1/4) = 0.96514.
        expected=lambda: _MM * _r4(0.9 / (5 + (1.5 * math.pi) ** 2), 1.0, math.pi / 2, math.pi) ** 0.25,
        measured=lambda: engine.figures(_BODY).lowest_mm,
        tolerance=1e-9,
        sources=(_SHAPE,),
        setting=_setting(),
    ),
    Case(
        key="half_turn",
        unit="mm",
        # The pushes turn half round only: 2.73 mm are left over.
        expected=lambda: _MM * _sum_over_volume(0.9 / (5 + (0.75 * math.pi) ** 2), 0.5),
        measured=lambda: engine.figures(_HALF).off_mm,
        # The plain sum over 180 × 180 directions is good to about 1e-5.
        tolerance=1e-3,
        sources=(_CENTRE, _SHAPE),
        derived=True,
        setting=_setting(turn=0.5),
    ),
    Case(
        key="hollow",
        unit="",
        # 1/(5 + (3π/2)²) = 0.03676, not 0.17.
        expected=lambda: _hollow_from(1.0),
        measured=lambda: engine.figures(_BODY).push_most,
        # Differences a thousandth apart: good to about 1e-5.
        tolerance=1e-3,
        sources=(_CONVEX, _SHAPE),
        derived=True,
        setting=_setting(),
    ),
)
