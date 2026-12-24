"""Flour that goes up in a flash (the page ``surface``): the same kilogram of flour as one piece and as grains, how much
surface it shows the air, and how long it burns.

**The surface.** A ball has six times its volume over its diameter for a surface, so a mass ``m`` cut into grains of
diameter ``d`` shows ``A = 6m/(ρ·d)``. English Wikipedia's "Dust explosion" has the example: a litre as one ball 12.4 cm
across, 0.048 m², and as grains of 50 µm, "about the size of flour particles", 120 m².

**The time.** Air reaches a ball the better the smaller it is: what it gets grows with ``d``, what there is to burn with
``d³``, so the time grows with ``d²``. For flour the constant is **chosen**: one second for a grain a millimetre across.
That is what Motiei et al. (Penn State and Cornell) measured on cellulose, rounded: of grains sieved to 25 to 37 µm, in the
hot gas of a flame, the flame of the volatile gases lasted 0.85 to 1.63 ms, 1.1 ms on average (the glow's width at half its
height; the char's burning is not in it); the law gives 0.96 ms at 31 µm. Flakes of maize straw of some 0.1 mg burned for
190 to 235 ms (Panahi et al. 2019, the ends of the temperature curves in fig. 2). They are 1.6 to 1.9 mm wide, but as heavy
as balls of flour half a millimetre across, and for those the law gives 193 to 287 ms. With the flakes' own width it would
give more than ten times what was measured. It is good to a factor of two or so, for grains about as round and dense.

**A ball of charcoal** (:func:`coal_s`) needs no chosen constant: it burns at its surface to carbon monoxide as fast as
oxygen comes through the still gas round it, ``t = ρ·d²/(8·ρ_g·D·ln(1 + ¾·Y))``, the d²-law of a droplet (English Wikipedia,
"Droplet vaporization") with the oxygen in the place of the vapour. Dasappa et al. (1994) found it in hot air down to about a
millimetre; below that the chemistry is slower than the air, so the page gives no figure there.

**What it leaves out.** Every grain burns as if alone in fresh hot air: in a cloud the grains share the air, and the flame
has to run from one to the next. How a grain catches fire. The pressure in a closed room. That a big piece makes
itself a coat of char and mostly goes out alone: burning timber chars 0.65 mm a minute (Eurocode 5 in Cachim and Franssen
2008), so a ball of a kilogram would be through sooner than by the law. How much dust in the air is dangerous is left out on
purpose; the page says so.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Flour without the air between its grains (Salamonowicz et al. 2015, table 1), kg/m³.
FLOUR_KG_M3 = 1510.0
#: Chosen: how long a grain a millimetre across burns, s; the time goes with the square of the diameter.
GRAIN_S_MM2 = 1.0

#: Wood charcoal, as in Dasappa's fig. 1, kg/m³; the smallest ball the law holds for, mm.
COAL_KG_M3 = 240.0
COAL_LEAST_MM = 1.0
#: The mass share of oxygen in air (Dasappa), and the oxygen a kilogram of carbon takes to become monoxide, kg.
OXYGEN_SHARE = 0.23
OXYGEN_PER_CARBON = 4 / 3
#: The hot gas round the ball, K, and at which pressure, Pa; air's molar mass, kg/mol, and the gas constant, J/(mol·K).
FILM_K = 1000.0
PRESSURE_PA = 101_325.0
AIR_KG_MOL = 0.0289644
GAS_J_MOL_K = 8.314462618
#: Oxygen through nitrogen (Marrero and Mason 1972, table 13): ``D = a·T^s`` cm²/s at one atmosphere.
DIFFUSION = (1.13e-5, 1.724)

#: The sliders' ends: the grain, mm, and the flour, kg. The largest grain is still a whole one of the least flour.
GRAIN_MM = (0.01, 50.0)
MASS_KG = (0.1, 50.0)

#: Measured burning times, (diameter in mm, seconds). Cellulose, the volatile gases' flame alone, read off Motiei's fig. 5b,
#: at the middle of the sieves.
CELLULOSE = ((0.031, 0.00163), (0.031, 0.00098), (0.031, 0.00088), (0.031, 0.00085))
#: Raw maize straw, Panahi's fig. 2: 75, 67 and 122 µg, as balls of flour of the same mass; the end of each temperature curve.
STRAW = ((0.456, 0.190), (0.439, 0.190), (0.536, 0.235))
#: Charcoal of 240 kg/m³, Dasappa's fig. 1, in air of 300 K: the first balls are gone; at 270 s others are not quite.
COAL = ((8.0, 240.0),)


@dataclass(frozen=True)
class Setup:
    #: A grain's diameter, mm, and the flour, kg.
    grain_mm: float = 0.05
    mass_kg: float = 1.0

    def __post_init__(self) -> None:
        if not GRAIN_MM[0] <= self.grain_mm <= GRAIN_MM[1]:
            raise ValueError("a grain is 0.01 to 50 mm across")
        if not MASS_KG[0] <= self.mass_kg <= MASS_KG[1]:
            raise ValueError("there are 0.1 to 50 kg of flour")


def ball_mm(mass_kg: float) -> float:
    """``(6m/(π·ρ))^(1/3)``: across a ball of so much flour, mm."""
    return 1000 * (6 * mass_kg / (math.pi * FLOUR_KG_M3)) ** (1 / 3)


def surface_m2(mass_kg: float, diameter_mm: float) -> float:
    """``A = 6m/(ρ·d)``: the surface of so much flour in balls of one diameter."""
    return 6 * mass_kg / (FLOUR_KG_M3 * diameter_mm / 1000)


def burn_s(diameter_mm: float) -> float:
    """``t = k·d²``: how long a grain burns."""
    return GRAIN_S_MM2 * diameter_mm**2


def mass_left(diameter_mm: float, seconds: float) -> float:
    """``(1 − t/t_b)^(3/2)``: the share of a grain still there, as ``d²`` falls evenly with time."""
    return max(0.0, 1 - seconds / burn_s(diameter_mm)) ** 1.5


def coal_s(diameter_mm: float) -> float:
    """``ρ·d²/(8·ρ_g·D·ln(1 + ¾·Y))``: how long a ball of charcoal burns in hot air, limited by the oxygen's way to it."""
    gas_kg_m3 = PRESSURE_PA * AIR_KG_MOL / (GAS_J_MOL_K * FILM_K)
    diffusion_m2_s = DIFFUSION[0] * FILM_K ** DIFFUSION[1] / 1e4
    supply = 8 * gas_kg_m3 * diffusion_m2_s * math.log(1 + OXYGEN_SHARE / OXYGEN_PER_CARBON)
    return COAL_KG_M3 * (diameter_mm / 1000) ** 2 / supply


@dataclass(frozen=True)
class SurfaceFigures:
    #: How many grains, their surface together, m², and how long each burns, s.
    grains: float
    area_m2: float
    burn_s: float
    #: The same flour as one ball: across it, mm, its surface, m², and how long it would burn, s.
    lump_mm: float
    lump_area_m2: float
    lump_s: float
    #: How many times the surface, and how many times as fast.
    more: float
    faster: float
    #: The share of the ball still there when the grains are gone.
    lump_left: float
    #: How long a ball of charcoal as big as a grain burns, s; None where the law does not hold.
    coal_s: float | None


def figures(s: Setup) -> SurfaceFigures:
    """The page's numbers for so much flour in grains of one size."""
    lump = ball_mm(s.mass_kg)
    seconds = burn_s(s.grain_mm)
    return SurfaceFigures(
        grains=(lump / s.grain_mm) ** 3,
        area_m2=surface_m2(s.mass_kg, s.grain_mm),
        burn_s=seconds,
        lump_mm=lump,
        lump_area_m2=surface_m2(s.mass_kg, lump),
        lump_s=burn_s(lump),
        more=lump / s.grain_mm,
        faster=burn_s(lump) / seconds,
        lump_left=mass_left(lump, seconds),
        coal_s=coal_s(s.grain_mm) if s.grain_mm >= COAL_LEAST_MM else None,
    )
