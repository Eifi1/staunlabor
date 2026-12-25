"""Food done sooner under pressure, checked: where water boils in the locked pot, on Mont Blanc and in a locked pot up
there, against the steam tables' own formula for its vapour pressure (Wagner and Pruss for the IAPWS, which knows nothing
of the page's constant heat of vaporisation); how much faster the potato softens, against Kasai and Shimada's law worked
by hand (derived); their cube of 3 cm, against the 17.0 minutes they calculated and their tasters confirmed; and the
page's cube in the locked pot, against the same heat reckoned by another series and summed in small steps (derived).

Read: Wikipedia's articles named below; Kasai and Shimada 1985 and Okazaki and others 1992 in full (Japanese, open at
J-STAGE). The IAPWS release itself is a scan and was not read; its formula is quoted from Wikipedia. The row's Q10 was
dropped: the measured law gives 3.4 for 100 to 110 °C, not the often heard 2.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import pressure_cooking as engine

_URL_WATER = "https://en.wikipedia.org/wiki/Vapor_pressure_of_water"
_CITE_KASAI = (
    "M. Kasai, A. Shimada, “Prediction of Optimum Cooking Time of Potato Basing on Softening Rate”, Nippon Shokuhin "
    "Kogyo Gakkaishi 32 (1985) 360"
)
_URL_KASAI = "https://doi.org/10.3136/nskkk1962.32.360"

_COOKER = Source(
    cite="Wikipedia, “Pressure cooking”",
    url="https://en.wikipedia.org/wiki/Pressure_cooking",
    quote="For example, if the pressure reaches 1 bar or 100 kPa (15 psi) above the existing atmospheric pressure, the "
    "water will have reached a temperature of approximately 120 °C (248 °F) which cooks the food much faster.",
)
_REGULATOR = Source(
    cite="Wikipedia, “Pressure cooking”, §High altitudes",
    url="https://en.wikipedia.org/wiki/Pressure_cooking",
    quote="Since the regulators work off the pressure differential between interior and ambient pressure, the absolute "
    "pressure in the interior of a pressure cooker will always be lower at higher altitudes.",
)
_WATER = Source(
    cite="Wikipedia, “Vapor pressure of water”, §Approximation formulas (after IAPWS SR1-86, 1992)",
    url=_URL_WATER,
    quote="P = P_c exp(T_c/T (−7.85951783 τ + 1.84408259 τ^1.5 − 11.7866497 τ^3 + 22.6807411 τ^3.5 − 15.9618719 τ^4 + "
    "1.80122502 τ^7.5)) where τ = 1 − T/T_c … T_c = 647.096 K and P_c = 22064 kPa, referring to water's critical point.",
)
_CLAPEYRON = Source(
    cite="Wikipedia, “Clausius–Clapeyron relation”, §Chemistry and chemical engineering",
    url="https://en.wikipedia.org/wiki/Clausius%E2%80%93Clapeyron_relation",
    quote="ln(P1/P0) = L/R (1/T0 − 1/T1) where P0, P1 are the pressures at temperatures T0, T1 respectively and R is "
    "the ideal gas constant. For a liquid–gas transition, L is the molar latent heat (or molar enthalpy) of vaporization",
)
_HEAT = Source(
    cite="Wikipedia, “Enthalpy of vaporization”, §Selected values, table",
    url="https://en.wikipedia.org/wiki/Enthalpy_of_vaporization",
    quote="Water | 373.15 | 100 | 212 | 40.66 | 2257",
)
_MOUNTAIN = Source(
    cite="Wikipedia, “Mont Blanc”",
    url="https://en.wikipedia.org/wiki/Mont_Blanc",
    quote="Mont Blanc … is a mountain in the Alps, rising 4,805.59 metres (15,766.4 ft) above sea level",
)
_BARO = Source(
    cite="Wikipedia, “Barometric formula”, §Model equations",
    url="https://en.wikipedia.org/wiki/Barometric_formula",
    quote="P = Pb (TM,b/(TM,b + LM,b (H − Hb)))^r … LM,b = temperature gradient (K/m), e.g. -6.5 K/km at sea level … "
    "[b = 0:] 0 km, 101 325 Pa, 288.15 K, -6.5 K/km",
)
_LAW = Source(
    cite=f"{_CITE_KASAI}, abstract",
    url=_URL_KASAI,
    quote="The rate of softening followed first-order kinetics and the rate constant, k was given (80–99.5°C) by "
    "k=7.49×10^19 exp(−1.74×10^4/T) where, T: temperature (°K).",
)
_CUBES = Source(
    cite=f"{_CITE_KASAI}, table 1",
    url=_URL_KASAI,
    quote="Length of edge (cm) | Optimum cooking time calculated (min) | Sensory score … 3.0 | 17.0 | 3.1 … "
    "5: Overcooked, 4: Slightly overcooked, 3: Properly cooked, 2: Slightly undercooked, 1: Undercooked",
)
_PLACE = Source(
    cite=f"{_CITE_KASAI}, §3",
    url=_URL_KASAI,
    quote="各試料の代表点は0.51～0.60の範囲に入ったので，平均値である0.55を全試料の代表点とみなした。 … "
    "99.5℃で加熱した際の最適加熱時間（軟化率が0.9に到達する時間）",
)
_SPREAD = Source(
    cite=f"{_CITE_KASAI}, eqs. (1) and (2)",
    url=_URL_KASAI,
    quote="∂T/∂θ = a(∂²T/∂X² + ∂²T/∂Y² + ∂²T/∂Z²) … ここでT：温度(℃)，θ：加熱時間(min)；X, Y, Z：中心からの距離(cm)；"
    "a：熱拡散率(cm²/min)である。aとしては，久保田らにより，0.09 cm²/minを用いた。",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_P_SEA = 101_325.0
_BAR = 1e5
_ZERO_C = 273.15
_L_OVER_R = 40_660 / 8.314462618
_MONT_BLANC_M = 4805.59


def _air_pa(height_m: float) -> float:
    """The standard atmosphere's lowest layer: ``P_b·(T_b/(T_b + L·H))^(g·M/(R*·L))``."""
    return _P_SEA * (288.15 / (288.15 - 0.0065 * height_m)) ** (9.80665 * 28.9644 / (8314.32 * -0.0065))


def _height_for(celsius: float) -> float:
    """Where the page's open pot boils at ``celsius``: Clausius and Clapeyron's pressure, then the air's formula turned
    round."""
    pressure = _P_SEA * math.exp(_L_OVER_R * (1 / 373.15 - 1 / (celsius + _ZERO_C)))
    power = 9.80665 * 28.9644 / (8314.32 * 0.0065)
    return 288.15 / 0.0065 * (1 - (pressure / _P_SEA) ** (1 / power))


def _steam_pa(celsius: float) -> float:
    """The steam tables' vapour pressure."""
    kelvin = celsius + _ZERO_C
    tau = 1 - kelvin / 647.096
    terms = -7.85951783 * tau + 1.84408259 * tau**1.5 - 11.7866497 * tau**3
    terms += 22.6807411 * tau**3.5 - 15.9618719 * tau**4 + 1.80122502 * tau**7.5
    return 22_064_000 * math.exp(647.096 / kelvin * terms)


def _boils_by_tables(pressure_pa: float) -> float:
    """The temperature at which that is ``pressure_pa``, by halving."""
    low, high = 50.0, 150.0
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if _steam_pa(middle) < pressure_pa else (low, middle)
    return high


def _boils_by_hand(pressure_pa: float) -> float:
    """Clausius and Clapeyron's temperature, °C."""
    return 1 / (1 / 373.15 - math.log(pressure_pa / _P_SEA) / _L_OVER_R) - _ZERO_C


def _plate_by_images(place: float, spread: float) -> float:
    """What is left in a plate, by the heat equation's other series, of error functions, one for each time the heat
    crosses the plate; ``spread`` is ``a·t/A²``."""
    left = 1.0
    for n in range(12):
        for way in (2 * n + 1 - place, 2 * n + 1 + place):
            left -= (-1) ** n * math.erfc(way / (2 * math.sqrt(spread)))
    return left


def _cube_by_steps() -> float:
    """The minutes to a softening of 0.9 for the cube of 2 cm in the locked pot at the sea, in steps of a thousandth of a
    minute."""
    water = _boils_by_hand(_P_SEA + _BAR)
    sum_, step, k = 0.0, 0.001, 0
    while sum_ < math.log(10):
        spread = 0.09 * (k + 0.5) * step / 1.0**2
        left = _plate_by_images(0.55, spread) * _plate_by_images(0.0, spread) ** 2
        sum_ += step * 7.49e19 * math.exp(-1.74e4 / (water + (20 - water) * left + _ZERO_C))
        k += 1
    return k * step


def _bar_full() -> float:
    """The minute at which the bar under the locked pot at the sea, the share softened, reaches 0.9, by halving."""
    water = engine.figures(engine.Cooker()).locked.water_c
    low, high = 0.0, 20.0
    for _ in range(40):
        middle = (low + high) / 2
        low, high = (middle, high) if engine.softened(2.0, water, middle) < 0.9 else (low, middle)
    return high


def _setting(**values: float) -> dict[str, float | str]:
    """What "Set it up" sets: the page's start, and what the case changes."""
    return {"valve_bar": 1.0, "edge_cm": 2.0, "height_m": 0.0, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="locked",
        unit="°C",
        # The steam tables: 2.01325 bar at 120.42 °C; the source's "approximately 120 °C".
        expected=lambda: _boils_by_tables(_P_SEA + _BAR),
        measured=lambda: engine.figures(engine.Cooker()).locked.water_c,
        # One heat of vaporisation for every temperature: 0.2 K too warm here.
        tolerance=0.003,
        sources=(_COOKER, _WATER, _CLAPEYRON, _HEAT),
        setting=_setting(),
    ),
    Case(
        key="summit",
        unit="°C",
        # 55 438 Pa on the summit; the steam tables: 83.91 °C.
        expected=lambda: _boils_by_tables(_air_pa(_MONT_BLANC_M)),
        measured=lambda: engine.figures(engine.Cooker(height_m=_MONT_BLANC_M)).open.water_c,
        # The same constant heat of vaporisation: 0.3 K too cool here.
        tolerance=0.005,
        sources=(_MOUNTAIN, _BARO, _WATER, _CLAPEYRON),
        setting=_setting(valve_bar=0.0, height_m=_MONT_BLANC_M),
    ),
    Case(
        key="above",
        unit="°C",
        # The summit's air and one bar more, 155 438 Pa; the steam tables: 112.42 °C.
        expected=lambda: _boils_by_tables(_air_pa(_MONT_BLANC_M) + _BAR),
        measured=lambda: engine.figures(engine.Cooker(height_m=_MONT_BLANC_M)).locked.water_c,
        tolerance=0.003,
        sources=(_REGULATOR, _BARO, _WATER),
        derived=True,
        setting=_setting(height_m=_MONT_BLANC_M),
    ),
    Case(
        key="chemistry",
        unit="",
        # e^(17 400·(1/373.15 − 1/393.78)) = 11.5.
        expected=lambda: math.exp(1.74e4 * (1 / 373.15 - 1 / (_boils_by_hand(_P_SEA + _BAR) + _ZERO_C))),
        measured=lambda: engine.figures(engine.Cooker()).chemistry,
        # The same law by another hand.
        tolerance=1e-9,
        sources=(_LAW, _CLAPEYRON),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="cube",
        unit="min",
        expected=lambda: 17.0,
        measured=lambda: engine.figures(engine.Cooker(edge_cm=3.0, height_m=_height_for(99.5))).open.done_min,
        # The paper reckoned ten places in the cube by computer and summed by trapezia; the engine comes to 16.25 min.
        tolerance=0.05,
        sources=(_CUBES, _PLACE, _LAW),
        setting=_setting(edge_cm=3.0, height_m=_height_for(99.5)),
    ),
    Case(
        key="steps",
        unit="min",
        expected=_cube_by_steps,
        measured=_bar_full,
        # The hand's sum stops at a whole thousandth of a minute.
        tolerance=5e-4,
        sources=(_SPREAD, _LAW, _PLACE),
        derived=True,
        setting=_setting(),
    ),
)
