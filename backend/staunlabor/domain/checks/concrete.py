"""Concrete, checked: how much of the cement can react at w/c 0.30, against the 0.6261 Miarka and others work out;
the water bound in the solid after 28 days, from Powers' 0.23 g a gram (derived); the strength after a week over the
one after four, against English Wikipedia's typical 23 and 35 MPa; an hour at 5 °C, against the Arrhenius formula; the
rise of a wall that loses no heat (derived from their heat balance); and the middle of a wall two metres thick, against
the 30 to 70 °C a journal gives for the centre of concrete structures.

What is measured is the engine's: :func:`course` at the page's own step for the wall, the functions it is built of for
the rest. The expected values are the sources' formulas and numbers worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cement_setting as engine

_MIARKA = "P. Miarka, D. Kytýř, P. Koudelka, V. Bílek, Cement and Concrete Composites 154, 105736 (2024)"
_URL_MIARKA = "https://arxiv.org/pdf/2401.11988"

_CEILING = Source(
    cite=f"{_MIARKA}, after table 5",
    url=_URL_MIARKA,
    quote="if Eq. (6) is used with the current w/c = 0.3, we can obtain the ultimate degree of hydration αu of 0.6261.",
)
_DEGREE = Source(
    cite=f"{_MIARKA}, eqs. 5 and 6 and table 5, no. 12",
    url=_URL_MIARKA,
    quote="α(te) = αu ∙ e^(−[τ/te]^β) … αu = 1.031 ∙ w/c / (0.194 + w/c) … Type I: Source B, w/c 0.50, E 41 977 J/mol, "
    "β 0.719, τ 16.88, αu 0.887, HCEM 513 J/g",
)
_BALANCE = Source(
    cite=f"{_MIARKA}, eqs. 1 and 3",
    url=_URL_MIARKA,
    quote="dT/dt = QH/(ρ∙cp) = dH/dt (1/(ρ∙cp)) … α(t) = H(t)/HT … Ultimate hydration heat HT can be calculated as "
    "HT = HCEM∙CC.",
)
_POWERS = Source(
    cite="D. P. Bentz, E. F. Irassar, B. Bucher, W. J. Weiss, “Limestone Fillers to Conserve Cement in "
    "Low w/cm Concretes”, Concrete International 31 (11), 41 (2009), “Powers' Model” (the authors' manuscript)",
    url="https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=923437",
    quote="all in mass units of water per mass unit of cement reacted: a non-evaporable water content of 0.23, a "
    "chemical shrinkage of 0.064, and a cement gel water content of 0.19.",
)
_TYPICAL = Source(
    cite="Wikipedia, “Portland cement”, §Use",
    url="https://en.wikipedia.org/wiki/Portland_cement",
    quote="a typical concrete sets in about 6 hours and develops a compressive strength of 8 MPa in 24 hours. The "
    "strength rises to 15 MPa at 3 days, 23 MPa at 1 week, 35 MPa at 4 weeks, and 41 MPa at 3 months.",
)
_AGE = Source(
    cite="S. Huang and others, Frontiers in Materials 12, 1672487 (2025), eq. 11",
    url="https://doi.org/10.3389/fmats.2025.1672487",
    quote="the equivalent age t e can be calculated as Equation 11 : t e = ∫ 0 t exp E a R 1 273 + T r − 1 273 + T c t "
    "d t … R is the gas constant ( 8.314 J / mol · K ); T r is the reference temperature (20 °C)",
)
_CENTRE = Source(
    cite="P. F. Siew, T. Puapansawat, Y. H. Wu, ANZIAM J. 44 (E), C705 (2003), §1",
    url="https://journal.austms.org.au/ojs/index.php/ANZIAMJ/article/download/703/607",
    quote="Depending on the geometry of the structure, and the type of concrete mix used, the temperature rise at the "
    "centre of the structure may range from 30°C to 70°C",
)
_MATERIAL = Source(
    cite="P. F. Siew, T. Puapansawat, Y. H. Wu, ANZIAM J. 44 (E), C705 (2003), table 1",
    url="https://journal.austms.org.au/ojs/index.php/ANZIAMJ/article/download/703/607",
    quote="k [kJ/(h m °C)] c [kJ/(kg °C)] ρ [kg/m³] … Concrete 7.2 1.006 2370",
)
_MIX = Source(
    cite="Y. Ballim, MRS Advances 3, 2051 (2018), table I",
    url="https://doi.org/10.1557/adv.2018.371",
    quote="Concrete mixture design: Binder 300 kg/m3 Water 180 kg/m3",
)

_WEEK_H = 168.0
_MONTH_H = 672.0
_THICK = engine.Setup(thick_m=2.0)


def _ceiling(water: float) -> float:
    """The source's ``αu = 1.031·w/(0.194 + w)``."""
    return 1.031 * water / (0.194 + water)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start, and what the case changes."""
    out: dict[str, float | str] = {"water": 0.5, "thick_m": 1.0, "air_c": 20.0, "wet_d": 28.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="most",
        unit="",
        # 1.031 · 0.3/0.494 = 0.62611: the source's 0.6261.
        expected=lambda: 0.6261,
        measured=lambda: engine.ceiling(0.3),
        # The source gives four digits.
        tolerance=1e-4,
        sources=(_CEILING, _DEGREE),
        setting=_setting(water=0.3),
    ),
    Case(
        key="water",
        unit="kg",
        # 0.7428 · e^(−(16.88/672)^0.719) = 0.6921 of 300 kg, times 0.23: 47.75 kg of the 150 kg mixed in.
        expected=lambda: 0.23 * 300 * _ceiling(0.5) * math.exp(-((16.88 / _MONTH_H) ** 0.719)),
        measured=lambda: engine.cube(engine.Setup(), _MONTH_H).solid_kg,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_POWERS, _DEGREE, _MIX),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="week",
        unit="",
        # 23 MPa over 35 MPa: 0.657.
        expected=lambda: 23 / 35,
        measured=lambda: (
            engine.cube(engine.Setup(), _WEEK_H).strength_mpa / engine.cube(engine.Setup(), _MONTH_H).strength_mpa
        ),
        # A typical concrete against this page's cement, whose week is a fifth stronger.
        tolerance=0.25,
        sources=(_TYPICAL,),
        setting=_setting(),
    ),
    Case(
        key="cold",
        unit="",
        # e^(41977/8.314 · (1/293 − 1/278)) = 0.3947: an hour at 5 °C does what 24 minutes do at 20 °C.
        expected=lambda: math.exp(41_977 / 8.314 * (1 / 293 - 1 / 278)),
        measured=lambda: engine.rate(5.0),
        # The source takes 0 °C as 273 K, the engine as 273.15 K: 0.1 % of the rate.
        tolerance=2e-3,
        sources=(_AGE, _DEGREE),
        setting=_setting(air_c=5.0),
    ),
    Case(
        key="sealed",
        unit="K",
        # 513 kJ/kg · 300 kg/m³ · 0.7428 over 2370 kg/m³ · 1.006 kJ/(kg·K): 47.95 K.
        expected=lambda: 513 * 300 * _ceiling(0.5) / (2370 * 1.006),
        measured=lambda: engine.figures(engine.Setup(), engine.course(engine.Setup())).most_rise_k,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_BALANCE, _DEGREE, _MATERIAL, _MIX),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="middle",
        unit="K",
        # The middle of the source's 30 to 70 °C.
        expected=lambda: 50.0,
        measured=lambda: engine.figures(_THICK, engine.course(_THICK)).peak_c - _THICK.air_c,
        # The source's range is ±40 % about its middle.
        tolerance=0.4,
        sources=(_CENTRE,),
        setting=_setting(thick_m=2.0),
    ),
)
