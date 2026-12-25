"""Why a lake freezes from the top, checked: how light water is at 0 °C against Wikipedia's value; the days to the
four-degree peak, and to 0 °C for water without it, by Newton's law of cooling with Leppäranta's heat loss (in
Olsthoorn, arXiv 2208.09471); and, derived from the same sources, the first ice over a stirred layer, the floating
ice on day 100 (the ice growth review's equation 12) and the day a lake is solid whose ice sinks.

The page draws the browser port (``simulate/lakefreeze.ts``), held to this engine by ``simulate/cases``; what is
measured here is the engine's :func:`figures`. The expected values are worked out from the sources' formulas, never
from the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import freezing_lake as engine

_PROPERTIES = "https://en.wikipedia.org/wiki/Properties_of_water"
_DENSITY = Source(
    cite="Wikipedia, “Properties of water”, the box, density at 1 atm (after Tanaka and others 2001)",
    url=_PROPERTIES,
    quote="0.99984283(84) g/mL at 0 °C … 0.99997495(84) g/mL at 3.983035(670) °C (temperature of maximum density, "
    "often 4 °C)",
)
_MIXING = Source(
    cite="Wikipedia, “Properties of water”, §Density of water and ice",
    url=_PROPERTIES,
    quote="if water were most dense at the freezing point, then in winter the cooling at the surface would lead to "
    "convective mixing. Once 0 °C is reached, the water body would freeze from the bottom up, and all life in it would "
    "be killed. … As it is, the inversion of the density curve leads to a stable layering for surface temperatures below "
    "4 °C, and with the layer of ice that floats on top insulating the water below",
)
_HEAT = Source(
    cite="Wikipedia, “Properties of water”, §Heat capacity and heats of vaporization and fusion",
    url=_PROPERTIES,
    quote="Water has a very high specific heat capacity of 4184 J/(kg·K) at 20 °C",
)
_NEWTON = Source(
    cite="Wikipedia, “Newton's law of cooling”, §Application of Newton's law of transient cooling (written out from "
    "the markup)",
    url="https://en.wikipedia.org/wiki/Newton%27s_law_of_cooling",
    quote="where the time constant of the system is τ = C/(hA). … T(t) = T_env + (T(0) − T_env) e^(−t/τ).",
)
_LOSS = Source(
    cite="J. Olsthoorn, “Accounting for surface temperature variations in Rayleigh-Bénard convection”, "
    "arXiv:2208.09471v2, the conclusions (his [13] is Leppäranta's “Freezing of Lakes and the Evolution of their Ice "
    "Cover”)",
    url="https://arxiv.org/pdf/2208.09471",
    quote="Leppäranta [13] provides an estimate for γ ≈ 20 [W m−2 K−1] for lakes in Southern Finland.",
)
_LAYER = Source(
    cite="Wikipedia, “Dimictic lake”, §Winter inverse stratification",
    url="https://en.wikipedia.org/wiki/Dimictic_lake",
    quote="If there is relatively little wind, or the lake is deep, only a thin layer of buoyant cold water forms "
    "above denser 4°C waters and the lake will be “cryostratified” once ice forms. If the lake experiences strong "
    "winds or is shallow, then the whole water column can cool to near 0°C before ice forms, these colder lakes are "
    "termed “cryomictic”.",
)
_ICE = Source(
    cite="V. Zhaka, R. Bridges, K. Riska and A. Cwirzen, “A review of level ice and brash ice growth models”, Journal "
    "of Glaciology 68(270), 685–704 (2022), §2.2, equations 11 and 12 (the formulas written out)",
    url="https://doi.org/10.1017/jog.2021.126",
    quote="The value of the air convective heat transfer coefficient hia varies between 10 and 25 W m−2 °C−1 and is "
    "usually assumed to depend on the wind speed (Ashton, 1986, 1989). … HI = √((ki/hia)² + (2ki/(ρi Li)) θ) − "
    "ki/hia. (12)",
)
_FUSION = Source(
    cite="Wikipedia, “Enthalpy of fusion”, introduction",
    url="https://en.wikipedia.org/wiki/Enthalpy_of_fusion",
    quote="For example, when melting 1 kg of ice (at 0 °C under a wide range of pressures), 333.55 kJ of energy is "
    "absorbed with no temperature change.",
)

#: The page's lake: air −10 °C, 5 m deep, a metre stirred, 10 °C at the start.
_FROST, _DEPTH, _STIR, _START, _PEAK = 10.0, 5.0, 1.0, 10.0, 3.983035
_HEAT_M3, _LOSS_W, _DAY = 1000.0 * 4184.0, 20.0, 86400.0
#: Ice at 0 °C (Engineering ToolBox, as the page ``ice`` has it), and its heat of fusion.
_K_ICE, _RHO_ICE, _FUSION_J = 2.22, 916.2, 333550.0


def _days(deep_m: float, start_c: float, end_c: float) -> float:
    return _HEAT_M3 * deep_m / _LOSS_W / _DAY * math.log((start_c + _FROST) / (end_c + _FROST))


def _first_ice() -> float:
    return _days(_DEPTH, _START, _PEAK) + _days(_STIR, _PEAK, 0.0)


def _floating() -> float:
    air = _K_ICE / _LOSS_W
    theta = _FROST * (100.0 - _first_ice()) * _DAY
    return math.sqrt(air**2 + 2 * _K_ICE / (_RHO_ICE * _FUSION_J) * theta) - air


def _solid() -> float:
    lost_a_day = _LOSS_W * _FROST * _DAY
    chilled = _HEAT_M3 * (_DEPTH - _STIR) * _PEAK / lost_a_day
    return _first_ice() + chilled + 1000.0 * _FUSION_J * _DEPTH / lost_a_day


def _page(world: engine.World, days: float) -> engine.LakeFigures:
    return engine.figures(engine.Lake(world=world), days)


def _or_nan(value: float | None) -> float:
    return math.nan if value is None else value


def _setting(world: str, days: float) -> dict[str, float | str]:
    return {"air_c": -_FROST, "depth_m": _DEPTH, "stir_m": _STIR, "world": world, "days": days}


CASES: tuple[Case, ...] = (
    Case(
        key="light",
        unit="kg/m³",
        expected=lambda: 999.84283,
        # The water just under the ice on the page's lake.
        measured=lambda: engine.density_kg_m3(_page("real", 30.0).top_c),
        # The box prints eight digits: half of the last is 5e-6 kg/m³, a share of 5e-9.
        tolerance=5e-9,
        sources=(_DENSITY,),
        setting=_setting("real", 30.0),
    ),
    Case(
        key="peak",
        unit="d",
        # 12.106 d · ln(20/13.983) = 4.333 d.
        expected=lambda: _days(_DEPTH, _START, _PEAK),
        measured=lambda: _or_nan(_page("real", 4.3).peak_d),
        tolerance=1e-9,
        sources=(_NEWTON, _LOSS, _HEAT, _DENSITY),
        setting=_setting("real", 4.3),
    ),
    Case(
        key="plain",
        unit="d",
        # 12.106 d · ln(20/10) = 8.392 d.
        expected=lambda: _days(_DEPTH, _START, 0.0),
        measured=lambda: _page("plain", 8.0).first_ice_d,
        tolerance=1e-9,
        sources=(_MIXING, _NEWTON, _LOSS, _HEAT),
        setting=_setting("plain", 8.0),
    ),
    Case(
        key="first",
        unit="d",
        # 4.333 d + 2.421 d · ln(13.983/10) = 5.145 d.
        expected=_first_ice,
        measured=lambda: _page("real", 5.2).first_ice_d,
        tolerance=1e-9,
        sources=(_LAYER, _NEWTON, _LOSS),
        derived=True,
        setting=_setting("real", 5.2),
    ),
    Case(
        key="floating",
        unit="m",
        # √(0.111² + 1.4529e-8 · 10 · 94.86 · 86400) − 0.111 = 0.986 m.
        expected=_floating,
        measured=lambda: _page("real", 100.0).ice_m,
        tolerance=1e-9,
        sources=(_ICE, _FUSION, _LOSS),
        derived=True,
        setting=_setting("real", 100.0),
    ),
    Case(
        key="solid",
        unit="d",
        # 5.145 + 3.858 + 96.513 = 105.5 d.
        expected=_solid,
        measured=lambda: _or_nan(_page("sinks", 106.0).solid_d),
        tolerance=1e-9,
        sources=(_FUSION, _HEAT, _LOSS),
        derived=True,
        setting=_setting("sinks", 106.0),
    ),
)
