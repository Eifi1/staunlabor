"""Heat uphill: a heat pump that warms a house with cold air, and the fridge, the same machine indoors.

The exhibit (the page ``heatpump``) follows one kilowatt-hour of electricity
through a heat pump. A refrigerant boils in the cold coil and takes heat from
the air, a compressor squeezes its vapour, it condenses in the warm coil and
gives the heat to the water of the heating, and a valve lets it back:

* **The balance.** What comes out warm is what was drawn from the cold side and
  the work: ``Q_w = Q_c + W``. The coefficient of performance is ``Q_w/W``.
* **The limit.** No machine between two temperatures does better than
  ``T_w/(T_w - T_c)``, in kelvins (Carnot; English Wikipedia, "Coefficient of
  performance"). It is the height that costs, not the heat.
* **The share.** A real machine reaches a part of that. ``SHARE`` is **fitted**
  here to the medians of the 26 air-to-water machines which the Swiss test
  centre WPZ lists as measured by EN 14511:2011 and 2013 (``MEASURED``), taken
  between the air's temperature and that of the water flowing off: 0.36 to 0.41
  at eight test points, so one number does for all of them within 8 per cent.
* **The refrigerant** is propane (R-290). Its vapour pressure is the NIST
  WebBook's, every 5 °C, between them straight in ``ln p`` over ``1/T``. That it
  boils 5 K below the air and condenses 5 K above the water is **assumed**:
  without some such step no heat would flow.
* **The kitchen.** What a fridge draws from its inside came from the kitchen,
  through its walls or its open door, and goes back there behind it. What stays
  in the kitchen is the electricity alone.

Left out: frost on the outdoor coil and its thawing apart from what the
measurements contain, the superheating and undercooling of the refrigerant, a
machine throttled down, the pumps of the heating, hot tap water, how much heat
the machine can supply at all, the seasons. That a
fridge reaches the same share is **assumed**; what stays in the kitchen does not
depend on it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

__all__ = [
    "APPROACH_K",
    "COLD_LEAST",
    "COLD_MOST",
    "HEAT_KWH",
    "MEASURED",
    "PLACES",
    "PROPANE_BAR",
    "PROPANE_FROM_C",
    "PROPANE_STEP_C",
    "SHARE",
    "SHARE_LEAST",
    "WARM_LEAST",
    "WARM_MOST",
    "ZERO_K",
    "HeatpumpFigures",
    "Machine",
    "figures",
    "limit",
    "performance",
    "pressure_bar",
]

ZERO_K = 273.15
#: The machine warms a house, or stands in the kitchen as a fridge.
PLACES = ("house", "fridge")
#: The part of Carnot's limit a machine reaches, fitted to ``MEASURED``.
SHARE = 0.38
SHARE_LEAST = 0.3
#: The refrigerant's step to the air and to the water, assumed.
APPROACH_K = 5.0
COLD_LEAST = -25.0
COLD_MOST = 20.0
WARM_LEAST = 25.0
WARM_MOST = 70.0
#: The heat whose price in electricity the page names.
HEAT_KWH = 10.0
#: WPZ, results of 29 May 2026, pages 13 to 16: the air, the water flowing off
#: (°C), the median coefficient of performance of the machines measured there.
MEASURED = (
    (10.0, 35.0, 4.5),
    (7.0, 35.0, 4.25),
    (2.0, 35.0, 3.4),
    (-7.0, 35.0, 2.85),
    (-15.0, 35.0, 2.3),
    (7.0, 45.0, 3.4),
    (7.0, 55.0, 2.8),
    (-7.0, 55.0, 2.0),
)
#: Propane's vapour pressure in bar from ``PROPANE_FROM_C`` on, every
#: ``PROPANE_STEP_C`` (NIST Chemistry WebBook, saturation properties).
PROPANE_FROM_C = -30.0
PROPANE_STEP_C = 5.0
PROPANE_BAR = (
    1.6783,
    2.0343,
    2.4452,
    2.9162,
    3.4528,
    4.0604,
    4.7446,
    5.5112,
    6.3660,
    7.3151,
    8.3646,
    9.5207,
    10.790,
    12.179,
    13.694,
    15.343,
    17.133,
    19.072,
    21.167,
    23.429,
    25.868,
    28.493,
)


def _within(value: float, least: float, most: float) -> bool:
    return math.isfinite(value) and least <= value <= most


@dataclass(frozen=True)
class Machine:
    """Where it stands, the cold side (the air outside, or the fridge's inside),
    the warm side (the heating's water, or the coil behind the fridge), both in
    °C, and the share of Carnot's limit it reaches. The start: a frosty day at
    the test's −7 °C and a floor heating's 35 °C."""

    place: str = "house"
    cold_c: float = -7.0
    warm_c: float = 35.0
    share: float = SHARE

    def __post_init__(self) -> None:
        if self.place not in PLACES:
            raise ValueError("the machine warms a house or is a fridge")
        if not _within(self.cold_c, COLD_LEAST, COLD_MOST):
            raise ValueError(f"the cold side is at {COLD_LEAST} to {COLD_MOST} °C")
        if not _within(self.warm_c, WARM_LEAST, WARM_MOST):
            raise ValueError(f"the warm side is at {WARM_LEAST} to {WARM_MOST} °C")
        if not _within(self.share, SHARE_LEAST, 1.0):
            raise ValueError(f"a machine reaches {SHARE_LEAST} to 1 of the limit")


@dataclass(frozen=True)
class HeatpumpFigures:
    """What one kilowatt-hour of electricity does, and the refrigerant's two ends."""

    #: How much warmer the warm side is, in K.
    lift_k: float
    #: Carnot's limit and what the machine reaches: kWh of heat for one of electricity.
    limit: float
    cop: float
    #: Drawn from the cold side, for one kWh of electricity.
    drawn_kwh: float
    #: What the walls and the door let back to the cold side, once all is steady.
    back_kwh: float
    #: What the machine brings the room: the house all the heat, the kitchen the heat less what was its own.
    gain_kwh: float
    #: The electricity for ``HEAT_KWH`` of heat.
    electricity_kwh: float
    #: Where propane boils and condenses, its pressures there, and how many times the compressor squeezes it.
    boils_c: float
    condenses_c: float
    low_bar: float
    high_bar: float
    squeeze: float


def limit(cold_c: float, warm_c: float) -> float:
    """Carnot's ``T_w/(T_w - T_c)``, in kelvins."""
    if not (math.isfinite(cold_c) and math.isfinite(warm_c) and -ZERO_K < cold_c < warm_c):
        raise ValueError("the warm side is warmer than the cold one")
    return (warm_c + ZERO_K) / (warm_c - cold_c)


def performance(m: Machine) -> float:
    """The heat out for the electricity in: the machine's share of the limit."""
    return m.share * limit(m.cold_c, m.warm_c)


def pressure_bar(celsius: float) -> float:
    """Propane's vapour pressure: between the table's points ``ln p`` is straight in ``1/T``."""
    last = len(PROPANE_BAR) - 1
    if not _within(celsius, PROPANE_FROM_C, PROPANE_FROM_C + last * PROPANE_STEP_C):
        raise ValueError("propane's pressure is tabulated from -30 to 75 °C")
    k = min(last - 1, math.floor((celsius - PROPANE_FROM_C) / PROPANE_STEP_C))
    below = PROPANE_FROM_C + k * PROPANE_STEP_C + ZERO_K
    above = below + PROPANE_STEP_C
    part = (1 / below - 1 / (celsius + ZERO_K)) / (1 / below - 1 / above)
    return PROPANE_BAR[k] * (PROPANE_BAR[k + 1] / PROPANE_BAR[k]) ** part


def figures(m: Machine) -> HeatpumpFigures:
    """All the page shows of one machine."""
    cop = performance(m)
    drawn = cop - 1
    # The house loses all its heat to the air outside, the fridge's inside takes back what was drawn from it.
    back = cop if m.place == "house" else drawn
    boils = m.cold_c - APPROACH_K
    condenses = m.warm_c + APPROACH_K
    low = pressure_bar(boils)
    high = pressure_bar(condenses)
    return HeatpumpFigures(
        lift_k=m.warm_c - m.cold_c,
        limit=limit(m.cold_c, m.warm_c),
        cop=cop,
        drawn_kwh=drawn,
        back_kwh=back,
        gain_kwh=cop if m.place == "house" else cop - drawn,
        electricity_kwh=HEAT_KWH / cop,
        boils_c=boils,
        condenses_c=condenses,
        low_bar=low,
        high_bar=high,
        squeeze=high / low,
    )
