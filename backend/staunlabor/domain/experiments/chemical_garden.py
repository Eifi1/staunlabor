"""The chemical garden (the page ``chemgarden``): a hollow stalk that grows from a grain of copper sulfate in water glass.

**What happens** (L. M. Barge and others, "From Chemical Gardens to Chemobrionics", *Chem. Rev.* 115 (2015) 8652, §§3.1, 6): the grain dissolves,
its copper and the silicate make a solid skin round it, osmosis draws water in through the skin, the skin bursts, and the liquid inside, lighter
than the water glass, rises out of the hole and gets a new skin at once: a tube. How much water a grain draws in, nobody sets; so S.
Thouvenel-Romans and O. Steinbock put a syringe pump in its place, and this module follows their measurements: *J. Am. Chem. Soc.* 125 (2003) 4338
(below: JACS) and, with W. van Saarloos, *Europhys. Lett.* 67 (2004) 42 (below: EPL). The flow ``Q`` and the copper sulfate in the liquid are the page's two sliders.

**Below 0.02 mol/L** no tube forms (EPL).

**A steady jet, 0.02 to 0.1 mol/L.** The skin at the tip is so weak that it does not count: a jet of light liquid rises along the axis of a glass cylinder and
drags the water glass along. EPL's equation (2) gives the flow through a jet of radius ``R``,
``Q = π·Δρ·g·R⁴/(8·η_i)·[1 + 4η_i/η_o·(ln(R_cyl/R) − 1)]``, solved for ``R`` by halving (:func:`jet_radius_m`). With the bracket at one it is
Poiseuille's flow through a stiff pipe (:func:`stiff_radius_m`), far too wide. Nothing is fitted; the measured tubes are narrower by up to about a third.

**Drops, from 0.1 mol/L.** The tip closes and swells to a drop that tears off once its buoyancy reaches a force ``F`` (JACS): ``V = F/(g·Δρ)``. ``F`` and
the drop's gain of density with copper are worked back from JACS's fit ``V = 1/(a + b·c)``, a = 0.61 mm⁻³, b = −1.6·10⁶ mol⁻¹ (JACS itself rounds
them to 2 µN and 0.3 kg/mol). The tube's radius is no model at all: a straight line through EPL's figure 3a, read off by eye, times ``Q^0.18``, EPL's exponent.

**Growth**: 62 µm/s at 3 mL/h and in proportion to the flow, measured (JACS, figure 2), for drops; a steady jet's tube grows at "very similar" speeds.

**What it leaves out.** The grain's own pump, which weakens as it dissolves; the skin's strength and thickness; the wall's growth inwards; the buds above
0.4 mol/L; branches, bends, neighbours; other salts. Water glass of 1 mol/L at 25 °C throughout.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G_M_S2 = 9.81
#: EPL's note 18: densities, kg/m³, the gain per mol/L of copper sulfate; viscosities, Pa·s, and the inner one's relative gain per mol/L.
GLASS_KG_M3 = 1124.0
WATER_KG_M3 = 997.0
COPPER_KG_M3 = 150.0
GLASS_PA_S = 1.74e-3
WATER_PA_S = 0.895e-3
COPPER_THICKENS = 0.7
#: The glass cylinder's inner radius, m.
CYLINDER_M = 0.011
#: The copper sulfate, mol/L, from which a tube forms at all, and from which the tip pinches off drops.
TUBE_FROM = 0.02
DROPS_FROM = 0.1
#: The force that tears a drop off, N; what its liquid weighs without copper, kg/m³ (JACS), and gains per mol/L.
TEARS_N = 2.01e-6
DROP_KG_M3 = 999.0
DROP_COPPER_KG_M3 = 330.0
#: The tube under the drops: its radius at 0.1 mol/L and 7 mL/h, m, its gain per mol/L, and its exponent in the flow.
WIDE_M = 150e-6
WIDER_M = 1080e-6
WIDE_AT_ML_H = 7.0
WIDE_POWER = 0.18
#: Measured growth: m/s, at this flow, mL/h.
GROWS_M_S = 62e-6
GROWS_AT_ML_H = 3.0
#: How deep the water glass is on the page, m.
DEPTH_M = 0.1
#: Measured radii of steady tubes at 0.075 mol/L, read by eye off EPL's figure 2b: the flow, mL/h, and the radius, µm.
MEASURED = ((2.0, 80.0), (3.0, 99.0), (7.0, 120.0), (9.0, 132.0), (11.0, 145.0), (15.0, 140.0))
MEASURED_MOL_L = 0.075
M3_S_PER_ML_H = 1e-6 / 3600
#: Where a radius is looked for, m, and how often the bracket is halved.
LOOKED_M = (1e-6, 2e-3)
HALVINGS = 60

FLOW_ML_H = (2.0, 15.0)
COPPER_MOL_L = (0.01, 0.3)


@dataclass(frozen=True)
class Setup:
    """The liquid that flows into the stalk, mL/h, and the copper sulfate dissolved in it, mol/L."""

    flow_ml_h: float = 7.0
    copper_mol_l: float = 0.05

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the flow, mL/h,", self.flow_ml_h, FLOW_ML_H),
            ("the copper sulfate, mol/L,", self.copper_mol_l, COPPER_MOL_L),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


@dataclass(frozen=True)
class Stalk:
    """A stalk: its radius, m; how fast it grows and how fast the liquid inside runs on average, m/s; how long it takes to the surface, s."""

    radius_m: float
    grows_m_s: float
    inside_m_s: float
    up_s: float


@dataclass(frozen=True)
class Drop:
    """A drop at the tip as it tears off: its volume, m³, its radius, m; the time from one to the next, s, and what the stalk grows in it, m."""

    volume_m3: float
    radius_m: float
    every_s: float
    step_m: float


@dataclass(frozen=True)
class GardenFigures:
    """All the page states: how the tip behaves (``none``, ``jet``, ``drops``), how much lighter the liquid is than the water glass, kg/m³, and the
    stalk and the drop, where there is one."""

    state: str
    lighter_kg_m3: float
    stalk: Stalk | None
    drop: Drop | None


def lighter_kg_m3(copper_mol_l: float) -> float:
    """By how much the liquid with the copper sulfate is less dense than the water glass."""
    return GLASS_KG_M3 - WATER_KG_M3 - COPPER_KG_M3 * copper_mol_l


def _inner_pa_s(copper_mol_l: float) -> float:
    return WATER_PA_S * (1 + COPPER_THICKENS * copper_mol_l)


def stiff_radius_m(flow_ml_h: float, copper_mol_l: float) -> float:
    """The radius of a stiff pipe through which the liquid's own buoyancy drives this flow: Poiseuille's law."""
    drives = math.pi * lighter_kg_m3(copper_mol_l) * G_M_S2
    return (8 * _inner_pa_s(copper_mol_l) * flow_ml_h * M3_S_PER_ML_H / drives) ** 0.25


def jet_radius_m(flow_ml_h: float, copper_mol_l: float) -> float:
    """The radius of a free jet of this flow, which drags the water glass along: EPL's equation (2), its first factor written as the stiff
    pipe's radius, solved by halving."""
    inner = _inner_pa_s(copper_mol_l)
    stiff = stiff_radius_m(flow_ml_h, copper_mol_l)
    low, high = LOOKED_M
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        drags = 1 + 4 * inner / GLASS_PA_S * (math.log(CYLINDER_M / mid) - 1)
        if (mid / stiff) ** 4 * drags < 1:
            low = mid
        else:
            high = mid
    return (low + high) / 2


def _drop(s: Setup, grows_m_s: float) -> Drop:
    """The drop whose buoyancy just tears it off."""
    lighter = GLASS_KG_M3 - DROP_KG_M3 - DROP_COPPER_KG_M3 * s.copper_mol_l
    volume = TEARS_N / (G_M_S2 * lighter)
    every = volume / (s.flow_ml_h * M3_S_PER_ML_H)
    return Drop(volume, (3 * volume / (4 * math.pi)) ** (1 / 3), every, grows_m_s * every)


def figures(s: Setup) -> GardenFigures:
    """All the page states about a setting."""
    lighter = lighter_kg_m3(s.copper_mol_l)
    if s.copper_mol_l < TUBE_FROM:
        return GardenFigures("none", lighter, None, None)
    pinches = s.copper_mol_l >= DROPS_FROM
    if pinches:
        radius = (WIDE_M + WIDER_M * (s.copper_mol_l - DROPS_FROM)) * (s.flow_ml_h / WIDE_AT_ML_H) ** WIDE_POWER
    else:
        radius = jet_radius_m(s.flow_ml_h, s.copper_mol_l)
    grows = GROWS_M_S * s.flow_ml_h / GROWS_AT_ML_H
    inside = s.flow_ml_h * M3_S_PER_ML_H / (math.pi * radius * radius)
    stalk = Stalk(radius, grows, inside, DEPTH_M / grows)
    return GardenFigures("drops" if pinches else "jet", lighter, stalk, _drop(s, grows) if pinches else None)
