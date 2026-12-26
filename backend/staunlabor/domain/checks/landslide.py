"""The slope after the rain, checked: the dry slope and one held by roots by the formulas of a university's course notes; the water at
which it slides and where the water stands by the equations of a published landslide model; the steepest slope a soaked soil holds
on (derived from the same); and the day it slides, stepped through time (derived).

Read on 2026-12-26: Cruikshank and Johnson's notes (Portland State University, 2002, PDF); the pages of SHALSTAB (Dietrich and
Montgomery, Berkeley, 1998), whose equations are pictures; Lanni and others 2012 (open). The notes set the slope with roots as an
exercise and print no answer: the expected value is their formula with their numbers. That slope slid, though the formula gives 1.17.

The expected values are the sources' formulas worked by hand, never the engine's code; the page's numbers are written out again here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import slope_stability as engine

_NOTES_URL = "https://web.pdx.edu/~i1kc/programming/slopes/LandslideNotes.pdf"
_THEORY_URL = "https://calm.geo.berkeley.edu/geomorph/shalstab/theory.htm"
_DRY = Source(
    cite="K. M. Cruikshank, A. M. Johnson, “Theory of Slope Stability”, Portland State University (2002), §2.2: F = tan φ/tan β "
    "(2.2.5b)",
    url=_NOTES_URL,
    quote="The factor of safety is greater-than one if the shear strength is greater than the shear stress, so that the slope is "
    "stable, and it is equal to one if failure is impending.",
)
_ROOTS = Source(
    cite="K. M. Cruikshank, A. M. Johnson, “Theory of Slope Stability” (2002), §2.5, equation 2.5.4a, and exercise 4: slope 35°, "
    "friction 12°, t = 0.5 m, 19.6 and 9.8 kN/m³, roots 5.7 kN/m²",
    url=_NOTES_URL,
    quote="For a small slide that she studied in detail, Mary found that the average shear strength contributed by the roots was "
    "about 5.7 kN/m2 of the shear surface",
)
_WATER = Source(
    cite="W. E. Dietrich, D. R. Montgomery, SHALSTAB, “Theory” (1998), equation 3: h/z = (ρs/ρw)·(1 − tan θ/tan φ)",
    url=_THEORY_URL,
    quote="It explicitly states that the soil does not have to be saturated for failure!",
)
_FULL = Source(
    cite="W. E. Dietrich, D. R. Montgomery, SHALSTAB, “Theory” (1998), after equation 3; friction 45° and density 1.6 as in its "
    "figure 5",
    url=_THEORY_URL,
    quote="any site requiring h/z greater than 1 is unconditionally stable - no storm can cause it to fail",
)
_FLOW = Source(
    cite="W. E. Dietrich, D. R. Montgomery, SHALSTAB, “Theory” (1998), equations 5 and 6: h/z = q·a/(T·b·sin θ), T = K·z·cos θ",
    url=_THEORY_URL,
    quote="The larger the q relative to T the more likely the ground is to saturate",
)
_SOIL = Source(
    cite="C. Lanni, M. Borga, R. Rigon, P. Tarolli, Hydrol. Earth Syst. Sci. 16, 3959 (2012), table 1: density ratio 1.8, friction "
    "38°, cohesion 0, water content 0.3 at most and 0.05 at least",
    url="https://doi.org/10.5194/hess-16-3959-2012",
    quote="CI-SLAM has been applied on the study catchments by using the hydraulic and mechanical soil parameters reported in Table "
    "1, identified based on a field survey carried out during the summer season 2005.",
)

#: Written out again: the slope above, m; the soil's conductivity, m/s; the rain, m/s; the pore space.
_X, _K, _R, _N = 50.0, 1e-4, 0.05 / 86_400, 0.25


def _tan(degrees: float) -> float:
    return math.tan(math.radians(degrees))


def _roots() -> float:
    """Equation 2.5.4a, its thickness measured square to the slope: 0.61 m upright are 0.50 m."""
    t, beta = 0.61 * math.cos(math.radians(35)), math.radians(35)
    return (5.7 + t * (19.6 - 9.8) * math.cos(beta) * _tan(12)) / (t * 19.6 * math.sin(beta))


def _steady() -> float:
    beta = math.radians(30)
    return _R * _X / (_K * math.cos(beta) * math.sin(beta))


def _day() -> float:
    """The water stepped up by the midpoint rule until it stands as high as equation 3 allows."""
    critical, steady = 1.8 * (1 - _tan(30) / _tan(38)), _steady()
    level, seconds, step = 0.0, 0.0, 20.0
    while True:
        half = level + step / 2 * _R / _N * (1 - level / steady)
        rise = step * _R / _N * (1 - half / steady)
        if level + rise >= critical:
            return (seconds + step * (critical - level) / rise) / 86_400
        level, seconds = level + rise, seconds + step


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "slope_deg": setup.slope_deg,
        "soil_m": setup.soil_m,
        "friction_deg": setup.friction_deg,
        "cohesion_kpa": setup.cohesion_kpa,
        "density": setup.density,
        "rain_mm": setup.rain_mm,
    }


_PAGE = engine.Setup()
_CINCINNATI = engine.Setup(slope_deg=35.0, soil_m=0.61, friction_deg=12.0, cohesion_kpa=5.7, density=2.0)
_FIGURE_5 = engine.Setup(friction_deg=45.0, density=1.6)


CASES: tuple[Case, ...] = (
    Case(
        key="dry",
        unit="",
        # 0.7813/0.5774.
        expected=lambda: _tan(38) / _tan(30),
        measured=lambda: engine.figures(_PAGE).dry,
        tolerance=1e-9,
        sources=(_DRY, _SOIL),
        setting=_setting(_PAGE),
    ),
    Case(
        key="roots",
        unit="",
        # (5.7 + 0.85) kPa against 5.62.
        expected=_roots,
        measured=lambda: engine.figures(_CINCINNATI).full,
        tolerance=1e-9,
        sources=(_ROOTS,),
        setting=_setting(_CINCINNATI),
    ),
    Case(
        key="water",
        unit="m",
        expected=lambda: 1.8 * (1 - _tan(30) / _tan(38)),
        measured=lambda: engine.figures(_PAGE).critical_m or 0.0,
        tolerance=1e-9,
        sources=(_WATER, _SOIL),
        setting=_setting(_PAGE),
    ),
    Case(
        key="steepest",
        unit="°",
        # Equation 3 with h/z = 1: tan θ = tan φ·(1 − ρw/ρs) = 0.375.
        expected=lambda: math.degrees(math.atan(1 - 1 / 1.6)),
        measured=lambda: engine.figures(_FIGURE_5).steepest_full_deg or 0.0,
        tolerance=1e-9,
        sources=(_FULL,),
        derived=True,
        setting=_setting(_FIGURE_5),
    ),
    Case(
        key="steady",
        unit="m",
        expected=_steady,
        measured=lambda: engine.figures(_PAGE).steady_m,
        tolerance=1e-9,
        sources=(_FLOW,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="day",
        unit="d",
        expected=_day,
        measured=lambda: engine.figures(_PAGE).slide_day or 0.0,
        tolerance=1e-6,
        sources=(_WATER, _FLOW, _SOIL),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
