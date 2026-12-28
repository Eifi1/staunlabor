"""Embers underfoot (the page ``firewalk``): a bare sole on glowing embers and on a solid block of steel, granite or
aluminium as hot, for the time of one step.

The exhibit is a thought experiment drawn to numbers: two beds, both at 500 °C, a foot on each for half a second. In this
model the embers put an eighth of the steel's heat into the skin.

**The model.** Sole and bed are half-spaces, bodies so thick that the heat of one step changes nothing at their far side.
Touching, they meet at once at ``T_K = (e_B·T_B + e_H·T_H)/(e_B + e_H)``, their temperatures weighed by the thermal
effusivities ``e = √(k·ρ·c)`` (English Wikipedia, "Thermal effusivity"; Lasance, Electronics Cooling, November 2007), and
stay there. From that surface the heat equation's closed form gives the rest (Yovanovich, University of Waterloo, ME 353):
``T(x, t) = T_H + (T_K − T_H)·erfc(x/(2√(α·t)))`` in the skin and its mirror image in the bed, and the heat that has passed,
``Q = 2·e_B·(T_B − T_K)·√(t/π)``, as much as ``2·e_H·(T_K − T_H)·√(t/π)``. The skin, the steel and the aluminium are those of :mod:`contact`; granite is
Thermtest's "granite (avg prop)".

**The embers** have no table of their own that we found. Charred wood stands in for them, as Eurocode 5 has it at 500 °C
(Cachim and Franssen, Fire and Materials 33 (2009) 129, table II): 0.090 W/(m·K), 1200 J/(kg·K) and 0.33 of the dry
wood's density. The wood's density is ours to choose, 450 kg/m³ at the start. David Willey's "skin or flesh is only about
four times more" conducting than coarse charcoal fits that conductivity.

**What it leaves out.** The ash on the embers and the gaps between them, so that only a part of the sole touches; the thick
horny layer of a sole; sweat; blood; all of these make a real step milder or its heat spread. The embers' glow, which
makes new heat and radiates across the gaps; embers that stick to the foot; the steps before. The properties are held
fixed while the bed's temperature is moved (the same table has the char conduct twice as well at 600 °C). It says nothing
about whether a foot is burned, and does not compute it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.contact import (
    ALUMINIUM,
    SKIN,
    STEEL,
    Material,
    contact_c,
    depth_m,
    effusivity,
    heat_j_m2,
)

Block = Literal["steel", "granite", "aluminium"]

#: The skin before the step, °C: "the surface temperature under indoor ambient conditions" (NBSIR 81-2320, 1981).
SKIN_C = 32.0
#: How deep the page looks into the skin, m: where the same report reckons a scald's damage, the epidermis' depth.
LOOK_M = 1e-4
#: Charred wood at 500 °C in Eurocode 5: conductivity, W/(m·K), heat capacity, J/(kg·K), and its share of the dry wood's density.
CHAR_W_MK = 0.090
CHAR_J_KG_K = 1200.0
CHAR_SHARE = 0.33
#: Thermtest's "granite (avg prop)".
GRANITE = Material(conductivity=2.51, density=2650.0, heat_capacity=837.0)
BLOCKS: dict[Block, Material] = {"steel": STEEL, "granite": GRANITE, "aluminium": ALUMINIUM}

#: The sliders' ends: the beds' temperature, °C (aluminium melts at 660), the step, s, and the dry wood's density, kg/m³.
BED_C = (200.0, 600.0)
STEP_S = (0.1, 2.0)
WOOD_KG_M3 = (300.0, 900.0)


@dataclass(frozen=True)
class Setup:
    """What the visitor sets: the block beside the embers, both beds' temperature, how long the foot stands, the wood."""

    block: Block = "steel"
    bed_c: float = 500.0
    step_s: float = 0.5
    wood_kg_m3: float = 450.0

    def __post_init__(self) -> None:
        if self.block not in BLOCKS:
            raise ValueError(f"no block of {self.block!r}")
        if not BED_C[0] <= self.bed_c <= BED_C[1]:
            raise ValueError("the beds are 200 to 600 °C hot")
        if not STEP_S[0] <= self.step_s <= STEP_S[1]:
            raise ValueError("a step lasts 0.1 to 2 s")
        if not WOOD_KG_M3[0] <= self.wood_kg_m3 <= WOOD_KG_M3[1]:
            raise ValueError("dry wood weighs 300 to 900 kg/m³")


@dataclass(frozen=True)
class Touch:
    """A sole on one bed: the bed's effusivity, W·s½/(m²·K), the temperature where they touch and :data:`LOOK_M` below the
    skin's surface, °C, the heat passed, J/m², and how deep in the bed it came from, m."""

    effusivity: float
    contact_c: float
    below_c: float
    heat_j_m2: float
    drawn_m: float


@dataclass(frozen=True)
class Figures:
    """Both beds a time into the step; how many times the embers' heat the block gives, how soon it has given what the
    embers give in the whole step, s, and how hot a block would warm the skin as the embers do, °C."""

    ember: Touch
    block: Touch
    times: float
    same_s: float
    same_c: float


def ember(wood_kg_m3: float) -> Material:
    """An ember of wood that weighed ``wood_kg_m3`` when dry."""
    return Material(conductivity=CHAR_W_MK, density=CHAR_SHARE * wood_kg_m3, heat_capacity=CHAR_J_KG_K)


def profile_c(bed: Material, bed_c: float, x_m: float, t_s: float) -> float:
    """The temperature ``x_m`` below the skin's surface, or, with ``x_m`` negative, that far inside the bed, °C."""
    side, own_c = (SKIN, SKIN_C) if x_m >= 0 else (bed, bed_c)
    if t_s <= 0:
        return own_c
    touch_c = contact_c(bed, bed_c, SKIN, SKIN_C)
    return own_c + (touch_c - own_c) * math.erfc(abs(x_m) / depth_m(side, t_s))


def touch(bed: Material, bed_c: float, t_s: float) -> Touch:
    """The sole on ``bed`` after ``t_s``."""
    touch_c = contact_c(bed, bed_c, SKIN, SKIN_C)
    return Touch(
        effusivity=effusivity(bed),
        contact_c=touch_c,
        below_c=profile_c(bed, bed_c, LOOK_M, t_s),
        heat_j_m2=heat_j_m2(bed, bed_c, touch_c, t_s),
        drawn_m=depth_m(bed, t_s),
    )


def figures(setup: Setup, t_s: float) -> Figures:
    """The page's numbers ``t_s`` into the step."""
    if not 0 <= t_s <= setup.step_s:
        raise ValueError("the time lies within the step")
    embers, block = ember(setup.wood_kg_m3), BLOCKS[setup.block]
    on_embers, on_block = touch(embers, setup.bed_c, t_s), touch(block, setup.bed_c, t_s)
    rise = on_embers.contact_c - SKIN_C
    times = (on_block.contact_c - SKIN_C) / rise
    return Figures(
        ember=on_embers,
        block=on_block,
        times=times,
        # The heat grows as √t: the same heat takes the square of the share of the time.
        same_s=setup.step_s / times**2,
        same_c=on_embers.contact_c + rise * effusivity(SKIN) / effusivity(block),
    )
