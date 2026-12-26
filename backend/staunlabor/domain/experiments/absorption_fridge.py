"""The fridge without a motor (the page ``flamefridge``): a flame behind the fridge, and cold inside.

An absorption fridge has no compressor. Ammonia evaporates inside and takes heat with it, water behind the fridge swallows the
vapour, the flame boils it out of the water again, and it condenses in the warm coil on top (Wikipedia, "Absorption
refrigerator"). Heat goes in at two places, the boiler and the evaporator, and out at one, to the room.

* **The balance** (:func:`figures`). ``Q_o = Q_g + Q_e``: the room gets the flame's heat and what was drawn from the cold.
* **The limit** (:func:`limit`). Between three temperatures no machine draws more than
  ``Q_e/Q_g = (1 - T_o/T_g) * T_e/(T_o - T_e)``: a Carnot engine from the boiler to the room drives a Carnot fridge (IIT Kharagpur,
  "Refrigeration and Air Conditioning", lesson 14). At the limit the machine makes no entropy, below it ``entropy_w_k``.
* **The share** of that limit a machine reaches. ``SHARE`` = 0.08 is **chosen** so that the start has the 0.2 which the German
  Wikipedia names for the small ones. That it stays the same when the temperatures change is **assumed**.
* **The pressures.** The whole ring stands under one pressure, for nothing in it pumps. Ammonia condenses ``STEP_K`` above the
  room (**assumed**), and ``total_bar`` is the **least** pressure at which it can. The real one is set by what the maker charged
  the ring with: 23.8 bar in the unit Najjaran and others measured (HEFAT 2017), where this gives 13.1. The ammonia evaporates in
  the cold because hydrogen makes up the rest there, so ``hydrogen_bar`` is a least value too. What the ammonia has of the
  pressure is at most its vapour pressure at the evaporator's temperature. Vapour pressure and heat content are the
  NIST WebBook's, every 5 °C; between them ``ln p`` is straight over ``1/T`` and the heat content over ``T``.
* **The minibars** (``MINIBARS``) are three figures each from one maker's catalogue.

Left out: the water that boils off with the ammonia and what it costs, how hot the boiler must be to drive any ammonia out at
all, that ``STEP_K`` and the evaporator's own step to the food grow with the heat moved, the heat exchangers between the parts,
the hydrogen's own circuit and the bubbles that lift the water; the flame's heat that goes up the chimney.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

ZERO_K = 273.15
#: The sliders' ends, °C: the boiler, the room, the evaporator; the boiler's heat, W; the share of the limit.
HOT_C = (60.0, 220.0)
ROOM_C = (15.0, 40.0)
COLD_C = (-30.0, 8.0)
HEAT_W = (50.0, 400.0)
SHARES = (0.02, 1.0)
#: Chosen: it makes the start's ratio the 0.2 of small absorption fridges.
SHARE = 0.08
#: How much warmer than the room the ammonia condenses, assumed.
STEP_K = 10.0
#: Ammonia, saturated, from ``TABLE_FROM_C`` on every ``TABLE_STEP_C`` (NIST Chemistry WebBook): the pressure in bar, the heat
#: content of the liquid and of the vapour in kJ/kg.
TABLE_FROM_C = -30.0
TABLE_STEP_C = 5.0
AMMONIA = (
    (1.1938, 209.25, 1569.0),
    (1.5142, 231.71, 1576.2),
    (1.9003, 254.28, 1583.1),
    (2.3611, 276.95, 1589.7),
    (2.9064, 299.74, 1595.9),
    (3.5466, 322.64, 1601.9),
    (4.2925, 345.67, 1607.4),
    (5.1556, 368.85, 1612.6),
    (6.1479, 392.17, 1617.4),
    (7.2819, 415.65, 1621.7),
    (8.5704, 439.32, 1625.6),
    (10.027, 463.17, 1629.0),
    (11.665, 487.25, 1631.8),
    (13.500, 511.56, 1634.1),
    (15.545, 536.12, 1635.8),
    (17.817, 560.97, 1636.8),
    (20.330, 586.14, 1637.1),
)
#: One maker's minibars (Dometic HiPro Care, catalogue): electricity in kWh a day, noise in dB(A), room inside in litres.
MINIBARS = {"absorption": (0.67, 0.0, 33.0), "compressor": (0.21, 36.0, 49.0)}


@dataclass(frozen=True)
class Fridge:
    #: T_g: the boiler over the flame, °C.
    hot_c: float = 175.0
    #: T_o: the room, °C.
    room_c: float = 25.0
    #: T_e: the evaporator inside, °C.
    cold_c: float = -10.0
    #: Q_g: the heat that gets into the boiler, W.
    heat_w: float = 120.0
    #: The part of the limit the machine reaches.
    share: float = SHARE

    def __post_init__(self) -> None:
        if not HOT_C[0] <= self.hot_c <= HOT_C[1]:
            raise ValueError("the boiler is at 60 to 220 °C")
        if not ROOM_C[0] <= self.room_c <= ROOM_C[1]:
            raise ValueError("the room is at 15 to 40 °C")
        if not COLD_C[0] <= self.cold_c <= COLD_C[1]:
            raise ValueError("the evaporator is at -30 to 8 °C")
        if not HEAT_W[0] <= self.heat_w <= HEAT_W[1]:
            raise ValueError("the boiler gets 50 to 400 W")
        if not SHARES[0] <= self.share <= SHARES[1]:
            raise ValueError("a machine reaches 0.02 to 1 of the limit")


@dataclass(frozen=True)
class FridgeFigures:
    #: What the flame's heat could give as work, and the heat which one joule of work could draw from the cold.
    engine: float
    lift: float
    #: Their product, and what the machine reaches: heat drawn for the flame's heat.
    limit: float
    ratio: float
    #: Drawn from the cold, and given to the room.
    drawn_w: float
    out_w: float
    #: The entropy the machine makes.
    entropy_w_k: float
    #: Where the ammonia condenses, the least pressure of the ring that lets it, and what of that is ammonia's and hydrogen's in
    #: the evaporator.
    condenses_c: float
    total_bar: float
    ammonia_bar: float
    hydrogen_bar: float
    #: What a kilogram of ammonia takes from the cold, and the ammonia that evaporates in an hour.
    takes_kj_kg: float
    ammonia_g_h: float


def _ammonia(celsius: float) -> tuple[float, float, float]:
    """Saturated ammonia between the table's points: pressure, heat content of the liquid and of the vapour."""
    k = min(len(AMMONIA) - 2, math.floor((celsius - TABLE_FROM_C) / TABLE_STEP_C))
    below = TABLE_FROM_C + k * TABLE_STEP_C
    low, high = AMMONIA[k], AMMONIA[k + 1]
    cold, warm, here = (t + ZERO_K for t in (below, below + TABLE_STEP_C, celsius))
    part = (celsius - below) / TABLE_STEP_C
    bar = low[0] * (high[0] / low[0]) ** ((1 / cold - 1 / here) / (1 / cold - 1 / warm))
    return bar, low[1] + part * (high[1] - low[1]), low[2] + part * (high[2] - low[2])


def limit(f: Fridge) -> float:
    """``(1 - T_o/T_g)*T_e/(T_o - T_e)``: the most heat drawn from the cold for each joule of the flame's."""
    hot, room, cold = f.hot_c + ZERO_K, f.room_c + ZERO_K, f.cold_c + ZERO_K
    return (1 - room / hot) * cold / (room - cold)


def figures(f: Fridge) -> FridgeFigures:
    """The page's numbers for ``f``."""
    hot, room, cold = f.hot_c + ZERO_K, f.room_c + ZERO_K, f.cold_c + ZERO_K
    ratio = f.share * limit(f)
    drawn = ratio * f.heat_w
    out = f.heat_w + drawn
    total, liquid, _ = _ammonia(f.room_c + STEP_K)
    ammonia, _, vapour = _ammonia(f.cold_c)
    takes = vapour - liquid
    return FridgeFigures(
        engine=1 - room / hot,
        lift=cold / (room - cold),
        limit=limit(f),
        ratio=ratio,
        drawn_w=drawn,
        out_w=out,
        entropy_w_k=out / room - f.heat_w / hot - drawn / cold,
        condenses_c=f.room_c + STEP_K,
        total_bar=total,
        ammonia_bar=ammonia,
        hydrogen_bar=total - ammonia,
        takes_kj_kg=takes,
        ammonia_g_h=3600 * drawn / takes,
    )
