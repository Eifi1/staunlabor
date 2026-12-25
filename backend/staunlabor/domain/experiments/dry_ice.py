"""Dry ice: frozen carbon dioxide that turns to gas without a puddle, and melts
once the pressure on it is high enough.

**The three curves** (R. Span, W. Wagner, J. Phys. Chem. Ref. Data 25 (1996)
1509, §3, on the ITS-90 scale). Each fitted to measurements: the pressure of the
vapour over the solid (:func:`sublimation_pa`, their eq. 3.12) up to the triple
point, 216.592 K and 0.51795 MPa; that of the vapour over the liquid
(:func:`vapour_pa`, eq. 3.13) from there to the critical point, 304.1282 K and
7.3773 MPa; and the pressure at which the solid melts (:func:`melting_pa`,
eq. 3.10). For the first two the model says: the *own pressure* of the substance.

**The rule** (:func:`changes`). Under a held pressure ``p``, in pure carbon
dioxide, the warming ice turns to gas where its own pressure reaches ``p``. Up to
the triple point's pressure that comes before the melting point, so there is no
liquid at all; above it the ice melts first and the liquid boils later. A change
of state takes its time while the temperature stands; how far it has come is
``Setup.turned``, and :func:`warmed` spends :data:`HALT_K` degrees' worth of
warming on each. That length is chosen for the eye, not worked out.

**The room** (:func:`figures`). The gas of a kilogram at 20 °C and one atmosphere
as an ideal gas, ``V = m·R·T/(M·p)``: 547 litres, where NIST's table has 544. Let
into a room without airing and stirred evenly, it drives as much out through the
gaps as comes in, so its share grows by ``dc/dV = (1 − c)/V_room`` to
``c = 1 − exp(−V/V_room)``.

**What it leaves out.** How long a lump lasts: that is the insulation's and the
heat's business. The heat each change takes. The air: open ice loses molecules at
any temperature as long as less carbon dioxide presses on it than its own
pressure, so in moving air it is somewhat colder than the curve says. That the
gas is heavier than air and gathers near the floor. The 0.04 % already in the
air. Everything past the critical point; the pressure ends at 70 bar.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Phase = Literal["solid", "liquid", "gas"]

#: Span and Wagner's triple point and critical point.
TRIPLE_K = 216.592
TRIPLE_PA = 517_950.0
CRITICAL_K = 304.1282
CRITICAL_PA = 7_377_300.0
#: Their fits' numbers: factor and power for the two vapour curves, a₁ and a₂ for the melting curve.
SUBLIMES = ((-14.740846, 1.0), (2.4327015, 1.9), (-5.3061778, 2.9))
BOILS = ((-7.0602087, 1.0), (1.9391218, 1.5), (-1.6463597, 2.0), (-3.2995634, 4.0))
MELTS = (1955.5390, 2055.4593)

ZERO_K = 273.15
BAR_PA = 100_000.0
#: The standard atmosphere, and water's triple point pressure (Murphy and Koop 2005, by way of Wikipedia).
ATMOSPHERE_PA = 101_325.0
WATER_TRIPLE_PA = 611.657

#: The gas constant, carbon dioxide's molar mass, and a room's temperature.
GAS_J_MOL_K = 8.314462618
MOLAR_KG = 0.0440098
ROOM_K = 293.15
#: The solid's density at one atmosphere and −78.5 °C.
SOLID_KG_M3 = 1562.0

#: The sliders' ends: bar, °C, kilograms, cubic metres.
PRESSURES_BAR = (0.1, 70.0)
TEMPERATURES_C = (-120.0, 30.0)
MASSES_KG = (0.1, 10.0)
ROOMS_M3 = (2.0, 100.0)
#: The warming a change of state takes on the page, in degrees.
HALT_K = 30.0
#: The bisection's halvings: 76 K halved 60 times is below a float's last bit.
HALVINGS = 60


@dataclass(frozen=True)
class Setup:
    #: The pressure held on the vessel, absolute.
    pressure_bar: float = 1.01325
    celsius: float = -110.0
    #: How much of a change of state is done where the temperature stands at one.
    turned: float = 0.0
    ice_kg: float = 1.0
    room_m3: float = 10.0

    def __post_init__(self) -> None:
        asked = (
            (self.pressure_bar, PRESSURES_BAR, "the pressure is {:g} to {:g} bar"),
            (self.celsius, TEMPERATURES_C, "the temperature is {:g} to {:g} °C"),
            (self.turned, (0.0, 1.0), "the share turned is {:g} to {:g}"),
            (self.ice_kg, MASSES_KG, "the ice is {:g} to {:g} kg"),
            (self.room_m3, ROOMS_M3, "the room is {:g} to {:g} m³"),
        )
        for value, (low, high), message in asked:
            # Written this way round, not-a-number is refused too.
            if not low <= value <= high:
                raise ValueError(message.format(low, high))


@dataclass(frozen=True)
class Change:
    """One change of state on the way up: where, and from what to what."""

    celsius: float
    before: Phase
    after: Phase


@dataclass(frozen=True)
class Figures:
    changes: tuple[Change, ...]
    #: The shares of the whole that are ice, liquid and gas.
    solid: float
    liquid: float
    gas: float
    #: The substance's own pressure at this temperature, over the ice or the liquid.
    own_bar: float
    #: The least pressure at which there is any liquid.
    liquid_from_bar: float
    #: The same for water, the page's comparison.
    water_from_bar: float
    #: What the ice becomes in a room: litres of gas, how many times the ice's own space, its share of the air.
    gas_l: float
    growth: float
    share: float


def sublimation_pa(kelvin: float) -> float:
    """``ln(p/p_t) = (T_t/T)·Σ aᵢ·(1 − T/T_t)^nᵢ``: the vapour over the solid."""
    rest = 1 - kelvin / TRIPLE_K
    return TRIPLE_PA * math.exp(TRIPLE_K / kelvin * math.fsum(a * rest**n for a, n in SUBLIMES))


def vapour_pa(kelvin: float) -> float:
    """``ln(p/p_c) = (T_c/T)·Σ aᵢ·(1 − T/T_c)^nᵢ``: the vapour over the liquid."""
    rest = 1 - kelvin / CRITICAL_K
    return CRITICAL_PA * math.exp(CRITICAL_K / kelvin * math.fsum(a * rest**n for a, n in BOILS))


def melting_k(pascal: float) -> float:
    """``p/p_t = 1 + a₁·x + a₂·x²`` with ``x = T/T_t − 1``, solved for the temperature."""
    a1, a2 = MELTS
    return TRIPLE_K * (1 + (math.sqrt(a1 * a1 + 4 * a2 * (pascal / TRIPLE_PA - 1)) - a1) / (2 * a2))


def _where(pascal: float, *, liquid: bool) -> float:
    """The temperature at which the own pressure reaches ``pascal``, by halving: both curves only rise."""
    curve = vapour_pa if liquid else sublimation_pa
    low, high = (TRIPLE_K, CRITICAL_K) if liquid else (TEMPERATURES_C[0] + ZERO_K, TRIPLE_K)
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if curve(middle) < pascal:
            low = middle
        else:
            high = middle
    return high


def changes(pressure_bar: float) -> tuple[Change, ...]:
    """What the ice goes through as it warms at ``pressure_bar``: straight to gas, or melting and then boiling."""
    pascal = pressure_bar * BAR_PA
    if pascal <= TRIPLE_PA:
        return (Change(_where(pascal, liquid=False) - ZERO_K, "solid", "gas"),)
    melts = melting_k(pascal)
    # At the triple point itself the two fits differ by 12 Pa: the liquid never boils before the ice has melted.
    boils = max(melts, _where(pascal, liquid=True))
    return (Change(melts - ZERO_K, "solid", "liquid"), Change(boils - ZERO_K, "liquid", "gas"))


def warmed(setup: Setup, degrees: float) -> Setup:
    """``setup`` after ``degrees`` more of warming: up to the next change, through it, and on to the warm end."""
    if not degrees >= 0:
        raise ValueError("warming is naught or more")
    celsius, turned, left = setup.celsius, setup.turned, degrees
    for change in changes(setup.pressure_bar):
        if change.celsius < celsius or (change.celsius == celsius and turned >= 1):
            continue
        if change.celsius > celsius:
            if left < change.celsius - celsius:
                return _at(setup, celsius + left, 0.0)
            left -= change.celsius - celsius
            celsius, turned = change.celsius, 0.0
        needs = (1 - turned) * HALT_K
        if left < needs:
            return _at(setup, celsius, turned + left / HALT_K)
        left -= needs
        turned = 1.0
    end = TEMPERATURES_C[1]
    return _at(setup, celsius, turned) if left == 0 else _at(setup, min(end, celsius + left), 0.0)


def _at(setup: Setup, celsius: float, turned: float) -> Setup:
    return Setup(setup.pressure_bar, celsius, turned, setup.ice_kg, setup.room_m3)


def figures(setup: Setup) -> Figures:
    """The page's numbers: how much is ice, liquid and gas, the own pressure, and the gas in the room."""
    way = changes(setup.pressure_bar)
    done = [1.0 if c.celsius < setup.celsius else setup.turned if c.celsius == setup.celsius else 0.0 for c in way]
    kelvin = setup.celsius + ZERO_K
    own = sublimation_pa(kelvin) if kelvin < TRIPLE_K else vapour_pa(kelvin)
    gas_m3 = setup.ice_kg * GAS_J_MOL_K * ROOM_K / (MOLAR_KG * ATMOSPHERE_PA)
    return Figures(
        changes=way,
        solid=1 - done[0],
        liquid=done[0] - done[-1],
        gas=done[-1],
        own_bar=own / BAR_PA,
        liquid_from_bar=TRIPLE_PA / BAR_PA,
        water_from_bar=WATER_TRIPLE_PA / BAR_PA,
        gas_l=1000 * gas_m3,
        growth=gas_m3 * SOLID_KG_M3 / setup.ice_kg,
        share=1 - math.exp(-gas_m3 / setup.room_m3),
    )
