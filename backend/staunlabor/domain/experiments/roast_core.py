"""The roast goes on cooking (the page ``roast``): why the middle of a roast gets hotter after it has left the oven.

A ball of beef comes from the fridge into the oven and out again as soon as its middle has reached the temperature the
visitor chose. At that moment the outer layers are far hotter than the middle. From then on their heat runs both ways, out
into the kitchen and on inwards, and the thermometer in the middle climbs for a while longer.

**The model.** A ball of one material; the heat equation in it, ``∂T/∂t = α·(1/r²)·∂/∂r(r²·∂T/∂r)``. The meat's values are
those of Feyissa, Adler-Nissen and Gernaey (COMSOL Conference 2009, Table 1): water, protein, fat and carbohydrate by share,
the density and the heat capacity by their two formulas, the conductivity 0.47 W/(m·K). At the surface the air gives heat and
evaporation takes some of it away again:

    q = h·[(T_air − T_s) − w·(p_s(T_s) − p_air)/γ],

the balance of a wet-bulb thermometer (FAO 56, equations 8 and 15) with the wet share ``w`` of the surface: 1 for a wet
cloth, 0 for a dry stone. ``h`` is 33.4 W/(m²·K) in the oven (measured by Feyissa and others in a convection oven) and 10 on
the table, the lower end of Wikipedia's range for air.

**The one number that is set.** ``w`` is no measured value. It is chosen so that ThermoWorks' piece of beef of 260 g from an
oven at 149 °C rises about as much as they measured, 4.8 K for 4.7. What their experiment gives besides, a hotter oven and
pork loins nearly five times as heavy, is then the model's own answer: 10.5 K for a measured 7.3 (beef, 218 °C), 4.8 for 3.6
and 10.3 for 8.6 (loins, 149 and 218 °C). The direction is right, the size up to 44 % too large. They measured the heavier
pork to rise more; in this model the weight hardly changes the rise, only the time. Taken literally, ``w`` would have 31 % of the page's roast evaporate in
the oven (at 2.45 MJ/kg), while the model keeps the mass as it is: it is a fitted number that stands in for other things too.

**The method.** Finite volumes: :data:`SHELLS` shells of equal thickness, explicit Euler with a time step that is a fifth of
a shell's thickness squared over ``α``; the surface's temperature by halving, so that what the air gives is what the outermost
shell takes.

**What it leaves out.** The joint's shape (a ball is the most compact one: a flat or long piece of the same weight is through
sooner); bone, fat and the grain of the meat; shrinking and the juice that runs out; the heat the proteins take up; the crust
drying in the course of the roasting (``w`` stays the same throughout); the tin and a cover of foil.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The meat (Feyissa and others 2009, Table 1): mass shares of water, protein, fat and carbohydrate, …
WATER, PROTEIN, FAT, CARBOHYDRATE = 0.75, 0.2, 0.03, 0.02
#: … its density from theirs, kg/m³, …
DENSITY_KG_M3 = 1 / (WATER / 1000 + PROTEIN / 1320 + FAT / 920 + CARBOHYDRATE / 1600)
#: … its heat capacity, J/(kg·K), …
HEAT_J_KG_K = (1.6 * CARBOHYDRATE + 2 * PROTEIN + 2 * FAT + 4.2 * WATER) * 1e3
#: … and its conductivity, W/(m·K).
CONDUCTIVITY_W_M_K = 0.47
#: The thermal diffusivity ``k/(ρc)``, m²/s.
DIFFUSIVITY_M2_S = CONDUCTIVITY_W_M_K / (DENSITY_KG_M3 * HEAT_J_KG_K)

#: What the air gives per square metre and kelvin, W/(m²·K): in the oven (their measured value) and on the table.
OVEN_W_M2_K = 33.4
TABLE_W_M2_K = 10.0
#: The share of the surface that behaves as if it were wet: set by ThermoWorks' 260 g of beef (the docstring).
WET_SHARE = 0.14

#: The psychrometric constant ``c_p·P/(ε·λ)``, Pa/K (FAO 56, equation 8): air's heat capacity, J/(kg·K), the sea level's
#: pressure, Pa, the ratio of the molar masses and water's heat of evaporation, J/kg.
PSYCHROMETRIC_PA_K = 1.013e3 * 101325.0 / (0.622 * 2.45e6)
#: Antoine's constants for water (°C, mmHg), and a millimetre of mercury, Pa.
ANTOINE_A, ANTOINE_B, ANTOINE_C = 8.07131, 1730.63, 233.426
MMHG_PA = 101325.0 / 760.0

#: The meat from the fridge and the kitchen, °C; the kitchen's air holds half the vapour it could.
FRIDGE_C = 5.0
ROOM_C = 20.0
ROOM_HUMIDITY = 0.5

#: Shells of equal thickness, and the time step's share of a shell's thickness squared over ``α``: an explicit step stays
#: stable below a third.
SHELLS = 30
STEP_SHARE = 0.2
#: Halvings of the surface temperature's bracket (at most 250 K wide: down to a billionth of a kelvin).
HALVINGS = 38
#: How long the rest is followed: this many times as long as the middle's climb.
REST_FACTOR = 2.0


@dataclass(frozen=True)
class Roast:
    """What the visitor sets: the joint's mass, the oven, and the middle's temperature at which it comes out."""

    mass_kg: float = 1.5
    oven_c: float = 180.0
    pull_c: float = 50.0

    def __post_init__(self) -> None:
        if not 0.2 <= self.mass_kg <= 5:
            raise ValueError("a joint of 0.2 to 5 kg")
        if not 120 <= self.oven_c <= 240:
            raise ValueError("an oven at 120 to 240 °C")
        if not 45 <= self.pull_c <= 65:
            raise ValueError("out of the oven with 45 to 65 °C in the middle")


@dataclass(frozen=True)
class Air:
    """What surrounds the ball: what it gives per square metre and kelvin, its temperature and the wet share of the surface."""

    h_w_m2_k: float
    air_c: float
    wet: float


def radius_m(mass_kg: float) -> float:
    """The ball of the joint's mass, ``R = (3M/(4πρ))^(1/3)``, m."""
    return (3 * mass_kg / (4 * math.pi * DENSITY_KG_M3)) ** (1 / 3)


def vapour_pa(c: float) -> float:
    """Water's vapour pressure at ``c`` °C, Pa (Antoine's equation)."""
    return MMHG_PA * 10 ** (ANTOINE_A - ANTOINE_B / (ANTOINE_C + c))


def surface_c(outer_c: float, half_m: float, air: Air) -> float:
    """The surface's temperature, °C: there the air's heat less the evaporation's is what is conducted over the half shell of
    ``half_m`` to the outermost shell's middle, which has ``outer_c``."""
    room_pa = ROOM_HUMIDITY * vapour_pa(ROOM_C)
    low, high = min(0.0, outer_c), max(air.air_c, outer_c)
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        drying_k = air.wet * (vapour_pa(mid) - room_pa) / PSYCHROMETRIC_PA_K if air.wet > 0 else 0.0
        if air.h_w_m2_k * (air.air_c - mid - drying_k) > CONDUCTIVITY_W_M_K * (mid - outer_c) / half_m:
            low = mid
        else:
            high = mid
    return (low + high) / 2


def step(shells_c: list[float], surface: float) -> list[float]:
    """The shells one time step later: each takes what comes over its outer face and gives what leaves over its inner one."""
    n = len(shells_c)
    # What crosses the face at i shells' thickness from the middle, in units of k·thickness; none at the middle.
    flow = [0.0] + [i**2 * (shells_c[i] - shells_c[i - 1]) for i in range(1, n)]
    flow.append(n**2 * 2 * (surface - shells_c[-1]))
    return [c + STEP_SHARE * 3 * (flow[i + 1] - flow[i]) / ((i + 1) ** 3 - i**3) for i, c in enumerate(shells_c)]


def step_s(mass_kg: float) -> float:
    """The time step, s: a fifth of a shell's thickness squared over ``α``."""
    return STEP_SHARE * (radius_m(mass_kg) / SHELLS) ** 2 / DIFFUSIVITY_M2_S


@dataclass(frozen=True)
class Run:
    """The whole course: the time step; for each step the shells from the middle outwards and, last, the surface, °C; and the
    steps at which the joint comes out and at which its middle is hottest."""

    step_s: float
    frames: tuple[tuple[float, ...], ...]
    out: int
    peak: int


def run(roast: Roast) -> Run:
    """The joint from the fridge through the oven, and its rest on the table until twice as long after as its middle climbs."""
    half_m = radius_m(roast.mass_kg) / SHELLS / 2
    oven = Air(OVEN_W_M2_K, roast.oven_c, WET_SHARE)
    table = Air(TABLE_W_M2_K, ROOM_C, WET_SHARE)
    shells = [FRIDGE_C] * SHELLS
    frames: list[tuple[float, ...]] = [(*shells, surface_c(shells[-1], half_m, oven))]

    def go_on(air: Air) -> None:
        nonlocal shells
        shells = step(shells, frames[-1][-1])
        frames.append((*shells, surface_c(shells[-1], half_m, air)))

    while shells[0] < roast.pull_c:
        go_on(oven)
    out = len(frames) - 1
    # Out of the oven: the same shells, another air at the surface.
    frames[out] = (*shells, surface_c(shells[-1], half_m, table))
    while len(frames) < out + 2 or frames[-1][0] > frames[-2][0]:
        go_on(table)
    peak = len(frames) - 2
    while len(frames) - 1 < out + REST_FACTOR * (peak - out):
        go_on(table)
    return Run(step_s(roast.mass_kg), tuple(frames), out, peak)


def mean_c(frame: tuple[float, ...]) -> float:
    """The ball's mean temperature, °C: its shells by their volumes (the frame's last value is the surface)."""
    n = len(frame) - 1
    return sum(((i + 1) ** 3 - i**3) * frame[i] for i in range(n)) / n**3


@dataclass(frozen=True)
class Figures:
    """What the page states: the ball's diameter, the minutes in the oven and to the peak, the peak and the rise, and the
    surface and the mean at the oven's door (the surface as the oven left it)."""

    diameter_m: float
    oven_s: float
    climb_s: float
    peak_c: float
    rise_k: float
    door_surface_c: float
    door_mean_c: float


def figures(roast: Roast, course: Run) -> Figures:
    door = course.frames[course.out]
    peak = course.frames[course.peak][0]
    half_m = radius_m(roast.mass_kg) / SHELLS / 2
    return Figures(
        diameter_m=2 * radius_m(roast.mass_kg),
        oven_s=course.out * course.step_s,
        climb_s=(course.peak - course.out) * course.step_s,
        peak_c=peak,
        rise_k=peak - door[0],
        door_surface_c=surface_c(door[-2], half_m, Air(OVEN_W_M2_K, roast.oven_c, WET_SHARE)),
        door_mean_c=mean_c(door),
    )
