"""The compost heap that heats up: grass and leaves heaped up warm themselves to
60 or 70 °C within days, as bacteria and fungi eat them and their work turns to
heat; a small heap stays cool, and turning a heap that cools brings a second peak.

**The food** (:func:`rate_per_s`). The microbes eat what of the heap they can by
first-order kinetics, ``dB/dt = −k·f(T)·B``: Mason's review (*Waste Management*
26, 3, 2006, its abstract) found the models that predicted temperatures best
used "a first-order model for volatile solids degradation, with empirical
corrections for temperature", and Monod-type models "less successful", so the
task's logistic growth of the microbes is left out. The temperature's factor is
Rosso, Lobry and Flandrois's cardinal temperature model with inflection
(:func:`rate_factor`, 1993, as Quiroz-Arita et al., *Front. Bioeng. Biotechnol.*
8, 777, 2020, write it as their eq. 2; Richard and Walker, *Biotechnol. Prog.*
22, 70, 2006, found its parameters the steadiest on compost), naught below
``T_min`` and above ``T_max``, one at ``T_opt``. The cardinal temperatures are
5, 55 and 80 °C, the second of the three sets Mason (*Waste Management* 29,
2009, its abstract) used on compost, with which "excellent fits were
obtained"; his first, 5, 59 and 85 °C, runs the page's heap 3 K hotter.
``k`` = 0.05 a day at the optimum is the page's own, below the 0.06 to 0.09 a
day Mason fitted to his reactor's simulated food.

**The heat** (:data:`HEAT_J_KG`). The food is counted as glucose, "the basic
building block of cellulose" (Chapman, PhD thesis, Lincoln University, 2008):
English Wikipedia's 2805 kJ a mole ("Glucose", its higher heating value),
15.6 MJ a kilogram, six moles of oxygen to a mole, 14.6 kJ a gram of oxygen,
near the 14.0 kJ Kaiser (1996) and the 15.94 kJ Zanoni and Mueller used
(both as Chapman quotes them).

**The heap** (:class:`Heap`), the page's own: a hemisphere on the ground of
``V`` cubic metres; 500 kg a cubic metre, 60 % of it water (Cornell's "50-60%
is generally considered optimum"), the dry matter organic (its ash left out),
of which the visitor's share ``s`` is food. Its heat capacity is the water's,
4184 J/(kg·K), and the dry matter's, 1350 J/(kg·K) (the middle of the "dry wood
values, 1200–1500" Quiroz-Arita et al. take). **The loss** (:func:`loss_w`):
"heat loss ... largely a function of exposed surface area", heat made "largely
a function of volume" (Tom Richard, Cornell): ``U·A·(T − T_a)`` through the
dome's surface, ``U`` = 1.5 W/(m²·K) for the steam, the air drawn through, the
conduction through the cool rim and the surface together (assumed: no source
read gives one for an open heap, and Mason 2009 asks for it "more accurately").
``k`` and ``U`` were chosen together so that the page's cubic metre heats as
Cornell's systems do, to 50 °C in two to three days, and a heap of half a cubic
metre hardly holds 55 °C (English Wikipedia: "Piles smaller than 1 m3 tend not
to reach and maintain high temperatures"): the checks against those numbers
are no independent test of them.

**The rim and the turning** (:func:`turned`). The outer 15 cm stay as cool as
the air (assumed), so their food is eaten at the air's rate; the core inside is
one temperature ``T``. Turning moves "materials on the outer layers of the pile
... into the hotter thermophilic center" (UF/IFAS): the heap is mixed, core and
rim alike get the heap's mean food, and the core's heat is shared with the rim
and lost with it to the air. "Turning the pile usually will result in a new
temperature peak ... After the thermophilic phase, the compost temperature
drops and is not restored by turning" (Cornell): both follow.

**The run** (:func:`run`). Classical Runge–Kutta every hour over ``T``, the
core's food and the rim's, from the air's temperature, for twelve weeks, a
sample every six hours.

**What it leaves out.** Oxygen: a heap that runs out of air slows and turns
sour, and turning brings air as well as food. Moisture's own effect on the
microbes (too dry or too wet slows them) and the water that leaves as steam, so
the heap's mass and heat capacity stay as built. The steam's loss growing
steeply with temperature, which holds real heaps nearer 60–70 °C than the
model's linear loss does. The many kinds of microbes taking over from each other
(one ``f(T)`` for them all), the food's fast and slow parts, the ground under
the heap, the sun and the rain; the temperatures inside a heap, which vary.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The cardinal temperatures of the microbes' work: none below, best at, none above, °C.
T_MIN_C = 5.0
T_OPT_C = 55.0
T_MAX_C = 80.0
#: k: the share of its food the microbes eat a day at the optimum.
RATE_PER_DAY = 0.05

#: Glucose: its heat of combustion, J/mol; its molar mass and oxygen's, kg/mol;
#: six moles of oxygen to burn a mole of it.
GLUCOSE_J_MOL = 2_805_000.0
GLUCOSE_KG_MOL = 0.180156
OXYGEN_KG_MOL = 0.031998
OXYGEN_PER_GLUCOSE = 6
#: H: the heat a kilogram of food gives, J/kg; and the oxygen it takes, kg/kg.
HEAT_J_KG = GLUCOSE_J_MOL / GLUCOSE_KG_MOL
OXYGEN_KG_KG = OXYGEN_PER_GLUCOSE * OXYGEN_KG_MOL / GLUCOSE_KG_MOL

#: The heap's material: kg a cubic metre, its share of water, the water's and
#: the dry matter's heat capacity, J/(kg·K).
DENSITY_KG_M3 = 500.0
WATER_SHARE = 0.6
WATER_J_KG_K = 4184.0
DRY_J_KG_K = 1350.0
#: U: the heap's loss through its surface per kelvin over the air, W/(m²·K).
LOSS_W_M2_K = 1.5
#: The rim as cool as the air, m.
RIM_M = 0.15

#: The run: a step of an hour, a sample every six, twelve weeks; turnings at most.
STEP_S = 3600.0
SAMPLE_EVERY = 6
DAYS = 84
MOST_TURNS = 6
#: Thermophilic (hot enough to kill most weed seeds and germs, Cornell's 55 °C)
#: and warm (Cornell's "40 or 50C within two to three days"), °C.
HOT_C = 55.0
WARM_C = 50.0

#: The engine's bounds: the heap's volume, m³; the air, °C; the food's share.
VOLUME_M3 = (0.1, 8.0)
AIR_C = (-10.0, 35.0)
FOOD_SHARE = (0.1, 0.8)

DAY_S = 86400.0


@dataclass(frozen=True)
class Heap:
    """The heap as the page builds it: a cubic metre, in air of 15 °C, half its dry matter food."""

    #: V: the heap's volume.
    volume_m3: float = 1.0
    #: T_a: the air round it, and the heap's temperature as built.
    air_c: float = 15.0
    #: s: the share of its dry matter the microbes can eat.
    food: float = 0.5

    def __post_init__(self) -> None:
        _within(self.volume_m3, VOLUME_M3, "the heap is 0.1 to 8 cubic metres")
        _within(self.air_c, AIR_C, "the air is −10 to 35 °C")
        _within(self.food, FOOD_SHARE, "the food is a tenth to four fifths of the dry matter")


def _within(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


def radius_m(heap: Heap) -> float:
    """``R = (3V/(2π))^(1/3)``: the hemisphere's radius."""
    return (3 * heap.volume_m3 / (2 * math.pi)) ** (1 / 3)


def surface_m2(heap: Heap) -> float:
    """``A = 2πR²``: the dome the heap loses its heat through."""
    return 2 * math.pi * radius_m(heap) ** 2


def core_m3(heap: Heap) -> float:
    """The core inside the cool rim, a hemisphere of ``R − 0.15 m``."""
    inner = radius_m(heap) - RIM_M
    return 2 * math.pi * inner**3 / 3


def food_kg_m3(heap: Heap) -> float:
    """``s·ρ·(1 − w)``: the food in a cubic metre."""
    return heap.food * DENSITY_KG_M3 * (1 - WATER_SHARE)


def heat_capacity_j_k(heap: Heap) -> float:
    """The core's heat capacity, its water's and its dry matter's."""
    per_kg = WATER_SHARE * WATER_J_KG_K + (1 - WATER_SHARE) * DRY_J_KG_K
    return core_m3(heap) * DENSITY_KG_M3 * per_kg


def rate_factor(temp_c: float) -> float:
    """Rosso's cardinal temperature model with inflection: ``(T − T_max)(T −
    T_min)² / ((T_opt − T_min)·((T_opt − T_min)(T − T_opt) − (T_opt − T_max)(T_opt
    + T_min − 2T)))``, naught outside ``T_min`` to ``T_max``."""
    if not math.isfinite(temp_c):
        raise ValueError("a temperature is a number")
    if temp_c <= T_MIN_C or temp_c >= T_MAX_C:
        return 0.0
    span = T_OPT_C - T_MIN_C
    below = (temp_c - T_MAX_C) * (temp_c - T_MIN_C) ** 2
    return below / (span * (span * (temp_c - T_OPT_C) - (T_OPT_C - T_MAX_C) * (T_OPT_C + T_MIN_C - 2 * temp_c)))


def rate_per_s(temp_c: float) -> float:
    """``k·f(T)``: the share of its food the microbes eat a second at ``temp_c``."""
    return RATE_PER_DAY / DAY_S * rate_factor(temp_c)


def production_w(temp_c: float, food_kg: float) -> float:
    """``H·k·f(T)·B``: the heat the microbes make on ``food_kg`` of food."""
    return HEAT_J_KG * rate_per_s(temp_c) * food_kg


def loss_w(heap: Heap, temp_c: float) -> float:
    """``U·A·(T − T_a)``: the heat the core loses through the heap's surface."""
    return LOSS_W_M2_K * surface_m2(heap) * (temp_c - heap.air_c)


@dataclass(frozen=True)
class State:
    """The core's temperature, °C, and the food left in the core and in the rim, kg."""

    temp_c: float
    core_kg: float
    rim_kg: float


def built(heap: Heap) -> State:
    """The heap as built: at the air's temperature, all its food in it."""
    food = food_kg_m3(heap)
    core = core_m3(heap)
    return State(temp_c=heap.air_c, core_kg=food * core, rim_kg=food * (heap.volume_m3 - core))


def _slopes(heap: Heap, temp: float, core: float, rim: float) -> tuple[float, float, float]:
    """``C·dT/dt = H·k·f(T)·B_c − U·A·(T − T_a)``, ``dB_c/dt = −k·f(T)·B_c``,
    ``dB_r/dt = −k·f(T_a)·B_r``."""
    eat = rate_per_s(temp) * core
    heat = (HEAT_J_KG * eat - loss_w(heap, temp)) / heat_capacity_j_k(heap)
    return heat, -eat, -rate_per_s(heap.air_c) * rim


def advance(heap: Heap, s: State, h: float = STEP_S) -> State:
    """One classical Runge–Kutta step of ``h`` seconds."""
    if not (math.isfinite(h) and 0 < h <= STEP_S):
        raise ValueError("a step is more than naught and at most an hour")
    a = _slopes(heap, s.temp_c, s.core_kg, s.rim_kg)
    b = _slopes(heap, s.temp_c + h / 2 * a[0], s.core_kg + h / 2 * a[1], s.rim_kg + h / 2 * a[2])
    c = _slopes(heap, s.temp_c + h / 2 * b[0], s.core_kg + h / 2 * b[1], s.rim_kg + h / 2 * b[2])
    d = _slopes(heap, s.temp_c + h * c[0], s.core_kg + h * c[1], s.rim_kg + h * c[2])
    return State(
        temp_c=s.temp_c + h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]),
        core_kg=s.core_kg + h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1]),
        rim_kg=s.rim_kg + h / 6 * (a[2] + 2 * b[2] + 2 * c[2] + d[2]),
    )


def turned(heap: Heap, s: State) -> State:
    """The heap turned: core and rim mixed, each with the heap's mean food; the
    core's heat shared with the rim, which loses it to the air."""
    share = core_m3(heap) / heap.volume_m3
    food = s.core_kg + s.rim_kg
    return State(
        temp_c=heap.air_c + share * (s.temp_c - heap.air_c),
        core_kg=share * food,
        rim_kg=(1 - share) * food,
    )


#: The steady temperature's scan, K, and its bracket's halvings.
SCAN_K = 0.1
HALVINGS = 60


def steady_c(heap: Heap) -> float:
    """The lowest temperature above the air's where a core full of food makes
    as much heat as the heap loses: where a heap that does not run out of food
    would settle, the hottest this one can get. The air's temperature itself
    where the microbes do nothing in it."""
    full = built(heap).core_kg

    def gains(temp: float) -> bool:
        return production_w(temp, full) > loss_w(heap, temp)

    if not gains(heap.air_c + 1e-9):
        return heap.air_c
    lo = heap.air_c + 1e-9
    while gains(lo + SCAN_K):
        lo += SCAN_K
    hi = lo + SCAN_K
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if gains(mid):
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


@dataclass(frozen=True)
class CompostFigures:
    #: The heap's radius, its dome, its surface for each cubic metre, the core's share.
    radius_m: float
    surface_m2: float
    surface_per_m3: float
    core_share: float
    #: The hottest a core full of food could hold.
    steady_c: float
    #: The hottest hour and its day.
    peak_c: float
    peak_d: float
    #: The days at 55 °C or more; the day it first reaches 50 °C, None where never.
    hot_d: float
    warm_d: float | None
    #: The most heat the core makes, W; the oxygen it takes then, g a kilogram
    #: of the core's organic matter an hour.
    most_w: float
    uptake_g_kg_h: float
    #: The share of the heap's food eaten in twelve weeks; the heat that set free, J.
    eaten: float
    heat_j: float


@dataclass(frozen=True)
class CompostRun:
    #: The samples, every six hours: the day, the core's temperature, the share
    #: of the heap's food left in it.
    day: tuple[float, ...]
    temp_c: tuple[float, ...]
    food_left: tuple[float, ...]
    #: The turnings, at whole hours, in days.
    turns: tuple[float, ...]
    figures: CompostFigures


def _hours(turns: tuple[float, ...]) -> tuple[int, ...]:
    """The turnings at whole hours, in order; refused past the run or too many."""
    if len(turns) > MOST_TURNS:
        raise ValueError(f"a heap is turned at most {MOST_TURNS} times")
    for t in turns:
        if not (math.isfinite(t) and 0 <= t <= DAYS):
            raise ValueError(f"a turning is on a day from naught to {DAYS}")
    return tuple(sorted(round(t * 24) for t in turns))


def _warm_d(before: float, after: float, hour: int) -> float:
    """Where the core passes 50 °C between the hour before ``hour`` and ``hour``, on a straight line."""
    return (hour - 1 + (WARM_C - before) / (after - before)) / 24


def run(heap: Heap, turns: tuple[float, ...] = ()) -> CompostRun:
    """The heap from the air's temperature for twelve weeks, turned at ``turns`` (days)."""
    hours = _hours(turns)
    s = built(heap)
    start_kg = s.core_kg + s.rim_kg
    days, temps, left = [0.0], [s.temp_c], [1.0]
    peak, peak_h, hot_h, warm, most = s.temp_c, 0, 0, None, production_w(s.temp_c, s.core_kg)
    for hour in range(1, DAYS * 24 + 1):
        for _ in range(hours.count(hour - 1)):
            s = turned(heap, s)
        before = s.temp_c
        s = advance(heap, s)
        most = max(most, production_w(s.temp_c, s.core_kg))
        if s.temp_c > peak:
            peak, peak_h = s.temp_c, hour
        hot_h += s.temp_c >= HOT_C
        if warm is None and s.temp_c >= WARM_C:
            warm = _warm_d(before, s.temp_c, hour)
        if hour % SAMPLE_EVERY == 0:
            days.append(hour / 24)
            temps.append(s.temp_c)
            left.append((s.core_kg + s.rim_kg) / start_kg)
    eaten = 1 - (s.core_kg + s.rim_kg) / start_kg
    organic = core_m3(heap) * DENSITY_KG_M3 * (1 - WATER_SHARE)
    figures = CompostFigures(
        radius_m=radius_m(heap),
        surface_m2=surface_m2(heap),
        surface_per_m3=surface_m2(heap) / heap.volume_m3,
        core_share=core_m3(heap) / heap.volume_m3,
        steady_c=steady_c(heap),
        peak_c=peak,
        peak_d=peak_h / 24,
        hot_d=hot_h / 24,
        warm_d=warm,
        most_w=most,
        uptake_g_kg_h=most / HEAT_J_KG * OXYGEN_KG_KG * 1000 * 3600 / organic,
        eaten=eaten,
        heat_j=eaten * start_kg * HEAT_J_KG,
    )
    return CompostRun(
        day=tuple(days), temp_c=tuple(temps), food_left=tuple(left), turns=tuple(h / 24 for h in hours), figures=figures
    )


def figures(heap: Heap, turns: tuple[float, ...] = ()) -> CompostFigures:
    """The page's numbers for ``heap`` turned at ``turns``."""
    return run(heap, turns).figures
