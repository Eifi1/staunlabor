"""Why it is colder on the mountain, checked: clear air lifted a kilometre
against English Wikipedia's dry adiabatic lapse rate ``g/c_p``; saturated air
at 20 °C at the sea against its saturated adiabatic lapse rate, worked by hand
with Magnus's vapour pressure; the page's cloud base against Espy's 125 m a
kelvin; the page's Föhn against the heat of the water rained out, the air's
energy kept (derived); the standard atmosphere's pressure at the Säntis against
the WMO's mean there; and its 6.5 K/km between Zürich and the Säntis against
the two stations' yearly means.

The task's references were written from memory. English Wikipedia's "Lapse
rate", "Lifting condensation level", "Dew point", "Clausius–Clapeyron
relation", "Barometric formula" and "Foehn wind" and German Wikipedia's "Föhn"
hold, read from their wikitext; the "Cloud base" article gives no rule of its
own, so Espy's 125 m comes from "Lifting condensation level". MeteoSwiss's
"Föhn" page holds and gives no numbers of a parcel; its climate sheets are
read through the WMO's normals 1991–2020 as NOAA's archive keeps them.
Rolland (*J. Climate* 16, 2003) was read as its abstract as BibBase reproduces
it (the AMS's page answered 403).

There is no time loop: the page draws the browser port (``simulate/mountain.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine's :func:`~staunlabor.domain.experiments.lapse_rate.figures`, the numbers
the page shows. The expected values are the sources' formulas worked by hand,
with the sources' own constants (Wikipedia's ``g`` of 9.8067 m/s², where the
engine takes standard gravity's 9.80665), never the engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lapse_rate as engine

_URL_LAPSE = "https://en.wikipedia.org/wiki/Lapse_rate"
_URL_LCL = "https://en.wikipedia.org/wiki/Lifting_condensation_level"
_URL_DEW = "https://en.wikipedia.org/wiki/Dew_point"
_URL_CC = "https://en.wikipedia.org/wiki/Clausius%E2%80%93Clapeyron_relation"
_URL_FOEHN_DE = "https://de.wikipedia.org/wiki/F%C3%B6hn"
_URL_BARO = "https://en.wikipedia.org/wiki/Barometric_formula"
_URL_NORMALS = (
    "https://www.ncei.noaa.gov/data/oceans/archive/arc0216/0253808/5.5/data/0-data/Region-6-WMO-Normals-9120/"
    "Switzerland/CSV/"
)
_CITE_NORMALS = "World Meteorological Organization Climate Normals for 1991–2020, NOAA NCEI's archive"

_DRY = Source(
    cite="Wikipedia, “Lapse rate”, §Dry adiabatic lapse rate",
    url=_URL_LAPSE,
    quote="Combining these two equations to eliminate the pressure, one arrives at the result for the dry adiabatic "
    "lapse rate (DALR), Γd = −dT/dz = g/cp = 9.8 °C/km. The DALR (Γd) is the temperature gradient experienced in an "
    "ascending or descending packet of air that is not saturated with water vapor, i.e., with less than 100% "
    "relative humidity.",
)
_CONSTANTS = Source(
    cite="Wikipedia, “Lapse rate”, §Moist adiabatic lapse rate, the formula's legend",
    url=_URL_LAPSE,
    quote="g, Earth's gravitational acceleration = 9.8067 m/s2 … Hv, heat of vaporization of water = 2501000 J/kg … "
    "Rsd, specific gas constant of dry air = 287 J/kg·K … Rsw, specific gas constant of water vapour = 461.5 J/kg·K "
    "… ε = Rsd/Rsw, the dimensionless ratio of the specific gas constant of dry air to the specific gas constant for "
    "water vapour = 0.622 … e, the water vapour pressure of the saturated air … r = εe/(p − e), the mixing ratio of "
    "the mass of water vapour to the mass of dry air … p, the pressure of the saturated air … T, temperature of the "
    "saturated air, K … cpd, the specific heat of dry air at constant pressure, = 1003.5 J/kg·K",
)
_FOEHN_RATES = Source(
    cite="Wikipedia (de), “Föhn”, §Thermodynamische Föhntheorie",
    url=_URL_FOEHN_DE,
    quote="Beim Aufsteigen der relativ feuchten Luft an der Luv-Seite des Gebirges kühlt sich diese zunächst so lange "
    "trockenadiabatisch mit 1,0 °C pro 100 m Höhenanstieg ab, bis die relative Luftfeuchte 100 % beträgt. … Steigt "
    "die Luft weiter, so kühlt sie sich nur noch feuchtadiabatisch mit etwa 0,6 °C/100 m ab.",
)
_MOIST = Source(
    cite="Wikipedia, “Lapse rate”, §Moist adiabatic lapse rate",
    url=_URL_LAPSE,
    quote="While the dry adiabatic lapse rate is a constant 9.8 °C/km (5.4 °F per 1,000 ft, 3 °C/1,000 ft), the "
    "moist adiabatic lapse rate varies strongly with temperature. A typical value is around 5 °C/km … The formula "
    "for the saturated adiabatic lapse rate (SALR) or moist adiabatic lapse rate (MALR) is given by: "
    "Γw = g (1 + Hv r/(Rsd T))/(cpd + Hv² r/(Rsw T²))",
)
_MAGNUS = Source(
    cite="Wikipedia, “Clausius–Clapeyron relation”, §Meteorology and climatology (Alduchov & Eskridge 1996)",
    url=_URL_CC,
    quote="The August–Roche–Magnus formula provides a solution under that approximation: "
    "es(T) = 6.1094 exp(17.625 T/(T + 243.04)), where es is in hPa and T is in degrees Celsius",
)
_ESPY = Source(
    cite="Wikipedia, “Lifting condensation level”, §Approximate expressions for the LCL",
    url=_URL_LCL,
    quote="Since the slopes are the two lapse rates, their difference is about 8 K/km. Inverting this gives "
    "0.125 km/K, or 125 m/K. Recognizing this, Espy pointed out that the LCL can be approximated as: "
    "hLCL = (T − Td)/(Γd − Γdew) = 125 (T − Td) … This formula is accurate to within about 1% for the LCL height "
    "under normal atmospheric conditions, but requires knowing the dew-point temperature.",
)
_DEW = Source(
    cite="Wikipedia, “Dew point”, §Calculating the dew point",
    url=_URL_DEW,
    quote='A well-known empirical approximation used to calculate the dew point, Td, given just the actual ("dry '
    'bulb") air temperature, T (in degrees Celsius) and relative humidity (in percent), RH, is the Magnus formula: '
    "γ(T,RH) = ln(RH/100) + bT/(c + T); Td = cγ(T,RH)/(b − γ(T,RH)); where b = 17.625 and c = 243.04 °C.",
)
_FOEHN_HEAT = Source(
    cite="Wikipedia (de), “Föhn”, §Thermodynamische Föhntheorie",
    url=_URL_FOEHN_DE,
    quote="Die absinkende Luft erwärmt sich wieder trockenadiabatisch mit durchgehend 1 °C/100 m – also viel "
    "schneller, als sie während des „Aufstiegs“ (in der feuchtadiabatischen Phase) abkühlte: Es fehlt ihr die beim "
    "Aufsteigen abgeregnete Wassermenge, behält aber die Kondensationsenthalpie, die das Wasser zuvor an die Luft "
    "abgegeben hatte.",
)
_FOEHN_EN = Source(
    cite="Wikipedia, “Lapse rate”, §Effect on weather",
    url=_URL_LAPSE,
    quote="As the air descends on the leeward side, it is warmed by adiabatic compression at the dry adiabatic lapse "
    "rate. Thus, the foehn wind at a certain altitude is warmer than the corresponding altitude on the windward side "
    "of the mountain range.",
)
_BARO = Source(
    cite="Wikipedia, “Barometric formula”, §Model equations",
    url=_URL_BARO,
    quote="The first equation is applicable to the atmospheric layers in which the temperature is assumed to vary "
    "with altitude at a non-zero temperature gradient of LM,b: P = Pb (TM,b/(TM,b + LM,b (H − Hb)))^(g0′M0/(R∗LM,b)) "
    "… LM,b = temperature gradient (K/m), e.g. -6.5 K/km at sea level … R∗ = universal gas constant, taken to be "
    "8.31432×10³ J/(kmol·K) … M0 = mean molar mass of air at sea level = 28.9644 kg/kmol … g0′ = the gravitational "
    "acceleration in units of geopotential height = 9.80665 m/s². … [b = 0:] 0, 101 325 Pa, 288.15 K, -6.5 K/km",
)
_SAENTIS_P = Source(
    cite=f"{_CITE_NORMALS}, Säntis (06680): the station's height and its mean station-level pressure, hPa",
    url=_URL_NORMALS + "Saentis_06680.csv",
    quote="Station_Name,SAENTIS … 06680,47|14|58|N,09|20|36|E,2501 … 10,Mean_Station-Level_Pressure,hPa … "
    "06680,10,Mean,1,747.3,746.1,746.9,747.6,751.7,755.1,756.6,756.9,754.6,752.1,748.2,747.5,750.9",
)
_ZURICH_P = Source(
    cite=f"{_CITE_NORMALS}, Zürich/Fluntern (06660): its mean sea-level pressure, hPa",
    url=_URL_NORMALS + "ZuerichFluntern_06660.csv",
    quote="6,Mean_Sea_Level_Pressure,hPa … 06660,6,Mean,1,1021.4,1020.0,1017.7,1014.7,1015.6,1016.2,1016.1,1016.3,"
    "1017.4,1018.0,1018.1,1020.7,1017.7",
)
_SAENTIS_T = Source(
    cite=f"{_CITE_NORMALS}, Säntis (06680): the daily mean temperature, °C",
    url=_URL_NORMALS + "Saentis_06680.csv",
    quote="06680,47|14|58|N,09|20|36|E,2501 … 5,Daily_Mean_Temperature,Deg_C … "
    "06680,5,Mean,1,-6.8,-7.5,-5.6,-3.0,1.0,4.5,6.4,6.8,3.6,1.1,-3.3,-5.9,-0.7",
)
_ZURICH_T = Source(
    cite=f"{_CITE_NORMALS}, Zürich/Fluntern (06660): the daily mean temperature, °C",
    url=_URL_NORMALS + "ZuerichFluntern_06660.csv",
    quote="Station_Name,ZUERICH / FLUNTERN … 06660,47|22|41|N,08|33|57|E,556 … 5,Daily_Mean_Temperature,Deg_C … "
    "06660,5,Mean,1,0.9,1.8,5.8,9.6,13.6,17.1,19.0,18.6,14.4,10.0,4.9,1.7,9.8",
)
_ISA = Source(
    cite="Wikipedia, “Lapse rate”, §Environmental lapse rate",
    url=_URL_LAPSE,
    quote="As an average, the International Civil Aviation Organization (ICAO) defines an international standard "
    "atmosphere (ISA) with a temperature lapse rate of 6.50 °C/km (3.56 °F or 1.98 °C/1,000 ft) from sea level to "
    "11 km (36,090 ft or 6.8 mi).",
)
_ROLLAND = Source(
    cite="C. Rolland, “Spatial and Seasonal Variations of Air Temperature Lapse Rates in Alpine Regions”, J. Climate "
    "16, 1032 (2003), doi:10.1175/1520-0442(2003)016<1032:SASVOA>2.0.CO;2, abstract as BibBase reproduces it "
    "(its lost dash, minus signs and power restored)",
    url="https://bibbase.org/network/publication/rolland-spatialandseasonalvariationsofairtemperaturelapseratesinalpineregions",
    quote="These problems were solved here by using 269 stations in northern Italy, 205 in the Tyrol area, and 166 in "
    "the Trentin–Upper Adige region, covering a wide range of elevations and based on at least 30-yr means. Yearly "
    "lapse rates ranging from −0.54° to −0.58°C (100 m)⁻¹ were obtained.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_G = 9.8067
_CPD = 1003.5
_HV = 2_501_000.0
_RSD = 287.0
_RSW = 461.5
_EPS = 0.622
_A_HPA, _B, _C = 6.1094, 17.625, 243.04
_P_SEA, _T_SEA, _LAPSE_STD = 101_325.0, 288.15, 0.0065
_POWER = 9.80665 * 28.9644 / (8.31432e3 * _LAPSE_STD)
#: The stations: Zürich/Fluntern and the Säntis, their heights (m), yearly means (°C), the Säntis's pressure (hPa).
_ZURICH_M, _SAENTIS_M = 556.0, 2501.0
_ZURICH_C, _SAENTIS_C = 9.8, -0.7
_SAENTIS_HPA = 750.9


def _es_pa(t_c: float) -> float:
    """Magnus's saturation vapour pressure, hPa written as Pa."""
    return 100 * _A_HPA * math.exp(_B * t_c / (t_c + _C))


def _ratio(t_c: float, p_pa: float) -> float:
    """The source's ``r = εe/(p − e)`` for saturated air."""
    e = _es_pa(t_c)
    return _EPS * e / (p_pa - e)


def _p_pa(z: float) -> float:
    """The barometric formula in the lowest layer."""
    return _P_SEA * (_T_SEA / (_T_SEA - _LAPSE_STD * z)) ** (-_POWER)


def _gamma_w(t_c: float, p_pa: float) -> float:
    """Wikipedia's saturated adiabatic lapse rate, K/m."""
    t = t_c + 273.15
    r = _ratio(t_c, p_pa)
    return _G * (1 + _HV * r / (_RSD * t)) / (_CPD + _HV**2 * r / (_RSW * t**2))


def _dew_c(t_c: float, rh: float) -> float:
    """Wikipedia's dew point: ``γ = ln(RH/100) + bT/(c + T)``, ``T_d = cγ/(b − γ)``."""
    gamma = math.log(rh / 100) + _B * t_c / (_C + t_c)
    return _C * gamma / (_B - gamma)


def _foehn_k(c: engine.Climb) -> float:
    """The page's Föhn from the air's energy kept (derived): ``c_pd·T + g·z + L·r``
    is the same in the valley and at the crest, all its water saturated there;
    the crest's temperature found by halving, then down at ``g/c_pd``. The
    warming is the heat of the water lost, ``L·Δr/c_pd``."""
    p0 = _p_pa(c.valley_m)
    e0 = c.humidity_pct / 100 * _es_pa(c.temp_c)
    r0 = _EPS * e0 / (p0 - e0)
    start = _CPD * c.temp_c + _G * c.valley_m + _HV * r0
    pc = _p_pa(c.crest_m)
    low, high = -80.0, c.temp_c
    for _ in range(80):
        mid = (low + high) / 2
        if _CPD * mid + _G * c.crest_m + _HV * _ratio(mid, pc) > start:
            high = mid
        else:
            low = mid
    return _HV * (r0 - _ratio((low + high) / 2, pc)) / _CPD


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's climb from Zürich over the
    Säntis, and what the case changes."""
    out: dict[str, float | str] = {
        "valley_m": engine.VALLEY_M,
        "crest_m": engine.CREST_M,
        "temp_c": engine.TEMP_C,
        "humidity_pct": engine.HUMIDITY_PCT,
    }
    out.update(values)
    return out


_CLEAR = engine.Climb(valley_m=0.0, crest_m=1000.0, temp_c=20.0, humidity_pct=30.0)
_WET = engine.Climb(valley_m=0.0, crest_m=1000.0, temp_c=20.0, humidity_pct=100.0)
_PAGE = engine.Climb()
_STATIONS = engine.Climb(valley_m=_ZURICH_M, crest_m=_SAENTIS_M)


CASES: tuple[Case, ...] = (
    Case(
        key="dry",
        unit="K/km",
        # 9.8067/1003.5 = 9.7725 K/km: the source's 9.8 °C/km. 20 °C at 30 % saturates only 2.2 km up.
        expected=lambda: 1000 * _G / _CPD,
        measured=lambda: engine.figures(_CLEAR).climb_lapse_k_km,
        # The source's g rounded to five digits against standard gravity: 5·10⁻⁶.
        tolerance=1e-4,
        sources=(_DRY, _CONSTANTS, _FOEHN_RATES),
        setting=_setting(valley_m=0.0, crest_m=1000.0, temp_c=20.0, humidity_pct=30.0),
    ),
    Case(
        key="moist",
        unit="K/km",
        # Saturated at 20 °C and 1013.25 hPa: r = 0.01466, Γw = 4.2465 K/km, as the cloud starts at the ground.
        expected=lambda: 1000 * _gamma_w(20.0, _P_SEA),
        measured=lambda: engine.figures(_WET).base_lapse_k_km,
        # The same formula and constants but g: 5·10⁻⁶.
        tolerance=1e-4,
        sources=(_MOIST, _CONSTANTS, _MAGNUS),
        setting=_setting(valley_m=0.0, crest_m=1000.0, temp_c=20.0, humidity_pct=100.0),
    ),
    Case(
        key="cloud_base",
        unit="m",
        # 9.8 °C at 76 %: the dew point 5.770 °C, 4.030 K below, 125 m each: 503.8 m; the page 501.7 m.
        expected=lambda: 125 * (engine.TEMP_C - _dew_c(engine.TEMP_C, engine.HUMIDITY_PCT)),
        measured=lambda: engine.figures(_PAGE).base_above_m,
        # The source's "accurate to within about 1%".
        tolerance=0.01,
        sources=(_ESPY, _DEW),
        setting=_setting(),
    ),
    Case(
        key="foehn",
        unit="K",
        # The water rained out by hand, 2.20 g/kg, gives 2501 J/g: 5.483 K; the page 5.455 K, 0.5 % less.
        expected=lambda: _foehn_k(_PAGE),
        measured=lambda: engine.figures(_PAGE).foehn_k,
        # The rate's derivation takes Clausius and Clapeyron's slope where the
        # page takes Magnus's, and the parcel as warm as the air around it where
        # the pressure is the standard atmosphere's: 2 %.
        tolerance=0.02,
        sources=(_FOEHN_HEAT, _FOEHN_EN, _MOIST, _CONSTANTS, _MAGNUS),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="pressure",
        unit="Pa",
        # The WMO's 750.9 hPa at the Säntis on the year's mean; the standard atmosphere 746.7 hPa, 0.56 % less.
        expected=lambda: 100 * _SAENTIS_HPA,
        measured=lambda: engine.figures(_STATIONS).crest_pa,
        # The air at the sea is heavier there than the standard's: Zürich's
        # 1017.7 hPa is 0.44 % over 1013.25 hPa; a hundredth.
        tolerance=0.01,
        sources=(_SAENTIS_P, _ZURICH_P, _BARO),
        setting=_setting(valley_m=_ZURICH_M, crest_m=_SAENTIS_M),
    ),
    Case(
        key="alps",
        unit="K",
        # 9.8 °C at 556 m, −0.7 °C at 2501 m: 10.5 K, 5.40 K/km; the standard 6.5 K/km gives 12.64 K, 20 % more.
        expected=lambda: _ZURICH_C - _SAENTIS_C,
        measured=lambda: engine.TEMP_C - engine.figures(_STATIONS).standard_crest_c,
        # The standard's 6.5 K/km is 12 to 20 % over Rolland's Alpine yearly
        # 5.4 to 5.8 K/km, Zürich–Säntis at their low end; a quarter.
        tolerance=0.25,
        sources=(_ZURICH_T, _SAENTIS_T, _ISA, _ROLLAND),
        setting=_setting(valley_m=_ZURICH_M, crest_m=_SAENTIS_M),
    ),
)
