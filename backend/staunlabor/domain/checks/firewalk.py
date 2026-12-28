"""Embers underfoot, checked: how much better skin conducts than charcoal, against David Willey's "about four times"; the
temperature where a sole and the embers touch, against the effusivities' formula with Eurocode 5's charred wood; how deep in
the embers the heat comes from, against Lasance's ``2√(a·t)``; the heat of a step and the skin a tenth of a millimetre down,
against Yovanovich's half-space (derived: the source has a surface held at a temperature, here the contact holds it); and
steel against embers (derived).

The task's reference, Wikipedia's "Firewalking", holds no number for an ember; Eurocode 5's table stands in, read in Cachim and
Franssen's paper, not in the standard. The expected values are the sources' formulas worked by hand from their own numbers.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ember_contact as engine

_CHAR = Source(
    cite="P. B. Cachim, J.-M. Franssen, “Comparison between the charring rate model and the conductive model of "
    "Eurocode 5”, Fire and Materials 33 (2009) 129–143, §2.2 and table II (the authors' version)",
    url="https://orbi.uliege.be/handle/2268/4998",
    quote="The equivalent conductivity, specific heat capacity and density ratio (the ratio between density at a specific "
    "temperature and density of dry wood) as defined in EC5 are presented in Table II. … Temperature (°C) | Density "
    "ratio, G | Conductivity, λ (W/mK) | Specific heat capacity, c (J/kgK) … 500 | 0.33 | 0.090 | 1200",
)
_WILLEY = Source(
    cite="D. Willey, “Firewalking Myth vs Physics”, University of Pittsburgh at Johnstown",
    url="https://sites.pitt.edu/~dwilley/Fire/FireTxt/fire.html",
    quote="but the thermal conductivity of coarse charcoal is very small and that of skin or flesh is only about four times "
    "more.",
)
_CONTACT = Source(
    cite="Wikipedia, “Thermal effusivity”, §Temperature at a contact surface",
    url="https://en.wikipedia.org/wiki/Thermal_effusivity#Temperature_at_a_contact_surface",
    quote="Tm = T1 + (T2 − T1) e2/(e2 + e1) = (e1T1 + e2T2)/(e1 + e2). This expression is valid for all times for "
    "semi-infinite bodies in perfect thermal contact.",
)
_TABLE = Source(
    cite="Wikipedia, “Thermal effusivity”, table “List of thermal effusivities”",
    url="https://en.wikipedia.org/wiki/Thermal_effusivity",
    quote="Material | Thermal effusivity kJ/(m² K √s) … Skin | 1.0",
)
_NBS = Source(
    cite="NBSIR 81-2320, National Bureau of Standards (1981), §2.2 Initial Tissue Temperature Profile",
    url="https://nvlpubs.nist.gov/nistpubs/Legacy/IR/nbsir81-2320.pdf",
    quote="The core or deep body temperature is approximately 37 °C, while the surface temperature under indoor ambient "
    "conditions is about 32 °C.",
)
_DEPTH = Source(
    cite="C. J. M. Lasance, “Thermal Effusivity”, Electronics Cooling, November 2007 (the page's product sign in "
    "2√(a·t) is a broken character; written here as ·)",
    url="https://www.electronics-cooling.com/2007/11/thermal-effusivity/",
    quote="This is ‘controlled’ by the thermal penetration depth δ, roughly equal to 2√(a·t), with t the time. It is "
    "essentially the distance from the surface at which the temperature begins to rise at some time t after excitation at "
    "the surface.",
)
_HALFSPACE = Source(
    cite="M. M. Yovanovich, “Transient Conduction in Halfspace: Dirichlet Problem”, University of Waterloo, "
    "ME 353 (Maple worksheet hsdirichlet)",
    url="https://www.mhtlab.uwaterloo.ca/courses_old/me353/maple/trancond/hsdirichlet1.html",
    quote="T:= Ti + (T0-Ti)*erfc(x/(2*sqrt(alpha*t))); … Average surface heat flux. … Alternative relation. "
    "q0ave:= 2/sqrt(Pi)*k*(T0-Ti)/sqrt(alpha*t1);",
)
_STEEL = Source(
    cite="Thermtest, “Materials Thermal Properties Database”, row “steel stainless 304”",
    url="https://thermtest.com/thermal-resources/materials-database",
    quote="Material | Thermal Conductivity (W/m*K) | Thermal Diffusivity (mm2/s) | Specific Heat Capacity (J/kg*K) | "
    "Volumetric Specific Heat(MJ/m³K) | Thermal Effusivity (Ws0.5/(m2K)) | Material Density (kg/m3) … steel stainless "
    "304 | 14.644 | 3.68 | 502 | 3.976 | 7631 | 7920",
)

#: The sources' numbers, typed in rather than read from the engine: k, ρ, c of the embers (wood of 450 kg/m³), the steel and
#: the skin (Lasance's, as in ``contact``, e = 1000).
_EMBER = (0.090, 0.33 * 450, 1200.0)
_STEEL_KRC = (14.644, 7920.0, 502.0)
_SKIN = (0.40, 1000.0, 2500.0)
_BED_C = 500.0
_SKIN_C = 32.0
_STEP_S = 0.5
_PAGE = engine.Setup()


def _e(krc: tuple[float, float, float]) -> float:
    return math.sqrt(krc[0] * krc[1] * krc[2])


def _meet_c(krc: tuple[float, float, float]) -> float:
    """``(e₁T₁ + e₂T₂)/(e₁ + e₂)``, a bed at 500 °C and skin at 32 °C."""
    return (_e(krc) * _BED_C + _e(_SKIN) * _SKIN_C) / (_e(krc) + _e(_SKIN))


def _into_skin(krc: tuple[float, float, float]) -> float:
    """The mean flux ``(2/√π)·k·ΔT/√(α·t)`` into the skin, times the step."""
    k, rho, c = _SKIN
    flux = 2 / math.sqrt(math.pi) * k * (_meet_c(krc) - _SKIN_C) / math.sqrt(k / (rho * c) * _STEP_S)
    return flux * _STEP_S


def _below() -> float:
    """``Ti + (T0 − Ti)·erfc(x/(2√(αt)))``, a tenth of a millimetre down in the skin."""
    k, rho, c = _SKIN
    share = math.erfc(1e-4 / (2 * math.sqrt(k / (rho * c) * _STEP_S)))
    return _SKIN_C + (_meet_c(_EMBER) - _SKIN_C) * share


def _drawn() -> float:
    k, rho, c = _EMBER
    return 2 * math.sqrt(k / (rho * c) * _STEP_S)


_SETTING: dict[str, float | str] = {"block": "steel", "bed_c": _BED_C, "step_s": _STEP_S, "wood_kg_m3": 450.0}

CASES: tuple[Case, ...] = (
    Case(
        key="conducts",
        unit="",
        expected=lambda: 4.0,
        measured=lambda: engine.SKIN.conductivity / engine.CHAR_W_MK,
        # "about four times": 4.44 from two tables that know nothing of Willey.
        tolerance=0.12,
        sources=(_WILLEY, _CHAR),
        setting=_SETTING,
    ),
    Case(
        key="touching",
        unit="°C",
        # e = √(0.09·148.5·1200) = 126.6 against the skin's 1000: 84.6 °C.
        expected=lambda: _meet_c(_EMBER),
        measured=lambda: engine.figures(_PAGE, _STEP_S).ember.contact_c,
        tolerance=1e-9,
        sources=(_CONTACT, _CHAR, _TABLE, _NBS),
        setting=_SETTING,
    ),
    Case(
        key="drawn",
        unit="m",
        # α = 0.505 mm²/s: 1.005 mm after half a second.
        expected=_drawn,
        measured=lambda: engine.figures(_PAGE, _STEP_S).ember.drawn_m,
        tolerance=1e-9,
        sources=(_DEPTH, _CHAR),
        setting=_SETTING,
    ),
    Case(
        key="heat",
        unit="J/m²",
        # 41,974 J/m²: 4.2 J on each square centimetre.
        expected=lambda: _into_skin(_EMBER),
        measured=lambda: engine.figures(_PAGE, _STEP_S).ember.heat_j_m2,
        tolerance=1e-9,
        sources=(_HALFSPACE, _CONTACT, _CHAR),
        derived=True,
        setting=_SETTING,
    ),
    Case(
        key="below",
        unit="°C",
        expected=_below,
        measured=lambda: engine.figures(_PAGE, _STEP_S).ember.below_c,
        tolerance=1e-9,
        sources=(_HALFSPACE, _CONTACT, _CHAR),
        derived=True,
        setting=_SETTING,
    ),
    Case(
        key="steel",
        unit="",
        # (e_S/(e_S + 1000))/(e_G/(e_G + 1000)) = 0.8841/0.1124.
        expected=lambda: _into_skin(_STEEL_KRC) / _into_skin(_EMBER),
        measured=lambda: engine.figures(_PAGE, _STEP_S).times,
        tolerance=1e-9,
        sources=(_CONTACT, _HALFSPACE, _STEEL, _CHAR),
        derived=True,
        setting=_SETTING,
    ),
)
