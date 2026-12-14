"""When does the ice hold? checked: Stefan's coefficient for pure ice against
a review's number, Neumann's exact solution against the engine's, the rule of
thumb for a windy lake in its own inches and degrees Fahrenheit, and the ice
under the air alone and under snow against the review's equations.

No case is about what the ice carries: the page states no load (Gold's
formula, for ice roads, is left out; ``lake_ice.py`` says why).

The functions the page calls through its port (``simulate/ice.ts``):
``stefan_coefficient``, ``neumann_m``, ``rule_m`` and ``thickness_m``. The expected values are worked out here from the sources'
formulas and numbers (the ice's properties typed in from Engineering
ToolBox's table and Wikipedia), Neumann's ``λ`` with the standard library's
``erf``, never from the engine's own functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lake_ice as engine

_REVIEW = (
    "V. Zhaka, R. Bridges, K. Riska and A. Cwirzen, “A review of level ice and brash ice growth models”, "
    "Journal of Glaciology 68(270), 685–704 (2022)"
)
_REVIEW_URL = "https://doi.org/10.1017/jog.2021.126"
_STEFAN = Source(
    cite=f"{_REVIEW}, §2.1, equations 2, 6, 7, 7a and 7b (the formulas written out)",
    url=_REVIEW_URL,
    quote="Pure ice conductivity kpi in W m−1 K−1 as a function of temperature in K is given by Yen (1981) as: "
    "kpi = 9.828e^(−0.0057T). (2) From Eqn (2), the conductivity coefficient for pure ice at the freezing "
    "temperature of 273.15 K is equal to 2.07 W m−1 K−1. … The heat flux continuity requires: "
    "wI = ki (TF − TA)/HI = ρi Li dHI/dt, (6) … From the initial condition of the ice thickness H0 = 0 at t = 0, "
    "the integration of continuity Eqn (6) leads to the ice thickness formula: HI = √(2ki θ/(ρi Li)), (7) where "
    "cumulative freezing degree-days (variable θ) is calculated as: θ = ∫_t0^t (TF − TA). (7a) Stefan’s constant, "
    "or the ice growth rate coefficient (e.g. in units "
    "of mm °C−0.5 d−0.5) is: a = √(2ki/(ρi Li)). (7b) … The theoretical value of the growth rate coefficient for "
    "pure ice is 34.12 mm °C−0.5 d−0.5 for kpi determined from Eqn (2), with ice density equal to 917 kg m−3 and "
    "latent heat equal to 3.88 W d−1 kg−1.",
)
_AIR = Source(
    cite=f"{_REVIEW}, §2.2, equations 11 and 12 (the formulas written out)",
    url=_REVIEW_URL,
    quote="The value of the air convective heat transfer coefficient hia varies between 10 and 25 W m−2 °C−1 and is "
    "usually assumed to depend on the wind speed (Ashton, 1986, 1989). … (TF − TA)/(HI/ki + 1/hia) = ρi Li dHI/dt. "
    "(11) Assuming that the initial ice thickness at time t0 is zero and at time t the ice thickness is equal to "
    "HI, then the integration of the above expression yields the ice thickness equation at time t as: "
    "HI = √((ki/hia)² + (2ki/(ρi Li)) θ) − ki/hia. (12)",
)
_SNOW = Source(
    cite=f"{_REVIEW}, §2.3, equations 15, 18 and 21 (the formulas written out)",
    url=_REVIEW_URL,
    quote="The most commonly used snow conductivity ks (in units of W m−1 °C−1) in ice growth models is given as "
    "(Yen, 1981): ks = 2.22362(ρs)^1.885, (15) where ρs is in units of Mg m−3. For a snow density ρs equal to "
    "300 kg m−3, the snow thermal conductivity ks is equal to 0.23 W m−1 °C−1. … he = HS/ks + 1/hsa. (18) … "
    "HI = √(ki² he² + (2ki/(ρi Li)) θ) − ki he. (21)",
)
_NEUMANN = Source(
    cite="Wikipedia, “Stefan problem”, §The one-dimensional one-phase Stefan problem (the formulas written out "
    "from their markup)",
    url="https://en.wikipedia.org/wiki/Stefan_problem#The_one-dimensional_one-phase_Stefan_problem",
    quote="Consider a semi-infinite one-dimensional block of ice initially at melting temperature u=0 for "
    "x ∈ [0;+∞). The most well-known form of Stefan problem involves melting via an imposed constant temperature "
    "at the left hand boundary, leaving a region [0;s(t)] occupied by water. … The Stefan condition: "
    "β d/dt s(t) = −∂/∂x u(s(t),t) where β is the Stefan number, the ratio of latent to specific sensible heat "
    "(where specific indicates it is divided by the mass). … The Neumann solution, obtained by using self-similar "
    "variables, indicates that the position of the boundary is given by s(t) = 2λ√(αt) where α is diffusivity, "
    "and λ satisfies the transcendental equation βλ = (1/√π)·e^(−λ²)/erf(λ).",
)
_TOOLBOX = Source(
    cite="The Engineering ToolBox, “Ice - Thermal Properties”, the table, its row at 0 °C",
    url="https://www.engineeringtoolbox.com/ice-thermal-properties-d_576.html",
    quote="Temperature - t - (oC) Density - ρ - (kg/m3) Thermal Conductivity - k - (W/mK) Specific Heat - cp - "
    "(kJ/kgK) … 0 916.2 2.22 2.050",
)
_FUSION = Source(
    cite="Wikipedia, “Enthalpy of fusion”, introduction",
    url="https://en.wikipedia.org/wiki/Enthalpy_of_fusion",
    quote="For example, when melting 1 kg of ice (at 0 °C under a wide range of pressures), 333.55 kJ of energy is "
    "absorbed with no temperature change.",
)
_CRREL = Source(
    cite="U.S. Army Engineer Research and Development Center, “Method to Estimate River Ice Thickness Based on "
    "Meteorological Data”, ERDC/CRREL Technical Note 04-3 (June 2004), pp. 2–3, equations 1 and 2 and table 1; "
    "the copy the University of North Texas's archive of federal websites kept on 9 January 2009",
    url="https://webarchive.library.unt.edu/eot2008/20090109023326/"
    "http://www.crrel.usace.army.mil/techpub/CRREL_Reports/reports/TN04-3.pdf",
    quote="FDD = (32–Ta) (1) where Ta is the average daily air temperature in degrees Fahrenheit. … Ice thickness "
    "in inches is then estimated using the modified Stefan equation presented in USACE (2002): ti = C (AFDD)^0.5 "
    "(2) where C is a coefficient, usually ranging between 0.3 and 0.6 and AFDD is in °F days (Table 1). Table 1. "
    "Coefficient for use in modified Stefan equation with ice thickness in inches, AFDD in °F days (from USACE "
    "2002). Condition Typical value of C Windy lake with no snow 0.8 Average lake with snow 0.5 to 0.7 … Using "
    "equation 2 with a coefficient of 0.6, we would predict that 300 AFDD would produce a 10-inch-thick sheet ice "
    "cover. Snow cover on top of the ice can insulate it, decreasing heat transfer and effectively lowering the "
    "coefficient used in equation 2.",
)
#: Ice at 0 °C, typed in from Engineering ToolBox's table: kg/m³, W/(m·K),
#: J/(kg·K); the heat of fusion from Wikipedia, J/kg.
_RHO, _K, _C = 916.2, 2.22, 2050.0
_L = 333550.0
#: The review's pure ice: Yen's conductivity at 273.15 K, its density and
#: latent heat (3.88 W·d/kg, printed "W d−1 kg−1").
_REVIEW_ICE = engine.Ice(
    conductivity_w_m_k=9.828 * math.exp(-0.0057 * 273.15),
    density_kg_m3=917.0,
    fusion_j_kg=3.88 * 86400,
)
_REVIEW_MM = 34.12
#: The page's frost: a week at −10 °C; the air's heat transfer at the middle
#: of the review's range and at its low end; the page's snow, 5 cm of 300 kg/m³.
_AIR_C, _DAYS = -10.0, 7.0
_WIND, _LOW = 17.5, 10.0
_SNOW_M, _SNOW_MG_M3 = 0.05, 0.3
#: The rule's windy lake, in/(°F·day)^½; an inch in cm.
_WINDY_C, _INCH_CM = 0.8, 2.54

_DAY_S = 86400.0
_THETA = (0.0 - _AIR_C) * _DAYS * _DAY_S


def _stefan_m(cover_m: float) -> float:
    """The review's equations 12 and 21: ``√(cover² + 2kθ/(ρL)) − cover``,
    ``cover`` the ice the air (and the snow) are worth, m."""
    return math.sqrt(cover_m**2 + 2 * _K * _THETA / (_RHO * _L)) - cover_m


def _lambda() -> float:
    """Wikipedia's ``βλ = e^(−λ²)/(√π·erf λ)``, ``β = L/(c·ΔT)``: the left
    side grows with ``λ``, the right falls, so their difference is halved
    to naught between 10⁻⁹ and 1."""
    beta = _L / (_C * (0.0 - _AIR_C))
    low, high = 1e-9, 1.0
    for _ in range(80):
        mid = (low + high) / 2
        if beta * mid - math.exp(-(mid**2)) / (math.sqrt(math.pi) * math.erf(mid)) < 0:
            low = mid
        else:
            high = mid
    return (low + high) / 2


def _neumann_cm() -> float:
    """``s(t) = 2λ√(αt)``, ``α = k/(ρc)``, after the week, cm."""
    return 100 * 2 * _lambda() * math.sqrt(_K / (_RHO * _C) * _DAYS * _DAY_S)


def _windy_cm() -> float:
    """Equations 1 and 2 in the note's units: −10 °C is 14 °F, 18 °F·days a
    day; ``C·√AFDD`` inches, in cm."""
    fahrenheit = _AIR_C * 1.8 + 32
    afdd = (32 - fahrenheit) * _DAYS
    return _WINDY_C * math.sqrt(afdd) * _INCH_CM


def _snow_cover_m() -> float:
    """``k_i·h_e``, ``h_e = H_S/k_s + 1/h_sa``, ``k_s = 2.22362·ρ_s^1.885``."""
    return _K * (_SNOW_M / (2.22362 * _SNOW_MG_M3**1.885) + 1 / _WIND)


def _lake(**more: float) -> engine.Lake:
    return engine.Lake(air_c=_AIR_C, days=_DAYS, wind_w_m2_k=_WIND, **more)


def _setting(**more: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: a week's frost at −10 °C without
    snow, the wind at the middle of its range, the clock at the week's end,
    and what the case adds."""
    return {"air_c": _AIR_C, "days": _DAYS, "snow_m": 0.0, "wind_w_m2_k": _WIND, "time_d": _DAYS, **more}


CASES: tuple[Case, ...] = (
    Case(
        key="stefan",
        unit="mm/√(°C·d)",
        expected=lambda: _REVIEW_MM,
        measured=lambda: engine.stefan_coefficient(_REVIEW_ICE) * 1000 * math.sqrt(_DAY_S),
        # The review prints 34.12: half a unit of its last digit allowed.
        tolerance=1.5e-4,
        sources=(_STEFAN,),
        setting=_setting(),
    ),
    Case(
        key="neumann",
        unit="cm",
        expected=_neumann_cm,
        measured=lambda: 100 * engine.neumann_m(_AIR_C, _DAYS * _DAY_S),
        # The engine sums erf's series; the hand takes the library's erf.
        tolerance=1e-9,
        sources=(_NEUMANN, _TOOLBOX, _FUSION),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="windy",
        unit="cm",
        expected=_windy_cm,
        measured=lambda: 100 * engine.rule_m(_lake(), _DAYS * _DAY_S),
        tolerance=1e-12,
        sources=(_CRREL,),
        setting=_setting(),
    ),
    Case(
        key="air",
        unit="cm",
        expected=lambda: 100 * _stefan_m(_K / _LOW),
        measured=lambda: 100 * engine.thickness_m(engine.Lake(air_c=_AIR_C, wind_w_m2_k=_LOW), _DAYS * _DAY_S),
        tolerance=1e-12,
        sources=(_AIR, _TOOLBOX, _FUSION),
        setting=_setting(wind_w_m2_k=_LOW),
    ),
    Case(
        key="snow",
        unit="cm",
        expected=lambda: 100 * _stefan_m(_snow_cover_m()),
        measured=lambda: 100 * engine.thickness_m(_lake(snow_m=_SNOW_M), _DAYS * _DAY_S),
        tolerance=1e-12,
        sources=(_SNOW, _AIR, _TOOLBOX, _FUSION),
        setting=_setting(snow_m=_SNOW_M),
    ),
)
