"""The pupil and the light, checked: the unified formula against the paper's own
demonstration (4.839 mm); one eye lit against the formula's tenth of the light
by hand; Winn et al.'s measured line at 9 cd/m², which the formula was fitted
to; the dazzled eye's trolands by the unit's definition; the pupil's share of
the page's eight decades (derived: the troland is the luminance times the
pupil's area); and the straight line of the paper's Figure 19 (derived: the
paper does not say where it sampled the curve).

The plan's row was written from memory and holds, with three corrections. The
pupil's "factor of about 16" is the paper's "between approximately 2 and 8 mm"
squared; the formula itself gives 12.3 on the page's eight decades for a
30-year-old, and at most 17.1, at 20 years, however dark and bright. "The
world spans ~10¹⁰": Wikipedia's "Adaptation (eye)" gives nine orders of
magnitude for what the eye senses, the page's slider eight, from a cloudy
night without a moon to the sky at noon. The paper's Figure 18, its pupil
calculator, prints 3.828 mm beside a luminance of 1 cd/m²: the formula gives
that at 10 cd/m² (5.120 mm at 1), so the figure is not used; its Figure 17
prints 4.839 mm at 1 cd/m² for 40 years, which the formula gives.

Sources fetched on 2026-12-17: Watson & Yellott from the copy on UC
eScholarship (CC BY 4.0), cited by its DOI, its equations read from the page
images; Wikipedia's articles from their wikitext. Stanley & Davies (1995),
Winn et al. (1994) and Loewenfeld & Lowenstein were not read: the paper's
equation 10, its Table 1 and its sentence on the two pupils stand for them.

There is no time loop: the page draws the browser port (``simulate/pupil.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine the port copies. The expected values are worked here from the sources'
formulas and constants, written out again, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pupil as engine

_DOI = "https://doi.org/10.1167/12.10.12"
_CITE = "A. B. Watson & J. I. Yellott, “A unified formula for light-adapted pupil size”, J. Vision 12(10):12 (2012)"

_SD = Source(
    cite=f"{_CITE}, §Stanley and Davies (1995), eq. 10",
    url=_DOI,
    quote="they noted that data for all sizes superimposed if the results were plotted as a function of the product "
    "of luminance and adapting area in degrees squared (corneal flux density, cd m−2 deg2). They fit the combined data "
    "with the following function D_SD(L, a) = 7.75 − 5.75 ((La/846)^0.41 / ((La/846)^0.41 + 2)) (10) where a is the "
    "area in deg2.",
)
_MONOCULAR = Source(
    cite=f"{_CITE}, §Monocular effect, eq. 17, and §Effective corneal flux density",
    url=_DOI,
    quote="We formalize this with a function expressing attenuation as a function M(e) of number of eyes e, "
    "M(1) = 0.1 M(2) = 1 (17) … We introduce the concept of effective corneal flux density to describe the quantity "
    "that effectively controls pupil diameter, equal to the product of luminance, area, and the monocular effect, "
    "F = LaM(e).",
)
_AGE = Source(
    cite=f"{_CITE}, §Age slope, §Age effect and §Estimating the reference age, eqs. 18–19",
    url=_DOI,
    quote="S(L, a, e) = 0.021323 − 0.0095623 D_SD(LM(e), a) (18) … A(L, a, y, y0, e) = (y − y0)S(L, a, e), "
    "20 ≤ y ≤ 83 (19) … The estimated value is y0 = 28.58.",
)
_UNIFIED = Source(
    cite=f"{_CITE}, §Unified formula, eq. 21",
    url=_DOI,
    quote="D_u(L, a, y, y0, e) = D_SD(F, 1) + (y − y0)[0.02132 − 0.009562 D_SD(F, 1)]. (21)",
)
_DEMO = Source(
    cite=f"{_CITE}, Figure 17, the demonstration as printed",
    url=_DOI,
    quote="Figure 17. A demonstration of the unified formula for light-adapted pupil size. … Field diameter (deg) 60 "
    "· Age (yr) 40 · Eyes ○1 ◉2 · Luminance (cd m−2) 1 … 4.839 … The Unified function is controlled by diameter, "
    "age, and number of eyes.",
)
_TWO_PUPILS = Source(
    cite=f"{_CITE}, §Variability",
    url=_DOI,
    quote="Typically the two pupils have approximately equal diameters, regardless of whether one or both eyes are "
    "illuminated (Loewenfeld & Lowenstein, 1999).",
)
_WINN = Source(
    cite=f"{_CITE}, §Winn, Whitaker, Elliott, and Phillips (1994), Table 1",
    url=_DOI,
    quote="Winn et al. (1994) measured pupil sizes for 91 subjects ranging in age from 17 to 83 years with normal "
    "healthy eyes. Adaptation was monocular, and the adaptation field was a 10° diameter circular disk. … Table 1. "
    "Slopes and intercepts estimated by Winn et al. (1994) for the relation between pupil diameter and age at "
    "various adapting luminances. cd m−2 9 · Slope −0.043 · Intercept 8.046 · r2 0.557",
)
_SCATTER = Source(
    cite=f"{_CITE}, §Variability, Figure 20",
    url=_DOI,
    quote="We estimated the standard deviation of the departures of the points from the best-fitting linear function "
    "of age. The result, expressed as a function of adapting luminance, is shown in Figure 20. The values range "
    "between about 1 and 0.6 mm, and are smallest at the largest luminances.",
)
_TROLAND = Source(
    cite="Wikipedia, “Troland”",
    url="https://en.wikipedia.org/wiki/Troland",
    quote="The troland typically refers to the ordinary or photopic troland, which is defined in terms of the photopic "
    "luminance: T = L × p, where L is the photopic luminance in cd⋅m−2 and p is pupil area in mm2.",
)
_RANGE = Source(
    cite=f"{_CITE}, §Introduction and §Formulas",
    url=_DOI,
    quote="In the human eye, pupil diameter ranges between approximately 2 and 8 mm. … Retinal illuminance is "
    "proportional to the area of the entrance pupil (Atchison & Smith, 2000).",
)
_ADAPTATION = Source(
    cite="Wikipedia, “Adaptation (eye)”",
    url="https://en.wikipedia.org/wiki/Adaptation_(eye)",
    quote="A minor mechanism of adaptation is the pupillary light reflex, adjusting the amount of light that reaches "
    "the retina very quickly by about a factor of ten.",
)
_LUMINANCES = Source(
    cite="Wikipedia, “Orders of magnitude (illuminance)”, §Luminance",
    url="https://en.wikipedia.org/wiki/Orders_of_magnitude_(illuminance)#Luminance",
    quote="100 μcd/m2 Cloudy night sky without moon … 10 kcd/m2 Clear sky at noon",
)
_FIG19 = Source(
    cite=f"{_CITE}, §Retinal illuminance versus luminance, Figure 19 as printed",
    url=_DOI,
    quote="The near linearity of these log-log curves is striking (r2 > 0.99 for all ages). … This demonstration "
    "plots retinal illuminance in trolands against adapting luminance in cd m−2. Also shown is the best fitting linear "
    "approximation, shown by the dashed red curve, and the parameters of that fit. … 0.836772 x + 1.20782 · "
    "r2 = 0.998 · field diameter (deg) 60 · age (yr) 30 · eyes ○1 ◉2 · Minimum (log cd m−2) −4 · Range "
    "(log cd m−2) 8",
)

#: The formulas' numbers, written out again from the sources.
_SD_FLUX = 846.0
_Y0 = 28.58
_M_ONE = 0.1
#: Figure 17's printed diameter, Figure 19's printed slope.
_DEMO_MM = 4.839
_FIG19_SLOPE = 0.836772
#: Winn et al. at 9 cd/m² (Table 1), read at 50 years, the middle of their 17 to 83.
_WINN_SLOPE = -0.043
_WINN_INTERCEPT = 8.046
_WINN_AGE = 50.0
_WINN_EYES = 91
#: The scatter of single eyes about Winn's lines, "about 1" mm at most (Figure 20).
_SCATTER_MM = 1.0


def _by_hand_mm(luminance: float, field_deg: float, age: float, eyes: int) -> float:
    """Eq. 10 with ``F = L·a·M(e)``, ``a = π·(θ/2)²``, then eqs. 18–19:
    ``D = D_SD + (y − y₀)·(0.021323 − 0.0095623·D_SD)``."""
    f = luminance * math.pi * (field_deg / 2) ** 2 * (_M_ONE if eyes == 1 else 1.0)
    x = (f / _SD_FLUX) ** 0.41
    d_sd = 7.75 - 5.75 * x / (x + 2)
    return d_sd + (age - _Y0) * (0.021323 - 0.0095623 * d_sd)


def _winn_mm() -> float:
    """Winn's line at 9 cd/m²: 8.046 − 0.043 · 50 = 5.896 mm."""
    return _WINN_INTERCEPT + _WINN_SLOPE * _WINN_AGE


def _winn_tolerance() -> float:
    """The line's own uncertainty, roughly: single eyes scatter about 1 mm
    about it, over √91 eyes 0.105 mm, 1.8 % of 5.896 mm."""
    return _SCATTER_MM / math.sqrt(_WINN_EYES) / _winn_mm()


def _dazzled_td() -> float:
    """``T = L·π·d²/4`` at 10⁴ cd/m², one eye lit, 60°, 30 years."""
    d = _by_hand_mm(1e4, 60.0, 30.0, 1)
    return 1e4 * math.pi * d * d / 4


def _span_hand() -> float:
    """The area at 10⁻⁴ cd/m² over the area at 10⁴, both eyes, 60°, 30 years."""
    return (_by_hand_mm(1e-4, 60.0, 30.0, 2) / _by_hand_mm(1e4, 60.0, 30.0, 2)) ** 2


def _setting(luminance: float, field_deg: float, age: float, eyes: int) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the light, the field, the age and the
    eyes the light falls in."""
    return {"luminance_cd_m2": luminance, "field_deg": field_deg, "age_years": age, "eyes": float(eyes)}


CASES: tuple[Case, ...] = (
    Case(
        key="demonstration",
        unit="mm",
        expected=lambda: _DEMO_MM,
        measured=lambda: engine.diameter_mm(engine.Observer(age_years=40.0), 1.0),
        # The figure prints three decimals: half a unit there is 1.03·10⁻⁴ of it.
        tolerance=1.1e-4,
        sources=(_DEMO, _SD, _AGE, _UNIFIED),
        setting=_setting(1.0, 60.0, 40.0, 2),
    ),
    Case(
        key="one_eye",
        unit="mm",
        # F = 100 · 900π · 0.1 = 28 274 cd·m⁻²·deg²: 3.828 mm, as both eyes at 10 cd/m².
        expected=lambda: _by_hand_mm(100.0, 60.0, 30.0, 1),
        measured=lambda: engine.diameter_mm(engine.Observer(eyes=1), 100.0),
        # The same formula by hand: only the last bits may differ.
        tolerance=1e-9,
        sources=(_MONOCULAR, _SD, _AGE, _TWO_PUPILS),
        setting=_setting(100.0, 60.0, 30.0, 1),
    ),
    Case(
        key="winn",
        unit="mm",
        expected=_winn_mm,
        measured=lambda: engine.diameter_mm(engine.Observer(age_years=_WINN_AGE, field_deg=10.0, eyes=1), 9.0),
        tolerance=_winn_tolerance(),
        sources=(_WINN, _SCATTER, _AGE),
        setting=_setting(9.0, 10.0, _WINN_AGE, 1),
    ),
    Case(
        key="troland",
        unit="Td",
        expected=_dazzled_td,
        measured=lambda: engine.figures(engine.Observer(eyes=1), 1e4).trolands,
        # As above.
        tolerance=1e-9,
        sources=(_TROLAND, _MONOCULAR, _SD, _AGE),
        setting=_setting(1e4, 60.0, 30.0, 1),
    ),
    Case(
        key="span",
        unit="",
        expected=_span_hand,
        measured=lambda: engine.span(engine.Observer()),
        # As above.
        tolerance=1e-9,
        sources=(_RANGE, _TROLAND, _ADAPTATION, _LUMINANCES),
        derived=True,
        setting=_setting(1e4, 60.0, 30.0, 2),
    ),
    Case(
        key="fit",
        unit="",
        expected=lambda: _FIG19_SLOPE,
        measured=lambda: engine.fit(engine.Observer()).slope,
        # Six decimals printed: half a unit is 6·10⁻⁷ of the slope. Sampled a
        # hundredth of a decade apart instead, the line's slope is 0.83584.
        tolerance=1e-6,
        sources=(_FIG19, _TROLAND),
        derived=True,
        setting=_setting(1.0, 60.0, 30.0, 2),
    ),
)
