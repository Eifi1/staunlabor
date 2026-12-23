"""The thin shield, checked: what comes through 300 Dobson units at 300 nm, how long an oxygen
atom stays free, how much better chlorine monoxide catches it than ozone does, Chapman's ozone
against the real air's, how much of the shield is new each day, and the burn under half of it.

Three of the six are measured against round figures of the sources ("a factor of 2 or more",
"about 12%", "a factor of two") with a tolerance to match: they say whether the model's ozone is
of the right size, not how exact it is. The task's figures were from memory. "One percent less
ozone, two percent more burning ultraviolet" did not hold: UNEP's report has a factor of two for
half the ozone, the page finds 1.3 percent for one. JPL's evaluation 19-5 could not be fetched
(its servers do not answer or refuse); its predecessor 15-10 stands at NASA's own archive.

The page draws the browser port (``simulate/ozone.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers or their formulas worked
by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ozone_cycle as engine

_JPL = "https://ntrs.nasa.gov/api/citations/20160006735/downloads/20160006735.pdf"
_JPL_CITE = "J. B. Burkholder and others, Chemical Kinetics and Photochemical Data, JPL Publication 15-10 (2015)"
_JACOB = "https://www.atmos.albany.edu/daes/atmclasses/atm505/content_2023/Atmospheric%20Chemistry/intro_atmo_chem_Stratospheric%20Ozone.pdf"
_JACOB_CITE = "D. J. Jacob, Introduction to Atmospheric Chemistry (Princeton 1999), chapter 10"
_QUESTIONS = Source(
    cite="R. J. Salawitch and others, Twenty Questions and Answers About the Ozone Layer: 2022 Update (WMO/UNEP), Q16",
    url="https://csl.noaa.gov/assessments/ozone/2022/downloads/twentyquestions.pdf",
    quote="The observations show that a 50% decline in total ozone is associated with a factor of two increase in the UVI.",
)
_CROSS = Source(
    cite=f"{_JPL_CITE}, table 4A-4",
    url=_JPL,
    quote="Recommended Absorption Cross Sections of O₃ at 218 and 293–298 K … 299.5–300.5 … 35.1 … 39.2",
)
_BEER = Source(
    cite=f"{_JACOB_CITE}, §10.1.2, eqs. (10.10) and (10.11)",
    url=_JACOB,
    quote="The actinic flux Iλ(z) at altitude z is attenuated relative to its value Iλ,∞ at the top of the atmosphere by "
    "Iλ(z) = Iλ,∞ e^(–δ/cosθ)",
)
_DOBSON = Source(
    cite="Wikipedia, “Dobson unit”",
    url="https://en.wikipedia.org/wiki/Dobson_unit",
    quote="Thus, a Dobson unit is equal to 2.68678 × 10²⁰ molecules or 0.44615 millimoles per square meter.",
)
_FREE = Source(
    cite=f"{_JACOB_CITE}, §10.1.2, eqs. (10.1) and (10.2)",
    url=_JACOB,
    quote="Substituting numerical values one finds that τO in the stratosphere is of the order of seconds or less",
)
_JOIN = Source(
    cite=f"{_JPL_CITE}, table 2-1",
    url=_JPL,
    quote="O + O₂ → O₃ (6.0) (–34) 2.4",
)
_STANDARD = Source(
    cite="Wikipedia, “U.S. Standard Atmosphere”, table",
    url="https://en.wikipedia.org/wiki/U.S._Standard_Atmosphere",
    quote="32,000 104,987 868.019 0.2563258 228.65",
)
_CATCH = Source(
    cite=f"{_JPL_CITE}, tables 1-1 (A and F)",
    url=_JPL,
    quote="O + O₃ → O₂ + O₂ … 8.0×10⁻¹⁵ … O + ClO → Cl + O₂ … 3.7×10⁻¹¹",
)
_TWICE = Source(
    cite=f"{_JACOB_CITE}, §10.1.2",
    url=_JACOB,
    quote="Although the Chapman mechanism is successful in reproducing the general shape of the O3 layer, it overestimates "
    "the observed O3 concentrations by a factor of 2 or more",
)
_NEW = Source(
    cite="Wikipedia, “Ozone–oxygen cycle”",
    url="https://en.wikipedia.org/wiki/Ozone%E2%80%93oxygen_cycle",
    quote="The global mass of ozone is relatively constant at about 3 billion metric tons, meaning the Sun produces about "
    "12% of the ozone layer each day.",
)


def _half_the_shield() -> float:
    du = engine.figures(engine.Sky()).du
    return engine.burn(du / 2, 60.0) / engine.burn(du, 60.0)


def _new_each_day() -> float:
    f = engine.figures(engine.Sky())
    return 100 * f.made_du / f.du


def _chapman_over_real() -> float:
    chapman = engine.balance(engine.Sky(air="oxygen", chlorine_ppb=0.0))
    return engine.dobson(chapman) / engine.dobson(engine.balance(engine.Sky()))


def _sky(air: str, chlorine_ppb: float, sun_deg: float) -> dict[str, float | str]:
    return {"air": air, "chlorine_ppb": chlorine_ppb, "sun_deg": sun_deg}


CASES: tuple[Case, ...] = (
    Case(
        key="through",
        unit="%",
        expected=lambda: 100 * math.exp(-3.51e-19 * 300 * 2.68678e16),
        measured=lambda: 100 * engine.passed(300.0, 300.0, 90.0),
        tolerance=1e-6,
        sources=(_BEER, _CROSS, _DOBSON),
        setting=_sky("real", 3.24, 90.0),
    ),
    Case(
        key="atom",
        unit="s",
        expected=lambda: 1 / (6.0e-34 * (228.65 / 300) ** -2.4 * 0.21 * (868.019 / 1.380649e-23 / 228.65 / 1e6) ** 2),
        measured=lambda: engine.atom_free_s(32.0),
        tolerance=0.01,
        sources=(_FREE, _JOIN, _STANDARD),
        setting=_sky("real", 3.24, 60.0),
    ),
    Case(
        key="catch",
        unit="",
        expected=lambda: 3.7e-11 / 8.0e-15,
        measured=lambda: engine.arrhenius(engine.RATE_CLO, 298.0) / engine.arrhenius(engine.RATE_OZONE, 298.0),
        tolerance=0.02,
        sources=(_CATCH,),
        setting=_sky("real", 3.24, 60.0),
    ),
    Case(
        key="chapman",
        unit="",
        expected=lambda: 2.0,
        measured=_chapman_over_real,
        tolerance=0.35,
        sources=(_TWICE,),
        setting=_sky("oxygen", 0.0, 60.0),
    ),
    Case(
        key="renewed",
        unit="%",
        expected=lambda: 12.0,
        measured=_new_each_day,
        tolerance=0.4,
        sources=(_NEW,),
        setting=_sky("real", 3.24, 60.0),
    ),
    Case(
        key="halved",
        unit="",
        expected=lambda: 2.0,
        measured=_half_the_shield,
        tolerance=0.2,
        sources=(_QUESTIONS,),
        setting=_sky("real", 3.24, 60.0),
    ),
)
