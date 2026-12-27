"""The vacuum cleaner without a bag (the page ``dustcyclone``): air whirls down a cone, and its dust is thrown to the wall.

One shape in every size, the standard cyclone of C. E. Lapple: across ``D``, an inlet ``D/4`` wide and ``D/2`` high, an outlet pipe
``D/2`` across, the barrel and the cone ``2D`` high each; the air makes about six turns (J. M. Cimbala, Penn State, ME 433, lesson
12 B). ``n`` of them side by side share the air.

**The way to the wall** (:func:`_cut_um`). In a turn of radius ``r`` at the speed ``v`` a grain drifts outwards through the air at
``w = Δρ·d²·v²/(18·η·r)``, Stokes' drag against the pull ``v²/r``. Six turns take ``2π·r·N/v``, so the radius drops out and the way
is ``π·N·Δρ·d²·v/(9·η)``. The cut size is that of the grain which gets half the inlet's width out in that time:
``d₅₀ = √(9·η·b/(2π·N·v·Δρ))``, Lapple's formula.

**The catch**, ``1/(1 + (d₅₀/d)²)``: a curve fitted to Lapple's measurements (Theodore and DePaola 1980). Without mixing every grain
larger than ``√2·d₅₀`` would be caught; the measured curve is flatter.

**The pressure** (:data:`HEADS`): Ramachandran, Dirgo and Leith's fit to 98 cyclones, ``ΔH = 20·(ab/Dₑ²)·((S/D)/((H/D)(h/D)(B/D)))^⅓``
inlet velocity heads ``ρv²/2`` (DOE/PC/79922-T5, 1990, equation 4), 6.8 for this shape.

**What it leaves out.** Gravity in the whirl, which only takes the dust down the wall; the air's drift inwards, the speeding up
towards the middle and the length of the cone, which other formulas have; grains that clump, bounce or are swept up again; the slip
of grains below a micrometre; the filter that a real vacuum cleaner has behind its cyclones. It gives nothing where the pull at the
wall is less than the grain's weight, nor above 100 m/s, where the air is no longer of one density.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Air at 25 °C and one atmosphere, as the lecture takes it: its viscosity, Pa·s, and density, kg/m³; the pull of the Earth, m/s².
VISCOSITY = 1.849e-5
AIR_KG_M3 = 1.184
G0 = 9.80665
#: The turns the air makes on its way down.
TURNS = 6.0
#: The pressure lost, in inlet velocity heads: ab/De² = 1/2, S/D = 5/8, H/D = 4, h/D = 2, B/D = 1/4.
HEADS = 20 * 0.5 * (0.625 / (4 * 2 * 0.25)) ** (1 / 3)
#: The fastest air this is worked out for, m/s.
FASTEST = 100.0

#: What the page's sliders reach: a grain's size, µm, how many cyclones, how wide each, cm, the air through all of them, L/s, and the
#: dust's density, kg/m³.
GRAIN_UM = (0.5, 100.0)
CYCLONES = (1, 24)
WIDE_CM = (2.0, 50.0)
AIR_L_S = (5.0, 600.0)
DUST_KG_M3 = (500.0, 3000.0)


@dataclass(frozen=True)
class Setup:
    grain_um: float = 3.0
    cyclones: int = 1
    wide_cm: float = 10.0
    air_l_s: float = 17.0
    dust_kg_m3: float = 1500.0

    def __post_init__(self) -> None:
        if not GRAIN_UM[0] <= self.grain_um <= GRAIN_UM[1]:
            raise ValueError("a grain is 0.5 to 100 µm across")
        if self.cyclones != int(self.cyclones) or not CYCLONES[0] <= self.cyclones <= CYCLONES[1]:
            raise ValueError("there are 1 to 24 whole cyclones")
        if not WIDE_CM[0] <= self.wide_cm <= WIDE_CM[1]:
            raise ValueError("a cyclone is 2 to 50 cm across")
        if not AIR_L_S[0] <= self.air_l_s <= AIR_L_S[1]:
            raise ValueError("the fan draws 5 to 600 litres a second")
        if not DUST_KG_M3[0] <= self.dust_kg_m3 <= DUST_KG_M3[1]:
            raise ValueError("the dust has 500 to 3000 kg in a cubic metre")


@dataclass(frozen=True)
class Figures:
    #: ``works``, ``calm`` (the pull at the wall is less than the weight) or ``gale`` (faster than :data:`FASTEST`).
    state: str
    #: The air in the inlet, m/s, and the pull at the wall in the Earth's.
    speed_m_s: float
    pull_g: float
    #: The size of which half is caught, µm; the share caught of the page's grains; the turns in which one of them comes from the
    #: inlet's middle to the wall, more than :data:`TURNS` if it does not get there. ``None`` where the model does not hold.
    cut_um: float | None
    caught: float | None
    turns: float | None
    #: The pressure the whirl costs, Pa, and the power for that, W: the fan's own losses come on top.
    pressure_pa: float | None
    power_w: float | None


def _speed_m_s(s: Setup) -> float:
    """The air in each inlet, ``D/4`` wide and ``D/2`` high."""
    return s.air_l_s / 1000 / s.cyclones * 8 / (s.wide_cm / 100) ** 2


def _cut_um(s: Setup, speed: float) -> float:
    """``d₅₀ = √(9·η·b/(2π·N·v·Δρ))``, with the inlet ``b = D/4`` wide."""
    inlet = s.wide_cm / 100 / 4
    return 1e6 * math.sqrt(9 * VISCOSITY * inlet / (2 * math.pi * TURNS * speed * (s.dust_kg_m3 - AIR_KG_M3)))


def figures(s: Setup) -> Figures:
    """The page's numbers for one row of cyclones and one size of grain."""
    speed = _speed_m_s(s)
    pull = speed**2 / (s.wide_cm / 200) / G0
    if speed > FASTEST or pull < 1:
        state = "gale" if speed > FASTEST else "calm"
        return Figures(state, speed, pull, None, None, None, None, None)
    cut = _cut_um(s, speed)
    pressure = HEADS * AIR_KG_M3 * speed**2 / 2
    return Figures(
        state="works",
        speed_m_s=speed,
        pull_g=pull,
        cut_um=cut,
        caught=1 / (1 + (cut / s.grain_um) ** 2),
        turns=TURNS * (cut / s.grain_um) ** 2,
        pressure_pa=pressure,
        power_w=pressure * s.air_l_s / 1000,
    )
