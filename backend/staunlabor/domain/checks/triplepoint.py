"""Water that boils while it freezes, checked: the pressure at the triple point as the liquid's own curve gives it, against the measured
value; where water at 20 °C begins to boil, against a steam table; the ice's own pressure at −20 °C, against Sonntag's formula; the vapour
the pump takes at the triple point, against the steam table's density; how much ice is left where the room lets no heat in (derived); and
the heat from the room at which it no longer freezes (derived).

The engine's curves are IAPWS's, read in its own releases (R14-08(2011), and SR1-86(1992) from the scan). The balances of heat are stated
by no source read; they are derived, and say so.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import triple_point as engine

_URL_DATA = "https://en.wikipedia.org/wiki/Water_(data_page)"

_TRIPLE = Source(
    cite="Wikipedia, “Water (data page)”, §Saturated vapor pressure, At triple point",
    url=_URL_DATA,
    quote="The internationally accepted value according to measurements of Guildner, Johnson and Jones (1976) amounts to: "
    "Pw(ttp = 0.01 °C) = 611.657 Pa ± 0.010 Pa at (1 − α) = 99%",
)
_RELEASE = Source(
    cite="IAPWS R14-08(2011), “Revised Release on the Pressure along the Melting and Sublimation Curves of Ordinary Water Substance”, §4",
    url="https://iapws.org/technical-guidance/release/MeltSub",
    quote="where π = psubl/p* and θ = T/T* with T* = Tt = 273.16 K and p* = pt = 611.657 Pa; Tt and pt are the values of the “normal” "
    "triple point (S–L–G).",
)
_TABLE = Source(
    cite="Wikipedia, “Water (data page)”, §Water/steam equilibrium properties, Steam table (Lange's Handbook of Chemistry, 15th ed.)",
    url=_URL_DATA,
    quote="Temperature (°C) | Pressure (kPa) | H of liquid (J/g) | ΔvapH (J/g) | Wvap (J/g) | ρ of vapor (kg/m³) … "
    "0 | 0.612 | 0.00 | 2496.5 | 126.0 | 0.004855 … 20 | 2.336 | 83.8 | 2450.9 | 135.1 | 0.01728",
)
_OVER_ICE = Source(
    cite="Wikipedia, “Water (data page)”, §Saturated vapor pressure, Formulas, Over ice",
    url=_URL_DATA,
    quote="loge(Pi) = −5504.4088 T−1 − 3.5704628 − 1.7337458×10−2 T + 6.5204209×10−6 T2 + 6.1295027 loge(T) For temperature range: "
    "173.15 K to 273.15 K",
)
_VAPOUR_HEAT = Source(
    cite="Wikipedia, “Latent heat”, §Specific latent heat for condensation of water in clouds (Rogers and Yau 1989)",
    url="https://en.wikipedia.org/wiki/Latent_heat",
    quote="The specific latent heat of condensation of water in the temperature range from −25 °C to 40 °C is approximated by the following "
    "empirical cubic function: Lwater(T) ≈ (2500.8 − 2.36 T + 0.0016 T2 − 0.00006 T3) J/g",
)
_MELTING_HEAT = Source(
    cite="Wikipedia, “Properties of water”, §Heat capacity and heats of vaporization and fusion",
    url="https://en.wikipedia.org/wiki/Properties_of_water",
    quote="The specific enthalpy of fusion (more commonly known as latent heat) of water is 333.55 kJ/kg at 0 °C",
)
_PUMP = Source(
    cite="Wikipedia, “Vacuum pump”, §Performance measures",
    url="https://en.wikipedia.org/wiki/Vacuum_pump",
    quote="Pumping speed refers to the volume flow rate of a pump at its inlet, often measured in volume per unit of time.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_L = 2500.8
_F = 333.55
#: The liquid's heat from 0 to 20 °C, 83.8 J/g, over 20 degrees; the vapour's heat capacity from the same page's property table.
_C = 83.8 / 20
_C_VAPOUR = 1.87


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's start, what the case changes, and how long the pump has run."""
    out: dict[str, float | str] = {"water_g": 10.0, "celsius": 20.0, "leak_w_k": 0.2, "seconds": 0.0}
    out.update(values)
    return out


def _until(stage: engine.Stage, setup: engine.Setup) -> engine.Figures:
    """The page's figures at the first moment of ``stage``."""
    run = engine.begin(setup)
    while engine.figures(run, setup).stage != stage:
        run = engine.advance(run, setup, 1)
    return engine.figures(run, setup)


def _cold_ice() -> engine.Figures:
    """Ten grams of ice at −20 °C, the air gone."""
    heat = 10 * (engine.ICE_J_G_K * (253.15 - 273.16) - engine.MELTS_J_G)
    return engine.figures(engine.Run(0.0, 10.0, heat, 0.0), engine.Setup())


def _left() -> float:
    """First the cooling, ``m·dh = (L + (c_v − c)·h/c)·dm`` with ``h = c·19.99``, then the freezing, ``L·dm = F·(m − dm)``."""
    slope, warm = _C_VAPOUR / _C - 1, _C * 19.99
    return (_L / (_L + slope * warm)) ** (1 / slope) * _L / (_L + _F)


CASES: tuple[Case, ...] = (
    Case(
        key="triple",
        unit="mbar",
        expected=lambda: 6.11657,
        measured=lambda: _until("three", engine.Setup()).pressure_mbar,
        # The measurement's own uncertainty, 0.010 Pa in 611.657.
        tolerance=1.7e-5,
        sources=(_TRIPLE, _RELEASE),
        setting=_setting(seconds=200),
    ),
    Case(
        key="boils",
        unit="mbar",
        expected=lambda: 23.36,
        measured=lambda: _until("liquid", engine.Setup()).pressure_mbar,
        # The older table lies 0.14 % below IAPWS's curve.
        tolerance=2e-3,
        sources=(_TABLE,),
        setting=_setting(seconds=19),
    ),
    Case(
        key="ice",
        unit="mbar",
        # exp(−5504.4088/253.15 − 3.5704628 − 0.017337458·253.15 + 6.5204209e-6·253.15² + 6.1295027·ln 253.15) = 103.1 Pa.
        expected=lambda: (
            math.exp(
                -5504.4088 / 253.15
                - 3.5704628
                - 1.7337458e-2 * 253.15
                + 6.5204209e-6 * 253.15**2
                + 6.1295027 * math.log(253.15)
            )
            / 100
        ),
        measured=lambda: _cold_ice().pressure_mbar,
        # Two fits to different measurements.
        tolerance=2e-3,
        sources=(_OVER_ICE,),
        setting=_setting(leak_w_k=0, seconds=356),
    ),
    Case(
        key="vapour",
        unit="mg/s",
        # A litre a second, 4.855 g to the cubic metre.
        expected=lambda: 4.855,
        measured=lambda: _until("three", engine.Setup()).vapour_mg_s,
        # The table's vapour at 0 °C, ours an ideal gas at 0.01 °C: 0.07 % apart.
        tolerance=1e-3,
        sources=(_TABLE, _PUMP),
        setting=_setting(seconds=200),
    ),
    Case(
        key="left",
        unit="",
        expected=_left,
        measured=lambda: _until("ice", engine.Setup(leak_w_k=0)).ice,
        # The run is read at the first step after the last water froze: up to 0.25 s late, 1 mg of 10 g.
        tolerance=1.2e-4,
        sources=(_VAPOUR_HEAT, _MELTING_HEAT, _TABLE),
        derived=True,
        setting=_setting(leak_w_k=0, seconds=292),
    ),
    Case(
        key="limit",
        unit="W/K",
        # 611.657 Pa · 18.01528 g/mol / (8.314462618 · 273.16 K) = 4.8517 g/m³; times 2500.8 J/g and 1 L/s: 12.133 W; over 19.99 K.
        expected=lambda: 611.657 * 18.01528 / (8.314462618 * 273.16) / 1000 * _L / 19.99,
        measured=lambda: _until("three", engine.Setup()).pump_w / 19.99,
        # The same balance by another hand; the two curves meet to 1e-10.
        tolerance=1e-6,
        sources=(_VAPOUR_HEAT, _TRIPLE, _PUMP),
        derived=True,
        setting=_setting(leak_w_k=0.65, seconds=1200),
    ),
)
