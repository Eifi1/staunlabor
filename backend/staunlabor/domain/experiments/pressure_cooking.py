"""Two pots of potatoes, one with its lid locked (the page ``pressurecooker``): why food is
done sooner under pressure, and why not as much sooner as its chemistry would have it.

**The water** (:func:`boils_c`). Water boils where its vapour presses as hard as what lies on
it. The Clausius-Clapeyron equation with one heat of vaporisation, ``ln(p/p₀) = L/R·(1/T₀ − 1/T)``,
turned round for the temperature, hung on 100 °C at one atmosphere, with ``L`` 40.66 kJ a mole
(English Wikipedia, "Clausius–Clapeyron relation" and "Enthalpy of vaporization"). Against the
steam tables' own formula (IAPWS SR1-86) it is out by less than 0.4 K from Mont Blanc's air to
the highest pressure here. The open pot has the air on it (:mod:`magdeburg`'s standard
atmosphere); in the locked one the valve holds the steam at so many bar *above* the air outside.

**The softening** (:func:`rate_per_min`). Kasai and Shimada (*Nippon Shokuhin Kogyo Gakkaishi*
32, 1985, 360) pressed potato cubes cooked at 70 to 99.5 °C: what is left of the hardness that
goes falls by a fixed share a minute, ``k = 7.49·10¹⁹·e^(−17 400/T)``, and people called the
cubes properly cooked at a softening of 0.9.

**The heat's way in** (:func:`inside_c`). A cube put at 20 °C into the hot water, its faces at
the water's temperature from then on: the heat equation's series, one factor for each of the
three directions, with the paper's 0.09 cm² a minute. The paper found that the place 0.55 of the
way from the middle to a face softens as the whole cube does; this engine takes it on the line
from the middle to a face's centre. **Done** (:func:`done_min`): when that place has softened by 0.9.
So reckoned, the paper's own five cubes (7.4 to 29.6 min) come out 4 to 5 per cent early.

**Carried on past the measurements.** The softening was measured up to 99.5 °C. Okazaki and
others (same journal 39, 1992, 295) went to 105 °C and got a steeper rise, 160 against 145 kJ a
mole. Everything over 105 °C is that law carried on. At the cold end the law is too kind: the
paper's 1 cm cubes at 85 °C and below did not get soft enough even in more than 40 minutes.

**What it leaves out.** The minutes until the pot is at its pressure and until it may be opened;
the cold potatoes cooling the water; steam in place of water round the food; skins, sorts and
shapes; the hardness that stays; vitamins and taste.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.magdeburg import SEA_PA, outside_pa

#: The gas constant, J/(mol·K), and 0 °C in kelvin.
GAS = 8.314462618
ICE_K = 273.15
#: Water's heat of vaporisation at its normal boiling point, J/mol, and that point, °C.
VAPORISATION_J = 40_660.0
NORMAL_C = 100.0
BAR_PA = 100_000.0

#: Kasai and Shimada's softening: the factor, a minute, and the energy over the gas constant, K.
SOFTENING_PER_MIN = 7.49e19
SOFTENING_K = 17_400.0
#: The share of the softening at which their tasters called the cubes properly cooked.
DONE = 0.9
#: Their potato's diffusivity, cm²/min, and the place that stands for the whole cube.
DIFFUSIVITY_CM2_MIN = 0.09
PLACE = 0.55
#: In water this cool or cooler their cubes did not get soft enough, not even in more than 40 minutes, °C.
TOO_COOL_C = 85.0
#: The potato before it goes in, °C: as the paper's, kept at room temperature.
START_C = 20.0

#: The bounds of the page: the valve, bar over the air outside; the cube's edge, cm; Mont Blanc's summit, m.
MOST_BAR = 1.2
LEAST_EDGE_CM = 0.5
MOST_EDGE_CM = 5.0
MOST_HEIGHT_M = 4806.0

#: A step of the sum over time, as Fourier number ``at/A²``; from FOURIER_END on the cube is as hot as the water.
FOURIER_STEP = 0.02
FOURIER_END = 12.0
#: The series' terms smaller than this are left out.
TERM_FLOOR = 1e-18


@dataclass(frozen=True)
class Cooker:
    """The two pots: the valve's pressure over the air outside, bar, the potato cubes' edge, cm, and how high the
    kitchen lies, m."""

    valve_bar: float = 1.0
    edge_cm: float = 2.0
    height_m: float = 0.0

    def __post_init__(self) -> None:
        if not 0 <= self.valve_bar <= MOST_BAR:
            raise ValueError(f"the valve opens at naught to {MOST_BAR:g} bar over the air outside")
        if not LEAST_EDGE_CM <= self.edge_cm <= MOST_EDGE_CM:
            raise ValueError(f"the cubes are {LEAST_EDGE_CM:g} to {MOST_EDGE_CM:g} cm")
        if not 0 <= self.height_m <= MOST_HEIGHT_M:
            raise ValueError(f"the kitchen lies 0 to {MOST_HEIGHT_M:g} m up")


def boils_c(pressure_pa: float) -> float:
    """Where water boils under ``pressure_pa``, °C."""
    if not pressure_pa > 0:
        raise ValueError("some pressure on the water")
    normal = 1 / (NORMAL_C + ICE_K)
    return 1 / (normal - GAS * math.log(pressure_pa / SEA_PA) / VAPORISATION_J) - ICE_K


def rate_per_min(celsius: float) -> float:
    """The softening's rate at ``celsius``, a minute."""
    return SOFTENING_PER_MIN * math.exp(-SOFTENING_K / (celsius + ICE_K))


def at_once_min(celsius: float) -> float:
    """The minutes to properly cooked if the whole cube were at ``celsius`` from the start: the chemistry alone."""
    return -math.log(1 - DONE) / rate_per_min(celsius)


def _slab(place: float, fourier: float) -> float:
    """What is left of the start's difference from the water in a plate, at ``place`` of the way from its middle to a
    face, once ``at/A²`` is ``fourier``."""
    if fourier == 0:
        return 1.0 if place < 1 else 0.0
    total, n = 0.0, 0
    while True:
        root = (n + 0.5) * math.pi
        fade = math.exp(-root * root * fourier)
        if fade < TERM_FLOOR:
            return total
        total += (2 if n % 2 == 0 else -2) * math.cos(root * place) * fade / root
        n += 1


def inside_c(edge_cm: float, water_c: float, minutes: float, x: float, y: float) -> float:
    """How warm the cube is after ``minutes``, on the cut through its middle, at the shares ``x`` and ``y`` of the way
    to its faces, °C."""
    if not minutes >= 0:
        raise ValueError("the time counts from the potatoes going in")
    if not (0 <= x <= 1 and 0 <= y <= 1):
        raise ValueError("a place from the middle (0) to a face (1)")
    fourier = DIFFUSIVITY_CM2_MIN * minutes / (edge_cm / 2) ** 2
    if 0 < fourier < FOURIER_STEP / 100:
        fourier = FOURIER_STEP / 100
    left = _slab(x, fourier) * _slab(y, fourier) * _slab(0.0, fourier)
    return water_c + (START_C - water_c) * left


def _piece(edge_cm: float, water_c: float, begin: float, end: float) -> float:
    """The softening rate at the standing place summed from ``begin`` to ``end`` minutes, by Simpson's rule."""
    rates = [rate_per_min(inside_c(edge_cm, water_c, t, PLACE, 0.0)) for t in (begin, (begin + end) / 2, end)]
    return (end - begin) * (rates[0] + 4 * rates[1] + rates[2]) / 6


def softened(edge_cm: float, water_c: float, minutes: float) -> float:
    """The share of the softening the cube has behind it after ``minutes``."""
    step = FOURIER_STEP * (edge_cm / 2) ** 2 / DIFFUSIVITY_CM2_MIN
    settled = min(minutes, step * round(FOURIER_END / FOURIER_STEP))
    whole = math.floor(settled / step)
    total = sum(_piece(edge_cm, water_c, k * step, (k + 1) * step) for k in range(whole))
    total += _piece(edge_cm, water_c, whole * step, settled) + (minutes - settled) * rate_per_min(water_c)
    return 1 - math.exp(-total)


def done_min(edge_cm: float, water_c: float) -> float:
    """The minutes until the cube is properly cooked: its standing place softened by :data:`DONE`."""
    step = FOURIER_STEP * (edge_cm / 2) ** 2 / DIFFUSIVITY_CM2_MIN
    need = -math.log(1 - DONE)
    total = 0.0
    for k in range(round(FOURIER_END / FOURIER_STEP)):
        more = _piece(edge_cm, water_c, k * step, (k + 1) * step)
        if total + more >= need:
            low, high = k * step, (k + 1) * step
            for _ in range(50):
                middle = (low + high) / 2
                if total + _piece(edge_cm, water_c, k * step, middle) < need:
                    low = middle
                else:
                    high = middle
            return high
        total += more
    return FOURIER_END / FOURIER_STEP * step + (need - total) / rate_per_min(water_c)


@dataclass(frozen=True)
class PotFigures:
    #: What presses on the water, Pa, and where it boils, °C.
    pressure_pa: float
    water_c: float
    #: The minutes until the cubes are done, and until they would be if they were as hot as the water at once.
    done_min: float
    at_once_min: float


@dataclass(frozen=True)
class CookerFigures:
    open: PotFigures
    locked: PotFigures
    #: How many times as fast the softening runs in the locked pot's water, and how many times as soon the cubes are done.
    chemistry: float
    sooner: float


def figures(cooker: Cooker) -> CookerFigures:
    """The page's numbers for ``cooker``."""

    def pot(pressure: float) -> PotFigures:
        water = boils_c(pressure)
        return PotFigures(
            pressure_pa=pressure,
            water_c=water,
            done_min=done_min(cooker.edge_cm, water),
            at_once_min=at_once_min(water),
        )

    air = outside_pa(cooker.height_m)
    plain, locked = pot(air), pot(air + cooker.valve_bar * BAR_PA)
    return CookerFigures(
        open=plain,
        locked=locked,
        chemistry=plain.at_once_min / locked.at_once_min,
        sooner=plain.done_min / locked.done_min,
    )
