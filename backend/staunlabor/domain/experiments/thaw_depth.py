"""The ground that never thaws (the page ``permafrost``): how deep a summer thaws a meadow, and whether, and how far down, the ground
beneath stays frozen all year round.

**The air** (:func:`indices`). A cosine of one year round its mean, warmest in mid July. The degrees above freezing, summed day by
day, are the thawing index ``I_t``; those below freezing the freezing index ``I_f``, both in °C·d. A cosine has both in closed form;
Xie and Gough (*Permafrost and Periglacial Processes* 24, 2013) print 1230 degree-days for 15 K round −3 °C.

**The thaw** (:func:`depth_m`). Stefan's equation, as Uxa writes it (EGUsphere preprint 2026-5905, eq. 6 and 7): the heat runs through
the layer already thawed and melts the ice at its lower edge, ``ξ = √(2k·I/(L·φ·ρ_w))``. Winter's frost goes down by the same law.
The heat it takes to warm the soil itself is left out, so the depths come out somewhat too large.

**The snow** (:class:`Setup`, ``through``). The share of the winter's cold in the air that reaches the ground, the freezing n-factor.
In northern Canada half of the measured values lie between 0.15 and 0.48, the median is 0.29 (Garibaldi and others, *The Cryosphere* 20,
2026, table 4). In summer the ground's surface is taken as warm as the air; the measured median there is 0.79.

**What stays frozen** (:func:`figures`). Refreezing the thawed layer uses up ``(k_t/k_f)·I_t`` of the winter's cold; what is left keeps
the ground below frozen (Uxa's eq. 16). If the winter does not get that far there is no permafrost, and a layer frozen in winter thaws
again. From the temperature under the thawed layer down, the Earth's own heat warms the ground by ``q/K`` a metre, so the frost ends
``K·|T|/q`` further down (Lachenbruch and others, USGS Open-File Report 82-535, p. 24, there "approximate"). ``K`` and ``q`` are
Prudhoe Bay's, where permafrost is unusually deep because the ground conducts so well.

**The soils** (:data:`SOILS`). Three layers of Xie and Gough's table 3: peat of the Mahan mountain, silt of the same place, gravel of
Xidatan, conductivities thawed and frozen and the share of water.

**What it leaves out.** The soil's own heat capacity, water that seeps or stays liquid below 0 °C, layers of different soils, the
refreezing from below, slopes, lakes, and time: the deep frost is the one that fits today's climate for good, and it takes many
thousands of years to grow or to go.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The year in days, its warmest day counted from 1 January (15 July), and a day in seconds.
YEAR_D = 365.0
WARMEST_D = 195.0
DAY_S = 86_400.0
#: The heat that melts a kilogram of ice, J/kg, and a cubic metre of water, kg (Uxa's table 1).
MELT_J_KG = 334_000.0
WATER_KG_M3 = 1000.0
#: Prudhoe Bay (USGS 82-535, table 2, means): the frozen ground's conductivity, 8.06 mcal/(cm·s·°C), in W/(m·K), and the Earth's
#: heat, 1.32 µcal/(cm²·s), in W/m²; the calorie is 4.184 J.
DEEP_W_MK = 8.06 * 0.4184
EARTH_W_M2 = 1.32 * 0.04184

#: The sliders' ends: the air's mean over the year, °C, how far summer and winter lie from it, K, and the share of the winter's cold
#: that gets through the snow.
MEAN_C = (-15.0, 5.0)
SWING_K = (5.0, 25.0)
THROUGH = (0.05, 1.0)


@dataclass(frozen=True)
class Soil:
    #: k_t and k_f: the conductivity thawed and frozen, W/(m·K).
    thawed_w_mk: float
    frozen_w_mk: float
    #: φ: the share of the volume that is water.
    water: float


SOILS = {
    "peat": Soil(0.79, 1.38, 0.635),
    "silt": Soil(1.55, 1.87, 0.455),
    "gravel": Soil(1.98, 2.09, 0.24),
}


@dataclass(frozen=True)
class Setup:
    """A meadow: its soil, the air's mean and swing, and the share of the winter's cold that the snow lets through."""

    soil: str = "silt"
    mean_c: float = -6.0
    swing_c: float = 16.0
    through: float = 0.5

    def __post_init__(self) -> None:
        if self.soil not in SOILS:
            raise ValueError(f"the soil is one of {', '.join(SOILS)}")
        if not MEAN_C[0] <= self.mean_c <= MEAN_C[1]:
            raise ValueError("the air's mean is -15 to 5 °C")
        if not SWING_K[0] <= self.swing_c <= SWING_K[1]:
            raise ValueError("summer and winter lie 5 to 25 K from the mean")
        if not THROUGH[0] <= self.through <= THROUGH[1]:
            raise ValueError("the snow lets 5 to 100 percent of the cold through")


def half_summer_d(setup: Setup) -> float:
    """Half the time the air is above freezing, days: ``P·arccos(−T_m/A)/(2π)``."""
    return YEAR_D * math.acos(min(1.0, max(-1.0, -setup.mean_c / setup.swing_c))) / (2 * math.pi)


def _summed(setup: Setup, days: float) -> float:
    """The air's temperature summed from the warmest day to ``days`` after it, °C·d."""
    turn = 2 * math.pi / YEAR_D
    return setup.mean_c * days + setup.swing_c * math.sin(turn * days) / turn


def indices(setup: Setup) -> tuple[float, float]:
    """``I_t`` and ``I_f`` of the air, °C·d: the year's warmth above freezing and its cold below."""
    thaw = max(0.0, 2 * _summed(setup, half_summer_d(setup)))
    return thaw, max(0.0, thaw - setup.mean_c * YEAR_D)


def depth_m(conductivity: float, index: float, water: float) -> float:
    """Stefan's depth ``√(2k·I/(L·φ·ρ_w))``, m, for an index in °C·d."""
    return math.sqrt(2 * conductivity * index * DAY_S / (MELT_J_KG * water * WATER_KG_M3))


@dataclass(frozen=True)
class PermafrostFigures:
    #: I_t, and the cold n·I_f that reaches the ground, °C·d.
    thaw_index: float
    freeze_index: float
    #: How deep the summer could thaw and the winter could freeze, m, and the layer that does both each year.
    thaw_m: float
    freeze_m: float
    layer_m: float
    #: The year's mean at the ground's surface and at the lower edge of that layer, °C.
    surface_c: float
    top_c: float
    #: Whether the ground under the layer stays frozen, and how deep down, m; None without permafrost.
    for_good: bool
    base_m: float | None
    #: The share of the cold the snow must let through for permafrost; None where the air never freezes. Above 1 even bare ground thaws.
    least_through: float | None


def figures(setup: Setup) -> PermafrostFigures:
    """The page's numbers for one meadow in its steady climate."""
    soil = SOILS[setup.soil]
    thaw, cold = indices(setup)
    freeze = setup.through * cold
    thaw_m = depth_m(soil.thawed_w_mk, thaw, soil.water)
    freeze_m = depth_m(soil.frozen_w_mk, freeze, soil.water)
    ratio = soil.thawed_w_mk / soil.frozen_w_mk
    for_good = ratio * thaw <= freeze
    top_c = (ratio * thaw - freeze if for_good else thaw - freeze / ratio) / YEAR_D
    layer_m = min(thaw_m, freeze_m)
    return PermafrostFigures(
        thaw_index=thaw,
        freeze_index=freeze,
        thaw_m=thaw_m,
        freeze_m=freeze_m,
        layer_m=layer_m,
        surface_c=(thaw - freeze) / YEAR_D,
        top_c=top_c,
        for_good=for_good,
        base_m=layer_m - DEEP_W_MK * top_c / EARTH_W_M2 if for_good else None,
        least_through=ratio * thaw / cold if cold > 0 else None,
    )


@dataclass(frozen=True)
class Day:
    #: The air's temperature, °C, and whether it thaws.
    air_c: float
    thawing: bool
    #: How deep this season's front has got from the top, m, no deeper than the layer that thaws and freezes each year.
    front_m: float


def day(setup: Setup, at_d: float) -> Day:
    """The meadow ``at_d`` days after New Year. Above the front the ground is thawed in the thawing season and frozen in the freezing
    one; from the front to the layer's lower edge it is still the other way round."""
    if not 0 <= at_d <= YEAR_D:
        raise ValueError("a day of the year is 0 to 365")
    since = at_d - WARMEST_D
    half = half_summer_d(setup)
    air_c = setup.mean_c + setup.swing_c * math.cos(2 * math.pi * since / YEAR_D)
    soil = SOILS[setup.soil]
    thawing = abs(since) < half
    if thawing:
        index = _summed(setup, since) + _summed(setup, half)
        reached = depth_m(soil.thawed_w_mk, max(0.0, index), soil.water)
    else:
        into = since if since >= half else since + YEAR_D
        index = setup.through * (_summed(setup, half) - _summed(setup, into))
        reached = depth_m(soil.frozen_w_mk, max(0.0, index), soil.water)
    return Day(air_c=air_c, thawing=thawing, front_m=min(reached, figures(setup).layer_m))
