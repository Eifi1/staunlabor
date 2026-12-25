"""Two wires measure a glow: a thermocouple, its voltage and why the cold end counts.

The exhibit is two wires of different metals, joined at one end and held with it in a furnace; the other ends stand
outside at a terminal, and a meter there shows some millivolts. **The voltage** arises along the wires, wherever their
temperature changes, not at the joint: in each wire ``S·dT``, with the metal's Seebeck coefficient ``S``, and what the
meter sees is the difference of the two, ``V = ∫(S₊ − S₋) dT`` from the cold end to the hot one (Wikipedia,
"Thermocouple"). Of a pair one therefore needs one function of the temperature, ``E(T)`` with ``E(0 °C) = 0``, and
``V = E(T_hot) − E(T_cold)``: the pair tells a difference. To read a temperature, ``E`` of the cold end, measured by
other means, is added to the voltage and the table asked backwards (:func:`figures`).

**The numbers** are NIST's reference functions on the scale of 1990 (Standard Reference Database 60; from Monograph 175,
1993) for the types K, nickel-chromium with a nickel alloy (alumel, which the page calls nickel for short), and S, platinum with 10 per cent of rhodium with platinum:
polynomials, for type K with a Gaussian term. The third pair is the same wire twice, whose difference is nought.

Left out: how long the joint takes to warm up; the wires' ageing and their tolerance; the meter's own current; the
furnace's radiation. The pair's current is taken as nought, so no heat is carried by it either (Peltier's effect).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Type K, 0 to 1372 °C: millivolts, powers of the temperature in °C, and the Gaussian's three.
K_MV = (
    -0.176004136860e-01,
    0.389212049750e-01,
    0.185587700320e-04,
    -0.994575928740e-07,
    0.318409457190e-09,
    -0.560728448890e-12,
    0.560750590590e-15,
    -0.320207200030e-18,
    0.971511471520e-22,
    -0.121047212750e-25,
)
K_BELL = (0.118597600000e00, -0.118343200000e-03, 0.126968600000e03)
#: Type S, -50 to 1064.18 °C and from there to 1664.5 °C.
S_LOW_MV = (
    0.0,
    0.540313308631e-02,
    0.125934289740e-04,
    -0.232477968689e-07,
    0.322028823036e-10,
    -0.331465196389e-13,
    0.255744251786e-16,
    -0.125068871393e-19,
    0.271443176145e-23,
)
S_HIGH_MV = (
    0.132900444085e01,
    0.334509311344e-02,
    0.654805192818e-05,
    -0.164856259209e-08,
    0.129989605174e-13,
)
S_SPLIT_C = 1064.18

#: What the page's sliders span; the table is asked backwards between nought and the hottest.
HOTS_C = (50.0, 1300.0)
COLDS_C = (0.0, 50.0)
PAIRS = ("k", "s", "same")
#: Halvings of that span: past a double's last digit.
HALVINGS = 60


@dataclass(frozen=True)
class Couple:
    pair: str = "k"
    hot_c: float = 1000.0
    cold_c: float = 20.0

    def __post_init__(self) -> None:
        if self.pair not in PAIRS:
            raise ValueError(f"the pair is one of {', '.join(PAIRS)}")
        for name, value, (low, high) in (
            ("the hot end, °C,", self.hot_c, HOTS_C),
            ("the cold end, °C,", self.cold_c, COLDS_C),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class CoupleFigures:
    #: What the meter sees; the table's voltage for the cold end and for the hot one, from 0 °C.
    volts_mv: float
    cold_mv: float
    hot_mv: float
    #: Microvolts a degree at the hot end.
    slope_uv: float
    #: The table asked with the meter's voltage alone; and the cold end's degrees added to that. None for twice the
    #: same wire, which has no table.
    uncorrected_c: float | None
    added_c: float | None
    #: The table asked with both voltages together.
    read_c: float | None


def _series(terms: tuple[float, ...], t_c: float) -> tuple[float, float]:
    """A polynomial and its slope, by Horner's rule."""
    value = slope = 0.0
    for a in reversed(terms):
        slope = slope * t_c + value
        value = value * t_c + a
    return value, slope


def table(pair: str, t_c: float) -> tuple[float, float]:
    """The pair's reference function at ``t_c``, from 0 °C up: millivolts, and millivolts a degree."""
    if pair == "same":
        return 0.0, 0.0
    if pair == "s":
        return _series(S_LOW_MV if t_c <= S_SPLIT_C else S_HIGH_MV, t_c)
    value, slope = _series(K_MV, t_c)
    height, width, middle = K_BELL
    off = t_c - middle
    bell = height * math.exp(width * off * off)
    return value + bell, slope + 2 * width * off * bell


def _asked_backwards(pair: str, mv: float) -> float:
    """The temperature at which the table has ``mv``: the span halved until nothing is left of it."""
    low, high = 0.0, HOTS_C[1]
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        if table(pair, middle)[0] < mv:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def figures(couple: Couple) -> CoupleFigures:
    """Everything the page shows of one pair between two temperatures."""
    hot, slope = table(couple.pair, couple.hot_c)
    cold, _ = table(couple.pair, couple.cold_c)
    volts = hot - cold
    none = couple.pair == "same"
    alone = None if none else _asked_backwards(couple.pair, volts)
    return CoupleFigures(
        volts_mv=volts,
        cold_mv=cold,
        hot_mv=hot,
        slope_uv=1000 * slope,
        uncorrected_c=alone,
        added_c=None if alone is None else alone + couple.cold_c,
        read_c=None if none else _asked_backwards(couple.pair, volts + cold),
    )
