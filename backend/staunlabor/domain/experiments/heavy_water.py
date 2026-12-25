"""An ice cube of heavy water in a glass (the page ``heavywater``): it sinks, floats or hangs in between.

In heavy water both hydrogen atoms of the molecule carry a neutron more. The molecule is 11 % heavier and takes almost
the same room, in the liquid as in the crystal. Ice is a twelfth lighter than its water; the neutrons weigh more than that.

**The densities** (:func:`figures`). Four measured ones, as Maitra and Zare print them (*Resonance*, May 2016, 453): water 999.84
and its ice 916.72 kg/m³ at 0 °C, heavy water 1105.46 and its ice 1017.5 kg/m³ at about 3.8 °C, where it melts. In
between, a share ``x`` of heavy water mixed into ordinary water: the molar mass and the molar volume both run straight from
the one to the other, ``ρ(x) = M(x)/V(x)``. For the mass that is exact, for the volume it is this model's assumption.

**Which molecules there are.** The hydrogen atoms change partners all the time, so in a mixture most heavy atoms sit in HDO,
one heavy and one light. With a share ``d`` of heavy atoms, drawn by chance, ``2·d·(1 − d)`` of the molecules are HDO and
``d²`` D₂O. Ordinary water is the reference water of Vienna, 155.76 heavy atoms in a million (Wikipedia).

**The way** (:func:`depth_m`). The cube is let go in the middle of the glass. It is pushed by its weight less that of the
water it displaces, braked by ``½·ρ·c·a²·v²``, and drags half its volume of water along: ``v = v∞·tanh(t/τ)``, so the way is
``v∞·τ·ln cosh(t/τ)``. The coefficients (1.05 and 0.5) are chosen, so the speed is a rough one.

**What it leaves out.** Melting, which makes a heavy cube rise again on its own heavy meltwater (Maitra and Zare); the change
of density with temperature; bobbing at the surface; turning over; air bubbles in the ice; heavy oxygen.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: g/mol of ordinary and of heavy water.
LIGHT_G_MOL = 18.01528
HEAVY_G_MOL = 20.0276
#: kg/m³: water and ice at 0 °C, heavy water and heavy ice at about 3.8 °C.
WATER_KG_M3 = 999.84
ICE_KG_M3 = 916.72
HEAVY_WATER_KG_M3 = 1105.46
HEAVY_ICE_KG_M3 = 1017.5
#: Heavy hydrogen atoms among all of ordinary water's.
NATURAL = 155.76e-6

GRAVITY_M_S2 = 9.81
#: The cube's edge and the water's depth, m; the cube's middle starts at half the depth.
EDGE_M = 0.03
DEPTH_M = 0.12
#: The drag of a cube, and the water it drags along as a share of its volume.
DRAG = 1.05
ADDED = 0.5
#: Closer than this, kg/m³, the cube all but hangs in the water.
BALANCED_KG_M3 = 0.1
#: The clock runs so long, s.
MOST_S = 10.0


@dataclass(frozen=True)
class Glass:
    #: The share of heavy water in the cube, %; the rest is ordinary water.
    cube_pct: float = 100.0
    #: The share of heavy water in the glass, %.
    glass_pct: float = 0.0

    def __post_init__(self) -> None:
        for share in (self.cube_pct, self.glass_pct):
            if not (math.isfinite(share) and 0 <= share <= 100):
                raise ValueError("a share of heavy water is 0 to 100 %")


@dataclass(frozen=True)
class HeavywaterFigures:
    cube_kg_m3: float
    glass_kg_m3: float
    #: floats, hovers or sinks.
    fate: str
    #: The share of the cube under water once it is at rest, %.
    submerged_pct: float
    #: The cube's mass, and what a balance under water would show, below naught if it pulls up, g.
    cube_g: float
    pull_g: float
    #: The share of heavy water with which a cube would hang in this glass, %; none if even a pure one floats.
    hover_pct: float | None
    #: The cube's molecules with one heavy hydrogen atom and with two, %.
    hdo_pct: float
    d2o_pct: float
    #: Litres of ordinary water that hold as many heavy hydrogen atoms as the cube.
    water_l: float
    #: The speed the cube tends to, m/s, and the seconds it takes from the middle; none if nothing moves it.
    speed_m_s: float
    arrive_s: float | None


def _molar_g(share: float) -> float:
    return LIGHT_G_MOL + share * (HEAVY_G_MOL - LIGHT_G_MOL)


def _density(share: float, light: float, heavy: float) -> float:
    """kg/m³ of the mixture whose molar mass and molar volume run straight between the two."""
    volume = (1 - share) * LIGHT_G_MOL / light + share * HEAVY_G_MOL / heavy
    return _molar_g(share) / volume


def _hover_pct(glass_kg_m3: float) -> float | None:
    """The share at which ice is as dense as the water: the straight lines' crossing."""
    light = LIGHT_G_MOL / ICE_KG_M3
    heavy = HEAVY_G_MOL / HEAVY_ICE_KG_M3
    share = (glass_kg_m3 * light - LIGHT_G_MOL) / (HEAVY_G_MOL - LIGHT_G_MOL - glass_kg_m3 * (heavy - light))
    return 100 * share if share <= 1 else None


def _way(cube_kg_m3: float, glass_kg_m3: float) -> tuple[float, float, float]:
    """The speed the cube tends to, m/s, the seconds it takes to get there, and how deep its middle is at rest, m."""
    apart = cube_kg_m3 - glass_kg_m3
    if apart == 0:
        return 0.0, 0.0, DEPTH_M / 2
    pull = abs(apart) * GRAVITY_M_S2
    speed = math.sqrt(2 * pull * EDGE_M / (glass_kg_m3 * DRAG))
    rest = DEPTH_M - EDGE_M / 2 if apart > 0 else EDGE_M * (cube_kg_m3 / glass_kg_m3 - 0.5)
    return speed, (cube_kg_m3 + ADDED * glass_kg_m3) * speed / pull, rest


def _densities(glass: Glass) -> tuple[float, float]:
    cube = _density(glass.cube_pct / 100, ICE_KG_M3, HEAVY_ICE_KG_M3)
    return cube, _density(glass.glass_pct / 100, WATER_KG_M3, HEAVY_WATER_KG_M3)


def depth_m(glass: Glass, t: float) -> float:
    """How deep the cube's middle is ``t`` seconds after it was let go."""
    if not (math.isfinite(t) and 0 <= t <= MOST_S):
        raise ValueError("the clock runs from 0 to 10 seconds")
    speed, settle, rest = _way(*_densities(glass))
    start = DEPTH_M / 2
    if speed == 0:
        return start
    x = t / settle
    # ln cosh x without cosh's overflow.
    gone = speed * settle * (x + math.log1p(math.exp(-2 * x)) - math.log(2))
    return min(rest, start + gone) if rest > start else max(rest, start - gone)


def figures(glass: Glass) -> HeavywaterFigures:
    cube, water = _densities(glass)
    apart = cube - water
    speed, settle, rest = _way(cube, water)
    arrive = None
    if speed > 0:
        x = abs(rest - DEPTH_M / 2) / (speed * settle)
        arrive = settle * (x + math.log1p(math.sqrt(1 - math.exp(-2 * x))))
    # Of all hydrogen atoms in the cube: the mixed-in heavy ones and those ordinary water has anyway.
    heavy = glass.cube_pct / 100 + (1 - glass.cube_pct / 100) * NATURAL
    cube_g = cube * EDGE_M**3 * 1000
    mol = cube_g / _molar_g(glass.cube_pct / 100)
    return HeavywaterFigures(
        cube_kg_m3=cube,
        glass_kg_m3=water,
        fate="hovers" if abs(apart) < BALANCED_KG_M3 else "sinks" if apart > 0 else "floats",
        submerged_pct=100 * min(1.0, cube / water),
        cube_g=cube_g,
        pull_g=apart * EDGE_M**3 * 1000,
        hover_pct=_hover_pct(water),
        hdo_pct=100 * 2 * heavy * (1 - heavy),
        d2o_pct=100 * heavy * heavy,
        water_l=mol * heavy / (WATER_KG_M3 / LIGHT_G_MOL * NATURAL),
        speed_m_s=speed,
        arrive_s=arrive,
    )
