"""Two weights stop the satellite, checked: the cord that stops it, from Fedor's formula; the spin as the last of the
cord comes off, from his first phase; his worked satellite, S-30, from 450 to 100 rpm; the same one spun up too fast as
Explorer XII was, against his sentence that the share of the error stays; the time Dawn's cables took to unwind,
against JPL's four seconds; and the weights' speed at the end (derived from his conservation of energy).

The task named Wikipedia's "Yo-yo de-spin" only, which has no formula. The formulas are J. V. Fedor's of 1961, read in
the scan at the Internet Archive, whose text recognition garbles them: they are quoted as printed on the page's image.
Dawn's moment of inertia is in no source read; the setting's 411 kg·m² is the one that gives JPL's 3 rpm backwards in
this model, and the time checked does not depend on it.

The page draws the browser port (``simulate/despin.ts``), held to this engine by ``simulate/cases``. The expected
values are worked by hand here, never with the engine's functions.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import yoyo_despin as engine

_URL_FEDOR = "https://archive.org/details/DTIC_AD0260758"
_CITE_FEDOR = (
    "J. V. Fedor, “Theory and Design Curves for a Yo-Yo De-Spin Mechanism for Satellites”, NASA TN D-708 (1961)"
)
_URL_JPL = "https://www.jpl.nasa.gov/blog/2007/9/september-12-2007"
_CITE_JPL = "NASA Jet Propulsion Laboratory, Dawn Journal, 12 September 2007"

_PHASE_1 = Source(
    cite=f"{_CITE_FEDOR}, Phase 1 Analysis, eq. (8a) and (9)",
    url=_URL_FEDOR,
    quote="φ̇ = φ̇₀(1 − ℓ²/λ²)/(1 + ℓ²/λ²) … where φ̇₀ is the initial spin rate and λ² = I/m + a². The above-mentioned "
    "equations can also be integrated to give the length of wire as a function of time: ℓ(t) = aφ̇₀t.",
)
_PHASE_2 = Source(
    cite=f"{_CITE_FEDOR}, Phase 2 Analysis, eq. (16)",
    url=_URL_FEDOR,
    quote="Combining Equations 14 and 15 we obtain ℓ/a + 1 = ((1 − r)I/ma² + 1)/√((1 − r²)I/ma² + 1) … where r = φ̇₂/φ̇₀",
)
_ENERGY = Source(
    cite=f"{_CITE_FEDOR}, Phase 2 Analysis, eq. (14)",
    url=_URL_FEDOR,
    quote="The conservation of energy (at θ − γ = 0) gives ½Iφ̇₂² + ½m(aφ̇₂ + ℓγ̇)² = const. = ½(I + ma²)φ̇₀²",
)
_REGARDLESS = Source(
    cite="H. J. Cornille, “A Method of Accurately Reducing the Spin Rate of a Rotating Spacecraft”, NASA TN D-1420 "
    "(1962), The Rigid Yo-Yo",
    url="https://ntrs.nasa.gov/citations/19620006811",
    quote="De-spin to zero can then be accomplished regardless of the initial spin rate, provided the moment of inertia "
    "does not vary from the design value.",
)
_S30 = Source(
    cite=f"{_CITE_FEDOR}, Application of Design Curves and Equations",
    url=_URL_FEDOR,
    quote="the following information is given for the S-30 Ionosphere Probe Satellite: I = 2.5 slug ft², a = 1.25 ft, "
    "ω₀ = 15π rad/sec, ω_f = 10π/3 rad/sec … a simple calculation for the weight of the spin weights and wire gives "
    "w = mg = … = 0.151 lb.",
)
_S30_CORD = Source(
    cite=f"{_CITE_FEDOR}, Application of Design Curves and Equations",
    url=_URL_FEDOR,
    quote="m₀g = mg − ⅓gρℓ = 0.151 − ⅓(0.005)206/12 = 0.121 lb.",
)
_PERCENTAGE = Source(
    cite="J. V. Fedor, “Analytical Theory of the Stretch Yo-Yo for De-Spin of Satellites”, NASA TN D-1676 (1963), "
    "Introduction",
    url="https://ntrs.nasa.gov/citations/19630004528",
    quote="in the Explorer XII (1961 υ) satellite launching initial spin-up was about 30 percent greater than the "
    "desired spin-up value (189 rpm instead of 150 rpm). … With the change of moment of inertia device or the rigid "
    "yo-yo, the percentage of the error is reflected in the final spin",
)
_FOUR_SECONDS = Source(
    cite=_CITE_JPL,
    url=_URL_JPL,
    quote="After 4 seconds, when they are fully unwound, the cables unhook from the spacecraft.",
)
_CABLES = Source(
    cite=_CITE_JPL,
    url=_URL_JPL,
    quote="Wrapped around the Delta are two cables, each 12.15 meters (39 feet 10 inches) long. At the end of each is a "
    "1.44-kilogram (3-pound-3-ounce) weight made of aluminum and tungsten.",
)
_BACKWARDS = Source(
    cite=_CITE_JPL,
    url=_URL_JPL,
    quote="spinning together at 46 rpm, too fast for the latter's control system … leaving Dawn rotating at 3 rpm in "
    "the opposite direction from its original spin.",
)
_STAR_48 = Source(
    cite="Wikipedia, “Star 48”, §Overview",
    url="https://en.wikipedia.org/wiki/Star_48",
    quote='The "48" designation refers to the approximate diameter of the fuel casing in inches (122 cm)',
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_RPM = 2 * math.pi / 60
_I, _A, _M, _CORD = 20.0, 0.5, 1.0, 4.0
_FOOT_M, _POUND_KG = 0.3048, 0.45359237
#: 1 slug is 1 lbf·s²/ft: a pound's mass times standard gravity in feet per second squared.
_SLUG_KG = _POUND_KG * 9.80665 / _FOOT_M


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start with the 4 m of cord that stop its satellite,
    and what the case changes."""
    return {**asdict(engine.Setup()), "cord_m": _CORD, **values}


_S30_SETTING = _setting(
    spin_rpm=450.0,
    cord_m=206 / 12 * _FOOT_M,
    weight_kg=0.151 * _POUND_KG / 2,
    inertia_kg_m2=2.5 * _SLUG_KG * _FOOT_M**2,
    radius_m=1.25 * _FOOT_M,
)
_TOO_FAST = {**_S30_SETTING, "spin_rpm": 450.0 * 189 / 150}
_DAWN = _setting(spin_rpm=46.0, cord_m=12.15, weight_kg=1.44, inertia_kg_m2=411.0, radius_m=0.61)


def _shown(setting: dict[str, float | str]) -> engine.DespinFigures:
    """The page's numbers for a case's setting."""
    return engine.figures(engine.Setup(**{key: float(value) for key, value in setting.items()}))


CASES: tuple[Case, ...] = (
    Case(
        key="stop_cord",
        unit="m",
        # Fedor's (16) with r = 0: 0.5 · (81/√81 − 1) = 4 m, and no initial spin in it.
        expected=lambda: _A * ((_I / (_M * _A**2) + 1) / math.sqrt(_I / (_M * _A**2) + 1) - 1),
        measured=lambda: _shown(_setting()).stop_cord_m,
        tolerance=1e-9,
        sources=(_PHASE_2, _REGARDLESS),
        setting=_setting(),
    ),
    Case(
        key="unwound",
        unit="1/min",
        # λ² = 20.25 m², ℓ² = 16 m²: 60 · 4.25/36.25 = 7.03 rpm.
        expected=lambda: 60 * (1 - _CORD**2 / (_I / _M + _A**2)) / (1 + _CORD**2 / (_I / _M + _A**2)),
        measured=lambda: _shown(_setting()).unwound_rpm,
        tolerance=1e-9,
        sources=(_PHASE_1,),
        setting=_setting(),
    ),
    Case(
        key="s30",
        unit="1/min",
        # 10π/3 rad/s are 100 rpm.
        expected=lambda: 10 * math.pi / 3 / _RPM,
        measured=lambda: _shown(_S30_SETTING).left_rpm,
        # He read 1.57 off a curve, rounded the weight to three digits and used the simplified equation.
        tolerance=0.02,
        sources=(_S30, _S30_CORD),
        setting=_S30_SETTING,
    ),
    Case(
        key="too_fast",
        unit="1/min",
        # 189 for 150 rpm is 26 % more; on S-30's 100 rpm that makes 126.
        expected=lambda: 189 / 150 * 100,
        measured=lambda: _shown(_TOO_FAST).left_rpm,
        # As S-30's: the same rounded weight.
        tolerance=0.02,
        sources=(_PERCENTAGE, _S30),
        # Fedor states no final spin for a launch 26 % too fast: Explorer XII's error, put on S-30.
        derived=True,
        setting=_TOO_FAST,
    ),
    Case(
        key="dawn",
        unit="s",
        expected=lambda: 4.0,
        measured=lambda: _shown(_DAWN).unwind_s,
        # "4 seconds" is a whole number, and the cables' radius is taken as the casing's: a tenth.
        tolerance=0.1,
        sources=(_FOUR_SECONDS, _CABLES, _BACKWARDS, _STAR_48),
        setting=_DAWN,
    ),
    Case(
        key="speed",
        unit="m/s",
        # All the energy with the weights: v² = (I + m·a²)·ω₀²/m, 4.5 m · 6.283 rad/s = 28.27 m/s.
        expected=lambda: 60 * _RPM * math.sqrt((_I + _M * _A**2) / _M),
        measured=lambda: _shown(_setting()).weight_m_s,
        tolerance=1e-9,
        sources=(_ENERGY,),
        derived=True,
        setting=_setting(),
    ),
)
