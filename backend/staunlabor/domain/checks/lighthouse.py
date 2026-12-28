"""The lens in steps, checked: how far a ring's face leans, by Fresnel's own formula and against the lens he had built, ring five of
its table; the width of the beam, against a mirror's of the same rule; how much brighter than the flame, by the quotient of the
surfaces; the weight of the first eight rings of the real lens, added up from its table (derived); and the whole lens's weight,
worked out by following the surface in small steps in place of the closed formula (derived).

The task named Wikipedia's "Fresnel lens" and "Lighthouse"; they have no numbers to check a model against. Alan Stevenson's
"Account of the Skerryvore Lighthouse" of 1848 has: Fresnel's formulas, the radii of the great lens and what was measured on it.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import fresnel_lens as engine

_BOOK = "A. Stevenson, “Account of the Skerryvore Lighthouse, with Notes on the Illumination of Lighthouses” (1848)"
_URL = "https://www.gutenberg.org/ebooks/75213"

_FORMULA = Source(
    cite=f"{_BOOK}, the calculation of the rings",
    url=_URL,
    quote="sin ε = sin i₁/μ … sin α = μ sin ε/√(μ² − 2 μ cos ε + 1) … α = the angle of emergence",
)
_INDEX = Source(
    cite=f"{_BOOK}, on annular lenses",
    url=_URL,
    quote="All his calculations were made in reference to an index of refraction of 1·51, which he had verified by repeated "
    "experiments",
)
_PLATE = Source(
    cite=f"{_BOOK}, Plate XII, “Annular lens of first order”",
    url=_URL,
    quote="TABLE OF ELEMENTS OF LENS IN MILLIMÈTRES … N° | RADIUS OF PERIPHERY | RADIUS OF CURVATURE | CO-ORDINATES TO CENTRES "
    "OF CURVATURE x | y … 5 | 350.50 | 719.84 | 565.27 | 84.86",
)
_MIRROR = Source(
    cite=f"{_BOOK}, on the divergence of paraboloidal mirrors",
    url=_URL,
    quote="In a mirror whose focal distance is 4 inches, and its greatest double ordinate 21 inches, illuminated by a flame 1 "
    "inch in diameter, we find by computation, that the greatest divergence is 14° 22′",
)
_LENS = Source(
    cite=f"{_BOOK}, on the divergence of annular lenses",
    url=_URL,
    quote="similar considerations must influence us in making the necessary arrangements, as in the case of reflectors. … "
    "Sin bAF = bF/AF = sin b′AF = Rad. of flame/Focal distance and twice bAF = the whole divergence at A.",
)
_QUOTIENT = Source(
    cite=f"{_BOOK}, “Illuminating Power of Lenses”",
    url=_URL,
    quote="practically, we shall not greatly err if we consider the quotient of the surface of the lens divided by the surface "
    "of the flame as the increased power of illumination by the use of the lens.",
)
_SURFACE = Source(
    cite=f"{_BOOK}, on the great lens",
    url=_URL,
    quote="an instrument, having about 1300 square inches of surface, and weighing 109 lb.",
)
_DENSITY = Source(
    cite="Wikipedia, “Soda–lime glass”, §Typical compositions and properties",
    url="https://en.wikipedia.org/wiki/Soda%E2%80%93lime_glass",
    quote="Density at 20 °C (68 °F), g/cm³ … 2.52 [container glass] … 2.53 [flat glass]",
)

_F = 920.0
_N = 1.51
_KG_MM3 = 2.53e-6
_INCH = 25.4
#: Plate XII's first eight rings: outer radius, radius of curvature, the centre's place along and across the axis, mm.
_TABLE = (
    (140.00, 483.50, 454.79, 0.00),
    (208.15, 543.60, 488.55, 13.08),
    (262.40, 598.62, 513.38, 31.72),
    (309.20, 659.77, 540.71, 57.00),
    (350.50, 719.84, 565.27, 84.86),
    (387.44, 779.48, 588.00, 114.93),
    (422.23, 846.45, 614.35, 151.50),
    (456.23, 911.30, 636.90, 189.55),
)


def _lean_deg(angle_deg: float) -> float:
    """Fresnel's formula at the lens's edge."""
    epsilon = math.asin(math.sin(math.radians(angle_deg / 2)) / _N)
    return math.degrees(math.asin(_N * math.sin(epsilon) / math.sqrt(_N**2 - 2 * _N * math.cos(epsilon) + 1)))


def _ring_five_deg() -> float:
    """How far the fifth ring leans at its outer edge: the edge's distance from the centre of curvature, across, over the radius."""
    edge, radius, _, across = _TABLE[4]
    return math.degrees(math.asin((edge + across) / radius))


def _table_kg() -> float:
    """The eight rings by thin shells: how thick the glass is follows from the circle each face is part of."""
    total, inner, shells = 0.0, 0.0, 2000
    for outer, radius, along, across in _TABLE:
        width = (outer - inner) / shells
        for i in range(shells):
            r = inner + (i + 0.5) * width
            total += math.tau * r * width * (math.sqrt(radius**2 - (r + across) ** 2) - along)
        inner = outer
    return total * _KG_MM3


def _followed_kg() -> float:
    """The whole lens, its surface followed from the rim inwards: at every height the face leans as Fresnel's formula has it."""
    edge, rim = 8.0, _F * math.tan(math.radians(31))

    def change(height: float, depth: float) -> tuple[float, float]:
        """How the thickness and the exit's distance from the axis change with the height on the flat face."""
        far = math.hypot(_F, height)
        v = math.asin(height / far / _N)
        lean, face = math.tan(v), math.tan(math.radians(_lean_deg(2 * math.degrees(math.atan2(height, _F)))))
        turn = (_F**2 / far**3) / (_N * math.cos(v) ** 3)
        deeper = -face * (1 + depth * turn) / (1 + face * lean)
        return deeper, 1 + depth * turn + deeper * lean

    def shell(height: float, depth: float) -> float:
        out = height + depth * height / math.sqrt(_N**2 * (_F**2 + height**2) - height**2)
        return math.tau * out * depth * change(height, depth)[1]

    steps = 2000
    step, depth, glass = -rim / steps, edge, 0.0
    for i in range(steps):
        at = rim + i * step
        first = change(at, depth)[0]
        second = change(at + step / 2, depth + step / 2 * first)[0]
        third = change(at + step / 2, depth + step / 2 * second)[0]
        fourth = change(at + step, depth + step * third)[0]
        after = depth + step / 6 * (first + 2 * second + 2 * third + fourth)
        half = (depth + after) / 2 + step / 8 * (first - fourth)
        glass -= step / 6 * (shell(at, depth) + 4 * shell(at + step / 2, half) + shell(at + step, after))
        depth = after
    # Under the slanting rim there is glass only inside the outermost ray.
    slant = edge * rim / math.sqrt(_N**2 * (_F**2 + rim**2) - rim**2)
    outside = math.pi * edge * ((rim + slant) ** 2 - (rim**2 + rim * slant + slant**2 / 3))
    return (glass - outside) * _KG_MM3


def _setting(**changed: float) -> dict[str, float | str]:
    page: dict[str, float | str] = {
        "steps": 11.0,
        "angle_deg": 62.0,
        "focal_mm": 920.0,
        "edge_mm": 8.0,
        "murk_percent": 22.0,
        "flame_mm": 83.0,
    }
    return {**page, **changed}


CASES: tuple[Case, ...] = (
    Case(
        key="formula",
        unit="°",
        expected=lambda: _lean_deg(62),
        measured=lambda: engine.figures(engine.Look()).slope_deg,
        # The same law in another form.
        tolerance=1e-9,
        sources=(_FORMULA, _INDEX),
        setting=_setting(),
    ),
    Case(
        key="ring_five",
        unit="°",
        expected=_ring_five_deg,
        measured=lambda: engine.figures(engine.Look(steps=5, angle_deg=41.5)).slope_deg,
        # The real ring's face is an arc of a circle, set right for the ring as a whole; at 41.5° the page's lens ends where ring five did.
        tolerance=0.005,
        sources=(_PLATE,),
        setting=_setting(steps=5.0, angle_deg=41.5),
    ),
    Case(
        key="beam",
        unit="°",
        expected=lambda: 14 + 22 / 60,
        measured=lambda: engine.figures(engine.Look(focal_mm=200, flame_mm=50)).beam_deg,
        # The source rounds to a minute of arc.
        tolerance=0.001,
        sources=(_MIRROR, _LENS),
        setting=_setting(focal_mm=200.0, flame_mm=50.0),
    ),
    Case(
        key="quotient",
        unit="",
        expected=lambda: 1300 * _INCH**2 / (math.pi * 83**2 / 4),
        measured=lambda: engine.figures(engine.Look(steps=1, angle_deg=58.6, murk_percent=0)).gain,
        # The rule leaves out what the two faces throw back, 8.6 %.
        tolerance=0.1,
        sources=(_QUOTIENT, _SURFACE),
        setting=_setting(steps=1.0, angle_deg=58.6, murk_percent=0.0),
    ),
    Case(
        key="eight_rings",
        unit="kg",
        expected=_table_kg,
        measured=lambda: engine.figures(engine.Look(steps=8, angle_deg=52.5)).kg,
        # The page's steps are equally deep; the real ones deepened from 21 to 32 mm outwards, over a middle 28.7 mm thick.
        tolerance=0.1,
        sources=(_PLATE, _DENSITY),
        setting=_setting(steps=8.0, angle_deg=52.5),
        derived=True,
    ),
    Case(
        key="followed",
        unit="kg",
        expected=_followed_kg,
        measured=lambda: engine.figures(engine.Look(steps=1)).kg,
        # Two ways of adding up the same glass: rounding and the steps' size only.
        tolerance=1e-6,
        sources=(_FORMULA, _DENSITY),
        setting=_setting(steps=1.0),
        derived=True,
    ),
)
