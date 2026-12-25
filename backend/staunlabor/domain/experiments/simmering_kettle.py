"""Loud before it boils (the page ``kettlesong``): why an electric kettle roars at 60 °C and falls quiet at 100.

Steam bubbles leave the hot plate long before the water boils. They rise into cooler water, the steam in them condenses,
and they collapse: that is the noise (Wikipedia, "Nucleate boiling"; Ondrejčák and Lumnitzer, "Sound Analysis on
Electric Kettle", 2014; the collapse as the strongest source of a boiling liquid's noise: a report of the KFKI, 1981).

**How long a bubble lasts** (:func:`lifetime_s`). The heat of its steam leaves through its skin with a constant
coefficient ``h``: ``½·ρ_s·L·dD/dt = −h·(T_b − T)``, so it shrinks evenly and is gone after ``ρ_s·L·D/(2·h·(T_b − T))``
(the energy balance of Samkhaniani and Stroh, Thermo 2022, without its fitted extra term, which they set for bubbles
of 4 and 16 mm). ``h`` is set by the one measured bubble in their figure 5: 1.008 mm, 25 K, gone after about 3 ms.

**How loud it is.** The sound of a bubble is in proportion to the second derivative of its volume (Brennen, *Cavitation
and Bubble Dynamics*, 1995, section 3.8). If all bubbles shrink in the same way, its energy goes as ``D⁶/t³``, that is
as ``D³·(T_b − T)³``; the plate's steam makes ``1/D³`` as many of them, so the size cancels. Their sounds add up by their
energies: ``W ~ P·f·(T_b − T)³``, ``f`` the share of the heat that goes into steam. Derived here.

**The share** (:func:`steam_share`). The plate stands 7 K above the boiling point, the middle of the 4 to 10 K at which
Wikipedia has single bubbles leave it. What convection takes from it goes as ``(T_p − T)^(4/3)`` (McAdams's formula for a
turbulent hot plate that faces up); the rest makes steam. Bubbles begin where convection alone no longer takes it all.

**Assumed**: one litre, a plate 15 cm across, no loss of heat, a rise at 25 cm/s (measured: 0.2 to 0.3 m/s above a
radius of 0.5 mm, Hwang, arXiv:1906.11202).

**What it leaves out.** That the measured bubble did not shrink evenly but faster at its end (their figure 5: still
half as wide after two of its three milliseconds), which changes its sound; that the pitch, one over a bubble's life,
is this model's own rule; the kettle itself, whose own tones the bubbles excite (Aljishi and Tatarkiewicz, Am. J.
Phys. 59, 628, 1991); dissolved air, which leaves first; bubbles that never come off the plate; that the water is
warmer near the plate than above; the bubbling at the surface; how the ear weighs deep and high. The model's loudest
point is 57 °C at 2000 W, the measured kettle's 60 to 70.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Where the water starts and where it boils at the sea, °C, and the plate while bubbles leave it.
START_C = 20.0
BOILS_C = 100.0
PLATE_C = BOILS_C + 7.0
#: Steam at 100 °C, kg/m³, and what it gives off as it condenses, J/kg (Wikipedia, "Water (data page)").
STEAM_KG_M3 = 0.5974
LATENT_J_KG = 2.2563e6
#: Water's heat, J/(kg·K) (Wikipedia, "Specific heat capacity").
HEAT_J_KG_K = 4184.0
#: The measured bubble: its steam (at 1.3 bar) and latent heat, its width, m, the water's chill, K, and its life, s.
SEEN_KG_M3 = 0.754
SEEN_J_KG = 2.237e6
SEEN_M = 1.008e-3
SEEN_K = 25.0
SEEN_S = 3.0e-3
#: h: the heat through the bubble's skin, W/(m²·K).
SKIN = SEEN_KG_M3 * SEEN_J_KG * SEEN_M / (2 * SEEN_K * SEEN_S)
#: Water at 80 °C: its conductivity, W/(m·K), expansion, 1/K, kinematic viscosity and thermal diffusivity, m²/s.
CONDUCTS = 0.670
EXPANDS = 0.640e-3
VISCOSITY = 354.5e-6 * 1.0290e-3
DIFFUSES = CONDUCTS * 1.0290e-3 / 4194
#: What convection takes from the plate, W/m², for each K^(4/3): McAdams, the plate's size cancelled.
CONVECTS = 0.14 * CONDUCTS * (9.80665 * EXPANDS / (VISCOSITY * DIFFUSES)) ** (1 / 3)
#: The kettle: its water, kg, its plate, m and m², how deep the water stands on it, m; and a bubble's rise, m/s.
WATER_KG = 1.0
PLATE_M = 0.15
PLATE_M2 = math.pi * PLATE_M**2 / 4
DEPTH_M = WATER_KG / 1000 / PLATE_M2
RISE_M_S = 0.25
#: The settings' ends: the kettle's power, W, and the bubbles' width, mm.
POWERS_W = (500.0, 3000.0)
BUBBLES_MM = (1.0, 4.0)
#: The power whose loudest moment is naught decibels.
REFERENCE_W = 2000.0


@dataclass(frozen=True)
class Setup:
    #: P: the kettle's power, W.
    power_w: float = 2000.0
    #: D: how wide a bubble is as it leaves the plate, mm.
    bubble_mm: float = 1.0
    #: T: the water, °C.
    water_c: float = START_C

    def __post_init__(self) -> None:
        if not POWERS_W[0] <= self.power_w <= POWERS_W[1]:
            raise ValueError("the kettle has 500 to 3000 W")
        if not BUBBLES_MM[0] <= self.bubble_mm <= BUBBLES_MM[1]:
            raise ValueError("a bubble is 1 to 4 mm wide")
        if not START_C <= self.water_c <= BOILS_C:
            raise ValueError("the water is at 20 to 100 °C")


def _reach_k(power_w: float) -> float:
    """How much cooler than the plate the water is where convection just takes all the heat, K."""
    return (power_w / PLATE_M2 / CONVECTS) ** 0.75


def steam_share(power_w: float, water_c: float) -> float:
    """``f = 1 − ((T_p − T)/(T_p − T₀))^(4/3)``: the share of the heat that makes steam, naught before the first bubble."""
    return max(0.0, 1 - ((PLATE_C - water_c) / _reach_k(power_w)) ** (4 / 3))


def _noise(power_w: float, water_c: float) -> float:
    """``P·f·(T_b − T)³``: the sound the bubbles give off, in units of its own."""
    return power_w * steam_share(power_w, water_c) * (BOILS_C - water_c) ** 3


def loudest_c(power_w: float) -> float:
    """The water at which the kettle is loudest, °C: where ``f'·(T_b − T) = 3·f``, found by halving."""
    reach = _reach_k(power_w)
    low, high = PLATE_C - reach, BOILS_C
    for _ in range(60):
        middle = (low + high) / 2
        steeper = 4 / 3 * ((PLATE_C - middle) / reach) ** (1 / 3) / reach
        climbs = steeper * (BOILS_C - middle) > 3 * steam_share(power_w, middle)
        low, high = (middle, high) if climbs else (low, middle)
    return (low + high) / 2


def level_db(power_w: float, water_c: float) -> float | None:
    """The loudness against the loudest moment at 2000 W, dB; none where no bubble collapses."""
    noise = _noise(power_w, water_c)
    if noise <= 0:
        return None
    return 10 * math.log10(noise / _noise(REFERENCE_W, loudest_c(REFERENCE_W)))


def lifetime_s(bubble_mm: float, water_c: float) -> float:
    """``t = ρ_s·L·D/(2·h·(T_b − T))``: how long a bubble lasts in water below the boiling point."""
    return STEAM_KG_M3 * LATENT_J_KG * bubble_mm / 1000 / (2 * SKIN * (BOILS_C - water_c))


@dataclass(frozen=True)
class KettleFigures:
    #: The share of the heat that makes steam, and how many bubbles that is a second.
    share: float
    bubbles_s: float
    #: The loudness, dB; none where no bubble collapses.
    level_db: float | None
    #: A bubble's life, ms, the pitch that goes with it, Hz, and how far it rises, mm; none where none collapses.
    life_ms: float | None
    pitch_hz: float | None
    rise_mm: float | None
    #: Whether bubbles come up whole.
    surface: bool
    #: The first bubble's and the loudest moment's water, °C, and the loudest moment's level, dB.
    starts_c: float
    loudest_c: float
    loudest_db: float
    #: From 20 °C to the boil, s, and how long before it the kettle is loudest, s.
    boil_s: float
    before_s: float


def figures(setup: Setup) -> KettleFigures:
    """The page's numbers for this kettle with its water this warm."""
    power, water = setup.power_w, setup.water_c
    share = steam_share(power, water)
    loudest = loudest_c(power)
    level = level_db(power, water)
    life = None if level is None else lifetime_s(setup.bubble_mm, water)
    rise = None if life is None else RISE_M_S * life
    a_kelvin = WATER_KG * HEAT_J_KG_K / power
    steam_j = STEAM_KG_M3 * LATENT_J_KG * math.pi * (setup.bubble_mm / 1000) ** 3 / 6
    return KettleFigures(
        share=share,
        bubbles_s=power * share / steam_j,
        level_db=level,
        life_ms=None if life is None else 1000 * life,
        pitch_hz=None if life is None else 1 / life,
        rise_mm=None if rise is None else 1000 * min(rise, DEPTH_M),
        surface=water >= BOILS_C or (rise is not None and rise >= DEPTH_M),
        starts_c=PLATE_C - _reach_k(power),
        loudest_c=loudest,
        loudest_db=10 * math.log10(_noise(power, loudest) / _noise(REFERENCE_W, loudest_c(REFERENCE_W))),
        boil_s=a_kelvin * (BOILS_C - START_C),
        before_s=a_kelvin * (BOILS_C - loudest),
    )
