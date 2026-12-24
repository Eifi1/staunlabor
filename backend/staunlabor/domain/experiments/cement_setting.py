"""Why concrete gets hard: cement reacts with water, and warms itself while it does.

Two things made of the same mix. **The test cube** lies in water as warm as the
room and is taken out and dried after some days, or never: it hardens under
water, and stops where it dries ("hydraulic cement does not set by drying out",
English Wikipedia, "Cement"; its "Portland cement": strength rises "as long as
water is available", and drying out "causes strength growth to stop"). **The
wall** stands beside it, some centimetres to metres thick, in its formwork, and
its middle gets warm.

**The reaction** (:func:`degree`). The share of the cement that has reacted
after an equivalent age ``t_e`` is ``α = α_u·exp(−(τ/t_e)^β)`` with the ceiling
``α_u = 1.031·w/(0.194 + w)``, ``w`` the mass of water to a mass of cement, as
Miarka, Kytýř, Koudelka and Bílek (*Cement and Concrete Composites* 154, 105736,
2024, eqs. 5 and 6) write Schindler's model. ``τ`` = 16.88 h, ``β`` = 0.719, the
activation energy 41,977 J/mol and the heat of 513 J/g are the ones their table
5 gives for a common cement (type I, source B, measured at ``w`` = 0.50).

**The temperature's part** (:func:`rate`). An hour at ``T`` counts as
``exp(E/R·(1/T_r − 1/T))`` hours at 20 °C (Arrhenius; Klemczak and Batog, *J.
Therm. Anal. Calorim.* 123, 2016, eqs. 1 and 7).

**The water** (:func:`bound_kg`). Powers' model in Bentz and others' numbers
(*Concrete International*, November 2009): each gram of cement that reacts binds
0.23 g of water in the solid and holds 0.19 g in the gel's pores. What is left
fills the coarser, capillary pores.

**The strength** (:func:`strength_mpa`). Their gel-space ratio ``X =
0.68·α/(0.32·α + w)``, the share of the room between the grains that gel fills,
and their fit to concretes kept in lime water, ``f = 75.75·X^2.677`` MPa.

**The wall** (:func:`course`). ``ρ·c·∂T/∂t = k·∂²T/∂x² + H·C·∂α/∂t`` across the
wall, each spot with its own age; both faces lose ``h·(T − T_a)``. ``k``, ``c``
and ``ρ`` from Siew, Puapansawat and Wu (*ANZIAM J.* 44 (E), C705, 2003), ``h``
through 18 mm of plywood in a wind from Šavija and Schlangen (*Constr. Build.
Mater.* 126, 332, 2016). Half the wall in :data:`CELLS` cells, steps of
:data:`STEP_H`: the heat set free in a step by the age it adds at the
temperature it begins with, the conduction implicit (Thomas's sweep), so that no
step is too long to be stable.

**What it leaves out.** Drying as a process: here the reaction stops at once
where the cube is taken out, while a real one dries slowly from its skin and goes on
inside. A wall's drying, its reinforcement, its ground and its ends; formwork
that is taken off; the sun. The first hours' chemistry (the rest before the
setting). That concrete cured hot ends up somewhat weaker: here warmth only
hurries. The ceiling is an average over cements: the measured one of this very
cement was 0.887, not the formula's 0.743. That makes the cube clearly weaker than real concrete: 32.0 MPa after 28
days at ``w`` = 0.40, where the tests behind the fit measured 47.3 (Bentz et al., table 2, cement C0). Even with more
water than Powers' 0.42 the ceiling stays under one. Stresses and cracks.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The ceiling's two numbers (Miarka et al. 2024, eq. 6).
CEILING = 1.031
CEILING_HALF = 0.194
#: The cement (their table 5, type I, source B): h, 1, J/mol, J/kg.
TAU_H = 16.88
BETA = 0.719
ENERGY_J_MOL = 41_977.0
HEAT_J_KG = 513_000.0
#: The gas constant, J/(mol·K); the reference, °C; the zero of °C, K.
GAS = 8.314
REFERENCE_C = 20.0
ZERO_K = 273.15
#: Water to a unit of cement reacted: in the solid, in the gel's pores (Bentz et al. 2009).
SOLID_WATER = 0.23
GEL_WATER = 0.19
#: The gel-space ratio's two numbers and the fit to concretes (the same).
GEL_ROOM = 0.68
GEL_GROWTH = 0.32
FULL_MPA = 75.75
POWER = 2.677
#: The concrete: cement, kg/m³ (Ballim 2018's mix); conductivity, W/(m·K); heat, J/(kg·K); density, kg/m³.
CEMENT_KG_M3 = 300.0
K_W_M_K = 2.0
C_J_KG_K = 1006.0
RHO_KG_M3 = 2370.0
#: The faces' heat transfer through 18 mm of plywood, W/(m²·K).
FACE_W_M2_K = 7.0

#: The clock's end, h: the 28 days concrete is tested at. The wall's step, h; half the wall's cells.
END_H = 672.0
STEP_H = 0.5
CELLS = 20

#: The engine's bounds.
WATER = (0.3, 0.7)
THICK_M = (0.1, 4.0)
AIR_C = (5.0, 35.0)
WET_D = (1.0, 28.0)


@dataclass(frozen=True)
class Setup:
    """The page's start: half as much water as cement, a wall a metre thick, 20 °C, the cube in water throughout."""

    #: w: water to cement, by mass.
    water: float = 0.5
    #: The wall's thickness, m.
    thick_m: float = 1.0
    #: The air's, the water's and the fresh concrete's temperature, °C.
    air_c: float = 20.0
    #: Days the cube lies in water before it is dried; 28: throughout.
    wet_d: float = 28.0

    def __post_init__(self) -> None:
        _within(self.water, WATER, "the water is 0.3 to 0.7 of the cement")
        _within(self.thick_m, THICK_M, "the wall is 10 cm to 4 m thick")
        _within(self.air_c, AIR_C, "the air is 5 to 35 °C")
        _within(self.wet_d, WET_D, "the cube lies in water for 1 to 28 days")


def _within(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


def ceiling(water: float) -> float:
    """``α_u = 1.031·w/(0.194 + w)``: the share of the cement that can react."""
    return CEILING * water / (CEILING_HALF + water)


def degree(water: float, age_h: float) -> float:
    """``α = α_u·exp(−(τ/t_e)^β)``: the share that has reacted at an equivalent age."""
    if age_h <= 0:
        return 0.0
    return ceiling(water) * math.exp(-((TAU_H / age_h) ** BETA))


def rate(temp_c: float) -> float:
    """``exp(E/R·(1/T_r − 1/T))``: how many hours at 20 °C an hour at ``temp_c`` counts for."""
    return math.exp(ENERGY_J_MOL / GAS * (1 / (REFERENCE_C + ZERO_K) - 1 / (temp_c + ZERO_K)))


def strength_mpa(water: float, reacted: float) -> float:
    """``f = 75.75·X^2.677`` with the gel-space ratio ``X = 0.68·α/(0.32·α + w)``."""
    return FULL_MPA * (GEL_ROOM * reacted / (GEL_GROWTH * reacted + water)) ** POWER


def bound_kg(reacted: float) -> tuple[float, float]:
    """The water in a cubic metre's solid and in its gel's pores, kg."""
    return SOLID_WATER * reacted * CEMENT_KG_M3, GEL_WATER * reacted * CEMENT_KG_M3


@dataclass(frozen=True)
class CubeNow:
    """The cube at a moment: the share reacted, its strength, and where a cubic metre's water is, kg."""

    reacted: float
    strength_mpa: float
    solid_kg: float
    gel_kg: float
    free_kg: float


def cube(setup: Setup, t_h: float) -> CubeNow:
    """The test cube ``t_h`` hours after mixing, as warm as its water; the reaction stops when it is dried."""
    if not (math.isfinite(t_h) and t_h >= 0):
        raise ValueError("a moment is naught or more hours after mixing")
    wet = t_h if setup.wet_d >= WET_D[1] else min(t_h, 24 * setup.wet_d)
    reacted = degree(setup.water, rate(setup.air_c) * wet)
    solid, gel = bound_kg(reacted)
    return CubeNow(
        reacted=reacted,
        strength_mpa=strength_mpa(setup.water, reacted),
        solid_kg=solid,
        gel_kg=gel,
        free_kg=setup.water * CEMENT_KG_M3 - solid - gel,
    )


@dataclass(frozen=True)
class Course:
    """The wall every :data:`STEP_H` hours: ``temps[i]`` from the middle (0) to the face (:data:`CELLS`), °C."""

    temps: tuple[tuple[float, ...], ...]


def _swept(right: list[float], side: float, ends: tuple[float, float]) -> list[float]:
    """Thomas's sweep: each inner node ``(1 + 2s)·T_i − s·(T_{i−1} + T_{i+1})``, the middle's
    mirror and the face's half cell doubled; ``ends`` the first and the last diagonal."""
    last = len(right) - 1
    upper = [-2 * side / ends[0]]
    held = [right[0] / ends[0]]
    for i in range(1, last + 1):
        below = -2 * side if i == last else -side
        pivot = (ends[1] if i == last else 1 + 2 * side) - below * upper[i - 1]
        upper.append(-side / pivot)
        held.append((right[i] - below * held[i - 1]) / pivot)
    for i in range(last - 1, -1, -1):
        held[i] -= upper[i] * held[i + 1]
    return held


def course(setup: Setup) -> Course:
    """The wall's temperatures over the 28 days."""
    dx = setup.thick_m / 2 / CELLS
    dt = STEP_H * 3600
    side = K_W_M_K * dt / (RHO_KG_M3 * C_J_KG_K * dx * dx)
    face = 2 * FACE_W_M2_K * dt / (RHO_KG_M3 * C_J_KG_K * dx)
    ends = (1 + 2 * side, 1 + 2 * side + face)
    warming = HEAT_J_KG * CEMENT_KG_M3 / (RHO_KG_M3 * C_J_KG_K)
    temps = [setup.air_c] * (CELLS + 1)
    ages = [0.0] * (CELLS + 1)
    reacted = [0.0] * (CELLS + 1)
    out = [tuple(temps)]
    for _ in range(round(END_H / STEP_H)):
        right = []
        for i in range(CELLS + 1):
            ages[i] += rate(temps[i]) * STEP_H
            now = degree(setup.water, ages[i])
            right.append(temps[i] + warming * (now - reacted[i]))
            reacted[i] = now
        right[CELLS] += face * setup.air_c
        temps = _swept(right, side, ends)
        out.append(tuple(temps))
    return Course(temps=tuple(out))


@dataclass(frozen=True)
class ConcreteFigures:
    #: The cube at 28 days, and one that stayed in water throughout, MPa.
    end: CubeNow
    wet_mpa: float
    #: The wall's middle at its warmest: °C, when, and how much warmer than the face then.
    peak_c: float
    peak_h: float
    gap_k: float
    #: The rise of a wall that loses no heat, once all that can react has.
    most_rise_k: float


def figures(setup: Setup, wall: Course) -> ConcreteFigures:
    """The page's numbers for ``setup`` and its wall's course."""
    warmest = max(range(len(wall.temps)), key=lambda i: wall.temps[i][0])
    at = wall.temps[warmest]
    return ConcreteFigures(
        end=cube(setup, END_H),
        wet_mpa=strength_mpa(setup.water, degree(setup.water, rate(setup.air_c) * END_H)),
        peak_c=at[0],
        peak_h=warmest * STEP_H,
        gap_k=at[0] - at[CELLS],
        most_rise_k=HEAT_J_KG * CEMENT_KG_M3 * ceiling(setup.water) / (RHO_KG_M3 * C_J_KG_K),
    )
