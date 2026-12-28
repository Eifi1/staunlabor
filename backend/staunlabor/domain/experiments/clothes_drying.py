"""The half litre in the washing (the page ``tumbledryer``): what it costs to spin water out of the wash, and what to dry the rest.

The exhibit is one load of washing, dripping wet. The spin throws out part of its water as a liquid; a dryer or a washing line takes
away the rest as vapour. Both energies stand on one scale.

**The water** (:func:`moisture`). Out of the rinse the wash holds 9.5 lb of water for 7 lb of dry cloth (C. D. Lovett,
National Bureau of Standards, NBSIR 81-2309, 1981, figure 1): its standard load, half cotton and half polyester. Cotton holds more, by the report. After the spin 60 % of the dry weight is left at 1000 turns a
minute, 50 % at 1400 and 45 % at 1600 (German Wikipedia, "Wäscheschleuder"), with straight lines between; nowhere else.

**The spin** (``SPIN_KWH_KG``). The report's washer takes 0.05 kWh to spin out 4.95 lb (figure 1): 22 Wh a kilogram. The 0.05 kWh are
the report's own assumption, a fifth of the machine's electricity, and its washer turned at 525 a minute; here the same is taken a
kilogram at every speed. The report's text divides by all 9.5 lb, also the water that stays in the wash, and so comes to 90 times as
much water for the same electricity as a dryer; with the water that figure 1 lets go it is about half that. :func:`figures` also gives
the energy of motion of water leaving the rim, ``v²/2``: what the throwing alone takes.

**The dryers** (:func:`dry_kwh_kg`). Regulation (EU) 2023/2533, annex V, gives the best machines of 7 kg on the market: 2.58 kWh a
cycle vented, 2.73 with a condenser, 0.85 with a heat pump, weighted 0.24 for a full load and 0.76 for a half one, from 60 % water to
none. A cycle so weighted takes away 2.604 kg of water.

**The heat of evaporation** (:func:`latent_kwh_kg`). German Wikipedia's empirical formula ("Verdampfungsenthalpie"), at 25 °C. The line
in the wind needs the same heat, but from the air, not from the socket.

**What it leaves out.** What a load's size and a dryer's age do to its efficiency; the electricity of washing itself, which mostly
heats water; the last water, which the fibres hold more firmly; the cooler room or the warmer one that a dryer leaves; how long
anything takes, on the line above all.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise
from typing import Literal, get_args

Dryer = Literal["vented", "condenser", "heatpump", "line"]

LB_KG = 0.45359237
#: The report's load and its water, lb: the dry cloth, the water at the start, what the spin takes out.
CLOTH_LB = 7.0
WET_LB = 9.5
SPUN_LB = 4.95
#: The report's electricity for that spin, kWh, and so for a kilogram.
SPIN_KWH = 0.05
SPIN_KWH_KG = SPIN_KWH / (SPUN_LB * LB_KG)
#: The water of the dripping wash, kg a kg of dry cloth: measured on a blend of half cotton, half polyester.
DRIPPING = WET_LB / CLOTH_LB

#: The water left in the wash, % of its dry weight, at three spin speeds.
MOISTURE = ((1000.0, 60.0), (1400.0, 50.0), (1600.0, 45.0))
#: The drum, across, m (the example of German Wikipedia's "Zentrifugalkraft", as the page ``spindryer`` has it).
DRUM_M = 0.5

#: The best dryers on the market, kWh a weighted cycle; the line takes no electricity.
CYCLE_KWH: dict[str, float] = {"vented": 2.58, "condenser": 2.73, "heatpump": 0.85, "line": 0.0}
RATED_KG = 7.0
#: How much a full and a half load count, and the water at the start, a share of the dry weight.
FULL_WEIGHT = 0.24
HALF_WEIGHT = 0.76
CYCLE_MOISTURE = 0.6

#: Water's molar mass, g/mol, and the wash's temperature, °C.
WATER_G_MOL = 18.02
WASH_C = 25.0
KJ_KWH = 3600.0

#: The bounds, as the page's sliders have them: kg of dry wash, turns a minute.
LOAD_KG = (1.0, 8.0)
RPM = (MOISTURE[0][0], MOISTURE[-1][0])


@dataclass(frozen=True)
class Wash:
    #: The dry wash, kg; the spin, turns a minute; what dries it.
    load_kg: float = 5.0
    rpm: float = 1400.0
    dryer: Dryer = "condenser"

    def __post_init__(self) -> None:
        if not LOAD_KG[0] <= self.load_kg <= LOAD_KG[1]:
            raise ValueError(f"the dry wash is {LOAD_KG[0]:g} to {LOAD_KG[1]:g} kg")
        if not RPM[0] <= self.rpm <= RPM[1]:
            raise ValueError(f"the spin is {RPM[0]:g} to {RPM[1]:g} turns a minute")
        if self.dryer not in get_args(Dryer):
            raise ValueError(f"no such dryer: {self.dryer}")


def moisture(rpm: float) -> float:
    """The water left after the spin, a share of the dry wash: straight lines between the source's three speeds."""
    for (n0, w0), (n1, w1) in pairwise(MOISTURE):
        if n0 <= rpm <= n1:
            return (w0 + (w1 - w0) * (rpm - n0) / (n1 - n0)) / 100
    raise ValueError(f"the source has no water left at {rpm:g} turns a minute")


def dry_kwh_kg(dryer: Dryer) -> float:
    """What a dryer takes from the socket for a kilogram of water: its weighted cycle over that cycle's water."""
    return CYCLE_KWH[dryer] / (CYCLE_MOISTURE * RATED_KG * (FULL_WEIGHT + HALF_WEIGHT / 2))


def latent_kwh_kg(celsius: float) -> float:
    """``H = 50.09 − 0.9298·τ − 65.19·τ²`` kJ/mol, ``τ = T/1000 K``: the heat to turn a kilogram of water into vapour."""
    if not 0 <= celsius <= 200:
        raise ValueError("the formula holds from 0 to 200 °C")
    tau = (celsius + 273.15) / 1000
    return (50.09 - 0.9298 * tau - 65.19 * tau * tau) / WATER_G_MOL * 1000 / KJ_KWH


@dataclass(frozen=True)
class TumbledryerFigures:
    #: The water, kg: in the dripping wash, thrown out by the spin, left for drying.
    wet_kg: float
    spun_kg: float
    left_kg: float
    #: The electricity for each, kWh, and the heat that evaporating the rest takes.
    spin_kwh: float
    dry_kwh: float
    heat_kwh: float
    #: The electricity a kilogram of water, Wh: by the spin, by the dryer; and how many times the spin's the dryer's is.
    spin_wh_kg: float
    dry_wh_kg: float
    times: float
    #: The heat to evaporate a kilogram, Wh, and the energy of motion of a kilogram that leaves the rim.
    heat_wh_kg: float
    fling_wh_kg: float
    rim_m_s: float
    #: Beside the slowest spin: the water a dryer is spared, kg, and the electricity saved, the longer spin's taken off, kWh.
    less_kg: float
    less_kwh: float


def figures(w: Wash) -> TumbledryerFigures:
    """The page's numbers for one load."""
    wet = w.load_kg * DRIPPING
    left = w.load_kg * moisture(w.rpm)
    less = w.load_kg * moisture(RPM[0]) - left
    dry, heat = dry_kwh_kg(w.dryer), latent_kwh_kg(WASH_C)
    rim = math.pi * DRUM_M * w.rpm / 60
    return TumbledryerFigures(
        wet_kg=wet,
        spun_kg=wet - left,
        left_kg=left,
        spin_kwh=(wet - left) * SPIN_KWH_KG,
        dry_kwh=left * dry,
        heat_kwh=left * heat,
        spin_wh_kg=1000 * SPIN_KWH_KG,
        dry_wh_kg=1000 * dry,
        times=dry / SPIN_KWH_KG,
        heat_wh_kg=1000 * heat,
        fling_wh_kg=rim * rim / 2 / KJ_KWH,
        rim_m_s=rim,
        less_kg=less,
        less_kwh=less * (dry - SPIN_KWH_KG),
    )


@dataclass(frozen=True)
class Moment:
    #: The water so far, kg: thrown out, evaporated, still in the wash; the electricity so far, kWh, and the heat for the vapour.
    spun_kg: float
    dried_kg: float
    left_kg: float
    spin_kwh: float
    dry_kwh: float
    heat_kwh: float


def moment(w: Wash, out: float) -> Moment:
    """The wash once the share ``out`` of its water is gone: first the spin's part, then the dryer's."""
    if not 0 <= out <= 1:
        raise ValueError("the share of the water gone is naught to one")
    f = figures(w)
    gone = out * f.wet_kg
    spun = min(gone, f.spun_kg)
    dried = min(gone - spun, f.left_kg)
    return Moment(
        spun_kg=spun,
        dried_kg=dried,
        left_kg=max(0.0, f.wet_kg - spun - dried),
        spin_kwh=f.spin_kwh * spun / f.spun_kg,
        dry_kwh=f.dry_kwh * dried / f.left_kg,
        heat_kwh=f.heat_kwh * dried / f.left_kg,
    )
