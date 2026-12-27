"""A pellet against a heap of coal (the page ``uraniumpellet``): how much heat a fuel pellet gives in a reactor, and how much coal
gives as much.

**The pellet** (:func:`figures`). A cylinder of uranium dioxide, pressed and baked to 95 % of the crystal's 10.97 g/cm³ (the 95 % are
assumed), of which 238.03 of 270.03 parts are uranium (Wikipedia, "Uranium dioxide"). The start is a pressurised water reactor's: 8.2 mm
across (8.19 in PNNL-38278, section 4.1) and 10.5 mm long ("a little more than one centimetre", World Nuclear Association).

**Its heat.** A reactor's burn-up ``B`` says what heat a tonne of the fuel's uranium has given, in gigawatt-days: 24 kWh
from a gram for each GWd/t. So ``Q = m_U·B``, and ``Q/H`` of coal gives as much. ``H`` starts at 29.3 MJ/kg, the coal of the "tonne of
coal equivalent", a good one (UN Energy Statistics Yearbook). The page starts at 45 GWd/t, Wikipedia's "Burnup" has 45.6 in its example.

**How many nuclei split.** Each fission leaves 202.5 MeV as heat in the reactor (Wikipedia, "Uranium-235", after the National Physical
Laboratory), so 1 GWd/t is ``1/950`` of all uranium atoms; plutonium bred in the pellet is reckoned alike. A burnt carbon atom gives
393.5 kJ/mol, 4.08 eV.

**A household** takes 4500 kWh of electricity a year (ElCom's typical one); of the heat a third becomes electricity (Wikipedia, "Burnup":
3000 MW of heat, 1000 MW of electricity), of the pellet's and of the coal's alike.

**The heap** is a cone of lump coal, 800 kg/m³ (45 to 55 lb/ft³) and as steep as soft coal, 30° (Engineering ToolBox): for the eye only.

**Left out:** mining, enriching and carrying either fuel, the slag and the ash, the reactor's other heat losses, what the used pellet
still gives and how it radiates, that plutonium's fissions give a few per cent more, and that the pellet swells and cracks.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Uranium dioxide: the crystal's density, the share of it a pellet reaches, and the share of its mass that is uranium.
CRYSTAL_G_CM3 = 10.97
DENSE = 0.95
URANIUM_G_MOL = 238.03
DIOXIDE_G_MOL = 270.03
#: The heat a fission leaves in a reactor, MeV, and a burnt carbon atom's, kJ/mol.
FISSION_MEV = 202.5
CARBON_KJ_MOL = 393.5
AVOGADRO = 6.02214076e23
MEV_J = 1.602176634e-13
#: A gigawatt-day from a tonne is so many GJ from a gram.
GWD_T_GJ_G = 0.0864
#: A typical household's electricity a year, kWh, and the share of the heat that becomes electricity.
HOUSEHOLD_KWH = 4500.0
ELECTRIC = 1 / 3
#: The heap: lump coal's bulk density and slope.
HEAP_KG_M3 = 800.0
SLOPE_DEG = 30.0

#: The sliders' ends: pellets of pressurised water reactors, burn-up from fresh on, coal from lignite to anthracite.
DIAMETER_MM = (7.4, 9.8)
LENGTH_MM = (8.0, 14.0)
BURNUP_GWD_T = (0.0, 80.0)
COAL_MJ_KG = (15.0, 33.0)


def _within(value: float, ends: tuple[float, float]) -> bool:
    return math.isfinite(value) and ends[0] <= value <= ends[1]


@dataclass(frozen=True)
class Setup:
    """The pellet, how far it is burnt up, and the coal it is compared with."""

    diameter_mm: float = 8.2
    length_mm: float = 10.5
    burnup_gwd_t: float = 45.0
    coal_mj_kg: float = 29.3

    def __post_init__(self) -> None:
        if not _within(self.diameter_mm, DIAMETER_MM):
            raise ValueError("the pellet is 7.4 to 9.8 mm across")
        if not _within(self.length_mm, LENGTH_MM):
            raise ValueError("the pellet is 8 to 14 mm long")
        if not _within(self.burnup_gwd_t, BURNUP_GWD_T):
            raise ValueError("the burn-up is naught to 80 GWd/t")
        if not _within(self.coal_mj_kg, COAL_MJ_KG):
            raise ValueError("the coal gives 15 to 33 MJ/kg")


@dataclass(frozen=True)
class UraniumpelletFigures:
    """All the page shows of a setup."""

    pellet_g: float
    uranium_g: float
    heat_gj: float
    coal_kg: float
    #: The share of the uranium atoms that have split.
    split: float
    #: Pellets and coal for a household's electricity in a year; no number of fresh pellets gives any.
    household_pellets: float | None
    household_coal_kg: float
    #: The heap of coal.
    heap_radius_m: float
    heap_height_m: float
    #: How many times as much heat: an atom split against a carbon atom burnt; a kilogram of uranium, every atom split, against a
    #: kilogram of the coal; the pellet against as much coal by weight.
    atom_times: float
    kilogram_times: float
    pellet_times: float


def full_gj_g() -> float:
    """The heat of a gram of uranium if every one of its atoms split, GJ."""
    return FISSION_MEV * MEV_J * AVOGADRO / URANIUM_G_MOL / 1e9


def figures(setup: Setup) -> UraniumpelletFigures:
    """The pellet's uranium, its heat, the coal that gives as much, and the household it would light."""
    volume_cm3 = math.pi * setup.diameter_mm**2 * setup.length_mm / 4000
    pellet = volume_cm3 * CRYSTAL_G_CM3 * DENSE
    uranium = pellet * URANIUM_G_MOL / DIOXIDE_G_MOL
    heat = uranium * setup.burnup_gwd_t * GWD_T_GJ_G
    coal = 1000 * heat / setup.coal_mj_kg
    household_gj = HOUSEHOLD_KWH * 0.0036 / ELECTRIC
    slope = math.tan(math.radians(SLOPE_DEG))
    radius = (3 * coal / HEAP_KG_M3 / (math.pi * slope)) ** (1 / 3)
    return UraniumpelletFigures(
        pellet_g=pellet,
        uranium_g=uranium,
        heat_gj=heat,
        coal_kg=coal,
        split=setup.burnup_gwd_t * GWD_T_GJ_G / full_gj_g(),
        household_pellets=household_gj / heat if heat > 0 else None,
        household_coal_kg=1000 * household_gj / setup.coal_mj_kg,
        heap_radius_m=radius,
        heap_height_m=radius * slope,
        atom_times=FISSION_MEV * MEV_J * AVOGADRO / (1000 * CARBON_KJ_MOL),
        kilogram_times=1e6 * full_gj_g() / setup.coal_mj_kg,
        pellet_times=1000 * coal / pellet,
    )
