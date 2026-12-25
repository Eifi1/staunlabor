"""The warm wind from the cold mountain, checked: air drawn down from 3 km
against the temperatures in Steinacker's sketch of the föhn without rain, and
against Poisson's formula (derived); a kilometre's descent against Wikipedia's
dry rate; the cooling in the cloud against German Wikipedia's; the rain's share
against the heat of the water lost (derived); and the dry föhn's humidity
against MeteoSwiss's.

Read on 2026-12-25: Steinacker's paper as MeteoSwiss's PDF, its two sketches as
pictures (their temperatures stand in no sentence); MeteoSwiss's page "Foehn";
Elvidge and Renfrew's paper as the University of East Anglia's PDF; Wikipedia's
"Foehn wind", "Lapse rate" and "Potential temperature" and German Wikipedia's
"Föhn". Steinacker's sketch of the föhn with rain has the same three
temperatures, 15, −3 and 27 °C; it gives no humidity, so nothing is checked
against it: the page's 80 % is its own choice.

There is no time loop: the page draws the browser port (``simulate/foehn.ts``),
held to this engine by ``simulate/cases``. The expected values are the sources'
numbers and formulas worked by hand, never the engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import foehn_wind as engine

_URL_LAPSE = "https://en.wikipedia.org/wiki/Lapse_rate"
_URL_FOEHN_DE = "https://de.wikipedia.org/wiki/F%C3%B6hn"

_STEINACKER = Source(
    cite="R. Steinacker, “Alpiner Föhn – eine neue Strophe zu einem alten Lied”, promet 32 (2006), Abb. 1-2 (on "
    "MeteoSwiss's site)",
    url="https://www.meteosuisse.admin.ch/dam/jcr:d5bead26-9bd3-4b8b-a88c-6f08e4de8e3a/"
    "Steinacker_Foehn_Promet_32_1-2_de.pdf",
    quote="Alternatives Bild der thermodynamischen Föhntheorie nach HANN mit beispielhaften Temperaturwerten unter "
    "Annahme von trocken-isentroper Bewegung (HANN II, „Österreichischer Föhntypus“). [In the sketch: 0 km, "
    "T=15°C; 3 km, T=-3°C; T=27°C]",
)
_DRAWDOWN = Source(
    cite="A. D. Elvidge, I. A. Renfrew, “The Causes of Foehn Warming in the Lee of Mountains”, Bull. Amer. Meteor. "
    "Soc. 97, 455 (2016), doi:10.1175/BAMS-D-14-00194.1",
    url="https://ueaeprints.uea.ac.uk/60838/1/Published_manuscript.pdf",
    quote="The first is the sourcing of foehn air from higher, potentially warmer and dryer altitudes upwind of the "
    "mountain barrier due to the blocking of low-level flow by the mountain. This mechanism is here termed "
    "isentropic drawdown",
)
_THETA = Source(
    cite="Wikipedia, “Potential temperature”",
    url="https://en.wikipedia.org/wiki/Potential_temperature",
    quote="The potential temperature is denoted θ and, for a gas well-approximated as ideal, is given by: "
    "θ = T (P0/P)^(R/cp) … R/cp = 0.286 for air (meteorology). … Potential temperature is conserved for all dry "
    "adiabatic processes",
)
_BARO = Source(
    cite="Wikipedia, “Barometric formula”, §Model equations",
    url="https://en.wikipedia.org/wiki/Barometric_formula",
    quote="P = Pb (TM,b/(TM,b + LM,b (H − Hb)))^(g0′M0/(R∗LM,b)) … R∗ = universal gas constant, taken to be "
    "8.31432×10³ J/(kmol·K) … M0 = mean molar mass of air at sea level = 28.9644 kg/kmol … g0′ = the gravitational "
    "acceleration in units of geopotential height = 9.80665 m/s². … [b = 0:] 0, 101 325 Pa, 288.15 K, -6.5 K/km",
)
_DRY = Source(
    cite="Wikipedia, “Lapse rate”, §Dry adiabatic lapse rate",
    url=_URL_LAPSE,
    quote="Combining these two equations to eliminate the pressure, one arrives at the result for the dry adiabatic "
    "lapse rate (DALR), Γd = −dT/dz = g/cp = 9.8 °C/km. The DALR (Γd) is the temperature gradient experienced in an "
    "ascending or descending packet of air that is not saturated with water vapor",
)
_CLOUD = Source(
    cite="Wikipedia (de), “Föhn”, §Thermodynamische Föhntheorie",
    url=_URL_FOEHN_DE,
    quote="Steigt die Luft weiter, so kühlt sie sich nur noch feuchtadiabatisch mit etwa 0,6 °C/100 m ab.",
)
_RAIN = Source(
    cite="Wikipedia (de), “Föhn”, §Thermodynamische Föhntheorie",
    url=_URL_FOEHN_DE,
    quote="Es fehlt ihr die beim Aufsteigen abgeregnete Wassermenge, behält aber die Kondensationsenthalpie, die das "
    "Wasser zuvor an die Luft abgegeben hatte.",
)
_CONSTANTS = Source(
    cite="Wikipedia, “Lapse rate”, §Moist adiabatic lapse rate, the formula's legend",
    url=_URL_LAPSE,
    quote="g, Earth's gravitational acceleration = 9.8067 m/s2 … Hv, heat of vaporization of water = 2501000 J/kg … "
    "r = εe/(p − e), the mixing ratio of the mass of water vapour to the mass of dry air … ε … = 0.622 … "
    "cpd, the specific heat of dry air at constant pressure, = 1003.5 J/kg·K",
)
_MAGNUS = Source(
    cite="Wikipedia, “Clausius–Clapeyron relation”, §Meteorology and climatology (Alduchov & Eskridge 1996)",
    url="https://en.wikipedia.org/wiki/Clausius%E2%80%93Clapeyron_relation",
    quote="es(T) = 6.1094 exp(17.625 T/(T + 243.04)), where es is in hPa and T is in degrees Celsius",
)
_HUMIDITY = Source(
    cite="MeteoSwiss, “Foehn”",
    url="https://www.meteoswiss.admin.ch/weather/weather-and-climate-from-a-to-z/foehn.html",
    quote="With typical foehn, humidity is usually in the range of 30-40%. During anticyclonic foehn, the relative "
    "humidity can drop to 10-20%, and in rare cases even lower.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_VALLEY_C, _CREST_C, _LEE_C = 15.0, -3.0, 27.0
_G, _CPD, _HV, _EPS = 9.8067, 1003.5, 2_501_000.0, 0.622


def _p_pa(z: float) -> float:
    """The barometric formula in the lowest layer."""
    return 101_325.0 * (288.15 / (288.15 - 0.0065 * z)) ** (-9.80665 * 28.9644 / (8.31432e3 * 0.0065))


def _ratio(t_c: float, p_pa: float, humidity: float = 1.0) -> float:
    """``r = εe/(p − e)`` with Magnus's ``e_s``."""
    e = humidity * 610.94 * math.exp(17.625 * t_c / (t_c + 243.04))
    return _EPS * e / (p_pa - e)


def _rain_k(c: engine.Crossing) -> float:
    """The rain's share from the air's energy kept (derived), for air from the
    valley: ``c_pd·T + g·z + L·r`` is the same there and at the crest, where the
    air is saturated; the crest's temperature by halving; ``L·Δr/c_pd``."""
    r0 = _ratio(c.temp_c, _p_pa(0.0), c.humidity_pct / 100)
    start = _CPD * c.temp_c + _HV * r0
    low, high = -80.0, c.temp_c
    for _ in range(80):
        mid = (low + high) / 2
        if _CPD * mid + _G * c.crest_m + _HV * _ratio(mid, _p_pa(c.crest_m)) > start:
            high = mid
        else:
            low = mid
    return _HV * (r0 - _ratio(low, _p_pa(c.crest_m))) / _CPD


def _cloud_k_km(c: engine.Crossing) -> float:
    """The page's mean cooling from the cloud base to the crest, K/km."""
    f = engine.figures(c)
    assert f.cloud_base_m is not None  # 80 % saturates 429 m up
    return (engine.lifted_c(c, f.cloud_base_m) - f.crest_c) / (c.crest_m - f.cloud_base_m) * 1000


def _setting(source_m: float, crest_m: float = engine.CREST_M) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's air, from this height over this crest."""
    return {
        "source_m": source_m,
        "crest_m": crest_m,
        "temp_c": engine.TEMP_C,
        "lapse_k_km": engine.LAPSE_K_KM,
        "humidity_pct": engine.HUMIDITY_PCT,
    }


_ALOFT = engine.Crossing(source_m=3000.0)
_ONE_KM = engine.Crossing(source_m=1000.0, crest_m=1000.0)
_CLIMBS = engine.Crossing()


CASES: tuple[Case, ...] = (
    Case(
        key="aloft",
        unit="K",
        # 15 °C before the mountain, 27 °C behind it: 12 K; the page 11.32 K.
        expected=lambda: _LEE_C - _VALLEY_C,
        measured=lambda: engine.figures(_ALOFT).warmer_k,
        # The sketch warms by a round 10 K a kilometre (−3 to 27 °C over 3 km), the page by 9.77: 5.7 % of the rest.
        tolerance=0.07,
        sources=(_STEINACKER, _DRAWDOWN),
        setting=_setting(3000.0),
    ),
    Case(
        key="poisson",
        unit="K",
        # θ at 1013.25 hPa of air of −3 °C at 701.1 hPa: 300.16 K, 27.0 °C, 12.0 K over the valley's.
        expected=lambda: (_CREST_C + 273.15) * (_p_pa(0.0) / _p_pa(3000.0)) ** 0.286 - 273.15 - _VALLEY_C,
        measured=lambda: engine.figures(_ALOFT).warmer_k,
        # Γd·z takes the sinking air as warm as the air around; it is warmer, so lighter, and warms a little more a metre.
        tolerance=0.07,
        sources=(_THETA, _BARO),
        derived=True,
        setting=_setting(3000.0),
    ),
    Case(
        key="kilometre",
        unit="K",
        # 9.8 K warmer by sinking a kilometre, less the 6 K the standing air is colder there: 3.8 K; the page 3.77 K.
        expected=lambda: 9.8 - 6.0,
        measured=lambda: engine.figures(_ONE_KM).warmer_k,
        # The source's rate rounded to a tenth of a kelvin.
        tolerance=0.01,
        sources=(_DRY, _DRAWDOWN),
        setting=_setting(1000.0, 1000.0),
    ),
    Case(
        key="cloud",
        unit="K/km",
        # "Etwa 0,6 °C/100 m"; the page's mean between 429 m and 3 km is 5.62 K/km.
        expected=lambda: 6.0,
        measured=lambda: _cloud_k_km(_CLIMBS),
        # "About", one digit.
        tolerance=0.1,
        sources=(_CLOUD,),
        setting=_setting(0.0),
    ),
    Case(
        key="rain",
        unit="K",
        # The water rained out by hand, 4.29 g/kg, gives 2501 J/g.
        expected=lambda: _rain_k(_CLIMBS),
        measured=lambda: engine.figures(_CLIMBS).rain_k,
        # The rate takes Clausius and Clapeyron's slope for Magnus's, and the parcel as warm as the air around it.
        tolerance=0.02,
        sources=(_RAIN, _CONSTANTS, _MAGNUS, _BARO),
        derived=True,
        setting=_setting(0.0),
    ),
    Case(
        key="humidity",
        unit="%",
        # MeteoSwiss's 10 to 20 % for the föhn without rain, its middle; the page 16.6 %.
        expected=lambda: 15.0,
        measured=lambda: engine.figures(_ALOFT).lee_humidity_pct,
        # From the middle to the range's ends.
        tolerance=1 / 3,
        sources=(_HUMIDITY,),
        setting=_setting(3000.0),
    ),
)
