"""Colder, and yet bigger (the page ``fourdegrees``): a flask of water with a riser tube is cooled. The level sinks, turns
near four degrees, climbs again, and as the water freezes it runs out at the top.

**The water** has Tanaka and others' density (:func:`freezing_lake.density_kg_m3`, the page ``lakefreeze``), heaviest at
3.983 °C. What the tube shows is the water's growth less the vessel's, its *apparent* expansion (Wikipedia, "Thermal
expansion"): ``h = h₀ + V₀/A·(ρ_m/ρ(T) − 1 − γ·(T − T_m))``, after 3B Scientific's experiment UE2010301. The level is
therefore lowest where the water grows as fast as the vessel, a little above 3.983 °C (:func:`lowest_c`): in fused quartz
at 4.09, in laboratory glass at 4.61, in ordinary glass at 5.62 °C.

**The flask** is 3B Scientific's (U14318): 250 mL, a tube 400 mm long; its "Capillary: 1.5 mm Ø" is taken as the tube's
bore. The maker's own thirty readings (:data:`READINGS_MM`) are drawn beside the model: they fall and climb alike, but
climb further at both ends (at 12 °C 63.9 mm above the lowest instead of 56.4), and are lowest at 4.0 °C, not 4.6. The
source does not say why.

**Freezing**: a share ``f`` of the water's mass is ice of 916.7 kg/m³, the rest water at 0 °C.

**Why ice is light** (:func:`packing`): every molecule in ice has four neighbours at the corners of a tetrahedron. In such
a network with neighbours ``L`` apart a molecule takes ``8·(L/√3)³`` (L. R. Scott, arXiv 2512.22194: "one water per eight
cubic units", neighbours √3 apart). Balls packed as tightly as they go, twelve neighbours each, take ``L³/√2``.

**Chosen**: that the water stands 40 mm up the tube at 3.983 °C. **Left out**: that the water in the tube grows too (it is
under a thousandth of all), that the vessel does not follow the water at once, dissolved air, pressure, supercooling (the
page ``supercooling``), and that a real flask breaks long before all its water is ice.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.freezing_lake import (
    DENSEST_C,
    DENSEST_KG_M3,
    TANAKA_A2,
    TANAKA_A3,
    TANAKA_A4,
    density_kg_m3,
)

Vessel = Literal["quartz", "lab", "glass"]

#: The vessels' cubic expansion, 1/K (Wikipedia, "Thermal expansion", at 20 °C): fused quartz, borosilicate, glass.
GAMMA_PER_K: dict[Vessel, float] = {"quartz": 1.77e-6, "lab": 9.9e-6, "glass": 25.5e-6}
#: 3B Scientific's flask: mL, the tube's bore and length, mm.
FLASK_ML = 250.0
BORE_MM = 1.5
TUBE_MM = 400.0
#: A millilitre's length in the tube, mm.
_MM_PER_ML = 1000.0 / (math.pi / 4 * BORE_MM * BORE_MM)
#: How far up the tube the water stands at its densest, mm (chosen).
FILL_MM = 40.0
#: Ice at 0 °C, kg/m³ (Wikipedia, "Ice").
ICE_KG_M3 = 916.7
#: A molecule of water, kg (L. R. Scott's 18.01528 amu of 1.660539e-27 kg).
MOLECULE_KG = 18.01528 * 1.660539e-27
#: The page's temperatures, °C.
TEMP_C = (0.0, 12.0)
#: The maker's level in the tube, mm, from 0.5 °C on in steps of 0.5 K.
READINGS_FROM_C = 0.5
READINGS_STEP_K = 0.5
READINGS_MM = (
    32.5,
    23.0,
    16.5,
    10.3,
    7.3,
    5.3,
    3.7,
    3.3,
    4.3,
    6.0,
    7.5,
    10.0,
    12.6,
    14.8,
    19.3,
    22.0,
    27.3,
    32.5,
    36.0,
    42.2,
    47.3,
    54.0,
    62.0,
    67.2,
    76.5,
    86.5,
    94.0,
    104.5,
    116.5,
    125.3,
)


@dataclass(frozen=True)
class Setup:
    """The flask: what it is made of, how warm it is, °C, and the share of the water's mass that is ice."""

    vessel: Vessel = "lab"
    temp_c: float = 12.0
    frozen: float = 0.0

    def __post_init__(self) -> None:
        if self.vessel not in GAMMA_PER_K:
            raise ValueError("the vessel is one of quartz, lab, glass")
        if not TEMP_C[0] <= self.temp_c <= TEMP_C[1]:
            raise ValueError("water of 0 to 12 °C")
        if not 0.0 <= self.frozen <= 1.0:
            raise ValueError("a share of ice from 0 to 1")
        if self.frozen > 0 and self.temp_c > 0:
            raise ValueError("ice only at 0 °C")


@dataclass(frozen=True)
class FourdegreesFigures:
    """What the flask shows: the density of what is in it, kg/m³; how much more room it takes than at its densest, mL; the
    level over the tube's foot, mm, as if the tube had no end; the temperature at which the level is lowest here, °C, and
    how far above that lowest level it stands, mm; what has run out at the top, mL; and how far above their
    lowest the maker's readings are at this temperature, mm (laboratory glass without ice only)."""

    density_kg_m3: float
    swollen_ml: float
    level_mm: float
    lowest_c: float
    above_mm: float
    spilled_ml: float
    reading_mm: float | None


def _swelling(temp_c: float, frozen: float) -> float:
    """How much more room the water takes than at its densest, as a share."""
    room = frozen / ICE_KG_M3 + (1 - frozen) / density_kg_m3(temp_c)
    return DENSEST_KG_M3 * room - 1


def level_mm(vessel: Vessel, temp_c: float, frozen: float = 0.0) -> float:
    """The level over the tube's foot, mm: the water's growth less the vessel's."""
    apparent = _swelling(temp_c, frozen) - GAMMA_PER_K[vessel] * (temp_c - DENSEST_C)
    return FILL_MM + FLASK_ML * _MM_PER_ML * apparent


def _growth_per_k(temp_c: float) -> float:
    """How fast the water grows, 1/K of its least volume: the slope of ``ρ_m/ρ(T)``."""
    off = temp_c - DENSEST_C
    pull = off * (temp_c + TANAKA_A2) / (TANAKA_A3 * (temp_c + TANAKA_A4))
    slope = pull * (2 + off / (temp_c + TANAKA_A2) - off / (temp_c + TANAKA_A4))
    return slope / (1 - off * pull) ** 2


def lowest_c(vessel: Vessel) -> float:
    """Where the level is lowest, °C: where the water grows as fast as the vessel, by halving."""
    low, high = DENSEST_C, TEMP_C[1]
    for _ in range(60):
        middle = (low + high) / 2
        if _growth_per_k(middle) < GAMMA_PER_K[vessel]:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _reading_mm(setup: Setup) -> float | None:
    """The maker's readings at the setup's temperature, straight from one to the next; none below the first."""
    if setup.vessel != "lab" or setup.frozen > 0 or setup.temp_c < READINGS_FROM_C:
        return None
    steps = (setup.temp_c - READINGS_FROM_C) / READINGS_STEP_K
    k = math.floor(steps)
    table = readings()
    return table[k][1] + (steps - k) * (table[k + 1][1] - table[k][1])


def figures(setup: Setup) -> FourdegreesFigures:
    swelling = _swelling(setup.temp_c, setup.frozen)
    level = level_mm(setup.vessel, setup.temp_c, setup.frozen)
    lowest = lowest_c(setup.vessel)
    return FourdegreesFigures(
        density_kg_m3=DENSEST_KG_M3 / (1 + swelling),
        swollen_ml=FLASK_ML * swelling,
        level_mm=level,
        lowest_c=lowest,
        above_mm=level - level_mm(setup.vessel, lowest),
        spilled_ml=max(0.0, level - TUBE_MM) / _MM_PER_ML,
        reading_mm=_reading_mm(setup),
    )


def readings() -> list[tuple[float, float]]:
    """The maker's readings: °C and mm above the lowest of them."""
    least = min(READINGS_MM)
    return [(READINGS_FROM_C + READINGS_STEP_K * k, mm - least) for k, mm in enumerate(READINGS_MM)]


def packing() -> tuple[float, float]:
    """The distance between neighbours in ice, in ångström, from its density; and how dense the same molecules would be,
    kg/m³, packed at that distance as tightly as balls go."""
    unit_m = math.cbrt(MOLECULE_KG / (8 * ICE_KG_M3))
    distance_m = math.sqrt(3) * unit_m
    return 1e10 * distance_m, MOLECULE_KG * math.sqrt(2) / distance_m**3
