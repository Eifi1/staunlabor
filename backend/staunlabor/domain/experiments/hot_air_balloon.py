"""The hot-air balloon: what a bag full of warm air can carry, how hot the air
has to be, and how high it then rises (the page ``balloon``).

The bag is open at the bottom, so the air at its mouth has the pressure of the
air outside ("Nothing is squeezed in", The Hong Kong Polytechnic University's
virtual lab); at the same pressure warmer air is thinner.

**The density** (:func:`density_kg_m3`). The ideal gas law, ``ρ = p·M/(R·T)``,
for dry air and for helium (Wikipedia, "Density of air", "Lifting gas").

**The lift** (:func:`lift_kg`). Archimedes: the weight of the air pushed aside
less the weight of the air inside, ``m = V·(ρ_out − ρ_in)``, given as the mass
it can carry. The bag's gas is taken at one temperature throughout and at one
pressure, the mouth's.

**The load** (:func:`load_kg`). Wikipedia's "Hot air balloon" weighs an average
one of 100,000 cubic feet: envelope 113.4 kg, basket for five 63.5, burner
22.7, three full tanks 183.7, five people 340.2. Another size's envelope is
taken to weigh as its skin's area, ``V^(2/3)``: assumed.

**The height** (:func:`ceiling_m`). The air outside is the standard
atmosphere's lowest layer with the visitor's temperature at the ground: 6.5 K
colder a kilometre up, ``p = p₀·(1 − L·h/T₀)^(g·M/(R·L))``. The burner is taken
to hold the air inside at its temperature. The lift over the height has one
hump at most: its logarithm bends downwards everywhere (its slope is
``L/(T_in − T_out) − (g·M/R − L)/T_out``, whose first term shrinks and whose
second grows as ``T_out`` falls). So a balloon that leaves the ground stops
where the lift has fallen to the load, at one height, found by halving.

**The skin** (:func:`crown_pa`). From the open mouth upwards the pressure
inside falls more slowly than outside, so at the top the skin is pressed
outwards by ``Δρ·g·d``; the bag is taken as a sphere ``d`` across. Summed over
the sphere these pushes are the lift again (the check ``skin``).

**What it leaves out.** Everything that moves: how fast it climbs, its drag, its
swing about its height, the wind. The heat the skin loses and the propane it
takes, and the weight of the propane burnt. Temperatures that differ from place
to place in the bag. Moisture, in the air and from the flame, and what the
flame does to the air's make-up. Weather and a launch above the sea.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The standard atmosphere's sea level pressure, its cooling with height, the
#: height of its lowest layer's top, standard gravity, and the gas constant and
#: the molar masses of dry air (as the standard takes them) and of helium.
SEA_PA = 101_325.0
LAPSE_K_M = 0.0065
TOP_M = 11_000.0
G0 = 9.80665
GAS_J_KMOL_K = 8314.32
AIR_KG_KMOL = 28.9644
HELIUM_KG_KMOL = 4.0026
#: 0 °C in kelvin.
ZERO_C = 273.15

#: Wikipedia's average balloon: 100,000 cubic feet, and what its parts weigh, kg.
CUBIC_FOOT_M3 = 0.3048**3
WEIGHED_M3 = 100_000 * CUBIC_FOOT_M3
ENVELOPE_KG = 113.4
BASKET_KG = 63.5
BURNER_KG = 22.7
TANKS_KG = 183.7
PERSON_KG = 340.2 / 5

#: The bounds: the bag, m³; the air inside and outside, °C (nylon is flown to about 120); people in the basket.
VOLUME_M3 = (1000.0, 6000.0)
HOTTEST_C = 120.0
OUTSIDE_C = (-20.0, 40.0)
PEOPLE = (1, 5)
#: How much higher the page asks for the lift once more.
HIGHER_M = 1000.0
_HALVINGS = 60


@dataclass(frozen=True)
class Balloon:
    """The page's balloon: full of air as cold as outside, five people in the basket."""

    volume_m3: float = 2832.0
    inside_c: float = 20.0
    outside_c: float = 20.0
    people: int = 5

    def __post_init__(self) -> None:
        if not VOLUME_M3[0] <= self.volume_m3 <= VOLUME_M3[1]:
            raise ValueError(f"the bag holds {VOLUME_M3[0]:g} to {VOLUME_M3[1]:g} cubic metres")
        if not OUTSIDE_C[0] <= self.outside_c <= OUTSIDE_C[1]:
            raise ValueError(f"the air outside has {OUTSIDE_C[0]:g} to {OUTSIDE_C[1]:g} degrees")
        if not self.outside_c <= self.inside_c <= HOTTEST_C:
            raise ValueError(f"the air inside is as warm as outside or warmer, to {HOTTEST_C:g} degrees")
        if self.people not in range(PEOPLE[0], PEOPLE[1] + 1):
            raise ValueError(f"the basket takes {PEOPLE[0]} to {PEOPLE[1]} people")


def density_kg_m3(pascal: float, kelvin: float, kg_kmol: float = AIR_KG_KMOL) -> float:
    """``ρ = p·M/(R·T)``."""
    return pascal * kg_kmol / (GAS_J_KMOL_K * kelvin)


def outside_pa(outside_c: float, height_m: float) -> float:
    """``p₀·(1 − L·h/T₀)^(g·M/(R·L))``: the air's pressure ``height_m`` up, ``outside_c`` at the ground."""
    power = G0 * AIR_KG_KMOL / (GAS_J_KMOL_K * LAPSE_K_M)
    return SEA_PA * (1 - LAPSE_K_M * height_m / (outside_c + ZERO_C)) ** power


@dataclass(frozen=True)
class Air:
    """The air about the balloon at one height."""

    #: The temperature outside, °C, and the densities outside and inside.
    outside_c: float
    outside_kg_m3: float
    inside_kg_m3: float


def air_at(b: Balloon, height_m: float) -> Air:
    """The air ``height_m`` up: outside colder and thinner, inside as warm as at the ground, at the pressure outside."""
    if not 0 <= height_m <= TOP_M:
        raise ValueError(f"the air is reckoned from the sea to {TOP_M:g} m")
    pascal = outside_pa(b.outside_c, height_m)
    outside_c = b.outside_c - LAPSE_K_M * height_m
    return Air(
        outside_c=outside_c,
        outside_kg_m3=density_kg_m3(pascal, outside_c + ZERO_C),
        inside_kg_m3=density_kg_m3(pascal, b.inside_c + ZERO_C),
    )


def lift_kg(b: Balloon, height_m: float) -> float:
    """``V·(ρ_out − ρ_in)``: the mass the balloon carries ``height_m`` up, skin and basket included."""
    air = air_at(b, height_m)
    return b.volume_m3 * (air.outside_kg_m3 - air.inside_kg_m3)


def load_kg(b: Balloon) -> float:
    """Envelope, basket, burner, tanks and people."""
    envelope = ENVELOPE_KG * (b.volume_m3 / WEIGHED_M3) ** (2 / 3)
    return envelope + BASKET_KG + BURNER_KG + TANKS_KG + b.people * PERSON_KG


def needed_c(b: Balloon) -> float | None:
    """``T_in = T_out/(1 − m/(ρ_out·V))``: how warm the air inside has to be to
    carry the load; ``None`` where that is more than the fabric is flown at."""
    kelvin = b.outside_c + ZERO_C
    left = 1 - load_kg(b) / (density_kg_m3(SEA_PA, kelvin) * b.volume_m3)
    warm = kelvin / left - ZERO_C if left > 0 else math.inf
    return warm if warm <= HOTTEST_C else None


def ceiling_m(b: Balloon) -> float | None:
    """The height at which the lift has fallen to the load, the air inside held
    at its temperature; ``None`` where the balloon stays on the ground, and the
    top of the layer where it would still carry its load there."""
    load = load_kg(b)
    if lift_kg(b, 0.0) < load:
        return None
    if lift_kg(b, TOP_M) >= load:
        return TOP_M
    low, high = 0.0, TOP_M
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        if lift_kg(b, middle) >= load:
            low = middle
        else:
            high = middle
    return low


def crown_pa(b: Balloon) -> float:
    """``Δρ·g·d``: how much more the air presses on the top of the bag from
    inside than from outside, the bag a sphere ``d`` across, open at its foot."""
    across = (6 * b.volume_m3 / math.pi) ** (1 / 3)
    return lift_kg(b, 0.0) / b.volume_m3 * G0 * across


@dataclass(frozen=True)
class BalloonFigures:
    """What the page shows, at the ground but for the ceiling."""

    #: The densities, and the mass of the air pushed aside and of the air inside.
    outside_kg_m3: float
    inside_kg_m3: float
    outside_kg: float
    inside_kg: float
    #: What the balloon can carry and what hangs on it.
    lift_kg: float
    load_kg: float
    needed_c: float | None
    ceiling_m: float | None
    #: What it would carry a thousand metres up.
    higher_kg: float
    crown_pa: float
    #: The helium that would carry the same load, at the pressure and the temperature outside.
    helium_m3: float


def figures(b: Balloon) -> BalloonFigures:
    """The page's numbers for ``b``."""
    air = air_at(b, 0.0)
    load = load_kg(b)
    return BalloonFigures(
        outside_kg_m3=air.outside_kg_m3,
        inside_kg_m3=air.inside_kg_m3,
        outside_kg=air.outside_kg_m3 * b.volume_m3,
        inside_kg=air.inside_kg_m3 * b.volume_m3,
        lift_kg=lift_kg(b, 0.0),
        load_kg=load,
        needed_c=needed_c(b),
        ceiling_m=ceiling_m(b),
        higher_kg=lift_kg(b, HIGHER_M),
        crown_pa=crown_pa(b),
        helium_m3=load / (air.outside_kg_m3 - density_kg_m3(SEA_PA, b.outside_c + ZERO_C, HELIUM_KG_KMOL)),
    )
