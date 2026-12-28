"""The ground that turns to soup (the page ``liquefaction``): wet sand under an earthquake, cycle by cycle, until its water carries what its
grains carried before.

**At rest** (:func:`ground`). At the depth ``z`` the weight of everything above presses with ``σ = γ·d + γ_sat·(z − d)``, ``d`` the depth of the
water table. The water carries ``u₀ = γ_w·(z − d)`` of it, the grains the rest, Terzaghi's effective stress ``σ' = σ − u``. Only that rest gives
sand its strength.

**The shaking** (Idriss and Boulanger, *SPT-based liquefaction triggering procedures*, UCD/CGM-10/02, 2010, section 2.2). Each cycle shears the
sand with ``CSR = 0.65·(a/g)·(σ/σ₀')·r_d`` of the grains' load (Seed and Idriss), ``r_d`` the ground's give with depth. What the sand withstands
for a magnitude of 7.5, ``CRR₇.₅``, follows from the blows a standard probe takes for a foot, ``(N₁)₆₀cs``; it is a curve drawn through 230 real
places, so that few that turned to soup lie outside it. ``K_σ`` corrects for the load on top, ``MSF`` for the earthquake's length.

**The cycles** (Boulanger and Idriss, UCD/CGM-14/01, 2014, appendix A). Strength falls with the number of cycles as ``CRR = a·N^(−b)``, ``b`` =
0.34 for sand, and a magnitude of 7.5 counts as 15 even cycles. So a magnitude shakes for ``n = 15·MSF^(−1/b)`` cycles (:func:`cycles_of`), and
the sand gives way after ``N_L = 15·(CRR₇.₅·K_σ/CSR)^(1/b)`` (:func:`cycles_to_soup`). The two agree by construction: ``(N_L/n)^b`` is the
factor of safety ``CRR₇.₅·MSF·K_σ/CSR``.

**The water's share** (Seed, Martin and Lysmer 1975, as Hubler, Athanasopoulos-Zekkos and Zekkos 2023 give it): after ``N`` of ``N_L`` cycles
the water has taken over ``r_u = 1/2 + arcsin(2·(N/N_L)^(1/α) − 1)/π`` of the grains' load, ``α`` = 0.7. At ``r_u = 1`` the grains carry nothing.

**The empty shaft** (:func:`_rise_m`). A manhole ``SHAFT_M`` deep, lighter than wet sand and heavier than water. Once the sand at its foot is
soup, the soup presses there with the whole load ``σ``. The shaft rises until that pressure just bears its weight, at the depth ``σ(z) = γ_s·h``,
but no higher than the top of the soup.

**What it leaves out.** The sand is equally dense at every depth. No water moves between the depths, during the shaking or after it, so there
are no sand boils, and nothing settles. Sand that has turned to soup shakes on as before, though soup passes on no shear. The house's own
weight and the friction on the shaft's wall. Whether a house stands or falls: the page's drawing leans it by a rule of its own.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Weights of a cubic metre, kN: sand above and below the water table (UCD/CGM-10/02, appendix C, Niigata) and water.
DRY_KN = 18.1
WET_KN = 19.6
WATER_KN = 9.81
#: One atmosphere, kPa.
ATM_KPA = 101.325
#: The even cycle's share of the strongest jolt.
EVEN = 0.65
#: The cycles of a magnitude of 7.5, and how strength falls with their number.
CYCLES_75 = 15.0
SLOPE = 0.34
#: The bend of the water's share over the cycles.
BEND = 0.7
#: The shaft: its depth, m, and its mean weight, kN for a cubic metre (assumed).
SHAFT_M = 3.0
SHAFT_KN = 12.0
#: The depths looked at: down to 12 m, as far as the real places go, every 0.1 m.
DEEPEST_M = 12.0
STEPS_PER_M = 10

#: The page's sliders.
ACCEL_G = (0.05, 0.6)
MAGNITUDE = (5.5, 9.0)
WATER_M = (0.0, 6.0)
BLOWS = (3.0, 32.0)
DEPTH_M = (0.5, DEEPEST_M)


@dataclass(frozen=True)
class Setup:
    """The page's start: Kawagishi-cho in Niigata, 16 June 1964."""

    #: The strongest acceleration at the surface, as a share of gravity.
    accel_g: float = 0.162
    #: The moment magnitude.
    magnitude: float = 7.6
    #: The water table's depth, m.
    water_m: float = 2.0
    #: The blows for a foot of clean sand, ``(N₁)₆₀cs``.
    blows: float = 6.8
    #: The depth looked at, m.
    depth_m: float = 3.8

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the acceleration", self.accel_g, ACCEL_G),
            ("the magnitude", self.magnitude, MAGNITUDE),
            ("the water table", self.water_m, WATER_M),
            ("the blows", self.blows, BLOWS),
            ("the depth", self.depth_m, DEPTH_M),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")


def _ground(water_m: float, z: float) -> tuple[float, float]:
    """The whole load ``σ`` and the water's part ``u₀`` at the depth ``z`` at rest, kPa."""
    wet = max(0.0, z - water_m)
    return DRY_KN * min(z, water_m) + WET_KN * wet, WATER_KN * wet


def _give(z: float, magnitude: float) -> float:
    """``r_d``: the share of the surface's jolt that reaches the depth ``z``."""
    alpha = -1.012 - 1.126 * math.sin(z / 11.73 + 5.133)
    beta = 0.106 + 0.118 * math.sin(z / 11.28 + 5.142)
    return math.exp(alpha + beta * magnitude)


def _length(magnitude: float) -> float:
    """``MSF``: how much more a shorter earthquake than one of 7.5 may shake."""
    return min(1.8, 6.9 * math.exp(-magnitude / 4) - 0.058)


def cycles_of(magnitude: float) -> float:
    """``n = 15·MSF^(−1/b)``: the even cycles an earthquake of this magnitude counts as."""
    return CYCLES_75 * _length(magnitude) ** (-1 / SLOPE)


def _strength(blows: float) -> float:
    """``CRR₇.₅``: the shear, as a share of the grains' load, that sand of so many blows withstands for 15 cycles."""
    return math.exp(blows / 14.1 + (blows / 126) ** 2 - (blows / 23.6) ** 3 + (blows / 25.4) ** 4 - 2.8)


def _shear(s: Setup, z: float) -> float:
    """``CSR``: the even cycle's shear at the depth ``z``, as a share of the grains' load at rest."""
    load, water = _ground(s.water_m, z)
    return EVEN * s.accel_g * load / (load - water) * _give(z, s.magnitude)


def _under_load(blows: float, grains_kpa: float) -> float:
    """``K_σ``: sand under more load withstands a smaller share of it."""
    c = min(0.3, 1 / (18.9 - 2.55 * math.sqrt(blows)))
    return min(1.1, 1 - c * math.log(grains_kpa / ATM_KPA))


def cycles_to_soup(s: Setup, z: float) -> float | None:
    """``N_L``: the cycles after which the sand at the depth ``z`` is soup; ``None`` above the water table, where no water can carry."""
    if z <= s.water_m:
        return None
    load, water = _ground(s.water_m, z)
    return CYCLES_75 * (_strength(s.blows) * _under_load(s.blows, load - water) / _shear(s, z)) ** (1 / SLOPE)


def _taken_over(cycles: float, to_soup: float | None) -> float:
    """``r_u``: the share of the grains' load the water has taken over after so many cycles."""
    if to_soup is None or cycles <= 0:
        return 0.0
    if cycles >= to_soup:
        return 1.0
    return 0.5 + math.asin(2 * (cycles / to_soup) ** (1 / BEND) - 1) / math.pi


@dataclass(frozen=True)
class Layer:
    #: The depth, m; the whole load and the water's pressure now, kPa; the water's share of the grains' load.
    z: float
    load_kpa: float
    water_kpa: float
    share: float


def profile(s: Setup, cycles: float) -> list[Layer]:
    """The ground every 0.1 m down to 12 m, after so many cycles."""
    if not (math.isfinite(cycles) and cycles >= 0):
        raise ValueError("the cycles must be naught or more")
    layers = []
    for i in range(int(DEEPEST_M * STEPS_PER_M) + 1):
        z = i / STEPS_PER_M
        load, water = _ground(s.water_m, z)
        share = _taken_over(cycles, cycles_to_soup(s, z))
        layers.append(Layer(z, load, water + share * (load - water), share))
    return layers


def _rise_m(s: Setup, soup_top_m: float | None, soup_foot_m: float | None) -> float:
    """How far the empty shaft stands out of the ground: naught until its foot is in the soup."""
    if soup_top_m is None or soup_foot_m is None or not soup_top_m <= SHAFT_M <= soup_foot_m:
        return 0.0
    weight = SHAFT_KN * SHAFT_M
    crust = DRY_KN * s.water_m
    floats = weight / DRY_KN if weight < crust else s.water_m + (weight - crust) / WET_KN
    return max(0.0, SHAFT_M - max(floats, soup_top_m))


@dataclass(frozen=True)
class GroundFigures:
    #: At the depth looked at: the whole load, and what grains and water carry now, kPa.
    load_kpa: float
    grains_kpa: float
    water_kpa: float
    #: The water's share of what the grains carried at rest.
    share: float
    #: ``CSR``: the shear of an even cycle as a share of the grains' load.
    shear: float
    #: The cycles to soup there, and the earthquake's; ``None`` above the water table.
    cycles_to: float | None
    cycles: float
    #: The factor of safety there: below 1 the sand turns to soup before the earthquake ends.
    safety: float | None
    #: The soup now: its top and its foot, m; at no setting is there more than one layer of it.
    soup_top_m: float | None
    soup_foot_m: float | None
    #: How far the empty shaft stands out of the ground, m.
    rise_m: float


def figures(s: Setup, cycles: float) -> GroundFigures:
    """The page's numbers after ``cycles`` of shaking, at most the earthquake's own."""
    whole = cycles_of(s.magnitude)
    cycles = min(cycles, whole)
    soup = [layer.z for layer in profile(s, cycles) if layer.share >= 1]
    top, foot = (soup[0], soup[-1]) if soup else (None, None)
    load, water = _ground(s.water_m, s.depth_m)
    to_soup = cycles_to_soup(s, s.depth_m)
    share = _taken_over(cycles, to_soup)
    grains = (1 - share) * (load - water)
    return GroundFigures(
        load_kpa=load,
        grains_kpa=grains,
        water_kpa=load - grains,
        share=share,
        shear=_shear(s, s.depth_m),
        cycles_to=to_soup,
        cycles=whole,
        safety=None if to_soup is None else (to_soup / whole) ** SLOPE,
        soup_top_m=top,
        soup_foot_m=foot,
        rise_m=_rise_m(s, top, foot),
    )
