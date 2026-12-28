"""The line in the sky, checked: from which height a jet draws one in the standard atmosphere, in air saturated over water and in dry air; how far
apart two of different efficiency begin; and, derived, the mixing line's slope at 11 km by hand and when a trail in dry air is gone, once more with
another formula for the vapour pressure over ice.

The sources were read on 2026-12-28. Schumann, Busen and Plohr (2000) were read in their abstract only; it gives no humidity for its 200 m and
700 m, and the model's differences grow by 4 % at most from dry air to 60 %: the page's start, 40 %, stands in both cases.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import contrail_formation as engine

_REVIEW_CITE = "U. Schumann, “Formation, properties and climatic effects of contrails”, Comptes Rendus Physique 6 (2005) 549–565, section 2"
_REVIEW_URL = "https://doi.org/10.1016/j.crhy.2005.05.002"

_HEIGHTS = Source(
    cite=_REVIEW_CITE,
    url=_REVIEW_URL,
    quote="aircraft cause contrails within the altitude range 8.2–19 km for liquid saturation (RH = 100%, which does not normally occur in this "
    "altitude range below −40 °C), and 10.2–14 km for zero humidity.",
)
_FUEL = Source(
    cite=f"{_REVIEW_CITE}, figure 2",
    url=_REVIEW_URL,
    quote="overall propulsion efficiency η = 0.3, a fuel with water vapour emission index EI H2O = 1.223, and a combustion heat Q = 43.2 MJ kg−1",
)
_SLOPE = Source(
    cite=_REVIEW_CITE,
    url=_REVIEW_URL,
    quote="G = EI H2O p cp / εQ(1 − η) … on the specific heat capacity of air cp (ca. 1004 J kg−1 K−1), the ratio ε = 0.622 of molar masses of "
    "water vapour and air",
)
_TWO_JETS = Source(
    cite="U. Schumann, R. Busen and M. Plohr, “Experimental Test of the Influence of Propulsion Efficiency on Contrail Formation”, "
    "Journal of Aircraft 37 (2000) 1083–1087, abstract",
    url="https://elib.dlr.de/9281/",
    quote="For overall efficiencies of 0.23 and 0.31 and an ambient temperature lapse rate of 12 K km-1, the observed altitude difference is 80 m. "
    "This value would be larger (200m) in a standard atmosphere with smaller temperature lapse rate (6.5K km-1). In a standard atmosphere, an "
    "increase of overall efficiency from 0.3 to 0.5, which may be reached for future aircraft, would cause contrails at about 700 m lower altitude.",
)
_ATMOSPHERE = Source(
    cite="Wikipedia, “International Standard Atmosphere”",
    url="https://en.wikipedia.org/wiki/International_Standard_Atmosphere",
    quote="where the temperature has fallen to −56.5 °C (−69.7 °F), the pressure to 22,632 pascals (3.2825 psi)",
)
_DILUTION = Source(
    cite="U. Schumann, H. Schlager, F. Arnold, R. Baumann, P. Haschberger and O. Klemm, “Dilution of aircraft exhaust plumes at cruise altitudes”, "
    "Atmospheric Environment 32 (1998) 3097–3103, abstract",
    url="https://elib.dlr.de/8918/",
    quote="the dilution ratio N which is the mass of air with which the exhaust from a unit mass of burned fuel mixes. For: 0.006 s < t < 10^4 s, the "
    "bulk dilution ratio measured in more than 70 plume encounters follows approximately N=7000 (t/t0)^0.8, t0=1 s.",
)
_ICE = Source(
    cite="H. Vömel, “Saturation vapor pressure formulations”, CIRES, University of Colorado: Murphy and Koop (2005), over ice",
    url="https://cires1.colorado.edu/~voemel/vp.html",
    quote="Log e_i = 9.550426 - 5723.265/T + 3.53068 Log(T) - 0.00728332 T with T in [K] and e_i in [Pa]",
)

_START = {"height_km": 9.95, "warmer_k": 0.0, "humidity_pct": 40.0, "a_pct": 23.0, "b_pct": 31.0, "seconds": 8.0}
_WET = {**_START, "height_km": 9.0, "humidity_pct": 100.0, "a_pct": 30.0}
_DRY = {**_START, "height_km": 10.25, "humidity_pct": 0.0, "a_pct": 30.0}
_FUTURE = {**_START, "height_km": 9.5, "a_pct": 30.0, "b_pct": 50.0}
_ELEVEN = {**_START, "height_km": 11.0, "humidity_pct": 0.0, "a_pct": 30.0}


def _figures(values: dict[str, float]) -> engine.ContrailFigures:
    return engine.figures(engine.Setup(**values))


def _or_nan(value: float | None) -> float:
    return math.nan if value is None else value


def _apart_m(values: dict[str, float]) -> float:
    shown = _figures(values)
    return 1000 * (_or_nan(shown.a.from_km) - _or_nan(shown.b.from_km))


def _slope_by_hand() -> float:
    return 1.223 * 22_632 * 1004 / (0.622 * 43.2e6 * 0.7)


def _gone_by_hand() -> float:
    """In air without any vapour the trail ends where the line's vapour equals Murphy and Koop's over ice: tried kelvin by kelvin, then finer."""
    slope = _slope_by_hand()

    def ice(k: float) -> float:
        return math.exp(9.550426 - 5723.265 / k + 3.53068 * math.log(k) - 0.00728332 * k)

    warmer = 0.0
    for step in (1.0, 0.1, 0.01, 0.001, 0.0001):
        while slope * (warmer + step) < ice(216.65 + warmer + step):
            warmer += step
    air = 43.2e6 * 0.7 / (1004 * warmer)
    return (air / 7000) ** 1.25


CASES: tuple[Case, ...] = (
    Case(
        key="low_wet",
        unit="km",
        expected=lambda: 8.2,
        measured=lambda: _or_nan(_figures(_WET).a.from_km),
        # Given to 0.1 km; the model has 8.25.
        tolerance=0.01,
        sources=(_HEIGHTS, _FUEL),
        setting=dict(_WET),
    ),
    Case(
        key="low_dry",
        unit="km",
        expected=lambda: 10.2,
        measured=lambda: _or_nan(_figures(_DRY).a.from_km),
        tolerance=0.005,
        sources=(_HEIGHTS, _FUEL),
        setting=dict(_DRY),
    ),
    Case(
        key="apart",
        unit="m",
        expected=lambda: 200.0,
        measured=lambda: _apart_m(_START),
        # A rounded value, and the humidity is not given.
        tolerance=0.08,
        sources=(_TWO_JETS,),
        setting=dict(_START),
    ),
    Case(
        key="future",
        unit="m",
        expected=lambda: 700.0,
        measured=lambda: _apart_m(_FUTURE),
        # "About 700 m", and the humidity is not given.
        tolerance=0.08,
        sources=(_TWO_JETS,),
        setting=dict(_FUTURE),
    ),
    Case(
        key="slope",
        unit="Pa/K",
        expected=_slope_by_hand,
        measured=lambda: _figures(_ELEVEN).a.slope_pa_k,
        # The table rounds the pressure to 1 Pa.
        tolerance=1e-4,
        sources=(_SLOPE, _FUEL, _ATMOSPHERE),
        derived=True,
        setting=dict(_ELEVEN),
    ),
    Case(
        key="gone",
        unit="s",
        expected=_gone_by_hand,
        measured=lambda: _or_nan(_figures(_ELEVEN).a.gone_s),
        # Two formulas for the vapour pressure over ice, which differ by less than 1 % here.
        tolerance=0.01,
        sources=(_DILUTION, _ICE, _SLOPE, _ATMOSPHERE),
        derived=True,
        setting=dict(_ELEVEN),
    ),
)
