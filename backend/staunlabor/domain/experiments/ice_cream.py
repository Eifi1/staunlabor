"""Why ice cream is creamy (the page ``icecream``): up to half of it is air, a part of its water never freezes, and the ice is cut into millions of
small crystals in every gram. The page lets the days pass and shows how the crystals grow fewer and larger while the ice stays as much.

**How much water is ice** (:func:`_frozen`). The University of Guelph's hand calculation (H. D. Goff, "Freezing Point Depression of a Mix"): the
sugars are counted as sucrose, their freezing point is read off a table for sucrose in water (Leighton 1927), and the milk salts add 2.37 K per
gram to a gram of water. Ice is pure water, so what stays liquid grows stronger until its freezing point is the freezer's temperature; the share
of ice follows by halving. The mix is the source's: 10 % milk solids without fat, 2 % whey solids, 4 % corn syrup solids, 12 % sugar, 60 % water;
the rest, 12 %, is taken as fat. More sugar goes at the cost of water.

**What fills a litre**. Overrun is the volume that beating adds, in per cent of the mix's; the mix's density is the same university's formula.

**The crystals**. Large ones grow at the cost of small ones, *Ostwald ripening*: at one temperature the cube of the mean size grows by the same amount
in equal times. The rate and its course with temperature are J. Mo and others' (*Crystals* 9, 321, 2019, equations 3 to 5), for sucrose in water.
Their equation 6 adds the ice that melts and freezes again: with the number of crystals held, the cube goes with the share of ice. So
``D³/f`` only ever grows, and with it the number of crystals falls.

**The day** is that of J. Mo and others' experiment (*Materials* 11, 2031, 2018): 9.5 h at −15 °C, 2.5 h of warming, 9.5 h warm, 2.5 h of cooling.
**One number is fitted**: their crystals grew from 45 to 85 µm in seven such days up to −5 °C, about three times slower than the bare formula
has it for this mix, so every rate is divided by that factor. After fourteen days they measured some 95 µm; this model says 104.

**What it leaves out**: the crystals' different sizes (one mean size stands for all; the sources' most frequent, mean and volume-mean sizes are not
told apart, nor is the formula's factor ``h`` between the last two, which hardly changes); crystals that freeze together; the walls between the air
bubbles, which hold large crystals back; the gums that slow the growth on purpose; air bubbles that merge; and ice cream that has melted altogether.
The rate's formula was fitted between −14 and −1.5 °C and is used down to −15 °C. No taste is computed: 50 µm is a size from the literature.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Freezing point depression of sucrose in water, K, at 0, 3, 6 … 180 g to 100 g of water (Guelph's table, after Leighton 1927).
SUCROSE_K: tuple[float, ...] = (
    *(
        0.0,
        0.18,
        0.35,
        0.53,
        0.72,
        0.9,
        1.1,
        1.29,
        1.47,
        1.67,
        1.86,
        2.03,
        2.21,
        2.4,
        2.6,
        2.78,
        2.99,
        3.2,
        3.42,
        3.63,
        3.85,
    ),
    *(
        4.1,
        4.33,
        4.54,
        4.77,
        5.0,
        5.26,
        5.53,
        5.77,
        5.99,
        6.23,
        6.5,
        6.8,
        7.04,
        7.32,
        7.56,
        7.8,
        8.04,
        8.33,
        8.62,
        8.92,
    ),
    *(
        9.19,
        9.45,
        9.71,
        9.96,
        10.22,
        10.47,
        10.72,
        10.97,
        11.19,
        11.41,
        11.63,
        11.88,
        12.14,
        12.4,
        12.67,
        12.88,
        13.08,
        13.28,
        13.48,
        13.68,
    ),
)
TABLE_STEP = 3.0
#: What the mix holds beside sugar and water, g in 100 g: milk and whey solids, their milk sugar with the corn syrup's, counted as sucrose, fat.
SALTY = 12.0
OTHER_SUGARS = 10 * 0.545 + 2 * 0.765 + 4 * 0.8
FAT = 12.0
#: Sugar and water together, g in 100 g of mix, and the milk salts' lowering, K for a gram to a gram of water.
SUGAR_AND_WATER = 72.0
SALTS_K = 2.37
#: Ice, g/cm³.
ICE_G_CM3 = 0.917

#: The rate's course with temperature (Mo and others 2019, equation 4) and with the share of ice (equation 5).
RATE = (7.874452, -2.84417, -0.38216, -0.78445, 0.020165)
CROWDING = 2.04
DAY_H = 24.0
HOLD_H = 9.5
RAMP_H = 2.5
_RAMP_STEPS = 20
_HALVINGS = 50
#: Measured (Mo and others 2018): the crystals' size after so many days up to −5 °C, µm. The rate is fitted to the first two.
MEASURED: tuple[tuple[float, float], ...] = ((0.0, 45.0), (7.0, 85.0), (14.0, 95.0))
MEASURED_WARM_C = -5.0

#: The size from which crystals are held to be felt, µm (L. Gallagher 2024, after Goff and Hartel).
FELT_UM = 50.0
#: The freezer's temperature, °C, and the engine's bounds.
COLD_C = -15.0
WARM_C = (-15.0, -5.0)
SUGAR = (8.0, 20.0)
OVERRUN = (10.0, 120.0)
START_UM = (20.0, 70.0)
DAYS = (0.0, 28.0)


@dataclass(frozen=True)
class Setup:
    """What the visitor sets: the sugar in the mix, g in 100 g, the air beaten in, % of the mix's volume, the crystals' size at the start, µm, how
    warm it gets every day, °C, and the days gone by."""

    sugar: float = 12.0
    overrun: float = 100.0
    start_um: float = 30.0
    warm_c: float = -5.0
    days: float = 0.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the sugar, g in 100 g,", self.sugar, SUGAR),
            ("the air beaten in, %,", self.overrun, OVERRUN),
            ("the crystals at the start, µm,", self.start_um, START_UM),
            ("the warmest hours, °C,", self.warm_c, WARM_C),
            ("the time, days,", self.days, DAYS),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} is from {least:g} to {most:g}")


@dataclass(frozen=True)
class IceCreamFigures:
    """The ice cream at its hour: the temperature, °C; the share of its water that is ice; the shares of its volume; what a litre weighs, g; the
    crystals' size now and once it is cold again, µm, and how many millions are in a gram; where it begins to freeze, °C; the days until the
    crystals can be felt; how many cold hours a warm one counts for; and the cold size at every whole day, as set and without any warming."""

    temperature_c: float
    frozen: float
    air: float
    ice: float
    rest: float
    litre_g: float
    size_um: float
    cold_um: float
    millions: float
    freezing_c: float
    felt_days: float | None
    warm_hour: float
    course: tuple[float, ...]
    steady: tuple[float, ...]


def _lowering(sugar: float, water: float) -> float:
    """How far below 0 °C a mix begins to freeze that has ``water`` g left in 100 g, K."""
    place = 100 * (sugar + OTHER_SUGARS) / water / TABLE_STEP
    row = min(int(place), len(SUCROSE_K) - 2)
    return SUCROSE_K[row] + (SUCROSE_K[row + 1] - SUCROSE_K[row]) * (place - row) + SALTS_K * SALTY / water


def _frozen(sugar: float, celsius: float) -> float:
    """The share of the water that is ice: as much as makes the rest freeze at just this temperature."""
    water = SUGAR_AND_WATER - sugar
    low, high = 0.0, 1.0
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        if _lowering(sugar, water * (1 - middle)) < -celsius:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _mix_density(sugar: float) -> float:
    """The mix's density, g/cm³: Guelph's formula from fat, other solids and water."""
    water = SUGAR_AND_WATER - sugar
    return 1 / (FAT / 100 * 1.075 + (100 - water - FAT) / 100 * 0.63 + water / 100)


def _volumes(sugar: float, celsius: float) -> tuple[float, float]:
    """What a gram of the mix fills, cm³: its ice, and all that is not ice."""
    ice_g = (SUGAR_AND_WATER - sugar) / 100 * _frozen(sugar, celsius)
    return ice_g / ICE_G_CM3, 1 / _mix_density(sugar) - ice_g


def _bare_pace(sugar: float, celsius: float) -> float:
    """What an hour adds to the cube of the crystals' size over the share of ice, µm³: Mo and others' rate for the radius, eightfold for the
    size, not yet slowed down."""
    b0, b1, b2, b3, b4 = RATE
    course = math.exp((b0 + b1 * celsius + b2 * celsius**2) / (1 + b3 * celsius + b4 * celsius**2))
    ice, rest = _volumes(sugar, celsius)
    share = ice / (ice + rest)
    return 60 * 8 * 8 / 9 * course * (1 + CROWDING * share ** (3 / 7) / (1 - share)) / _frozen(sugar, celsius)


def _ramp(sugar: float, start_c: float, end_c: float, hours: float) -> float:
    """What ``hours`` of an even change of temperature add, µm³, by the middle of small steps."""
    step = (end_c - start_c) / _RAMP_STEPS
    return hours / _RAMP_STEPS * sum(_bare_pace(sugar, start_c + (i + 0.5) * step) for i in range(_RAMP_STEPS))


def _in_the_day(sugar: float, warm_c: float, hour: float) -> tuple[float, float]:
    """The temperature at an hour of the day, °C, and what the day has added by then, µm³, not yet slowed down."""
    cold = _bare_pace(sugar, COLD_C)
    if hour <= HOLD_H:
        return COLD_C, cold * hour
    added, hour = cold * HOLD_H, hour - HOLD_H
    if hour < RAMP_H:
        now = COLD_C + (warm_c - COLD_C) * hour / RAMP_H
        return now, added + _ramp(sugar, COLD_C, now, hour)
    added, hour = added + _ramp(sugar, COLD_C, warm_c, RAMP_H), hour - RAMP_H
    if hour <= HOLD_H:
        return warm_c, added + _bare_pace(sugar, warm_c) * hour
    added, hour = added + _bare_pace(sugar, warm_c) * HOLD_H, hour - HOLD_H
    now = warm_c + (COLD_C - warm_c) * hour / RAMP_H
    return now, added + _ramp(sugar, warm_c, now, hour)


def _slower() -> float:
    """How many times slower the measured crystals grew than the bare formula has it for the page's mix."""
    (_, before), (days, after) = MEASURED[:2]
    sugar = Setup.sugar
    return days * _frozen(sugar, COLD_C) * _in_the_day(sugar, MEASURED_WARM_C, DAY_H)[1] / (after**3 - before**3)


#: The one fitted number: see the module's head.
SLOWER = _slower()


def figures(s: Setup) -> IceCreamFigures:
    """The ice cream at the hour the visitor has set."""
    whole = math.floor(s.days)
    celsius, today = _in_the_day(s.sugar, s.warm_c, DAY_H * (s.days - whole))
    a_day = _in_the_day(s.sugar, s.warm_c, DAY_H)[1] / SLOWER
    calm_day = _bare_pace(s.sugar, COLD_C) * DAY_H / SLOWER
    cold, now = _frozen(s.sugar, COLD_C), _frozen(s.sugar, celsius)
    # The cube of the size over the share of ice: it only grows, whatever melts and freezes again.
    first = s.start_um**3 / cold
    over = first + whole * a_day + today / SLOWER
    ice, rest = (part * _mix_density(s.sugar) / (1 + s.overrun / 100) for part in _volumes(s.sugar, celsius))
    return IceCreamFigures(
        temperature_c=celsius,
        frozen=now,
        air=1 - ice - rest,
        ice=ice,
        rest=rest,
        litre_g=1000 * _mix_density(s.sugar) / (1 + s.overrun / 100),
        size_um=math.cbrt(over * now),
        cold_um=math.cbrt(over * cold),
        # A gram's ice, cm³, over a crystal's, both for the same share of ice; 1 cm³ is 10¹² µm³.
        millions=(SUGAR_AND_WATER - s.sugar) / 100 / ICE_G_CM3 * 1e6 / (math.pi / 6 * over),
        freezing_c=-_lowering(s.sugar, SUGAR_AND_WATER - s.sugar),
        felt_days=(FELT_UM**3 / cold - first) / a_day if s.start_um < FELT_UM else None,
        warm_hour=_bare_pace(s.sugar, s.warm_c) / _bare_pace(s.sugar, COLD_C),
        course=tuple(math.cbrt((first + day * a_day) * cold) for day in range(int(DAYS[1]) + 1)),
        steady=tuple(math.cbrt((first + day * calm_day) * cold) for day in range(int(DAYS[1]) + 1)),
    )
