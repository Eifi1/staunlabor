"""Coffee without caffeine (the page ``decaf``): carbon dioxide, squeezed until it is nearly as dense as a liquid, washes the
caffeine out of green, swollen beans, and water washes it out of the carbon dioxide.

**The gas's density** is the Peng–Robinson equation's, with carbon dioxide's critical point (30.98 °C, 73.77 bar, Wikipedia) and
the acentric factor of Burgos-Solórzano and others, 0.225. At the page's 85 °C it stays within 6 % of NIST's table up to
350 bar.

**What the gas carries.** Burgos-Solórzano, Brennecke and Stadtherr (Notre Dame, 2004), Table 4, measured pure caffeine in carbon
dioxide at 40 °C from 100 to 300 bar. A straight line through the logarithms gives grams a kilogram ∝ density^4.41. A patent
(US 4,820,537) has the one figure for beans: at 85 °C and 250 bar the gas holds 0.026 of the caffeine's share in the beans.
**That the 0.026 follows the density as pure caffeine does, at 85 °C as at 40, is this page's assumption**; readings between water
and the gas (Pietsch 2018, figure 8) rise less with the pressure, and scatter. An earlier patent (US 4,260,639) gives 5 to 30 hours at 120 to 180 atm and 40 to 80 °C, where
the gas is denser; this model, at 85 °C and with 15 kg of gas an hour, needs 437 to 41.

**The beans.** In a tank stirred through by the gas the beans lose in every hour the same share of what they still hold,
``dm/dt = −0.71·K·q·m``: ``q`` kilograms of gas an hour for a kilogram of coffee, which leave with 71 % of the most they could
hold, as the patent measured in its column. Against the stream (beans down, gas up) the gas always leaves from the richest
beans, and the balance alone gives the gas needed, ``(1 − left)/(0.71·K)``.

**Left out:** the caffeine's way through the bean (only in the 71 %, measured at one speed), steaming and drying, the pressure's
loss in the tank, the wash tower's height; and the wash is taken as complete (the patent's gas came back with 19 ppm of 200).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

GAS_J_MOL_K = 8.314462618
CO2_KG_MOL = 0.0440095
#: Carbon dioxide's critical point and its acentric factor.
CRITICAL_K = 304.128
CRITICAL_BAR = 73.773
ACENTRIC = 0.225
ZERO_K = 273.15

#: The tank's temperature, at which the patent's 0.026 holds, and the pressure.
TEMP_C = 85.0
AT_BAR = 250.0
CARRY = 0.026
#: How full of caffeine the gas leaves, as a share of the most it could hold: 200 of 280 ppm.
FULL = 0.71
#: Caffeine in the patent's beans, percent by weight.
START_PCT = 1.08
#: The aim: 97 % removed.
LEFT = 0.03

CAFFEINE_G_MOL = 194.194
#: Pure caffeine in carbon dioxide at 40 °C: the gas's density, kg/m³, and mol caffeine a litre.
MEASURED = (
    (628.6, 9.0e-4),
    (651.3, 1.2e-3),
    (759.3, 2.3e-3),
    (780.2, 2.6e-3),
    (810.7, 3.5e-3),
    (846.0, 4.8e-3),
    (909.9, 7.1e-3),
)
#: The wash tower, ppm in the gas before and after: caffeine, and everything else dissolved in it.
WASH = ((200.0, 19.0), (348.0, 332.0))

PRESSURE_BAR = (50.0, 350.0)
FLOW_KG = (5.0, 30.0)
MOST_H = 24.0
HALVINGS = 60


@dataclass(frozen=True)
class Tank:
    """The tank as it is set: the gas's pressure, and how many kilograms of it an hour pass a kilogram of coffee."""

    pressure_bar: float = 250.0
    flow_kg: float = 15.0

    def __post_init__(self) -> None:
        if not PRESSURE_BAR[0] <= self.pressure_bar <= PRESSURE_BAR[1]:
            raise ValueError("the tank holds 50 to 350 bar")
        if not FLOW_KG[0] <= self.flow_kg <= FLOW_KG[1]:
            raise ValueError("5 to 30 kg of gas an hour for a kilogram of coffee")


@dataclass(frozen=True)
class DecafFigures:
    """What the page states of a tank."""

    density_kg_m3: float
    #: Caffeine, mg a kilogram of gas, at most, over fresh beans.
    most_ppm: float
    #: Hours until half is out, and until 97 % are.
    half_h: float
    goal_h: float
    #: Kilograms of gas a kilogram of coffee for the 97 %, in the tank and against the stream.
    goal_kg: float
    counter_kg: float


def density_kg_m3(pressure_bar: float, temp_c: float = TEMP_C) -> float:
    """Carbon dioxide's density above its critical temperature, where the equation has one root alone."""
    kelvin = temp_c + ZERO_K
    if not (kelvin > CRITICAL_K and pressure_bar > 0):
        raise ValueError("a gas above its critical temperature, under some pressure")
    kappa = 0.37464 + 1.54226 * ACENTRIC - 0.26992 * ACENTRIC**2
    alpha = (1 + kappa * (1 - math.sqrt(kelvin / CRITICAL_K))) ** 2
    reduced = pressure_bar / CRITICAL_BAR * CRITICAL_K / kelvin
    a = 0.45724 * alpha * reduced * CRITICAL_K / kelvin
    b = 0.0778 * reduced
    low, high = b, 2.0 + b
    for _ in range(HALVINGS):
        z = (low + high) / 2
        if z**3 - (1 - b) * z * z + (a - 2 * b - 3 * b * b) * z - (a * b - b * b - b**3) > 0:
            high = z
        else:
            low = z
    return pressure_bar * 1e5 * CO2_KG_MOL / (high * GAS_J_MOL_K * kelvin)


def _line() -> tuple[float, float]:
    """The straight line through the logarithms of the readings: height at density 1, and slope."""
    points = [(math.log(rho), math.log(mol * CAFFEINE_G_MOL / rho * 1000)) for rho, mol in MEASURED]
    mid_x = sum(x for x, _ in points) / len(points)
    mid_y = sum(y for _, y in points) / len(points)
    slope = sum((x - mid_x) * (y - mid_y) for x, y in points) / sum((x - mid_x) ** 2 for x, _ in points)
    return mid_y - slope * mid_x, slope


def dissolved_g_kg(density: float) -> float:
    """Pure caffeine in a kilogram of carbon dioxide of that density at 40 °C, g, on the line through the readings."""
    height, slope = _line()
    return math.exp(height + slope * math.log(density))


def carry(density: float) -> float:
    """The caffeine's share in the gas over its share in the beans, in balance."""
    return CARRY * dissolved_g_kg(density) / dissolved_g_kg(density_kg_m3(AT_BAR))


def counter_kg(share: float, left: float) -> float:
    """Kilograms of gas a kilogram of coffee moving against it, until only ``left`` of the caffeine remains."""
    return (1 - left) / (FULL * share)


def washed_pct() -> tuple[float, float, float]:
    """What the water takes out of the gas: of the caffeine, of all else, and caffeine's share in what it took, percent."""
    (caffeine, caffeine_after), (other, other_after) = WASH
    took, took_other = caffeine - caffeine_after, other - other_after
    return 100 * took / caffeine, 100 * took_other / other, 100 * took / (took + took_other)


def left_pct(tank: Tank, hours: float) -> float:
    """The share of the caffeine still in the beans after so many hours, percent."""
    if not 0 <= hours <= MOST_H:
        raise ValueError("the clock runs from 0 to 24 hours")
    return 100 * math.exp(-FULL * carry(density_kg_m3(tank.pressure_bar)) * tank.flow_kg * hours)


def figures(tank: Tank) -> DecafFigures:
    density = density_kg_m3(tank.pressure_bar)
    share = carry(density)
    rate = FULL * share * tank.flow_kg
    goal = math.log(1 / LEFT) / rate
    return DecafFigures(
        density_kg_m3=density,
        most_ppm=share * START_PCT * 1e4,
        half_h=math.log(2) / rate,
        goal_h=goal,
        goal_kg=goal * tank.flow_kg,
        counter_kg=counter_kg(share, LEFT),
    )
