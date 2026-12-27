"""How one knows how cold it can get (the page ``gasthermometer``): three flasks of gas, their pressure read in baths between
ice and boiling water, a straight line through the readings, and the temperature at which that line has no pressure left.

**The line.** At a fixed volume a gas's pressure grows by the same amount for every degree, ``p = p₀·(1 + β·t)`` with ``p₀`` at
0 °C (Amontons, Gay-Lussac; Wikipedia's "Gay-Lussac's law", "Absolute zero"). It is naught at ``t = −1/β``. For an ideal gas
that is −273.15 °C, whatever the gas and however much of it: :data:`ZERO_C`, since 2019 fixed with the kelvin itself.

**Real gases** miss it a little. Pierre Chappuis measured ``β`` between 0 and 100 °C, at 1000 mm of mercury (:data:`MEASURED`,
as printed in G. K. Burgess and H. Le Chatelier, *The Measurement of High Temperatures*, 3rd ed., 1912, p. 25). The miss is
taken to grow in proportion to the filling (:func:`coefficient`): H. L. Callendar says so of the corrections in the
Encyclopædia Britannica of 1911 ("Thermometry"), and that for all gases the zeros "tend to the same limit" as the pressure
goes to naught. Regnault's older values (:data:`REGNAULT`, the same book, p. 18) are drawn beside it and not used; for carbon
dioxide at 4.8 bar his line meets its zero 2.3 degrees lower than this rule has it.

**The home measurement.** :data:`BATHS` baths evenly from 0 °C to the warmest, a reading in each, every reading off by a
normally distributed error, and the least-squares line (:func:`fitted`). How far its zero lies off by luck, one standard
deviation, is ``(s/b)·√(1/n + (t₀ − t̄)²/Σ(t − t̄)²)`` with the page's true line put in: good while it is small.

**The motion.** ``v = √(3RT/M)``, the root-mean-square speed of the kinetic theory, with ``T`` counted from absolute zero.

**What it leaves out.** Between the ice and the boiling water a real gas's line is very slightly bent (Chappuis' ``β`` of
carbon dioxide is 0.2 % larger from 0 to 20 °C than from 0 to 100). Beyond the baths the line is only drawn on: a real gas
turns liquid or solid long before, at one atmosphere at :data:`BOILS_C`. The flask's own expansion, the cool air in the
gauge's tube, errors of the thermometer in the baths, and a gauge that is off by the same amount every time. The atoms'
motion near the zero is classical; quantum mechanics leaves a remainder there.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

#: Absolute zero, °C, and the gas constant, J/(mol·K).
ZERO_C = -273.15
GAS_J_MOL_K = 8.314462618
#: A millimetre of mercury, bar.
MMHG_BAR = 133.322387415e-5

GASES = ("hydrogen", "nitrogen", "dioxide")
#: Chappuis' pressure coefficient between 0 and 100 °C, 1/°C, at a filling of :data:`MEASURED_MM` of mercury.
MEASURED = {"hydrogen": 3662.56e-6, "nitrogen": 3674.6e-6, "dioxide": 3726.2e-6}
MEASURED_MM = 1000.0
#: Regnault's: the gas, the filling in mm of mercury, the coefficient.
REGNAULT: tuple[tuple[str, float, float], ...] = (
    ("hydrogen", 760.0, 3667e-6),
    ("nitrogen", 760.0, 3668e-6),
    ("dioxide", 760.0, 3688e-6),
    ("dioxide", 3589.0, 3860e-6),
)
#: Below this no gas is left at one atmosphere, °C: hydrogen and nitrogen are liquid, carbon dioxide is solid.
BOILS_C = {"hydrogen": -252.87, "nitrogen": -195.79, "dioxide": -78.5}
MOLAR_KG = {"hydrogen": 2.016e-3, "nitrogen": 28.014e-3, "dioxide": 44.009e-3}

#: How many baths each flask is read in.
BATHS = 6

FILL_BAR = (0.5, 5.0)
HOT_C = (40.0, 100.0)
ERROR_MBAR = (0.0, 10.0)
SEEDS = (1, 999)
#: The temperatures the line is followed over, °C.
LOOK_C = (-273.0, 100.0)

_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Setup:
    #: The flask looked at.
    gas: str = "nitrogen"
    #: What each flask holds, as its pressure at 0 °C.
    hydrogen_bar: float = 1.5
    nitrogen_bar: float = 1.0
    dioxide_bar: float = 0.6
    #: The warmest bath; the coldest is melting ice.
    hot_c: float = 100.0
    #: How far a reading is off, one standard deviation.
    error_mbar: float = 5.0
    #: Which luck the readings had.
    seed: int = 1

    def __post_init__(self) -> None:
        if self.gas not in GASES:
            raise ValueError(f"the gas is one of {', '.join(GASES)}")
        for value, (low, high), what in (
            (self.hydrogen_bar, FILL_BAR, "a filling, bar,"),
            (self.nitrogen_bar, FILL_BAR, "a filling, bar,"),
            (self.dioxide_bar, FILL_BAR, "a filling, bar,"),
            (self.hot_c, HOT_C, "the warmest bath, °C,"),
            (self.error_mbar, ERROR_MBAR, "the reading's error, mbar,"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{what} is {low:g} to {high:g}")
        if isinstance(self.seed, bool) or not isinstance(self.seed, int) or not SEEDS[0] <= self.seed <= SEEDS[1]:
            raise ValueError(f"the seed is a whole number from {SEEDS[0]} to {SEEDS[1]}")


@dataclass(frozen=True)
class Flask:
    gas: str
    fill_bar: float
    #: Where the gas's own line, without any error of reading, has no pressure left, °C.
    line_zero_c: float
    #: The baths and what was read in them: °C and bar.
    readings: tuple[tuple[float, float], ...]
    #: The line through the readings: bar a degree, and its zero, °C.
    slope: float
    read_zero_c: float
    #: How far that zero lies off by luck, one standard deviation, degrees.
    spread_c: float


@dataclass(frozen=True)
class Moment:
    #: "measured" between the baths, "extended" beyond them, "condensed" where at one atmosphere no gas is left, "nothing" where
    #: the gas's line has come to its end.
    outcome: str
    pressure_bar: float
    kelvin: float
    speed_m_s: float


def coefficient(gas: str, fill_bar: float) -> float:
    """``β``: the ideal gas's 1/273.15, and the gas's own surplus in proportion to its filling, 1/°C."""
    ideal = -1 / ZERO_C
    return ideal + (MEASURED[gas] - ideal) * fill_bar / (MEASURED_MM * MMHG_BAR)


def fitted(points: tuple[tuple[float, float], ...]) -> tuple[float, float]:
    """The least-squares line through ``(t, p)``: its slope and the temperature at which it has no pressure."""
    n = len(points)
    mid_t = sum(t for t, _ in points) / n
    mid_p = sum(p for _, p in points) / n
    slope = sum((t - mid_t) * (p - mid_p) for t, p in points) / sum((t - mid_t) ** 2 for t, _ in points)
    return slope, mid_t - mid_p / slope


def speed_m_s(gas: str, kelvin: float) -> float:
    """``√(3RT/M)``: the root-mean-square speed of a gas's molecules."""
    return math.sqrt(3 * GAS_J_MOL_K * kelvin / MOLAR_KG[gas])


def _luck(seed: int) -> list[float]:
    """A normally distributed number for every reading, by Mulberry32 and Box and Muller."""
    state = seed & _MASK
    draws: list[float] = []
    for _ in range(2 * BATHS * len(GASES)):
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t = (((t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK) ^ t) & _MASK
        draws.append((t ^ (t >> 14)) / 4294967296)
    pairs = list(pairwise(draws))[::2]
    return [math.sqrt(-2 * math.log(1 - a)) * math.cos(2 * math.pi * b) for a, b in pairs]


def _flask(setup: Setup, gas: str, luck: list[float]) -> Flask:
    fill = float(getattr(setup, f"{gas}_bar"))
    beta = coefficient(gas, fill)
    baths = [setup.hot_c * k / (BATHS - 1) for k in range(BATHS)]
    error = setup.error_mbar / 1000
    readings = tuple((t, fill * (1 + beta * t) + error * z) for t, z in zip(baths, luck, strict=True))
    slope, read_zero = fitted(readings)
    mid = setup.hot_c / 2
    wide = sum((t - mid) ** 2 for t in baths)
    line_zero = -1 / beta
    return Flask(
        gas=gas,
        fill_bar=fill,
        line_zero_c=line_zero,
        readings=readings,
        slope=slope,
        read_zero_c=read_zero,
        spread_c=error / (fill * beta) * math.sqrt(1 / BATHS + (line_zero - mid) ** 2 / wide),
    )


def flasks(setup: Setup) -> tuple[Flask, ...]:
    """The three flasks: each gas's own line, its readings and where the line through them ends."""
    luck = _luck(setup.seed)
    return tuple(_flask(setup, gas, luck[k * BATHS : (k + 1) * BATHS]) for k, gas in enumerate(GASES))


def moment(setup: Setup, look_c: float) -> Moment:
    """The chosen flask at a temperature: the pressure on the gas's own line, and how fast its molecules fly."""
    if not (math.isfinite(look_c) and LOOK_C[0] <= look_c <= LOOK_C[1]):
        raise ValueError(f"the temperature, °C, is {LOOK_C[0]:g} to {LOOK_C[1]:g}")
    fill = float(getattr(setup, f"{setup.gas}_bar"))
    beta = coefficient(setup.gas, fill)
    if 1 + beta * look_c <= 0:
        outcome = "nothing"
    elif look_c < BOILS_C[setup.gas]:
        outcome = "condensed"
    else:
        outcome = "measured" if 0 <= look_c <= setup.hot_c else "extended"
    kelvin = look_c - ZERO_C
    return Moment(
        outcome=outcome,
        pressure_bar=max(0.0, fill * (1 + beta * look_c)),
        kelvin=kelvin,
        speed_m_s=speed_m_s(setup.gas, kelvin),
    )
