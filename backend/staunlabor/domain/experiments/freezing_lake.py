"""Why a lake freezes from the top (the page ``lakefreeze``): a lake cools through a cold autumn, layers itself and
freezes; and two lakes there are not, one whose water has no four-degree peak, one whose ice sinks.

**Water's density** (:func:`density_kg_m3`) is Tanaka and others' formula (*Metrologia* 38, 301, 2001, as the library
chempy writes it, 0 to 40 °C): heaviest at 3.983 °C, 999.975 kg/m³; at 0 °C 999.843. Ice is far lighter still, 916.2.

**Cooling.** The lake loses ``γ·(T − T_air)`` through each square metre, ``γ`` = 20 W/(m²·K), what Leppäranta estimates
for lakes in southern Finland (quoted by Olsthoorn, arXiv 2208.09471). The same ``γ`` is taken over water and over ice.

1. *Mixing.* While cooling makes the top water heavier it sinks, and the whole lake of depth ``D`` cools as one body by
   Newton's law, ``T = T_air + (T₀ − T_air)·e^{−t/τ}``, ``τ = ρcD/γ``.
2. *A cold skin.* From 3.983 °C on colder water is lighter and stays on top. Only what the wind stirs, ``d`` deep, cools
   on to 0 °C, by the same law with ``d`` for ``D``; below it stays at 3.983 °C. Where the wind stirs to the bottom the
   whole lake goes to 0 °C ("cryomictic", Yang and others 2021, in Wikipedia's "Dimictic lake").
3. *Ice.* It floats, and the heat of all further ice has to go up through it: the growth of the page ``ice``
   (:func:`lake_ice.thickness_m`, Stefan's law with the air's resistance).

**Without the peak** (``plain``: the colder, the heavier, down to 0 °C) step 1 goes on to 0 °C: later ice, a colder
bottom, but the ice still floats and still shields. **If ice sank** (``sinks``) the top would stay open water at 0 °C and
lose ``γ·(0 − T_air)`` day after day: the sinking ice first cools the water below to 0 °C as it melts there, then lies on
the bottom, and the lake fills with ice evenly in time until it is solid.

**Chosen, not sourced**: the start at 10 °C, the air's one temperature, the sharp foot of the stirred layer, that sinking
ice cools the water below evenly, and that it packs without gaps.

**Left out**: sun, snow, inflows, the warmth of the lake's bed; conduction from the deep water up to the ice (once the ice
is thicker than the cold skin was, its water comes from 3.983 °C and costs 5 % more heat); the change of water's volume
with its warmth; pressure, which shifts the peak in very deep lakes.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments import lake_ice
from staunlabor.domain.experiments.lake_ice import DAY_S, FUSION_J_KG, ICE_DENSITY_KG_M3

World = Literal["real", "plain", "sinks"]
Stage = Literal["mixing", "skin", "chilling", "ice", "filling", "solid"]

WORLDS: tuple[World, ...] = ("real", "plain", "sinks")

#: Tanaka and others 2001: the peak's temperature °C and density kg/m³, and the formula's other three parameters.
DENSEST_C = 3.983035
DENSEST_KG_M3 = 999.974950
TANAKA_A2 = 301.797
TANAKA_A3 = 522528.9
TANAKA_A4 = 69.34881
#: The formula's range, °C.
DENSITY_C = (0.0, 40.0)

#: Water for the heat's bookkeeping: kg/m³, and J/(kg·K) at 20 °C (Wikipedia, "Properties of water").
WATER_KG_M3 = 1000.0
WATER_J_KG_K = 4184.0
#: The lake's heat loss, W/(m²·K).
LOSS_W_M2_K = 20.0
#: The lake as the cold comes, °C.
START_C = 10.0

#: The page's ranges: the air °C, the lake's depth and how deep the wind stirs, m, the days. The least depth is more
#: than the thickest floating ice, so that a real lake here never freezes through.
AIR_C = (-30.0, -1.0)
DEPTH_M = (3.0, 20.0)
STIR_LEAST_M = 0.5
DAYS = (0.0, 120.0)


@dataclass(frozen=True)
class Lake:
    """The lake and its winter: the air °C, the depth and how deep the wind stirs once the lake is at the peak, m, and
    which water it holds."""

    air_c: float = -10.0
    depth_m: float = 5.0
    stir_m: float = 1.0
    world: World = "real"

    def __post_init__(self) -> None:
        if not AIR_C[0] <= self.air_c <= AIR_C[1]:
            raise ValueError("a frost of -30 to -1 °C")
        if not DEPTH_M[0] <= self.depth_m <= DEPTH_M[1]:
            raise ValueError("a lake 3 to 20 m deep")
        if not STIR_LEAST_M <= self.stir_m <= self.depth_m:
            raise ValueError("the wind stirs half a metre, or more down to the bottom")
        if self.world not in WORLDS:
            raise ValueError("the water is one of real, plain, sinks")


@dataclass(frozen=True)
class LakeFigures:
    """The lake on a day: when it reached the peak (``plain``: never), when the first ice forms, when all its water is
    at 0 °C and when it is solid (both only if ice sinks), days; the stage; the water's temperature at the top and at the
    bottom, °C; the ice's thickness, m, and the share of the lake's water that is ice."""

    peak_d: float | None
    first_ice_d: float
    cold_d: float | None
    solid_d: float | None
    stage: Stage
    top_c: float
    deep_c: float
    ice_m: float
    frozen: float


def density_kg_m3(temp_c: float) -> float:
    """Tanaka's ``ρ_m·(1 − (T − T_m)²·(T + a₂)/(a₃·(T + a₄)))``, 0 to 40 °C."""
    if not DENSITY_C[0] <= temp_c <= DENSITY_C[1]:
        raise ValueError("water of 0 to 40 °C")
    off = temp_c - DENSEST_C
    return DENSEST_KG_M3 * (1 - off * off * (temp_c + TANAKA_A2) / (TANAKA_A3 * (temp_c + TANAKA_A4)))


def cooling_d(air_c: float, deep_m: float, from_c: float, to_c: float) -> float:
    """Days until a body of water ``deep_m`` deep has cooled ``from_c`` to ``to_c``: ``τ·ln((T₀ − T_air)/(T − T_air))``."""
    return _tau_d(deep_m) * math.log((from_c - air_c) / (to_c - air_c))


def _tau_d(deep_m: float) -> float:
    return WATER_KG_M3 * WATER_J_KG_K * deep_m / LOSS_W_M2_K / DAY_S


def _cooled_c(air_c: float, deep_m: float, from_c: float, days: float) -> float:
    return air_c + (from_c - air_c) * math.exp(-days / _tau_d(deep_m))


def _open_loss_d(air_c: float) -> float:
    """What a square metre of open water at 0 °C loses in a day, J."""
    return LOSS_W_M2_K * -air_c * DAY_S


def floating_ice_m(air_c: float, days: float) -> float:
    """Floating ice ``days`` after the first skin, by the page ``ice``'s law, m."""
    frost = lake_ice.Lake(air_c=air_c, wind_w_m2_k=LOSS_W_M2_K)
    return lake_ice.thickness_m(frost, days * DAY_S)


def figures(lake: Lake, days: float) -> LakeFigures:
    if not DAYS[0] <= days <= DAYS[1]:
        raise ValueError("a day from 0 to 120")
    turning_c = 0.0 if lake.world == "plain" else DENSEST_C
    mixed_d = cooling_d(lake.air_c, lake.depth_m, START_C, turning_c)
    first_d = mixed_d + (0.0 if lake.world == "plain" else cooling_d(lake.air_c, lake.stir_m, DENSEST_C, 0.0))
    cold_d = solid_d = None
    if lake.world == "sinks":
        a_day = _open_loss_d(lake.air_c)
        cold_d = first_d + WATER_KG_M3 * WATER_J_KG_K * (lake.depth_m - lake.stir_m) * DENSEST_C / a_day
        solid_d = cold_d + WATER_KG_M3 * FUSION_J_KG * lake.depth_m / a_day

    stage: Stage
    ice_m = frozen = 0.0
    if days < mixed_d:
        stage = "mixing"
        top_c = deep_c = _cooled_c(lake.air_c, lake.depth_m, START_C, days)
    elif days < first_d:
        stage = "skin"
        top_c = _cooled_c(lake.air_c, lake.stir_m, DENSEST_C, days - mixed_d)
        deep_c = top_c if lake.stir_m == lake.depth_m else DENSEST_C
    elif cold_d is None or solid_d is None:
        stage, top_c = "ice", 0.0
        deep_c = 0.0 if lake.world == "plain" or lake.stir_m == lake.depth_m else DENSEST_C
        ice_m = floating_ice_m(lake.air_c, days - first_d)
        frozen = ice_m * ICE_DENSITY_KG_M3 / (WATER_KG_M3 * lake.depth_m)
    elif days < cold_d:
        stage, top_c = "chilling", 0.0
        deep_c = DENSEST_C * (cold_d - days) / (cold_d - first_d)
    else:
        top_c = deep_c = 0.0
        frozen = min(1.0, (days - cold_d) / (solid_d - cold_d))
        stage = "solid" if frozen == 1.0 else "filling"
        ice_m = frozen * lake.depth_m * WATER_KG_M3 / ICE_DENSITY_KG_M3
    return LakeFigures(
        peak_d=None if lake.world == "plain" else mixed_d,
        first_ice_d=first_d,
        cold_d=cold_d,
        solid_d=solid_d,
        stage=stage,
        top_c=top_c,
        deep_c=deep_c,
        ice_m=ice_m,
        frozen=frozen,
    )
