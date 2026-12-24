"""Nothing keeps warm, checked: the radiation between two silvered and between two bare walls, by the formula of
Wikipedia's "Multi-layer insulation"; the thin air's conductivity against the list worked out by Lasance's
approximation, the engine's own formula, so that this case checks its use and not the air; the least temperature a maker promises after six hours, on which the neck's one number was fitted;
and with that number, unchanged, a cold filling after six hours and a hot one after a day (both derived).

Read on 2026-12-24: Wikipedia's "Vacuum flask", "Multi-layer insulation", "Low emissivity", "Emissivity", "List of thermal
conductivities", "Heat transfer coefficient", "Isolierkanne" and "Dewargefäß" (German); Lasance's note; the maker's page
of one steel bottle (Japanese); Dewar's lecture of 20 January 1893. Not read: the ASHRAE handbook and the books those pages
cite.

The expected values are the sources' formulas worked by hand; none is the engine's, but the outer wall's temperature in
the two radiation cases, which is the page's and is written out here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import vacuum_flask as engine

_PLATES = Source(
    cite="Wikipedia, “Multi-layer insulation”, §Function and design",
    url="https://en.wikipedia.org/wiki/Multi-layer_insulation",
    quote="Theoretically, the heat transfer coefficient between two layers with emissivities ϵ1 and ϵ2, at absolute "
    "temperatures T1 and T2 under vacuum, is U = σ(T1² + T2²)(T1 + T2) · 1/(1/ϵ1 + 1/ϵ2 − 1), where σ = 5.67×10−8 Wm−2K−4 "
    "is the Stefan-Boltzmann constant.",
)
_EMISSIVITY = Source(
    cite="Wikipedia, “Low emissivity”, table of thermal emissivities (after the 2009 ASHRAE Handbook)",
    url="https://en.wikipedia.org/wiki/Low_emissivity",
    quote="Silver, polished 0.02 … Glass, smooth (uncoated) 0.91",
)
_LASANCE = Source(
    cite="C. J. M. Lasance, “The Thermal Conductivity of Air at Reduced Pressures and Length Scales”, Electronics "
    "Cooling, November 2002",
    url="https://www.electronics-cooling.com/2002/11/the-thermal-conductivity-of-air-at-reduced-pressures-and-length-scales/",
    quote="Ke/K0 = 1/(1+C/PP) (1) in which: Ke/K0 thermal conductivity ratio, C constant equal to 7.6*10-5 [mK/N], PP "
    "pressure parameter, P*d/T [N/mK]",
)
_THIN_AIR = Source(
    cite="Wikipedia, “List of thermal conductivities”, air, microstructure (plates one millimetre apart, 299.9 K)",
    url="https://en.wikipedia.org/wiki/List_of_thermal_conductivities",
    quote="d=1 millimeter … Standard Atmospheric Pressure … 0.0260 … 0.0001 atmospheres … 0.00800",
)
_PROMISE = Source(
    cite="Thermos K.K., product page of the bottle FFX-902 (0.9 l), in Japanese",
    url="https://www.thermos.jp/product/detail/ffx-902.html",
    quote="保温効力（6時間） 80℃以上 … 保温効力とは、室温20℃±2℃において製品に熱湯を中せん下端まで満たし、湯温が95℃±1℃のときから"
    "中せんとコップを付けて縦置きにした状態で6時間放置した場合におけるその湯の温度です。",
)
_PROMISE_COLD = Source(
    cite="Thermos K.K., product page of the bottle FFX-902 (0.9 l), in Japanese",
    url="https://www.thermos.jp/product/detail/ffx-902.html",
    quote="保冷効力（6時間） 9℃以下 … 水温が4℃±1℃のときから中せんとコップを付けて縦置きにした状態で6時間放置した場合におけるその水の温度です。",
)

_SIGMA = 5.67e-8
#: Side and floor of a glass of 4 cm radius that holds 0.9 l, m²: 2 · 0.0009/0.04 + π · 0.04².
_AREA = 2 * 0.0009 / 0.04 + math.pi * 0.04**2
#: 0.9 kg of water, J/K.
_HEAT = 0.9 * 4184.0
_HOT_K, _ROOM_K, _COLD_K = 368.15, 293.15, 277.15


def _setting(**values: float | str) -> dict[str, float | str]:
    """The page's start: 95 °C in a room of 20 °C, the gap empty and silvered, 35 mW/K past it."""
    out: dict[str, float | str] = {
        "drink_c": 95.0,
        "room_c": 20.0,
        "pressure_pa": 0.001,
        "silvered": "yes",
        "neck_w_k": 0.035,
    }
    out.update(values)
    return out


def _radiated(emissivity: float, wall_k: float) -> float:
    """``A·σ·(T₁⁴ − T₂⁴)/(2/ε − 1)``."""
    return _AREA * _SIGMA * (_HOT_K**4 - wall_k**4) / (2 / emissivity - 1)


def _by_one_rate(start_k: float, hours: float) -> float:
    """One rate for the whole time, as Newton has it: neck and stopper plus the silver's ``4·σ·T³/(2/ε − 1)`` a kelvin, T
    the mean of the room and the drink about half way through (68 °C over the day, 5.5 °C over six hours)."""
    half_way = {(_HOT_K, 24.0): 341.15, (_COLD_K, 6.0): 278.65}[(start_k, hours)]
    mean = (half_way + _ROOM_K) / 2
    per_k = 0.035 + _AREA * 4 * _SIGMA * mean**3 / (2 / 0.02 - 1)
    return _ROOM_K + (start_k - _ROOM_K) * math.exp(-hours * 3600 * per_k / _HEAT) - 273.15


CASES: tuple[Case, ...] = (
    Case(
        key="silver",
        unit="W",
        # The outer wall stands at 20.6 °C: 0.0500 · 5.67e-8 · (368.15⁴ − 293.78⁴)/99 = 0.313 W.
        expected=lambda: _radiated(0.02, 293.784),
        measured=lambda: engine.losses(engine.Flask(), 95.0).radiation_w,
        # σ is rounded to three digits here and the wall's temperature to a thousandth.
        tolerance=1e-4,
        sources=(_PLATES, _EMISSIVITY),
        setting=_setting(),
    ),
    Case(
        key="glass",
        unit="W",
        # The outer wall warms to 53.2 °C: 0.0500 · 5.67e-8 · (368.15⁴ − 326.39⁴)/1.198 = 16.6 W.
        expected=lambda: _radiated(0.91, 326.391),
        measured=lambda: engine.losses(engine.Flask(silvered=False), 95.0).radiation_w,
        tolerance=1e-4,
        sources=(_PLATES, _EMISSIVITY),
        setting=_setting(silvered="no"),
    ),
    Case(
        key="thin",
        unit="%",
        # Plates 1 mm apart at 10.13 Pa and 5 mm apart at 2.03 Pa have the same p·d: 0.00800/0.0260.
        expected=lambda: 100 * 0.00800 / 0.0260,
        measured=lambda: 100 * engine.gas_w_m2_k(101_325 * 1e-4 / 5) * engine.GAP_M / engine.AIR_W_M_K,
        # The list gives three digits.
        tolerance=0.005,
        sources=(_LASANCE, _THIN_AIR),
        setting=_setting(pressure_pa=2.0265),
    ),
    Case(
        key="promise",
        unit="°C",
        expected=lambda: 80.0,
        measured=lambda: engine.figures(engine.Flask()).six_c,
        # Fitted, with the neck rounded to 35 mW/K: 79.9 °C.
        tolerance=0.005,
        sources=(_PROMISE,),
        setting=_setting(),
    ),
    Case(
        key="cold",
        unit="°C",
        # 20 − 16 · e^(−21600 · 0.0377/3766) = 7.1 °C.
        expected=lambda: _by_one_rate(_COLD_K, 6.0),
        measured=lambda: engine.figures(engine.Flask(drink_c=4.0)).six_c,
        # By one mean rate where the page steps every five minutes.
        tolerance=0.01,
        sources=(_PROMISE_COLD, _PLATES),
        derived=True,
        setting=_setting(drink_c=4.0),
    ),
    Case(
        key="day",
        unit="°C",
        # 20 + 75 · e^(−86400 · 0.0387/3766) = 50.9 °C.
        expected=lambda: _by_one_rate(_HOT_K, 24.0),
        measured=lambda: engine.figures(engine.Flask()).day_c,
        tolerance=0.01,
        sources=(_PROMISE, _PLATES),
        derived=True,
        setting=_setting(),
    ),
)
