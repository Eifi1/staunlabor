"""Cooking with sunlight (the page ``sunoven``): a mirror dish gathers the sun on a black pot, and the pot boils if it gets hot enough.

**The model.** The dish stands square to the sun. Of the light that falls on its opening, ``π·D²/4·G``, the share ``s`` ends up as
heat in the pot. The pot loses heat the faster the warmer it is, ``k·(T − T_a)``, Newton's law of cooling. So the water and its
pot, ``C`` joules a degree, warm by ``C·dT/dt = P − k·(T − T_a)``: fast at first, then ever slower towards the temperature at
which the loss has caught up, ``T_a + P/k``. If that lies above 100 °C the water boils and stays at 100 °C, what comes in beyond
the loss going into steam; if not, no patience helps. A straight line for the loss is what the field's own test standard uses
(ASAE S580.1, as A. Bigelow and others describe it, ISES Solar World Congress 2021).

**Measured, and where.** S. S. Gawande's thesis (DBSKKV Dapoli, 2019) heated and cooled a litre in a black aluminium pot of 1.56 kg
on a dish of 1.4 m, an SK14. ``k`` is fitted here to its table of 37 cooling temperatures: a time constant of 102 min, 0.92 W/K.
The thesis itself says 20 min and from it 32.95 W/(m²·K), five times as much: it read the slope a sample, five minutes, as a slope a minute. The share
is the 0.42 of Mullick and others (1991), as the thesis quotes it; the thesis's own dish comes to 0.23 on its heating curve.

**What it leaves out**: the sun that falls on the pot itself and the shadow the pot throws on the dish, wind, clouds and a sun
that moves on, the lid's give; the loss bends upwards when the pot gets much hotter, as radiation grows with the fourth power of the temperature.
The line was measured with the water 10 to 66 °C above the air, so no highest temperature above :data:`TRUSTED_C` is given: as
hot the air in the same pot got, empty.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Water's heat capacity as the test standard takes it, J/(kg·K).
WATER_J_KGK = 4186.0
#: The empty pot with its lid: 1.56 kg of aluminium at 0.92 kJ/(kg·K), J/K.
POT_J_K = 1.56 * 920.0
#: What it takes to turn a kilogram of water at 100 °C into steam, J.
STEAM_J_KG = 2.257e6
#: Where water boils at the sea, °C.
BOIL_C = 100.0
#: The highest temperature the figures name, °C.
TRUSTED_C = 160.0
#: What the engine takes: the dish across, m; the sun, W/m²; the share; the water, kg; the loss, W/K; the air, °C.
DISH_M = (0.1, 5.0)
SUN_W_M2 = (50.0, 1_400.0)
SHARE = (0.01, 1.0)
WATER_KG = (0.1, 50.0)
LOSS_W_K = (0.05, 50.0)
AIR_C = (-30.0, 50.0)


@dataclass(frozen=True)
class Cooker:
    #: D: the dish's opening, across.
    dish_m: float = 1.0
    #: G: the direct sun on a surface square to it.
    sun_w_m2: float = 850.0
    #: s: how much of the light on the dish becomes heat in the pot.
    share: float = 0.42
    water_kg: float = 1.0
    #: k: what the pot loses for each degree it is warmer than the air.
    loss_w_k: float = 0.92
    #: T_a: the air, and the water when it is put on.
    air_c: float = 20.0

    def __post_init__(self) -> None:
        if not DISH_M[0] <= self.dish_m <= DISH_M[1]:
            raise ValueError("the dish is 0.1 to 5 m across")
        if not SUN_W_M2[0] <= self.sun_w_m2 <= SUN_W_M2[1]:
            raise ValueError("the sun gives 50 to 1400 W/m²")
        if not SHARE[0] <= self.share <= SHARE[1]:
            raise ValueError("the share is 0.01 to 1")
        if not WATER_KG[0] <= self.water_kg <= WATER_KG[1]:
            raise ValueError("the pot holds 0.1 to 50 kg of water")
        if not LOSS_W_K[0] <= self.loss_w_k <= LOSS_W_K[1]:
            raise ValueError("the pot loses 0.05 to 50 W/K")
        if not AIR_C[0] <= self.air_c <= AIR_C[1]:
            raise ValueError("the air is -30 to 50 °C")


@dataclass(frozen=True)
class SunovenFigures:
    #: What falls on the dish, and P, what of it becomes heat in the pot, W; none with the dish in the shade.
    sunlight_w: float
    caught_w: float
    #: What the pot loses now, and what is left to warm it, W (below naught when it cools).
    lost_w: float
    net_w: float
    #: Where the loss would have caught up in the sun, °C; None above :data:`TRUSTED_C`.
    hottest_c: float | None
    #: From cold until the water boils, in the sun all the time, min; None if it never does.
    boil_min: float | None
    #: The smallest dish that still gets water to boil, however long it takes, m.
    least_dish_m: float
    #: The heat in the water above the air's temperature, kJ.
    water_kj: float
    #: The steam that leaves, g/min: none before it boils.
    steam_g_min: float


def _check_water(cooker: Cooker, water_c: float) -> None:
    if not cooker.air_c <= water_c <= BOIL_C:
        raise ValueError("the water is as warm as the air at least and boils at 100 °C")


def _caught_w(cooker: Cooker) -> float:
    return cooker.share * cooker.sun_w_m2 * math.pi * cooker.dish_m**2 / 4


def _heat_j_k(cooker: Cooker) -> float:
    return cooker.water_kg * WATER_J_KGK + POT_J_K


def after(cooker: Cooker, water_c: float, seconds: float, shaded: bool) -> float:
    """The water ``seconds`` later, °C, exactly: what is missing to the balance shrinks by the same share in equal times."""
    _check_water(cooker, water_c)
    if not 0 <= seconds < math.inf:
        raise ValueError("the time is naught or more")
    balance = cooker.air_c + (0.0 if shaded else _caught_w(cooker) / cooker.loss_w_k)
    warmed = balance + (water_c - balance) * math.exp(-seconds * cooker.loss_w_k / _heat_j_k(cooker))
    # Not below the air by a last bit either: the next step would refuse it.
    return min(BOIL_C, max(cooker.air_c, warmed))


def figures(cooker: Cooker, water_c: float, shaded: bool) -> SunovenFigures:
    """The page's numbers with the water at ``water_c``, the dish in the sun or in the shade."""
    _check_water(cooker, water_c)
    caught, loss = _caught_w(cooker), cooker.loss_w_k
    rise = caught / loss
    to_boil = BOIL_C - cooker.air_c
    incoming = 0.0 if shaded else caught
    net = incoming - loss * (water_c - cooker.air_c)
    return SunovenFigures(
        sunlight_w=0.0 if shaded else caught / cooker.share,
        caught_w=incoming,
        lost_w=loss * (water_c - cooker.air_c),
        net_w=net,
        hottest_c=cooker.air_c + rise if cooker.air_c + rise <= TRUSTED_C else None,
        boil_min=_heat_j_k(cooker) / loss * math.log(rise / (rise - to_boil)) / 60 if rise > to_boil else None,
        least_dish_m=math.sqrt(4 * loss * to_boil / (math.pi * cooker.share * cooker.sun_w_m2)),
        water_kj=cooker.water_kg * WATER_J_KGK * (water_c - cooker.air_c) / 1000,
        steam_g_min=60_000 * net / STEAM_J_KG if water_c >= BOIL_C and net > 0 else 0.0,
    )
