"""Two thirds for the cooling tower (the page ``coolingtower``): why a thermal power station must give most of its heat away.

**The model.** Heat ``Q`` comes in at the steam's temperature ``T_h``; whatever does not become electricity leaves at the cooling
water's ``T_c``. Carnot (1824; Wikipedia, "Carnot's theorem"): no machine between the two turns more than ``1 − T_c/T_h`` of the
heat into work. A real one reaches a share ``g`` of that limit, so ``P = g·(1 − T_c/T_h)·Q`` and ``Q − P`` has to be cooled away.

**Where it goes.** In a wet tower most of it evaporates water, the rest warms the air. The part that evaporates is :data:`EVAPORATED`,
from the rule of Rutberg and others (2011) as printed in the USGS's report 2013-5188 (equation 9), at 10 °C outside; the report's
own tower designs have 87 to 99 %, an older estimate it quotes "more than 60 percent". In a river the heat warms the water that runs past.

**The plants.** :data:`PLANTS` are Gösgen (steam at 280 °C, cooling water at 22 °C: Wikipedia; 3002 MW of heat, 1010 MW net: Swiss
Federal Office of Energy) and two of the table in Wikipedia's "Endoreversible thermodynamics" (after Callen 1985). Their share ``g`` is
the measured efficiency over the limit.

**Heat for houses** (:func:`heat_price`, derived here): heat led off at ``T_s`` instead of ``T_c`` could still have done the work
``1 − T_c/T_s``; a machine that reaches the share ``g`` loses ``g`` times that.

**What it leaves out**: the steam's real cycle, which takes in heat below ``T_h`` too and condenses some degrees above the cooling
water; how the share changes with load; the chimney's heat of a coal plant apart from the cooling water's; droplets a tower loses, the
water let off so that salt does not build up; the weather; the river's own loss of heat to the air. Nothing changes in time.
"""

from __future__ import annotations

from dataclasses import dataclass, replace

ZERO_C = 273.15
#: What a kilogram of water takes with it as it evaporates near 25 °C, J.
LATENT_J_KG = 2.442e6
#: What warms a cubic metre of water by one degree, J.
WATER_J_M3_K = 4.18e6
#: The part of a wet tower's heat that evaporates water (Rutberg's rule at 10 °C).
EVAPORATED = 0.77
#: Each plant's steam and cooling water, °C, and the share of the heat it really turns into electricity.
PLANTS = {"nuclear": (280.0, 22.0, 0.336), "coal": (565.0, 25.0, 0.36), "geothermal": (250.0, 80.0, 0.16)}
#: Between these temperatures Beznau sends its heat to the houses, °C: in summer, in winter.
SUPPLY_C = (80.0, 125.0)
#: What the engine takes: heat, MW; steam and cooling water, °C; the share of Carnot's limit; the river, m³/s.
HEAT_MW = (1.0, 10_000.0)
HOT_C = (150.0, 1_500.0)
COLD_C = (0.0, 120.0)
SHARE = (0.01, 1.0)
RIVER_M3_S = (10.0, 10_000.0)


@dataclass(frozen=True)
class Setup:
    #: The heat the reactor or the fire makes, MW.
    heat_mw: float = 3_000.0
    #: The steam and the cooling water, °C.
    hot_c: float = 280.0
    cold_c: float = 22.0
    #: g: how much of Carnot's limit the machine reaches.
    share: float = 0.72
    #: Where the rest goes: "tower" or "river".
    cooling: str = "tower"
    #: How much water runs past, m³/s: the Aare's mean at Beznau.
    river_m3_s: float = 565.0

    def __post_init__(self) -> None:
        if self.cooling not in ("tower", "river"):
            raise ValueError("the heat goes to a tower or a river")
        for name, value, (least, most) in (
            ("the heat, MW,", self.heat_mw, HEAT_MW),
            ("the steam, °C,", self.hot_c, HOT_C),
            ("the cooling water, °C,", self.cold_c, COLD_C),
            ("the share of the limit", self.share, SHARE),
            ("the river, m³/s,", self.river_m3_s, RIVER_M3_S),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is {least:g} to {most:g}")


@dataclass(frozen=True)
class CoolingtowerFigures:
    #: Carnot's limit and what this machine reaches, parts of the heat.
    limit: float
    efficiency: float
    #: The electricity, the heat to be cooled away, and the least a perfect machine would have to give away, MW.
    electric_mw: float
    waste_mw: float
    least_waste_mw: float
    #: In a tower: water evaporated, kg/s, and kg for each kilowatt-hour of electricity.
    evaporated_kg_s: float
    evaporated_kg_kwh: float
    #: In a river: how much warmer it is once mixed, K.
    warming_k: float


def limit(hot_c: float, cold_c: float) -> float:
    """Carnot's ``1 − T_c/T_h``, for heat from ``hot_c`` to ``cold_c``."""
    if not -ZERO_C < cold_c <= hot_c:
        raise ValueError("the steam is no colder than the cooling water")
    return 1 - (cold_c + ZERO_C) / (hot_c + ZERO_C)


def figures(s: Setup) -> CoolingtowerFigures:
    """The page's numbers for one power station."""
    most = limit(s.hot_c, s.cold_c)
    electric = s.share * most * s.heat_mw
    waste = s.heat_mw - electric
    evaporated = EVAPORATED * waste * 1e6 / LATENT_J_KG
    return CoolingtowerFigures(
        limit=most,
        efficiency=s.share * most,
        electric_mw=electric,
        waste_mw=waste,
        least_waste_mw=(1 - most) * s.heat_mw,
        evaporated_kg_s=evaporated,
        evaporated_kg_kwh=3.6 * evaporated / electric,
        warming_k=waste * 1e6 / (WATER_J_M3_K * s.river_m3_s),
    )


def plant(name: str, s: Setup) -> Setup:
    """This setup with one plant's temperatures and its share of the limit, to a whole percent."""
    if name not in PLANTS:
        raise ValueError("no such plant")
    hot, cold, measured = PLANTS[name]
    return replace(s, hot_c=hot, cold_c=cold, share=round(measured / limit(hot, cold), 2))


def heat_price(s: Setup, supply_c: float) -> float:
    """The electricity lost for each unit of heat led off at ``supply_c`` for houses instead of at the cooling water's temperature."""
    return s.share * limit(supply_c, s.cold_c)
