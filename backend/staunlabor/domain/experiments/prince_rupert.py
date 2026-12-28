"""The glass drop that a hammer leaves whole and a nip at the tail bursts: how the quench squeezes its skin and pulls its core, and how deep
a crack may go in the head and in the tail (the page ``glasstear``).

**The head is a ball** of :data:`HOT_C`, dropped into water of :data:`WATER_C` that takes heat from its surface in proportion to the
difference in temperature (:func:`quench`): heat conduction in a sphere, sixty shells, implicit steps in time.

**It freezes at once at one temperature** (:data:`FREEZE_C`): warmer glass flows, so it carries pressure but no shape; colder glass is an
elastic solid. This is the instant freezing of Bartenev's theory of tempered panes (A. Aronen, *Modelling of Deformations and Stresses in
Glass Tempering*, Tampere 2012, § 1), here for a ball. Molten glass shrinks :data:`MELT_SHRINKS` times as much per degree as solid glass
(Aronen, § 3). In every step the frozen shell and the melt inside it must keep fitting each other, which gives the step's stresses in closed
form (Timoshenko and Goodier's sphere with a temperature that depends on the radius only); they add up over the steps. The page's stress is
the one along the surface, pull positive, squeeze negative.

**The squeezed skin** ends where that stress is naught. In the head that depth is read off the computed stress. For the tail, a rod, the slow
quench's limit is taken: its temperature falls off as a parabola, and the stress along it changes sign at ``1/√2`` of the radius
(:data:`ROD_SHARE`), whatever the cooling. That is exact for a melt that shrinks as the glass does, and an estimate here. A crack that ends in the skin is held shut; one that reaches the core runs through the whole drop
(:data:`CRACK_M_S`, measured by Gusenkova and others, arXiv:1602.06801).

**What it leaves out.** That glass near its freezing point still creeps, and that the ways it freezes depend on the pace; the voids that open
in the core of real drops and take part of its pull away; the steam film, which makes the cooling uneven in time; the drop's true shape; heat
radiated; that a hammer's cracks tend to run along the surface; how deep a given blow cuts and into how many pieces the drop falls. The
cooling's strength is a slider because no measurement for these drops was found.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Soda-lime glass (EN 572-1 in Aronen's table 2.2): 1/K, MPa, –, kg/m³, J/(kg·K), W/(m·K), and what a pane bears when bent, MPa.
EXPANSION = 9e-6
YOUNG_MPA = 70_000.0
POISSON = 0.2
DENSITY = 2500.0
HEAT_CAPACITY = 720.0
CONDUCTIVITY = 1.0
BENDING_MPA = 45.0
#: How many times as much the melt shrinks per degree.
MELT_SHRINKS = 3.0
#: The melt as it meets the water, the water, and where the glass freezes, °C.
HOT_C = 1000.0
WATER_C = 20.0
FREEZE_C = 564.0
#: How fast the break runs, m/s (soda-lime glass quenched in cold water), and how long the drop is with its tail, mm.
CRACK_M_S = 2084.0
LENGTH_MM = 100.0
#: The skin's share of a slowly quenched rod's thickness.
ROD_SHARE = (1 - 1 / math.sqrt(2)) / 2

#: The shells, the time steps, how many steps lie between two kept moments, and the share of the heat left at the end.
SHELLS = 60
STEPS = 600
KEEP = 5
REST = 1e-4

#: The page's ends: the head's and the tail's thickness, mm, the cooling, W/(m²·K), and the crack's depth, mm.
HEAD = (5.0, 15.0)
TAIL = (0.5, 3.0)
COOLING = (100.0, 3000.0)
DEPTH = (0.05, 3.0)


@dataclass(frozen=True)
class Setup:
    #: The head's and the tail's thickness, mm.
    head_mm: float = 10.0
    tail_mm: float = 1.0
    #: The heat the water takes per m² and degree, W/(m²·K).
    cooling: float = 700.0
    #: How deep the crack goes, mm.
    depth_mm: float = 0.3

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the head, mm,", self.head_mm, HEAD),
            ("the tail, mm,", self.tail_mm, TAIL),
            ("the cooling, W/(m²·K),", self.cooling, COOLING),
            ("the crack, mm,", self.depth_mm, DEPTH),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} is from {least:g} to {most:g}")


@dataclass(frozen=True)
class Moment:
    #: Seconds since the drop met the water.
    seconds: float
    #: The shells' temperatures, °C, and stresses along the surface, MPa, from the middle outwards.
    temps_c: tuple[float, ...]
    stress_mpa: tuple[float, ...]
    #: The stress at the very surface.
    surface_mpa: float


@dataclass(frozen=True)
class Quench:
    moments: tuple[Moment, ...]
    #: When the middle froze, s.
    frozen_s: float


#: The shells' inner and outer edges and middles as shares of the radius, and their volumes over 4π.
_EDGES = tuple(i / SHELLS for i in range(SHELLS + 1))
_MIDDLES = tuple((i + 0.5) / SHELLS for i in range(SHELLS))
_VOLUMES = tuple((_EDGES[i + 1] ** 3 - _EDGES[i] ** 3) / 3 for i in range(SHELLS))


def _cooled(temps: list[float], step: float, biot: float) -> list[float]:
    """The shells' temperatures one implicit step later; ``step`` in units of R²/κ."""
    last = SHELLS - 1
    out = step / (1 / biot + 0.5 / SHELLS)
    upper, right = [0.0] * SHELLS, [0.0] * SHELLS
    for i in range(SHELLS):
        inner = step * _EDGES[i] ** 2 * SHELLS
        outer = step * _EDGES[i + 1] ** 2 * SHELLS if i < last else 0.0
        loss = out if i == last else 0.0
        before, given = (upper[i - 1], right[i - 1]) if i else (0.0, 0.0)
        pivot = _VOLUMES[i] + inner + outer + loss + inner * before
        upper[i] = -outer / pivot
        right[i] = (_VOLUMES[i] * temps[i] + loss * WATER_C + inner * given) / pivot
    for i in range(last - 1, -1, -1):
        right[i] -= upper[i] * right[i + 1]
    return right


def _add_stress(radial: list[float], hoop: list[float], change: list[float], solid: int) -> None:
    """Adds one step's stresses: the shells from ``solid`` on are frozen, those inside are melt, all have changed by ``change`` kelvins."""
    if solid == SHELLS:
        return
    stretch, shear = YOUNG_MPA / (1 - 2 * POISSON), 2 * YOUNG_MPA / (1 + POISSON)
    heat = 2 * EXPANSION * YOUNG_MPA / (1 - POISSON)
    # The integral of the change over the frozen volume, up to each shell's middle.
    whole, upto = 0.0, [0.0] * SHELLS
    for i in range(solid, SHELLS):
        upto[i] = whole + change[i] * (_MIDDLES[i] ** 3 - _EDGES[i] ** 3) / 3
        whole += change[i] * _VOLUMES[i]
    bend, melt = 0.0, 0.0
    if solid:
        # At the front, shell and melt move together and press on each other equally. ``stretch`` is also three times the melt's bulk
        # modulus: the melt is taken to be as stiff against pressure as the solid.
        front = _EDGES[solid] ** 3
        shrunk = 3 * sum(change[i] * _VOLUMES[i] for i in range(solid))
        bend = stretch * MELT_SHRINKS * EXPANSION * shrunk / (shear + stretch)
        melt = heat * whole + shear * bend * (1 - 1 / front)
    # The surface is free.
    even = heat * whole + shear * bend
    for i in range(solid):
        radial[i] += melt
        hoop[i] += melt
    for i in range(solid, SHELLS):
        cube = _MIDDLES[i] ** 3
        radial[i] += even - (shear * bend + heat * upto[i]) / cube
        hoop[i] += even + (shear * bend + heat * upto[i]) / cube / 2 - heat / 2 * change[i]


def _surface(hoop: list[float], solid: int) -> float:
    """The stress at the very surface, carried on in a straight line from the two outermost shells."""
    return 1.5 * hoop[-1] - 0.5 * hoop[-2] if solid <= SHELLS - 2 else hoop[-1]


def quench(head_mm: float, cooling: float) -> Quench:
    """The head from the moment it meets the water until it is as cold: its temperatures and stresses, moment by moment."""
    radius = head_mm / 2000
    biot = cooling * radius / CONDUCTIVITY
    unit_s = radius**2 * DENSITY * HEAT_CAPACITY / CONDUCTIVITY
    # About how fast the heat goes, between a slow quench (3·Bi) and a boundless one (π²): the steps are even in what is left of it.
    pace = 1 / (1 / (3 * biot) + 1 / math.pi**2)
    temps, radial, hoop = [HOT_C] * SHELLS, [0.0] * SHELLS, [0.0] * SHELLS
    moments = [Moment(0.0, tuple(temps), tuple(hoop), 0.0)]
    solid, time, frozen_s = SHELLS, 0.0, 0.0
    for n in range(1, STEPS + 1):
        after = -math.log(1 - (1 - REST) * n / STEPS) / pace
        cooler = _cooled(temps, after - time, biot)
        while solid and cooler[solid - 1] <= FREEZE_C:
            solid -= 1
            if solid == 0:
                share = (temps[0] - FREEZE_C) / (temps[0] - cooler[0])
                frozen_s = unit_s * (time + share * (after - time))
        _add_stress(radial, hoop, [new - old for new, old in zip(cooler, temps, strict=True)], solid)
        temps, time = cooler, after
        if n % KEEP == 0:
            moments.append(Moment(unit_s * time, tuple(temps), tuple(hoop), _surface(hoop, solid)))
    return Quench(tuple(moments), frozen_s)


def skin_mm(head_mm: float, cold: Moment) -> float:
    """How deep the squeeze reaches: from the surface to where the stress is naught, read off between two shells."""
    i = SHELLS - 1
    while cold.stress_mpa[i] < 0:
        i -= 1
    pulled, squeezed = cold.stress_mpa[i], cold.stress_mpa[i + 1]
    return head_mm / 2 * (1 - _MIDDLES[i] - pulled / (pulled - squeezed) / SHELLS)


@dataclass(frozen=True)
class DropFigures:
    #: The squeeze at the head's surface and the pull in its middle, MPa.
    squeeze_mpa: float
    pull_mpa: float
    #: How deep the squeeze reaches in the head and in the tail, mm.
    head_skin_mm: float
    tail_skin_mm: float
    #: Whether the crack reaches the pulled core.
    head_bursts: bool
    tail_bursts: bool
    #: The pull from outside that the head's skin bears before a flaw in it opens, MPa.
    bears_mpa: float
    #: When the middle froze, s, and how long the break needs from the tail's end to the head's, µs.
    frozen_s: float
    burst_us: float


def figures(s: Setup, cooled: Quench) -> DropFigures:
    """The page's numbers for ``s``, whose head cooled as ``cooled``."""
    cold = cooled.moments[-1]
    head, tail = skin_mm(s.head_mm, cold), ROD_SHARE * s.tail_mm
    return DropFigures(
        squeeze_mpa=-cold.surface_mpa,
        pull_mpa=cold.stress_mpa[0],
        head_skin_mm=head,
        tail_skin_mm=tail,
        head_bursts=s.depth_mm >= head,
        tail_bursts=s.depth_mm >= tail,
        bears_mpa=BENDING_MPA - cold.surface_mpa,
        frozen_s=cooled.frozen_s,
        burst_us=1000 * LENGTH_MM / CRACK_M_S,
    )
