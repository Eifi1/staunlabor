"""The kernel as a boiler (the page ``popcorn``): a kernel of popcorn holds some water in its starch, and a hull that
holds the pressure. In the heat the water cannot boil, because the hull lets no steam out; at some 180 °C the hull gives
way, and all the water boils at once and blows the softened starch up to a foam.

**The pressure inside** (:func:`kernel_pa`). Over free water the steam presses as hard as the saturation curve has it,
Wagner and Pruss's formula (:func:`water_pa`) as English Wikipedia's "Vapor pressure of water" gives it: one atmosphere at
100 °C, ten bar at 180. The water in a kernel is bound to the starch and presses less, by its activity ``a``. P. J. Wu and
H. G. Schwartzberg ("Popping behavior and zein coating of popcorn", Cereal Chem. 69, 567, 1992, Table VI) give ``a`` at
180 °C for five moistures, 0.49 to 6.47 g of water to 100 g of dry starch, from the grits' isotherms in Wu's thesis.
:func:`activity` is Henderson's form ``1 − e^(−K·m^N)``, fitted here to these five points by least squares (within 0.011
of each). It is **used beyond them**, up to 23 g, and at every temperature as at 180 °C; that is an assumption.

**The hull** gives way at a certain pressure over the air outside, :data:`HULL_BAR`. It is not measured but worked out
here: the mean, over Wu and Schwartzberg's five moistures (their Table I), of what the model's pressure is at the
temperature at which their kernels popped. That one number then gives back all five temperatures, 188.8 to 181.2 °C, to
within a third of their scatter: the drier popped hotter. Hoseney, Zeleznak and Abdelrahman (J. Cereal Sci. 1, 43, 1983)
found 177 °C and reckoned 931 kPa for pure water (their paper read only as Wu and Schwartzberg cite it); Wu and Schwartzberg reckon with less, 95 to 105 psi over the outside
(6.6 to 7.2 bar), since they put the activity at the pop lower than this fit does.

**The water that is left.** Before a kernel pops, some of its water leaks out: in Wu and Schwartzberg's Table VI 81 % of it
is still there at the pop, the mean of five. The model takes the loss off from the start (:data:`KEPT`).

**Heating** (:func:`temperature_c`). Newton's law towards the air's temperature; its time constant is set so that a kernel
in air of 200 °C reaches 183.5 °C after 104 s, the means of their 125 kernels. The kernel is one temperature throughout.

**The foam.** Steam that was already there could only grow until it is as thin as the air outside, and without taking up
heat that is ``(p/p₀)^(1/γ)``, γ = 1.3 (:func:`steam_growth`; P. V. Quinn, D. C. Hong and J. A. Both,
arXiv:cond-mat/0409424, eq. 3): less than sixfold, were the whole kernel steam. All the kernel's water made to steam of 100 °C
would fill nearly 300 kernels (:func:`water_growth`). Flakes measured by displacing glass beads, so without the gaps between
them, are 10 to 25 times the kernel (:func:`flake_growth`, their Table VI, a straight line between the points). So the flake
is blown up by water that becomes steam only once the hull is open, and most of the steam gets away. Quinn, Hong and
Both, who let steam alone do it, needed 200 atmospheres for a sixtyfold flake.

**Left out**: that starch must soften first, and that damp hulls are weaker; the steam that leaks at the kernel's tip when
it is heated slowly; the few degrees the kernel cools as it pops; the air in the kernel; the scatter from kernel to
kernel. A cracked hull holds nothing at all here; of kernels cut once, Wu and Schwartzberg still saw more than half pop, to a
quarter of the volume. How a flake gets its shape, how it jumps and where the bang comes from (E. Virot and A.
Ponomarenko, J. R. Soc. Interface 12, 20141247, 2015; only its abstract was read) the model does not say.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass

ZERO_C = 273.15
#: One atmosphere, the air outside.
AIR_PA = 101_325.0
BAR_PA = 1e5

#: Wagner and Pruss (1992): water's critical point and the six coefficients with their powers.
CRITICAL_K = 647.096
CRITICAL_PA = 22_064_000.0
WAGNER = (
    (-7.85951783, 1.0),
    (1.84408259, 1.5),
    (-11.7866497, 3.0),
    (22.6807411, 3.5),
    (-15.9618719, 4.0),
    (1.80122502, 7.5),
)

#: The activity's fit, with ``m`` in g of water to 100 g of dry starch.
FIT_K = 0.138
FIT_N = 1.127
#: The share of the water that is still in the kernel when it pops.
KEPT = 0.812
#: Where kernels popped, measured in air of 200 °C: water to 100 g dry, g; the temperature and its scatter, °C.
POPPED = ((11.4, 188.8, 4.5), (14.8, 184.3, 7.9), (16.0, 181.2, 5.9), (18.7, 181.5, 7.0), (20.0, 181.6, 9.2))

#: A kernel's mass, mg (the mean of 125), its volume for each gram dry, mL, and the room it comes from, °C.
KERNEL_MG = 140.6
KERNEL_ML_G = 0.752
ROOM_C = 25.0
#: The heating's time constant, s: 104 s from 25 to 183.5 °C in air of 200 °C.
TAU_S = 104.0 / math.log((200.0 - ROOM_C) / (200.0 - 183.5))

#: Steam's ratio of heat capacities as Quinn, Hong and Both take it, the gas constant and water's molar mass.
GAMMA = 1.3
GAS = 8.314462618
MOLAR_KG = 0.01801528
STEAM_C = 100.0

#: Flakes measured: water to 100 g dry, and how many times the kernel's volume.
FLAKES = ((7.61, 15.90), (13.77, 24.69), (16.69, 22.40), (21.89, 22.43), (28.17, 10.51))

#: What the page can ask: water in 100 g of kernels, g; the air, °C; the hull, bar; the time, s.
MOISTURE_PCT = (2.0, 22.0)
AIR_C = (120.0, 260.0)
HOLDS_BAR = (4.0, 14.0)
LONGEST_S = 300.0
HULLS = ("whole", "cracked")
#: Halvings of the bracket from 100 to 370 °C for the temperature of the pop.
HALVINGS = 60
HOTTEST_C = 370.0


def water_pa(t_c: float) -> float:
    """The steam's pressure over free water, Pa: ``ln(p/p_c) = (T_c/T)·Σ aᵢ·(1 − T/T_c)^nᵢ``."""
    kelvin = t_c + ZERO_C
    x = 1 - kelvin / CRITICAL_K
    return CRITICAL_PA * math.exp(CRITICAL_K / kelvin * sum(a * x**n for a, n in WAGNER))


def dry_basis(moisture_pct: float) -> float:
    """The water to 100 g of dry starch, g, from the water in 100 g of kernels: ``100·w/(100 − w)``."""
    return 100 * moisture_pct / (100 - moisture_pct)


def activity(m: float) -> float:
    """``a = 1 − e^(−K·m^N)``: the share of free water's steam pressure that water bound to starch keeps."""
    return 1 - math.exp(-FIT_K * m**FIT_N)


def _held_bar() -> float:
    """What the hulls of the measured kernels held over the air outside, bar: the model's pressure at the temperatures at
    which they popped, the mean of the five."""
    loads = [activity(KEPT * m) * water_pa(t_c) - AIR_PA for m, t_c, _ in POPPED]
    return sum(loads) / len(loads) / BAR_PA


#: What the page's hull holds over the air outside, bar.
HULL_BAR = round(_held_bar(), 1)


@dataclass(frozen=True)
class Kernel:
    """A kernel in hot air: its water, g in 100 g of kernels; the air, °C; what its hull holds over the air outside, bar;
    whether the hull is ``"whole"`` or ``"cracked"``; and how long it has been in the heat, s."""

    moisture_pct: float = 13.5
    air_c: float = 200.0
    hull_bar: float = HULL_BAR
    hull: str = "whole"
    seconds: float = 0.0

    def __post_init__(self) -> None:
        if not MOISTURE_PCT[0] <= self.moisture_pct <= MOISTURE_PCT[1]:
            raise ValueError(f"the kernels hold {MOISTURE_PCT[0]:g} to {MOISTURE_PCT[1]:g} % of water")
        if not AIR_C[0] <= self.air_c <= AIR_C[1]:
            raise ValueError(f"the air has {AIR_C[0]:g} to {AIR_C[1]:g} °C")
        if not HOLDS_BAR[0] <= self.hull_bar <= HOLDS_BAR[1]:
            raise ValueError(f"the hull holds {HOLDS_BAR[0]:g} to {HOLDS_BAR[1]:g} bar")
        if self.hull not in HULLS:
            raise ValueError("the hull is whole or cracked")
        if not 0 <= self.seconds <= LONGEST_S:
            raise ValueError(f"the kernel is heated for 0 to {LONGEST_S:g} s")


def at_the_pop(moisture_pct: float) -> float:
    """``m``: the water still in the kernel at the pop, g to 100 g of dry starch."""
    return KEPT * dry_basis(moisture_pct)


def kernel_pa(moisture_pct: float, t_c: float) -> float:
    """``a·p_s(T)``: the steam's pressure in a tight kernel, Pa."""
    return activity(at_the_pop(moisture_pct)) * water_pa(t_c)


def pops_c(moisture_pct: float, hull_bar: float) -> float:
    """The temperature at which the steam overcomes the hull, °C, by halving the bracket: at 100 °C it never does, at
    370 °C it always does, for every kernel the page can ask."""
    needs = AIR_PA + hull_bar * BAR_PA
    lo, hi = STEAM_C, HOTTEST_C
    for _ in range(HALVINGS):
        mid = (lo + hi) / 2
        if kernel_pa(moisture_pct, mid) < needs:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def temperature_c(air_c: float, seconds: float) -> float:
    """``T = T_air − (T_air − T_room)·e^(−t/τ)``: the kernel's temperature, °C."""
    return air_c - (air_c - ROOM_C) * math.exp(-seconds / TAU_S)


def pops_s(k: Kernel) -> float | None:
    """When the kernel pops, s: the heating turned round; ``None`` for a cracked hull, for air that is not hot enough and
    for a pop later than the page's five minutes."""
    at = pops_c(k.moisture_pct, k.hull_bar)
    if k.hull == "cracked" or at >= k.air_c:
        return None
    seconds = TAU_S * math.log((k.air_c - ROOM_C) / (k.air_c - at))
    return seconds if seconds <= LONGEST_S else None


def steam_growth(hull_bar: float) -> float:
    """``(p/p₀)^(1/γ)``: how many times its volume steam grows from the hull's pressure to the air's, taking up no heat."""
    return ((AIR_PA + hull_bar * BAR_PA) / AIR_PA) ** (1 / GAMMA)


def water_growth(moisture_pct: float) -> float:
    """How many times the kernel's volume all its water would fill as steam of 100 °C, an ideal gas."""
    ml_per_g = GAS * (STEAM_C + ZERO_C) / (MOLAR_KG * AIR_PA) * 1000
    return at_the_pop(moisture_pct) / 100 * ml_per_g / KERNEL_ML_G


def flake_growth(moisture_pct: float) -> float:
    """How many times the kernel's volume a flake has, measured: straight lines between the five moistures, the nearest
    one's beyond them."""
    m = dry_basis(moisture_pct)
    if m <= FLAKES[0][0]:
        return FLAKES[0][1]
    for (m0, v0), (m1, v1) in itertools.pairwise(FLAKES):
        if m <= m1:
            return v0 + (v1 - v0) * (m - m0) / (m1 - m0)
    return FLAKES[-1][1]


@dataclass(frozen=True)
class KernelFigures:
    #: The kernel's temperature, °C; once it has popped, that of the pop.
    temp_c: float
    #: The steam's pressure over free water of this temperature, and what is in the kernel, Pa: the air's at least.
    water_pa: float
    inside_pa: float
    #: What the hull has to hold, bar.
    load_bar: float
    popped: bool
    #: Where the steam overcomes the hull, °C, and when this kernel gets there, s.
    pops_c: float
    pops_s: float | None
    activity: float
    #: The water in the kernel at the pop, mg.
    water_mg: float
    steam_growth: float
    water_growth: float
    flake_growth: float


def figures(k: Kernel) -> KernelFigures:
    """The page's numbers for the kernel ``k``."""
    when = pops_s(k)
    popped = when is not None and k.seconds >= when
    temp = temperature_c(k.air_c, k.seconds if when is None else min(k.seconds, when))
    tight = k.hull == "whole" and not popped
    inside = max(AIR_PA, kernel_pa(k.moisture_pct, temp)) if tight else AIR_PA
    return KernelFigures(
        temp_c=temp,
        water_pa=water_pa(temp),
        inside_pa=inside,
        load_bar=(inside - AIR_PA) / BAR_PA,
        popped=popped,
        pops_c=pops_c(k.moisture_pct, k.hull_bar),
        pops_s=when,
        activity=activity(at_the_pop(k.moisture_pct)),
        water_mg=KERNEL_MG * (1 - k.moisture_pct / 100) * at_the_pop(k.moisture_pct) / 100,
        steam_growth=steam_growth(k.hull_bar),
        water_growth=water_growth(k.moisture_pct),
        flake_growth=flake_growth(k.moisture_pct),
    )
