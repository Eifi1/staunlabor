"""Why clouds are flat below, checked: two worked examples from the University of British Columbia, the dew point's own fall, D. Romps's exact
expression for the base, and two sums by hand, how warm the base is and how much lower it hangs over a damper lake.

Read on 2026-12-28: R. Stull, "Meteorology for Scientists and Engineers", 3rd edition, chapter 4; UBC's course ATSC 113, "zLCL"; English
Wikipedia, "Lifting condensation level". The examples use the rule of 125 m a kelvin, which "is accurate to within about 1%": their
tolerance is that one per cent, not to be tightened. Romps counts the vapour's own heat capacity, which the page leaves out: a hundredth of
the air's mass here with nearly twice dry air's heat capacity, which alone lifts the base by 1.0 %; with his own constants, above all dry air's
heat capacity of 1006.04 J/(kg·K) against 1003.5, his base lies 1.2 % higher. 1.5 % allows for both.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import cloud_base as engine
from staunlabor.domain.experiments.lapse_rate import C_PD, G0, KELVIN, R_SD, SEA_PA, dew_point_c, saturation_pa

_WIKI = "Wikipedia, “Lifting condensation level”, "
_URL = "https://en.wikipedia.org/wiki/Lifting_condensation_level"
_STULL = Source(
    cite="R. Stull, “Meteorology for Scientists and Engineers”, 3rd edition, chapter 4, solved example (T = 20 °C, Td = 10 °C)",
    url="https://www.eoas.ubc.ca/books/Practical_Meteorology/mse3/Ch04-Moist.pdf",
    quote="zLCL = (0.125km/°C)·(20 – 10°C) = 1.25 km above the starting height",
)
_FLIGHT = Source(
    cite="University of British Columbia, ATSC 113, “zLCL”, solved example",
    url="https://www.eoas.ubc.ca/courses/atsc113/flying/met_concepts/01-met_concepts/01d-ceilings/zlcl.html",
    quote="If T is 20 degC and Td is 14 degC, then what is cloud-base height for convective clouds?",
)
_RULE = Source(
    cite=_WIKI + "approximate expressions",
    url=_URL,
    quote="This formula is accurate to within about 1% for the LCL height under normal atmospheric conditions",
)
_DEW = Source(
    cite=_WIKI + "approximate expressions",
    url=_URL,
    quote="the lapse rate for dry adiabatic lifting is about 9.8 K/km, and the lapse rate of the dew point is about 1.8 K/km "
    "(it varies from about 1.6-1.9 K/km)",
)
_ROMPS = Source(
    cite=_WIKI + "after D. M. Romps, J. Atmos. Sci. 74 (2017) 3891",
    url=_URL,
    quote="David Romps derived the explicit and analytic expression for the LCL",
)
_CROSSING = Source(
    cite=_WIKI + "determining the LCL",
    url=_URL,
    quote="eventually the air parcel's temperature will be equal to the dew point temperature at that pressure",
)

_PAGE = engine.Setup()
_TEN = engine.Setup(temp_c=20.0, dew_c=10.0)
_SIX = engine.Setup(temp_c=20.0, dew_c=14.0)
_LAKE = engine.Setup(lake_k=2.0)


def _lambert(x: float) -> float:
    """``W₋₁(x)``, the lower solution of ``w·e^w = x``, by Newton's method on ``w + ln(−w) = ln(−x)``."""
    w = math.log(-x) - math.log(-math.log(-x))
    for _ in range(50):
        w -= (w + math.log(-w) - math.log(-x)) / (1 + 1 / w)
    return w


def _romps_m() -> float:
    """Romps's exact base for the page's air at the sea's pressure, with his own constants, m."""
    r_a, r_v, c_va, c_vv, c_vl = 287.04, 461.0, 719.0, 1418.0, 4119.0
    p_trip, t_trip, e_0v = 611.65, 273.16, 2.3740e6
    c_pa, c_pv = c_va + r_a, c_vv + r_v

    def full(t: float) -> float:
        heat = (e_0v - (c_vv - c_vl) * t_trip) / r_v
        return p_trip * (t / t_trip) ** ((c_pv - c_vl) / r_v) * math.exp(heat * (1 / t_trip - 1 / t))

    t, vapour = _PAGE.temp_c + KELVIN, full(_PAGE.dew_c + KELVIN)
    q = r_a * vapour / (r_v * SEA_PA + (r_a - r_v) * vapour)
    r_m, c_pm = (1 - q) * r_a + q * r_v, (1 - q) * c_pa + q * c_pv
    a = c_pm / r_m + (c_vl - c_pv) / r_v
    c = -(e_0v - (c_vv - c_vl) * t_trip) / (r_v * t) / a
    # The base's temperature over the ground's is c divided by W₋₁.
    share = c / _lambert((vapour / full(t)) ** (1 / a) * c * math.exp(c))
    return c_pm / G0 * t * (1 - share)


def _base_c(temp_c: float, dew_c: float) -> float:
    """By hand: begin at the ground's dew point and put the last result in again until nothing changes, °C."""
    t = dew_c
    for _ in range(40):
        t = dew_point_c(saturation_pa(dew_c) * ((t + KELVIN) / (temp_c + KELVIN)) ** (C_PD / R_SD))
    return t


def _dew_fall_k_km() -> float:
    land = engine.figures(_PAGE).land
    return 1000 * (_PAGE.dew_c - land.base_c) / land.base_m


CASES: tuple[Case, ...] = (
    Case(
        key="ten",
        unit="m",
        expected=lambda: 1250.0,
        measured=lambda: engine.figures(_TEN).land.base_m,
        # The rule's own: 1248.7.
        tolerance=0.01,
        sources=(_STULL, _RULE),
        setting=asdict(_TEN),
    ),
    Case(
        key="six",
        unit="m",
        expected=lambda: 750.0,
        measured=lambda: engine.figures(_SIX).land.base_m,
        # The rule's own: 753.6.
        tolerance=0.01,
        sources=(_FLIGHT, _RULE),
        setting=asdict(_SIX),
    ),
    Case(
        key="dewfall",
        unit="K/km",
        expected=lambda: 1.8,
        measured=_dew_fall_k_km,
        # "About": 1.803 in the page's air.
        tolerance=0.01,
        sources=(_DEW,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="exact",
        unit="m",
        expected=_romps_m,
        measured=lambda: engine.figures(_PAGE).land.base_m,
        # Damp air's heat capacity, and his other constants: 1270.5.
        tolerance=0.015,
        sources=(_ROMPS,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="warmth",
        unit="°C",
        expected=lambda: _base_c(_PAGE.temp_c, _PAGE.dew_c),
        measured=lambda: engine.figures(_PAGE).land.base_c,
        tolerance=1e-6,
        sources=(_CROSSING,),
        derived=True,
        setting=asdict(_PAGE),
    ),
    Case(
        key="lake",
        unit="m",
        expected=lambda: C_PD / G0 * (_base_c(25.0, 17.0) - _base_c(25.0, 15.0)),
        measured=lambda: engine.figures(_LAKE).step_m,
        tolerance=1e-6,
        sources=(_CROSSING, _DEW),
        derived=True,
        setting=asdict(_LAKE),
    ),
)
