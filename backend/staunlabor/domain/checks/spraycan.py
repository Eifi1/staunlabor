"""The spray can growing cold, checked: a duster's boiling point from its data sheet, isobutane's pressure from the NIOSH pocket guide,
and butane's heat of evaporation as Jerry Adams used it for his measurements; and three times by hand (derived): the cooling of a full
can, what evaporates when liquid leaves, and how long the shut can takes to warm up by half.

Adams's own measurement, a canister under a burning stove that cooled by 4 °C, is no case: heat from the flame, which he suspects
himself, is not in the model. The page tells it, and the engine's test reckons it.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import spray_cooling as engine

_DUSTER = Source(
    cite="MG Chemicals, “Super Duster 134, 402A Technical Data Sheet” (Ver. 1.02, 2019)",
    url="https://www.farnell.com/datasheets/4135856.pdf",
    quote=("The duster contains pure 1,1,1,2-tetrafluoroethane (HFC 134a) … Boiling Point -26.2 °C [-15.2 °F]"),
)
_NIOSH = Source(
    cite="NIOSH Pocket Guide to Chemical Hazards, “Isobutane”",
    url="https://www.cdc.gov/niosh/npg/npgd0350.html",
    quote="(70°F): 3.1 atm",
)
_ADAMS = Source(
    cite="J. Adams, “Evaporative Heat Loss in Upright Canister Stoves (Part 1)”, Backpacking Light (2017)",
    url="https://backpackinglight.com/evaporative-heat-loss-in-upright-canister-stoves/",
    quote=(
        "The heat of evaporation of N-butane is 386 Joules/gram. That is, it takes 386 J to evaporate 1 g of N-butane. … "
        "The specific heat of steel is ~0.49 J/gC … the steel canister (nominally a 110 g one) weighed 85 g."
    ),
)
_NIST = Source(
    cite="NIST Chemistry WebBook, SRD 69, “Thermophysical Properties of Fluid Systems”: isobutane, saturation, 20 °C",
    url="https://webbook.nist.gov/chemistry/fluid/",
    quote=(
        "Temperature (C) 20.000 … Density (l, kg/m3) 556.86 … Enthalpy (l, kJ/kg) 246.88 … Cp (l, J/g*K) 2.3982 … "
        "Density (v, kg/m3) 7.9134 … Enthalpy (v, kJ/kg) 581.21"
    ),
)
_AIR = Source(
    cite="Wikipedia, “Heat transfer coefficient”",
    url="https://en.wikipedia.org/wiki/Heat_transfer_coefficient",
    quote="Air - h = 10 to 100 W/(m2K)",
)

_PAGE: dict[str, float | str] = {
    "gas": "isobutane",
    "tap": "vapour",
    "fill_g": 100.0,
    "flow_g_s": 1.0,
    "room_c": 20.0,
    "clock_s": 0.0,
}
_FULL = engine.Can(fill_g=250.0)
_COLD = engine.Can(gas="butane", room_c=5.0)
_STEEL = 85.0 * 0.49


def _after(can: engine.Can, s: float) -> engine.Sample:
    return engine.moment(engine.run(can), s)


CASES: tuple[Case, ...] = (
    Case(
        key="boiling",
        unit="°C",
        expected=lambda: -26.2,
        measured=lambda: engine.boiling_c("r134a"),
        # The propellant's constant, not the can: that has reached -23.4 °C in this setting, and the page's words say so.
        # The sheet gives a tenth of a degree and no pressure: 0.13 °C apart.
        tolerance=0.01,
        sources=(_DUSTER,),
        setting=_PAGE | {"gas": "r134a", "fill_g": 30.0, "clock_s": 60.0},
    ),
    Case(
        key="pressure",
        unit="bar",
        # 3.1 atm.
        expected=lambda: 3.1 * 1.01325,
        measured=lambda: _after(engine.Can(room_c=21.1), 0.0).bar,
        # Two figures in the source.
        tolerance=0.02,
        sources=(_NIOSH,),
        setting=_PAGE | {"room_c": 21.1},
    ),
    Case(
        key="latent",
        unit="J/g",
        expected=lambda: 386.0,
        measured=lambda: engine.figures(_COLD, engine.run(_COLD)).latent_j_g,
        # His figure fits 0 °C; the page's room is at 5 °C or more, where a little less is needed.
        tolerance=0.02,
        sources=(_ADAMS,),
        setting=_PAGE | {"gas": "butane", "room_c": 5.0},
    ),
    Case(
        key="cooling",
        unit="°C",
        # L·m/((M - m/2)·c + steel), with the 9.27 g the page shows after 10 s: 4.93.
        expected=lambda: (581.21 - 246.88) * 9.27 / ((250.0 - 9.27 / 2) * 2.3982 + _STEEL),
        measured=lambda: 20.0 - _after(_FULL, 10.0).t_c,
        # By hand the vapour's own share and the few joules from the air are left out.
        tolerance=0.04,
        sources=(_NIST, _ADAMS),
        derived=True,
        setting=_PAGE | {"fill_g": 250.0, "clock_s": 10.0},
    ),
    Case(
        key="liquid",
        unit="g",
        # The liquid's room is filled with vapour: m·ρ_v/(ρ_l - ρ_v), with the page's 9.99 g after 10 s.
        expected=lambda: 9.99 * 7.9134 / (556.86 - 7.9134),
        measured=lambda: _after(engine.Can(tap="liquid", fill_g=250.0), 10.0).evaporated_g,
        # By hand the can stays at 20 °C; in the model it is a little colder at the end, its vapour a little thinner.
        tolerance=0.015,
        sources=(_NIST,),
        derived=True,
        setting=_PAGE | {"tap": "liquid", "fill_g": 250.0, "clock_s": 10.0},
    ),
    Case(
        key="warming",
        unit="min",
        # ln 2·C/K, C = 209.6 g·2.3982 J/(g·K) + 41.65 J/K, K = 10 W/(m²·K)·0.04 m².
        expected=lambda: math.log(2) * (209.6 * 2.3982 + _STEEL) / (10.0 * 0.04) / 60,
        measured=lambda: engine.rewarm_min(_FULL, _after(_FULL, 60.0)) or 0.0,
        # By hand with the heat capacity at 20 °C; colder, it is some 4 % smaller.
        tolerance=0.05,
        sources=(_NIST, _AIR, _ADAMS),
        derived=True,
        setting=_PAGE | {"fill_g": 250.0, "clock_s": 60.0},
    ),
)
