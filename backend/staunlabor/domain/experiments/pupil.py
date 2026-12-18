"""The pupil and the light (the page ``pupil``): how wide both pupils open, and
how little of the light's change they take away.

The exhibit: a lamp shines into one eye, and both pupils narrow, the one in
the shade as much as the one in the light. From a night without a moon to the
sky at noon the light grows a hundred million times; the pupil changes its
area some twelvefold of that, and the retina adapts to the rest.

**The pupil's size** (:func:`diameter_mm`), Watson & Yellott's unified formula
(*J. Vision* 12(10):12, 2012, doi:10.1167/12.10.12), steady light only:

* the light that drives it is the *effective corneal flux density*
  ``F = L·a·M(e)`` (their section of that name): the luminance ``L`` in cd/m²
  times the area ``a`` of the bright field in square degrees, a disc ``θ``
  across, ``a = π·(θ/2)²``, times ``M(1) = 0.1`` with one eye lit, ``M(2) = 1``
  with both (their eq. 17: one eye lit acts as a tenth of the light);
* at the reference age the pupil is Stanley & Davies' (1995) diameter, their
  eq. 10 with ``F`` for ``La``:
  ``D_SD(F) = 7.75 − 5.75·(F/846)^0.41/((F/846)^0.41 + 2)`` mm, which runs
  from 7.75 mm in the dark to 2 mm in the brightest light;
* at the age ``y`` (20 to 83 years, eq. 19) it is
  ``D = D_SD + (y − y₀)·(0.021323 − 0.0095623·D_SD)`` (eqs. 18–20), the
  reference age ``y₀ = 28.58`` years: older eyes open less in the dark and
  hardly differ in bright light.

**Both pupils the same.** The formula gives one diameter; "typically the two
pupils have approximately equal diameters, regardless of whether one or both
eyes are illuminated" (the paper, after Loewenfeld & Lowenstein): the eye in
the shade narrows with the lit one, the consensual reflex.

**The light on the retina** (:func:`trolands`). Retinal illuminance in trolands,
``T = L·p``, ``p = π·d²/4`` the pupil's area in mm² (Wikipedia, "Troland"): the
lit eye's; the covered eye's retina gets none. Against the darkest of the page,
a cloudy night without a moon at 10⁻⁴ cd/m², the light and the retina's share
of it are told in powers of ten (:func:`figures`): the light's decades are the
pupil's plus the retina's, ``log(L/L₀) = log(p₀/p) + log(T/T₀)``.

**The span** (:func:`span`, :func:`limit_span`). What the pupil alone can take
away is its area in the dark over its area in the light: on the page's eight
decades, from 10⁻⁴ to 10⁴ cd/m², 12.3 for a 30-year-old with both eyes and a
60° field; however dark and however bright, by the formula's own ends, at
most ``((7.75 + (y − y₀)·s(7.75))/(2 + (y − y₀)·s(2)))²``: 17.1 at 20, 5.3 at
83.

**The straight line** (:func:`fit`). On logarithmic axes the retina's light is
nearly a straight line of the luminance: least squares over 81 points a tenth
of a decade apart from 10⁻⁴ to 10⁴ cd/m² give the paper's Figure 19, slope
0.836772 and 1.20782 at 10⁰ for a 60° field, 30 years and both eyes.

**What it leaves out.** How the pupil gets there: its latency and its speed,
narrowing and widening (the formula is the steady state "in what is otherwise
a dynamic reflex"); a lamp in one eye while the other sees light of its own
(the formula knows one eye lit and the other dark, or both lit alike); the
pupil's unrest and the scatter between people, about 0.6 to 1 mm (the paper's
Figure 20); children, whom the paper's appendix reaches by an equivalent age
on little data; a field off the line of sight; the light's colour (the
formula takes photopic luminance even at night); the optics behind the pupil.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Stanley & Davies' formula (Watson & Yellott, eq. 10): the diameter in the
#: dark, the span down to the brightest, the flux at which the power is
#: counted (cd·m⁻²·deg²) and the power.
SD_LARGEST_MM = 7.75
SD_SPAN_MM = 5.75
SD_FLUX = 846.0
SD_POWER = 0.41

#: How much of the light counts with one eye lit and with both (eq. 17).
ONE_EYE = 0.1
BOTH_EYES = 1.0

#: The age slope, ``S = AGE_INTERCEPT − AGE_SLOPE·D_SD`` mm a year (eq. 18),
#: from the reference age, Stanley & Davies' observers' estimated mean.
AGE_INTERCEPT = 0.021323
AGE_SLOPE = 0.0095623
REFERENCE_AGE = 28.58
#: The ages the formula covers (eq. 19, Winn et al.'s observers).
YOUNGEST = 20.0
OLDEST = 83.0

#: The bright field's diameter, degrees: Stanley & Davies' smallest, and the
#: largest of the paper's figures.
LEAST_FIELD_DEG = 0.4
MOST_FIELD_DEG = 60.0

#: Luminances the engine takes, cd/m²: the threshold of vision to where the
#: retina may be harmed (Wikipedia, "Orders of magnitude (illuminance)").
LEAST_CD_M2 = 1e-6
MOST_CD_M2 = 1e8
#: The page's range, the paper's demonstrations' too: a cloudy night without a
#: moon to a clear sky at noon.
DARKEST = 1e-4
BRIGHTEST = 1e4

#: The page's start: 1 cd/m², a 30-year-old, a 60° field, both eyes lit.
START_CD_M2 = 1.0
START_AGE = 30.0
START_FIELD_DEG = 60.0
START_EYES = 2

#: The fit of Figure 19: points a tenth of a decade apart over the page's range.
FIT_POINTS = 81


@dataclass(frozen=True)
class Observer:
    #: y: the age, years.
    age_years: float = START_AGE
    #: θ: the bright field's diameter, degrees.
    field_deg: float = START_FIELD_DEG
    #: e: the eyes the light falls in, one or two.
    eyes: int = START_EYES

    def __post_init__(self) -> None:
        _age(self.age_years)
        if not (math.isfinite(self.field_deg) and LEAST_FIELD_DEG <= self.field_deg <= MOST_FIELD_DEG):
            raise ValueError(f"the bright field is {LEAST_FIELD_DEG:g}° to {MOST_FIELD_DEG:g}° across")
        if isinstance(self.eyes, bool) or self.eyes not in (1, 2):
            raise ValueError("the light falls in one eye or in both")


def _age(age_years: float) -> None:
    if not (math.isfinite(age_years) and YOUNGEST <= age_years <= OLDEST):
        raise ValueError(f"the formula covers ages from {YOUNGEST:g} to {OLDEST:g} years")


def _luminance(luminance: float) -> None:
    if not (math.isfinite(luminance) and LEAST_CD_M2 <= luminance <= MOST_CD_M2):
        raise ValueError(f"the luminance is {LEAST_CD_M2:g} to {MOST_CD_M2:g} cd/m²")


def field_area_deg2(field_deg: float) -> float:
    """``a = π·(θ/2)²``: the bright disc's area in square degrees."""
    return math.pi * (field_deg / 2) ** 2


def flux(observer: Observer, luminance: float) -> float:
    """``F = L·a·M(e)``: the effective corneal flux density, cd·m⁻²·deg²."""
    _luminance(luminance)
    share = ONE_EYE if observer.eyes == 1 else BOTH_EYES
    return luminance * field_area_deg2(observer.field_deg) * share


def stanley_davies_mm(f: float) -> float:
    """``D_SD(F) = 7.75 − 5.75·(F/846)^0.41/((F/846)^0.41 + 2)``: the pupil at
    the reference age, mm."""
    if not (math.isfinite(f) and f >= 0):
        raise ValueError("the flux is naught or more")
    x = (f / SD_FLUX) ** SD_POWER
    return SD_LARGEST_MM - SD_SPAN_MM * x / (x + 2)


def age_slope(reference_mm: float) -> float:
    """``S = 0.021323 − 0.0095623·D_SD``: how the pupil changes a year of age,
    mm, at the light that gives ``D_SD`` at the reference age."""
    return AGE_INTERCEPT - AGE_SLOPE * reference_mm


def aged_mm(reference_mm: float, age_years: float) -> float:
    """``D = D_SD + (y − y₀)·S(D_SD)``."""
    return reference_mm + (age_years - REFERENCE_AGE) * age_slope(reference_mm)


def diameter_mm(observer: Observer, luminance: float) -> float:
    """Both pupils' diameter, mm: Watson & Yellott's unified formula (eq. 21)."""
    return aged_mm(stanley_davies_mm(flux(observer, luminance)), observer.age_years)


def area_mm2(diameter: float) -> float:
    """``p = π·d²/4``: the pupil's area, mm²."""
    return math.pi * diameter * diameter / 4


def trolands(luminance: float, diameter: float) -> float:
    """``T = L·p``: the lit eye's retinal illuminance, trolands."""
    _luminance(luminance)
    return luminance * area_mm2(diameter)


def span(observer: Observer) -> float:
    """``(d₀/d₁)²``: the pupil's area at the page's darkest over its area at the
    page's brightest, what the pupil alone takes away of their 10⁸."""
    return (diameter_mm(observer, DARKEST) / diameter_mm(observer, BRIGHTEST)) ** 2


def limit_span(age_years: float) -> float:
    """The same however dark and however bright, at the formula's own ends:
    ``D_SD`` 7.75 mm and 2 mm, aged. The field and the eyes do not matter."""
    _age(age_years)
    widest = aged_mm(SD_LARGEST_MM, age_years)
    narrowest = aged_mm(SD_LARGEST_MM - SD_SPAN_MM, age_years)
    return (widest / narrowest) ** 2


@dataclass(frozen=True)
class PupilFit:
    #: The slope and the value at 10⁰ of ``log₁₀ T`` against ``log₁₀ L``.
    slope: float
    intercept: float
    #: The share of the variance the line explains.
    r_squared: float


def fit(observer: Observer) -> PupilFit:
    """``log₁₀ T`` against ``log₁₀ L`` by least squares, over :data:`FIT_POINTS`
    points evenly from :data:`DARKEST` to :data:`BRIGHTEST` (Figure 19's line)."""
    low, high = math.log10(DARKEST), math.log10(BRIGHTEST)
    xs = [low + (high - low) * i / (FIT_POINTS - 1) for i in range(FIT_POINTS)]
    ys = [math.log10(trolands(10**x, diameter_mm(observer, 10**x))) for x in xs]
    mx, my = sum(xs) / FIT_POINTS, sum(ys) / FIT_POINTS
    sxx = sum((x - mx) ** 2 for x in xs)
    sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys, strict=True))
    slope = sxy / sxx
    intercept = my - slope * mx
    left = sum((y - intercept - slope * x) ** 2 for x, y in zip(xs, ys, strict=True))
    total = sum((y - my) ** 2 for y in ys)
    return PupilFit(slope=slope, intercept=intercept, r_squared=1 - left / total)


@dataclass(frozen=True)
class PupilFigures:
    #: F: the effective corneal flux density, cd·m⁻²·deg².
    flux: float
    #: D_SD(F): the pupil at the reference age, mm.
    reference_mm: float
    #: d: both pupils, mm, and their area, mm².
    diameter_mm: float
    area_mm2: float
    #: T: the lit eye's retinal illuminance, trolands.
    trolands: float
    #: The pupil at the page's darkest and at its brightest, mm.
    widest_mm: float
    narrowest_mm: float
    #: The pupil's area at the darkest over its area now: how much it holds back.
    held_back: float
    #: The area at the darkest over the area at the brightest, and the most the
    #: formula allows at this age, however dark and bright.
    span: float
    limit_span: float
    #: Powers of ten above the darkest: the light's, the pupil's share, the
    #: retina's share (the light's less the pupil's).
    light_decades: float
    pupil_decades: float
    retina_decades: float


def figures(observer: Observer, luminance: float) -> PupilFigures:
    """The page's numbers for ``observer`` in ``luminance``."""
    f = flux(observer, luminance)
    d = diameter_mm(observer, luminance)
    widest = diameter_mm(observer, DARKEST)
    narrowest = diameter_mm(observer, BRIGHTEST)
    held = (widest / d) ** 2
    light = math.log10(luminance / DARKEST)
    return PupilFigures(
        flux=f,
        reference_mm=stanley_davies_mm(f),
        diameter_mm=d,
        area_mm2=area_mm2(d),
        trolands=trolands(luminance, d),
        widest_mm=widest,
        narrowest_mm=narrowest,
        held_back=held,
        span=(widest / narrowest) ** 2,
        limit_span=limit_span(observer.age_years),
        light_decades=light,
        pupil_decades=math.log10(held),
        retina_decades=light - math.log10(held),
    )
