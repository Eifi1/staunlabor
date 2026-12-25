"""The bag that rusts to keep warm: a disposable hand warmer, iron powder with water, salt and carbon in a bag of cloth
that lets a little air through (the page ``handwarmer``).

**The heat.** Iron rusts, ``4 Fe + 3 O₂ → 2 Fe₂O₃`` (Eusterholz, Böhm, Bindl and von Borstel, *Science in School* 35, 2016),
and the oxide's enthalpy of formation is −824.2 kJ/mol (Haynes in English Wikipedia, "Iron(III) oxide"): 7.38 kJ a gram of
iron (derived), whatever the speed. Each gram takes 0.43 g of oxygen, that of one and a half litres of air.

**The speed** has two brakes one after the other, so their times add up: ``1/r = 1/r_air + 1/r_iron``. The air: as much
oxygen as comes through the cloth, a number of litres an hour that the visitor sets. The iron: proportional to the iron
that is left, faster when hot after Arrhenius with the 28 kJ/mol that P. Bützer estimated on such a bag ("Handwärmer:
Warme Hände, heisser Kopf", 2003). His bag in pure oxygen warmed by 0.4896 K a second between 15 and 60 s, about 47 °C;
times the filling's heat capacity that is a power, and a fifth of it, air's share of oxygen, is what the iron could do in
air (derived, and rough: in air his bag warmed by 0.0426 K a second near 33 °C, a third less than this gives, but there the
cloth held the air back too).

**The temperature**: what the rust gives less what goes out through the clothes, ``C·dT/dt = q·r − UA·(T − T_a)``, with
the heat pad's ``UA = A/(1/h + d/k)``. The bag is the one of US patent 5 046 479 (example 1): 35 g with 60 % iron and
20 % water, 13.5 cm by 10 cm. The air it gets (2.7 L/h) and the clothes round it (9 mm, 30 °C) are **chosen** so that it
does what the patent says, 48–52 °C on average for 18–20 h; the second example's bag, whose cloth passes a third more
air, is then the test.

Put back into an airtight bag, the rusting stops at once and goes on later (Bützer); the oxygen shut in is left out. Left
out too: the heat that evaporating water takes, the water in the rust, the air in the powder at the start (a real bag is
quicker to warm), the clothes' own heat, that a cloth passes more oxygen when warm, and the skin.

Two unknowns by Runge and Kutta's fourth order in steps of 30 s, over 48 h. The page asks the port
(``simulate/handwarmer.ts``); no route.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass

#: Enthalpy of formation of Fe₂O₃, kJ/mol, its sign turned; two irons to each.
OXIDE_KJ_MOL = 824.2
IRON_G_MOL = 55.845
OXYGEN_G_MOL = 31.998
#: Oxygen in dry air by volume, and a mole of gas at 20 °C and 1013.25 hPa, L.
OXYGEN_SHARE = 0.2095
MOLE_L = 24.055
#: What a gram of iron gives as it rusts, kJ, and the litres of air it takes.
KJ_PER_G = OXIDE_KJ_MOL / 2 / IRON_G_MOL
AIR_L_PER_G = 0.75 / IRON_G_MOL * MOLE_L / OXYGEN_SHARE

#: The filling by mass: iron 60 %, water 20 % (the patent), the rest wood flour, vermiculite, carbon and salt.
IRON_SHARE = 0.6
WATER_SHARE = 0.2
#: Heat capacities, J/(g·K): iron, water, and the rest, taken as 0.9.
IRON_J_G_K = 0.449
WATER_J_G_K = 4.18
REST_J_G_K = 0.9
#: Heat capacity of the filling per gram of iron, J/K.
FILLING_J_G_K = (
    IRON_SHARE * IRON_J_G_K + WATER_SHARE * WATER_J_G_K + (1 - IRON_SHARE - WATER_SHARE) * REST_J_G_K
) / IRON_SHARE

#: Bützer's bag: warming in pure oxygen, K/s, the temperature halfway through that stretch, °C, activation energy, J/mol.
IN_OXYGEN_K_S = 0.4896
IN_OXYGEN_C = 47.0
ACTIVATION_J_MOL = 28_000.0
GAS_J_MOL_K = 8.314462618
KELVIN = 273.15

#: Both faces of the bag, m²; the air's film on the clothes, W/(m²·K); the clothes' conductivity, W/(m·K).
AREA_M2 = 2 * 0.135 * 0.10
FILM_W_M2_K = 10.0
CLOTH_W_M_K = 0.04

#: Warm, as the Japanese standard counts a hand warmer's hours, °C.
WARM_C = 40.0
#: The run and its step, s.
RUN_H = 48
STEP_S = 30
STEPS_PER_H = 3600 // STEP_S

IRON_G = (10.0, 40.0)
AIR_L_H = (1.0, 4.0)
CLOTH_MM = (4.0, 10.0)
AROUND_C = (0.0, 30.0)


@dataclass(frozen=True)
class Bag:
    """The iron in it, g; the air through its cloth, L/h; the clothes round it, mm; the temperature behind them, °C."""

    iron_g: float = 21.0
    air_l_h: float = 2.7
    cloth_mm: float = 9.0
    around_c: float = 30.0

    def __post_init__(self) -> None:
        for value, (low, high), says in (
            (self.iron_g, IRON_G, "the bag holds 10 to 40 g of iron"),
            (self.air_l_h, AIR_L_H, "1 to 4 litres of air an hour come through the cloth"),
            (self.cloth_mm, CLOTH_MM, "the clothes are 4 to 10 mm thick"),
            (self.around_c, AROUND_C, "it is 0 to 30 °C round the bag"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(says)


@dataclass(frozen=True)
class Course:
    """The bag every 30 s for 48 h: its temperature, °C, and the iron not yet rusted, g."""

    temps_c: list[float]
    irons_g: list[float]


@dataclass(frozen=True)
class Figures:
    """What a run comes to; ``average_c`` is None for a bag that never gets to 40 °C."""

    heat_kj: float
    air_l: float
    oxygen_g: float
    loss_w_k: float
    peak_c: float
    peak_h: float
    warm_h: float
    average_c: float | None


def loss_w_k(bag: Bag) -> float:
    """What goes out for each degree above the surroundings: through the clothes, then the air's film."""
    return AREA_M2 / (1 / FILM_W_M2_K + bag.cloth_mm / 1000 / CLOTH_W_M_K)


def air_watts(bag: Bag) -> float:
    """The power if every oxygen that comes through the cloth were used at once."""
    return bag.air_l_h / AIR_L_PER_G * KJ_PER_G / 3.6


def iron_watts(temp_c: float, iron_g: float) -> float:
    """The power this much iron could give in open air, without the cloth."""
    at_ref = OXYGEN_SHARE * IN_OXYGEN_K_S * FILLING_J_G_K
    faster = math.exp(ACTIVATION_J_MOL / GAS_J_MOL_K * (1 / (IN_OXYGEN_C + KELVIN) - 1 / (temp_c + KELVIN)))
    return at_ref * faster * iron_g


def watts(bag: Bag, temp_c: float, iron_g: float) -> float:
    """The power with both brakes, one after the other."""
    if iron_g <= 0:
        return 0.0
    return 1 / (1 / air_watts(bag) + 1 / iron_watts(temp_c, iron_g))


def course(bag: Bag, seals_h: Sequence[float] = ()) -> Course:
    """The bag taken out at naught, at the temperature round it. ``seals_h``: when it goes into an airtight bag, out again,
    in again and so on, h."""
    if any(not (math.isfinite(h) and 0 <= h <= RUN_H) for h in seals_h) or list(seals_h) != sorted(seals_h):
        raise ValueError("the bag is sealed and opened one after the other, within 48 h")
    turns = {}
    for h in seals_h:
        k = math.floor(h * STEPS_PER_H + 0.5)
        turns[k] = turns.get(k, 0) + 1
    holds, loss = bag.iron_g * FILLING_J_G_K, loss_w_k(bag)
    temp, iron, closed = bag.around_c, bag.iron_g, False
    temps, irons = [temp], [iron]

    def slope(at_c: float, left_g: float) -> tuple[float, float]:
        power = 0.0 if closed else watts(bag, at_c, left_g)
        return (power - loss * (at_c - bag.around_c)) / holds, -power / 1000 / KJ_PER_G

    for k in range(RUN_H * STEPS_PER_H):
        closed ^= turns.get(k, 0) % 2 == 1
        a1, b1 = slope(temp, iron)
        a2, b2 = slope(temp + STEP_S / 2 * a1, iron + STEP_S / 2 * b1)
        a3, b3 = slope(temp + STEP_S / 2 * a2, iron + STEP_S / 2 * b2)
        a4, b4 = slope(temp + STEP_S * a3, iron + STEP_S * b3)
        temp += STEP_S / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
        iron = max(0.0, iron + STEP_S / 6 * (b1 + 2 * b2 + 2 * b3 + b4))
        temps.append(temp)
        irons.append(iron)
    return Course(temps_c=temps, irons_g=irons)


def moment(run: Course, hours: float) -> tuple[float, float]:
    """Temperature and iron left at a time, between the steps on a straight line."""
    if not (math.isfinite(hours) and 0 <= hours <= RUN_H):
        raise ValueError("the clock runs from 0 to 48 h")
    at = hours * STEPS_PER_H
    k = min(math.floor(at), RUN_H * STEPS_PER_H - 1)
    part = at - k
    temp = run.temps_c[k] + part * (run.temps_c[k + 1] - run.temps_c[k])
    return temp, run.irons_g[k] + part * (run.irons_g[k + 1] - run.irons_g[k])


def figures(bag: Bag, run: Course) -> Figures:
    """The heat and the air all the iron needs, and what the run got to: its peak, the hours at 40 °C and more."""
    peak = max(run.temps_c)
    warm = [temp for temp in run.temps_c if temp >= WARM_C]
    return Figures(
        heat_kj=bag.iron_g * KJ_PER_G,
        air_l=bag.iron_g * AIR_L_PER_G,
        oxygen_g=bag.iron_g * 0.75 * OXYGEN_G_MOL / IRON_G_MOL,
        loss_w_k=loss_w_k(bag),
        peak_c=peak,
        peak_h=run.temps_c.index(peak) / STEPS_PER_H,
        warm_h=len(warm) / STEPS_PER_H,
        average_c=sum(warm) / len(warm) if warm else None,
    )
