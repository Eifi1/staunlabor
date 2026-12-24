"""The helper that stays behind (the page ``catalyst``): a car's three-way catalyst, and what a
catalyst does at all.

Exhaust runs through the channels of a ceramic honeycomb. Two of its poisons are followed, carbon
monoxide and nitric oxide: on the coated wall CO takes up the oxygen that O₂ and NO bring, and CO₂
and N₂ are left; the platinum metals of the coating are not used up.

**The two ways over the hill** (:func:`_rates`). CO burns in the hot gas by itself, slowly: Dryer and
Glassman (1973) measured ``−d[CO]/dt = 10^14.6·exp(−40,000 cal/RT)·[CO]·[H₂O]^½·[O₂]^¼`` (mol, cm³, s) between
1030 and 1230 K; below that the page carries their formula on. On the coating the rate has a lower
barrier, 107 kJ/mol instead of 167: the value that C. Depcik et al. (*Catalysts* 3 (2013) 517, Table 6)
list for platinum on γ-alumina at 20 % dispersion; their table spans 49 to 172. The coating's pre-factor is set so that
half the CO is gone at 220 °C, the light-off of a new catalyst for CO (B. P. Pundir's course at IIT
Kanpur, NPTEL, lecture 22), for gas that stays a thirtieth of a second, the inverse of its space velocity
of 30 a second. The coated wall does not close the slow way: the two rates add.

**Along the channel** both rates are taken as first order in CO: ``1 − e^(−k·t)`` is converted after ``t``.

**The count of oxygen** (:func:`_shares`). With just enough air (λ = 1) the engine leaves as much oxygen
unspent as fuel unburnt: ``EXCHANGED`` oxygen atoms for each molecule of exhaust, 0.78 %, set so that at the
rich edge of the course's window (F/A 1.005) four fifths of the CO still find oxygen. Petrol, counted
as octane, asks for 25 oxygen atoms in 64 molecules of exhaust; with too little air ``(1 − λ)`` of these are
missing, and as much CO is left without. With too much air the surplus oxygen takes the CO away from the NO; no count gives
how fast, so ``x²/(x² + h²)`` of the NO is left, a curve laid through the course's Fig. 5.14, half at ``h`` = 0.007.

**What it leaves out.** Unburnt fuel, the third poison (it lights off later, at 260 to 270 °C, and
shares the oxygen), and hydrogen; the oxygen that cerium oxide stores, and with it every swing of
the mixture; the CO that at first blocks the platinum, so that light-off and going-out differ; the
way of the gas to the wall and into the coating, by which real curves climb more gently; the heat
the reactions give; ageing; ammonia and laughing gas as by-products. The nitric oxide gets the CO's
rate, as CO is its partner: an assumption.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Wall = Literal["coated", "bare"]

#: The gas constant, J/(mol K), and a calorie, J.
GAS = 8.314462618
CALORIE = 4.184
ZERO_C = 273.15
#: One atmosphere, Pa.
PRESSURE_PA = 101_325.0
#: Dryer and Glassman: the pre-factor (mol, cm³, s) and the barrier, cal/mol.
BARE_FACTOR = 10**14.6
BARE_BARRIER_CAL = 40_000.0
#: On platinum and γ-alumina, J/mol; half the CO is gone at this temperature after this time.
COATED_BARRIER_J = 107e3
LIGHT_OFF_C = 220.0
SPACE_VELOCITY_S = 30.0
#: C₈H₁₈ + 12½ O₂ → 8 CO₂ + 9 H₂O, with 3.773 N₂ (and argon) for each O₂ of the air.
OCTANE_O2, OCTANE_CO2, OCTANE_H2O, NITROGEN = 12.5, 8.0, 9.0, 3.773
#: Oxygen atoms that change hands at λ = 1, for each molecule of exhaust.
EXCHANGED = 0.0078
#: The surplus of air, λ − 1, at which half the NO is left.
LEAN_HALF = 0.007
#: The course's honeycomb "400/6.5": cells on a square inch, wall, diameter, length, mm.
CELLS_PER_IN2 = 400.0
WALL_MM = 0.165
DIAMETER_MM = 105.7
LENGTH_MM = 98.0
INCH_MM = 25.4
#: The page's sliders.
COLDEST_C, HOTTEST_C = 20.0, 900.0
RICHEST, LEANEST = 0.97, 1.03
SHORTEST_MS, LONGEST_MS = 10.0, 300.0


@dataclass(frozen=True)
class Setup:
    """The gas's and the wall's temperature, air for each part of fuel over what it needs, the time in the
    channel, and whether the wall carries the coating."""

    temperature_c: float = 100.0
    air_ratio: float = 1.0
    time_ms: float = 33.0
    wall: Wall = "coated"

    def __post_init__(self) -> None:
        if not (COLDEST_C <= self.temperature_c <= HOTTEST_C):
            raise ValueError(f"the exhaust is {COLDEST_C:g} to {HOTTEST_C:g} °C hot")
        if not (RICHEST <= self.air_ratio <= LEANEST):
            raise ValueError(f"the air ratio is {RICHEST:g} to {LEANEST:g}")
        if not (SHORTEST_MS <= self.time_ms <= LONGEST_MS):
            raise ValueError(f"the gas stays {SHORTEST_MS:g} to {LONGEST_MS:g} ms in the channel")
        if self.wall not in ("coated", "bare"):
            raise ValueError("the wall is coated or bare")


def _exhaust() -> tuple[float, float]:
    """Octane burnt with just enough air: molecules of exhaust for each of fuel, and the water's part of them."""
    molecules = OCTANE_CO2 + OCTANE_H2O + NITROGEN * OCTANE_O2
    return molecules, OCTANE_H2O / molecules


def _rates(temperature_c: float) -> tuple[float, float]:
    """How fast CO burns, a second: in the bare gas, and by the coated wall alone."""
    kelvin = temperature_c + ZERO_C
    #: mol/cm³ of all gases together.
    dense = PRESSURE_PA / (GAS * kelvin) / 1e6
    water = _exhaust()[1] * dense
    oxygen = EXCHANGED / 2 * dense
    bare = BARE_FACTOR * math.exp(-BARE_BARRIER_CAL * CALORIE / (GAS * kelvin)) * water**0.5 * oxygen**0.25
    colder = 1 / kelvin - 1 / (LIGHT_OFF_C + ZERO_C)
    coated = math.log(2) * SPACE_VELOCITY_S * math.exp(-COATED_BARRIER_J / GAS * colder)
    return bare, coated


def _shares(air_ratio: float) -> tuple[float, float]:
    """The parts of the CO and of the NO that find a partner, however hot the wall."""
    excess = air_ratio - 1
    if excess < 0:
        missing = -excess * 2 * OCTANE_O2 / _exhaust()[0]
        return EXCHANGED / (EXCHANGED + missing), 1.0
    return 1.0, LEAN_HALF**2 / (LEAN_HALF**2 + excess**2)


def _light_off_c(time_ms: float, wall: Wall) -> float:
    """The temperature at which half the CO burns within ``time_ms``, given air enough: by halving, as the
    two rates add up on the coated wall."""
    low, high = 0.0, 1500.0
    for _ in range(60):
        middle = (low + high) / 2
        bare, coated = _rates(middle)
        rate = bare + coated if wall == "coated" else bare
        if rate * time_ms / 1000 < math.log(2):
            low = middle
        else:
            high = middle
    return (low + high) / 2


def converted(setup: Setup, way: float = 1.0) -> tuple[float, float]:
    """The parts of the CO and of the NO that are converted after ``way`` of the channel, 0 to 1."""
    bare, coated = _rates(setup.temperature_c)
    # Without the coating nothing takes the oxygen off the NO ("no effect on NOx emissions", the course).
    rate_co, rate_no = (bare + coated, coated) if setup.wall == "coated" else (bare, 0.0)
    share_co, share_no = _shares(setup.air_ratio)
    seconds = way * setup.time_ms / 1000
    return -share_co * math.expm1(-rate_co * seconds), -share_no * math.expm1(-rate_no * seconds)


@dataclass(frozen=True)
class CatalystFigures:
    #: The parts of the CO and of the NO that find a partner, 0 to 1.
    share_co: float
    share_no: float
    #: What is converted at the channel's end, 0 to 1.
    converted_co: float
    converted_no: float
    #: The barrier of the way the gas has here, J/mol, and the temperature at which half the CO burns.
    barrier_j: float
    light_off_c: float
    #: How long the bare gas would take for half its CO at this temperature, s.
    bare_half_s: float
    #: The honeycomb: its channels and the area of all their walls, before the coating roughens it.
    channels: float
    wall_m2: float


def figures(setup: Setup) -> CatalystFigures:
    """The page's numbers for ``setup``."""
    share_co, share_no = _shares(setup.air_ratio)
    converted_co, converted_no = converted(setup)
    pitch = INCH_MM / math.sqrt(CELLS_PER_IN2)
    channels = math.pi / 4 * DIAMETER_MM**2 / pitch**2
    return CatalystFigures(
        share_co=share_co,
        share_no=share_no,
        converted_co=converted_co,
        converted_no=converted_no,
        barrier_j=COATED_BARRIER_J if setup.wall == "coated" else BARE_BARRIER_CAL * CALORIE,
        light_off_c=_light_off_c(setup.time_ms, setup.wall),
        bare_half_s=math.log(2) / _rates(setup.temperature_c)[0],
        channels=channels,
        wall_m2=channels * 4 * (pitch - WALL_MM) * LENGTH_MM / 1e6,
    )
