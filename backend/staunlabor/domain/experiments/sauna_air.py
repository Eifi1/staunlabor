"""Ninety degrees, and no burn (the page ``sauna``): bare skin in a sauna's hot air, in much cooler hot water, on its wood and on its steel.

**The skin** is contact's (:mod:`contact`): a body so deep that the heat of nine minutes changes nothing far below, of
effusivity ``e`` = 1000 W·s½/(m²·K), 35 °C at the start. A flow of heat ``q`` through its surface warms it by
``T(t) − T_0 = 1/(e·√π)·∫ q(t')/√(t − t') dt'``, the heat equation's solution. :func:`course` takes ``q`` as constant over each of
120 steps, shorter at the start (:func:`_time_s`), and finds the skin's temperature at a step's end by halving, since the flow
itself depends on it.

**The air** (:func:`air_flow`) brings heat in three ways. It rises or sinks along the skin,
``h = 1.36·|ΔT|^0.3``, a whole body's in still air (S. H. Viswanathan and others, arXiv:2511.16922, from measurements up to
50 °C and here carried on to 100). The walls, as hot as the air, radiate: ``F·ε·σ·(T_L⁴ − T⁴)``, with ``F`` = 0.71, because a
body's limbs face one another in part. And water: ``16.5·h·(p_s(T) − p)``, ``p`` in kPa (the same paper's Lewis
relation). Where the vapour's pressure at the skin is above the air's, sweat evaporates and cools, 200 W/m² at the
most (J. Leppäluoto, *Ann. Clin. Res.* 20 (1988) 240); where it is below, water condenses on the skin and heats it. A
ladle of water on the stones, at the fourth minute, adds ``m·R_w·T/V`` to ``p``.

**The water** first gives heat as a solid body would, ``e_w·ΔT/√(π·t)``; as soon as that is less than what the stream rising along the skin
brings, the stream counts (Churchill and Chu's formula for an upright plate, Wikipedia, "Heat transfer coefficient").

**Wood and steel** are contact's: the skin takes their joint temperature at once and keeps it.

**Assumed here:** the sauna's 10 m³ of air, the ladle's 0.2 kg, that all its vapour stays; the hand's 18 cm in the water; that the sweat
is there from the first second; that wood and steel are as hot as the air at the head's height.

**What it leaves out.** The blood, which carries heat from the skin into the body: real skin in a sauna stays at 40 to 41 °C
(Leppäluoto), where this one goes on warming slowly. The skin's layers. The air's own movement, a towel waved in it; the stove's glow. That
much vapour in the air makes the relation for it less exact. How warm the whole body gets, and what it can bear. A burn is not reckoned: 44 °C
is only a mark, from which heat harms skin after hours (S. M. Milner, *Eplasty* 24 (2024) QA7).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.contact import SKIN, STEEL, WOOD, Material, contact_c, depth_m, effusivity, heat_j_m2
from staunlabor.domain.experiments.drinking_bird import ALPHA_C, B_PER_KPA, C_MAGNUS, saturation_kpa

KELVIN = 273.15
#: The skin at the start, °C, and the mark from which heat harms it, after hours.
START_C = 35.0
HARM_C = 44.0

#: Still air along a body: h = 1.36·|ΔT|^0.3, W/(m²·K), and the Lewis relation, K/kPa (Viswanathan and others).
AIR_H = 1.36
AIR_POWER = 0.3
LEWIS_K_KPA = 16.5
#: The most that sweat takes away, W/m² (Leppäluoto).
SWEAT_W_M2 = 200.0
#: The Stefan–Boltzmann constant, W/(m²·K⁴); skin's emissivity; the share of the skin that faces the walls.
SIGMA = 5.670374419e-8
EMISSIVITY = 0.98
FACING = 0.71

#: Water at 50 °C (Çengel and Cimbala's table A-3): conductivity, density, heat capacity, viscosity, expansion, Prandtl's number.
WATER = Material(conductivity=0.644, density=988.1, heat_capacity=4181.0)
WATER_PA_S = 0.547e-3
WATER_PER_K = 0.451e-3
WATER_PRANDTL = 3.55
G_M_S2 = 9.81
#: How high the stream of water rises along the skin: a hand's length, m.
HAND_M = 0.18

#: The sauna's air, m³; a ladle, kg; when it is poured, s; the vapour's gas constant, J/(kg·K).
ROOM_M3 = 10.0
LADLE_KG = 0.2
POUR_S = 240.0
VAPOUR_J_KG_K = 461.5

#: The time followed, s, in so many steps; how often a skin temperature's bracket is halved.
END_S = 540.0
STEPS = 120
HALVINGS = 50

AIR_C = (40.0, 100.0)
HUMIDITY_PCT = (2.0, 30.0)
LADLES = (0, 3)
WATER_C = (36.0, 70.0)
SECONDS = (0.0, END_S)


@dataclass(frozen=True)
class Setup:
    """The sauna's temperature, °C, and relative humidity, %; the ladles poured at the fourth minute; the water in the tub, °C; the time, s."""

    air_c: float = 90.0
    humidity_pct: float = 10.0
    ladles: int = 0
    water_c: float = 60.0
    seconds: float = 0.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the sauna, °C,", self.air_c, AIR_C),
            ("the humidity, %,", self.humidity_pct, HUMIDITY_PCT),
            ("the ladles", self.ladles, LADLES),
            ("the water, °C,", self.water_c, WATER_C),
            ("the time, s,", self.seconds, SECONDS),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")
        if self.ladles != int(self.ladles):
            raise ValueError("a whole number of ladles")


@dataclass(frozen=True)
class Flow:
    """What the hot air brings the skin, W/m²: by moving along it, by the walls' radiation, and by water, which settles on the skin
    (positive) or evaporates from it (negative)."""

    air: float
    walls: float
    water: float


@dataclass(frozen=True)
class Course:
    """The skin's temperature, °C, and the heat it has taken up, kJ/m², at every step's end, in the air and in the water."""

    air_c: tuple[float, ...]
    air_kj: tuple[float, ...]
    water_c: tuple[float, ...]
    water_kj: tuple[float, ...]


@dataclass(frozen=True)
class SaunaFigures:
    """The skin at the setup's time: its temperature, °C, and the heat taken up, kJ/m², in air, water, on wood and on steel."""

    skin_c: tuple[float, float, float, float]
    heat_kj: tuple[float, float, float, float]
    #: What the air brings just now; the vapour's pressure, kPa, and dew point, °C.
    flow: Flow
    vapour_kpa: float
    dew_c: float
    #: How deep the heat has gone, mm; when the skin in the air reaches 44 °C, s, if it does within the nine minutes.
    depth_mm: float
    harm_s: float | None


def _time_s(step: float) -> float:
    """When a step ends: the steps grow evenly longer, as the skin warms ever more slowly."""
    return END_S * (step / STEPS) ** 2


def vapour_kpa(s: Setup, t_s: float) -> float:
    """The vapour's pressure in the sauna: the humidity's and, once poured, the ladles', at most what the air can hold."""
    most = saturation_kpa(s.air_c)
    poured = s.ladles * LADLE_KG * VAPOUR_J_KG_K * (s.air_c + KELVIN) / ROOM_M3 / 1000 if t_s >= POUR_S else 0.0
    return min(most, s.humidity_pct / 100 * most + poured)


def dew_c(kpa: float) -> float:
    """The skin temperature below which water settles from vapour at this pressure: :func:`saturation_kpa` turned round."""
    g = math.log(B_PER_KPA * kpa)
    return ALPHA_C * g / (C_MAGNUS - g)


def air_flow(air_c: float, kpa: float, skin_c: float) -> Flow:
    """The three ways the hot air heats or cools skin of this temperature."""
    h = AIR_H * abs(air_c - skin_c) ** AIR_POWER
    return Flow(
        air=h * (air_c - skin_c),
        walls=FACING * EMISSIVITY * SIGMA * ((air_c + KELVIN) ** 4 - (skin_c + KELVIN) ** 4),
        water=max(-SWEAT_W_M2, LEWIS_K_KPA * h * (kpa - saturation_kpa(skin_c))),
    )


def _stream_w_m2k(difference: float) -> float:
    """Churchill and Chu's coefficient for the water that rises or sinks along a hand."""
    nu = WATER_PA_S / WATER.density
    rayleigh = G_M_S2 * WATER_PER_K * abs(difference) * HAND_M**3 / nu**2 * WATER_PRANDTL
    falls = (1 + (0.492 / WATER_PRANDTL) ** (9 / 16)) ** (8 / 27)
    return WATER.conductivity / HAND_M * (0.825 + 0.387 * rayleigh ** (1 / 6) / falls) ** 2


def _still_w_m2k(step: int) -> float:
    """What still water gives per kelvin over a step, ``e_w/√(π·t)`` on the mean. The first step's is a quarter of π smaller: held even,
    its flow would warm the surface that much more than the falling one it stands for."""
    mean = 2 * effusivity(WATER) / math.sqrt(math.pi) / (math.sqrt(_time_s(step)) + math.sqrt(_time_s(step - 1)))
    return mean * math.pi / 4 if step == 1 else mean


def _flow_w_m2(s: Setup, medium: str, step: int, skin_c: float) -> float:
    """The heat that flows into skin of this temperature during a step."""
    if medium == "water":
        difference = s.water_c - skin_c
        return max(_stream_w_m2k(difference), _still_w_m2k(step)) * difference
    flow = air_flow(s.air_c, vapour_kpa(s, _time_s(step - 0.5)), skin_c)
    return flow.air + flow.walls + flow.water


def _skin(s: Setup, medium: str) -> tuple[tuple[float, ...], tuple[float, ...]]:
    """The skin's temperature and the heat taken up at every step's end."""
    ends = [_time_s(step) for step in range(STEPS + 1)]
    per_flow = 2 / (effusivity(SKIN) * math.sqrt(math.pi))
    temps, heats, flows = [START_C], [0.0], [0.0]
    for step in range(1, STEPS + 1):
        now = ends[step]
        before = START_C + per_flow * sum(
            flows[j] * (math.sqrt(now - ends[j - 1]) - math.sqrt(now - ends[j])) for j in range(1, step)
        )
        last = per_flow * math.sqrt(now - ends[step - 1])
        low, high = 0.0, 130.0
        for _ in range(HALVINGS):
            middle = (low + high) / 2
            if before + last * _flow_w_m2(s, medium, step, middle) > middle:
                low = middle
            else:
                high = middle
        temps.append(low)
        flows.append(_flow_w_m2(s, medium, step, low))
        heats.append(heats[-1] + flows[-1] * (now - ends[step - 1]) / 1000)
    return tuple(temps), tuple(heats)


def course(s: Setup) -> Course:
    """The nine minutes in the air and in the water, whatever the setup's time."""
    air_temps, air_heats = _skin(s, "air")
    water_temps, water_heats = _skin(s, "water")
    return Course(air_c=air_temps, air_kj=air_heats, water_c=water_temps, water_kj=water_heats)


def _between(values: tuple[float, ...], t_s: float) -> float:
    """A course's value at a time, along straight lines over the steps."""
    at = STEPS * math.sqrt(t_s / END_S)
    k = min(STEPS - 1, int(at))
    return values[k] + (at - k) * (values[k + 1] - values[k])


def _reaches_s(temps: tuple[float, ...]) -> float | None:
    """When the skin first reaches the mark."""
    for k in range(STEPS):
        if temps[k + 1] >= HARM_C:
            return _time_s(k + (HARM_C - temps[k]) / (temps[k + 1] - temps[k]))
    return None


def figures(s: Setup, run: Course) -> SaunaFigures:
    """The page's numbers at the setup's time, read off its course."""
    t = s.seconds
    wood = contact_c(SKIN, START_C, WOOD, s.air_c)
    steel = contact_c(SKIN, START_C, STEEL, s.air_c)
    in_air = _between(run.air_c, t)
    kpa = vapour_kpa(s, t)
    return SaunaFigures(
        skin_c=(in_air, _between(run.water_c, t), wood if t > 0 else START_C, steel if t > 0 else START_C),
        heat_kj=(
            _between(run.air_kj, t),
            _between(run.water_kj, t),
            heat_j_m2(SKIN, wood, START_C, t) / 1000,
            heat_j_m2(SKIN, steel, START_C, t) / 1000,
        ),
        flow=air_flow(s.air_c, kpa, in_air),
        vapour_kpa=kpa,
        dew_c=dew_c(kpa),
        depth_mm=1000 * depth_m(SKIN, t),
        harm_s=_reaches_s(run.air_c),
    )
