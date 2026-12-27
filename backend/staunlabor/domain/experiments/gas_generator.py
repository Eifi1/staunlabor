"""A bag full of gas from a handful of tablets (the page ``gasgenerator``): how many litres a solid gives off, and whether they
come before the driver does.

**The gas** (:func:`gas_mol`, :func:`gas_l`). Older airbags hold sodium azide, which falls apart into sodium and nitrogen,
``2 NaN₃ → 2 Na + 3 N₂`` (Scientific American, 1999; Wikipedia, "Airbag"); most of today's hold guanidine nitrate,
``[C(NH₂)₃]NO₃ → 3 H₂O + 2 N₂ + C`` (Wikipedia, "Airbag", after Chemical & Engineering News). One mole of the first gives 1.5
moles of gas, one of the second five, three of them steam. The volume is the ideal gas's, ``V = n·R·T/p₀``, at the air's
pressure and the gas's temperature in the bag: 150 °C, German Wikipedia's figure for the gas as it streams in.

**The time** (:func:`burnt`, :func:`figures`). The solid is pressed into tablets, here as high as they are wide, which burn from every
side at a steady rate ``r``: after ``t`` a tablet ``d`` across is ``d − 2·r·t`` across, so ``1 − (1 − 2·r·t/d)³`` of it is gone
(derived). The rates are a patent's (US 6,406,060): 45 to 50 mm/s for tablets with azide, 30 or less without, with 20 as its example.
The bag unfolds at the air's pressure as the gas comes, and once it is full the pressure in it rises.

**The clock.** Lit 15 ms after the impact (German Wikipedia); the driver meets the bag some 50 ms after it (Scientific American).
The page's 4.5 mm are chosen so that the bag is full 30 ms after it is lit; Scientific American's
30 ms run from the moment the sensor detects the impact to the full bag.

**What it leaves out.** The bag's vents, which let the gas out from the start, and the gas's cooling: the temperature is one figure
for the whole time. That the rate follows the pressure in the generator, and the time until every tablet is alight: the patent
reckons 100 ms for 2 mm at 20 mm/s, twice what this model gives, so its times are the shortest possible. The nitrogen from the
second reaction, with potassium nitrate, a fifteenth more. Steam counts as gas, hence from 100 °C up only.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

GAS_J_MOL_K = 8.314462618
AIR_PA = 101_325.0
ZERO_K = 273.15

#: Milliseconds after the impact: the tablets are lit, the driver meets the bag; the page's clock stops.
LIT_MS = 15.0
DRIVER_MS = 50.0
END_MS = 100.0

#: What the page's sliders reach: the solid, g, the bag, L, the gas's temperature, °C, a tablet's size, mm.
GRAMS = (10.0, 250.0)
BAG_L = (30.0, 150.0)
TEMP_C = (0.0, 300.0)
TABLET_MM = (0.5, 10.0)


@dataclass(frozen=True)
class Fuel:
    #: The mass of a mole, g; the moles of gas it gives; its density, g/cm³.
    molar_g: float
    gas_per_mol: float
    density_g_cm3: float
    #: How fast a tablet's surface burns inwards, mm/s.
    rate_mm_s: float
    #: What fills the page's bag with little to spare, g.
    usual_g: float
    #: The coolest the gas may be, °C: above it all that is counted is gas.
    coolest_c: float


FUELS = {
    "azide": Fuel(65.0099, 1.5, 1.846, 45.0, 80.0, 0.0),
    "guanidine": Fuel(122.084, 5.0, 1.44, 20.0, 45.0, 100.0),
}


@dataclass(frozen=True)
class Generator:
    fuel: str = "azide"
    grams: float = FUELS["azide"].usual_g
    bag_l: float = 60.0
    temp_c: float = 150.0
    tablet_mm: float = 4.5

    def __post_init__(self) -> None:
        if self.fuel not in FUELS:
            raise ValueError("the tablets are of azide or guanidine")
        if not GRAMS[0] <= self.grams <= GRAMS[1]:
            raise ValueError("the generator holds 10 to 250 g")
        if not BAG_L[0] <= self.bag_l <= BAG_L[1]:
            raise ValueError("the bag holds 30 to 150 litres")
        if not FUELS[self.fuel].coolest_c <= self.temp_c <= TEMP_C[1]:
            raise ValueError("the gas is at 0 to 300 °C, with steam in it at 100 or more")
        if not TABLET_MM[0] <= self.tablet_mm <= TABLET_MM[1]:
            raise ValueError("a tablet is 0.5 to 10 mm across")


def gas_mol(g: Generator) -> float:
    """``n = ν·m/M``: the gas from all of the solid, moles."""
    fuel = FUELS[g.fuel]
    return fuel.gas_per_mol * g.grams / fuel.molar_g


def gas_l(g: Generator) -> float:
    """``V = n·R·T/p₀``: what that gas fills at the air's pressure, litres."""
    return gas_mol(g) * GAS_J_MOL_K * (g.temp_c + ZERO_K) / AIR_PA * 1000


def burn_ms(g: Generator) -> float:
    """``d/(2r)``: the time until a tablet, burning from every side, is gone."""
    return 1000 * g.tablet_mm / (2 * FUELS[g.fuel].rate_mm_s)


def burnt(g: Generator, ms: float) -> float:
    """``1 − (1 − 2rt/d)³``: the share of the solid gone ``ms`` after the impact."""
    if not 0 <= ms <= END_MS:
        raise ValueError("the clock runs from 0 to 100 ms")
    left = 1 - max(0.0, ms - LIT_MS) / burn_ms(g)
    return 1 - max(0.0, left) ** 3


@dataclass(frozen=True)
class Moment:
    #: The share of the solid gone, the bag's volume so far, and the pressure in it.
    burnt: float
    blown_l: float
    atm: float


def moment(g: Generator, ms: float) -> Moment:
    """The bag ``ms`` after the impact: it unfolds at the air's pressure, and when it is full the pressure rises."""
    gone = burnt(g, ms)
    gas = gone * gas_l(g)
    return Moment(burnt=gone, blown_l=min(gas, g.bag_l), atm=max(1.0, gas / g.bag_l))


@dataclass(frozen=True)
class GasGeneratorFigures:
    #: The gas from all of the solid, and what it fills at the air's pressure.
    gas_mol: float
    gas_l: float
    #: The solid's own volume, and how many times as much the gas takes.
    solid_cm3: float
    times: float
    #: The least solid that fills this bag.
    needed_g: float
    #: How long a tablet burns; when the bag is full, after the lighting and after the impact; ``None`` if it never is.
    burn_ms: float
    full_ms: float | None
    full_at_ms: float | None
    #: The pressure in the bag when all is burnt; under 1 it is not full, and this is the share filled.
    end_share: float


def figures(g: Generator) -> GasGeneratorFigures:
    """The page's numbers for one generator and its bag."""
    fuel = FUELS[g.fuel]
    litres = gas_l(g)
    solid = g.grams / fuel.density_g_cm3
    share = g.bag_l / litres
    full = burn_ms(g) * (1 - math.cbrt(1 - share)) if share <= 1 else None
    return GasGeneratorFigures(
        gas_mol=gas_mol(g),
        gas_l=litres,
        solid_cm3=solid,
        times=1000 * litres / solid,
        needed_g=g.grams * share,
        burn_ms=burn_ms(g),
        full_ms=full,
        full_at_ms=None if full is None else LIT_MS + full,
        end_share=litres / g.bag_l,
    )
