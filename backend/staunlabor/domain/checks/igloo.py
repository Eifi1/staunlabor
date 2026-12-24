"""The snow house, checked: what packed snow conducts, by Sturm's fit, and what the fit makes of solid ice, against
the 2.2 its authors compare it with; what a snow house loses at Resolute, by the heat
the plates there measured, times its wall; and, derived by
hand from the sources' values, how much two people alone warm the room, how warm a melting wall lets it get, and the
thickest wall that stays frozen.

What is measured is the engine's :func:`figures`. The thickness that holds is a closed form here, a search there.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import igloo_warmth as engine

_STURM = Source(
    cite="M. Sturm, J. Holmgren, M. König, K. Morris, The thermal conductivity of seasonal snow, "
    "Journal of Glaciology 43 (1997) 26–41, abstract and Analysis",
    url="https://doi.org/10.1017/S0022143000002781",
    quote="A quadratic equation, keff = 0.138 − 1.01ρ + 3.233ρ² {0.156 ≤ ρ ≤ 0.6} … where ρ is in g cm−3, and keff is "
    "in W m−1 K−1, can be fit to the new data … When Equation (4) is extrapolated to the density of ice "
    "(0.917 g cm−3) is has the attractive property of closely predicting the correct value (≈2.2 W m−1 K−1)",
)
_KERSHAW = Source(
    cite="G. P. Kershaw, P. A. Scott, H. E. Welch, The Shelter Characteristics of Traditional-Styled Inuit Snow "
    "Houses, Arctic 49 (1996) 328–338, tables 2 and 3, Discussion",
    url="https://doi.org/10.14430/arctic1208",
    quote="Regression of heat flux against temperature differential gives 2.24 W·m-2·C˚. … Small iglu … max. diameter "
    "(m) 3.05 … wall area (m2) 13.41 … Snow density (kg·m-3) 416.4 … The snow blocks averaged 14.7 cm thick … "
    "An active Inuk requires approximately 12.56 kJ·d-1 (3000 Kcal per day)",
)
_SURFACES = Source(
    cite="Wikipedia, “Thermal transmittance” (table of a brick wall's layers, read 2026-12-24)",
    url="https://en.wikipedia.org/wiki/Thermal_transmittance",
    quote="Outside surface … 0.04 K⋅m2/W … Inside surface … 0.13 K⋅m2/W",
)


def _setting(**change: float) -> dict[str, float | str]:
    page = {"outside_c": -40.0, "people": 2, "lamp_w": 600.0, "wall_cm": 15.0, "density": 400.0, "floor_m": 3.0}
    return {**page, **change}


def _figures(**change: float) -> engine.IglooFigures:
    return engine.figures(engine.Setup(**_setting(**change)))  # type: ignore[arg-type]


#: By hand: two people, 2 · 12.56 MJ a day, and Sturm's fit at 0.4 g/cm³.
_PAIR_W = 2 * 12.56e6 / 86_400
_PACKED = 0.138 - 1.01 * 0.4 + 3.233 * 0.4**2
#: The inner side of a half ball 3 m across, m².
_INNER_M2 = 2 * math.pi * 1.5**2


def _pair_warms_k() -> float:
    snow = (1 / 1.5 - 1 / 1.65) / (2 * math.pi * _PACKED)
    return _PAIR_W * (snow + 0.13 / _INNER_M2 + 0.04 / (2 * math.pi * 1.65**2))


def _holding_cm() -> float:
    """``(1/r − u)/(2πk) + 0.04·u²/(2π) = 40/Q`` solved for ``u``, one over the outer radius."""
    rest = 1 / (1.5 * _PACKED) - 2 * math.pi * 40.0 / (_PAIR_W + 600.0)
    u = (1 / _PACKED - math.sqrt(1 / _PACKED**2 - 4 * 0.04 * rest)) / (2 * 0.04)
    return 100 * (1 / u - 1.5)


CASES: tuple[Case, ...] = (
    Case(
        key="snow",
        unit="W/(m·K)",
        expected=lambda: _PACKED,
        measured=lambda: _figures().conductivity,
        tolerance=1e-9,
        sources=(_STURM,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="ice",
        unit="W/(m·K)",
        expected=lambda: 2.2,
        measured=lambda: _figures(density=917.0).conductivity,
        # The fit was made for snow; carried on to ice it gives 1.93.
        tolerance=0.13,
        sources=(_STURM,),
        setting=_setting(density=917.0),
    ),
    Case(
        key="resolute",
        unit="W/K",
        # 2.24 W through each of 13.41 m² = 30.0 W/K.
        expected=lambda: 2.24 * 13.41,
        measured=lambda: _figures(outside_c=-30.0, wall_cm=14.7, density=416.4, floor_m=3.05).loss_w_k,
        # A measured house against a dry, tight, even wall; the snow's conductivity alone scatters by a third.
        tolerance=0.25,
        sources=(_KERSHAW,),
        derived=True,
        setting=_setting(outside_c=-30.0, wall_cm=14.7, density=416.4, floor_m=3.05),
    ),
    Case(
        key="alone",
        unit="K",
        expected=_pair_warms_k,
        measured=lambda: _figures(lamp_w=0.0).air_c + 40.0,
        tolerance=1e-9,
        sources=(_STURM, _KERSHAW, _SURFACES),
        derived=True,
        setting=_setting(lamp_w=0.0),
    ),
    Case(
        key="most",
        unit="°C",
        expected=lambda: 0.13 * (_PAIR_W + 1500.0) / _INNER_M2,
        measured=lambda: _figures(lamp_w=1500.0, wall_cm=40.0).air_c,
        tolerance=1e-9,
        sources=(_SURFACES, _KERSHAW),
        derived=True,
        setting=_setting(lamp_w=1500.0, wall_cm=40.0),
    ),
    Case(
        key="holds",
        unit="cm",
        expected=_holding_cm,
        measured=lambda: _figures(wall_cm=30.0).holds_cm or 0.0,
        tolerance=1e-9,
        sources=(_STURM, _KERSHAW, _SURFACES),
        derived=True,
        setting=_setting(wall_cm=30.0),
    ),
)
