"""The heat pipe that cools a computer's chip (the page ``heatpipe``): a closed copper tube with a sip of water in it, beside a
rod of solid copper as thick.

**The carrying.** At the hot end water evaporates out of a felt of copper fibres, the wick, and takes its latent heat along; at
the cold end the vapour condenses and gives it back. ``Q = ṁ·h`` (Wikipedia, "Heat pipe" and "Latent heat"): a flow of
milligrams a second is enough for a chip.

**The limit.** The water has to come back through the wick. The wick's pores pull with at most ``2σ/r`` (Young and Laplace, the
water wetting the copper wholly); of that the water's own weight takes ``ρ·g·L·sin φ`` where the hot end is higher, or adds it
where it is lower, and what is left drives the water through the pores by Darcy's law, ``ṁ = ρ·κ·a·Δp/(μ·ℓ)``. Heat beyond
``ṁ·h`` dries the hot end out: the capillary limit. It is the closed formula of C. A. L. Gomes, *Experimental Investigation of
Bent and Flattened Heat Pipes* (Master's thesis, Auburn University 2020), eqs. 3-16 to 3-18, after Faghri, without its term for
the vapour's own friction, at most four hundredths of the whole here.

**The pipes** (:data:`PIPES`) are the thesis's two straight ones, HP1 and HP2, and the water (:data:`WATER`) is its Table 3-1.
It did not know its wick's pores, so **two numbers are fitted** here, to the wide pipe lying level (74.7 W) and standing with the
hot end on top (13.7 W): the pores' radius (:data:`PORE_M`) and how easily water passes them (:data:`EASE_M2`, the
permeability over the porosity, since it goes with the pores' own section). The four other limits the thesis measured
(:data:`MEASURED`) test them. The thesis's uncertainty is 8 % of the heat, and it read the limit off a jump in the temperature.

**The difference in temperature** along the pipe is not modelled but taken from the same table: lying level at its limit the
wide pipe conducted like a rod of 80 000 W/(m·K) (:data:`PIPE_W_MK`), from 1.5 °C between two sensors, T2 and T5, both on the
unheated middle part. Each is good to 0.5 °C, so the value can be off by about half (the thesis puts them at some 0.1 °C once
calibrated). In the two upright positions it was 55 000 and 22 000.

Left out: what lies between chip and pipe and between pipe and air, in a computer the larger part of the way; the difference the
heat needs through the wet wick at both ends, which that measurement does not cover; the head across
the pipe's thickness; the vapour's friction; the other limits (boiling in the wick, the speed of sound, vapour tearing the water
along); that heat still creeps along the tube's wall when the wick is dry; and the start, before the water has warmed.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G_M_S2 = 9.80665
#: The rod's copper, as the thesis takes it.
COPPER_W_MK = 390.0
#: What the wide pipe conducted like, lying level at its limit (79 923, rounded).
PIPE_W_MK = 80_000.0

#: Water and its vapour in balance: °C, the latent heat J/kg, the density kg/m³, the viscosity Pa·s, the surface tension N/m.
WATER = (
    (20.0, 2.448e6, 998.0, 1.00e-3, 0.0728),
    (40.0, 2.402e6, 992.0, 0.65e-3, 0.0696),
    (60.0, 2.359e6, 983.0, 0.47e-3, 0.0662),
    (80.0, 2.309e6, 972.0, 0.36e-3, 0.0626),
    (100.0, 2.258e6, 958.0, 0.28e-3, 0.0589),
)


@dataclass(frozen=True)
class Pipe:
    #: Across the outside, the whole length, the lengths heated, between and cooled.
    outer_m: float
    length_m: float
    heated_m: float
    middle_m: float
    cooled_m: float
    #: The room in the wick's pores and the water filled in.
    pores_m3: float
    water_kg: float

    @property
    def way_m(self) -> float:
        """How far the water goes on average: half the heated and half the cooled length count."""
        return self.middle_m + (self.heated_m + self.cooled_m) / 2

    @property
    def section_m2(self) -> float:
        """The pipe's whole section, its wall and its hollow with it, as the thesis reckons it and a rod has it."""
        return math.pi * self.outer_m**2 / 4


INCH_M = 0.0254
#: The thesis's HP2 and HP1.
PIPES = {
    "wide": Pipe(
        0.375 * INCH_M, 11.75 * INCH_M, 2 * INCH_M, 6.5 * INCH_M, 3.25 * INCH_M, pores_m3=2.65e-6, water_kg=2.67e-3
    ),
    "thin": Pipe(
        0.25 * INCH_M, 11.2 * INCH_M, 2 * INCH_M, 6.2 * INCH_M, 3 * INCH_M, pores_m3=1.12e-6, water_kg=1.22e-3
    ),
}
#: The limits the thesis measured: the pipe, the tilt with the hot end up, the hot end's °C, the heat, W.
MEASURED = (
    ("wide", 0.0, 78.8, 74.7),
    ("wide", 90.0, 69.1, 13.7),
    ("wide", -90.0, 88.2, 141.6),
    ("thin", 0.0, 28.1, 16.4),
    ("thin", 90.0, 26.4, 5.6),
    ("thin", -90.0, 38.3, 38.4),
)


@dataclass(frozen=True)
class Water:
    latent_j_kg: float
    density_kg_m3: float
    viscosity_pa_s: float
    tension_n_m: float


def water(temp_c: float) -> Water:
    """The water at a temperature: straight lines between the table's rows, for the viscosity between its logarithms."""
    k = min(len(WATER) - 2, int((temp_c - WATER[0][0]) / 20))
    low, high = WATER[k], WATER[k + 1]
    u = (temp_c - low[0]) / (high[0] - low[0])
    return Water(
        latent_j_kg=low[1] + (high[1] - low[1]) * u,
        density_kg_m3=low[2] + (high[2] - low[2]) * u,
        viscosity_pa_s=low[3] * (high[3] / low[3]) ** u,
        tension_n_m=low[4] + (high[4] - low[4]) * u,
    )


def _per_pascal(pipe: Pipe, w: Water) -> float:
    """The heat carried for each pascal and each square metre of ease, W/(Pa·m²)."""
    pores = pipe.pores_m3 / pipe.length_m
    return w.density_kg_m3 * w.latent_j_kg * pores / (w.viscosity_pa_s * pipe.way_m)


def _weight_pa(pipe: Pipe, w: Water, tilt_deg: float) -> float:
    """What the water in the wick weighs on its way up to the hot end; negative where that lies lower."""
    return w.density_kg_m3 * G_M_S2 * pipe.length_m * math.sin(math.radians(tilt_deg))


def _fitted() -> tuple[float, float]:
    """The pores' radius and the ease from the first two measured limits: ``Q = c·(2σ·x − weight·ease)`` with ``x = ease/r`` is
    linear in ``x`` and the ease, and lying level the weight is naught."""
    (name, _, level_c, level_w), (_, up_deg, up_c, up_w) = MEASURED[:2]
    pipe = PIPES[name]
    level, up = water(level_c), water(up_c)
    x = level_w / (_per_pascal(pipe, level) * 2 * level.tension_n_m)
    ease = (2 * up.tension_n_m * x - up_w / _per_pascal(pipe, up)) / _weight_pa(pipe, up, up_deg)
    return ease / x, ease


#: The wick's pores, m, and how easily water passes them, m²: the two fitted numbers.
PORE_M, EASE_M2 = _fitted()


@dataclass(frozen=True)
class Setup:
    """The page's start: the wide pipe lying level, a laptop chip's heat, the pipe at 60 °C."""

    pipe: str = "wide"
    heat_w: float = 40.0
    #: How far the hot end is raised: 90 straight above the cold one, −90 straight below.
    tilt_deg: float = 0.0
    temp_c: float = 60.0

    def __post_init__(self) -> None:
        if self.pipe not in PIPES:
            raise ValueError("the pipe is wide or thin")
        if not 1 <= self.heat_w <= 160:
            raise ValueError("the heat is 1 to 160 W")
        if not -90 <= self.tilt_deg <= 90:
            raise ValueError("the tilt is -90 to 90 degrees")
        if not 20 <= self.temp_c <= 100:
            raise ValueError("the pipe is 20 to 100 °C")


@dataclass(frozen=True)
class PipeFigures:
    #: The most heat the wick keeps up with, and whether it keeps up with the setup's.
    limit_w: float
    wet: bool
    #: What the pores can pull, what the water's weight takes (negative: gives), and what the way through the wick takes.
    pull_pa: float
    weight_pa: float
    drag_pa: float
    #: How high the wick can lift water that hardly flows.
    reach_m: float
    #: The water that evaporates each second, and how long all of it takes to go round once.
    flow_kg_s: float
    round_s: float
    #: Along the way: the pipe's difference without its wick at the ends, none once it is dry, and the copper rod's.
    pipe_k: float | None
    rod_k: float
    #: The heat the rod carries at the difference the pipe needs.
    rod_w: float
    #: The tilt beyond which this heat dries the pipe; None if it never does or always.
    dry_deg: float | None


def figures(s: Setup) -> PipeFigures:
    """All the page says of a setup."""
    pipe, w = PIPES[s.pipe], water(s.temp_c)
    carried = _per_pascal(pipe, w) * EASE_M2
    pull = 2 * w.tension_n_m / PORE_M
    weight = _weight_pa(pipe, w, s.tilt_deg)
    limit = carried * (pull - weight)
    wet = s.heat_w <= limit
    # A dry pipe still evaporates what the wick brings.
    heat = min(s.heat_w, limit)
    flow = heat / w.latent_j_kg
    drop = s.heat_w * pipe.way_m / (PIPE_W_MK * pipe.section_m2)
    sine = (pull - s.heat_w / carried) / _weight_pa(pipe, w, 90)
    return PipeFigures(
        limit_w=limit,
        wet=wet,
        pull_pa=pull,
        weight_pa=weight,
        drag_pa=heat / carried,
        reach_m=pull / (w.density_kg_m3 * G_M_S2),
        flow_kg_s=flow,
        round_s=pipe.water_kg / flow,
        pipe_k=drop if wet else None,
        rod_k=s.heat_w * pipe.way_m / (COPPER_W_MK * pipe.section_m2),
        rod_w=s.heat_w * COPPER_W_MK / PIPE_W_MK,
        dry_deg=math.degrees(math.asin(sine)) if -1 <= sine <= 1 else None,
    )
