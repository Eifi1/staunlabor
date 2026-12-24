"""Nothing keeps warm (the page ``thermos``): a double-walled glass flask, the gap between its
walls pumped empty or not, silvered or not, and what is left of the tea's warmth hours later.

**Three ways out.** The drink, one temperature throughout, loses to the room

* **through the gap by its air** (:func:`gas_w_m2_k`): conduction, ``k/d``. A gas conducts as well thin as
  dense until its molecules fly from wall to wall without meeting; Lasance's approximation
  (*Electronics Cooling*, November 2002) is ``k/k₀ = 1/(1 + C·T/(p·d))``, ``C`` = 7.6·10⁻⁵ m·K/N. In a gap of
  5 mm the air does not turn over (its Rayleigh number is under 1000, below the 1708 at which a layer
  heated from below begins to): convection is left out;
* **through the gap by radiation**: between two large parallel walls ``σ·(T₁⁴ − T₂⁴)/(1/ε₁ + 1/ε₂ − 1)``
  (Wikipedia, "Multi-layer insulation"), with polished silver's ε = 0.02 or bare glass's 0.91 (Wikipedia, "Low
  emissivity", after the ASHRAE handbook) on both walls that face the gap (:func:`effective`);
* **past the gap, through neck and stopper**: ``G·(T − T_a)``.

What crosses the gap has to leave the outer wall to the room, ``h·(T₂ − T_a)`` with ``h`` = 10 W/(m²·K), the low end
of Wikipedia's 10 to 100 for air, as the heat pad's (assumed); the outer wall's temperature is where both agree
(:func:`losses`, Newton's rule). Then ``m·c·dT/dt = −(all three)``, by the classical Runge–Kutta rule in steps of five
minutes (:func:`course`). The same equations warm a cold drink: heat only goes the other way.

**The neck is fitted**, not computed (:data:`NECK_W_K`): 35 mW/K brings the flask from 95 to 80 °C in six hours in a room
of 20 °C, the least its maker promises for a steel bottle of 0.9 l (Thermos FFX-902). It holds whatever that bottle
loses beyond this page's walls.

**Assumed**: the flask, 0.9 l in an inner glass of 4 cm radius, a gap of 5 mm. **Left out**: the walls' own thickness and
heat (glass conducts far better than the gap), the curvature of the gap, the tea's layers of warmer and cooler,
the lid's opening and pouring, the steam, that silver's ε grows a little with temperature. No route: the page asks the
port (``simulate/thermos.ts``).
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Stefan and Boltzmann's constant, W/(m²·K⁴), and 0 °C in kelvin.
SIGMA = 5.670374419e-8
ZERO_C = 273.15
#: Air at 300 K and one bar: its thermal conductivity, W/(m·K), and the temperature it is taken at throughout, K.
AIR_W_M_K = 0.0262
AIR_K = 300.0
#: Lasance's constant, m·K/N.
LASANCE = 7.6e-5
#: Thermal emissivity: glass, smooth and uncoated; silver, polished.
GLASS = 0.91
SILVER = 0.02
#: From the outer wall to still air, convection and radiation, W/(m²·K).
OUTSIDE_W_M2_K = 10.0

#: The flask: litres of drink, the inner glass's radius and the gap between the walls, m.
LITRES = 0.9
RADIUS_M = 0.04
GAP_M = 0.005
#: The inner glass's side and floor, m²; its top is the neck's.
AREA_M2 = 2 * LITRES / 1000 / RADIUS_M + math.pi * RADIUS_M**2
#: Water's heat capacity, J/(kg·K), a litre taken as a kilogram; the drink's, J/K.
WATER_J_KG_K = 4184.0
HEAT_J_K = LITRES * WATER_J_KG_K
#: Neck and stopper, W/K, fitted (see above).
NECK_W_K = 0.035
#: What the maker promises after six hours in a room of 20 °C: from 95 °C at least, from 4 °C at most, °C.
PROMISED_HOT_C = 80.0
PROMISED_COLD_C = 9.0
#: Between two collisions a nitrogen molecule flies this far in the room's air (Lasance), m; in thin air so much farther.
FREE_PATH_M = 65e-9
#: Dewar, 20 January 1893, with liquid oxygen: what evaporates in a high vacuum over what does in air. With silver on the
#: glass it "is further reduced to more than a half", which may mean to under a half or to over one: no number is taken.
DEWAR_VACUUM = 1 / 5

#: The gap full of air and pumped empty, Pa.
AIR_PA = 100_000.0
VACUUM_PA = 0.001
#: The clock's end, h, and the step, s.
HOURS = 24
STEP_S = 300.0

DRINK_C = (0.0, 95.0)
ROOM_C = (0.0, 40.0)
PRESSURE_PA = (VACUUM_PA, AIR_PA)
NECK_RANGE_W_K = (0.0, 0.2)


@dataclass(frozen=True)
class Flask:
    """The drink as it is poured in and the room, °C, the air left in the gap, Pa, silver on its walls or not, and
    what neck and stopper let through, W/K."""

    drink_c: float = 95.0
    room_c: float = 20.0
    pressure_pa: float = VACUUM_PA
    silvered: bool = True
    neck_w_k: float = NECK_W_K

    def __post_init__(self) -> None:
        _within(self.drink_c, DRINK_C, "the drink is 0 to 95 °C")
        _within(self.room_c, ROOM_C, "the room is 0 to 40 °C")
        _within(self.pressure_pa, PRESSURE_PA, "the gap holds 0.001 to 100 000 Pa of air")
        _within(self.neck_w_k, NECK_RANGE_W_K, "neck and stopper let through 0 to 0.2 W/K")


def _within(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


def _fourth(kelvin: float) -> float:
    """``T⁴`` as products, which a browser rounds as Python does."""
    return kelvin * kelvin * kelvin * kelvin


def effective(emissivity: float) -> float:
    """``1/(2/ε − 1)``: what two like walls facing each other exchange, over two black ones."""
    if not 0 < emissivity <= 1:
        raise ValueError("an emissivity is above 0 and at most 1")
    return 1 / (2 / emissivity - 1)


def gas_w_m2_k(pressure_pa: float) -> float:
    """``k/d`` through the gap's air at this pressure, by Lasance's approximation."""
    _within(pressure_pa, PRESSURE_PA, "the gap holds 0.001 to 100 000 Pa of air")
    return AIR_W_M_K / GAP_M / (1 + LASANCE * AIR_K / (pressure_pa * GAP_M))


@dataclass(frozen=True)
class Losses:
    """What leaves the drink by each way, W (negative: comes in), and the outer wall's temperature, °C."""

    radiation_w: float
    gas_w: float
    neck_w: float
    total_w: float
    wall_c: float


def losses(flask: Flask, drink_c: float) -> Losses:
    """The three ways at the drink's temperature: the outer wall is as warm as lets it pass on what it gets."""
    _within(drink_c, DRINK_C, "the drink is 0 to 95 °C")
    gas = gas_w_m2_k(flask.pressure_pa)
    grey = SIGMA * effective(SILVER if flask.silvered else GLASS)
    inner = drink_c + ZERO_C
    room = flask.room_c + ZERO_C
    wall = room
    # Newton's rule: the balance rises with the wall's temperature ever more steeply, so it closes in within a few steps.
    for _ in range(8):
        over = OUTSIDE_W_M2_K * (wall - room) - gas * (inner - wall) - grey * (_fourth(inner) - _fourth(wall))
        wall -= over / (OUTSIDE_W_M2_K + gas + 4 * grey * wall * wall * wall)
    radiation_w = AREA_M2 * grey * (_fourth(inner) - _fourth(wall))
    gas_w = AREA_M2 * gas * (inner - wall)
    neck_w = flask.neck_w_k * (inner - room)
    return Losses(radiation_w, gas_w, neck_w, radiation_w + gas_w + neck_w, wall - ZERO_C)


def course(flask: Flask, hours: int = HOURS) -> tuple[float, ...]:
    """The drink's temperature every five minutes from the filling on, °C."""
    if not 1 <= hours <= HOURS:
        raise ValueError("the course runs for 1 to 24 whole hours")

    def slope(temp: float) -> float:
        return -losses(flask, temp).total_w / HEAT_J_K

    temp = flask.drink_c
    out = [temp]
    for _ in range(round(hours * 3600 / STEP_S)):
        k1 = slope(temp)
        k2 = slope(temp + STEP_S * k1 / 2)
        k3 = slope(temp + STEP_S * k2 / 2)
        k4 = slope(temp + STEP_S * k3)
        temp += STEP_S * (k1 + 2 * k2 + 2 * k3 + k4) / 6
        out.append(temp)
    return tuple(out)


def after(flask: Flask, hours: int) -> float:
    """The drink's temperature after whole hours, °C."""
    return course(flask, hours)[-1]


@dataclass(frozen=True)
class FlaskFigures:
    """The page's numbers: what leaves at the filling, and the drink after six hours and after a day."""

    start: Losses
    six_c: float
    day_c: float


def figures(flask: Flask) -> FlaskFigures:
    temps = course(flask)
    return FlaskFigures(losses(flask, flask.drink_c), temps[round(6 * 3600 / STEP_S)], temps[-1])


def four(flask: Flask) -> tuple[Flask, Flask, Flask, Flask]:
    """The same drink, room and neck in the four flasks: air and bare glass, only pumped empty, only silvered, both."""
    return (
        replace(flask, pressure_pa=AIR_PA, silvered=False),
        replace(flask, pressure_pa=VACUUM_PA, silvered=False),
        replace(flask, pressure_pa=AIR_PA, silvered=True),
        replace(flask, pressure_pa=VACUUM_PA, silvered=True),
    )
